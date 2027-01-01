"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  ExternalLink,
  Truck,
  Calculator,
  Printer,
  Copy,
  CheckCircle2,
  Trash2,
  Calendar,
  CreditCard,
  ShieldCheck,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { calcEmi, conditionMeta, domainMeta, formatMoney } from "@/lib/format";
import { getRegionConfig, paymentMethodLabel } from "@/lib/regions";
import type { CartItem } from "@/lib/types";

interface StoreGroup {
  storeKey: string;
  storeName: string;
  storeType: "NEW" | "USED";
  currency: string;
  items: CartItem[];
  subtotal: number;
  shipping: number;
  minDays: number;
  maxDays: number;
  deliveryLabel: string;
  paymentMethods: CartItem["paymentMethods"];
}

export default function CheckoutPlannerPage() {
  const cart = useRigforgeStore((s) => s.cart);
  const removeFromCart = useRigforgeStore((s) => s.removeFromCart);
  const checklist = useRigforgeStore((s) => s.checklist);
  const toggleChecklistStage = useRigforgeStore((s) => s.toggleChecklistStage);
  const region = useRigforgeStore((s) => s.region);
  const showToast = useRigforgeStore((s) => s.showToast);

  const [emiMonths, setEmiMonths] = useState<3 | 6 | 9 | 12>(6);
  const [emiMode, setEmiMode] = useState<"no-cost" | "standard">("no-cost");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Sync cart & checklist to DB (guest or logged-in) silently when changed
  useEffect(() => {
    if (!mounted) return;
    const t = window.setTimeout(() => {
      fetch("/api/procurement", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cart, checklist }),
      }).catch(() => undefined);
    }, 600);
    return () => window.clearTimeout(t);
  }, [cart, checklist, mounted]);

  const groups = useMemo<StoreGroup[]>(() => {
    const map = new Map<string, StoreGroup>();
    for (const item of cart) {
      const lineTotal = item.verified && item.unitPrice !== null ? item.unitPrice * item.quantity : 0;
      const existing = map.get(item.storeKey);
      if (existing) {
        existing.items.push(item);
        existing.subtotal += lineTotal;
        existing.shipping = Math.max(existing.shipping, item.shippingCost);
        existing.minDays = Math.min(existing.minDays, item.deliveryDaysMin);
        existing.maxDays = Math.max(existing.maxDays, item.deliveryDaysMax);
      } else {
        map.set(item.storeKey, {
          storeKey: item.storeKey,
          storeName: item.storeName,
          storeType: item.storeType,
          currency: item.currency,
          items: [item],
          subtotal: lineTotal,
          shipping: item.shippingCost,
          minDays: item.deliveryDaysMin,
          maxDays: item.deliveryDaysMax,
          deliveryLabel: item.deliveryLabel,
          paymentMethods: item.paymentMethods,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.maxDays - b.maxDays);
  }, [cart]);

  const unverifiedItemsCount = cart.filter((it) => !it.verified || it.unitPrice === null).length;

  const regionCfg = getRegionConfig(region);
  const currency = cart[0]?.currency ?? regionCfg.currency;
  const grandSubtotal = groups.reduce((s, g) => s + g.subtotal, 0);
  const grandShipping = groups.reduce((s, g) => s + g.shipping, 0);
  const grandTotal = grandSubtotal + grandShipping;
  const maxTimelineDays = Math.max(7, ...groups.map((g) => g.maxDays), 1);

  const emi = calcEmi(grandTotal, emiMonths, emiMode === "no-cost" ? 0 : 15);
  const orderedCount = cart.filter((it) => checklist[it.id]?.ordered).length;
  const shippedCount = cart.filter((it) => checklist[it.id]?.shipped).length;
  const deliveredCount = cart.filter((it) => checklist[it.id]?.delivered).length;

  const handleCopyMarkdownPlan = () => {
    const lines = [
      `# RIGFORGE Procurement Plan (${regionCfg.name} · ${currency})`,
      `Grand Total: ${formatMoney(grandTotal, currency)} (${cart.length} items across ${groups.length} stores)`,
      "",
    ];
    for (const g of groups) {
      lines.push(`## ${g.storeName} (${g.storeType}) — ${g.deliveryLabel}`);
      for (const it of g.items) {
        const st = checklist[it.id];
        const mark = st?.delivered ? "[Delivered]" : st?.shipped ? "[Shipped]" : st?.ordered ? "[Ordered]" : "[Pending]";
        const priceStr = it.verified && it.unitPrice !== null ? formatMoney(it.unitPrice * it.quantity, it.currency) : "Verify live on store";
        lines.push(`- ${mark} ${it.name} (${it.condition}) x${it.quantity} — ${priceStr} · ${it.url}`);
      }
      lines.push("");
    }
    navigator.clipboard.writeText(lines.join("\n"));
    showToast("Procurement plan copied as Markdown!", "emerald");
  };

  if (!mounted) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-10 space-y-4">
        <div className="h-24 rounded-2xl skeleton-shimmer" />
        <div className="h-72 rounded-2xl skeleton-shimmer" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/12 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-200">
            <ShoppingBag className="h-3.5 w-3.5" /> Zero-Mess Multi-Store Procurement
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white print-dark-text">
            Smart Checkout Planner
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl print-dark-text">
            Automatically grouped by Store &amp; Marketplace with payment badges, interactive EMI calculator, synchronized arrival timeline, and tracked Ordered / Shipped / Delivered checklist.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 no-print">
          <button
            type="button"
            onClick={handleCopyMarkdownPlan}
            disabled={cart.length === 0}
            className="flex items-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.04] px-3.5 py-2.5 text-xs font-medium text-slate-200 hover:border-cyan-400/45 disabled:opacity-40 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" /> Copy Markdown
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={cart.length === 0}
            className="flex items-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-bold text-[#07090F] hover:bg-cyan-300 disabled:opacity-40 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" /> Export PDF Plan
          </button>
        </div>
      </div>

      {cart.length === 0 ? (
        <div className="rounded-3xl glass-panel p-14 text-center space-y-4">
          <ShoppingBag className="mx-auto h-12 w-12 text-slate-600" />
          <h2 className="font-display text-xl font-bold text-white">No items in your procurement roadmap yet</h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Add PC components from the Builder, Laptops, or Mobile Phones — even a mix of New and Pre-Owned stores — and RIGFORGE organizes every order right here.
          </p>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <Link href="/builder" className="rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-bold text-[#07090F]">Open PC Builder</Link>
            <Link href="/laptops" className="rounded-xl border border-amber-400/35 bg-amber-500/12 px-4 py-2.5 text-xs font-semibold text-amber-200">Browse Laptops</Link>
            <Link href="/phones" className="rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-4 py-2.5 text-xs font-semibold text-emerald-200">Browse Phones</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Store Groups + Arrival Timeline */}
          <div className="xl:col-span-8 space-y-6">
            {/* Synchronized Arrival Timeline */}
            <section className="rounded-2xl glass-panel p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-cyan-300" />
                  <h2 className="font-display text-base font-bold text-white print-dark-text">
                    Synchronized Arrival Timeline
                  </h2>
                </div>
                <span className="font-mono text-[11px] text-emerald-300">
                  Estimated Build Day: Day {Math.max(...groups.map((g) => g.maxDays), 1)}
                </span>
              </div>

              <div className="space-y-3">
                {groups.map((g) => {
                  const leftPct = Math.min(92, (g.minDays / maxTimelineDays) * 100);
                  const widthPct = Math.max(10, ((Math.max(g.maxDays, g.minDays + 0.6) - g.minDays) / maxTimelineDays) * 100);
                  return (
                    <div key={g.storeKey} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-200 print-dark-text">
                          {g.storeName}{" "}
                          <span className="font-mono text-[10px] text-slate-400">({g.items.length} item{g.items.length === 1 ? "" : "s"})</span>
                        </span>
                        <span className="font-mono text-[11px] text-slate-300">{g.deliveryLabel}</span>
                      </div>
                      <div className="relative h-3.5 rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                          className="absolute top-0 bottom-0 rounded-full"
                          style={{
                            left: `${leftPct}%`,
                            width: `${Math.min(100 - leftPct, widthPct)}%`,
                            background: g.storeType === "USED" ? "linear-gradient(90deg, #FFB020, #F97316)" : "linear-gradient(90deg, #00E5FF, #10B981)",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
                <div className="flex justify-between font-mono text-[10px] text-slate-500 pt-1">
                  <span>Day 0 (Order)</span>
                  <span>Day {Math.round(maxTimelineDays / 2)}</span>
                  <span>Day {maxTimelineDays} (Build Ready)</span>
                </div>
              </div>
            </section>

            {/* Grouped Store Procurement Cards */}
            {groups.map((g) => (
              <section key={g.storeKey} className="rounded-2xl glass-panel p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.08] pb-3.5">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-white print-dark-text">{g.storeName}</h3>
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[9px] font-semibold ${
                          g.storeType === "USED"
                            ? "border-amber-400/35 bg-amber-500/12 text-amber-300"
                            : "border-emerald-400/35 bg-emerald-500/12 text-emerald-300"
                        }`}
                      >
                        {g.storeType === "USED" ? "Pre-Owned Marketplace" : "Authorized New Store"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                      <span className="flex items-center gap-1"><Truck className="h-3.5 w-3.5 text-cyan-300" /> {g.deliveryLabel}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {g.paymentMethods.map((pm) => (
                        <span key={pm} className="rounded-md border border-white/[0.09] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-slate-200">
                          {paymentMethodLabel(pm)}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-lg font-bold text-white print-dark-text">
                      {formatMoney(g.subtotal + g.shipping, g.currency)}
                    </div>
                    <div className="font-mono text-[10px] text-slate-400">
                      Items {formatMoney(g.subtotal, g.currency)} · Ship {g.shipping === 0 ? "Free" : formatMoney(g.shipping, g.currency)}
                    </div>
                  </div>
                </div>

                {/* Guided Checkout Items + Ordered/Shipped/Delivered checkboxes */}
                <div className="space-y-2.5">
                  {g.items.map((it) => {
                    const st = checklist[it.id] ?? { ordered: false, shipped: false, delivered: false };
                    const cond = conditionMeta(it.condition);
                    const dm = domainMeta(it.domain);
                    return (
                      <div key={it.id} className="rounded-xl border border-white/[0.08] bg-black/25 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="rounded px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#07090F]"
                              style={{ backgroundColor: dm.accent }}
                            >
                              {dm.short}
                            </span>
                            <span className={`rounded-full border px-1.5 py-0.5 font-mono text-[9px] ${cond.className}`}>
                              {cond.label}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">x{it.quantity}</span>
                          </div>
                          <div className="font-medium text-sm text-white print-dark-text">{it.name}</div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                          {/* Step-by-step checkboxes */}
                          <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-[11px]">
                            {(["ordered", "shipped", "delivered"] as const).map((stage) => (
                              <label key={stage} className="flex items-center gap-1.5 cursor-pointer capitalize text-slate-300">
                                <input
                                  type="checkbox"
                                  checked={st[stage]}
                                  onChange={() => toggleChecklistStage(it.id, stage)}
                                  className="accent-emerald-400"
                                />
                                <span className={st[stage] ? "text-emerald-300 font-medium" : ""}>{stage}</span>
                              </label>
                            ))}
                          </div>

                          <span className={`font-mono text-sm font-bold min-w-[84px] text-right ${it.verified && it.unitPrice !== null ? "text-white" : "text-amber-300"}`}>
                            {it.verified && it.unitPrice !== null
                              ? formatMoney(it.unitPrice * it.quantity, it.currency)
                              : "Verify live"}
                          </span>

                          <a
                            href={it.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 rounded-lg bg-cyan-400/15 border border-cyan-400/35 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-400/25 no-print"
                          >
                            Checkout <ExternalLink className="h-3 w-3" />
                          </a>

                          <button
                            type="button"
                            onClick={() => removeFromCart(it.id)}
                            className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer no-print"
                            aria-label={`Remove ${it.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          {/* Right: Summary + Interactive EMI Calculator + Progress */}
          <aside className="xl:col-span-4 space-y-4 xl:sticky xl:top-20">
            <div className="rounded-2xl glass-panel p-5 space-y-4">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-cyan-300" />
                <h2 className="font-display text-base font-bold text-white">Order Summary</h2>
              </div>

              <div className="space-y-2 text-xs border-b border-white/[0.08] pb-3">
                <div className="flex justify-between text-slate-400">
                  <span>Stores to checkout</span>
                  <span className="font-mono text-white">{groups.length}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Items subtotal</span>
                  <span className="font-mono text-white">{formatMoney(grandSubtotal, currency)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Estimated shipping</span>
                  <span className="font-mono text-white">{grandShipping === 0 ? "Free" : formatMoney(grandShipping, currency)}</span>
                </div>
                <div className="flex justify-between text-base font-bold text-white pt-2 border-t border-white/[0.08]">
                  <span>Verified Total</span>
                  <span className="font-mono text-cyan-300">{formatMoney(grandTotal, currency)}</span>
                </div>
                {unverifiedItemsCount > 0 && (
                  <div className="text-[10px] font-mono text-amber-300 pt-1">
                    {unverifiedItemsCount} item{unverifiedItemsCount === 1 ? "" : "s"} unverified — open retailer links to confirm live pricing.
                  </div>
                )}
              </div>

              {/* Procurement Progress */}
              <div className="space-y-2">
                <div className="flex justify-between text-[11px] font-mono text-slate-300">
                  <span className="flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Checklist Progress</span>
                  <span>{deliveredCount}/{cart.length} delivered</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center font-mono text-[10px]">
                  <div className="rounded-lg bg-white/[0.04] border border-white/[0.07] py-2">
                    <div className="text-sm font-bold text-cyan-300">{orderedCount}</div>
                    <div className="text-slate-400">Ordered</div>
                  </div>
                  <div className="rounded-lg bg-white/[0.04] border border-white/[0.07] py-2">
                    <div className="text-sm font-bold text-amber-300">{shippedCount}</div>
                    <div className="text-slate-400">Shipped</div>
                  </div>
                  <div className="rounded-lg bg-white/[0.04] border border-white/[0.07] py-2">
                    <div className="text-sm font-bold text-emerald-300">{deliveredCount}</div>
                    <div className="text-slate-400">Delivered</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Monthly EMI Calculator */}
            <div className="rounded-2xl glass-panel p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-amber-300" />
                <h2 className="font-display text-base font-bold text-white">Interactive EMI Calculator</h2>
              </div>

              <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/[0.09] bg-black/30 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setEmiMode("no-cost")}
                  className={`rounded-md py-1.5 font-medium cursor-pointer ${emiMode === "no-cost" ? "bg-emerald-400/20 text-emerald-200" : "text-slate-400"}`}
                >
                  No-Cost EMI (0%)
                </button>
                <button
                  type="button"
                  onClick={() => setEmiMode("standard")}
                  className={`rounded-md py-1.5 font-medium cursor-pointer ${emiMode === "standard" ? "bg-amber-400/20 text-amber-200" : "text-slate-400"}`}
                >
                  Standard (~15%)
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {([3, 6, 9, 12] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setEmiMonths(m)}
                    className={`rounded-lg border py-2 font-mono text-xs transition cursor-pointer ${
                      emiMonths === m
                        ? "border-cyan-400/50 bg-cyan-500/18 text-cyan-200 font-bold"
                        : "border-white/[0.09] bg-white/[0.03] text-slate-300 hover:text-white"
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/[0.07] p-4 text-center space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-200/80">
                  Estimated Monthly Payment
                </div>
                <div className="font-mono text-2xl font-bold text-white">
                  {formatMoney(emi.monthly, currency)}
                  <span className="text-xs font-normal text-slate-400"> /mo</span>
                </div>
                <div className="font-mono text-[10px] text-slate-400">
                  Total {formatMoney(emi.totalPayable, currency)} · Interest {formatMoney(emi.interest, currency)}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-amber-400/25 bg-amber-500/[0.06] p-4 flex items-start gap-2.5 text-[11px] text-amber-100/85">
              <ShieldCheck className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
              <span>
                Ordering from OLX / Facebook Marketplace? Complete local cash inspection using our checklist in <Link href="/support" className="underline text-amber-200">/support</Link> before confirming payment.
              </span>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
