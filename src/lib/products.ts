import { prisma } from "./prisma";
import { buildStoreListingsForProduct, getRegionConfig } from "./regions";
import { safeJsonParse } from "./format";
import type {
  Domain,
  PaymentMethod,
  ProductDTO,
  RegionCode,
  StoreListingDTO,
  TierRank,
} from "./types";

type ProductWithListings = {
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
  listings: {
    id: string;
    productId: string;
    region: string;
    storeKey: string;
    storeName: string;
    storeType: string;
    condition: string;
    priceLocal: number;
    currency: string;
    shippingCost: number;
    deliveryDaysMin: number;
    deliveryDaysMax: number;
    deliveryLabel: string;
    paymentMethodsJson: string;
    url: string;
    inStock: boolean;
    sellerRating: number;
    isLive: boolean;
    updatedAt: Date;
  }[];
};

function mapListing(l: ProductWithListings["listings"][number]): StoreListingDTO {
  return {
    id: l.id,
    productId: l.productId,
    region: l.region as RegionCode,
    storeKey: l.storeKey,
    storeName: l.storeName,
    storeType: l.storeType as "NEW" | "USED",
    condition: l.condition as StoreListingDTO["condition"],
    priceLocal: l.priceLocal,
    currency: l.currency,
    shippingCost: l.shippingCost,
    deliveryDaysMin: l.deliveryDaysMin,
    deliveryDaysMax: l.deliveryDaysMax,
    deliveryLabel: l.deliveryLabel,
    paymentMethods: safeJsonParse<PaymentMethod[]>(l.paymentMethodsJson, ["CARD"]),
    url: l.url,
    inStock: l.inStock,
    sellerRating: l.sellerRating,
    isLive: l.isLive,
    updatedAt: l.updatedAt.toISOString(),
  };
}

export function mapProductToDTO(p: ProductWithListings, region: RegionCode): ProductDTO {
  let listings: StoreListingDTO[] = p.listings
    .filter((l) => l.region === region)
    .map(mapListing);

  // Dynamically synthesize deep-linked regional store offers if this region wasn't pre-cached in DB
  if (listings.length === 0) {
    listings = buildStoreListingsForProduct({
      productId: p.id,
      productName: p.name,
      domain: p.domain as Domain,
      priceUsdNew: p.priceUsdNew,
      priceUsdUsed: p.priceUsdUsed,
      priceUsdRefurb: p.priceUsdRefurb,
      region,
    }).map((l, idx) => ({
      ...l,
      id: `${p.id}-${region}-${idx}`,
      paymentMethods: safeJsonParse<PaymentMethod[]>(l.paymentMethodsJson, ["CARD"]),
      updatedAt: new Date().toISOString(),
    }));
  }

  const inStockListings = listings.filter((l) => l.inStock);
  const pool = inStockListings.length > 0 ? inStockListings : listings;
  const newPool = pool.filter((l) => l.condition === "NEW").sort((a, b) => a.priceLocal - b.priceLocal);
  const usedPool = pool
    .filter((l) => l.condition === "USED" || l.condition === "REFURBISHED")
    .sort((a, b) => a.priceLocal - b.priceLocal);
  const allSorted = [...pool].sort((a, b) => a.priceLocal - b.priceLocal);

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
    listings: allSorted,
    bestNewListing: newPool[0] ?? null,
    bestUsedListing: usedPool[0] ?? null,
    bestOverallListing: allSorted[0] ?? null,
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
  const where: Record<string, unknown> = {
    domain: opts.domain, // STRICT domain isolation!
  };

  if (opts.category && opts.category !== "all") {
    where.category = opts.category;
  }
  if (opts.brand && opts.brand !== "all") {
    where.brand = opts.brand;
  }
  if (opts.tier && opts.tier !== "all") {
    where.tierRank = opts.tier;
  }
  if (opts.featured) {
    where.isFeatured = true;
  }
  if (opts.socket) {
    where.socket = opts.socket;
  }
  if (opts.ramType) {
    where.ramType = opts.ramType;
  }
  if (opts.formFactor) {
    where.formFactor = opts.formFactor;
  }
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

  const rows = await prisma.product.findMany({
    where,
    include: {
      listings: {
        where: { region },
      },
    },
    orderBy: [{ isFeatured: "desc" }, { performanceScore: "desc" }],
    take: opts.limit ? Math.min(opts.limit, 250) : 120,
  });

  let mapped = rows.map((r) => mapProductToDTO(r, region));

  // Filter by condition / local price post-mapping so currency scaling is exact
  if (opts.condition && opts.condition !== "ALL") {
    mapped = mapped.filter((p) =>
      p.listings.some((l) => l.condition === opts.condition && l.inStock)
    );
  }

  const effectivePrice = (p: ProductDTO) => {
    if (opts.condition === "NEW") return p.bestNewListing?.priceLocal ?? p.bestOverallListing?.priceLocal ?? 0;
    if (opts.condition === "USED" || opts.condition === "REFURBISHED") {
      return p.bestUsedListing?.priceLocal ?? p.bestOverallListing?.priceLocal ?? 0;
    }
    return p.bestOverallListing?.priceLocal ?? 0;
  };

  if (typeof opts.minPrice === "number" && opts.minPrice > 0) {
    mapped = mapped.filter((p) => effectivePrice(p) >= opts.minPrice!);
  }
  if (typeof opts.maxPrice === "number" && opts.maxPrice > 0) {
    mapped = mapped.filter((p) => effectivePrice(p) <= opts.maxPrice!);
  }

  // Sort
  const sort = opts.sort ?? "featured";
  mapped.sort((a, b) => {
    if (sort === "price_asc") return effectivePrice(a) - effectivePrice(b);
    if (sort === "price_desc") return effectivePrice(b) - effectivePrice(a);
    if (sort === "rating") return b.rating - a.rating || b.reviewCount - a.reviewCount;
    if (sort === "performance") return b.performanceScore - a.performanceScore;
    return Number(b.isFeatured) - Number(a.isFeatured) || b.performanceScore - a.performanceScore;
  });

  // Also search the 66,778+ indexed open-dataset PC parts ONLY when domain === "PC"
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
    const dsWhere: Record<string, unknown> = {
      searchText: { contains: qLower },
    };
    if (opts.category && opts.category !== "all") {
      dsWhere.category = opts.category;
    }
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

  return { products: mapped, datasetMatches, region };
}
