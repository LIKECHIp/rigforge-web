"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Send,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ShoppingCart,
  Wrench,
  ExternalLink,
  Cpu,
  Laptop,
  Smartphone,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { conditionMeta, domainMeta, formatMoney } from "@/lib/format";
import { getRegionConfig } from "@/lib/regions";
import type {
  AIBuildOption,
  AIRecommendationResponse,
  BuildState,
  CartItem,
  PCSlotKey,
  ProductDTO,
} from "@/lib/types";

const PRESETS: Record<"PC" | "LAPTOP" | "PHONE", string[]> = {
  PC: [
    "I need a PC for 1080p gaming, OBS streaming, and local AI under ₹55,000 in India",
    "Best 1440p AM5 gaming build under $1,200 with upgrade path",
    "Quiet video editing + Blender workstation under ₹95,000",
  ],
  LAPTOP: [
    "Best RTX 4060 gaming + college laptop under ₹85,000",
    "Featherweight OLED coding ultrabook with 14+ hr battery under $1,000",
    "Certified refurbished creator MacBook for 4K editing",
  ],
  PHONE: [
    "Best camera phone under ₹30,000 in India",
    "Flagship Snapdragon 8 Elite gaming phone under ₹60,000",
    "Compact everyday phone with 7-year updates under $500",
  ],
};

