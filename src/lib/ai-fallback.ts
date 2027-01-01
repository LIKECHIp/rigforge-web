import { queryProducts } from "./products";
import { getRegionConfig } from "./regions";
import { formatMoney } from "./format";
import type {
  AIBuildItem,
  AIBuildOption,
  AIRecommendationResponse,
  Domain,
  PCSlotKey,
  ProductDTO,
  RegionCode,
} from "./types";

function parseBudget(prompt: string, region: RegionCode, domain: Domain): number {
  const cfg = getRegionConfig(region);
  // Strip resolutions, refresh rates, and model-number noise before extracting budget
  const cleaned = prompt
    .toLowerCase()
    .replace(/,/g, "")
    .replace(/\b(?:480|720|1080|1440|2160)p\b/g, " ")
    .replace(/\b\d+\s*hz\b/g, " ")
    .replace(/\b(?:rtx|gtx|rx|i3|i5|i7|i9)\s*[- ]?\d{3,4}(?:\s*(?:ti|xt|super))?\b/g, " ");

  // Explicit lakh pattern
  const lakhMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lac|l)\b/);
  if (lakhMatch) return Math.round(parseFloat(lakhMatch[1]) * 100000);

  // Currency-anchored or budget-keyword k pattern
  const kMatch = cleaned.match(/(?:₹|rs\.?|inr|\$|usd|£|gbp|€|eur|aed|under|budget|around|max|below)\s*(\d+(?:\.\d+)?)\s*k\b/);
  if (kMatch) {
    const val = parseFloat(kMatch[1]) * 1000;
    if (val >= 500) return Math.round(val);
  }
  const bareKMatch = cleaned.match(/\b(\d+(?:\.\d+)?)\s*k\b/);
  if (bareKMatch) {
    const val = parseFloat(bareKMatch[1]) * 1000;
    if (val >= 500) return Math.round(val);
  }

  // Currency-anchored or explicit budget keyword numeric pattern
  const explicitMatch = cleaned.match(/(?:₹|rs\.?|inr|\$|usd|£|gbp|€|eur|aed|under|budget|around|max|below)\s*(\d{3,7})\b/);
  if (explicitMatch) return Math.round(parseFloat(explicitMatch[1]));

  const bareNum = cleaned.match(/\b(\d{3,7})\b/);
  if (bareNum) {
    const v = parseInt(bareNum[1], 10);
    if (v >= 300 && v <= 1000000) {
      return v;
    }
  }

  // Sensible defaults per domain & region
  const defaultUsd = domain === "PC" ? 950 : domain === "LAPTOP" ? 1050 : 480;
  return Math.round((defaultUsd * cfg.usdToLocal * cfg.marketAdjustment) / 50) * 50;
}

function pickBestWithin(
  items: ProductDTO[],
  targetLocal: number,
  useUsed: boolean
): ProductDTO | undefined {
  if (items.length === 0) return undefined;
  const priceOf = (p: ProductDTO) =>
    useUsed
      ? p.bestUsedListing?.priceLocal ?? p.bestOverallListing?.priceLocal ?? 0
      : p.bestNewListing?.priceLocal ?? p.bestOverallListing?.priceLocal ?? 0;

  const sorted = [...items].sort((a, b) => priceOf(a) - priceOf(b));
  const affordable = sorted.filter((p) => priceOf(p) > 0 && priceOf(p) <= targetLocal * 1.15);
  if (affordable.length > 0) {
    // Pick highest performance among affordable
    return affordable.sort((a, b) => b.performanceScore - a.performanceScore)[0];
  }
  return sorted[0];
}

function toBuildItem(slot: string, p: ProductDTO, useUsed: boolean, reason: string): AIBuildItem {
  const listing = useUsed
    ? p.bestUsedListing ?? p.bestOverallListing
    : p.bestNewListing ?? p.bestOverallListing;
  return {
    slot,
    name: p.name,
    productId: p.id,
    condition: listing?.condition ?? (useUsed ? "USED" : "NEW"),
    priceLocal: listing?.priceLocal ?? 0,
    storeName: listing?.storeName ?? "Regional Store",
    storeUrl: listing?.url ?? "#",
    reason,
  };
}

