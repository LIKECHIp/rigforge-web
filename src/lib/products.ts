import { prisma } from "./prisma";
import { buildStoreSearchLinksForProduct, getRegionConfig, usdToLocalRounded } from "./regions";
import { safeJsonParse } from "./format";
import { workerFetch, type LiveVerifiedListingDTO } from "./worker-client";
import type {
  Domain,
  ProductDTO,
  RegionCode,
  StoreListingDTO,
  TierRank,
} from "./types";

type ProductRow = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  domain: string;
  category: string;
  sku: string | null;
  description: string;
  specsJson: string;
  priceUsdNew: number;
  priceUsdUsed: number | null;
  priceUsdRefurb: number | null;
  rating: number;
  reviewCount: number;
  stockStatus: string;
  tdpWatts: number;
  performanceScore: number;
  tierRank: string;
  socket: string | null;
  ramType: string | null;
  formFactor: string | null;
  gpuLengthMm: number | null;
  coolerHeightMm: number | null;
  maxGpuLengthMm: number | null;
  maxCoolerHeightMm: number | null;
  wattage: number | null;
  releaseYear: number;
  isFeatured: boolean;
  source: string;
};

/** Extract discriminating model tokens so we only attach verified D1 quotes to the RIGHT product! */
function getProductMatchTokens(name: string): { modelDigits: string[]; words: string[] } {
  const lower = name.toLowerCase();
  const modelDigits = Array.from(
    new Set(
      (lower.match(/\b(?:rtx|gtx|rx|i[3579])?\s*\d{3,5}[a-z0-9]*\b/g) || [])
        .map((m) => m.replace(/[^0-9]/g, ""))
        .filter((d) => d.length >= 4)
    )
  );
  const stop = new Set([
    "nvidia", "geforce", "amd", "radeon", "intel", "core", "apple", "samsung", "google",
    "gaming", "wifi", "edition", "series", "graphics", "card", "processor", "ddr4", "ddr5",
    "nvme", "pcie", "gen4", "gen5", "atx", "matx", "itx", "gb", "tb", "oc", "pro", "max",
    "black", "white", "gold", "bronze", "plus", "modular", "rgb", "ssd", "ram", "kit",
  ]);
  const words = lower
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stop.has(w) && !/^\d+$/.test(w));
  return { modelDigits, words };
}

