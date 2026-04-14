import Link from "next/link";
import { FactorDistributionChart } from "@/components/factor-distribution-chart";
import { Hero } from "@/components/hero";
import { NetworkScene } from "@/components/network-scene";
import { PerformanceChart } from "@/components/performance-chart";
import { getBacktest, getResearchSnapshot } from "@/lib/api";

export default async function Home() {
  const [snapshot, backtest] = await Promise.all([
    getResearchSnapshot(),
    getBacktest(),
  ]);
  const leaders = snapshot.assets.slice(0, 4);

  return (
    <main>
      <Hero leaders={leaders} />

      <section className="border-t border-white/8 py-24">
        <div className="shell grid gap-8 lg:grid-cols-[0.92fr_1.08fr]">
          <div>
            <p className="eyebrow mb-3">Signal engine</p>
            <h2 className="section-title">
              DuckDB ranks the cross-section while XGBoost blends the factor
              stack into a model-facing score.
            </h2>
            <p className="section-copy mt-5">
              The backend keeps the heavy research path in Python with Polars,
              DuckDB, vectorbt, and MLflow. The product path stays clean:
              Supabase handles auth and persistence while Next.js owns routing,
              public pages, and protected research screens.
            </p>
            <div className="research-image panel mt-8 h-[280px] overflow-hidden p-6">
              <div className="max-w-md">
                <p className="text-sm uppercase text-[var(--accent-2)]">
                  Factor pipeline
                </p>
                <p className="mt-4 text-2xl font-semibold">
                  Dune wallet flows feed the on-chain feature set before the
                  ranking pass.
                </p>
              </div>
            </div>
          </div>

          <div className="panel p-6">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-sm text-[var(--muted)]">Top model scores</p>
                <h3 className="mt-2 text-2xl font-semibold">
                  Factor distribution
                </h3>
              </div>
              <Link
                href="/dashboard"
                className="rounded-[8px] border border-white/12 px-4 py-2 text-sm font-medium"
              >
                Open dashboard
              </Link>
            </div>
            <FactorDistributionChart assets={snapshot.assets} />
          </div>
        </div>
      </section>

      <section className="border-t border-white/8 py-24">
        <div className="shell">
          <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="eyebrow mb-3">3D universe</p>
              <h2 className="section-title">
                React Three Fiber holds the market graph, not the whole UI.
              </h2>
              <p className="section-copy mt-5">
                The 3D layer is reserved for things that benefit from depth:
                protocol networks, sector relations, and exposure maps. The rest
                of the app stays disciplined with D3 for analytics and Motion
                for interface behavior.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="panel px-4 py-4">
                <p className="metric-value">{leaders.length}</p>
                <p className="metric-label">leaders live</p>
              </div>
              <div className="panel px-4 py-4">
                <p className="metric-value">{snapshot.features.length}</p>
                <p className="metric-label">active factors</p>
              </div>
              <div className="panel px-4 py-4">
                <p className="metric-value">{(backtest.cagr * 100).toFixed(0)}%</p>
                <p className="metric-label">demo CAGR</p>
              </div>
              <div className="panel px-4 py-4">
                <p className="metric-value">{backtest.sharpe.toFixed(2)}</p>
                <p className="metric-label">demo Sharpe</p>
              </div>
            </div>
          </div>
          <NetworkScene assets={snapshot.assets} />
        </div>
      </section>

      <section className="border-t border-white/8 py-24">
        <div className="shell grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="panel p-6">
            <p className="text-sm text-[var(--muted)]">Walk-forward preview</p>
            <h3 className="mt-2 text-2xl font-semibold">Strategy vs benchmark</h3>
            <div className="mt-6">
              <PerformanceChart curve={backtest.curve} />
            </div>
          </div>
          <div className="flex flex-col justify-between gap-6">
            <div>
              <p className="eyebrow mb-3">Product split</p>
              <h2 className="section-title">
                Next.js for app structure. FastAPI for the quant engine.
              </h2>
              <p className="section-copy mt-5">
                Public pages, auth routing, dashboard composition, and the
                server/client split stay in Next.js. Research jobs, factor
                ranking, backtests, and experiment inspection stay in Python.
              </p>
            </div>
            <div className="panel grid gap-4 p-6 sm:grid-cols-2">
              {[
                "Next.js: routing, SEO, auth pages",
                "Motion: UI transitions and gestures",
                "GSAP: hero and scrollytelling",
                "D3: custom analytics visuals",
                "R3F + Three.js: universe and network views",
                "FastAPI: research APIs and model services",
              ].map((item) => (
                <div key={item} className="rounded-[8px] border border-white/10 px-4 py-4">
                  <p className="text-sm text-[var(--muted)]">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
