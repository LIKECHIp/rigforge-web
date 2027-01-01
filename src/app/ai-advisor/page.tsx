"use client";

import React from "react";
import { Sparkles } from "lucide-react";
import { AIAdvisorWorkspace } from "@/components/ai/AIAdvisorWorkspace";

export default function AIAdvisorPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-10 space-y-6">
      <div className="space-y-2 max-w-3xl">
        <div className="mono-label text-[#D4FF3A] flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5" /> LIVE AI HARDWARE ADVISOR · D1 + WORKERS AI
        </div>
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.04em] text-[#F5F4F0]">
          Ask once. Shop with live proof.
        </h1>
        <p className="text-sm text-[#9A9A9E]">
          Every question triggers live store API checks with real product photographs and exact URLs before Llama 3.3 answers — zero fabricated prices.
        </p>
      </div>

      <AIAdvisorWorkspace />
    </div>
  );
}
