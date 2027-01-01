"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import { AIAdvisorWorkspace } from "@/components/ai/AIAdvisorWorkspace";

export default function AIAdvisorPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-2 max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-200">
          <Sparkles className="h-3.5 w-3.5" /> Live AI Tech Architect · Cloudflare Workers AI + Real Store APIs
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          Ask Real Questions. Get Live Verified Answers.
        </h1>
        <p className="text-sm text-slate-300">
          Every message triggers real-time checks against crawl-friendly store APIs (EliteHubs, PrimeABGB &amp; GameLoot, plus SerpApi/Gemini when enabled), reasons with multi-turn Llama 3.3 on Cloudflare Workers AI, and saves your chat permanently in Cloudflare D1 — zero fabricated ₹15,000 deals.
        </p>
      </div>

      <AIAdvisorWorkspace />
    </div>
  );
}
