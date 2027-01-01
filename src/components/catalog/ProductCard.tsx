"use client";

import React, { useState } from "react";
import {
  Star,
  ShoppingCart,
  ExternalLink,
  Store,
  Plus,
  Zap,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { categoryLabel, conditionMeta, formatMoney, formatRelativeTime } from "@/lib/format";
import { getRegionConfig } from "@/lib/regions";
import type { ProductDTO, StoreListingDTO } from "@/lib/types";

interface ProductCardProps {
  product: ProductDTO;
  actionLabel?: string;
  onPrimaryAction?: (product: ProductDTO) => void;
}

export function ProductCard({ product, actionLabel, onPrimaryAction }: ProductCardProps) {
  const region = useRigforgeStore((s) => s.region);
  const setCompareProduct = useRigforgeStore((s) => s.setCompareProduct);
  const addToCart = useRigforgeStore((s) => s.addToCart);
  const showToast = useRigforgeStore((s) => s.showToast);

  const [verifying, setVerifying] = useState(false);
  const [liveBestNew, setLiveBestNew] = useState<StoreListingDTO | null>(product.bestNewListing ?? null);
  const [liveBestUsed, setLiveBestUsed] = useState<StoreListingDTO | null>(product.bestUsedListing ?? null);
  const [liveBestOverall, setLiveBestOverall] = useState<StoreListingDTO | null>(product.bestOverallListing ?? null);
  const [checkedEmpty, setCheckedEmpty] = useState(false);

  const cfg = getRegionConfig(region);
  const bestNew = liveBestNew;
  const bestUsed = liveBestUsed;
  const best = liveBestOverall;
  const hasVerified = Boolean(best && best.verified && best.priceLocal !== null);
  const cond = best ? conditionMeta(best.condition) : null;

  const domainAccent =
    product.domain === "PC"
      ? "border-cyan-400/25 text-cyan-200 bg-cyan-500/10"
      : product.domain === "LAPTOP"
        ? "border-amber-400/25 text-amber-200 bg-amber-500/10"
        : "border-emerald-400/25 text-emerald-200 bg-emerald-500/10";

  const handleVerifyLive = async () => {
    setVerifying(true);
    setCheckedEmpty(false);
    try {
      const sp = new URLSearchParams({
        q: product.name,
        region,
        domain: product.domain,
        productId: product.id,
        refresh: "1",
      });
      const res = await fetch(`/api/prices/live?${sp.toString()}`);
      const data = await res.json();
      const raw: Array<{
        id: string;
        storeKey: string;
        storeName: string;
        condition: "NEW" | "USED" | "REFURBISHED";
        title: string;
        priceLocal: number;
        currency: string;
        exactUrl: string;
        inStock: boolean;
        source: string;
        verifiedAt: string;
      }> = data.listings ?? [];

      if (raw.length === 0) {
        setCheckedEmpty(true);
        showToast("No direct API match yet — use Store Search links inside Compare", "amber");
        return;
      }

      const mapped: StoreListingDTO[] = raw.map((vl) => ({
        id: vl.id,
        productId: product.id,
        region,
        storeKey: vl.storeKey,
        storeName: vl.storeName,
        storeType: vl.condition === "NEW" ? "NEW" : "USED",
        condition: vl.condition,
        title: vl.title,
        priceLocal: vl.priceLocal,
        currency: vl.currency,
        shippingCost: 0,
        deliveryDaysMin: 3,
        deliveryDaysMax: 7,
        deliveryLabel: vl.inStock ? "Live Store Stock" : "Currently Out of Stock",
        paymentMethods: ["UPI", "CARD"],
        url: vl.exactUrl,
        inStock: vl.inStock,
        sellerRating: 4.6,
        isLive: true,
        verified: true,
        isSearchLink: false,
        source: vl.source,
        verifiedAt: vl.verifiedAt,
      }));

      const inStock = mapped.filter((m) => m.inStock);
      const pool = inStock.length > 0 ? inStock : mapped;
      setLiveBestNew(pool.filter((m) => m.condition === "NEW").sort((a, b) => (a.priceLocal ?? 0) - (b.priceLocal ?? 0))[0] ?? null);
      setLiveBestUsed(pool.filter((m) => m.condition !== "NEW").sort((a, b) => (a.priceLocal ?? 0) - (b.priceLocal ?? 0))[0] ?? null);
      setLiveBestOverall([...pool].sort((a, b) => (a.priceLocal ?? 0) - (b.priceLocal ?? 0))[0] ?? null);
      showToast(`Verified ${mapped.length} live quote${mapped.length === 1 ? "" : "s"} for ${product.name}`, "emerald");
    } catch {
      showToast("Live price check failed — retry in a moment", "rose");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <article className="glass-panel glass-panel-hover rounded-2xl p-4 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        {/* Top metadata row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${domainAccent}`}>
              {categoryLabel(product.category)}
            </span>
            {hasVerified ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[9px] font-semibold text-emerald-300">
                <ShieldCheck className="h-2.5 w-2.5" /> LIVE {formatRelativeTime(best?.verifiedAt)}
              </span>
            ) : (
              <span className="rounded-full border border-white/[0.12] bg-white/[0.04] px-2 py-0.5 font-mono text-[9px] text-slate-300">
                Ref. Spec
              </span>
            )}
            {cond && hasVerified && (
              <span className={`rounded-full border px-2 py-0.5 font-mono text-[9px] font-medium ${cond.className}`}>
                {cond.short}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 font-mono text-[11px] text-amber-300 shrink-0">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            <span>{product.rating.toFixed(1)}</span>
          </div>
        </div>

        {/* Name & brand */}
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500">
            {product.brand} · {product.releaseYear}
          </div>
          <h3 className="mt-0.5 font-display text-[15px] font-bold text-white leading-snug">
            {product.name}
          </h3>
          <p className="mt-1.5 text-xs text-slate-400 line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>

        {/* Scannable 2-column micro-spec grid (Dribbble + BuildCores hardware card anatomy) */}
        <div className="grid grid-cols-2 gap-1.5">
          {Object.entries(product.specs).slice(0, 4).map(([k, v]) => (
            <div
              key={k}
              className="rounded-lg border border-white/[0.06] bg-white/[0.025] px-2.5 py-1.5 flex items-center justify-between gap-2 min-w-0"
            >
              <span className="font-mono text-[9px] uppercase tracking-wider text-slate-500 truncate">{k}</span>
              <span className="font-mono text-[10px] font-medium text-slate-100 tabular-nums truncate">{String(v)}</span>
            </div>
          ))}
        </div>

        {/* Performance Index bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span className="flex items-center gap-1">
              <Zap className="h-3 w-3 text-cyan-300" /> Performance Index
            </span>
            <span className="text-slate-200">{product.performanceScore}/100</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${product.performanceScore}%`,
                background:
                  product.domain === "PC"
                    ? "linear-gradient(90deg, #00E5FF, #38BDF8)"
                    : product.domain === "LAPTOP"
                      ? "linear-gradient(90deg, #FFB020, #F97316)"
                      : "linear-gradient(90deg, #10B981, #00E5FF)",
              }}
            />
          </div>
        </div>
      </div>

      {/* Honest Pricing & Actions — ZERO fabricated prices */}
      <div className="pt-3 border-t border-white/[0.07] space-y-3">
        {hasVerified ? (
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-emerald-400/20 bg-emerald-500/[0.06] px-2.5 py-1.5">
              <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300">Verified New</div>
              <div className="font-mono text-sm font-bold text-white tabular-nums">
                {bestNew?.priceLocal != null ? formatMoney(bestNew.priceLocal, bestNew.currency) : "—"}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {bestNew ? `${bestNew.storeName}${bestNew.inStock ? "" : " (OOS)"}` : "None cached"}
              </div>
            </div>
            <div className="rounded-lg border border-amber-400/20 bg-amber-500/[0.05] px-2.5 py-1.5">
              <div className="text-[9px] font-mono uppercase tracking-wider text-amber-300">Verified Used</div>
              <div className="font-mono text-sm font-bold text-amber-200 tabular-nums">
                {bestUsed?.priceLocal != null ? formatMoney(bestUsed.priceLocal, bestUsed.currency) : "—"}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {bestUsed ? `${bestUsed.storeName}${bestUsed.inStock ? "" : " (OOS)"}` : "None cached"}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-white/[0.08] bg-black/30 px-3 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[9px] font-mono uppercase tracking-wider text-slate-400">
                {checkedEmpty ? "No Live API Quote Yet" : "Ref. Launch MSRP (Est.)"}
              </div>
              <div className="font-mono text-xs font-semibold text-slate-200">
                {checkedEmpty
                  ? "Use Store Search links"
                  : product.refMsrpLocal
                    ? `~${formatMoney(product.refMsrpLocal, product.refCurrency ?? cfg.currency)} ref.`
                    : "Verify live"}
              </div>
            </div>
            <button
              type="button"
              onClick={handleVerifyLive}
              disabled={verifying}
              className="flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/12 px-2.5 py-1.5 text-[10px] font-semibold text-cyan-200 hover:bg-cyan-500/22 disabled:opacity-60 cursor-pointer shrink-0"
            >
              <RefreshCw className={`h-3 w-3 ${verifying ? "animate-spin" : ""}`} />
              {verifying ? "Checking…" : "Verify Live"}
            </button>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          {onPrimaryAction ? (
            <button
              type="button"
              onClick={() => onPrimaryAction(product)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cyan-400 px-3 py-2 text-xs font-bold text-[#07090F] hover:bg-cyan-300 transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> {actionLabel ?? "Select"}
            </button>
          ) : hasVerified && best ? (
            <button
              type="button"
              onClick={() => addToCart(product, best)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cyan-400 px-3 py-2 text-xs font-bold text-[#07090F] hover:bg-cyan-300 transition cursor-pointer"
            >
              <ShoppingCart className="h-3.5 w-3.5" /> Add Verified
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCompareProduct(product)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-500/12 px-3 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/22 transition cursor-pointer"
            >
              <Store className="h-3.5 w-3.5" /> Check Stores
            </button>
          )}
          <button
            type="button"
            onClick={() => setCompareProduct(product)}
            title="Open live quotes & store search links"
            className="flex items-center gap-1 rounded-xl border border-white/[0.12] bg-white/[0.04] px-2.5 py-2 text-[11px] font-medium text-slate-200 hover:border-cyan-400/45 hover:text-cyan-200 transition cursor-pointer"
          >
            <Store className="h-3.5 w-3.5" /> {hasVerified ? `${product.verifiedListings.length}✓` : product.searchLinks.length}
          </button>
          {hasVerified && best && (
            <a
              href={best.url}
              target="_blank"
              rel="noopener noreferrer"
              title={`Open exact listing on ${best.storeName}`}
              aria-label={`Open ${best.storeName} exact listing for ${product.name}`}
              className="flex h-[34px] w-[34px] items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 transition"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
