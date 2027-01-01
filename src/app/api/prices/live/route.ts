import { NextRequest, NextResponse } from "next/server";
import { getRegionConfig } from "@/lib/regions";
import { workerFetch, type WorkerLiveSearchResponse } from "@/lib/worker-client";
import type { Domain, RegionCode } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const query = (sp.get("q") ?? "").trim();
  const region = (sp.get("region") ?? "IN").toUpperCase() as RegionCode;
  const domain = (sp.get("domain") ?? "PC").toUpperCase() as Domain;
  const productId = sp.get("productId") ?? "";
  const forceRefresh = sp.get("refresh") === "1";

  if (!query) {
    return NextResponse.json({ error: "Missing query parameter `q`" }, { status: 400 });
  }

  const cfg = getRegionConfig(region);
  const searchLinks = cfg.stores
    .filter((s) => s.domains.includes(domain))
    .map((s) => ({
      storeKey: s.key,
      storeName: s.name,
      storeType: s.type,
      condition: s.type === "USED" ? (s.supportsRefurbished ? "REFURBISHED" : "USED") : "NEW",
      url: s.searchUrl(query),
      deliveryLabel: s.deliveryLabel,
      paymentMethods: s.paymentMethods,
      sellerRating: s.sellerRating,
    }));

  try {
    const qs = new URLSearchParams({
      q: query,
      region,
      domain,
      ...(productId ? { productId } : {}),
      ...(forceRefresh ? { refresh: "1" } : {}),
    });

    const data = await workerFetch<WorkerLiveSearchResponse>(`/search/live?${qs.toString()}`, {
      timeoutMs: 20000,
    });

    return NextResponse.json({
      query: data.query,
      region: data.region,
      domain: data.domain,
      currency: cfg.currency,
      cached: data.cached,
      listings: data.listings ?? [],
      sourcesChecked: data.sourcesChecked ?? [],
      webGrounding: data.webGrounding ?? null,
      note: data.note ?? null,
      searchLinks,
    });
  } catch (err) {
    return NextResponse.json({
      query,
      region,
      domain,
      currency: cfg.currency,
      cached: false,
      listings: [],
      sourcesChecked: [],
      note: err instanceof Error ? `Live price backend unreachable: ${err.message}` : "Live price backend unreachable.",
      searchLinks,
    });
  }
}