export function AIAdvisorWorkspace({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const router = useRouter();
  const activeDomain = useRigforgeStore((s) => s.activeDomain);
  const region = useRigforgeStore((s) => s.region);
  const replaceBuild = useRigforgeStore((s) => s.replaceBuild);
  const addManyToCart = useRigforgeStore((s) => s.addManyToCart);
  const showToast = useRigforgeStore((s) => s.showToast);

  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AIRecommendationResponse | null>(null);
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  const dm = domainMeta(activeDomain);
  const regionCfg = getRegionConfig(region);
  const DomainIcon = activeDomain === "PC" ? Cpu : activeDomain === "LAPTOP" ? Laptop : Smartphone;

  const runAdvisor = async (customQuery?: string) => {
    const q = (customQuery ?? prompt).trim();
    if (!q) return;
    setPrompt(q);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/recommend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q, domain: activeDomain, region }),
      });
      const data = (await res.json()) as AIRecommendationResponse & { error?: string };
      if (!res.ok) throw new Error(data.error || "AI advisor failed");
      setResult(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not generate recommendation", "rose");
    } finally {
      setLoading(false);
    }
  };

  const resolveProductsForOption = async (option: AIBuildOption): Promise<ProductDTO[]> => {
    const res = await fetch(`/api/products?domain=${activeDomain}&region=${region}&limit=200`);
    const data = await res.json();
    const list: ProductDTO[] = data.products ?? [];
    const byId = new Map(list.map((p) => [p.id, p]));
    return option.items
      .map((it) => (it.productId ? byId.get(it.productId) : list.find((p) => p.name.toLowerCase() === it.name.toLowerCase())))
      .filter((x): x is ProductDTO => Boolean(x));
  };

  const handleLoadIntoBuilder = async (option: AIBuildOption) => {
    if (activeDomain !== "PC") {
      await handleAddAllToCart(option);
      return;
    }
    setLoadingAction(`load-${option.mode}`);
    try {
      const res = await fetch(`/api/products?domain=PC&region=${region}&limit=200`);
      const data = await res.json();
      const list: ProductDTO[] = data.products ?? [];
      const byId = new Map(list.map((p) => [p.id, p]));
      const nextBuild: BuildState = {};

      for (const item of option.items) {
        const prod =
          (item.productId && byId.get(item.productId)) ||
          list.find((p) => p.name.toLowerCase().includes(item.name.toLowerCase().slice(0, 14)));
        if (!prod) continue;
        const slot = (item.slot as PCSlotKey) || (prod.category as PCSlotKey);
        const preferred =
          item.condition === "USED" || item.condition === "REFURBISHED"
            ? prod.bestUsedListing ?? prod.bestOverallListing
            : prod.bestNewListing ?? prod.bestOverallListing;
        if (!preferred) continue;
        nextBuild[slot] = {
          product: prod,
          conditionMode:
            option.mode === "new" ? "NEW_ONLY" : option.mode === "used" ? "USED_ONLY" : "BEST_VALUE",
          selectedListing: preferred,
        };
      }

      replaceBuild(nextBuild);
      showToast(`Loaded ${option.label} into PC Builder!`, "emerald");
      onNavigate?.();
      router.push("/builder");
    } catch {
      showToast("Could not load build into Builder", "rose");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleAddAllToCart = async (option: AIBuildOption) => {
    setLoadingAction(`cart-${option.mode}`);
    try {
      const prods = await resolveProductsForOption(option);
      const cartItems: CartItem[] = [];
      for (const it of option.items) {
        const prod = prods.find((p) => p.id === it.productId || p.name.toLowerCase() === it.name.toLowerCase());
        const listing =
          prod?.listings.find((l) => l.storeName === it.storeName) ??
          (it.condition === "USED" || it.condition === "REFURBISHED" ? prod?.bestUsedListing : prod?.bestNewListing) ??
          prod?.bestOverallListing;
        if (prod && listing) {
          cartItems.push({
            id: `${prod.id}::${listing.storeKey}::${listing.condition}`,
            productId: prod.id,
            slug: prod.slug,
            name: prod.name,
            brand: prod.brand,
            domain: prod.domain,
            category: prod.category,
            condition: listing.condition,
            storeKey: listing.storeKey,
            storeName: listing.storeName,
            storeType: listing.storeType,
            region: listing.region,
            currency: listing.currency,
            unitPrice: listing.priceLocal,
            shippingCost: listing.shippingCost,
            quantity: 1,
            deliveryDaysMin: listing.deliveryDaysMin,
            deliveryDaysMax: listing.deliveryDaysMax,
            deliveryLabel: listing.deliveryLabel,
            paymentMethods: listing.paymentMethods,
            url: listing.url,
            sellerRating: listing.sellerRating,
          });
        }
      }
      if (cartItems.length === 0) {
        showToast("No matching store listings found to add", "amber");
        return;
      }
      addManyToCart(cartItems);
      onNavigate?.();
    } catch {
      showToast("Failed adding items to cart", "rose");
    } finally {
      setLoadingAction(null);
    }
  };

  const renderOptionCard = (option: AIBuildOption, highlighted: boolean) => (
    <div
      key={option.mode}
      className={`rounded-2xl border p-4 space-y-3 ${
        highlighted
          ? "border-cyan-400/50 bg-cyan-500/[0.07] shadow-[0_0_32px_rgba(0,229,255,0.12)]"
          : "border-white/[0.09] bg-white/[0.03]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="font-display text-sm font-bold text-white">{option.label}</h3>
            {highlighted && (
              <span className="rounded-full bg-cyan-400 px-2 py-0.5 font-mono text-[9px] font-bold text-[#07090F]">
                BEST VALUE
              </span>
            )}
            {option.savingsPct && option.savingsPct > 0 && (
              <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 font-mono text-[9px] font-semibold text-amber-300">
                SAVE ~{option.savingsPct}%
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">{option.summary}</p>
        </div>
        <div className="text-right shrink-0">
          <div className="font-mono text-base font-bold text-white">
            {formatMoney(option.totalLocal, option.currency)}
          </div>
          {option.estimatedWattage ? (
            <div className="font-mono text-[10px] text-slate-400">~{option.estimatedWattage}W load</div>
          ) : null}
        </div>
      </div>

      {/* Parts list */}
      <div className="space-y-1.5">
        {option.items.map((it, idx) => {
          const cond = conditionMeta(it.condition);
          return (
            <div
              key={`${option.mode}-${idx}`}
              className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-black/25 px-2.5 py-2 text-[11px]"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono uppercase text-[9px] text-slate-500">{it.slot}</span>
                  <span className="font-medium text-slate-100 truncate">{it.name}</span>
                  <span className={`rounded-full border px-1.5 py-0.5 font-mono text-[8px] ${cond.className}`}>
                    {cond.short}
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 truncate">{it.reason} · {it.storeName}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono font-semibold text-white">
                  {formatMoney(it.priceLocal, option.currency)}
                </span>
                <a
                  href={it.storeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-300 hover:text-cyan-200"
                  aria-label={`Open ${it.storeName} for ${it.name}`}
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Pros / Cons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
        <div className="space-y-1">
          {option.pros.slice(0, 3).map((p, i) => (
            <div key={i} className="flex items-start gap-1.5 text-emerald-200/90">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <span>{p}</span>
            </div>
          ))}
        </div>
        <div className="space-y-1">
          {option.cons.slice(0, 2).map((c, i) => (
            <div key={i} className="flex items-start gap-1.5 text-amber-200/85">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
              <span>{c}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Used-buying safety checklist */}
      {option.safetyChecklist && option.safetyChecklist.length > 0 && (
        <div className="rounded-xl border border-amber-400/20 bg-amber-500/[0.05] p-3 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-amber-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Pre-Owned Safety Checklist
          </div>
          <ul className="space-y-1 text-[11px] text-amber-100/80 list-disc list-inside">
            {option.safetyChecklist.slice(0, 4).map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      {/* One-Click Action Buttons */}
      <div className="flex flex-wrap gap-2 pt-1">
        {activeDomain === "PC" && (
          <button
            type="button"
            disabled={loadingAction !== null}
            onClick={() => handleLoadIntoBuilder(option)}
            className="flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3 py-2 text-[11px] font-bold text-[#07090F] hover:bg-cyan-300 disabled:opacity-60 cursor-pointer"
          >
            <Wrench className="h-3.5 w-3.5" />
            {loadingAction === `load-${option.mode}`
              ? "Loading…"
              : `Load ${option.mode === "new" ? "New" : option.mode === "used" ? "Used" : "Hybrid"} Build into Builder`}
          </button>
        )}
        <button
          type="button"
          disabled={loadingAction !== null}
          onClick={() => handleAddAllToCart(option)}
          className="flex items-center gap-1.5 rounded-lg border border-white/[0.15] bg-white/[0.06] px-3 py-2 text-[11px] font-semibold text-white hover:border-cyan-400/45 hover:bg-cyan-500/12 disabled:opacity-60 cursor-pointer"
        >
          <ShoppingCart className="h-3.5 w-3.5 text-cyan-300" />
          {loadingAction === `cart-${option.mode}` ? "Adding…" : "Add All to Unified Cart"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Context lock banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.09] bg-white/[0.03] px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <DomainIcon className="h-4 w-4" style={{ color: dm.accent }} />
          <span className="text-slate-200 font-medium">
            Isolated to <strong className="text-white">{dm.label}</strong>
          </span>
          <span className="text-slate-500">·</span>
          <span className="font-mono text-[11px] text-cyan-300">{regionCfg.name} ({regionCfg.currency})</span>
        </div>
        {result && (
          <span className="rounded-full border border-emerald-400/35 bg-emerald-500/12 px-2.5 py-0.5 font-mono text-[10px] text-emerald-300">
            {result.source === "gemini" ? "Gemini Live AI" : "Deterministic Local Advisor"}
          </span>
        )}
      </div>

      {/* Prompt Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runAdvisor();
        }}
        className="rounded-2xl glass-panel p-3 space-y-2.5"
      >
        <textarea
          rows={compact ? 2 : 3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={PRESETS[activeDomain][0]}
          className="w-full resize-none bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none px-1"
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5">
          <div className="flex flex-wrap gap-1.5">
            {PRESETS[activeDomain].map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => runAdvisor(p)}
                className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[10px] text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200 cursor-pointer truncate max-w-[260px]"
              >
                {p}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="flex items-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-[#07090F] shadow-[0_0_20px_rgba(0,229,255,0.24)] hover:bg-cyan-300 disabled:opacity-50 cursor-pointer"
          >
            {loading ? <Sparkles className="h-3.5 w-3.5 animate-pulse" /> : <Send className="h-3.5 w-3.5" />}
            {loading ? "Architecting…" : "Generate Brief"}
          </button>
        </div>
      </form>

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3">
          <div className="h-24 rounded-2xl skeleton-shimmer" />
          <div className={`grid gap-3 ${compact ? "grid-cols-1" : "grid-cols-1 xl:grid-cols-3"}`}>
            <div className="h-64 rounded-2xl skeleton-shimmer" />
            <div className="h-64 rounded-2xl skeleton-shimmer" />
            <div className="h-64 rounded-2xl skeleton-shimmer" />
          </div>
        </div>
      )}

      {/* Results */}
      {!loading && result && (
        <div className="space-y-4">
          {/* Best Choice Verdict */}
          <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-r from-amber-500/[0.1] via-cyan-500/[0.06] to-transparent p-4 space-y-2">
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.14em] text-amber-300">
              <Sparkles className="h-3.5 w-3.5" /> Best Choice Verdict · {result.headline}
            </div>
            <p className="text-sm text-slate-100 leading-relaxed">{result.verdict.replace(/\*\*/g, "")}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {result.recommendedStores.map((s) => (
                <span key={s} className="rounded-full border border-white/[0.12] bg-black/30 px-2.5 py-0.5 font-mono text-[10px] text-slate-200">
                  {s}
                </span>
              ))}
            </div>
          </div>

          <div className={`grid gap-4 ${compact ? "grid-cols-1" : "grid-cols-1 xl:grid-cols-3"}`}>
            {renderOptionCard(result.hybrid, true)}
            {renderOptionCard(result.allNew, false)}
            {renderOptionCard(result.allUsed, false)}
          </div>
        </div>
      )}
    </div>
  );
}