function matchVerifiedListingsToProduct(
  product: ProductRow,
  allVerified: LiveVerifiedListingDTO[],
  region: RegionCode
): StoreListingDTO[] {
  const cfg = getRegionConfig(region);
  const { modelDigits, words } = getProductMatchTokens(product.name);
  const pLower = product.name.toLowerCase();
  const wantsTi = /\bti\b/.test(pLower);
  const wantsSuper = /\bsuper\b/.test(pLower);
  const wantsXt = /\bxt\b/.test(pLower);
  const wantsX3d = /\bx3d\b/.test(pLower);
  const wants12gb = /\b12\s?gb\b/.test(pLower);
  const isComponent = ["cpu", "gpu", "motherboard", "ram", "storage", "psu", "cooler", "case"].includes(product.category);
  const isSystemTitle = /\b(desktop|mini[- ]?tower|tower|laptop|notebook|prebuilt|pre[- ]?built|all[- ]?in[- ]?one|workstation|gaming pc|assembled pc|full pc|custom pc|pc build|nerox|corelite|apex starter|octane rendering|for lumion|for blender|victus|legion|loq|zephyrus|combo|bundle)\b/i;

  const matched = allVerified.filter((vl) => {
    if (vl.productId && vl.productId === product.id) return true;
    const t = vl.title.toLowerCase();

    // Strong model-digit match required when product has 4+ digit model numbers
    if (modelDigits.length > 0 && !modelDigits.every((d) => t.includes(d))) return false;

    // Never match full prebuilt desktops/laptops/custom PC builds as standalone PC components!
    if (isComponent && product.category !== "case") {
      if (isSystemTitle.test(t)) return false;
      if ((t.includes("/") || t.includes("·")) && /\b(ram|ddr4|ddr5|ssd|nvme)\b/i.test(t) && /\b(ryzen|intel|core\s+i[3579])\b/i.test(t)) return false;
    }

    // Avoid mixing base GPU with Ti / Super / XT / 8GB variants
    if (product.category === "gpu") {
      if (!wantsTi && /\bti\b/.test(t)) return false;
      if (!wantsSuper && /\bsuper\b/.test(t)) return false;
      if (!wantsXt && /\bxt\b/.test(t)) return false;
      if (wants12gb && /\b8\s?gb\b/.test(t) && !/\b12\s?gb\b/.test(t)) return false;
    }

    // Avoid mixing CPU variants (e.g. Ryzen 5 5600 vs 5600G / 5600X / 5600GT / 5600X3D)
    if (product.category === "cpu") {
      if (!wantsX3d && /\bx3d\b/.test(t)) return false;
      for (const d of modelDigits) {
        const wantG = new RegExp(`\\b${d}g(?:t)?\\b`).test(pLower);
        const wantX = new RegExp(`\\b${d}x\\b`).test(pLower);
        const wantF = new RegExp(`\\b${d}f\\b`).test(pLower);
        const hasG = new RegExp(`\\b${d}g(?:t)?\\b`).test(t);
        const hasX = new RegExp(`\\b${d}x\\b`).test(t);
        const hasF = new RegExp(`\\b${d}f\\b`).test(t);
        if (!wantG && hasG) return false;
        if (!wantX && hasX) return false;
        if (wantF && !hasF) return false;
        if (!wantF && hasF) return false;
      }
    }

    if (modelDigits.length === 0) {
      if (words.length < 2) return false;
      const hits = words.filter((w) => t.includes(w));
      return hits.length >= Math.min(words.length, Math.max(2, Math.ceil(words.length * 0.65)));
    }
    // Check at least 1 meaningful brand/line word matches if no explicit productId
    const brandWord = product.brand.toLowerCase().split(" ")[0];
    const extraWords = words.filter((w) => w !== brandWord);
    if (extraWords.length > 0 && !extraWords.some((w) => t.includes(w))) {
      // Allow GPU/CPU chip matches like "ZOTAC RTX 3060 12GB" matching "NVIDIA GeForce RTX 3060 12GB"
      if (product.category !== "gpu" && product.category !== "cpu") return false;
    }
    return true;
  });

  return matched
    .sort((a, b) => Number(b.inStock) - Number(a.inStock) || a.priceLocal - b.priceLocal)
    .map((vl) => {
      const storeMeta = cfg.stores.find((s) => s.key === vl.storeKey);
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
        deliveryDaysMin: storeMeta?.deliveryDaysMin ?? 3,
        deliveryDaysMax: storeMeta?.deliveryDaysMax ?? 7,
        deliveryLabel: storeMeta?.deliveryLabel ?? (vl.inStock ? "Live Store Dispatch" : "Currently Out of Stock"),
        paymentMethods: storeMeta?.paymentMethods ?? ["UPI", "CARD"],
        url: vl.exactUrl,
        imageUrl: vl.imageUrl ?? null,
        inStock: vl.inStock,
        sellerRating: storeMeta?.sellerRating ?? 4.6,
        isLive: true,
        verified: true,
        isSearchLink: false,
        source: vl.source,
        verifiedAt: vl.verifiedAt,
        updatedAt: vl.verifiedAt,
      };
    });
}

async function fetchVerifiedPool(region: RegionCode, domain: Domain): Promise<LiveVerifiedListingDTO[]> {
  try {
    const res = await workerFetch<{ listings?: LiveVerifiedListingDTO[] }>(
      `/verified/list?region=${encodeURIComponent(region)}&domain=${encodeURIComponent(domain)}`,
      { timeoutMs: 4000 }
    );
    return Array.isArray(res?.listings) ? res.listings : [];
  } catch {
    return [];
  }
}