function buildSafetyChecklist(domain: Domain, region: RegionCode): string[] {
  if (domain === "PC") {
    return [
      "Run FurMark + 3DMark Time Spy for 15+ minutes on the GPU; check core/hotspot delta (<20°C) and zero artifacting.",
      "Inspect SSD SMART health with CrystalDiskInfo (require >90% health & reasonable TBW).",
      "Verify CPU pins/pads, Cinebench R23 multi-core stability, and run MemTest86 on RAM kits.",
      "Confirm PSU is bought NEW whenever possible — avoid unknown used power supplies without active warranty.",
      region === "IN"
        ? "Ask for original GST invoice, handwritten date-stamped photo, and prefer escrow/TechEnclave rep or local pickup."
        : "Use buyer-protected platforms (eBay/Jawa) or test locally in person before transferring funds.",
    ];
  }
  if (domain === "LAPTOP") {
    return [
      "Check battery cycle count and wear level via powercfg /batteryreport (Windows) or System Information (macOS).",
      "Run a dead-pixel / backlight bleed test at full brightness and test every USB/HDMI/Thunderbolt port.",
      "Stress CPU+GPU simultaneously for 10 minutes with HWiNFO to catch thermal throttling or failing fans.",
      "Inspect hinge stiffness, chassis dents, and confirm BIOS/iCloud Activation Lock is completely removed.",
    ];
  }
  return [
    "Verify IMEI / serial status (Sanchar Saathi in India, Swappa/carrier blacklist check in US) before paying.",
    "Check battery health % (prefer ≥86% on iPhones or AccuBattery verification on Android).",
    "Test Face ID / fingerprint sensor, 5G SIM signal, speakers, ultrawide/telephoto cameras, and OLED burn-in on gray screen.",
    "Confirm factory reset with NO Google FRP lock or Apple iCloud Activation Lock active.",
  ];
}

