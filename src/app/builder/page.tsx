"use client";

import React, { useEffect, useMemo, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Zap,
  Plus,
  Trash2,
  ShoppingBag,
  Save,
  Sparkles,
  Search,
  X,
  Database,
  ExternalLink,
  Store,
  RotateCcw,
  Share2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { evaluateCompatibility, getSelectedSlotCount } from "@/lib/compatibility";
import { categoryLabel, conditionMeta, formatMoney } from "@/lib/format";
import { getCategoryFallbackImage, getProductDisplayImage } from "@/lib/media";
import { getRegionConfig } from "@/lib/regions";
import {
  PC_SLOTS,
  type BuildState,
  type CartItem,
  type PCSlotKey,
  type ProductDTO,
  type SlotConditionMode,
} from "@/lib/types";

interface DatasetRow {
  id: number;
  name: string;
  brand: string;
  category: string;
  sourceFile: string;
  priceUsd: number | null;
  socket: string | null;
  ramType: string | null;
  formFactor: string | null;
  wattage: number | null;
}

function BuilderInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const region = useRigforgeStore((s) => s.region);
  const build = useRigforgeStore((s) => s.build);
  const setBuildSlot = useRigforgeStore((s) => s.setBuildSlot);
  const setSlotConditionMode = useRigforgeStore((s) => s.setSlotConditionMode);
  const removeBuildSlot = useRigforgeStore((s) => s.removeBuildSlot);
  const clearBuild = useRigforgeStore((s) => s.clearBuild);
  const replaceBuild = useRigforgeStore((s) => s.replaceBuild);
  const addManyToCart = useRigforgeStore((s) => s.addManyToCart);
  const setCompareProduct = useRigforgeStore((s) => s.setCompareProduct);
  const setAiDrawerOpen = useRigforgeStore((s) => s.setAiDrawerOpen);
  const setActiveDomain = useRigforgeStore((s) => s.setActiveDomain);
  const showToast = useRigforgeStore((s) => s.showToast);

  const [catalog, setCatalog] = useState<ProductDTO[]>([]);
  const [datasetTotal, setDatasetTotal] = useState(0);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [pickerSlot, setPickerSlot] = useState<PCSlotKey | null>(null);
  const [pickerQuery, setPickerQuery] = useState("");
  const [pickerOnlyCompat, setPickerOnlyCompat] = useState(true);
  const [pickerTab, setPickerTab] = useState<"curated" | "archive">("curated");
  const [archiveMatches, setArchiveMatches] = useState<DatasetRow[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);

  const [peripheralsOpen, setPeripheralsOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [buildName, setBuildName] = useState("");
  const [buildNotes, setBuildNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setActiveDomain("PC");
  }, [setActiveDomain]);

  useEffect(() => {
    setLoadingCatalog(true);
    fetch(`/api/products?domain=PC&region=${region}&limit=200`)
      .then((r) => r.json())
      .then((d) => {
        setCatalog(d.products ?? []);
        setDatasetTotal(d.datasetTotal ?? 0);
      })
      .catch(() => setCatalog([]))
      .finally(() => setLoadingCatalog(false));
  }, [region]);

  useEffect(() => {
    const share = searchParams.get("share");
    if (!share || catalog.length === 0) return;
    fetch(`/api/builds?share=${encodeURIComponent(share)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.build?.items) return;
        const byId = new Map(catalog.map((p) => [p.id, p]));
        const next: BuildState = {};
        for (const it of d.build.items as Array<{ slot?: PCSlotKey; productId?: string; condition?: string }>) {
          if (!it.slot || !it.productId) continue;
          const prod = byId.get(it.productId);
          if (!prod) continue;
          const mode: SlotConditionMode = it.condition === "USED" || it.condition === "REFURBISHED" ? "USED_ONLY" : "BEST_VALUE";
          const listing = (mode === "USED_ONLY" ? prod.bestUsedListing ?? prod.bestOverallListing : prod.bestOverallListing) ?? prod.searchLinks[0];
          if (listing) next[it.slot] = { product: prod, conditionMode: mode, selectedListing: listing };
        }
        replaceBuild(next);
        showToast(`Loaded shared build: ${d.build.name}`, "emerald");
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, catalog.length]);

  useEffect(() => {
    if (!pickerSlot || pickerTab !== "archive") return;
    const t = window.setTimeout(() => {
      setArchiveLoading(true);
      const q = pickerQuery.trim() || "pro";
      fetch(`/api/products?domain=PC&region=${region}&category=${pickerSlot}&q=${encodeURIComponent(q)}&includeDataset=1&limit=5`)
        .then((r) => r.json())
        .then((d) => setArchiveMatches(d.datasetMatches ?? []))
        .catch(() => setArchiveMatches([]))
        .finally(() => setArchiveLoading(false));
    }, 200);
    return () => window.clearTimeout(t);
  }, [pickerSlot, pickerTab, pickerQuery, region]);

  const regionCfg = getRegionConfig(region);
  const compat = useMemo(() => evaluateCompatibility(mounted ? build : {}), [build, mounted]);
  const selectedCount = mounted ? getSelectedSlotCount(build) : 0;

  const { verifiedTotal, unverifiedCount } = useMemo(() => {
    if (!mounted) return { verifiedTotal: 0, unverifiedCount: 0 };
    let vSum = 0;
    let unv = 0;
    for (const entry of Object.values(build) as Array<BuildState[PCSlotKey]>) {
      if (!entry) continue;
      const fresh = catalog.find((p) => p.id === entry.product.id);
      const l = fresh
        ? entry.conditionMode === "NEW_ONLY"
          ? fresh.bestNewListing ?? fresh.bestOverallListing
          : entry.conditionMode === "USED_ONLY"
            ? fresh.bestUsedListing ?? fresh.bestOverallListing
            : fresh.bestOverallListing
        : entry.selectedListing.verified
          ? entry.selectedListing
          : null;
      if (l && l.verified && l.priceLocal !== null) vSum += l.priceLocal;
      else unv += 1;
    }
    return { verifiedTotal: vSum, unverifiedCount: unv };
  }, [build, catalog, mounted]);

  const getActiveEntryDisplay = (slot: PCSlotKey) => {
    const entry = build[slot];
    if (!entry) return null;
    const fresh = catalog.find((p) => p.id === entry.product.id) ?? entry.product;
    const listing =
      entry.conditionMode === "NEW_ONLY"
        ? fresh.bestNewListing ?? fresh.bestOverallListing ?? entry.selectedListing
        : entry.conditionMode === "USED_ONLY"
          ? fresh.bestUsedListing ?? fresh.bestOverallListing ?? entry.selectedListing
          : fresh.bestOverallListing ?? entry.selectedListing;
    return { product: fresh, conditionMode: entry.conditionMode, listing };
  };

  const applyPreset = (preset: "budget_hybrid" | "mid_am5" | "flagship_4k") => {
    if (catalog.length === 0) return;
    const bySlug = (slug: string) => catalog.find((p) => p.slug === slug);
    const map: Record<string, Array<[PCSlotKey, string, SlotConditionMode]>> = {
      budget_hybrid: [
        ["cpu", "amd-ryzen-5-5600", "BEST_VALUE"],
        ["motherboard", "msi-b550m-pro-vdh-wifi", "NEW_ONLY"],
        ["gpu", "nvidia-rtx-3060-12gb", "BEST_VALUE"],
        ["ram", "corsair-vengeance-lpx-16gb-ddr4-3200", "NEW_ONLY"],
        ["storage", "wd-blue-sn580-1tb-nvme", "NEW_ONLY"],
        ["psu", "corsair-cx650-650w-bronze", "NEW_ONLY"],
        ["case", "montech-air-903-max", "NEW_ONLY"],
      ],
      mid_am5: [
        ["cpu", "amd-ryzen-5-7600", "NEW_ONLY"],
        ["motherboard", "msi-pro-b650m-a-wifi", "NEW_ONLY"],
        ["gpu", "nvidia-rtx-4070-super-12gb", "BEST_VALUE"],
        ["ram", "gskill-flare-x5-32gb-ddr5-6000-cl30", "NEW_ONLY"],
        ["storage", "wd-black-sn850x-2tb-nvme", "NEW_ONLY"],
        ["psu", "corsair-rm750e-750w-gold", "NEW_ONLY"],
        ["case", "lian-li-lancool-216-rgb", "NEW_ONLY"],
        ["cooler", "thermalright-phantom-spirit-120-se", "NEW_ONLY"],
      ],
      flagship_4k: [
        ["cpu", "amd-ryzen-7-9800x3d", "NEW_ONLY"],
        ["motherboard", "asus-rog-strix-b850-f-wifi", "NEW_ONLY"],
        ["gpu", "nvidia-rtx-5080-16gb", "NEW_ONLY"],
        ["ram", "corsair-dominator-titanium-64gb-ddr5-6400", "NEW_ONLY"],
        ["storage", "samsung-990-pro-2tb-nvme", "NEW_ONLY"],
        ["psu", "corsair-rm1000x-shift-1000w", "NEW_ONLY"],
        ["case", "nzxt-h6-flow-panoramic", "NEW_ONLY"],
        ["cooler", "arctic-liquid-freezer-iii-360", "NEW_ONLY"],
        ["fan", "lian-li-uni-fan-sl-inf-3pack", "NEW_ONLY"],
      ],
    };
    const next: BuildState = {};
    for (const [slot, slug, mode] of map[preset]) {
      const p = bySlug(slug);
      if (!p) continue;
      const listing = (mode === "NEW_ONLY" ? p.bestNewListing : mode === "USED_ONLY" ? p.bestUsedListing : p.bestOverallListing) ?? p.bestOverallListing ?? p.searchLinks[0];
      if (listing) next[slot] = { product: p, conditionMode: mode, selectedListing: listing };
    }
    replaceBuild(next);
    showToast("Preset loaded into Workbench", "emerald");
  };

  const handleAddBuildToCart = () => {
    const items: CartItem[] = [];
    for (const slot of PC_SLOTS) {
      const disp = getActiveEntryDisplay(slot.key);
      if (!disp) continue;
      const { product: p, listing: l } = disp;
      const media = getProductDisplayImage(p);
      items.push({
        id: `${p.id}::${l.storeKey}::${l.condition}`,
        productId: p.id,
        slug: p.slug,
        name: p.name,
        brand: p.brand,
        domain: "PC",
        category: p.category,
        condition: l.condition,
        storeKey: l.storeKey,
        storeName: l.storeName,
        storeType: l.storeType,
        region: l.region,
        currency: l.currency,
        unitPrice: l.verified ? l.priceLocal : null,
        shippingCost: l.shippingCost,
        quantity: 1,
        deliveryDaysMin: l.deliveryDaysMin,
        deliveryDaysMax: l.deliveryDaysMax,
        deliveryLabel: l.deliveryLabel,
        paymentMethods: l.paymentMethods,
        url: l.url,
        imageUrl: media.src,
        sellerRating: l.sellerRating,
        verified: Boolean(l.verified && l.priceLocal !== null),
        verifiedAt: l.verifiedAt ?? null,
        source: l.source ?? null,
      });
    }
    if (items.length === 0) {
      showToast("Add at least one component first", "amber");
      return;
    }
    addManyToCart(items);
    router.push("/checkout-planner");
  };

  const handleSaveBuild = async (e: React.FormEvent) => {
    e.preventDefault();
    const items = PC_SLOTS.map((slot) => {
      const disp = getActiveEntryDisplay(slot.key);
      if (!disp) return null;
      return {
        slot: slot.key,
        productId: disp.product.id,
        name: disp.product.name,
        condition: disp.listing.condition,
        storeName: disp.listing.storeName,
        priceLocal: disp.listing.verified ? disp.listing.priceLocal : null,
      };
    }).filter(Boolean);
    if (items.length === 0) return;

    setSaving(true);
    try {
      const res = await fetch("/api/builds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: buildName.trim() || `Custom PC Build (${regionCfg.code})`,
          domain: "PC",
          region,
          mode: "hybrid",
          items,
          totalVerifiedLocal: verifiedTotal,
          unverifiedCount,
          currency: regionCfg.currency,
          estimatedWattage: compat.estimatedWattage,
          compatibility: { status: compat.status, issues: compat.issues },
          notes: buildNotes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      showToast(`Saved "${data.build.name}" (${data.build.shareCode})`, "emerald");
      setSaveOpen(false);
      setBuildName("");
      setBuildNotes("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save build", "rose");
    } finally {
      setSaving(false);
    }
  };

  const pickerCandidates = useMemo(() => {
    if (!pickerSlot) return [];
    let list = catalog.filter((p) => p.category === pickerSlot);
    if (pickerQuery.trim()) {
      const q = pickerQuery.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) || (p.socket ?? "").toLowerCase().includes(q));
    }
    if (pickerOnlyCompat) {
      list = list.filter((candidate) => {
        const cpu = build.cpu?.product;
        const mobo = build.motherboard?.product;
        const pcCase = build.case?.product;
        if (pickerSlot === "motherboard" && cpu?.socket && candidate.socket && candidate.socket !== cpu.socket) return false;
        if (pickerSlot === "cpu" && mobo?.socket && candidate.socket && candidate.socket !== mobo.socket) return false;
        if (pickerSlot === "ram" && mobo?.ramType && candidate.ramType && candidate.ramType !== mobo.ramType) return false;
        if (pickerSlot === "gpu" && pcCase?.maxGpuLengthMm && candidate.gpuLengthMm && candidate.gpuLengthMm > pcCase.maxGpuLengthMm) return false;
        return true;
      });
    }
    return list;
  }, [pickerSlot, catalog, pickerQuery, pickerOnlyCompat, build]);

  const coreSlots = PC_SLOTS.filter((s) => s.group === "core");
  const peripheralSlots = PC_SLOTS.filter((s) => s.group === "peripheral");
  const peripheralSelectedCount = mounted ? peripheralSlots.filter((s) => Boolean(build[s.key])).length : 0;

  // Rig Visual Mosaic on Left Panel (real photos of GPU / CPU / Case / Mobo!)
  const mosaicSlots: Array<{ key: PCSlotKey; label: string; fallback: string }> = [
    { key: "gpu", label: "GPU", fallback: "/images/cat-gpu.jpg" },
    { key: "case", label: "Chassis", fallback: "/images/cat-case.jpg" },
    { key: "cpu", label: "CPU", fallback: "/images/hero-pc.jpg" },
    { key: "motherboard", label: "Board", fallback: "/images/cat-setup.jpg" },
  ];

  const renderSlotRow = (slot: (typeof PC_SLOTS)[number]) => {
    const disp = mounted ? getActiveEntryDisplay(slot.key) : null;
    const slotIssues = compat.issues.filter((i) => i.slots.includes(slot.key) && i.severity !== "ok");
    const hasErr = slotIssues.some((i) => i.severity === "error");

    if (!disp) {
      return (
        <div
          key={slot.key}
          className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-white/[0.1] bg-[#0D0D10] px-4 py-3 hover:border-white/[0.24] transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-11 w-11 rounded-xl bg-[#18181B] border border-white/[0.06] overflow-hidden shrink-0">
              <img
                src={getCategoryFallbackImage("PC", slot.key)}
                alt={slot.shortLabel}
                className="h-full w-full object-cover opacity-45"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-semibold text-[#F5F4F0]">{slot.label}</span>
                {slot.required && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" title="Required core component" />}
              </div>
              <div className="text-[11px] text-[#71717A] truncate">{slot.description}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => { setPickerSlot(slot.key); setPickerQuery(""); setPickerTab("curated"); }}
            className="rounded-full border border-white/[0.15] bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#F5F4F0] hover:border-[#D4FF3A] hover:text-[#D4FF3A] flex items-center gap-1 cursor-pointer shrink-0 transition"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>
      );
    }

    const media = getProductDisplayImage(disp.product);
    const liveUrl = disp.listing.imageUrl && /^https?:\/\//i.test(disp.listing.imageUrl) ? disp.listing.imageUrl : null;
    const rowImg = liveUrl ? { src: liveUrl, isLivePhoto: true } : media;

    return (
      <div
        key={slot.key}
        className={`rounded-2xl border p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
          hasErr ? "border-red-500/50 bg-red-500/[0.05]" : "border-white/[0.09] bg-[#111113]"
        }`}
      >
        {/* Left: Real photo thumb + title + status */}
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <div className={`h-14 w-14 rounded-xl overflow-hidden border border-white/[0.08] shrink-0 ${rowImg.isLivePhoto ? "bg-[#F5F5F3]" : "bg-[#18181B]"}`}>
            <img
              src={rowImg.src}
              alt={disp.product.name}
              onError={(e) => { (e.currentTarget as HTMLImageElement).src = getCategoryFallbackImage("PC", slot.key); }}
              className={`h-full w-full ${rowImg.isLivePhoto ? "object-contain p-1" : "object-cover"}`}
            />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mono-label text-[#71717A]">{slot.shortLabel}</span>
              {disp.listing.verified ? (
                <span className={`rounded-full border px-2 py-0.5 font-mono text-[9px] font-semibold ${conditionMeta(disp.listing.condition).className}`}>
                  LIVE · {conditionMeta(disp.listing.condition).short}
                </span>
              ) : (
                <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[9px] text-[#A1A1AA]">
                  Unverified
                </span>
              )}
              {hasErr ? (
                <XCircle className="h-3.5 w-3.5 text-red-400" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              )}
            </div>
            <div className="font-display text-sm font-bold text-[#F5F4F0] truncate">{disp.product.name}</div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-[#9A9A9E]">
              <span>{disp.listing.verified ? disp.listing.storeName : `Search: ${disp.listing.storeName}`}</span>
              {disp.product.socket && <span>· {disp.product.socket}</span>}
              {disp.product.ramType && <span>· {disp.product.ramType}</span>}
              {disp.product.wattage ? <span className="text-emerald-400">· {disp.product.wattage}W</span> : null}
            </div>
          </div>
        </div>

        {/* Right: Mode toggle + Price + Icons */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2.5 shrink-0">
          <div className="flex rounded-full bg-[#09090B] border border-white/[0.08] p-0.5 font-mono text-[10px]">
            {([["NEW_ONLY", "New"], ["USED_ONLY", "Used"], ["BEST_VALUE", "Best"]] as const).map(([m, lbl]) => (
              <button
                key={m}
                type="button"
                onClick={() => setSlotConditionMode(slot.key, m)}
                className={`rounded-full px-2.5 py-1 cursor-pointer transition ${
                  disp.conditionMode === m ? "bg-[#F5F4F0] text-[#09090B] font-semibold" : "text-[#9A9A9E] hover:text-white"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="text-right min-w-[84px]">
            <div className={`font-mono text-sm font-bold tabular-nums ${disp.listing.verified && disp.listing.priceLocal !== null ? "text-[#F5F4F0]" : "text-[#71717A]"}`}>
              {disp.listing.verified && disp.listing.priceLocal !== null
                ? formatMoney(disp.listing.priceLocal, disp.listing.currency)
                : "Verify"}
            </div>
            <a
              href={disp.listing.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-mono text-[10px] text-[#D4FF3A] hover:underline"
            >
              {disp.listing.verified ? "Buy" : "Search"} <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </div>

          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setCompareProduct(disp.product)} className="h-8 w-8 rounded-full border border-white/[0.1] flex items-center justify-center text-[#D4D4D8] hover:border-white/30 cursor-pointer" title="Compare stores">
              <Store className="h-3.5 w-3.5" />
            </button>
            <button type="button" onClick={() => { setPickerSlot(slot.key); setPickerQuery(""); setPickerTab("curated"); }} className="rounded-full border border-white/[0.1] px-2.5 h-8 text-[10px] text-[#D4D4D8] hover:border-white/30 cursor-pointer">
              Swap
            </button>
            <button type="button" onClick={() => removeBuildSlot(slot.key)} className="h-8 w-8 rounded-full border border-white/[0.1] flex items-center justify-center text-[#71717A] hover:text-red-400 hover:border-red-400/40 cursor-pointer" title="Remove">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 py-10 space-y-8">
      {/* Clean Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="mono-label text-[#D4FF3A]">
            PC BUILDER WORKBENCH · {(datasetTotal > 0 ? datasetTotal : 66778).toLocaleString()} SPECS
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-[-0.04em] text-[#F5F4F0]">
            Configure your machine.
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => applyPreset("budget_hybrid")} className="btn-ghost h-9 px-4 text-xs cursor-pointer">Budget 1080p</button>
          <button type="button" onClick={() => applyPreset("mid_am5")} className="btn-ghost h-9 px-4 text-xs cursor-pointer">AM5 1440p</button>
          <button type="button" onClick={() => applyPreset("flagship_4k")} className="btn-ghost h-9 px-4 text-xs cursor-pointer">4K Flagship</button>
          <button type="button" onClick={() => setAiDrawerOpen(true)} className="btn-volt h-9 px-4 text-xs cursor-pointer">
            <Sparkles className="h-3.5 w-3.5" /> AI Advisor
          </button>
        </div>
      </div>

      {/* 2-PANE STUDIO WORKBENCH: Left Visual Rig Card (4) | Right Photo Spec List (8) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* LEFT STICKY VISUAL RIG CARD */}
        <aside className="xl:col-span-4 xl:sticky xl:top-24 rounded-3xl bg-[#111113] border border-white/[0.09] overflow-hidden">
          {/* 2x2 Real Photo Rig Mosaic */}
          <div className="grid grid-cols-2 gap-px bg-white/[0.06]">
            {mosaicSlots.map((ms) => {
              const entry = mounted ? getActiveEntryDisplay(ms.key) : null;
              const media = entry ? getProductDisplayImage(entry.product) : { src: ms.fallback, isLivePhoto: false };
              return (
                <div key={ms.key} className={`relative aspect-[4/3] overflow-hidden ${media.isLivePhoto ? "bg-[#F5F5F3]" : "bg-[#141416]"}`}>
                  <img
                    src={media.src}
                    alt={ms.label}
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = ms.fallback; }}
                    className={`h-full w-full ${media.isLivePhoto ? "object-contain p-2.5" : "object-cover"} ${entry ? "" : "opacity-55"}`}
                  />
                  <span className="absolute bottom-2 left-2 rounded-full bg-black/75 backdrop-blur-sm px-2 py-0.5 font-mono text-[9px] text-white">
                    {ms.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="p-6 space-y-5">
            {/* Compatibility + Total */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="mono-label text-[#71717A]">Verified Subtotal ({regionCfg.currency})</div>
                <div className="font-display text-3xl font-bold text-[#F5F4F0] tabular-nums mt-0.5">
                  {formatMoney(verifiedTotal, regionCfg.currency)}
                </div>
                {unverifiedCount > 0 && (
                  <div className="font-mono text-[10px] text-amber-400 mt-0.5">
                    +{unverifiedCount} unverified slot{unverifiedCount === 1 ? "" : "s"}
                  </div>
                )}
              </div>
              <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[10px] font-semibold ${
                compat.status === "incompatible"
                  ? "bg-red-500/15 text-red-300 border border-red-500/35"
                  : compat.status === "warning"
                    ? "bg-amber-500/15 text-amber-300 border border-amber-500/35"
                    : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/35"
              }`}>
                {compat.status === "incompatible" ? <XCircle className="h-3 w-3" /> : compat.status === "warning" ? <AlertTriangle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                {compat.checksPassed}/{compat.totalChecks}
              </span>
            </div>

            {/* Wattage Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between font-mono text-[10px]">
                <span className="text-[#9A9A9E] flex items-center gap-1"><Zap className="h-3 w-3 text-[#D4FF3A]" /> Power Load</span>
                <span className="text-[#F5F4F0] tabular-nums">
                  {compat.estimatedWattage}W / {compat.psuWattage ? `${compat.psuWattage}W PSU` : `${compat.recommendedPsuWatts || 550}W+ rec.`}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${compat.psuWattage ? Math.min(100, Math.round((compat.estimatedWattage / compat.psuWattage) * 100)) : 35}%`,
                    background: compat.psuWattage && compat.estimatedWattage > compat.psuWattage ? "#EF4444" : "#D4FF3A",
                  }}
                />
              </div>
            </div>

            <p className="text-[11px] text-[#9A9A9E] leading-relaxed border-t border-white/[0.07] pt-3">
              {compat.bottleneckSummary}
            </p>

            {/* Primary Actions */}
            <div className="space-y-2">
              <button type="button" onClick={handleAddBuildToCart} className="btn-volt w-full h-11 text-xs cursor-pointer">
                <ShoppingBag className="h-4 w-4" /> Checkout Plan ({selectedCount} Parts)
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setSaveOpen(true)} className="btn-ghost h-10 text-xs cursor-pointer">
                  <Save className="h-3.5 w-3.5" /> Save Build
                </button>
                <button type="button" onClick={() => { clearBuild(); showToast("Workbench cleared", "cyan"); }} className="btn-ghost h-10 text-xs cursor-pointer">
                  <RotateCcw className="h-3.5 w-3.5" /> Clear
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* RIGHT: CLEAN PHOTO-ROW SPEC SHEET */}
        <div className="xl:col-span-8 space-y-5">
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="mono-label text-[#9A9A9E]">Core Components (9 Slots)</h2>
              <span className="font-mono text-[10px] text-[#71717A] tabular-nums">{selectedCount} / {PC_SLOTS.length} selected</span>
            </div>
            <div className="space-y-2.5">{coreSlots.map(renderSlotRow)}</div>
          </section>

          <section className="rounded-3xl border border-white/[0.08] bg-[#0D0D10] overflow-hidden">
            <button
              type="button"
              onClick={() => setPeripheralsOpen((v) => !v)}
              className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/[0.03] transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span className="mono-label text-[#F5F4F0]">Peripherals &amp; Cooling (9 Slots)</span>
                <span className="rounded-full bg-white/[0.07] px-2.5 py-0.5 font-mono text-[10px] text-[#9A9A9E]">
                  {peripheralSelectedCount} added
                </span>
              </div>
              {peripheralsOpen ? <ChevronUp className="h-4 w-4 text-[#9A9A9E]" /> : <ChevronDown className="h-4 w-4 text-[#9A9A9E]" />}
            </button>
            {peripheralsOpen && (
              <div className="p-4 pt-1 space-y-2.5 border-t border-white/[0.07]">
                {peripheralSlots.map(renderSlotRow)}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Part Picker Modal — Photo Grid! */}
      {pickerSlot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={() => setPickerSlot(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[86vh] w-full max-w-4xl flex-col rounded-3xl bg-[#111113] border border-white/[0.12] overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[#F5F4F0]">Select {categoryLabel(pickerSlot)}</h3>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {build.cpu?.product.socket && <span className="font-mono text-[10px] text-[#D4FF3A]">Socket: {build.cpu.product.socket}</span>}
                  {build.motherboard?.product.ramType && <span className="font-mono text-[10px] text-emerald-400">· RAM: {build.motherboard.product.ramType}</span>}
                  {build.case?.product.maxGpuLengthMm && <span className="font-mono text-[10px] text-[#9A9A9E]">· Max GPU: {build.case.product.maxGpuLengthMm}mm</span>}
                </div>
              </div>
              <button type="button" onClick={() => setPickerSlot(null)} className="rounded-full p-2 text-[#9A9A9E] hover:bg-white/[0.08] hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.07] px-6 py-3 bg-[#09090B]">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="h-4 w-4 text-[#71717A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder={`Search ${categoryLabel(pickerSlot)}…`}
                  className="w-full rounded-full border border-white/[0.12] bg-[#111113] pl-9 pr-4 py-2 text-xs text-white focus:border-[#D4FF3A] focus:outline-none"
                />
              </div>
              <div className="flex rounded-full bg-[#111113] border border-white/[0.1] p-0.5 text-[11px]">
                <button type="button" onClick={() => setPickerTab("curated")} className={`rounded-full px-3 py-1 cursor-pointer ${pickerTab === "curated" ? "bg-[#F5F4F0] text-[#09090B] font-semibold" : "text-[#9A9A9E]"}`}>
                  Curated ({pickerCandidates.length})
                </button>
                <button type="button" onClick={() => setPickerTab("archive")} className={`flex items-center gap-1 rounded-full px-3 py-1 cursor-pointer ${pickerTab === "archive" ? "bg-[#D4FF3A] text-[#09090B] font-semibold" : "text-[#9A9A9E]"}`}>
                  <Database className="h-3 w-3" /> 66k Archive
                </button>
              </div>
              {pickerTab === "curated" && (
                <label className="flex items-center gap-1.5 text-[11px] text-[#D4D4D8] cursor-pointer">
                  <input type="checkbox" checked={pickerOnlyCompat} onChange={(e) => setPickerOnlyCompat(e.target.checked)} className="accent-[#D4FF3A]" />
                  Compatible only
                </label>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {pickerTab === "curated" ? (
                loadingCatalog ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-28 rounded-2xl skeleton-shimmer" />)}</div>
                ) : pickerCandidates.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#9A9A9E]">No compatible parts matched. Toggle off &ldquo;Compatible only&rdquo; or check 66k Archive.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {pickerCandidates.map((prod) => {
                      const media = getProductDisplayImage(prod);
                      return (
                        <div key={prod.id} className="rounded-2xl border border-white/[0.08] bg-[#09090B] p-3 flex gap-3 hover:border-white/[0.22] transition">
                          <div className={`h-20 w-20 shrink-0 rounded-xl overflow-hidden border border-white/[0.08] ${media.isLivePhoto ? "bg-[#F5F5F3]" : "bg-[#141416]"}`}>
                            <img src={media.src} alt={prod.name} className={`h-full w-full ${media.isLivePhoto ? "object-contain p-1.5" : "object-cover"}`} />
                          </div>
                          <div className="min-w-0 flex-1 flex flex-col justify-between">
                            <div>
                              <div className="font-display text-xs font-bold text-[#F5F4F0] line-clamp-2">{prod.name}</div>
                              <div className="font-mono text-[10px] text-[#71717A] mt-0.5">
                                {prod.socket ?? ""} {prod.ramType ?? ""} {prod.wattage ? `${prod.wattage}W` : ""}
                              </div>
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-2">
                              <span className="font-mono text-xs font-bold text-[#F5F4F0] tabular-nums">
                                {prod.bestOverallListing?.priceLocal != null
                                  ? formatMoney(prod.bestOverallListing.priceLocal, prod.bestOverallListing.currency)
                                  : prod.refMsrpLocal
                                    ? `~${formatMoney(prod.refMsrpLocal, regionCfg.currency)} ref.`
                                    : "Verify"}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  const chosen = prod.bestOverallListing ?? prod.searchLinks[0];
                                  if (chosen) {
                                    setBuildSlot(pickerSlot, prod, chosen.condition === "USED" ? "USED_ONLY" : "BEST_VALUE", chosen);
                                    setPickerSlot(null);
                                    showToast(`Added ${prod.name}`, "emerald");
                                  }
                                }}
                                className="btn-volt px-3 py-1 text-[10px] cursor-pointer"
                              >
                                + Select
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : archiveLoading ? (
                <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-14 rounded-xl skeleton-shimmer" />)}</div>
              ) : archiveMatches.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#9A9A9E]">Type to search 66,778+ docyx dataset records.</div>
              ) : (
                <div className="space-y-2">
                  {archiveMatches.map((row) => (
                    <div key={row.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#09090B] px-4 py-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-medium text-white truncate">{row.name}</div>
                        <div className="text-[10px] font-mono text-[#71717A]">{row.sourceFile} {row.socket ? `· ${row.socket}` : ""} {row.priceUsd ? `· Ref $${row.priceUsd}` : ""}</div>
                      </div>
                      <a href={regionCfg.stores[0]?.searchUrl(row.name) ?? "#"} target="_blank" rel="noopener noreferrer" className="btn-ghost px-3 py-1.5 text-[10px] shrink-0">
                        Search <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Save Build Modal */}
      {saveOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4" onClick={() => setSaveOpen(false)} role="dialog" aria-modal="true">
          <form onSubmit={handleSaveBuild} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-3xl bg-[#111113] border border-white/[0.12] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Share2 className="h-4 w-4 text-[#D4FF3A]" />
                <h3 className="font-display text-base font-bold text-[#F5F4F0]">Save Build to D1</h3>
              </div>
              <button type="button" onClick={() => setSaveOpen(false)} className="text-[#9A9A9E] hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <input required minLength={2} value={buildName} onChange={(e) => setBuildName(e.target.value)} placeholder="e.g., 1080p Hybrid Rig" className="w-full rounded-xl border border-white/[0.12] bg-[#09090B] px-3.5 py-2.5 text-xs text-white focus:border-[#D4FF3A] focus:outline-none" />
            <textarea rows={2} value={buildNotes} onChange={(e) => setBuildNotes(e.target.value)} placeholder="Notes (optional)" className="w-full rounded-xl border border-white/[0.12] bg-[#09090B] px-3.5 py-2.5 text-xs text-white focus:border-[#D4FF3A] focus:outline-none resize-none" />
            <button type="submit" disabled={saving} className="btn-volt w-full h-11 text-xs cursor-pointer">
              {saving ? "Saving…" : "Save & Generate Share Link"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function BuilderPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1440px] px-8 py-12"><div className="h-96 rounded-3xl skeleton-shimmer" /></div>}>
      <BuilderInner />
    </Suspense>
  );
}
