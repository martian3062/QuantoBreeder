from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import httpx

from app.config import Settings
from app.models import ExperimentRun, PlatformStatus


@dataclass
class DuneGateway:
    settings: Settings

    def wallet_flow_snapshot(self) -> list[dict[str, Any]]:
        fallback = [
            {"asset": "BTC", "net_flow_7d": 94.0, "active_wallets": 1.0},
            {"asset": "ETH", "net_flow_7d": 78.0, "active_wallets": 0.92},
            {"asset": "SOL", "net_flow_7d": 85.0, "active_wallets": 0.88},
            {"asset": "ARB", "net_flow_7d": 66.0, "active_wallets": 0.71},
            {"asset": "LINK", "net_flow_7d": 58.0, "active_wallets": 0.64},
            {"asset": "AAVE", "net_flow_7d": 52.0, "active_wallets": 0.57},
        ]
        if not self.settings.dune_api_key or self.settings.dune_query_id is None:
            return fallback

        try:
            response = httpx.get(
                f"https://api.dune.com/api/v1/query/{self.settings.dune_query_id}/results",
                headers={"X-Dune-Api-Key": self.settings.dune_api_key},
                timeout=20.0,
            )
            response.raise_for_status()
            rows = response.json().get("result", {}).get("rows", [])
            if not rows:
                return fallback
            normalized = []
            for row in rows[:10]:
                normalized.append(
                    {
                        "asset": str(
                            row.get("asset")
                            or row.get("symbol")
                            or row.get("token")
                            or "UNKNOWN"
                        ),
                        "net_flow_7d": float(row.get("net_flow_7d") or row.get("net_flow") or 0.0),
                        "active_wallets": float(
                            row.get("active_wallets") or row.get("wallets") or 0.0
                        ),
                    }
                )
            return normalized or fallback
        except Exception:
            return fallback


@dataclass
class SupabaseGateway:
    settings: Settings

    def feature_flags(self) -> list[str]:
        if self.settings.supabase_url and (
            self.settings.supabase_anon_key or self.settings.supabase_service_role_key
        ):
            return ["database", "auth", "realtime", "storage"]
        return []


@dataclass
class MlflowGateway:
    settings: Settings

    def list_runs(self) -> list[ExperimentRun]:
        fallback = [
            ExperimentRun(
                run_id="demo-run-001",
                status="FINISHED",
                metrics={"sharpe": 1.74, "max_drawdown": 0.12},
                params={"model": "xgboost", "window": "20d"},
            ),
            ExperimentRun(
                run_id="demo-run-002",
                status="FINISHED",
                metrics={"sharpe": 1.58, "max_drawdown": 0.15},
                params={"model": "baseline-ranker", "window": "60d"},
            ),
        ]
        if not self.settings.mlflow_tracking_uri:
            return fallback

        try:
            import mlflow

            mlflow.set_tracking_uri(self.settings.mlflow_tracking_uri)
            experiment = mlflow.get_experiment_by_name(self.settings.mlflow_experiment_name)
            if experiment is None:
                return fallback

            runs = mlflow.search_runs(
                experiment_ids=[experiment.experiment_id],
                max_results=5,
                order_by=["attributes.start_time DESC"],
            )
            if runs.empty:
                return fallback

            result: list[ExperimentRun] = []
            for _, row in runs.iterrows():
                metrics = {
                    str(column).removeprefix("metrics."): float(row[column])
                    for column in runs.columns
                    if str(column).startswith("metrics.") and row[column] == row[column]
                }
                params = {
                    str(column).removeprefix("params."): str(row[column])
                    for column in runs.columns
                    if str(column).startswith("params.") and row[column] == row[column]
                }
                result.append(
                    ExperimentRun(
                        run_id=str(row.get("run_id")),
                        status=str(row.get("status", "UNKNOWN")),
                        metrics=metrics,
                        params=params,
                    )
                )
            return result or fallback
        except Exception:
            return fallback


def platform_status(settings: Settings) -> PlatformStatus:
    dune_rows = DuneGateway(settings).wallet_flow_snapshot()
    supabase_features = SupabaseGateway(settings).feature_flags()
    mlflow_ready = bool(settings.mlflow_tracking_uri)
    return PlatformStatus(
        dune_ready=bool(settings.dune_api_key and settings.dune_query_id is not None),
        dune_sample_rows=len(dune_rows),
        supabase_ready=bool(supabase_features),
        supabase_features=supabase_features,
        mlflow_ready=mlflow_ready,
    )
