"use client";

import Link from "next/link";
import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { motion } from "motion/react";
import type { FactorAsset } from "@/types/research";

type HeroProps = {
  leaders: FactorAsset[];
};

export function Hero({ leaders }: HeroProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
      timeline
        .from(".hero-kicker", { y: 20, opacity: 0, duration: 0.6 })
        .from(".hero-headline", { y: 28, opacity: 0, duration: 0.8 }, "-=0.35")
        .from(".hero-copy", { y: 24, opacity: 0, duration: 0.8 }, "-=0.45")
        .from(".hero-actions", { y: 22, opacity: 0, duration: 0.7 }, "-=0.4")
        .from(".hero-strip", { y: 26, opacity: 0, duration: 0.8 }, "-=0.45");
    },
    { scope: rootRef },
  );

  return (
    <section ref={rootRef} className="hero-image relative min-h-[88vh] overflow-hidden">
      <div className="shell flex min-h-[88vh] flex-col justify-center gap-12 py-20">
        <div className="max-w-3xl">
          <p className="hero-kicker eyebrow mb-4">Multi-factor alpha lab</p>
          <h1 className="hero-headline max-w-4xl text-5xl font-semibold leading-[1.02] md:text-7xl">
            Engineer signals, rank the universe, and ship live research without
            splitting the product from the quant stack.
          </h1>
          <p className="hero-copy mt-6 max-w-2xl text-lg leading-8 text-stone-200/88">
            Next.js runs the app shell, FastAPI runs the research engine,
            Supabase handles the product layer, and Dune fills the on-chain side
            of the data graph.
          </p>
          <div className="hero-actions mt-8 flex flex-wrap gap-4">
            <motion.div whileHover={{ y: -2 }}>
              <Link
                href="/dashboard"
                className="inline-flex rounded-[8px] bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[#09110d]"
              >
                Open dashboard
              </Link>
            </motion.div>
            <motion.div whileHover={{ y: -2 }}>
              <Link
                href="/research"
                className="inline-flex rounded-[8px] border border-white/12 px-5 py-3 text-sm font-semibold"
              >
                Open research workspace
              </Link>
            </motion.div>
          </div>
        </div>

        <div className="hero-strip grid gap-4 md:grid-cols-4">
          {leaders.map((asset) => (
            <motion.div
              key={asset.asset}
              layout
              whileHover={{ y: -4 }}
              className="panel px-4 py-4"
            >
              <p className="text-xs uppercase text-[var(--muted)]">{asset.asset}</p>
              <p className="mt-3 text-2xl font-semibold">
                {(asset.model_score * 100).toFixed(1)}
              </p>
              <p className="mt-2 text-sm text-[var(--muted)]">
                model score · momentum {asset.momentum.toFixed(2)}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
