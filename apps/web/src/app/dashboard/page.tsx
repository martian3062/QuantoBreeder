import { FactorDistributionChart } from "@/components/factor-distribution-chart";
import { PerformanceChart } from "@/components/performance-chart";
import { getBacktest, getExperiments, getResearchSnapshot } from "@/lib/api";
import { getOptionalUser } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const [snapshot, backtest, runs, user] = await Promise.all([
    getResearchSnapshot(),
    getBacktest(),
    getExperiments(),
    getOptionalUser(),
  ]);

  return (
    <main className="py-16">
      <div className="shell space-y-8">
        <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="eyebrow mb-3">Dashboard</p>
            <h1 className="section-title">Live research shell</h1>
            <p className="section-copy mt-5">
              Model outputs, factor ranks, and walk-forward analytics stay in a
              single dashboard instead of scattering across notebooks,
              screenshots, and ad hoc scripts.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="panel px-4 py-4">
                <p className="metric-value">{snapshot.assets[0]?.asset ?? "--"}</p>
                <p className="metric-label">top asset</p>
              </div>
              <div className="panel px-4 py-4">
                <p className="metric-value">{(backtest.cagr * 100).toFixed(0)}%</p>
                <p className="metric-label">CAGR</p>
              </div>
              <div className="panel px-4 py-4">
                <p className="metric-value">{backtest.sharpe.toFixed(2)}</p>
                <p className="metric-label">Sharpe</p>
              </div>
              <div className="panel px-4 py-4">
                <p className="metric-value">{(backtest.max_drawdown * 100).toFixed(0)}%</p>
                <p className="metric-label">max drawdown</p>
              </div>
            </div>
          </div>
          <div className="panel p-6">
            <p className="text-sm text-[var(--muted)]">Session context</p>
            <p className="mt-3 text-xl font-semibold">
              {user?.email ?? "Supabase session pending configuration"}
            </p>
            <p className="mt-4 text-sm leading-7 text-[var(--muted)]">
              Once Supabase Auth is live, this page can attach saved watchlists,
              run history, and realtime alerts to the signed-in researcher.
            </p>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
          <div className="panel p-6">
            <p className="text-sm text-[var(--muted)]">Rank spread</p>
            <h2 className="mt-2 text-2xl font-semibold">Current factor scores</h2>
            <div className="mt-5">
              <FactorDistributionChart assets={snapshot.assets} />
            </div>
          </div>
          <div className="panel p-6">
            <p className="text-sm text-[var(--muted)]">Walk-forward</p>
            <h2 className="mt-2 text-2xl font-semibold">Performance curve</h2>
            <div className="mt-5">
              <PerformanceChart curve={backtest.curve} />
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
          <div className="panel overflow-hidden">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-white/10 text-left text-sm text-[var(--muted)]">
                  <th className="px-5 py-4 font-medium">Asset</th>
                  <th className="px-5 py-4 font-medium">Momentum</th>
                  <th className="px-5 py-4 font-medium">On-chain</th>
                  <th className="px-5 py-4 font-medium">Model score</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.assets.map((asset) => (
                  <tr key={asset.asset} className="border-b border-white/6 text-sm">
                    <td className="px-5 py-4 font-medium text-stone-100">
                      {asset.asset}
                    </td>
                    <td className="px-5 py-4 text-[var(--muted)]">
                      {asset.momentum.toFixed(3)}
                    </td>
                    <td className="px-5 py-4 text-[var(--muted)]">
                      {asset.on_chain.toFixed(2)}
                    </td>
                    <td className="px-5 py-4 text-[var(--accent-2)]">
                      {(asset.model_score * 100).toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="panel p-6">
            <p className="text-sm text-[var(--muted)]">Model versions</p>
            <h2 className="mt-2 text-2xl font-semibold">Latest experiment runs</h2>
            <div className="mt-5 space-y-4">
              {runs.map((run) => (
                <div
                  key={run.run_id}
                  className="rounded-[8px] border border-white/10 px-4 py-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <p className="font-medium">{run.run_id}</p>
                    <p className="text-xs uppercase text-[var(--accent)]">
                      {run.status}
                    </p>
                  </div>
                  <p className="mt-3 text-sm text-[var(--muted)]">
                    sharpe {run.metrics.sharpe?.toFixed(2) ?? "--"} · max drawdown{" "}
                    {run.metrics.max_drawdown?.toFixed(2) ?? "--"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
