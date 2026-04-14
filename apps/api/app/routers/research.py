from __future__ import annotations

from fastapi import APIRouter, Depends

from app.config import Settings, get_settings
from app.models import BacktestResponse, ExperimentRun, PlatformStatus, ResearchSnapshot
from app.services.external import platform_status
from app.services.research import ResearchService

router = APIRouter(prefix="/api/v1/research", tags=["research"])


def get_service(settings: Settings = Depends(get_settings)) -> ResearchService:
    return ResearchService.from_settings(settings)


@router.get("/snapshot", response_model=ResearchSnapshot)
def snapshot(service: ResearchService = Depends(get_service)) -> ResearchSnapshot:
    return service.snapshot()


@router.get("/backtest", response_model=BacktestResponse)
def backtest(service: ResearchService = Depends(get_service)) -> BacktestResponse:
    return service.backtest()


@router.get("/experiments", response_model=list[ExperimentRun])
def experiments(service: ResearchService = Depends(get_service)) -> list[ExperimentRun]:
    return service.experiment_runs()


@router.get("/platform-status", response_model=PlatformStatus)
def get_platform_status(
    settings: Settings = Depends(get_settings),
) -> PlatformStatus:
    return platform_status(settings)
