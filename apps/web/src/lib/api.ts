import {
  demoBacktest,
  demoPlatform,
  demoRuns,
  demoSnapshot,
} from "@/lib/demo-data";
import type {
  BacktestResponse,
  ExperimentRun,
  PlatformStatus,
  ResearchSnapshot,
} from "@/types/research";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:8000";

async function fetchFromApi<T>(path: string, fallback: T): Promise<T> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      cache: "no-store",
      next: { revalidate: 0 },
    });
    if (!response.ok) {
      return fallback;
    }
    return (await response.json()) as T;
  } catch {
    return fallback;
  }
}

export function getResearchSnapshot(): Promise<ResearchSnapshot> {
  return fetchFromApi("/api/v1/research/snapshot", demoSnapshot);
}

export function getBacktest(): Promise<BacktestResponse> {
  return fetchFromApi("/api/v1/research/backtest", demoBacktest);
}

export function getExperiments(): Promise<ExperimentRun[]> {
  return fetchFromApi("/api/v1/research/experiments", demoRuns);
}

export function getPlatformStatus(): Promise<PlatformStatus> {
  return fetchFromApi("/api/v1/research/platform-status", demoPlatform);
}
