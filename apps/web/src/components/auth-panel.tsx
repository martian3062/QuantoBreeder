"use client";

import { FormEvent, useMemo, useState } from "react";
import { createSupabaseBrowserClient, hasSupabaseEnv } from "@/lib/supabase/client";

export function AuthPanel() {
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState(
    hasSupabaseEnv
      ? "Use magic link or OAuth once your Supabase providers are configured."
      : "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to enable auth.",
  );
  const [isPending, setIsPending] = useState(false);

  async function handleMagicLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      setMessage("Supabase env is missing, so login is in setup mode.");
      return;
    }

    setIsPending(true);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });
    setIsPending(false);
    setMessage(error ? error.message : "Magic link sent. Check your inbox.");
  }

  async function handleGithub() {
    if (!supabase) {
      setMessage("Supabase env is missing, so OAuth is disabled.");
      return;
    }

    await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
  }

  return (
    <div className="panel max-w-xl px-6 py-6">
      <form className="flex flex-col gap-4" onSubmit={handleMagicLink}>
        <label className="text-sm font-medium text-stone-100" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="research@alpha-lab.dev"
          className="rounded-[8px] border border-white/12 bg-white/4 px-4 py-3 text-sm outline-none placeholder:text-stone-500"
        />
        <button
          type="submit"
          disabled={isPending}
          className="rounded-[8px] bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[#09110d] disabled:opacity-60"
        >
          {isPending ? "Sending link..." : "Send magic link"}
        </button>
      </form>
      <button
        type="button"
        onClick={handleGithub}
        className="mt-3 w-full rounded-[8px] border border-white/12 px-4 py-3 text-sm font-semibold"
      >
        Continue with GitHub
      </button>
      <p className="mt-4 text-sm leading-6 text-[var(--muted)]">{message}</p>
    </div>
  );
}