export function mapProductToDTO(
  p: ProductRow,
  region: RegionCode,
  verifiedPool: LiveVerifiedListingDTO[] = []
): ProductDTO {
  const cfg = getRegionConfig(region);
  const verifiedListings = matchVerifiedListingsToProduct(p, verifiedPool, region);
  const searchLinks: StoreListingDTO[] = buildStoreSearchLinksForProduct({
    productId: p.id,
    productName: p.name,
    domain: p.domain as Domain,
    region,
  });

  // ZERO fabricated prices: best* listings come ONLY from real verified live quotes!
  const inStockVerified = verifiedListings.filter((l) => l.inStock);
  const vPool = inStockVerified.length > 0 ? inStockVerified : verifiedListings;
  const bestNew = vPool.filter((l) => l.condition === "NEW").sort((a, b) => (a.priceLocal ?? 0) - (b.priceLocal ?? 0))[0] ?? null;
  const bestUsed =
    vPool
      .filter((l) => l.condition === "USED" || l.condition === "REFURBISHED")
      .sort((a, b) => (a.priceLocal ?? 0) - (b.priceLocal ?? 0))[0] ?? null;
  const bestOverall = [...vPool].sort((a, b) => (a.priceLocal ?? 0) - (b.priceLocal ?? 0))[0] ?? null;

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    domain: p.domain as Domain,
    category: p.category,
    sku: p.sku,
    description: p.description,
    specs: safeJsonParse<Record<string, string | number | boolean>>(p.specsJson, {}),
    priceUsdNew: p.priceUsdNew,
    priceUsdUsed: p.priceUsdUsed,
    priceUsdRefurb: p.priceUsdRefurb,
    refMsrpLocal: usdToLocalRounded(p.priceUsdNew, region),
    refCurrency: cfg.currency,
    rating: p.rating,
    reviewCount: p.reviewCount,
    stockStatus: p.stockStatus,
    tdpWatts: p.tdpWatts,
    performanceScore: p.performanceScore,
    tierRank: p.tierRank as TierRank,
    socket: p.socket,
    ramType: p.ramType,
    formFactor: p.formFactor,
    gpuLengthMm: p.gpuLengthMm,
    coolerHeightMm: p.coolerHeightMm,
    maxGpuLengthMm: p.maxGpuLengthMm,
    maxCoolerHeightMm: p.maxCoolerHeightMm,
    wattage: p.wattage,
    releaseYear: p.releaseYear,
    isFeatured: p.isFeatured,
    source: p.source,
    verifiedListings,
    searchLinks,
    listings: [...verifiedListings, ...searchLinks],
    bestNewListing: bestNew,
    bestUsedListing: bestUsed,
    bestOverallListing: bestOverall,
    primaryImageUrl:
      bestOverall?.imageUrl ??
      bestNew?.imageUrl ??
      bestUsed?.imageUrl ??
      verifiedListings.find((v) => v.imageUrl)?.imageUrl ??
      null,
  };
}

export interface ProductQueryOptions {
  domain: Domain;
  region?: RegionCode;
  category?: string;
  search?: string;
  brand?: string;
  condition?: "ALL" | "NEW" | "USED" | "REFURBISHED";
  tier?: string;
  featured?: boolean;
  socket?: string;
  ramType?: string;
  formFactor?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "featured" | "price_asc" | "price_desc" | "rating" | "performance";
  limit?: number;
  includeDataset?: boolean;
}

