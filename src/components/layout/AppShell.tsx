"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, AlertTriangle, Info, Sparkles, X } from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { SceneBackdrop } from "@/components/three/SceneBackdrop";
import { Navbar } from "./Navbar";
import { CommandPalette } from "@/components/overlays/CommandPalette";
import { CartDrawer } from "@/components/overlays/CartDrawer";
import { StoreCompareDrawer } from "@/components/overlays/StoreCompareDrawer";
import { AIDrawer } from "@/components/overlays/AIDrawer";
import { SupportModal } from "@/components/overlays/SupportModal";
import { AuthModal } from "@/components/overlays/AuthModal";
import { cn } from "@/lib/format";
import type { RegionCode } from "@/lib/types";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const regionDetected = useRigforgeStore((s) => s.regionDetected);
  const setRegionDetected = useRigforgeStore((s) => s.setRegionDetected);
  const setActiveDomain = useRigforgeStore((s) => s.setActiveDomain);
  const setCommandOpen = useRigforgeStore((s) => s.setCommandOpen);
  const setAiDrawerOpen = useRigforgeStore((s) => s.setAiDrawerOpen);
  const setUser = useRigforgeStore((s) => s.setUser);
  const toast = useRigforgeStore((s) => s.toast);
  const clearToast = useRigforgeStore((s) => s.clearToast);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync activeDomain strictly with domain-specific routes
  useEffect(() => {
    if (pathname.startsWith("/laptops")) setActiveDomain("LAPTOP");
    else if (pathname.startsWith("/phones")) setActiveDomain("PHONE");
    else if (pathname.startsWith("/builder")) setActiveDomain("PC");
  }, [pathname, setActiveDomain]);

  // Global Cmd/Ctrl + K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen(true);
      } else if (e.key === "Escape") {
        setCommandOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setCommandOpen]);

  // Hydrate auth session once
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) setUser(d.user);
      })
      .catch(() => undefined);
  }, [setUser]);

  // Auto-detect region on first visit (graceful fallback to IN)
  useEffect(() => {
    if (regionDetected) return;
    fetch("/api/region")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { region?: RegionCode; country?: string } | null) => {
        if (d?.region) setRegionDetected(d.region, d.country ?? null);
      })
      .catch(() => setRegionDetected("IN", "India"));
  }, [regionDetected, setRegionDetected]);

  return (
    <div className="relative min-h-screen flex flex-col">
      <SceneBackdrop />
      {/* Subtle architectural guide lines & film grain unifying 3D WebGL with UI */}
      <div className="guide-rails hidden lg:block" aria-hidden="true">
        <div className="guide-rails__inner" />
      </div>
      <div className="grain-overlay" aria-hidden="true" />
      <Navbar />

      <main className="relative z-10 flex-1 w-full pb-24">{children}</main>

      <footer className="relative z-10 mt-16 border-t border-white/[0.07] bg-[#07090F]/85 backdrop-blur-md no-print">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-xs">
            <div className="space-y-3">
              <div className="font-display text-lg font-bold tracking-[0.06em] text-white">
                RIG<span className="text-cyan-300">FORGE</span>
              </div>
              <p className="text-slate-400 leading-relaxed max-w-xs">
                Region-aware custom PC builder, multi-store New &amp; Used price aggregator, and isolated commerce hub for PCs, Laptops, and Mobile Phones.
              </p>
              <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300/80">
                66,778+ PC Parts Indexed · MIT Dataset
              </div>
            </div>

            <div className="space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-300">Domains</div>
              <ul className="space-y-1.5 text-slate-400">
                <li><Link href="/builder" className="hover:text-cyan-300 transition">Custom PC Builder &amp; Parts</Link></li>
                <li><Link href="/laptops" className="hover:text-amber-300 transition">Laptops Catalog</Link></li>
                <li><Link href="/phones" className="hover:text-emerald-300 transition">Mobile Phones Catalog</Link></li>
                <li><Link href="/ai-advisor" className="hover:text-white transition">AI Tech Architect</Link></li>
              </ul>
            </div>

            <div className="space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-300">Procurement</div>
              <ul className="space-y-1.5 text-slate-400">
                <li><Link href="/checkout-planner" className="hover:text-cyan-300 transition">Smart Checkout Planner</Link></li>
                <li><Link href="/dashboard" className="hover:text-cyan-300 transition">Saved Builds &amp; Price Alerts</Link></li>
                <li><Link href="/support" className="hover:text-cyan-300 transition">Used-Part Safety Checklist</Link></li>
                <li><Link href="/support" className="hover:text-cyan-300 transition">Warranty &amp; Support Center</Link></li>
              </ul>
            </div>

            <div className="space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-slate-300">Live Engine Status</div>
              <p className="text-slate-400 leading-relaxed">
                Powered by <span className="text-emerald-300 font-medium">Cloudflare D1</span> +{" "}
                <span className="text-cyan-300 font-medium">Workers AI</span> + live public store APIs (zero fake prices). Optionally add{" "}
                <code className="text-cyan-300 font-mono">GEMINI_API_KEY</code> or{" "}
                <code className="text-cyan-300 font-mono">SERPAPI_KEY</code> to expand live search to Amazon, Flipkart &amp; global web.
              </p>
            </div>
          </div>
          <div className="mt-8 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>© {new Date().getFullYear()} RIGFORGE. Open hardware schema powered by docyx/pc-part-dataset (MIT).</span>
            <span className="font-mono">Next.js · R3F WebGL · Cloudflare D1 &amp; Workers AI</span>
          </div>
        </div>
      </footer>

      {/* Floating AI Tech Architect quick launcher (hidden on Builder & AI Advisor so slot cards stay completely unobstructed) */}
      {mounted && pathname !== "/ai-advisor" && pathname !== "/builder" && (
        <button
          type="button"
          onClick={() => setAiDrawerOpen(true)}
          className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-30 flex items-center gap-2 rounded-full border border-cyan-400/45 bg-[#0C111C]/92 px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs font-semibold text-white shadow-[0_12px_40px_rgba(0,0,0,0.6),0_0_24px_rgba(0,229,255,0.22)] backdrop-blur-xl transition hover:scale-[1.03] hover:border-cyan-300 cursor-pointer no-print"
          aria-label="Open AI Tech Architect"
        >
          <Sparkles className="h-4 w-4 text-cyan-300" />
          <span className="hidden sm:inline">Ask AI Architect</span>
        </button>
      )}

      {/* Global Overlays */}
      <CommandPalette />
      <CartDrawer />
      <StoreCompareDrawer />
      <AIDrawer />
      <SupportModal />
      <AuthModal />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "fixed bottom-20 left-4 sm:bottom-5 sm:left-5 z-50 flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur-xl no-print",
            toast.tone === "emerald" && "border-emerald-400/40 bg-emerald-950/85 text-emerald-100",
            toast.tone === "amber" && "border-amber-400/40 bg-amber-950/85 text-amber-100",
            toast.tone === "rose" && "border-rose-400/40 bg-rose-950/85 text-rose-100",
            toast.tone === "cyan" && "border-cyan-400/40 bg-slate-950/90 text-cyan-100"
          )}
        >
          {toast.tone === "emerald" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : toast.tone === "amber" || toast.tone === "rose" ? (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          ) : (
            <Info className="h-4 w-4 text-cyan-300 shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={clearToast}
            className="ml-2 text-white/60 hover:text-white cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
