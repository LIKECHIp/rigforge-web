"use client";

import React, { useState } from "react";
import {
  X,
  ExternalLink,
  RefreshCw,
  ShoppingCart,
  Bell,
  ShieldCheck,
  Truck,
  Star,
  CheckCircle2,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { categoryLabel, conditionMeta, formatMoney } from "@/lib/format";
import { getRegionConfig, paymentMethodLabel } from "@/lib/regions";
import type { Condition, StoreListingDTO } from "@/lib/types";

interface LiveOffer {
  storeName: string;
  title: string;
  priceLocal: number;
  currency: string;
  condition: Condition;
  url: string;
  source: string;
}

export function StoreCompareDrawer() {
  const product = useRigforgeStore((s) => s.compareProduct);
  const setCompareProduct = useRigforgeStore((s) => s.setCompareProduct);
  const region = useRigforgeStore((s) => s.region);
  const addToCart = useRigforgeStore((s) => s.addToCart);
  const user = useRigforgeStore((s) => s.user);
  const showToast = useRigforgeStore((s) => s.showToast);

  const [filter, setFilter] = useState<"ALL" | "NEW" | "USED">("ALL");
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveSource, setLiveSource] = useState<string | null>(null);
  const [liveOffers, setLiveOffers] = useState<LiveOffer[]>([]);

  const [alertOpen, setAlertOpen] = useState(false);
  const [targetPrice, setTargetPrice] = useState("");
  const [alertEmail, setAlertEmail] = useState("");
  const [alertSubmitting, setAlertSubmitting] = useState(false);

  if (!product) return null;

  const regionCfg = getRegionConfig(region);
  const listings = product.listings.filter((l) => {
    if (filter === "NEW") return l.condition === "NEW";
    if (filter === "USED") return l.condition === "USED" || l.condition === "REFURBISHED";
    return true;
  });

  const handleFetchLive = async () => {
    setLiveLoading(true);
    try {
      const sp = new URLSearchParams({
        q: product.name,
        region,
        domain: product.domain,
        refresh: "1",
      });
      const res = await fetch(`/api/prices/live?${sp.toString()}`);
      const data = await res.json();
      setLiveSource(data.source ?? "FALLBACK");
      setLiveOffers(data.offers ?? []);
      showToast(
        data.source === "SERPAPI" || data.source === "CRAWL4AI"
          ? `Live prices refreshed via ${data.source}`
          : "Deep-linked store URLs verified (add SERPAPI_KEY / CRAWL4AI_KEY for live scraping)",
        "cyan"
      );
    } catch {
      showToast("Could not refresh live prices right now", "rose");
    } finally {
      setLiveLoading(false);
    }
  };

  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(targetPrice);
    const email = alertEmail.trim() || user?.email || "";
    if (!Number.isFinite(num) || num <= 0 || !email.includes("@")) {
      showToast("Enter a valid target price and email", "amber");
      return;
    }
    setAlertSubmitting(true);
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          productName: product.name,
          domain: product.domain,
          region,
          currency: regionCfg.currency,
          targetPrice: num,
          currentPrice: product.bestOverallListing?.priceLocal ?? num,
          condition: filter === "ALL" ? "ANY" : filter,
          email,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      showToast("Price alert saved to your Dashboard!", "emerald");
      setAlertOpen(false);
      setTargetPrice("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Alert failed", "rose");
    } finally {
      setAlertSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/72 backdrop-blur-sm"
      onClick={() => setCompareProduct(null)}
      role="dialog"
      aria-modal="true"
      aria-label={`Compare prices for ${product.name}`}
    >
      <div
        className="flex h-full w-full max-w-xl flex-col border-l border-white/[0.1] bg-[#090D16]/96 shadow-2xl backdrop-blur-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="rounded bg-cyan-500/15 border border-cyan-400/30 px-1.5 py-0.5 font-mono text-[10px] text-cyan-200">
                {categoryLabel(product.category)}
              </span>
              <span className="font-mono text-[10px] text-slate-400">{product.brand} · {regionCfg.name}</span>
            </div>
            <h2 className="font-display text-lg font-bold text-white leading-snug">{product.name}</h2>
            <p className="text-xs text-slate-400 mt-1">{product.description}</p>
          </div>
          <button
            type="button"
            onClick={() => setCompareProduct(null)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
            aria-label="Close comparison drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Spec strip */}
        <div className="flex flex-wrap gap-1.5 border-b border-white/[0.06] bg-white/[0.02] px-5 py-3">
          {Object.entries(product.specs).slice(0, 6).map(([k, v]) => (
            <span key={k} className="rounded-md border border-white/[0.08] bg-black/30 px-2 py-1 text-[10px] font-mono text-slate-300">
              <span className="text-slate-500">{k}:</span> {String(v)}
            </span>
          ))}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-5 py-3">
          <div className="flex items-center gap-1 rounded-lg border border-white/[0.09] bg-white/[0.03] p-0.5 text-xs">
            {(["ALL", "NEW", "USED"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-2.5 py-1 font-medium transition cursor-pointer ${
                  filter === tab ? "bg-cyan-400/20 text-cyan-200" : "text-slate-400 hover:text-white"
                }`}
              >
                {tab === "ALL" ? "All Stores" : tab === "NEW" ? "Brand New" : "Used / Refurb"}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAlertOpen((v) => !v);
                if (!alertEmail && user?.email) setAlertEmail(user.email);
                if (!targetPrice && product.bestOverallListing) {
                  setTargetPrice(String(Math.round(product.bestOverallListing.priceLocal * 0.9)));
                }
              }}
              className="flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/12 px-2.5 py-1.5 text-[11px] font-medium text-amber-200 hover:bg-amber-500/20 cursor-pointer"
            >
              <Bell className="h-3 w-3" /> Alert
            </button>
            <button
              type="button"
              onClick={handleFetchLive}
              disabled={liveLoading}
              className="flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-2.5 py-1.5 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${liveLoading ? "animate-spin" : ""}`} />
              {liveLoading ? "Checking…" : "Live Refresh"}
            </button>
          </div>
        </div>

        {/* Inline Price Alert Form */}
        {alertOpen && (
          <form onSubmit={handleCreateAlert} className="border-b border-amber-400/20 bg-amber-500/[0.06] px-5 py-3.5 space-y-2.5">
            <div className="text-xs font-semibold text-amber-200">Set Target Price Alert ({regionCfg.currency})</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                required
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                placeholder={`Target price (${regionCfg.currency})`}
                className="rounded-lg border border-white/[0.12] bg-black/40 px-3 py-2 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
              />
              <input
                type="email"
                required
                value={alertEmail}
                onChange={(e) => setAlertEmail(e.target.value)}
                placeholder="you@example.com"
                className="rounded-lg border border-white/[0.12] bg-black/40 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAlertOpen(false)} className="px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer">
                Cancel
              </button>
              <button
                type="submit"
                disabled={alertSubmitting}
                className="rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-[#07090F] hover:bg-amber-300 disabled:opacity-60 cursor-pointer"
              >
                {alertSubmitting ? "Saving…" : "Save Alert"}
              </button>
            </div>
          </form>
        )}

        {/* Store Listings */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {liveSource && (
            <div className="flex items-center gap-2 rounded-lg border border-cyan-400/25 bg-cyan-500/10 px-3 py-2 text-[11px] text-cyan-200">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>
                Source: <strong className="font-mono">{liveSource}</strong> · Cached 24h in DB
                {liveOffers.filter((o) => o.priceLocal > 0).length > 0 &&
                  ` · ${liveOffers.filter((o) => o.priceLocal > 0).length} live quotes returned`}
              </span>
            </div>
          )}

          {listings.map((l: StoreListingDTO, idx) => {
            const cond = conditionMeta(l.condition);
            const isCheapest = idx === 0 && l.inStock;
            return (
              <div
                key={l.id}
                className={`rounded-xl border p-3.5 transition ${
                  isCheapest
                    ? "border-emerald-400/40 bg-emerald-500/[0.06]"
                    : "border-white/[0.08] bg-white/[0.03]"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-display text-sm font-semibold text-white">{l.storeName}</span>
                      <span className={`rounded-full border px-2 py-0.5 font-mono text-[9px] ${cond.className}`}>
                        {cond.label}
                      </span>
                      {isCheapest && (
                        <span className="rounded-full bg-emerald-400 px-2 py-0.5 font-mono text-[9px] font-bold text-[#07090F]">
                          BEST PRICE
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Truck className="h-3 w-3 text-cyan-300" /> {l.deliveryLabel}
                      </span>
                      <span className="flex items-center gap-1">
                        <Star className="h-3 w-3 text-amber-400" /> {l.sellerRating.toFixed(1)}
                      </span>
                      {!l.inStock && <span className="text-rose-400 font-mono">Check stock</span>}
                    </div>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {l.paymentMethods.slice(0, 4).map((pm) => (
                        <span key={pm} className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
                          {paymentMethodLabel(pm)}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-2">
                    <div>
                      <div className="font-mono text-base font-bold text-white">
                        {formatMoney(l.priceLocal, l.currency)}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400">
                        {l.shippingCost === 0 ? "Free shipping" : `+ ${formatMoney(l.shippingCost, l.currency)} ship`}
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => addToCart(product, l)}
                        className="flex items-center gap-1 rounded-lg bg-cyan-400 px-2.5 py-1.5 text-[11px] font-bold text-[#07090F] hover:bg-cyan-300 cursor-pointer"
                      >
                        <ShoppingCart className="h-3 w-3" /> Add
                      </button>
                      <a
                        href={l.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 rounded-lg border border-white/[0.14] px-2 py-1.5 text-[11px] text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200"
                      >
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          <div className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-500/[0.05] p-3 text-[11px] text-amber-100/85">
            <ShieldCheck className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              Buying pre-owned? Always open the store link, verify original invoice &amp; seller history, and use our Used-Part Inspection Checklist inside <strong className="text-white">/support</strong>.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
