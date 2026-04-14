import { NetworkScene } from "@/components/network-scene";
import { getExperiments, getPlatformStatus, getResearchSnapshot } from "@/lib/api";

export default async function ResearchPage() {
  const [snapshot, runs, platform] = await Promise.all([
    getResearchSnapshot(),
    getExperiments(),
    getPlatformStatus(),
  ]);

  return (
    <main className="py-16">
      <div className="shell space-y-8">
        <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <div>
            <p className="eyebrow mb-3">Research workspace</p>
            <h1 className="section-title">Experiment, inspect, and promote.</h1>
            <p className="section-copy mt-5">
              This route is where factor ideas graduate into tracked runs:
              Dune enriches the on-chain lens, MLflow holds run lineage, and
              Supabase carries the app-side persistence and collaboration state.
            </p>
          </div>
          <div className="panel grid gap-4 p-6 sm:grid-cols-3">
            <div>
              <p className="text-sm text-[var(--muted)]">Dune</p>
              <p className="mt-2 text-2xl font-semibold">
                {platform.dune_ready ? "Ready" : "Demo"}
              </p>
            </div>
            <div>
              <p className="text-sm text-[var(--muted)]">Supabase</p>
              <p className="mt-2 text-2xl font-semibold">
                {platform.supabase_ready ? "Ready" : "Pending"}
              </p>
            </div>
            <div>
              <p className="text-sm text-[var(--muted)]">MLflow</p>
              <p className="mt-2 text-2xl font-semibold">
                {platform.mlflow_ready ? "Ready" : "Pending"}
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.02fr_0.98fr]">
          <div className="panel p-6">
            <p className="text-sm text-[var(--muted)]">Platform readiness</p>
            <div className="mt-5 space-y-3">
              <div className="rounded-[8px] border border-white/10 px-4 py-4 text-sm text-[var(--muted)]">
                Dune rows available: {platform.dune_sample_rows}
              </div>
              <div className="rounded-[8px] border border-white/10 px-4 py-4 text-sm text-[var(--muted)]">
                Supabase features:{" "}
                {platform.supabase_features.length
                  ? platform.supabase_features.join(", ")
                  : "configure env to enable database, auth, realtime, and storage"}
              </div>
              <div className="rounded-[8px] border border-white/10 px-4 py-4 text-sm text-[var(--muted)]">
                Factor notes: {snapshot.notes.join(" ")}
              </div>
            </div>
          </div>
          <NetworkScene assets={snapshot.assets} />
        </section>

        <section className="panel overflow-hidden">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-left text-sm text-[var(--muted)]">
                <th className="px-5 py-4 font-medium">Run</th>
                <th className="px-5 py-4 font-medium">Status</th>
                <th className="px-5 py-4 font-medium">Metrics</th>
                <th className="px-5 py-4 font-medium">Params</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((run) => (
                <tr key={run.run_id} className="border-b border-white/6 text-sm">
                  <td className="px-5 py-4 font-medium">{run.run_id}</td>
                  <td className="px-5 py-4 text-[var(--accent)]">{run.status}</td>
                  <td className="px-5 py-4 text-[var(--muted)]">
                    {Object.entries(run.metrics)
                      .map(([key, value]) => `${key} ${value}`)
                      .join(" · ")}
                  </td>
                  <td className="px-5 py-4 text-[var(--muted)]">
                    {Object.entries(run.params)
                      .map(([key, value]) => `${key} ${value}`)
                      .join(" · ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}
