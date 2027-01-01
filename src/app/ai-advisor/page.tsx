"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import { AIAdvisorWorkspace } from "@/components/ai/AIAdvisorWorkspace";

export default function AIAdvisorPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-2 max-w-3xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/12 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-amber-200">
          <Sparkles className="h-3.5 w-3.5" /> AI Tech Architect · New vs. Used vs. Hybrid
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          Describe Your Goal. Get Three Engineered Options.
        </h1>
        <p className="text-sm text-slate-300">
          Tell RIGFORGE your budget, games/apps, or camera priorities. Get an All-New breakdown, an All-Used value breakdown with safety checklist, and a Smart Hybrid recommendation — with one-click load into Builder or Unified Cart.
        </p>
      </div>

      <AIAdvisorWorkspace />
    </div>
  );
}
