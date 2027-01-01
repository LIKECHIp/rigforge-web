"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  Cpu,
  Laptop,
  Smartphone,
  Sparkles,
  ShieldCheck,
  Database,
  Globe,
  ShoppingCart,
  Wrench,
  Zap,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { getRegionConfig } from "@/lib/regions";
import { domainMeta } from "@/lib/format";
import { ProductCard } from "@/components/catalog/ProductCard";
import type { ProductDTO } from "@/lib/types";

interface HomeClientProps {
  counts: {
    products: number;
    datasetParts: number;
    storeListings: number;
  };
}

const STORY_CHAPTERS = [
  {
    index: "01",
    eyebrow: "Compatibility Engine",
    title: "Every layer checked before you spend a rupee.",
    body: "As the rig separates in real time, RIGFORGE validates CPU-to-motherboard sockets, DDR4/DDR5 keying, cabinet clearance, cooler height, GPU transient wattage (+20% headroom), and CPU/GPU tier balance.",
    href: "/builder",
    cta: "Launch 18-Slot Builder",
    tags: ["AM4 / AM5 / LGA1700 / LGA1851", "20% PSU Headroom Rule", "Bottleneck Meter"],
  },
  {
    index: "02",
    eyebrow: "Hybrid Value Strategy",
    title: "Brand-new reliability. Pre-owned firepower.",
    body: "Buy your PSU, NVMe SSD, RAM, and case fresh with full distributor warranties — then source a stress-tested pre-owned GPU or CPU from verified regional marketplaces to unlock up to 35% more FPS.",
    href: "/ai-advisor",
    cta: "Run AI Build Architect",
    tags: ["All-New vs. Used vs. Hybrid", "FurMark & SMART Checklists", "Gemini Live Optional"],
  },
  {
    index: "03",
    eyebrow: "Zero-Mess Procurement",
    title: "Every store grouped. One synchronized build day.",
    body: "Combine parts, laptops, and phones from 14+ New & Used storefronts into one Unified Cart. Get COD / UPI / No-Cost EMI calculators, a synchronized arrival timeline, and tracked Ordered/Shipped/Delivered checkboxes.",
    href: "/checkout-planner",
    cta: "Open Checkout Planner",
    tags: ["Interactive 3/6/9/12m EMI", "Synchronized Timeline", "PDF & Markdown Export"],
  },
];

