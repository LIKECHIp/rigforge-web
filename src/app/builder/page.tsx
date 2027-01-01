"use client";

import React, { useEffect, useMemo, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Zap,
  Cpu,
  Plus,
  Trash2,
  ShoppingCart,
  Save,
  Sparkles,
  Search,
  X,
  Database,
  ExternalLink,
  Store,
  RotateCcw,
  Share2,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { evaluateCompatibility, getSelectedSlotCount } from "@/lib/compatibility";
import { categoryLabel, conditionMeta, formatMoney } from "@/lib/format";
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

  const [saveOpen, setSaveOpen] = useState(false);
  const [buildName, setBuildName] = useState("");
  const [buildNotes, setBuildNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [peripheralsOpen, setPeripheralsOpen] = useState(false);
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

  // Load share link if present (?share=RG-XXXXXX)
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
          const mode: SlotConditionMode =
            it.condition === "USED" || it.condition === "REFURBISHED" ? "USED_ONLY" : "BEST_VALUE";
          const listing =
            (mode === "USED_ONLY" ? prod.bestUsedListing ?? prod.bestOverallListing : prod.bestOverallListing) ??
            prod.searchLinks[0];
          if (listing) next[it.slot] = { product: prod, conditionMode: mode, selectedListing: listing };
        }
        replaceBuild(next);
        showToast(`Loaded shared build: ${d.build.name}`, "emerald");
      })
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, catalog.length]);

  // Search 66,778+ archive parts when Archive tab is open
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

  // Refresh displayed verified prices cleanly when region changes — ZERO fabricated totals!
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
      if (l && l.verified && l.priceLocal !== null) {
        vSum += l.priceLocal;
      } else {
        unv += 1;
      }
    }
    return { verifiedTotal: vSum, unverifiedCount: unv };
  }, [build, catalog, mounted]);
  const totalPrice = verifiedTotal;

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
        ["cpu", "amd-ryzen-5-5600", "USED_ONLY"],
        ["motherboard", "msi-b550m-pro-vdh-wifi", "NEW_ONLY"],
        ["gpu", "nvidia-rtx-3060-12gb", "USED_ONLY"],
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
      const listing =
        (mode === "NEW_ONLY" ? p.bestNewListing : mode === "USED_ONLY" ? p.bestUsedListing : p.bestOverallListing) ??
        p.bestOverallListing ??
        p.searchLinks[0];
      if (listing) {
        next[slot] = { product: p, conditionMode: mode, selectedListing: listing };
      }
    }
    replaceBuild(next);
    showToast(
      preset === "budget_hybrid"
        ? "Loaded Budget Hybrid 1080p + AI Rig"
        : preset === "mid_am5"
          ? "Loaded AM5 1440p Sweet-Spot Rig"
          : "Loaded 4K RTX 5080 Flagship Rig",
      "cyan"
    );
  };

  const handleAddBuildToCart = () => {
    const items: CartItem[] = [];
    for (const slot of PC_SLOTS) {
      const disp = getActiveEntryDisplay(slot.key);
      if (!disp) continue;
      const { product: p, listing: l } = disp;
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
        priceLocal: disp.listing.priceLocal,
      };
    }).filter(Boolean);

    if (items.length === 0) {
      showToast("Select at least one component before saving", "amber");
      return;
    }

    setSaving(true);
    try {
      const hasNew = items.some((x) => x && x.condition === "NEW");
      const hasUsed = items.some((x) => x && (x.condition === "USED" || x.condition === "REFURBISHED"));
      const res = await fetch("/api/builds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: buildName.trim() || `Custom PC Build (${regionCfg.code})`,
          domain: "PC",
          region,
          mode: hasNew && hasUsed ? "hybrid" : hasUsed ? "used" : "new",
          items,
          totalPriceLocal: verifiedTotal,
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
      showToast(`Saved "${data.build.name}" (Share: ${data.build.shareCode})`, "emerald");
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

  const renderSlotRow = (slot: (typeof PC_SLOTS)[number]) => {
    const disp = mounted ? getActiveEntryDisplay(slot.key) : null;
    const slotIssues = compat.issues.filter((i) => i.slots.includes(slot.key) && i.severity !== "ok");
    const hasErr = slotIssues.some((i) => i.severity === "error");

    return (
      <div
        key={slot.key}
        className={`rounded-xl border p-3.5 transition ${
          hasErr
            ? "border-rose-400/50 bg-rose-500/[0.06]"
            : disp
              ? "border-white/[0.1] bg-white/[0.035]"
              : "border-dashed border-white/[0.1] bg-black/20 hover:border-cyan-400/35"
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Slot Label + Chosen Component */}
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <div className="w-28 sm:w-32 shrink-0">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                  {slot.shortLabel}
                </span>
                {slot.required && <span className="text-[9px] font-mono text-rose-400">*</span>}
              </div>
              <div className="text-[10px] text-slate-500 leading-tight mt-0.5">{slot.description}</div>
            </div>

            {disp ? (
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-display text-sm font-semibold text-white">{disp.product.name}</span>
                  {disp.listing.verified ? (
                    <span className={`rounded-full border px-2 py-0.5 font-mono text-[9px] ${conditionMeta(disp.listing.condition).className}`}>
                      LIVE · {conditionMeta(disp.listing.condition).short}
                    </span>
                  ) : (
                    <span className="rounded-full border border-white/[0.14] bg-white/[0.05] px-2 py-0.5 font-mono text-[9px] text-slate-300">
                      Ref. Spec · Unverified
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                  <span>{disp.listing.verified ? disp.listing.storeName : `Search: ${disp.listing.storeName}`}</span>
                  {disp.product.socket && <span className="font-mono text-slate-300">{disp.product.socket}</span>}
                  {disp.product.ramType && <span className="font-mono text-slate-300">{disp.product.ramType}</span>}
                  {disp.product.formFactor && <span className="font-mono text-slate-300">{disp.product.formFactor}</span>}
                  {disp.product.wattage ? <span className="font-mono text-emerald-300">{disp.product.wattage}W</span> : null}
                  {disp.product.tdpWatts ? <span className="font-mono text-amber-300">{disp.product.tdpWatts}W TDP</span> : null}
                </div>
                {slotIssues.map((iss) => (
                  <div
                    key={iss.id}
                    className={`flex items-center gap-1.5 text-[11px] pt-0.5 ${iss.severity === "error" ? "text-rose-300" : "text-amber-300"}`}
                  >
                    {iss.severity === "error" ? <XCircle className="h-3 w-3 shrink-0" /> : <AlertTriangle className="h-3 w-3 shrink-0" />}
                    <span>{iss.title}</span>
                  </div>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => { setPickerSlot(slot.key); setPickerQuery(""); setPickerTab("curated"); }}
                className="flex flex-1 items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.025] px-3 py-2 text-xs text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200 transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-cyan-300" />
                Choose {slot.label}
              </button>
            )}
          </div>

          {/* Per-slot New / Used / Best Value Toggle + Price + Actions */}
          {disp && (
            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 shrink-0">
              <div className="flex items-center rounded-lg border border-white/[0.09] bg-black/35 p-0.5 text-[10px] font-mono">
                {(
                  [
                    ["NEW_ONLY", "New"],
                    ["USED_ONLY", "Used"],
                    ["BEST_VALUE", "Best"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setSlotConditionMode(slot.key, mode)}
                    className={`rounded-md px-2 py-1 transition cursor-pointer ${
                      disp.conditionMode === mode
                        ? "bg-cyan-400/22 text-cyan-200 font-semibold"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="text-right min-w-[96px]">
                <div className={`font-mono text-sm font-bold ${disp.listing.verified && disp.listing.priceLocal !== null ? "text-white" : "text-slate-400"}`}>
                  {disp.listing.verified && disp.listing.priceLocal !== null
                    ? formatMoney(disp.listing.priceLocal, disp.listing.currency)
                    : "Unverified"}
                </div>
                <a
                  href={disp.listing.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[10px] text-cyan-300 hover:underline"
                >
                  {disp.listing.verified ? "Live Link" : "Search"} <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCompareProduct(disp.product)}
                  title="Compare all regional stores"
                  className="rounded-lg border border-white/[0.1] p-1.5 text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200 cursor-pointer"
                >
                  <Store className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => { setPickerSlot(slot.key); setPickerQuery(""); setPickerTab("curated"); }}
                  className="rounded-lg border border-white/[0.1] px-2 py-1.5 text-[10px] text-slate-200 hover:border-cyan-400/40 cursor-pointer"
                >
                  Swap
                </button>
                <button
                  type="button"
                  onClick={() => removeBuildSlot(slot.key)}
                  title="Remove slot"
                  className="rounded-lg border border-white/[0.1] p-1.5 text-slate-400 hover:border-rose-400/40 hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/12 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-200">
            <Cpu className="h-3.5 w-3.5" /> Custom PC Builder · {(datasetTotal > 0 ? datasetTotal : 66778).toLocaleString()}+ Archive Parts
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Real-Time Compatibility Forge</h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Every slot toggles independently between <span className="text-emerald-300 font-mono">New Only</span>, <span className="text-amber-300 font-mono">Used Only</span>, or <span className="text-cyan-300 font-mono">Best Value</span> with instant socket, DDR, clearance, PSU headroom, and bottleneck checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => applyPreset("budget_hybrid")}
            className="rounded-lg border border-amber-400/35 bg-amber-500/12 px-3 py-2 text-[11px] font-medium text-amber-200 hover:bg-amber-500/20 cursor-pointer"
          >
            Starter: Budget Hybrid
          </button>
          <button
            type="button"
            onClick={() => applyPreset("mid_am5")}
            className="rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-3 py-2 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/20 cursor-pointer"
          >
            Starter: AM5 1440p
          </button>
          <button
            type="button"
            onClick={() => applyPreset("flagship_4k")}
            className="rounded-lg border border-white/[0.14] bg-white/[0.04] px-3 py-2 text-[11px] font-medium text-slate-200 hover:border-cyan-400/40 cursor-pointer"
          >
            Starter: 4K Flagship
          </button>
          <button
            type="button"
            onClick={() => setAiDrawerOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-cyan-400 px-3 py-2 text-[11px] font-bold text-[#07090F] hover:bg-cyan-300 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" /> AI Auto-Build
          </button>
        </div>
      </div>

      {/* Sticky 4-Pill Telemetry Strip (BuildCores-inspired persistent constraint header) */}
      <div className="sticky top-16 z-30 -mx-4 sm:-mx-6 px-4 sm:px-6 py-2.5 bg-[#090A0C]/88 backdrop-blur-xl border-y border-white/[0.08]">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div className="rounded-lg border border-white/[0.09] bg-[#111318] px-3 py-1.5 flex items-center gap-2">
              <span className="font-mono text-[9px] uppercase tracking-wider text-slate-400">Verified</span>
              <span className="font-mono text-xs font-bold text-emerald-300 tabular-nums">
                {formatMoney(totalPrice, regionCfg.currency)}
              </span>
              {unverifiedCount > 0 && (
                <span className="font-mono text-[9px] text-amber-300">+{unverifiedCount} unv.</span>
              )}
            </div>

            <div className={`rounded-lg border px-3 py-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold ${
              compat.status === "incompatible"
                ? "border-rose-400/45 bg-rose-500/12 text-rose-200"
                : compat.status === "warning"
                  ? "border-amber-400/40 bg-amber-500/12 text-amber-200"
                  : "border-emerald-400/35 bg-emerald-500/12 text-emerald-200"
            }`}>
              {compat.status === "incompatible" ? <XCircle className="h-3.5 w-3.5" /> : compat.status === "warning" ? <AlertTriangle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              <span>{compat.status === "compatible" ? "Compatible" : compat.status === "warning" ? "Notices" : "Conflict"}</span>
              <span className="opacity-70">{compat.checksPassed}/{compat.totalChecks}</span>
            </div>

            <div className="rounded-lg border border-white/[0.09] bg-[#111318] px-3 py-1.5 flex items-center gap-1.5 font-mono text-[10px] text-slate-200 tabular-nums">
              <Zap className="h-3 w-3 text-amber-300" />
              <span>{compat.estimatedWattage}W</span>
              {compat.psuWattage ? <span className="text-slate-500">/ {compat.psuWattage}W</span> : null}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSaveOpen(true)}
              className="rounded-lg border border-white/[0.12] bg-[#111318] px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-cyan-400/45 cursor-pointer flex items-center gap-1"
            >
              <Save className="h-3 w-3 text-cyan-300" /> Save
            </button>
            <button
              type="button"
              onClick={handleAddBuildToCart}
              className="rounded-lg bg-cyan-400 px-3 py-1.5 text-[11px] font-bold text-[#090A0C] hover:bg-cyan-300 cursor-pointer flex items-center gap-1"
            >
              <ShoppingCart className="h-3 w-3" /> Checkout
            </button>
          </div>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: 18 Slots (Core expanded, Peripherals collapsible accordion — Monty Hayton pattern) */}
        <div className="xl:col-span-8 space-y-5">
          <section className="rounded-2xl glass-panel p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white">Core System Architecture (9 Slots)</h2>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {selectedCount} / {PC_SLOTS.length} populated
              </span>
            </div>
            <div className="space-y-2">{coreSlots.map(renderSlotRow)}</div>
          </section>

          <section className="rounded-2xl glass-panel overflow-hidden">
            <button
              type="button"
              onClick={() => setPeripheralsOpen((v) => !v)}
              className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-white/[0.025] transition cursor-pointer"
              aria-expanded={peripheralsOpen}
            >
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-base font-bold text-white">Peripherals &amp; Accessories (9 Slots)</h2>
                <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-slate-300 tabular-nums">
                  {peripheralSelectedCount} selected
                </span>
              </div>
              <span className="font-mono text-[11px] text-cyan-300">
                {peripheralsOpen ? "Collapse −" : "Expand +"}
              </span>
            </button>
            {peripheralsOpen && (
              <div className="px-5 pb-5 pt-1 space-y-2 border-t border-white/[0.06]">
                {peripheralSlots.map(renderSlotRow)}
              </div>
            )}
          </section>
        </div>

        {/* Right: Sticky Compatibility & Power Command Panel */}
        <aside className="xl:col-span-4 space-y-4 xl:sticky xl:top-20">
          {/* Status Banner */}
          <div
            className={`rounded-2xl border p-5 space-y-4 backdrop-blur-xl ${
              compat.status === "incompatible"
                ? "border-rose-400/50 bg-rose-950/50"
                : compat.status === "warning"
                  ? "border-amber-400/45 bg-amber-950/40"
                  : "border-emerald-400/40 bg-emerald-950/35"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {compat.status === "incompatible" ? (
                  <XCircle className="h-5 w-5 text-rose-400" />
                ) : compat.status === "warning" ? (
                  <AlertTriangle className="h-5 w-5 text-amber-300" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                )}
                <span className="font-display text-base font-bold text-white capitalize">
                  {compat.status === "compatible"
                    ? "100% Compatible"
                    : compat.status === "warning"
                      ? "Compatible w/ Notices"
                      : "Compatibility Conflict"}
                </span>
              </div>
              <span className="font-mono text-[10px] text-slate-300">
                {compat.checksPassed}/{compat.totalChecks} checks
              </span>
            </div>

            <div className="flex items-end justify-between border-t border-white/[0.1] pt-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Verified Subtotal ({regionCfg.currency})
                </div>
                <div className="font-mono text-2xl font-bold text-white">
                  {formatMoney(totalPrice, regionCfg.currency)}
                </div>
                {unverifiedCount > 0 && (
                  <div className="text-[10px] font-mono text-amber-300 mt-0.5">
                    + {unverifiedCount} unverified slot{unverifiedCount === 1 ? "" : "s"} — verify via Store icon
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Est. Load</div>
                <div className="flex items-center gap-1 font-mono text-lg font-bold text-cyan-300">
                  <Zap className="h-4 w-4" /> {compat.estimatedWattage}W
                </div>
              </div>
            </div>

            {/* PSU Headroom Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between font-mono text-[10px]">
                <span className="text-slate-300">PSU Headroom</span>
                <span className="text-slate-200">
                  {compat.psuWattage
                    ? `${compat.psuWattage}W (${compat.headroomPct ?? 0}% buffer)`
                    : `Rec. ${compat.recommendedPsuWatts || 550}W+`}
                </span>
              </div>
              <div className="h-2 rounded-full bg-black/40 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${
                      compat.psuWattage
                        ? Math.min(100, Math.round((compat.estimatedWattage / compat.psuWattage) * 100))
                        : compat.estimatedWattage > 0
                          ? 45
                          : 0
                    }%`,
                    background:
                      compat.psuWattage && compat.estimatedWattage > compat.psuWattage
                        ? "#F43F5E"
                        : compat.psuWattage && compat.psuWattage < compat.estimatedWattage * 1.2
                          ? "#FFB020"
                          : "#10B981",
                  }}
                />
              </div>
            </div>

            {/* CPU vs GPU Bottleneck Meter */}
            <div className="rounded-xl border border-white/[0.08] bg-black/30 p-3 space-y-1">
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span className="text-slate-400 uppercase tracking-wider">Tier Balance / Bottleneck</span>
                <span
                  className={
                    compat.bottleneckTarget === "balanced"
                      ? "text-emerald-300 font-semibold"
                      : compat.bottleneckTarget === "unknown"
                        ? "text-slate-500"
                        : "text-amber-300 font-semibold"
                  }
                >
                  {compat.bottleneckPct !== null ? `${compat.bottleneckPct}% delta` : "Pending"}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">{compat.bottleneckSummary}</p>
            </div>

            {/* Issues list */}
            {compat.issues.length > 0 && (
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {compat.issues.map((iss) => (
                  <div
                    key={iss.id}
                    className={`rounded-lg border px-2.5 py-2 text-[11px] ${
                      iss.severity === "error"
                        ? "border-rose-400/35 bg-rose-500/12 text-rose-100"
                        : iss.severity === "warning"
                          ? "border-amber-400/35 bg-amber-500/12 text-amber-100"
                          : "border-emerald-400/25 bg-emerald-500/10 text-emerald-100"
                    }`}
                  >
                    <div className="font-semibold">{iss.title}</div>
                    <div className="text-[10px] opacity-80 mt-0.5">{iss.detail}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleAddBuildToCart}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-3 text-xs font-bold text-[#07090F] shadow-[0_0_24px_rgba(0,229,255,0.25)] hover:bg-cyan-300 cursor-pointer"
              >
                <ShoppingCart className="h-4 w-4" /> Send Build to Unified Cart &amp; Checkout
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSaveOpen(true)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.14] bg-white/[0.05] px-3 py-2.5 text-xs font-medium text-white hover:border-cyan-400/45 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5 text-cyan-300" /> Save Build
                </button>
                <button
                  type="button"
                  onClick={() => { clearBuild(); showToast("Builder cleared", "cyan"); }}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.03] px-3 py-2.5 text-xs font-medium text-slate-300 hover:border-rose-400/40 hover:text-rose-200 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Part Picker Modal */}
      {pickerSlot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 backdrop-blur-sm p-4"
          onClick={() => setPickerSlot(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Select ${categoryLabel(pickerSlot)}`}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl glass-panel border border-white/[0.14] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div>
                <h3 className="font-display text-lg font-bold text-white">Select {categoryLabel(pickerSlot)}</h3>
                <p className="text-[11px] text-slate-400">
                  Choose from curated verified specs or search all {datasetTotal.toLocaleString()} docyx dataset records.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerSlot(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mini-Build Context Strip (BuildCores pattern: active constraints visible while picking!) */}
            {(build.cpu || build.motherboard || build.case) && (
              <div className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.06] bg-white/[0.02] px-5 py-2 text-[10px] font-mono">
                <span className="text-slate-500 uppercase tracking-wider mr-1">Active Build:</span>
                {build.cpu?.product.socket && (
                  <span className="rounded border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 text-cyan-200">
                    Socket: {build.cpu.product.socket}
                  </span>
                )}
                {build.motherboard?.product.ramType && (
                  <span className="rounded border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-emerald-200">
                    RAM: {build.motherboard.product.ramType}
                  </span>
                )}
                {build.case?.product.maxGpuLengthMm && (
                  <span className="rounded border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-amber-200">
                    Max GPU: {build.case.product.maxGpuLengthMm}mm
                  </span>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.07] px-5 py-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  placeholder={`Search ${categoryLabel(pickerSlot)}…`}
                  className="w-full rounded-lg border border-white/[0.1] bg-black/35 pl-9 pr-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="flex rounded-lg border border-white/[0.1] bg-black/30 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPickerTab("curated")}
                  className={`rounded-md px-2.5 py-1 cursor-pointer ${pickerTab === "curated" ? "bg-cyan-400/20 text-cyan-200 font-semibold" : "text-slate-400"}`}
                >
                  Curated ({pickerCandidates.length})
                </button>
                <button
                  type="button"
                  onClick={() => setPickerTab("archive")}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 cursor-pointer ${pickerTab === "archive" ? "bg-amber-400/20 text-amber-200 font-semibold" : "text-slate-400"}`}
                >
                  <Database className="h-3 w-3" /> 66k Archive
                </button>
              </div>

              {pickerTab === "curated" && (
                <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pickerOnlyCompat}
                    onChange={(e) => setPickerOnlyCompat(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  Compatible only
                </label>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {pickerTab === "curated" ? (
                loadingCatalog ? (
                  <div className="space-y-2">
                    {[0, 1, 2].map((i) => <div key={i} className="h-20 rounded-xl skeleton-shimmer" />)}
                  </div>
                ) : pickerCandidates.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    No compatible parts matched. Try disabling &ldquo;Compatible only&rdquo; or checking the 66k Archive tab.
                  </div>
                ) : (
                  pickerCandidates.map((prod) => (
                    <div key={prod.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5 hover:border-cyan-400/35 transition">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-display text-sm font-semibold text-white">{prod.name}</span>
                          {prod.socket && <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[9px] text-cyan-200">{prod.socket}</span>}
                          {prod.ramType && <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[9px] text-emerald-200">{prod.ramType}</span>}
                          {prod.formFactor && <span className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[9px] text-slate-200">{prod.formFactor}</span>}
                          {prod.wattage ? <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] text-amber-200">{prod.wattage}W</span> : null}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{prod.description}</div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {prod.bestNewListing && prod.bestNewListing.priceLocal !== null && (
                          <button
                            type="button"
                            onClick={() => {
                              setBuildSlot(pickerSlot, prod, "NEW_ONLY", prod.bestNewListing!);
                              setPickerSlot(null);
                              showToast(`Equipped ${prod.name} (Verified New)`, "emerald");
                            }}
                            className="rounded-lg border border-emerald-400/35 bg-emerald-500/12 px-2.5 py-1.5 text-right cursor-pointer hover:bg-emerald-500/20"
                          >
                            <div className="text-[8px] font-mono uppercase text-emerald-300">Live New</div>
                            <div className="font-mono text-xs font-bold text-white">
                              {formatMoney(prod.bestNewListing.priceLocal, prod.bestNewListing.currency)}
                            </div>
                          </button>
                        )}
                        {prod.bestUsedListing && prod.bestUsedListing.priceLocal !== null && (
                          <button
                            type="button"
                            onClick={() => {
                              setBuildSlot(pickerSlot, prod, "USED_ONLY", prod.bestUsedListing!);
                              setPickerSlot(null);
                              showToast(`Equipped ${prod.name} (Verified Used)`, "amber");
                            }}
                            className="rounded-lg border border-amber-400/35 bg-amber-500/12 px-2.5 py-1.5 text-right cursor-pointer hover:bg-amber-500/20"
                          >
                            <div className="text-[8px] font-mono uppercase text-amber-300">Live Used</div>
                            <div className="font-mono text-xs font-bold text-amber-200">
                              {formatMoney(prod.bestUsedListing.priceLocal, prod.bestUsedListing.currency)}
                            </div>
                          </button>
                        )}
                        {!prod.bestNewListing && !prod.bestUsedListing && (
                          <button
                            type="button"
                            onClick={() => {
                              const fallbackLink = prod.searchLinks[0];
                              if (fallbackLink) {
                                setBuildSlot(pickerSlot, prod, "BEST_VALUE", fallbackLink);
                                setPickerSlot(null);
                                showToast(`Equipped ${prod.name} (verify price in Store Compare)`, "cyan");
                              }
                            }}
                            className="rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-3 py-1.5 text-right cursor-pointer hover:bg-cyan-500/20"
                          >
                            <div className="text-[8px] font-mono uppercase text-cyan-300">Select Spec</div>
                            <div className="font-mono text-[11px] font-semibold text-white">
                              {prod.refMsrpLocal ? `~${formatMoney(prod.refMsrpLocal, regionCfg.currency)} ref.` : "Verify live"}
                            </div>
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )
              ) : archiveLoading ? (
                <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-14 rounded-xl skeleton-shimmer" />)}</div>
              ) : archiveMatches.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">Type a keyword to query the 66,778+ docyx/pc-part-dataset archive.</div>
              ) : (
                archiveMatches.map((row) => {
                  const link = regionCfg.stores.find((s) => s.domains.includes("PC"))?.searchUrl(row.name) ?? "#";
                  return (
                    <div key={row.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3.5 py-2.5 text-xs">
                      <div className="min-w-0">
                        <div className="font-medium text-white truncate">{row.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">
                          {row.sourceFile} {row.socket ? `· ${row.socket}` : ""} {row.ramType ? `· ${row.ramType}` : ""} {row.priceUsd ? `· Ref $${row.priceUsd}` : ""}
                        </div>
                      </div>
                      <a
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 rounded-lg border border-cyan-400/35 px-2.5 py-1.5 text-[10px] text-cyan-200 hover:bg-cyan-500/12 shrink-0"
                      >
                        Search {regionCfg.code} <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Save Build Modal */}
      {saveOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setSaveOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveBuild}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl glass-panel border border-white/[0.14] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Share2 className="h-4 w-4 text-cyan-300" />
                <h3 className="font-display text-base font-bold text-white">Save &amp; Share Build</h3>
              </div>
              <button type="button" onClick={() => setSaveOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              required
              minLength={2}
              value={buildName}
              onChange={(e) => setBuildName(e.target.value)}
              placeholder="e.g., ₹65K 1080p Streaming & Ollama Hybrid"
              className="w-full rounded-lg border border-white/[0.12] bg-black/40 px-3 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
            <textarea
              rows={2}
              value={buildNotes}
              onChange={(e) => setBuildNotes(e.target.value)}
              placeholder="Notes (optional)"
              className="w-full rounded-lg border border-white/[0.12] bg-black/40 px-3 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none resize-none"
            />
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-bold text-[#07090F] hover:bg-cyan-300 disabled:opacity-60 cursor-pointer"
            >
              {saving ? "Saving to DB…" : "Save Build & Generate Share Link"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function BuilderPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1440px] px-6 py-12"><div className="h-96 rounded-2xl skeleton-shimmer" /></div>}>
      <BuilderInner />
    </Suspense>
  );
}
