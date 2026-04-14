export type FactorAsset = {
  asset: string;
  momentum: number;
  quality: number;
  value: number;
  on_chain: number;
  composite: number;
  model_score: number;
};

export type ResearchSnapshot = {
  generated_at: string;
  features: string[];
  notes: string[];
  assets: FactorAsset[];
};

export type BacktestPoint = {
  date: string;
  equity: number;
  benchmark: number;
};

export type BacktestResponse = {
  generated_at: string;
  cagr: number;
  sharpe: number;
  max_drawdown: number;
  notes: string[];
  curve: BacktestPoint[];
};

export type ExperimentRun = {
  run_id: string;
  status: string;
  metrics: Record<string, number>;
  params: Record<string, string>;
};

export type PlatformStatus = {
  dune_ready: boolean;
  dune_sample_rows: number;
  supabase_ready: boolean;
  supabase_features: string[];
  mlflow_ready: boolean;
};
