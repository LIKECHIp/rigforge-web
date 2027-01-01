"use client";

import React, { useEffect, useState } from "react";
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
  Search,
  AlertCircle,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { categoryLabel, conditionMeta, formatMoney, formatRelativeTime } from "@/lib/format";
import { getRegionConfig, paymentMethodLabel } from "@/lib/regions";
import type { Condition, StoreListingDTO } from "@/lib/types";

interface LiveApiQuote {
  id: string;
  storeKey: string;
  storeName: string;
  condition: Condition;
  title: string;
  priceLocal: number;
  currency: string;
  exactUrl: string;
  imageUrl?: string | null;
  inStock: boolean;
  source: string;
  verifiedAt: string;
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
  const [verifiedQuotes, setVerifiedQuotes] = useState<StoreListingDTO[]>([]);
  const [sourcesChecked, setSourcesChecked] = useState<string[]>([]);
  const [liveNote, setLiveNote] = useState<string | null>(null);

  const [alertOpen, setAlertOpen] = useState(false);
  const [targetPrice, setTargetPrice] = useState("");
  const [alertEmail, setAlertEmail] = useState("");
  const [alertSubmitting, setAlertSubmitting] = useState(false);

  useEffect(() => {
    if (!product) return;
    setVerifiedQuotes(product.verifiedListings ?? []);
    setSourcesChecked([]);
    setLiveNote(null);
    setFilter("ALL");
    setAlertOpen(false);
    setTargetPrice("");
  }, [product]);

  if (!product) return null;

  const regionCfg = getRegionConfig(region);

  const filteredVerified = verifiedQuotes.filter((l) => {
    if (filter === "NEW") return l.condition === "NEW";
    if (filter === "USED") return l.condition === "USED" || l.condition === "REFURBISHED";
    return true;
  });

  const filteredSearchLinks = (product.searchLinks ?? []).filter((l) => {
    if (filter === "NEW") return l.condition === "NEW";
    if (filter === "USED") return l.condition === "USED" || l.condition === "REFURBISHED";
    return true;
  });

  const handleFetchLive = async () => {
    setLiveLoading(true);
    setLiveNote(null);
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
      const raw: LiveApiQuote[] = data.listings ?? [];
      setSourcesChecked(data.sourcesChecked ?? []);
      setLiveNote(data.note ?? null);

      const mapped: StoreListingDTO[] = raw.map((vl) => {
        const meta = regionCfg.stores.find((s) => s.key === vl.storeKey);
        return {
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
          deliveryDaysMin: meta?.deliveryDaysMin ?? 3,
          deliveryDaysMax: meta?.deliveryDaysMax ?? 7,
          deliveryLabel: meta?.deliveryLabel ?? (vl.inStock ? "Live Store Dispatch" : "Out of Stock"),
          paymentMethods: meta?.paymentMethods ?? ["UPI", "CARD"],
          url: vl.exactUrl,
          imageUrl: vl.imageUrl ?? null,
          inStock: vl.inStock,
          sellerRating: meta?.sellerRating ?? 4.6,
          isLive: true,
          verified: true,
          isSearchLink: false,
          source: vl.source,
          verifiedAt: vl.verifiedAt,
        };
      });

      setVerifiedQuotes(mapped);
      showToast(
        mapped.length > 0
          ? `Found ${mapped.length} live verified listing${mapped.length === 1 ? "" : "s"}!`
          : "Checked live APIs — no direct match right now. Use search links below.",
        mapped.length > 0 ? "emerald" : "amber"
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
      const lowestVerified =
        verifiedQuotes.filter((q) => q.priceLocal !== null).sort((a, b) => (a.priceLocal ?? 0) - (b.priceLocal ?? 0))[0]?.priceLocal ??
        product.bestOverallListing?.priceLocal ??
        null;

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
          lastVerifiedPrice: lowestVerified,
          condition: filter === "ALL" ? "ANY" : filter,
          email,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      showToast("Price alert saved permanently to Cloudflare D1!", "emerald");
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
        className="flex h-full w-full max-w-xl flex-col border-l border-white/[0.1] bg-[#09090B] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] bg-[#111113] px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="rounded-full bg-[#D4FF3A] px-2 py-0.5 font-mono text-[10px] font-bold text-[#09090B]">
                {categoryLabel(product.category)}
              </span>
              <span className="font-mono text-[10px] text-slate-400">{product.brand} · {regionCfg.name}</span>
              {product.refMsrpLocal ? (
                <span className="font-mono text-[10px] text-slate-500">
                  Ref. ~{formatMoney(product.refMsrpLocal, regionCfg.currency)}
                </span>
              ) : null}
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
                  filter === tab ? "bg-[#D4FF3A] text-[#09090B] font-semibold" : "text-[#9A9A9E] hover:text-white"
                }`}
              >
                {tab === "ALL" ? "All" : tab === "NEW" ? "New" : "Used / Refurb"}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setAlertOpen((v) => !v);
                if (!alertEmail && user?.email) setAlertEmail(user.email);
                const seedBase =
                  verifiedQuotes.find((q) => q.priceLocal !== null)?.priceLocal ??
                  product.bestOverallListing?.priceLocal ??
                  product.refMsrpLocal ??
                  null;
                if (!targetPrice && seedBase) {
                  setTargetPrice(String(Math.round(seedBase * 0.9)));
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
              className="btn-volt px-3.5 py-1.5 text-[11px] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${liveLoading ? "animate-spin" : ""}`} />
              {liveLoading ? "Checking Live APIs…" : "Verify Live Now"}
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

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {sourcesChecked.length > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>
                Checked live: <strong className="font-mono">{sourcesChecked.join(", ")}</strong> · Stored in D1 (12h cache)
              </span>
            </div>
          )}

