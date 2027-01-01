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
  Trash2,
  ShieldCheck,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { calcEmi, conditionMeta, formatMoney } from "@/lib/format";
import { getCategoryFallbackImage } from "@/lib/media";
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

  const regionCfg = getRegionConfig(region);
  const currency = cart[0]?.currency ?? regionCfg.currency;
  const unverifiedItemsCount = cart.filter((it) => !it.verified || it.unitPrice === null).length;
  const grandSubtotal = groups.reduce((s, g) => s + g.subtotal, 0);
  const grandShipping = groups.reduce((s, g) => s + g.shipping, 0);
  const grandTotal = grandSubtotal + grandShipping;
  const emi = calcEmi(grandTotal, emiMonths, emiMode === "no-cost" ? 0 : 15);
  const deliveredCount = cart.filter((it) => checklist[it.id]?.delivered).length;

  const handleCopy = () => {
    const lines = [`# RIGFORGE Order Board (${regionCfg.name})`, `Verified Total: ${formatMoney(grandTotal, currency)}`, ""];
    for (const g of groups) {
      lines.push(`## ${g.storeName} (${g.deliveryLabel})`);
      for (const it of g.items) {
        lines.push(`- ${it.name} (${it.condition}) — ${it.verified && it.unitPrice !== null ? formatMoney(it.unitPrice * it.quantity, it.currency) : "Verify live"} · ${it.url}`);
      }
    }
    navigator.clipboard.writeText(lines.join("\n"));
    showToast("Order plan copied!", "emerald");
  };

  if (!mounted) {
    return <div className="mx-auto max-w-[1440px] px-8 py-10"><div className="h-72 rounded-3xl skeleton-shimmer" /></div>;
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="mono-label text-[#D4FF3A]">MULTI-STORE ORDER BOARD</div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.04em] text-[#F5F4F0] print-dark-text">
            Checkout Planner.
          </h1>
          <p className="text-sm text-[#9A9A9E]">Grouped cleanly by retailer with real product photos, payment badges, EMI breakdown, and order tracking.</p>
        </div>
        <div className="flex gap-2 no-print">
          <button type="button" onClick={handleCopy} disabled={cart.length === 0} className="btn-ghost h-10 px-4 text-xs disabled:opacity-40 cursor-pointer">
            <Copy className="h-3.5 w-3.5" /> Copy Markdown
          </button>
          <button type="button" onClick={() => window.print()} disabled={cart.length === 0} className="btn-volt h-10 px-5 text-xs disabled:opacity-40 cursor-pointer">
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </button>
        </div>
      </div>

      {cart.length === 0 ? (
        <div className="rounded-3xl bg-[#111113] border border-white/[0.08] p-16 text-center space-y-4">
          <ShoppingBag className="mx-auto h-10 w-10 text-[#52525B]" />
          <h2 className="font-display text-xl font-bold text-[#F5F4F0]">Your Bag is empty</h2>
          <p className="text-xs text-[#9A9A9E] max-w-sm mx-auto">Add parts from the Builder, Laptops, or Phones to generate your store-by-store checkout invoice.</p>
          <div className="flex justify-center gap-2 pt-2">
            <Link href="/builder" className="btn-volt h-10 px-5 text-xs">Open Builder</Link>
            <Link href="/phones" className="btn-ghost h-10 px-5 text-xs">Browse Phones</Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          {/* Left: Store Invoice Cards */}
          <div className="xl:col-span-8 space-y-5">
            {groups.map((g) => (
              <section key={g.storeKey} className="rounded-3xl bg-[#111113] border border-white/[0.09] overflow-hidden">
                <div className="px-6 py-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-[#151518]">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-lg font-bold text-[#F5F4F0] print-dark-text">{g.storeName}</h2>
                      <span className="rounded-full bg-white/[0.07] px-2.5 py-0.5 font-mono text-[9px] text-[#D4D4D8]">{g.storeType}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9A9A9E]">
                      <span className="flex items-center gap-1"><Truck className="h-3 w-3" /> {g.deliveryLabel}</span>
                      {g.paymentMethods.slice(0, 4).map((pm) => (
                        <span key={pm} className="rounded bg-[#09090B] px-1.5 py-0.5 font-mono text-[9px] text-[#A1A1AA]">{paymentMethodLabel(pm)}</span>
                      ))}
                    </div>
                  </div>
                  <div className="font-display text-xl font-bold text-[#F5F4F0] tabular-nums print-dark-text">
                    {formatMoney(g.subtotal + g.shipping, g.currency)}
                  </div>
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {g.items.map((it) => {
                    const st = checklist[it.id] ?? { ordered: false, shipped: false, delivered: false };
                    const cond = conditionMeta(it.condition);
                    const imgSrc = it.imageUrl || getCategoryFallbackImage(it.domain, it.category);
                    const isRemote = Boolean(it.imageUrl && /^https?:\/\//i.test(it.imageUrl));
                    return (
                      <div key={it.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className={`h-14 w-14 rounded-xl overflow-hidden border border-white/[0.08] shrink-0 ${isRemote ? "bg-[#F5F5F3]" : "bg-[#18181B]"}`}>
                            <img src={imgSrc} alt={it.name} className={`h-full w-full ${isRemote ? "object-contain p-1" : "object-cover"}`} />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`rounded-full border px-2 py-0.5 font-mono text-[9px] ${cond.className}`}>{cond.short}</span>
                              <span className="font-mono text-[10px] text-[#71717A]">×{it.quantity}</span>
                            </div>
                            <div className="font-display text-sm font-semibold text-[#F5F4F0] truncate print-dark-text">{it.name}</div>
                            <div className="flex items-center gap-3 text-[11px] text-[#9A9A9E]">
                              {(["ordered", "shipped", "delivered"] as const).map((stage) => (
                                <label key={stage} className="flex items-center gap-1 cursor-pointer capitalize">
                                  <input type="checkbox" checked={st[stage]} onChange={() => toggleChecklistStage(it.id, stage)} className="accent-[#D4FF3A]" />
                                  <span className={st[stage] ? "text-[#D4FF3A]" : ""}>{stage}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                          <span className={`font-mono text-sm font-bold tabular-nums ${it.verified && it.unitPrice !== null ? "text-[#F5F4F0]" : "text-amber-400"}`}>
                            {it.verified && it.unitPrice !== null ? formatMoney(it.unitPrice * it.quantity, it.currency) : "Verify live"}
                          </span>
                          <a href={it.url} target="_blank" rel="noopener noreferrer" className="btn-volt h-8 px-3 text-[11px] no-print">
                            Buy <ExternalLink className="h-3 w-3" />
                          </a>
                          <button type="button" onClick={() => removeFromCart(it.id)} className="text-[#71717A] hover:text-red-400 cursor-pointer no-print" aria-label="Remove item">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          {/* Right: Summary Invoice */}
          <aside className="xl:col-span-4 space-y-5 xl:sticky xl:top-24">
            <div className="rounded-3xl bg-[#111113] border border-white/[0.09] p-6 space-y-5">
              <div className="mono-label text-[#9A9A9E]">Invoice Summary</div>
              <div className="space-y-2.5 text-xs border-b border-white/[0.08] pb-4">
                <div className="flex justify-between text-[#9A9A9E]"><span>Stores</span><span className="font-mono text-white">{groups.length}</span></div>
                <div className="flex justify-between text-[#9A9A9E]"><span>Delivered</span><span className="font-mono text-emerald-400">{deliveredCount}/{cart.length}</span></div>
                <div className="flex justify-between text-[#9A9A9E]"><span>Shipping</span><span className="font-mono text-white">{grandShipping === 0 ? "Free" : formatMoney(grandShipping, currency)}</span></div>
              </div>
              <div>
                <div className="mono-label text-[#71717A]">Verified Total ({currency})</div>
                <div className="font-display text-4xl font-bold text-[#F5F4F0] tabular-nums mt-1">{formatMoney(grandTotal, currency)}</div>
                {unverifiedItemsCount > 0 && (
                  <div className="font-mono text-[10px] text-amber-400 mt-1">+{unverifiedItemsCount} unverified item(s) — check live on retailer.</div>
                )}
              </div>
            </div>

            <div className="rounded-3xl bg-[#111113] border border-white/[0.09] p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#F5F4F0]">
                <Calculator className="h-4 w-4 text-[#D4FF3A]" /> EMI Estimator
              </div>
              <div className="grid grid-cols-2 gap-1 rounded-full bg-[#09090B] p-1 text-xs">
                <button type="button" onClick={() => setEmiMode("no-cost")} className={`rounded-full py-1.5 cursor-pointer ${emiMode === "no-cost" ? "bg-[#F5F4F0] text-[#09090B] font-semibold" : "text-[#9A9A9E]"}`}>No-Cost 0%</button>
                <button type="button" onClick={() => setEmiMode("standard")} className={`rounded-full py-1.5 cursor-pointer ${emiMode === "standard" ? "bg-[#F5F4F0] text-[#09090B] font-semibold" : "text-[#9A9A9E]"}`}>~15% p.a.</button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {([3, 6, 9, 12] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setEmiMonths(m)} className={`rounded-full py-1.5 font-mono text-xs cursor-pointer border ${emiMonths === m ? "border-[#D4FF3A] bg-[#D4FF3A] text-[#09090B] font-bold" : "border-white/[0.1] text-[#D4D4D8]"}`}>
                    {m}m
                  </button>
                ))}
              </div>
              <div className="rounded-2xl bg-[#09090B] border border-white/[0.07] p-4 text-center">
                <div className="font-display text-2xl font-bold text-[#F5F4F0] tabular-nums">
                  {formatMoney(emi.monthly, currency)}<span className="text-xs font-normal text-[#71717A]">/mo</span>
                </div>
                <div className="font-mono text-[10px] text-[#71717A] mt-0.5">Interest: {formatMoney(emi.interest, currency)}</div>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.06] p-4 flex gap-2.5 text-[11px] text-amber-200/90">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
              <span>Always stress-test used parts &amp; check IMEI before paying. Guides live in <Link href="/support" className="underline text-[#D4FF3A]">/support</Link>.</span>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
