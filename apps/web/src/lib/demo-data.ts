import type {
  BacktestResponse,
  ExperimentRun,
  PlatformStatus,
  ResearchSnapshot,
} from "@/types/research";

export const demoSnapshot: ResearchSnapshot = {
  generated_at: new Date().toISOString(),
  features: ["momentum", "quality", "value", "on_chain"],
  notes: ["Serving demo data until the FastAPI service is reachable."],
  assets: [
    {
      asset: "SOL",
      momentum: 0.213,
      quality: 62.3,
      value: 0.041,
      on_chain: 55.2,
      composite: 0.91,
      model_score: 0.93,
    },
    {
      asset: "BTC",
      momentum: 0.176,
      quality: 58.1,
      value: 0.028,
      on_chain: 61.4,
      composite: 0.86,
      model_score: 0.88,
    },
    {
      asset: "ETH",
      momentum: 0.164,
      quality: 54.8,
      value: 0.032,
      on_chain: 57.1,
      composite: 0.83,
      model_score: 0.85,
    },
    {
      asset: "AAVE",
      momentum: 0.149,
      quality: 48.2,
      value: 0.045,
      on_chain: 44.2,
      composite: 0.76,
      model_score: 0.79,
    },
    {
      asset: "LINK",
      momentum: 0.138,
      quality: 46.7,
      value: 0.034,
      on_chain: 40.3,
      composite: 0.71,
      model_score: 0.74,
    },
  ],
};

export const demoBacktest: BacktestResponse = {
  generated_at: new Date().toISOString(),
  cagr: 0.31,
  sharpe: 1.74,
  max_drawdown: 0.12,
  notes: ["Demo curve seeded from the recommended alpha-lab stack."],
  curve: [
    { date: "2025-10-01", equity: 1.0, benchmark: 1.0 },
    { date: "2025-11-01", equity: 1.04, benchmark: 1.01 },
    { date: "2025-12-01", equity: 1.08, benchmark: 1.03 },
    { date: "2026-01-01", equity: 1.12, benchmark: 1.04 },
    { date: "2026-02-01", equity: 1.17, benchmark: 1.06 },
    { date: "2026-03-01", equity: 1.24, benchmark: 1.07 },
    { date: "2026-04-01", equity: 1.31, benchmark: 1.09 },
  ],
};

export const demoRuns: ExperimentRun[] = [
  {
    run_id: "alpha-xgb-202604",
    status: "FINISHED",
    metrics: { sharpe: 1.74, max_drawdown: 0.12, turnover: 0.19 },
    params: { model: "xgboost", regime: "on-chain blend" },
  },
  {
    run_id: "alpha-baseline-202604",
    status: "FINISHED",
    metrics: { sharpe: 1.58, max_drawdown: 0.15, turnover: 0.14 },
    params: { model: "factor ranker", regime: "price-only" },
  },
];

export const demoPlatform: PlatformStatus = {
  dune_ready: false,
  dune_sample_rows: 6,
  supabase_ready: false,
  supabase_features: [],
  mlflow_ready: false,
};
