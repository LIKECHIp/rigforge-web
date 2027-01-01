"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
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
  const setUser = useRigforgeStore((s) => s.setUser);
  const toast = useRigforgeStore((s) => s.toast);
  const clearToast = useRigforgeStore((s) => s.clearToast);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (pathname.startsWith("/laptops")) setActiveDomain("LAPTOP");
    else if (pathname.startsWith("/phones")) setActiveDomain("PHONE");
    else if (pathname.startsWith("/builder")) setActiveDomain("PC");
  }, [pathname, setActiveDomain]);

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

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) setUser(d.user);
      })
      .catch(() => undefined);
  }, [setUser]);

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
    <div className="min-h-screen flex flex-col bg-[#09090B] text-[#F5F4F0]">
      <Navbar />
      <main className="flex-1 w-full">{children}</main>

      <footer className="mt-20 border-t border-white/[0.08] bg-[#09090B] no-print">
        <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 text-xs">
            <div className="md:col-span-5 space-y-4">
              <div className="font-display text-2xl font-bold tracking-[-0.04em] text-[#F5F4F0]">
                RIGFORGE<span className="text-[#D4FF3A]">®</span>
              </div>
              <p className="text-[#9A9A9E] leading-relaxed max-w-sm">
                Real-time PC compatibility workbench, live multi-store price &amp; photo aggregator, and AI hardware advisor backed by Cloudflare D1 &amp; Workers AI.
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#111113] px-3 py-1.5 font-mono text-[10px] text-[#9A9A9E]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                ZERO SYNTHETIC PRICES · LIVE VERIFIED QUOTES
              </div>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <div className="mono-label text-white">Hardware</div>
              <ul className="space-y-2 text-[#9A9A9E]">
                <li><Link href="/builder" className="hover:text-[#D4FF3A] transition">PC Builder</Link></li>
                <li><Link href="/laptops" className="hover:text-[#D4FF3A] transition">Laptops</Link></li>
                <li><Link href="/phones" className="hover:text-[#D4FF3A] transition">Mobile Phones</Link></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <div className="mono-label text-white">Workspace</div>
              <ul className="space-y-2 text-[#9A9A9E]">
                <li><Link href="/ai-advisor" className="hover:text-[#D4FF3A] transition">AI Advisor</Link></li>
                <li><Link href="/checkout-planner" className="hover:text-[#D4FF3A] transition">Checkout Plan</Link></li>
                <li><Link href="/dashboard" className="hover:text-[#D4FF3A] transition">Saved Builds</Link></li>
                <li><Link href="/support" className="hover:text-[#D4FF3A] transition">Support &amp; Guides</Link></li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <div className="mono-label text-white">Live Data Sources</div>
              <p className="text-[#9A9A9E] leading-relaxed">
                EliteHubs, PrimeABGB &amp; GameLoot live APIs with exact product photos and URLs, plus 66,778 MIT-licensed specs from docyx/pc-part-dataset.
              </p>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#71717A] font-mono">
            <span>© {mounted ? new Date().getFullYear() : 2027} RIGFORGE</span>
            <span>NEXT.JS · CLOUDFLARE D1 · WORKERS AI</span>
          </div>
        </div>
      </footer>

      <CommandPalette />
      <CartDrawer />
      <StoreCompareDrawer />
      <AIDrawer />
      <SupportModal />
      <AuthModal />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full border px-4 py-2.5 text-xs font-medium shadow-2xl no-print",
            toast.tone === "emerald" && "border-emerald-500/40 bg-[#0C1912] text-emerald-200",
            toast.tone === "amber" && "border-amber-500/40 bg-[#1B150A] text-amber-200",
            toast.tone === "rose" && "border-rose-500/40 bg-[#1D0C0E] text-rose-200",
            toast.tone === "cyan" && "border-[#D4FF3A]/40 bg-[#15170E] text-[#F5F4F0]"
          )}
        >
          {toast.tone === "emerald" ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          ) : toast.tone === "amber" || toast.tone === "rose" ? (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Info className="h-3.5 w-3.5 text-[#D4FF3A] shrink-0" />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={clearToast}
            className="ml-1 text-white/50 hover:text-white cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
