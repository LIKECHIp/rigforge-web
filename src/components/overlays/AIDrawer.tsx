"use client";

import React from "react";
import Link from "next/link";
import { X, Sparkles, Maximize2 } from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { AIAdvisorWorkspace } from "@/components/ai/AIAdvisorWorkspace";

export function AIDrawer() {
  const open = useRigforgeStore((s) => s.aiDrawerOpen);
  const setOpen = useRigforgeStore((s) => s.setAiDrawerOpen);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/72 backdrop-blur-sm"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="AI Tech Architect Drawer"
    >
      <div
        className="flex h-full w-full max-w-2xl flex-col border-l border-white/[0.1] bg-[#09090B] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4 bg-[#111113]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D4FF3A] text-[#09090B]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[#F5F4F0]">AI Hardware Advisor</h2>
              <p className="text-[11px] text-[#9A9A9E]">Live store APIs · Real photos · Workers AI</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/ai-advisor"
              onClick={() => setOpen(false)}
              className="flex items-center gap-1 rounded-full border border-white/[0.12] px-3 py-1.5 text-[11px] text-[#F5F4F0] hover:border-[#D4FF3A]/50 hover:text-[#D4FF3A]"
            >
              <Maximize2 className="h-3 w-3" /> Full Page
            </Link>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
              aria-label="Close AI Advisor"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <AIAdvisorWorkspace compact onNavigate={() => setOpen(false)} />
        </div>
      </div>
    </div>
  );
}