          {liveNote && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-500/[0.08] px-3 py-2.5 text-[11px] text-amber-100">
              <AlertCircle className="h-3.5 w-3.5 text-amber-300 shrink-0 mt-0.5" />
              <span>{liveNote}</span>
            </div>
          )}

          {/* Section 1: Verified Live Quotes ONLY */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-300 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Live Quotes ({filteredVerified.length})
              </h3>
              <span className="font-mono text-[9px] text-slate-500">Exact product URLs only</span>
            </div>

            {filteredVerified.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.12] bg-black/25 p-5 text-center space-y-2">
                <div className="text-xs text-slate-300">No live verified quote cached for this filter yet.</div>
                <p className="text-[11px] text-slate-500">
                  We never show fabricated prices. Click <strong className="text-[#D4FF3A]">Verify Live Now</strong> above to query real store APIs, or use the direct store search links below.
                </p>
              </div>
            ) : (
              filteredVerified.map((l, idx) => {
                const cond = conditionMeta(l.condition);
                const isBest = idx === 0 && l.inStock;
                return (
                  <div
                    key={l.id}
                    className={`rounded-xl border p-3.5 transition ${
                      isBest
                        ? "border-emerald-400/45 bg-emerald-500/[0.08]"
                        : "border-white/[0.09] bg-white/[0.03]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {l.imageUrl && (
                          <div className="h-14 w-14 shrink-0 rounded-lg overflow-hidden bg-[#F5F5F3] border border-white/[0.08]">
                            <img src={l.imageUrl} alt={l.title || l.storeName} className="h-full w-full object-contain p-1" />
                          </div>
                        )}
                        <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-display text-sm font-semibold text-white">{l.storeName}</span>
                          <span className={`rounded-full border px-2 py-0.5 font-mono text-[9px] ${cond.className}`}>
                            {cond.short}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-bold ${
                              l.inStock ? "bg-emerald-400 text-[#07090F]" : "bg-rose-500/20 text-rose-300 border border-rose-400/35"
                            }`}
                          >
                            {l.inStock ? (isBest ? "BEST IN-STOCK" : "IN STOCK") : "OUT OF STOCK"}
                          </span>
                        </div>
                        {l.title && <div className="text-[11px] text-slate-200 leading-snug">{l.title}</div>}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono text-slate-400">
                          <span>Verified {formatRelativeTime(l.verifiedAt)}</span>
                          <span>· {l.source}</span>
                        </div>
                        </div>
                      </div>
                      </div>

                      <div className="text-right shrink-0 space-y-2">
                        <div className="font-mono text-base font-bold text-white tabular-nums">
                          {l.priceLocal !== null ? formatMoney(l.priceLocal, l.currency) : "—"}
                        </div>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => addToCart(product, l)}
                            className="btn-volt px-2.5 py-1.5 text-[11px] cursor-pointer"
                          >
                            <ShoppingCart className="h-3 w-3" /> Add
                          </button>
                          <a
                            href={l.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-2 py-1.5 text-[11px] font-medium text-emerald-200 hover:bg-emerald-500/20"
                          >
                            Buy Link <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </section>

          {/* Section 2: Direct Store Search Links (Honest Unpriced Directory) */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-300 flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5 text-[#D4FF3A]" />
                Search Directly on {regionCfg.name} Retailers ({filteredSearchLinks.length})
              </h3>
              <span className="font-mono text-[9px] text-slate-500">Check live price</span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {filteredSearchLinks.map((l) => {
                const cond = conditionMeta(l.condition);
                return (
                  <div
                    key={l.id}
                    className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-white">{l.storeName}</span>
                        <span className={`rounded-full border px-1.5 py-0.5 font-mono text-[8px] ${cond.className}`}>
                          {cond.short}
                        </span>
                        <span className="text-[10px] text-slate-500 flex items-center gap-1">
                          <Truck className="h-2.5 w-2.5" /> {l.deliveryLabel}
                        </span>
                        <span className="text-[10px] text-amber-300 flex items-center gap-0.5">
                          <Star className="h-2.5 w-2.5 fill-amber-400" /> {l.sellerRating.toFixed(1)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {l.paymentMethods.slice(0, 4).map((pm) => (
                          <span key={pm} className="rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[8px] text-slate-400">
                            {paymentMethodLabel(pm)}
                          </span>
                        ))}
                      </div>
                    </div>

                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 rounded-full border border-white/[0.14] px-3 py-1.5 text-[11px] text-[#F5F4F0] hover:border-[#D4FF3A] hover:text-[#D4FF3A] shrink-0"
                    >
                      Search <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-500/[0.05] p-3 text-[11px] text-amber-100/85">
            <ShieldCheck className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
            <span>
              Sites like Amazon, Flipkart, and OLX block automated bots, so we link you directly instead of guessing prices. Buying pre-owned? Use our inspection checklist inside <strong className="text-white">/support</strong>.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