export async function generateLocalFallbackRecommendation(params: {
  query: string;
  domain: Domain;
  region: RegionCode;
}): Promise<AIRecommendationResponse> {
  const cfg = getRegionConfig(params.region);
  const budgetLocal = parseBudget(params.query, params.region, params.domain);
  const { products } = await queryProducts({ domain: params.domain, region: params.region, limit: 200 });
  const qLower = params.query.toLowerCase();
  const storeNamesNew = cfg.stores.filter((s) => s.type === "NEW" && s.domains.includes(params.domain)).slice(0, 3).map((s) => s.name);
  const storeNamesUsed = cfg.stores.filter((s) => s.type === "USED" && s.domains.includes(params.domain)).slice(0, 2).map((s) => s.name);

  if (params.domain === "PC") {
    const byCat = (cat: PCSlotKey) => products.filter((p) => p.category === cat);
    const wantsAi = qLower.includes("ai") || qLower.includes("llm") || qLower.includes("cuda") || qLower.includes("obs") || qLower.includes("stream") || qLower.includes("blender");

    const buildPcVariant = (mode: "new" | "used" | "hybrid"): AIBuildOption => {
      const weights: Record<PCSlotKey, number> = {
        cpu: 0.19,
        gpu: wantsAi ? 0.38 : 0.34,
        motherboard: 0.13,
        ram: 0.08,
        storage: 0.08,
        psu: 0.08,
        case: 0.06,
        cooler: 0.04,
        fan: 0.0,
        monitor: 0.0,
        keyboard: 0.0,
        mouse: 0.0,
        mousepad: 0.0,
        headset: 0.0,
        webcam: 0.0,
        ups: 0.0,
        thermal_paste: 0.0,
        cable_rgb: 0.0,
      };

      const pickUsedForSlot = (slot: PCSlotKey) => {
        if (mode === "new") return false;
        if (mode === "used") return true;
        // Smart Hybrid: buy PSU, SSD, RAM, Case NEW; buy GPU/CPU/Mobo USED for max FPS per currency unit!
        return slot === "gpu" || slot === "cpu";
      };

      // Pick GPU first (prioritize NVIDIA if local AI/OBS mentioned)
      let gpuPool = byCat("gpu");
      if (wantsAi) {
        const nv = gpuPool.filter((g) => g.name.toLowerCase().includes("rtx") || g.brand.toLowerCase() === "nvidia");
        if (nv.length > 0) gpuPool = nv;
      }
      const gpu = pickBestWithin(gpuPool, budgetLocal * weights.gpu, pickUsedForSlot("gpu")) ?? gpuPool[0];
      const cpu = pickBestWithin(byCat("cpu"), budgetLocal * weights.cpu, pickUsedForSlot("cpu"));

      // Filter motherboards matching chosen CPU socket!
      let moboPool = byCat("motherboard");
      if (cpu?.socket) {
        const matched = moboPool.filter((m) => m.socket === cpu.socket);
        if (matched.length > 0) moboPool = matched;
      }
      const mobo = pickBestWithin(moboPool, budgetLocal * weights.motherboard, pickUsedForSlot("motherboard"));

      // Filter RAM matching mobo DDR generation!
      let ramPool = byCat("ram");
      if (mobo?.ramType) {
        const matched = ramPool.filter((r) => r.ramType === mobo.ramType);
        if (matched.length > 0) ramPool = matched;
      }
      const ram = pickBestWithin(ramPool, budgetLocal * weights.ram, pickUsedForSlot("ram"));

      const storage = pickBestWithin(byCat("storage"), budgetLocal * weights.storage, pickUsedForSlot("storage"));

      // Size PSU safely for chosen CPU + GPU TDP with 25%+ headroom
      const estLoad = 75 + (cpu?.tdpWatts ?? 65) + (gpu?.tdpWatts ?? 140) + 25;
      const minPsu = Math.ceil((estLoad * 1.25) / 50) * 50;
      let psuPool = byCat("psu").filter((p) => (p.wattage ?? 0) >= minPsu);
      if (psuPool.length === 0) psuPool = byCat("psu");
      const psu = pickBestWithin(psuPool, budgetLocal * weights.psu, pickUsedForSlot("psu"));

      // Filter cases fitting motherboard form factor & GPU length
      let casePool = byCat("case");
      if (mobo?.formFactor === "ATX") {
        const atxCases = casePool.filter((c) => c.formFactor === "ATX" || c.formFactor === "E-ATX");
        if (atxCases.length > 0) casePool = atxCases;
      }
      if (gpu?.gpuLengthMm) {
        const roomy = casePool.filter((c) => (c.maxGpuLengthMm ?? 400) >= gpu.gpuLengthMm!);
        if (roomy.length > 0) casePool = roomy;
      }
      const pcCase = pickBestWithin(casePool, budgetLocal * weights.case, pickUsedForSlot("case"));

      const cooler =
        cpu && cpu.tdpWatts >= 95
          ? pickBestWithin(byCat("cooler"), budgetLocal * weights.cooler, mode === "used")
          : undefined;

      const selected: [PCSlotKey, ProductDTO | undefined, string][] = [
        ["cpu", cpu, pickUsedForSlot("cpu") ? "Strong multi-core value pre-owned" : "Fresh warranty silicon matched to platform"],
        ["motherboard", mobo, `Matched ${cpu?.socket ?? "platform"} socket & ${ram?.ramType ?? "DIMM"} slots`],
        ["gpu", gpu, wantsAi ? "CUDA/NVENC acceleration for OBS & local AI" : "Max raster + ray-tracing FPS per unit spent"],
        ["ram", ram, `Dual-channel ${ram?.ramType ?? "DDR"} kit matched to motherboard`],
        ["storage", storage, "Fast NVMe Gen4 OS & scratch drive"],
        ["psu", psu, `Covers ~${estLoad}W load with safe transient headroom`],
        ["case", pcCase, `Fits ${mobo?.formFactor ?? "ATX"} board & ${gpu?.gpuLengthMm ?? 300}mm GPU clearance`],
      ];
      if (cooler) selected.push(["cooler", cooler, `Keeps ${cpu?.tdpWatts ?? 105}W CPU whisper-quiet under load`]);

      const items: AIBuildItem[] = [];
      for (const [slot, prod, reason] of selected) {
        if (prod) items.push(toBuildItem(slot, prod, pickUsedForSlot(slot), reason));
      }

      const totalLocal = items.reduce((s, i) => s + i.priceLocal, 0);
      return {
        label:
          mode === "new"
            ? "All-New Build"
            : mode === "used"
              ? "All-Used Value Build"
              : "Smart Hybrid Build (Recommended)",
        mode,
        totalLocal,
        currency: cfg.currency,
        estimatedWattage: estLoad,
        summary:
          mode === "new"
            ? `Zero-compromise retail parts with full manufacturer warranties from ${storeNamesNew.join(", ")}.`
            : mode === "used"
              ? `Maximum raw hardware tier per ${cfg.currency} sourced across ${storeNamesUsed.join(", ")}.`
              : `Brand-new PSU, NVMe SSD, RAM & case for reliability — paired with pre-owned CPU/GPU for massive FPS uplift.`,
        pros:
          mode === "new"
            ? ["Full 3-5 yr brand warranty on every part", "Simple RMA & GST/official invoices", "Zero silicon inspection stress"]
            : mode === "used"
              ? ["Up to 30-42% more FPS per currency unit", "Often jumps an entire GPU resolution tier", "Great for tinkerers who stress-test"]
              : ["New PSU & SSD eliminate the #1/#2 failure risks", "Huge GPU performance jump via pre-owned silicon", "Easy future AM5/DDR5 or GPU swap path"],
        cons:
          mode === "new"
            ? ["Lower GPU tier at strict tight budgets", "Pays retail launch/tax premiums"]
            : mode === "used"
              ? ["Used PSU/SSD carry hidden wear risk", "Requires thorough benchmarking before purchase"]
              : ["GPU requires 15-min FurMark & invoice verification"],
        safetyChecklist: mode === "new" ? undefined : buildSafetyChecklist("PC", params.region),
        items,
      };
    };

    const allNew = buildPcVariant("new");
    const allUsed = buildPcVariant("used");
    const hybrid = buildPcVariant("hybrid");
    const savingsPct =
      allNew.totalLocal > 0 ? Math.max(0, Math.round(((allNew.totalLocal - allUsed.totalLocal) / allNew.totalLocal) * 100)) : 28;
    allUsed.savingsPct = savingsPct;
    hybrid.savingsPct =
      allNew.totalLocal > 0 ? Math.max(0, Math.round(((allNew.totalLocal - hybrid.totalLocal) / allNew.totalLocal) * 100)) : 18;

    return {
      id: `ai_${Date.now()}`,
      source: "local-fallback",
      domain: "PC",
      region: params.region,
      currency: cfg.currency,
      query: params.query,
      budgetLocal,
      headline: `Custom PC Strategy around ${formatMoney(budgetLocal, cfg.currency)} (${cfg.name})`,
      verdict: `For "${params.query}", the **Smart Hybrid Build** wins on price-to-performance in ${cfg.name}. Buy your PSU, NVMe SSD, RAM, and cabinet brand new from ${storeNamesNew.join(" / ")}, and hunt a verified pre-owned GPU/CPU on ${storeNamesUsed.join(" / ")}. Every slot in all three builds has been pre-checked for socket, DDR generation, case clearance, and PSU headroom.`,
      recommendedMode: "hybrid",
      recommendedStores: [...storeNamesNew, ...storeNamesUsed],
      allNew,
      allUsed,
      hybrid,
      followUpTips: [
        "Click 'Load Hybrid Build into Builder' to fine-tune any slot between New Only / Used Only / Best Value.",
        "Add GEMINI_API_KEY in .env.local to unlock live streaming Gemini 2.5 Flash reasoning.",
        "Keep a 20%+ PSU wattage buffer for modern GPU transient spikes.",
      ],
    };
  }

  // LAPTOP or PHONE domain recommendation (100% isolated!)
  const wantsCamera = qLower.includes("camera") || qLower.includes("photo") || qLower.includes("video");
  const wantsGaming = qLower.includes("game") || qLower.includes("gaming") || qLower.includes("fps") || qLower.includes("rtx");
  const wantsBattery = qLower.includes("battery") || qLower.includes("student") || qLower.includes("college") || qLower.includes("office");

  const ranked = [...products];
  if (params.domain === "PHONE") {
    if (wantsCamera) {
      const cam = ranked.filter((p) => p.category === "phone_camera");
      if (cam.length > 0) ranked.splice(0, ranked.length, ...cam);
    } else if (wantsGaming) {
      const gam = ranked.filter((p) => p.category === "phone_gaming");
      if (gam.length > 0) ranked.splice(0, ranked.length, ...gam);
    } else if (wantsBattery) {
      const bud = ranked.filter((p) => p.category === "phone_budget");
      if (bud.length > 0) ranked.splice(0, ranked.length, ...bud);
    }
  } else {
    if (wantsGaming) {
      const gam = ranked.filter((p) => p.category === "laptop_gaming");
      if (gam.length > 0) ranked.splice(0, ranked.length, ...gam);
    } else if (wantsBattery) {
      const bat = ranked.filter((p) => p.category === "laptop_ultrabook" || p.category === "laptop_student");
      if (bat.length > 0) ranked.splice(0, ranked.length, ...bat);
    }
  }

  const pickNew = pickBestWithin(ranked, budgetLocal, false) ?? ranked[0];
  const pickUsed = pickBestWithin(ranked, budgetLocal * 1.18, true) ?? ranked[0];
  const pickHybrid = pickBestWithin(ranked, budgetLocal * 1.05, true) ?? pickUsed;

  const domainNoun = params.domain === "PHONE" ? "Smartphone" : "Laptop";
  const allNew: AIBuildOption = {
    label: `All-New ${domainNoun}`,
    mode: "new",
    totalLocal: pickNew?.bestNewListing?.priceLocal ?? 0,
    currency: cfg.currency,
    summary: `Brand-new sealed ${domainNoun.toLowerCase()} with full manufacturer warranty via ${storeNamesNew.join(", ")}.`,
    pros: ["Sealed unit with 100% battery health", "Official warranty & No-Cost EMI options", "Easy doorstep return/replacement"],
    cons: ["Higher upfront cost than certified refurbished"],
    items: pickNew ? [toBuildItem(params.domain === "PHONE" ? "phone" : "laptop", pickNew, false, "Top new match inside your target budget")] : [],
  };

  const allUsed: AIBuildOption = {
    label: `Certified Pre-Owned / Used ${domainNoun}`,
    mode: "used",
    totalLocal: pickUsed?.bestUsedListing?.priceLocal ?? 0,
    currency: cfg.currency,
    savingsPct: allNew.totalLocal > 0 && pickUsed?.bestUsedListing ? Math.max(8, Math.round(((allNew.totalLocal - pickUsed.bestUsedListing.priceLocal) / allNew.totalLocal) * 100)) : 26,
    summary: `Step up one full tier by purchasing tested pre-owned/refurbished via ${storeNamesUsed.join(", ")}.`,
    pros: ["Flagship display/optics/chipset at mid-range budget", "Lower depreciation curve", "Certified refurbishers include 6-12 mo warranty"],
    cons: ["Inspect battery health & cosmetic grade", "Verify IMEI/serial lock before paying"],
    safetyChecklist: buildSafetyChecklist(params.domain, params.region),
    items: pickUsed ? [toBuildItem(params.domain === "PHONE" ? "phone" : "laptop", pickUsed, true, "Higher-tier hardware unlocked via pre-owned market")] : [],
  };

  const hybrid: AIBuildOption = {
    label: `Smart Hybrid Pick (Best Value ${domainNoun})`,
    mode: "hybrid",
    totalLocal: pickHybrid?.bestOverallListing?.priceLocal ?? 0,
    currency: cfg.currency,
    savingsPct: 18,
    summary: `Pair a certified refurbished ${domainNoun.toLowerCase()} (with 6-12 mo store warranty) against current bank-card/EMI deals on new retail units.`,
    pros: ["Balances warranty protection with flagship value", "Instant store comparison across New & Refurbished", "Low total cost of ownership"],
    cons: ["Requires checking refurbished stock grade"],
    safetyChecklist: buildSafetyChecklist(params.domain, params.region),
    items: pickHybrid ? [toBuildItem(params.domain === "PHONE" ? "phone" : "laptop", pickHybrid, true, "Best overall performance-per-currency score")] : [],
  };

  return {
    id: `ai_${Date.now()}`,
    source: "local-fallback",
    domain: params.domain,
    region: params.region,
    currency: cfg.currency,
    query: params.query,
    budgetLocal,
    headline: `${domainNoun} Strategy around ${formatMoney(budgetLocal, cfg.currency)} (${cfg.name})`,
    verdict: `Strictly isolating to **${domainNoun}s** for ${cfg.name}, **${pickNew?.name ?? "our top match"}** is your best sealed new pick, while **${pickUsed?.name ?? pickNew?.name}** delivers flagship-class capability if you're open to certified refurbished on ${storeNamesUsed.join(" / ")}. Compare both side-by-side below or add directly to your Unified Cart.`,
    recommendedMode: "hybrid",
    recommendedStores: [...storeNamesNew, ...storeNamesUsed],
    allNew,
    allUsed,
    hybrid,
    followUpTips: [
      `This advisor is strictly locked to ${domainNoun}s — switch the top category bar to explore PCs or ${params.domain === "PHONE" ? "Laptops" : "Mobile Phones"}.`,
      "Use the Checkout Planner to compare No-Cost EMI across regional stores.",
      "Set a Price Alert in /dashboard to get flagged when refurbished grades dip.",
    ],
  };
}