export async function queryProducts(opts: ProductQueryOptions) {
  const region = getRegionConfig(opts.region).code;
  const where: Record<string, unknown> = { domain: opts.domain };

  if (opts.category && opts.category !== "all") where.category = opts.category;
  if (opts.brand && opts.brand !== "all") where.brand = opts.brand;
  if (opts.tier && opts.tier !== "all") where.tierRank = opts.tier;
  if (opts.featured) where.isFeatured = true;
  if (opts.socket) where.socket = opts.socket;
  if (opts.ramType) where.ramType = opts.ramType;
  if (opts.formFactor) where.formFactor = opts.formFactor;
  if (opts.search && opts.search.trim().length > 0) {
    const q = opts.search.trim();
    where.OR = [
      { name: { contains: q } },
      { brand: { contains: q } },
      { description: { contains: q } },
      { specsJson: { contains: q } },
      { category: { contains: q } },
      { socket: { contains: q } },
    ];
  }

  const [rows, verifiedPool] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: [{ isFeatured: "desc" }, { performanceScore: "desc" }],
      take: opts.limit ? Math.min(opts.limit, 250) : 120,
    }),
    fetchVerifiedPool(region, opts.domain),
  ]);

  let mapped = rows.map((r) => mapProductToDTO(r, region, verifiedPool));

  if (opts.condition && opts.condition !== "ALL") {
    const hasVerified = mapped.some((p) => p.verifiedListings.some((l) => l.condition === opts.condition));
    if (hasVerified) {
      mapped = mapped.filter((p) => p.verifiedListings.some((l) => l.condition === opts.condition));
    }
  }

  const sortPrice = (p: ProductDTO) =>
    p.bestOverallListing?.priceLocal ?? p.refMsrpLocal ?? Number.MAX_SAFE_INTEGER;

  if (typeof opts.minPrice === "number" && opts.minPrice > 0) {
    mapped = mapped.filter((p) => (p.bestOverallListing?.priceLocal ?? p.refMsrpLocal ?? 0) >= opts.minPrice!);
  }
  if (typeof opts.maxPrice === "number" && opts.maxPrice > 0) {
    mapped = mapped.filter((p) => (p.bestOverallListing?.priceLocal ?? p.refMsrpLocal ?? 0) <= opts.maxPrice!);
  }

  const sort = opts.sort ?? "featured";
  mapped.sort((a, b) => {
    if (sort === "price_asc") return sortPrice(a) - sortPrice(b);
    if (sort === "price_desc") return sortPrice(b) - sortPrice(a);
    if (sort === "rating") return b.rating - a.rating || b.reviewCount - a.reviewCount;
    if (sort === "performance") return b.performanceScore - a.performanceScore;
    // Bubble verified live quotes gently upward within featured sort
    const av = a.verifiedListings.length > 0 ? 1 : 0;
    const bv = b.verifiedListings.length > 0 ? 1 : 0;
    return bv - av || Number(b.isFeatured) - Number(a.isFeatured) || b.performanceScore - a.performanceScore;
  });

  let datasetMatches: {
    id: number;
    name: string;
    brand: string;
    category: string;
    sourceFile: string;
    priceUsd: number | null;
    specs: Record<string, string | number | boolean | null>;
    socket: string | null;
    ramType: string | null;
    formFactor: string | null;
    wattage: number | null;
  }[] = [];

  if (opts.domain === "PC" && opts.includeDataset && opts.search && opts.search.trim().length >= 2) {
    const qLower = opts.search.trim().toLowerCase();
    const dsWhere: Record<string, unknown> = { searchText: { contains: qLower } };
    if (opts.category && opts.category !== "all") dsWhere.category = opts.category;
    const dsRows = await prisma.datasetPart.findMany({
      where: dsWhere,
      take: 24,
      orderBy: { priceUsd: "asc" },
    });
    datasetMatches = dsRows.map((d) => ({
      id: d.id,
      name: d.name,
      brand: d.brand,
      category: d.category,
      sourceFile: d.sourceFile,
      priceUsd: d.priceUsd,
      specs: safeJsonParse<Record<string, string | number | boolean | null>>(d.specsJson, {}),
      socket: d.socket,
      ramType: d.ramType,
      formFactor: d.formFactor,
      wattage: d.wattage,
    }));
  }

  return {
    products: mapped,
    datasetMatches,
    region,
    verifiedCount: mapped.filter((p) => p.verifiedListings.length > 0).length,
  };
}

export { fetchVerifiedPool };
