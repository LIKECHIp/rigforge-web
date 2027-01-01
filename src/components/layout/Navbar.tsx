"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Cpu,
  Laptop,
  Smartphone,
  Search,
  ShoppingCart,
  Sparkles,
  Globe,
  HelpCircle,
  User,
  LayoutDashboard,
  Box,
  ChevronDown,
  Menu,
  X,
  Wrench,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { REGION_LIST, getRegionConfig } from "@/lib/regions";
import { cn } from "@/lib/format";
import type { Domain, RegionCode } from "@/lib/types";

const DOMAIN_ITEMS: { key: Domain; label: string; short: string; href: string; icon: React.FC<{ className?: string }>; activeCls: string }[] = [
  {
    key: "PC",
    label: "PC Builds & Parts",
    short: "PC",
    href: "/builder",
    icon: Cpu,
    activeCls: "bg-cyan-400/18 text-cyan-200 border-cyan-400/45 shadow-[0_0_16px_rgba(0,229,255,0.2)]",
  },
  {
    key: "LAPTOP",
    label: "Laptops",
    short: "Laptops",
    href: "/laptops",
    icon: Laptop,
    activeCls: "bg-amber-400/18 text-amber-200 border-amber-400/45 shadow-[0_0_16px_rgba(255,176,32,0.2)]",
  },
  {
    key: "PHONE",
    label: "Mobile Phones",
    short: "Phones",
    href: "/phones",
    icon: Smartphone,
    activeCls: "bg-emerald-400/18 text-emerald-200 border-emerald-400/45 shadow-[0_0_16px_rgba(16,185,129,0.2)]",
  },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const activeDomain = useRigforgeStore((s) => s.activeDomain);
  const setActiveDomain = useRigforgeStore((s) => s.setActiveDomain);
  const region = useRigforgeStore((s) => s.region);
  const setRegion = useRigforgeStore((s) => s.setRegion);
  const highQuality3D = useRigforgeStore((s) => s.highQuality3D);
  const toggleQuality3D = useRigforgeStore((s) => s.toggleQuality3D);
  const cart = useRigforgeStore((s) => s.cart);
  const user = useRigforgeStore((s) => s.user);
  const setCommandOpen = useRigforgeStore((s) => s.setCommandOpen);
  const setCartDrawerOpen = useRigforgeStore((s) => s.setCartDrawerOpen);
  const setAiDrawerOpen = useRigforgeStore((s) => s.setAiDrawerOpen);
  const setSupportModalOpen = useRigforgeStore((s) => s.setSupportModalOpen);
  const setAuthModalOpen = useRigforgeStore((s) => s.setAuthModalOpen);
  const showToast = useRigforgeStore((s) => s.showToast);

  const [regionOpen, setRegionOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const regionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (regionRef.current && !regionRef.current.contains(e.target as Node)) {
        setRegionOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const cartCount = mounted ? cart.reduce((acc, it) => acc + it.quantity, 0) : 0;
  const regionCfg = getRegionConfig(mounted ? region : "IN");

  const handleDomainSwitch = (domain: Domain, href: string) => {
    setActiveDomain(domain);
    setMobileMenuOpen(false);
    // Keep user on domain-neutral pages (/ai-advisor, /checkout-planner, /dashboard, /support) with isolated context!
    const neutral = ["/ai-advisor", "/checkout-planner", "/dashboard", "/support"];
    if (!neutral.includes(pathname)) {
      router.push(pathname === "/" && domain === "PC" ? "/" : href);
    }
    showToast(
      domain === "PC"
        ? "Context switched to PC Builds & Parts"
        : domain === "LAPTOP"
          ? "Context isolated to Laptops only"
          : "Context isolated to Mobile Phones only",
      domain === "PC" ? "cyan" : domain === "LAPTOP" ? "amber" : "emerald"
    );
  };

  const handleRegionSelect = (code: RegionCode) => {
    setRegion(code, true);
    setRegionOpen(false);
    const cfg = getRegionConfig(code);
    showToast(`Storefront switched to ${cfg.name} (${cfg.currency})`, "cyan");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#07090F]/82 backdrop-blur-xl no-print">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-4 sm:px-6">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 shrink-0 group focus:outline-none"
          aria-label="RIGFORGE Home"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-500/12 text-cyan-300 shadow-[0_0_20px_rgba(0,229,255,0.22)] transition group-hover:border-cyan-300/60">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9">
              <path d="M12 2L20.5 7v10L12 22l-8.5-5V7L12 2z" strokeLinejoin="round" />
              <path d="M12 7.5L16 9.8v4.4L12 16.5l-4-2.3V9.8L12 7.5z" strokeLinejoin="round" stroke="#FFB020" />
            </svg>
          </span>
          <div className="leading-none hidden sm:block">
            <span className="font-display text-[17px] font-bold tracking-[0.06em] text-white">
              RIG<span className="text-cyan-300">FORGE</span>
            </span>
            <span className="block text-[10px] font-mono uppercase tracking-[0.18em] text-slate-400 mt-0.5">
              Hardware OS
            </span>
          </div>
        </Link>

        {/* Global Category Switcher (Strict 100% Context Isolation) */}
        <nav
          aria-label="Global Category Mode"
          className="hidden lg:flex items-center gap-1 rounded-full border border-white/[0.09] bg-white/[0.03] p-1"
        >
          {DOMAIN_ITEMS.map(({ key, label, href, icon: Icon, activeCls }) => {
            const isActive = (mounted ? activeDomain : "PC") === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleDomainSwitch(key, href)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border border-transparent px-3.5 py-1.5 text-xs font-medium transition cursor-pointer whitespace-nowrap",
                  isActive ? activeCls : "text-slate-300 hover:text-white hover:bg-white/[0.05]"
                )}
                aria-pressed={isActive}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Cmd/Ctrl+K Search */}
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-white/[0.09] bg-white/[0.035] px-2.5 py-1.5 text-xs text-slate-300 transition hover:border-cyan-400/40 hover:text-white cursor-pointer"
            aria-label="Open Search"
          >
            <Search className="h-3.5 w-3.5 text-cyan-300" />
            <span className="hidden xl:inline text-slate-400">
              Search {(mounted ? activeDomain : "PC") === "PC" ? "66k+ PC parts" : mounted && activeDomain === "LAPTOP" ? "laptops" : "phones"}…
            </span>
            <kbd className="hidden md:inline rounded border border-white/[0.12] bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
              ⌘K
            </kbd>
          </button>

          {/* Region & Currency Switcher */}
          <div className="relative" ref={regionRef}>
            <button
              type="button"
              onClick={() => setRegionOpen((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg border border-white/[0.09] bg-white/[0.035] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-400/40 cursor-pointer"
              aria-haspopup="listbox"
              aria-expanded={regionOpen}
            >
              <Globe className="h-3.5 w-3.5 text-cyan-300" />
              <span className="font-mono">{regionCfg.shortLabel}</span>
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </button>

            {regionOpen && (
              <div
                role="listbox"
                aria-label="Select region and currency"
                className="absolute right-0 mt-2 w-60 rounded-xl glass-panel p-1.5 shadow-2xl border border-white/[0.12] z-50"
              >
                <div className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400">
                  Region & Currency
                </div>
                {REGION_LIST.map((r) => (
                  <button
                    key={r.code}
                    type="button"
                    role="option"
                    aria-selected={r.code === regionCfg.code}
                    onClick={() => handleRegionSelect(r.code)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs transition cursor-pointer",
                      r.code === regionCfg.code
                        ? "bg-cyan-400/15 text-cyan-200 border border-cyan-400/30"
                        : "text-slate-300 hover:bg-white/[0.06] hover:text-white border border-transparent"
                    )}
                  >
                    <span>
                      <span className="font-medium">{r.name}</span>
                      <span className="block text-[10px] text-slate-400">{r.stores.length} stores mapped</span>
                    </span>
                    <span className="font-mono text-[11px] font-semibold">
                      {r.symbol.trim()} {r.currency}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 3D Performance Toggle */}
          <button
            type="button"
            onClick={toggleQuality3D}
            title={highQuality3D ? "Switch to Lite 2D mode" : "Switch to High 3D WebGL mode"}
            className={cn(
              "hidden md:flex items-center gap-1 rounded-lg border px-2 py-1.5 font-mono text-[11px] transition cursor-pointer",
              mounted && highQuality3D
                ? "border-cyan-400/35 bg-cyan-500/10 text-cyan-200"
                : "border-white/[0.09] bg-white/[0.03] text-slate-400 hover:text-white"
            )}
          >
            <Box className="h-3.5 w-3.5" />
            <span>{mounted && highQuality3D ? "3D" : "Lite"}</span>
          </button>

          {/* AI Advisor Quick Drawer */}
          <button
            type="button"
            onClick={() => setAiDrawerOpen(true)}
            className="hidden sm:flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-400/12 px-2.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-400/20 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">AI Advisor</span>
          </button>

          {/* Support / Help Icon */}
          <button
            type="button"
            onClick={() => setSupportModalOpen(true)}
            title="Care & Support"
            aria-label="Open Care & Support"
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.09] bg-white/[0.035] text-slate-300 transition hover:border-cyan-400/40 hover:text-white cursor-pointer"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          {/* Dashboard Link */}
          <Link
            href="/dashboard"
            title="Saved Builds & Price Alerts"
            aria-label="Dashboard"
            className={cn(
              "hidden sm:flex h-8 w-8 items-center justify-center rounded-lg border transition",
              pathname === "/dashboard"
                ? "border-cyan-400/45 bg-cyan-500/15 text-cyan-200"
                : "border-white/[0.09] bg-white/[0.035] text-slate-300 hover:border-cyan-400/40 hover:text-white"
            )}
          >
            <LayoutDashboard className="h-4 w-4" />
          </Link>

          {/* Unified Cart */}
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="relative flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-2.5 py-1.5 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/20 cursor-pointer"
            aria-label={`Open Unified Cart (${cartCount} items)`}
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Cart</span>
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-cyan-400 px-1 font-mono text-[10px] font-bold text-[#07090F]">
              {cartCount}
            </span>
          </button>

          {/* Auth / Profile */}
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="hidden sm:flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-white/25 hover:text-white cursor-pointer"
          >
            <User className="h-3.5 w-3.5 text-cyan-300" />
            <span className="hidden 2xl:inline max-w-[110px] truncate">
              {mounted && user ? user.name.split(" ")[0] : "Sign In"}
            </span>
          </button>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="flex lg:hidden h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-white/[0.04] text-slate-200 cursor-pointer"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-white/[0.08] bg-[#07090F]/95 px-4 py-4 space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {DOMAIN_ITEMS.map(({ key, short, href, icon: Icon, activeCls }) => {
              const isActive = (mounted ? activeDomain : "PC") === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleDomainSwitch(key, href)}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-xl border border-white/[0.08] py-2.5 text-xs font-medium cursor-pointer",
                    isActive ? activeCls : "bg-white/[0.03] text-slate-300"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {short}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <Link href="/builder" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 rounded-lg glass-subtle px-3 py-2.5 text-slate-200">
              <Wrench className="h-3.5 w-3.5 text-cyan-300" /> PC Builder
            </Link>
            <Link href="/ai-advisor" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 rounded-lg glass-subtle px-3 py-2.5 text-amber-200">
              <Sparkles className="h-3.5 w-3.5" /> AI Advisor
            </Link>
            <Link href="/checkout-planner" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 rounded-lg glass-subtle px-3 py-2.5 text-slate-200">
              <ShoppingCart className="h-3.5 w-3.5 text-cyan-300" /> Checkout Planner
            </Link>
            <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 rounded-lg glass-subtle px-3 py-2.5 text-slate-200">
              <LayoutDashboard className="h-3.5 w-3.5 text-emerald-300" /> Dashboard
            </Link>
            <Link href="/support" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 rounded-lg glass-subtle px-3 py-2.5 text-slate-200">
              <HelpCircle className="h-3.5 w-3.5 text-cyan-300" /> Support Center
            </Link>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setAuthModalOpen(true);
              }}
              className="flex items-center gap-2 rounded-lg glass-subtle px-3 py-2.5 text-slate-200 text-left cursor-pointer"
            >
              <User className="h-3.5 w-3.5 text-cyan-300" /> {user ? user.name.split(" ")[0] : "Sign In"}
            </button>
          </div>
          <div className="flex items-center justify-between rounded-lg glass-subtle px-3 py-2">
            <span className="text-xs text-slate-300">3D WebGL Backdrop</span>
            <button
              type="button"
              onClick={toggleQuality3D}
              className="rounded-md border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-1 font-mono text-[11px] text-cyan-200"
            >
              {highQuality3D ? "High 3D ON" : "Lite Mode"}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
