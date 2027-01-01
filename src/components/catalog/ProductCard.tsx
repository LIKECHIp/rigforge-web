"use client";

import React from "react";
import { Star, ShoppingCart, ExternalLink, Store, Plus, Zap } from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { categoryLabel, conditionMeta, formatMoney } from "@/lib/format";
import type { ProductDTO } from "@/lib/types";

interface ProductCardProps {
  product: ProductDTO;
  actionLabel?: string;
  onPrimaryAction?: (product: ProductDTO) => void;
}

export function ProductCard({ product, actionLabel, onPrimaryAction }: ProductCardProps) {
  const setCompareProduct = useRigforgeStore((s) => s.setCompareProduct);
  const addToCart = useRigforgeStore((s) => s.addToCart);

  const bestNew = product.bestNewListing;
  const bestUsed = product.bestUsedListing;
  const best = product.bestOverallListing;
  const cond = best ? conditionMeta(best.condition) : null;
  const savingsPct =
    bestNew && bestUsed && bestNew.priceLocal > bestUsed.priceLocal
      ? Math.round(((bestNew.priceLocal - bestUsed.priceLocal) / bestNew.priceLocal) * 100)
      : 0;

  const domainAccent =
    product.domain === "PC"
      ? "border-cyan-400/25 text-cyan-200 bg-cyan-500/10"
      : product.domain === "LAPTOP"
        ? "border-amber-400/25 text-amber-200 bg-amber-500/10"
        : "border-emerald-400/25 text-emerald-200 bg-emerald-500/10";

  return (
    <article className="glass-panel glass-panel-hover rounded-2xl p-4 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        {/* Top metadata row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium ${domainAccent}`}>
              {categoryLabel(product.category)}
            </span>
            {cond && (
              <span className={`rounded-full border px-2 py-0.5 font-mono text-[9px] font-medium ${cond.className}`}>
                {cond.label}
              </span>
            )}
            {savingsPct >= 12 && (
              <span className="rounded-full bg-amber-400/15 border border-amber-400/35 px-2 py-0.5 font-mono text-[9px] font-semibold text-amber-300">
                -{savingsPct}% Used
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

        {/* Specs tags */}
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(product.specs).slice(0, 4).map(([k, v]) => (
            <span
              key={k}
              className="rounded-md border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-slate-300"
            >
              <span className="text-slate-500">{k}:</span> {String(v)}
            </span>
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

      {/* Pricing & Actions */}
      <div className="pt-3 border-t border-white/[0.07] space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-white/[0.07] bg-black/25 px-2.5 py-1.5">
            <div className="text-[9px] font-mono uppercase tracking-wider text-emerald-300">Brand New</div>
            <div className="font-mono text-sm font-bold text-white">
              {bestNew ? formatMoney(bestNew.priceLocal, bestNew.currency) : "—"}
            </div>
            <div className="text-[10px] text-slate-500 truncate">{bestNew?.storeName ?? "Regional"}</div>
          </div>
          <div className="rounded-lg border border-white/[0.07] bg-black/25 px-2.5 py-1.5">
            <div className="text-[9px] font-mono uppercase tracking-wider text-amber-300">Used / Refurb</div>
            <div className="font-mono text-sm font-bold text-amber-200">
              {bestUsed ? formatMoney(bestUsed.priceLocal, bestUsed.currency) : "—"}
            </div>
            <div className="text-[10px] text-slate-500 truncate">{bestUsed?.storeName ?? "Pre-owned"}</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {onPrimaryAction ? (
            <button
              type="button"
              onClick={() => onPrimaryAction(product)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cyan-400 px-3 py-2 text-xs font-bold text-[#07090F] hover:bg-cyan-300 transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> {actionLabel ?? "Select"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(product, best ?? undefined)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cyan-400 px-3 py-2 text-xs font-bold text-[#07090F] hover:bg-cyan-300 transition cursor-pointer"
            >
              <ShoppingCart className="h-3.5 w-3.5" /> Add Best Price
            </button>
          )}
          <button
            type="button"
            onClick={() => setCompareProduct(product)}
            className="flex items-center gap-1 rounded-xl border border-white/[0.12] bg-white/[0.04] px-2.5 py-2 text-[11px] font-medium text-slate-200 hover:border-cyan-400/45 hover:text-cyan-200 transition cursor-pointer"
          >
            <Store className="h-3.5 w-3.5" /> {product.listings.length}
          </button>
          {best && (
            <a
              href={best.url}
              target="_blank"
              rel="noopener noreferrer"
              title={`Open ${best.storeName}`}
              aria-label={`Open ${best.storeName} listing for ${product.name}`}
              className="flex h-[34px] w-[34px] items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] text-slate-300 hover:border-cyan-400/45 hover:text-cyan-200 transition"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
