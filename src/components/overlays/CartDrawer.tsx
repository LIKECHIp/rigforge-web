"use client";

import React from "react";
import Link from "next/link";
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, ExternalLink } from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { conditionMeta, domainMeta, formatMoney } from "@/lib/format";
import type { CartItem } from "@/lib/types";

export function CartDrawer() {
  const open = useRigforgeStore((s) => s.cartDrawerOpen);
  const setOpen = useRigforgeStore((s) => s.setCartDrawerOpen);
  const cart = useRigforgeStore((s) => s.cart);
  const updateQty = useRigforgeStore((s) => s.updateCartQty);
  const remove = useRigforgeStore((s) => s.removeFromCart);
  const clearCart = useRigforgeStore((s) => s.clearCart);

  if (!open) return null;

  // Group preview by store
  const byStore = new Map<string, CartItem[]>();
  for (const item of cart) {
    const list = byStore.get(item.storeName) ?? [];
    list.push(item);
    byStore.set(item.storeName, list);
  }
  const currency = cart[0]?.currency ?? "INR";
  const verifiedItems = cart.filter((i) => i.verified && i.unitPrice !== null);
  const unverifiedCount = cart.length - verifiedItems.length;
  const subtotal = verifiedItems.reduce((s, i) => s + (i.unitPrice ?? 0) * i.quantity, 0);
  const shipping = Array.from(byStore.values()).reduce(
    (acc, items) => acc + Math.max(...items.map((x) => x.shippingCost), 0),
    0
  );

    return (
      <div
        className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
        onClick={() => setOpen(false)}
        role="dialog"
        aria-modal="true"
        aria-label="Unified Multi-Store Cart"
      >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-white/[0.1] bg-[#09090B] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#111113] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D4FF3A] text-[#09090B]">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[#F5F4F0]">Your Bag</h2>
              <p className="text-[11px] text-[#9A9A9E]">
                {cart.length} line{cart.length === 1 ? "" : "s"} across {byStore.size} store{byStore.size === 1 ? "" : "s"} · All categories
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
            aria-label="Close cart"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {cart.length === 0 ? (
            <div className="rounded-2xl glass-subtle p-8 text-center space-y-3">
              <ShoppingBag className="mx-auto h-10 w-10 text-slate-600" />
              <div className="text-sm font-medium text-slate-200">Your Unified Cart is empty</div>
              <p className="text-xs text-slate-400">
                Combine New/Used PC parts, Laptops, and Mobile Phones from multiple stores into one clean procurement plan.
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <Link href="/builder" onClick={() => setOpen(false)} className="rounded-full bg-[#D4FF3A] px-3.5 py-1.5 text-xs font-semibold text-[#09090B]">
                  PC Builder
                </Link>
                <Link href="/laptops" onClick={() => setOpen(false)} className="rounded-full border border-white/[0.14] bg-white/[0.04] px-3.5 py-1.5 text-xs text-[#F5F4F0] hover:border-white/30">
                  Laptops
                </Link>
                <Link href="/phones" onClick={() => setOpen(false)} className="rounded-full border border-white/[0.14] bg-white/[0.04] px-3.5 py-1.5 text-xs text-[#F5F4F0] hover:border-white/30">
                  Phones
                </Link>
              </div>
            </div>
          ) : (
            cart.map((item) => {
              const cond = conditionMeta(item.condition);
              const dm = domainMeta(item.domain);
              return (
                <div key={item.id} className="rounded-xl glass-subtle p-3.5 space-y-2.5">
                  <div className="flex items-start gap-3">
                    {item.imageUrl && (
                      <div className="h-12 w-12 shrink-0 rounded-lg overflow-hidden bg-[#F5F5F3] border border-white/[0.08]">
                        <img src={item.imageUrl} alt={item.name} className="h-full w-full object-contain p-0.5" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span
                          className="rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#07090F]"
                          style={{ backgroundColor: dm.accent }}
                        >
                          {dm.short}
                        </span>
                        <span className={`rounded-full border px-1.5 py-0.5 font-mono text-[9px] ${cond.className}`}>
                          {cond.short}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">{item.storeName}</span>
                      </div>
                      <div className="text-sm font-medium text-white leading-snug">{item.name}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(item.id)}
                      className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-black/30 p-0.5">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, item.quantity - 1)}
                        className="p-1 text-slate-300 hover:text-white cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center font-mono text-xs text-white">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, item.quantity + 1)}
                        className="p-1 text-slate-300 hover:text-white cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] font-mono text-[#D4FF3A] hover:underline flex items-center gap-1"
                      >
                        Store <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                      <span className="font-mono text-sm font-semibold text-white">
                        {item.verified && item.unitPrice !== null
                          ? formatMoney(item.unitPrice * item.quantity, item.currency)
                          : "Verify live"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-white/[0.08] bg-[#111113] p-5 space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-[#9A9A9E]">
                <span>Subtotal</span>
                <span className="font-mono text-[#F5F4F0] tabular-nums">{formatMoney(subtotal, currency)}</span>
              </div>
              <div className="flex justify-between text-[#9A9A9E]">
                <span>Est. Store Shipping</span>
                <span className="font-mono text-[#F5F4F0] tabular-nums">{shipping === 0 ? "Free" : formatMoney(shipping, currency)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/[0.08] text-sm font-semibold text-[#F5F4F0]">
                <span>Verified Subtotal</span>
                <span className="font-mono text-[#D4FF3A] tabular-nums">{formatMoney(subtotal + shipping, currency)}</span>
              </div>
              {unverifiedCount > 0 && (
                <div className="text-[10px] font-mono text-amber-300">
                  + {unverifiedCount} unverified item{unverifiedCount === 1 ? "" : "s"} (verify on store link)
                </div>
              )}
            </div>
            <Link
              href="/checkout-planner"
              onClick={() => setOpen(false)}
              className="btn-volt flex w-full items-center justify-center gap-2 py-3 text-xs"
            >
              Open Smart Checkout Planner <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={clearCart}
              className="w-full text-center text-[11px] text-slate-500 hover:text-rose-400 transition cursor-pointer"
            >
              Clear Unified Cart
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
