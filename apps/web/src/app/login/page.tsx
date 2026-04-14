import { AuthPanel } from "@/components/auth-panel";

type LoginPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const resolvedParams = (await searchParams) ?? {};
  const mode = resolvedParams.mode;
  const redirectedFrom = resolvedParams.redirectedFrom;

  return (
    <main className="py-20">
      <div className="shell grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <section>
          <p className="eyebrow mb-3">Authentication</p>
          <h1 className="section-title">Sign in to the research workspace.</h1>
          <p className="section-copy mt-5">
            Supabase handles auth, session state, and the route guard. Once the
            env values are in place, protected research pages route cleanly
            through the app shell without pushing auth logic into the quant
            backend.
          </p>
          {(mode === "setup" || redirectedFrom) && (
            <div className="panel mt-6 px-5 py-4 text-sm text-[var(--muted)]">
              {mode === "setup"
                ? "Protected pages are waiting for Supabase keys, so the app redirected here in setup mode."
                : `Protected route requested: ${redirectedFrom}`}
            </div>
          )}
        </section>
        <AuthPanel />
      </div>
    </main>
  );
}
