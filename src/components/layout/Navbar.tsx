"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  ShoppingBag,
  Globe,
  User,
  ChevronDown,
  Menu,
  X,
  ArrowUpRight,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { REGION_LIST, getRegionConfig } from "@/lib/regions";
import { cn } from "@/lib/format";
import type { Domain, RegionCode } from "@/lib/types";

const NAV_LINKS: { label: string; href: string; domain?: Domain }[] = [
  { label: "Builder", href: "/builder", domain: "PC" },
  { label: "Laptops", href: "/laptops", domain: "LAPTOP" },
  { label: "Phones", href: "/phones", domain: "PHONE" },
  { label: "AI Advisor", href: "/ai-advisor" },
  { label: "Checkout", href: "/checkout-planner" },
  { label: "Dashboard", href: "/dashboard" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const setActiveDomain = useRigforgeStore((s) => s.setActiveDomain);
  const region = useRigforgeStore((s) => s.region);
  const setRegion = useRigforgeStore((s) => s.setRegion);
  const cart = useRigforgeStore((s) => s.cart);
  const user = useRigforgeStore((s) => s.user);
  const setCommandOpen = useRigforgeStore((s) => s.setCommandOpen);
  const setCartDrawerOpen = useRigforgeStore((s) => s.setCartDrawerOpen);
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

  const handleRegionSelect = (code: RegionCode) => {
    setRegion(code, true);
    setRegionOpen(false);
    const cfg = getRegionConfig(code);
    showToast(`Region switched to ${cfg.name} (${cfg.currency})`, "cyan");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#09090B]/90 backdrop-blur-xl no-print">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-5 sm:px-8">
        {/* Clean Editorial Wordmark (NO glowing neon icon!) */}
        <Link
          href="/"
          onClick={() => setActiveDomain("PC")}
          className="font-display text-xl font-bold tracking-[-0.045em] text-[#F5F4F0] shrink-0"
          aria-label="RIGFORGE Home"
        >
          RIGFORGE<span className="text-[#D4FF3A]">®</span>
        </Link>

        {/* Pill-Encapsulated Center Nav (Black Bulls / Hardwary inspired) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-1 rounded-full border border-white/[0.09] bg-[#111113] p-1"
        >
          {NAV_LINKS.map((item) => {
            const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => {
                  if (item.domain) setActiveDomain(item.domain);
                }}
                className={cn(
                  "rounded-full px-4 py-1.5 text-xs font-medium transition whitespace-nowrap",
                  isActive
                    ? "bg-[#F5F4F0] text-[#09090B] font-semibold"
                    : "text-[#A1A1AA] hover:text-[#F5F4F0]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Minimal Utility Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#111113] px-3 py-1.5 text-xs text-[#A1A1AA] hover:border-white/25 hover:text-white transition cursor-pointer"
            aria-label="Search hardware"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Search</span>
            <kbd className="hidden md:inline font-mono text-[10px] text-[#71717A]">⌘K</kbd>
          </button>

          <div className="relative" ref={regionRef}>
            <button
              type="button"
              onClick={() => setRegionOpen((v) => !v)}
              className="flex items-center gap-1 rounded-full border border-white/[0.1] bg-[#111113] px-3 py-1.5 text-xs font-mono text-[#F5F4F0] hover:border-white/25 cursor-pointer"
              aria-haspopup="listbox"
              aria-expanded={regionOpen}
            >
              <Globe className="h-3 w-3 text-[#9A9A9E]" />
              <span>{regionCfg.code}</span>
              <span className="hidden sm:inline text-[#9A9A9E]">{regionCfg.symbol.trim()}</span>
              <ChevronDown className="h-3 w-3 text-[#71717A]" />
            </button>

            {regionOpen && (
              <div
                role="listbox"
                aria-label="Select region and currency"
                className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#111113] p-1.5 shadow-2xl border border-white/[0.12] z-50"
              >
                {REGION_LIST.map((r) => (
                  <button
                    key={r.code}
                    type="button"
                    role="option"
                    aria-selected={r.code === regionCfg.code}
                    onClick={() => handleRegionSelect(r.code)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition cursor-pointer",
                      r.code === regionCfg.code
                        ? "bg-[#D4FF3A] text-[#09090B] font-semibold"
                        : "text-[#D4D4D8] hover:bg-white/[0.06]"
                    )}
                  >
                    <span>{r.name}</span>
                    <span className="font-mono text-[11px]">{r.currency}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] bg-[#111113] text-[#D4D4D8] hover:border-white/30 hover:text-white cursor-pointer"
            title={mounted && user ? user.name : "Sign In"}
            aria-label="Account"
          >
            <User className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="btn-volt px-3.5 py-1.5 text-xs cursor-pointer"
            aria-label={`Open Bag (${cartCount} items)`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Bag</span>
            <span className="font-mono tabular-nums">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="flex lg:hidden h-8 w-8 items-center justify-center rounded-full border border-white/[0.1] bg-[#111113] text-white cursor-pointer"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-white/[0.08] bg-[#09090B] px-5 py-4 space-y-2">
          {NAV_LINKS.map((item) => (
            <button
              key={item.href}
              type="button"
              onClick={() => {
                if (item.domain) setActiveDomain(item.domain);
                setMobileMenuOpen(false);
                router.push(item.href);
              }}
              className="flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-[#111113] px-4 py-3 text-sm font-medium text-[#F5F4F0] cursor-pointer"
            >
              <span>{item.label}</span>
              <ArrowUpRight className="h-4 w-4 text-[#71717A]" />
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
