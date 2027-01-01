"use client";

import React, { useState } from "react";
import {
  ShoppingBag,
  ExternalLink,
  Store,
  Plus,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { categoryLabel, formatMoney, formatRelativeTime } from "@/lib/format";
import { getCategoryFallbackImage, getProductDisplayImage } from "@/lib/media";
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
  const [liveImageOverride, setLiveImageOverride] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [checkedEmpty, setCheckedEmpty] = useState(false);

  const cfg = getRegionConfig(region);
  const bestNew = liveBestNew;
  const bestUsed = liveBestUsed;
  const best = liveBestOverall;
  const hasVerified = Boolean(best && best.verified && best.priceLocal !== null);

  const initialMedia = getProductDisplayImage(product);
  const fallbackSrc = getCategoryFallbackImage(product.domain, product.category);
  const resolvedSrc = imgFailed
    ? fallbackSrc
    : liveImageOverride || initialMedia.src;
  const isLivePhoto = !imgFailed && Boolean(liveImageOverride || initialMedia.isLivePhoto);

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
        imageUrl?: string | null;
        inStock: boolean;
        source: string;
        verifiedAt: string;
      }> = data.listings ?? [];

      if (raw.length === 0) {
        setCheckedEmpty(true);
        showToast("No direct API match yet — use Search links in Compare", "amber");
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
        deliveryLabel: vl.inStock ? "Live Store Stock" : "Out of Stock",
        paymentMethods: ["UPI", "CARD"],
        url: vl.exactUrl,
        imageUrl: vl.imageUrl ?? null,
        inStock: vl.inStock,
        sellerRating: 4.6,
        isLive: true,
        verified: true,
        isSearchLink: false,
        source: vl.source,
        verifiedAt: vl.verifiedAt,
      }));

      const firstImg = mapped.find((m) => m.imageUrl)?.imageUrl;
      if (firstImg) {
        setImgFailed(false);
        setLiveImageOverride(firstImg);
      }

      const inStock = mapped.filter((m) => m.inStock);
      const pool = inStock.length > 0 ? inStock : mapped;
      setLiveBestNew(pool.filter((m) => m.condition === "NEW").sort((a, b) => (a.priceLocal ?? 0) - (b.priceLocal ?? 0))[0] ?? null);
      setLiveBestUsed(pool.filter((m) => m.condition !== "NEW").sort((a, b) => (a.priceLocal ?? 0) - (b.priceLocal ?? 0))[0] ?? null);
      setLiveBestOverall([...pool].sort((a, b) => (a.priceLocal ?? 0) - (b.priceLocal ?? 0))[0] ?? null);
      showToast(`Verified ${mapped.length} live quote${mapped.length === 1 ? "" : "s"}!`, "emerald");
    } catch {
      showToast("Live check failed — retry in a moment", "rose");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <article className="group rf-card rf-card-hover rounded-2xl overflow-hidden flex flex-col justify-between">
      {/* Photo Stage — REAL Retailer Photo on light pedestal, or Studio Hardware Photo */}
      <div>
        <div
          className={`relative aspect-[4/3] w-full overflow-hidden border-b border-white/[0.06] ${
            isLivePhoto ? "bg-[#F5F5F3]" : "bg-[#141416]"
          }`}
        >
          <img
            src={resolvedSrc}
            alt={product.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className={`h-full w-full transition-transform duration-500 group-hover:scale-[1.04] ${
              isLivePhoto ? "object-contain p-4" : "object-cover"
            }`}
          />

          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {hasVerified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#09090B]/88 backdrop-blur-md border border-emerald-400/50 px-2.5 py-1 font-mono text-[9px] font-semibold text-emerald-300">
                <ShieldCheck className="h-2.5 w-2.5" /> LIVE · {formatRelativeTime(best?.verifiedAt)}
              </span>
            ) : (
              <span className="rounded-full bg-[#09090B]/80 backdrop-blur-md border border-white/15 px-2.5 py-1 font-mono text-[9px] text-[#E4E4E7]">
                {categoryLabel(product.category)}
              </span>
            )}
          </div>

          <span className="absolute top-3 right-3 rounded-full bg-[#09090B]/80 backdrop-blur-md border border-white/10 px-2 py-0.5 font-mono text-[9px] text-[#F5F4F0] tabular-nums">
            {product.performanceScore}/100
          </span>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3">
          <div>
            <div className="mono-label text-[#71717A]">{product.brand} · {product.releaseYear}</div>
            <h3 className="mt-1 font-display text-[15px] font-bold text-[#F5F4F0] leading-snug line-clamp-2 min-h-[2.6em]">
              {product.name}
            </h3>
          </div>

          {/* Clean 2x2 hairline spec grid */}
          <div className="grid grid-cols-2 gap-1.5">
            {Object.entries(product.specs).slice(0, 4).map(([k, v]) => (
              <div
                key={k}
                className="rounded-lg bg-[#09090B] border border-white/[0.06] px-2.5 py-1.5 flex items-center justify-between gap-1 min-w-0"
              >
                <span className="font-mono text-[9px] uppercase text-[#71717A] truncate">{k}</span>
                <span className="font-mono text-[10px] text-[#E4E4E7] tabular-nums truncate">{String(v)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pricing & CTA Footer */}
      <div className="px-4 pb-4 pt-3 border-t border-white/[0.07] space-y-3">
        {hasVerified ? (
          <div className="flex items-end justify-between gap-2">
            <div>
              <div className="mono-label text-emerald-400">
                {bestNew ? `NEW · ${bestNew.storeName}` : `USED · ${bestUsed?.storeName ?? "Store"}`}
              </div>
              <div className="font-display text-xl font-bold text-[#F5F4F0] tabular-nums">
                {best?.priceLocal != null ? formatMoney(best.priceLocal, best.currency) : "—"}
              </div>
            </div>
            {bestUsed?.priceLocal != null && bestNew && (
              <div className="text-right">
                <div className="mono-label text-amber-400">Used</div>
                <div className="font-mono text-xs font-semibold text-amber-200 tabular-nums">
                  {formatMoney(bestUsed.priceLocal, bestUsed.currency)}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="mono-label text-[#71717A]">
                {checkedEmpty ? "No API Match" : "Ref. Spec MSRP"}
              </div>
              <div className="font-mono text-sm font-semibold text-[#D4D4D8] tabular-nums">
                {checkedEmpty
                  ? "Open Stores"
                  : product.refMsrpLocal
                    ? `~${formatMoney(product.refMsrpLocal, product.refCurrency ?? cfg.currency)}`
                    : "Verify live"}
              </div>
            </div>
            <button
              type="button"
              onClick={handleVerifyLive}
              disabled={verifying}
              className="rounded-full border border-white/[0.16] bg-white/[0.04] px-3 py-1.5 font-mono text-[10px] font-medium text-[#F5F4F0] hover:border-[#D4FF3A] hover:text-[#D4FF3A] disabled:opacity-50 flex items-center gap-1 cursor-pointer shrink-0"
            >
              <RefreshCw className={`h-3 w-3 ${verifying ? "animate-spin" : ""}`} />
              {verifying ? "Checking" : "Verify Live"}
            </button>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          {onPrimaryAction ? (
            <button
              type="button"
              onClick={() => onPrimaryAction(product)}
              className="btn-volt flex-1 h-9 px-3 text-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> {actionLabel ?? "Select"}
            </button>
          ) : hasVerified && best ? (
            <button
              type="button"
              onClick={() => addToCart(product, best)}
              className="btn-volt flex-1 h-9 px-3 text-xs cursor-pointer"
            >
              <ShoppingBag className="h-3.5 w-3.5" /> Add to Bag
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCompareProduct(product)}
              className="btn-ghost flex-1 h-9 px-3 text-xs cursor-pointer"
            >
              <Store className="h-3.5 w-3.5" /> Check Stores
            </button>
          )}
          <button
            type="button"
            onClick={() => setCompareProduct(product)}
            className="flex h-9 items-center gap-1 rounded-full border border-white/[0.12] px-3 font-mono text-[10px] text-[#D4D4D8] hover:border-white/30 hover:text-white cursor-pointer"
            title="Compare all stores"
          >
            <Store className="h-3 w-3" /> {hasVerified ? `${product.verifiedListings.length}✓` : product.searchLinks.length}
          </button>
          {hasVerified && best && (
            <a
              href={best.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
              aria-label={`Open exact listing on ${best.storeName}`}
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