export function HomeClient({ counts }: HomeClientProps) {
  const activeDomain = useRigforgeStore((s) => s.activeDomain);
  const setActiveDomain = useRigforgeStore((s) => s.setActiveDomain);
  const region = useRigforgeStore((s) => s.region);
  const setAiDrawerOpen = useRigforgeStore((s) => s.setAiDrawerOpen);
  const setCommandOpen = useRigforgeStore((s) => s.setCommandOpen);

  const [featured, setFeatured] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeChapter, setActiveChapter] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const runwayRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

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

  // Passive rAF scroll choreography for pinned cinematic runway (zero overflow:hidden ancestors)
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = runwayRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, -rect.top / total));
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${Math.max(0.02, p)})`;
      }
      const idx = p < 0.36 ? 0 : p < 0.72 ? 1 : 2;
      setActiveChapter((prev) => (prev === idx ? prev : idx));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // GSAP scroll reveals for below-the-fold sections (respects prefers-reduced-motion)
  useEffect(() => {
    if (!rootRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>(".scroll-reveal").forEach((el) => {
        gsap.from(el, {
          y: 30,
          opacity: 0,
          duration: 0.72,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        });
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  const regionCfg = getRegionConfig(region);
  const dm = domainMeta(activeDomain);

  const heroCopy =
    activeDomain === "PC"
      ? {
          eyebrow: "01 // HARDWARE OS · 3D EXPLODED VIEW",
          line1: "Forge your rig.",
          line2: "Beat every store.",
          subtitle:
            "Real-time compatibility engineering paired with New & Pre-Owned multi-store pricing across 66,778+ indexed PC components.",
          ctaHref: "/builder",
          ctaLabel: "Launch Builder",
          gradientCls: "text-gradient-cyan",
          accentDot: "#00E5FF",
        }
      : activeDomain === "LAPTOP"
        ? {
            eyebrow: "01 // ISOLATED CATALOG · LAPTOPS ONLY",
            line1: "Every laptop.",
            line2: "Verified price.",
            subtitle:
              "Gaming rigs, OLED ultrabooks, creator workstations, and certified refurbished deals — zero PC parts or phones cluttering your feed.",
            ctaHref: "/laptops",
            ctaLabel: "Browse Laptops",
            gradientCls: "text-gradient-amber",
            accentDot: "#FFB020",
          }
        : {
            eyebrow: "01 // ISOLATED CATALOG · PHONES ONLY",
            line1: "Flagship optics.",
            line2: "Zero overpay.",
            subtitle:
              "Camera monsters, esports flagships, and verified pre-owned devices with IMEI safety checklists and live EMI comparison.",
            ctaHref: "/phones",
            ctaLabel: "Browse Phones",
            gradientCls: "text-gradient-emerald",
            accentDot: "#10B981",
          };

  const newStores = regionCfg.stores.filter((s) => s.type === "NEW" && s.domains.includes(activeDomain));
  const usedStores = regionCfg.stores.filter((s) => s.type === "USED" && s.domains.includes(activeDomain));
  const currentChapter = STORY_CHAPTERS[activeChapter];

  const jumpToChapter = (idx: number) => {
    const el = runwayRef.current;
    if (!el) return;
    const total = Math.max(0, el.offsetHeight - window.innerHeight);
    const targetY = el.offsetTop + total * (idx === 0 ? 0.14 : idx === 1 ? 0.52 : 0.88);
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  return (
    <div ref={rootRef} className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8">
      {/* =====================================================================
       * FIRST SCREEN — MotionSites single-idea restraint:
       * Eyebrow -> Giant tight-tracked masked H1 -> 1 concise sub ->
       * .btn-roll + .btn-chrome -> quiet pipe-separated bottom stat strip.
       * Right viewport stays completely open for the 3D hardware rig.
       * ===================================================================== */}
      <section className="relative min-h-[calc(100dvh-4rem)] flex flex-col justify-between py-12 lg:py-16">
        {/* Subtle giant editorial wordmark behind hero (dark hardware studio aesthetic) */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none hidden lg:block absolute inset-x-0 top-1/2 -translate-y-1/2 font-display text-[clamp(110px,15vw,210px)] font-bold tracking-[-0.06em] text-white/[0.024] leading-none whitespace-nowrap overflow-hidden"
        >
          {activeDomain === "PC" ? "RIGFORGE" : activeDomain === "LAPTOP" ? "PORTABLE" : "OPTICS"}
        </div>

        <div className="my-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 max-w-2xl space-y-6">
          <div className="animate-line-rise inline-flex items-center gap-2.5 liquid-glass rounded-full px-3.5 py-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: heroCopy.accentDot,
                boxShadow: `0 0 12px ${heroCopy.accentDot}`,
              }}
            />
            <span className="mono-eyebrow text-slate-200">{heroCopy.eyebrow}</span>
          </div>

          <h1 className="font-display text-[clamp(44px,6.3vw,88px)] font-medium leading-[0.95] tracking-[-0.04em] text-white hero-text-shadow">
            <span className="block overflow-hidden">
              <span className="block animate-line-rise" style={{ animationDelay: "0.08s" }}>
                {heroCopy.line1}
              </span>
            </span>
            <span className="block overflow-hidden mt-1">
              <span
                className={`block animate-line-rise ${heroCopy.gradientCls}`}
                style={{ animationDelay: "0.18s" }}
              >
                {heroCopy.line2}
              </span>
            </span>
          </h1>

          <p
            className="animate-line-rise max-w-[440px] text-[15.5px] sm:text-[17px] leading-[1.58] text-slate-300/90"
            style={{ animationDelay: "0.28s" }}
          >
            {heroCopy.subtitle}
          </p>

          <div
            className="animate-line-rise flex flex-wrap items-center gap-3 pt-2"
            style={{ animationDelay: "0.36s" }}
          >
            {/* MotionSites text-roll pill CTA with rotating arrow chip */}
            <Link href={heroCopy.ctaHref} className="btn-roll">
              <span className="btn-roll__label">
                <span className="btn-roll__inner">
                  <span>{heroCopy.ctaLabel}</span>
                  <span aria-hidden="true">{heroCopy.ctaLabel}</span>
                </span>
              </span>
              <span className="btn-roll__chip" aria-hidden="true">
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>

            {/* MotionSites liquid-metal chrome sweep button */}
            <button
              type="button"
              onClick={() => setAiDrawerOpen(true)}
              className="btn-chrome cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>AI Build Advisor</span>
            </button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-mono text-slate-400 hover:text-cyan-200 transition cursor-pointer"
            >
              <span>Search</span>
              <kbd className="rounded border border-white/15 bg-black/40 px-1.5 py-0.5 text-[10px] text-slate-300">
                ⌘K
              </kbd>
            </button>
          </div>
          </div>

          {/* Floating live telemetry preview card anchored cleanly below-right of the 3D viewport (BuildCores pattern) */}
          <div className="hidden lg:flex lg:col-span-5 justify-end pb-4">
            <div className="liquid-glass rounded-2xl p-4 w-72 space-y-2.5 border border-white/[0.09]">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-slate-400">Live Backend Telemetry</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-2 py-0.5 font-mono text-[9px] text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> D1 Online
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-left">
                <div className="rounded-lg bg-black/30 border border-white/[0.07] px-2.5 py-2">
                  <div className="font-mono text-[9px] text-slate-400">INDEXED SPECS</div>
                  <div className="font-mono text-sm font-bold text-white tabular-nums">
                    {counts.datasetParts > 0 ? counts.datasetParts.toLocaleString() : "66,778"}
                  </div>
                </div>
                <div className="rounded-lg bg-black/30 border border-white/[0.07] px-2.5 py-2">
                  <div className="font-mono text-[9px] text-slate-400">AI ENGINE</div>
                  <div className="font-mono text-xs font-bold text-cyan-300 mt-0.5">Llama 3.3 Live</div>
                </div>
              </div>
              <div className="text-[10px] text-slate-400 leading-snug">
                Zero synthetic prices · Real EliteHubs, PrimeABGB &amp; GameLoot API quotes.
              </div>
            </div>
          </div>
        </div>

        {/* Quiet pipe-separated stat strip pinned to the bottom of the first screen */}
        <div
          className="animate-line-rise mt-10 pt-5 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[12px] text-slate-300/85 font-mono tabular-nums"
          style={{ animationDelay: "0.48s" }}
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span>
              <strong className="text-white font-semibold">
                {counts.datasetParts > 0 ? counts.datasetParts.toLocaleString() : "66,778"}
              </strong>{" "}
              PC parts indexed
            </span>
            <span className="hidden sm:inline text-white/20">|</span>
            <span>
              <strong className="text-white font-semibold">{regionCfg.stores.length}</strong>{" "}
              {regionCfg.name} stores mapped
            </span>
            <span className="hidden sm:inline text-white/20">|</span>
            <span>
              <strong className="text-white font-semibold">18</strong> builder slots
            </span>
            <span className="hidden sm:inline text-white/20">|</span>
            <span>
              <strong className="text-amber-300 font-semibold">New + Used</strong> hybrid engine
            </span>
          </div>
          <span className="text-[10px] uppercase tracking-[0.2em] text-cyan-300/80 hidden md:inline">
            Scroll to explode hardware ↓
          </span>
        </div>
      </section>

      {/* =====================================================================
       * CINEMATIC PINNED SCROLL RUNWAY (Auvane + Emberbun style)
       * Left liquid-glass chapter card updates seamlessly as the 3D WebGL
       * PC / Laptop / Phone explodes apart behind the right half.
       * ===================================================================== */}
      <section
        ref={runwayRef}
        aria-label="Hardware Architecture Story"
        className="relative h-[220vh] my-4"
      >
        <div className="sticky top-16 h-[calc(100vh-4rem)] flex items-center">
          <div className="w-full max-w-xl liquid-glass rounded-[28px] p-6 sm:p-8 space-y-6">
            {/* Scroll progress hairline + interactive chapter tabs */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="mono-eyebrow text-cyan-300">
                  {`${currentChapter.index} // ${currentChapter.eyebrow}`}
                </span>
                <div className="flex items-center gap-1.5">
                  {STORY_CHAPTERS.map((ch, idx) => (
                    <button
                      key={ch.index}
                      type="button"
                      onClick={() => jumpToChapter(idx)}
                      aria-label={`Jump to chapter ${ch.index}`}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        activeChapter === idx ? "w-7 bg-cyan-300" : "w-2 bg-white/25 hover:bg-white/45"
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div className="h-[2px] w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  ref={progressBarRef}
                  className="h-full w-full origin-left bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 transition-transform duration-100"
                  style={{ transform: "scaleX(0.05)" }}
                />
              </div>
            </div>

            <div key={currentChapter.index} className="space-y-4">
              <h2 className="font-display text-2xl sm:text-4xl font-medium leading-[1.06] tracking-[-0.03em] text-white">
                {currentChapter.title}
              </h2>
              <p className="text-sm sm:text-[15px] leading-[1.6] text-slate-300/90">
                {currentChapter.body}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {currentChapter.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-white/[0.12] bg-white/[0.04] px-3 py-1 font-mono text-[10px] text-slate-200"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/[0.08]">
              <Link
                href={currentChapter.href}
                className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-200 hover:text-white transition group"
              >
                <span>{currentChapter.cta}</span>
                <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <span className="font-mono text-[10px] text-slate-500">
                {activeDomain === "PC" ? "LIVE 3D EXPLODE" : activeDomain === "LAPTOP" ? "HINGE & OLED" : "OPTICS STACK"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* DOMAIN ISOLATION PORTALS */}
      <section className="scroll-reveal grid grid-cols-1 md:grid-cols-3 gap-4 py-10">
        {[
          {
            idx: "01",
            domain: "PC" as const,
            href: "/builder",
            icon: Cpu,
            title: "PC Builds & Parts",
            desc: "18-slot compatibility builder, wattage + 20% headroom, bottleneck analysis & 66,778+ archive search.",
            iconCls: "text-cyan-300 bg-cyan-500/15 border-cyan-400/35",
            cta: "Open PC Builder",
          },
          {
            idx: "02",
            domain: "LAPTOP" as const,
            href: "/laptops",
            icon: Laptop,
            title: "Laptops Hub",
            desc: "Gaming, OLED Ultrabooks, Creator Workstations & Student picks — 100% isolated from parts & phones.",
            iconCls: "text-amber-300 bg-amber-500/15 border-amber-400/35",
            cta: "Explore Laptops",
          },
          {
            idx: "03",
            domain: "PHONE" as const,
            href: "/phones",
            icon: Smartphone,
            title: "Mobile Phones",
            desc: "Flagships, 200MP camera champions, esports phones & certified refurbished buys with IMEI checklists.",
            iconCls: "text-emerald-300 bg-emerald-500/15 border-emerald-400/35",
            cta: "Explore Phones",
          },
        ].map((card) => {
          const Icon = card.icon;
          const active = activeDomain === card.domain;
          return (
            <Link
              key={card.domain}
              href={card.href}
              onClick={() => setActiveDomain(card.domain)}
              className={`liquid-glass liquid-glass-hover rounded-[24px] p-6 space-y-5 block ${
                active ? "ring-1 ring-cyan-400/35" : ""
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl border ${card.iconCls}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="mono-eyebrow text-slate-400">
                  {card.idx} {active ? "· ACTIVE" : ""}
                </span>
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-xl font-medium tracking-[-0.02em] text-white">{card.title}</h2>
                <p className="text-xs text-slate-300/80 leading-relaxed">{card.desc}</p>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white group">
                <span>{card.cta}</span>
                <ArrowRight className="h-3.5 w-3.5 text-cyan-300" />
              </div>
            </Link>
          );
        })}
      </section>

      {/* FEATURED DEALS (STRICTLY ISOLATED TO ACTIVE DOMAIN) */}
      <section className="scroll-reveal py-12 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="mono-eyebrow text-cyan-300">
              Featured in {dm.label} · {regionCfg.name}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.03em] text-white">
              Top Value Picks (New vs. Pre-Owned)
            </h2>
          </div>
          <Link
            href={heroCopy.ctaHref}
            className="btn-chrome !h-10 !px-5 !text-xs"
          >
            <span>View All {dm.short}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-72 rounded-2xl skeleton-shimmer" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featured.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        )}
      </section>

      {/* REGIONAL STORE COVERAGE */}
      <section className="scroll-reveal py-10">
        <div className="liquid-glass rounded-[30px] p-6 sm:p-10 space-y-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 mono-eyebrow text-amber-300">
                <Globe className="h-3.5 w-3.5" /> Region-Aware Store Engine · {regionCfg.name} ({regionCfg.currency})
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.03em] text-white">
                Mapped New Retailers &amp; Second-Hand Marketplaces
              </h2>
            </div>
            <Link
              href="/checkout-planner"
              className="btn-roll !bg-amber-400 hover:!bg-amber-300 !shadow-[0_0_24px_rgba(255,176,32,0.28)]"
            >
              <span className="btn-roll__label">
                <span className="btn-roll__inner">
                  <span>Checkout Planner</span>
                  <span aria-hidden="true">Checkout Planner</span>
                </span>
              </span>
              <span className="btn-roll__chip !text-amber-300" aria-hidden="true">
                <ShoppingCart className="h-4 w-4" />
              </span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="mono-eyebrow text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" /> Brand New / Authorized ({newStores.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {newStores.map((s) => (
                  <a
                    key={s.key}
                    href={s.homeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-emerald-400/25 bg-emerald-500/[0.06] px-3.5 py-1.5 text-xs font-medium text-emerald-100 hover:border-emerald-300/60 transition"
                  >
                    {s.name}
                    <span className="ml-2 font-mono text-[10px] text-emerald-300/75">{s.deliveryDaysMin}-{s.deliveryDaysMax}d</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="mono-eyebrow text-amber-300 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" /> Used / Pre-Owned / Refurbished ({usedStores.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {usedStores.map((s) => (
                  <a
                    key={s.key}
                    href={s.homeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-amber-400/25 bg-amber-500/[0.06] px-3.5 py-1.5 text-xs font-medium text-amber-100 hover:border-amber-300/60 transition"
                  >
                    {s.name}
                    <span className="ml-2 font-mono text-[10px] text-amber-300/75">{s.deliveryDaysMin}-{s.deliveryDaysMax}d</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COMMAND CAPABILITIES */}
      <section className="scroll-reveal grid grid-cols-1 md:grid-cols-3 gap-4 py-8">
        {[
          {
            idx: "01",
            icon: Wrench,
            title: "Zero-Conflict Compatibility",
            body: "Instant socket, DDR4/DDR5, cabinet form factor, GPU clearance, cooler height, PSU +20% headroom, and CPU/GPU tier balance checks.",
            href: "/builder",
          },
          {
            idx: "02",
            icon: Zap,
            title: "Zero-Mess Multi-Store Checkout",
            body: "Auto-groups your Unified Cart by store with COD / UPI / No-Cost EMI calculator, synchronized arrival timeline, and printable PDF roadmap.",
            href: "/checkout-planner",
          },
          {
            idx: "03",
            icon: Database,
            title: "Real Open-Dataset Backbone",
            body: `Backed by ${counts.datasetParts.toLocaleString()} indexed records from docyx/pc-part-dataset (MIT), plus persistent Cloudflare D1 storage, Workers AI, and live public store APIs with zero fake prices.`,
            href: "/ai-advisor",
          },
        ].map((f) => {
          const Icon = f.icon;
          return (
            <Link
              key={f.title}
              href={f.href}
              className="liquid-glass liquid-glass-hover rounded-[22px] p-6 space-y-3 block"
            >
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5 text-cyan-300" />
                <span className="mono-eyebrow text-slate-500">{f.idx}</span>
              </div>
              <h3 className="font-display text-base font-medium text-white">{f.title}</h3>
              <p className="text-xs text-slate-300/80 leading-relaxed">{f.body}</p>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
