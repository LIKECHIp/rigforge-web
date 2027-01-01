"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ShieldCheck, Sparkles, CheckCircle2 } from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { getRegionConfig } from "@/lib/regions";
import { ProductCard } from "@/components/catalog/ProductCard";
import type { ProductDTO } from "@/lib/types";

interface HomeClientProps {
  counts: {
    products: number;
    datasetParts: number;
    storeListings: number;
  };
}

export function HomeClient({ counts }: HomeClientProps) {
  const activeDomain = useRigforgeStore((s) => s.activeDomain);
  const setActiveDomain = useRigforgeStore((s) => s.setActiveDomain);
  const region = useRigforgeStore((s) => s.region);

  const [featured, setFeatured] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setFeatured([]);
    setLoading(true);
    fetch(`/api/products?domain=${activeDomain}&region=${region}&featured=1&limit=8`, {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((d) => {
        if (!controller.signal.aborted && d.domain === activeDomain) {
          setFeatured(d.products ?? []);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setFeatured([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [activeDomain, region]);

  const regionCfg = getRegionConfig(region);
  const heroImage =
    activeDomain === "LAPTOP"
      ? "/images/hero-laptop.jpg"
      : activeDomain === "PHONE"
        ? "/images/hero-phone.jpg"
        : "/images/hero-pc.jpg";

  const heroMeta =
    activeDomain === "LAPTOP"
      ? {
          eyebrow: "ISOLATED LAPTOP INDEX",
          title: "Precision laptops.\nReal store prices.",
          sub: "Compare gaming rigs, OLED ultrabooks, and creator machines across verified retailers — zero synthetic markups.",
          cta: "Browse Laptops",
          href: "/laptops",
        }
      : activeDomain === "PHONE"
        ? {
            eyebrow: "ISOLATED MOBILE INDEX",
            title: "Flagship optics.\nZero overpay.",
            sub: "Real photos, camera & chipset specs, live prices, and IMEI inspection checklists before you buy new or pre-owned.",
            cta: "Browse Phones",
            href: "/phones",
          }
        : {
            eyebrow: "PC HARDWARE WORKBENCH · V4",
            title: "Build without\nguesswork.",
            sub: "Real-time compatibility across 66,778+ parts, live product photos, and verified store quotes with exact buy links.",
            cta: "Start PC Build",
            href: "/builder",
          };

  const newStores = regionCfg.stores.filter((s) => s.type === "NEW");
  const usedStores = regionCfg.stores.filter((s) => s.type === "USED");

  return (
    <div className="bg-[#09090B] text-[#F5F4F0]">
      {/* =================================================================
       * 1. FULL-BLEED EDITORIAL PHOTO HERO (NO 3D LOW-POLY BOX!)
       * ================================================================= */}
      <section className="relative w-full min-h-[78vh] lg:min-h-[84vh] flex flex-col justify-end overflow-hidden border-b border-white/[0.08]">
        <img
          src={heroImage}
          alt={heroMeta.eyebrow}
          className="absolute inset-0 h-full w-full object-cover object-center lg:object-right select-none"
        />
        {/* Clean editorial left + bottom gradient scrim */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(9,9,11,0.92) 0%, rgba(9,9,11,0.58) 46%, rgba(9,9,11,0.08) 100%), linear-gradient(0deg, rgba(9,9,11,0.94) 0%, rgba(9,9,11,0.12) 48%, rgba(9,9,11,0.28) 100%)",
          }}
        />

        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 sm:px-8 pt-24 pb-10 lg:pb-14 space-y-10">
          <div className="max-w-2xl space-y-6 animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.18] bg-black/50 backdrop-blur-md px-3.5 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#D4FF3A]" />
              <span className="mono-label text-[#F5F4F0]">{heroMeta.eyebrow}</span>
            </div>

            <h1 className="font-display text-[clamp(44px,6.8vw,92px)] font-bold leading-[0.94] tracking-[-0.045em] text-[#F5F4F0] whitespace-pre-line">
              {heroMeta.title}
            </h1>

            <p className="max-w-md text-[15px] sm:text-base leading-relaxed text-[#D4D4D8]">
              {heroMeta.sub}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href={heroMeta.href} className="btn-volt h-12 px-7 text-sm">
                {heroMeta.cta} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/ai-advisor" className="btn-ghost h-12 px-6 text-sm backdrop-blur-md">
                <Sparkles className="h-4 w-4 text-[#D4FF3A]" /> Ask AI Advisor
              </Link>
            </div>
          </div>

          {/* Minimalist 3-KPI anchor strip (Black Bulls Hardwary layout) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-0 rounded-2xl border border-white/[0.12] bg-[#111113]/82 backdrop-blur-xl divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] overflow-hidden max-w-3xl">
            <div className="px-6 py-4">
              <div className="font-display text-2xl sm:text-3xl font-bold text-[#D4FF3A] tabular-nums">
                {counts.datasetParts > 0 ? counts.datasetParts.toLocaleString() : "66,778"}
              </div>
              <div className="mono-label text-[#A1A1AA] mt-0.5">Real PC Parts Indexed</div>
            </div>
            <div className="px-6 py-4">
              <div className="font-display text-2xl sm:text-3xl font-bold text-[#F5F4F0] tabular-nums">
                {regionCfg.stores.length}
              </div>
              <div className="mono-label text-[#A1A1AA] mt-0.5">{regionCfg.name} Retailers Mapped</div>
            </div>
            <div className="px-6 py-4">
              <div className="font-display text-2xl sm:text-3xl font-bold text-emerald-400 tabular-nums">
                0 Fake
              </div>
              <div className="mono-label text-[#A1A1AA] mt-0.5">Live Verified Quotes &amp; Photos</div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
       * 2. BENTO PHOTOGRAPHY HARDWARE GALLERY (Dribbble Dark Hardware Style)
       * ================================================================= */}
      <section className="mx-auto max-w-[1440px] px-5 sm:px-8 py-16 sm:py-20 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="mono-label text-[#D4FF3A]">01 · EXPLORE HARDWARE</div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.035em] text-[#F5F4F0]">
              Pick your category.
            </h2>
          </div>
          <Link href="/builder" className="text-xs font-mono uppercase tracking-[0.14em] text-[#A1A1AA] hover:text-[#D4FF3A] flex items-center gap-1 transition">
            Open Full Workbench <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          {/* Large feature tile: GPUs */}
          <Link
            href="/builder"
            onClick={() => setActiveDomain("PC")}
            className="group relative md:col-span-7 h-72 sm:h-96 rounded-3xl overflow-hidden border border-white/[0.09] bg-[#111113]"
          >
            <img
              src="/images/cat-gpu.jpg"
              alt="Graphics Cards"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8 flex items-end justify-between gap-4">
              <div>
                <div className="mono-label text-[#D4FF3A]">PC BUILDER</div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                  Graphics Cards &amp; Core Rigs
                </h3>
                <p className="text-xs text-[#D4D4D8] mt-1">Live EliteHubs &amp; GameLoot quotes with exact product photos.</p>
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D4FF3A] text-[#09090B] transition-transform group-hover:rotate-45">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </Link>

          {/* Tall tile: Cabinets */}
          <Link
            href="/builder"
            onClick={() => setActiveDomain("PC")}
            className="group relative md:col-span-5 h-72 sm:h-96 rounded-3xl overflow-hidden border border-white/[0.09] bg-[#111113]"
          >
            <img
              src="/images/cat-case.jpg"
              alt="PC Cabinets and Cases"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-6 sm:p-8 flex items-end justify-between gap-4">
              <div>
                <div className="mono-label text-[#A1A1AA]">CHASSIS</div>
                <h3 className="font-display text-2xl font-bold text-white mt-1">PC Cabinets &amp; Airflow</h3>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-black/50 text-white">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </Link>

          {/* Bottom 2 equal editorial tiles: Laptops + Phones */}
          <Link
            href="/laptops"
            onClick={() => setActiveDomain("LAPTOP")}
            className="group relative md:col-span-6 h-64 sm:h-80 rounded-3xl overflow-hidden border border-white/[0.09] bg-[#111113]"
          >
            <img
              src="/images/hero-laptop.jpg"
              alt="Laptops"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-6 flex items-end justify-between">
              <div>
                <div className="mono-label text-[#D4FF3A]">ISOLATED HUB</div>
                <h3 className="font-display text-2xl font-bold text-white mt-1">Laptops</h3>
              </div>
              <span className="rounded-full border border-white/25 bg-black/50 px-3.5 py-1.5 text-xs text-white">
                Explore →
              </span>
            </div>
          </Link>

          <Link
            href="/phones"
            onClick={() => setActiveDomain("PHONE")}
            className="group relative md:col-span-6 h-64 sm:h-80 rounded-3xl overflow-hidden border border-white/[0.09] bg-[#111113]"
          >
            <img
              src="/images/hero-phone.jpg"
              alt="Mobile Phones"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-6 flex items-end justify-between">
              <div>
                <div className="mono-label text-[#D4FF3A]">ISOLATED HUB</div>
                <h3 className="font-display text-2xl font-bold text-white mt-1">Mobile Phones</h3>
              </div>
              <span className="rounded-full border border-white/25 bg-black/50 px-3.5 py-1.5 text-xs text-white">
                Explore →
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* =================================================================
       * 3. FEATURED HARDWARE STRIP (REAL PHOTOS + LIVE VERIFIED PRICES)
       * ================================================================= */}
      <section className="mx-auto max-w-[1440px] px-5 sm:px-8 py-12 space-y-8 border-t border-white/[0.08]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="mono-label text-emerald-400">
              02 · LIVE CATALOG · {regionCfg.name.toUpperCase()} ({regionCfg.currency})
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.035em] text-[#F5F4F0]">
              {activeDomain === "PC" ? "Featured PC Parts" : activeDomain === "LAPTOP" ? "Featured Laptops" : "Featured Phones"}
            </h2>
          </div>

          <div className="flex items-center gap-1 rounded-full border border-white/[0.1] bg-[#111113] p-1 text-xs">
            {(["PC", "LAPTOP", "PHONE"] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setActiveDomain(d)}
                className={`rounded-full px-3.5 py-1.5 font-medium transition cursor-pointer ${
                  activeDomain === d ? "bg-[#F5F4F0] text-[#09090B]" : "text-[#9A9A9E] hover:text-white"
                }`}
              >
                {d === "PC" ? "PC Parts" : d === "LAPTOP" ? "Laptops" : "Phones"}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-[420px] rounded-2xl skeleton-shimmer" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featured.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        )}
      </section>

      {/* =================================================================
       * 4. FULL-WIDTH EDITORIAL SPLIT — AI + NEW/USED STRATEGY
       * ================================================================= */}
      <section className="mx-auto max-w-[1440px] px-5 sm:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-white/[0.09] bg-[#111113]">
          <div className="lg:col-span-7 relative min-h-[300px] sm:min-h-[420px]">
            <img
              src="/images/cat-setup.jpg"
              alt="Minimalist PC Desk Setup"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
          <div className="lg:col-span-5 p-8 sm:p-12 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="mono-label text-[#D4FF3A]">03 · LIVE AI ARCHITECT</div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.035em] leading-[1.05] text-[#F5F4F0]">
                Ask in plain English. Get verified links.
              </h2>
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                Our Cloudflare Workers AI agent searches real retailer APIs before replying, remembers your conversation in D1, and refuses to make up fake ₹15,000 deals.
              </p>
            </div>
            <div className="space-y-3">
              {[
                "Live EliteHubs, PrimeABGB & GameLoot price checks",
                "Exact product URLs & real photographs",
                "Socket, DDR, wattage & used-part safety checks",
              ].map((line) => (
                <div key={line} className="flex items-center gap-2.5 text-xs text-[#E4E4E7]">
                  <CheckCircle2 className="h-4 w-4 text-[#D4FF3A] shrink-0" />
                  <span>{line}</span>
                </div>
              ))}
              <div className="pt-3">
                <Link href="/ai-advisor" className="btn-volt h-11 px-6 text-xs">
                  Open Live AI Advisor <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
       * 5. RETAILER INDEX
       * ================================================================= */}
      <section className="mx-auto max-w-[1440px] px-5 sm:px-8 pb-10">
        <div className="rounded-3xl border border-white/[0.08] bg-[#111113] p-6 sm:p-10 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="mono-label text-[#9A9A9E]">MAPPED RETAILERS · {regionCfg.name.toUpperCase()}</div>
              <h2 className="font-display text-2xl font-bold text-[#F5F4F0] mt-1">
                New Stores &amp; Pre-Owned Marketplaces
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" /> Honest Search Links When API Is Blocked
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <div className="mono-label text-emerald-400">Brand New ({newStores.length})</div>
              <div className="flex flex-wrap gap-2">
                {newStores.map((s) => (
                  <a
                    key={s.key}
                    href={s.homeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-white/[0.1] bg-[#09090B] px-3.5 py-1.5 text-xs text-[#E4E4E7] hover:border-[#D4FF3A] hover:text-[#D4FF3A] transition"
                  >
                    {s.name}
                  </a>
                ))}
              </div>
            </div>
            <div className="space-y-2.5">
              <div className="mono-label text-amber-400">Used / Refurbished ({usedStores.length})</div>
              <div className="flex flex-wrap gap-2">
                {usedStores.map((s) => (
                  <a
                    key={s.key}
                    href={s.homeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-white/[0.1] bg-[#09090B] px-3.5 py-1.5 text-xs text-[#E4E4E7] hover:border-amber-400 hover:text-amber-300 transition"
                  >
                    {s.name}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
