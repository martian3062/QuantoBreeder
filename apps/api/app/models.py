from __future__ import annotations

from datetime import date, datetime

from pydantic import BaseModel


class FactorObservation(BaseModel):
    asset: str
    momentum: float
    quality: float
    value: float
    on_chain: float
    composite: float
    model_score: float


class ResearchSnapshot(BaseModel):
    generated_at: datetime
    features: list[str]
    notes: list[str]
    assets: list[FactorObservation]


class BacktestPoint(BaseModel):
    date: date
    equity: float
    benchmark: float


class BacktestResponse(BaseModel):
    generated_at: datetime
    cagr: float
    sharpe: float
    max_drawdown: float
    notes: list[str]
    curve: list[BacktestPoint]


class ExperimentRun(BaseModel):
    run_id: str
    status: str
    metrics: dict[str, float]
    params: dict[str, str]


class PlatformStatus(BaseModel):
    dune_ready: bool
    dune_sample_rows: int
    supabase_ready: bool
    supabase_features: list[str]
    mlflow_ready: bool
