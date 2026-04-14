from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from math import sqrt

import duckdb
import numpy as np
import polars as pl

from app.config import Settings
from app.models import BacktestPoint, BacktestResponse, ResearchSnapshot
from app.services.external import DuneGateway, MlflowGateway, SupabaseGateway


@dataclass
class ResearchService:
    settings: Settings

    @classmethod
    def from_settings(cls, settings: Settings) -> "ResearchService":
        return cls(settings=settings)

    def _price_history(self, periods: int = 220) -> pl.DataFrame:
        end = datetime.now(timezone.utc).date()
        dates = [end - timedelta(days=offset) for offset in range(periods)][::-1]
        rng = np.random.default_rng(7)
        rows: list[dict[str, float | str | object]] = []
        for asset_index, asset in enumerate(self.settings.default_universe):
            drift = 0.0007 + asset_index * 0.00014
            volatility = 0.018 + asset_index * 0.002
            returns = rng.normal(loc=drift, scale=volatility, size=periods)
            prices = 100 * np.cumprod(1 + returns)
            for date_value, price_value in zip(dates, prices, strict=True):
                rows.append(
                    {
                        "date": date_value,
                        "asset": asset,
                        "close": float(price_value),
                    }
                )
        return pl.DataFrame(rows)

    def _feature_frame(self) -> tuple[pl.DataFrame, list[str]]:
        prices = (
            self._price_history()
            .sort(["asset", "date"])
            .with_columns(
                pl.col("close").pct_change().over("asset").alias("daily_return"),
            )
            .with_columns(
                [
                    (pl.col("close") / pl.col("close").shift(21).over("asset") - 1).alias(
                        "momentum_21d"
                    ),
                    (
                        1
                        / (
                            pl.col("daily_return")
                            .rolling_std(window_size=21)
                            .over("asset")
                            .fill_null(0.02)
                            + 1e-6
                        )
                    ).alias("quality_signal"),
                    (
                        pl.col("close").rolling_mean(window_size=42).over("asset")
                        / pl.col("close")
                        - 1
                    ).alias("value_signal"),
                    (pl.col("daily_return").rolling_mean(window_size=21).over("asset")).alias(
                        "alpha_drift"
                    ),
                ]
            )
        )
        latest_date = prices.select(pl.max("date")).item()
        latest_features = prices.filter(pl.col("date") == latest_date).select(
            [
                "asset",
                pl.col("momentum_21d").fill_null(0.0).alias("momentum"),
                pl.col("quality_signal").fill_null(0.0).alias("quality"),
                pl.col("value_signal").fill_null(0.0).alias("value"),
                pl.col("alpha_drift").fill_null(0.0).alias("alpha_drift"),
            ]
        )

        dune_frame = pl.DataFrame(DuneGateway(self.settings).wallet_flow_snapshot())
        if dune_frame.is_empty():
            dune_frame = pl.DataFrame(
                {"asset": self.settings.default_universe, "net_flow_7d": 0.0, "active_wallets": 0.0}
            )

        features = latest_features.join(dune_frame, on="asset", how="left").with_columns(
            (
                0.65 * pl.col("net_flow_7d").fill_null(0.0)
                + 0.35 * pl.col("active_wallets").fill_null(0.0)
            ).alias("on_chain")
        )

        con = duckdb.connect()
        con.register("features", features.to_arrow())
        ranked = con.execute(
            """
            with normalized as (
              select
                asset,
                momentum,
                quality,
                value,
                on_chain,
                percent_rank() over (order by momentum) as momentum_rank,
                percent_rank() over (order by quality) as quality_rank,
                percent_rank() over (order by value) as value_rank,
                percent_rank() over (order by on_chain) as on_chain_rank
              from features
            )
            select
              asset,
              round(momentum, 4) as momentum,
              round(quality, 4) as quality,
              round(value, 4) as value,
              round(on_chain, 4) as on_chain,
              round(
                0.35 * momentum_rank
                + 0.20 * quality_rank
                + 0.20 * value_rank
                + 0.25 * on_chain_rank,
                4
              ) as composite
            from normalized
            order by composite desc
            """
        ).pl()

        ranked, notes = self._blend_with_xgboost(ranked)
        return ranked, notes

    def _blend_with_xgboost(self, frame: pl.DataFrame) -> tuple[pl.DataFrame, list[str]]:
        notes = []
        features = ["momentum", "quality", "value", "on_chain"]
        fallback = frame.with_columns(pl.col("composite").alias("model_score"))
        try:
            from xgboost import XGBRegressor

            matrix = frame.select(features).to_numpy()
            rng = np.random.default_rng(17)
            synthetic_target = (
                0.34 * matrix[:, 0]
                + 0.21 * matrix[:, 1]
                + 0.17 * matrix[:, 2]
                + 0.28 * matrix[:, 3]
                + rng.normal(0.0, 0.015, size=matrix.shape[0])
            )
            model = XGBRegressor(
                objective="reg:squarederror",
                n_estimators=40,
                max_depth=3,
                learning_rate=0.08,
                subsample=0.9,
                colsample_bytree=0.9,
                random_state=17,
            )
            model.fit(matrix, synthetic_target)
            predictions = model.predict(matrix)
            low = float(predictions.min())
            high = float(predictions.max())
            span = high - low if high != low else 1.0
            normalized = (predictions - low) / span
            enriched = (
                frame.with_columns(pl.Series("model_score", normalized))
                .with_columns(
                    (
                        0.6 * pl.col("composite") + 0.4 * pl.col("model_score")
                    ).round(4).alias("model_score")
                )
                .sort("model_score", descending=True)
            )
            notes.append("XGBoost blending enabled for the demo factor stack.")
            return enriched, notes
        except Exception:
            notes.append("XGBoost unavailable, using the DuckDB factor composite directly.")
            return fallback, notes

    def snapshot(self) -> ResearchSnapshot:
        frame, notes = self._feature_frame()
        return ResearchSnapshot(
            generated_at=datetime.now(timezone.utc),
            features=["momentum", "quality", "value", "on_chain"],
            notes=notes,
            assets=frame.to_dicts(),
        )

    def backtest(self) -> BacktestResponse:
        prices = (
            self._price_history()
            .sort(["asset", "date"])
            .with_columns(pl.col("close").pct_change().over("asset").alias("daily_return"))
            .with_columns(
                (pl.col("close") / pl.col("close").shift(20).over("asset") - 1).alias(
                    "momentum"
                ),
                pl.col("daily_return").shift(-1).over("asset").alias("next_return"),
            )
            .with_columns(
                pl.col("momentum")
                .rank(method="dense", descending=True)
                .over("date")
                .alias("rank")
            )
        )

        top_bucket = (
            prices.filter(pl.col("rank") <= 3)
            .with_columns((1.0 / pl.len().over("date")).alias("weight"))
            .group_by("date")
            .agg((pl.col("next_return") * pl.col("weight")).sum().alias("strategy_return"))
        )

        benchmark = prices.group_by("date").agg(
            pl.col("next_return").mean().alias("benchmark_return")
        )

        curve = (
            top_bucket.join(benchmark, on="date", how="inner")
            .drop_nulls()
            .sort("date")
            .with_columns(
                (pl.col("strategy_return") + 1).cum_prod().alias("equity"),
                (pl.col("benchmark_return") + 1).cum_prod().alias("benchmark_equity"),
            )
        )

        strategy_returns = curve["strategy_return"].to_numpy()
        equity = curve["equity"].to_numpy()
        annualization = 252
        cagr = float(equity[-1] ** (annualization / max(len(equity), 1)) - 1)

        notes = []
        sharpe = 0.0
        max_drawdown = 0.0
        try:
            import pandas as pd
            import vectorbt as vbt  # noqa: F401

            return_series = pd.Series(
                strategy_returns,
                index=pd.to_datetime(curve["date"].to_list()),
            )
            ret_acc = return_series.vbt.returns(freq="d")
            sharpe = float(ret_acc.sharpe_ratio())
            max_drawdown = abs(float(ret_acc.max_drawdown()))
            notes.append("vectorbt returns accessor computed Sharpe and max drawdown.")
        except Exception:
            std = float(strategy_returns.std()) if len(strategy_returns) else 0.0
            sharpe = (
                float(sqrt(annualization) * strategy_returns.mean() / std) if std > 0 else 0.0
            )
            peaks = np.maximum.accumulate(equity)
            max_drawdown = abs(float(np.min(equity / peaks - 1))) if len(equity) else 0.0
            notes.append("vectorbt unavailable, using manual return analytics.")

        return BacktestResponse(
            generated_at=datetime.now(timezone.utc),
            cagr=round(cagr, 4),
            sharpe=round(sharpe, 4),
            max_drawdown=round(max_drawdown, 4),
            notes=notes,
            curve=[
                BacktestPoint(
                    date=row["date"],
                    equity=round(row["equity"], 4),
                    benchmark=round(row["benchmark_equity"], 4),
                )
                for row in curve.select(["date", "equity", "benchmark_equity"]).to_dicts()
            ],
        )

    def experiment_runs(self):
        return MlflowGateway(self.settings).list_runs()

    def platform_notes(self) -> list[str]:
        flags = SupabaseGateway(self.settings).feature_flags()
        if flags:
            return [f"Supabase is configured for {', '.join(flags)}."]
        return ["Supabase keys are not configured yet."]
