import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRegionConfig } from "@/lib/regions";
import { safeJsonParse } from "@/lib/format";
import type { Domain, RegionCode } from "@/lib/types";

export const dynamic = "force-dynamic";

interface LiveOffer {
  storeName: string;
  title: string;
  priceLocal: number;
  currency: string;
  condition: "NEW" | "USED" | "REFURBISHED";
  url: string;
  source: "serpapi" | "crawl4ai" | "regional-fallback";
  inStock: boolean;
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const query = (sp.get("q") ?? "").trim();
  const region = (sp.get("region") ?? "IN").toUpperCase() as RegionCode;
  const domain = ((sp.get("domain") ?? "PC").toUpperCase() as Domain);
  const forceRefresh = sp.get("refresh") === "1";

  if (!query) {
    return NextResponse.json({ error: "Missing query parameter `q`" }, { status: 400 });
  }

  const cfg = getRegionConfig(region);
  const queryKey = `${region}:${domain}:${query.toLowerCase()}`;

  // 1. Check 24h DB cache
  if (!forceRefresh) {
    const cached = await prisma.priceCache.findUnique({ where: { queryKey } });
    if (cached && cached.expiresAt.getTime() > Date.now()) {
      return NextResponse.json({
        cached: true,
        source: cached.source,
        region,
        currency: cfg.currency,
        fetchedAt: cached.fetchedAt.toISOString(),
        expiresAt: cached.expiresAt.toISOString(),
        offers: safeJsonParse<LiveOffer[]>(cached.payloadJson, []),
      });
    }
  }

  const offers: LiveOffer[] = [];
  let source: "SERPAPI" | "CRAWL4AI" | "FALLBACK" = "FALLBACK";

  // 2. Live SerpApi Google Shopping / Amazon / eBay aggregation when key is present
  const serpKey = process.env.SERPAPI_KEY;
  if (serpKey) {
    try {
      const gl = region === "IN" ? "in" : region === "GB" ? "uk" : region === "EU" ? "de" : region === "AE" ? "ae" : "us";
      const serpUrl = `https://serpapi.com/search.json?engine=google_shopping&q=${encodeURIComponent(query)}&gl=${gl}&hl=en&api_key=${encodeURIComponent(serpKey)}`;
      const res = await fetch(serpUrl, { signal: AbortSignal.timeout(8000), cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          shopping_results?: Array<{
            title?: string;
            source?: string;
            extracted_price?: number;
            link?: string;
            product_link?: string;
            second_hand_condition?: string;
          }>;
        };
        for (const item of (data.shopping_results ?? []).slice(0, 8)) {
          if (item.extracted_price && item.extracted_price > 0) {
            offers.push({
              storeName: item.source ?? "Google Shopping",
              title: item.title ?? query,
              priceLocal: Math.round(item.extracted_price),
              currency: cfg.currency,
              condition: item.second_hand_condition ? "USED" : "NEW",
              url: item.link ?? item.product_link ?? cfg.stores[0]?.searchUrl(query) ?? "#",
              source: "serpapi",
              inStock: true,
            });
          }
        }
        if (offers.length > 0) source = "SERPAPI";
      }
    } catch (err) {
      console.warn("SerpApi lookup failed, falling back:", err);
    }
  }

  // 3. Live Crawl4AI Cloud scraper when key is present
  const crawlKey = process.env.CRAWL4AI_KEY;
  const crawlEndpoint = process.env.CRAWL4AI_API_URL || "https://api.crawl4ai.com/scrape";
  if (crawlKey && offers.length < 4) {
    try {
      const targetStore = cfg.stores.find((s) => s.domains.includes(domain));
      if (targetStore) {
        const res = await fetch(crawlEndpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${crawlKey}`,
          },
          body: JSON.stringify({
            url: targetStore.searchUrl(query),
            formats: ["markdown"],
          }),
          signal: AbortSignal.timeout(10000),
          cache: "no-store",
        });
        if (res.ok) {
          const payload = (await res.json()) as { markdown?: string; data?: { markdown?: string } };
          const md = payload.markdown ?? payload.data?.markdown ?? "";
          const priceRegex = cfg.currency === "INR" ? /₹\s*([0-9,]{3,9})/ : /\$\s*([0-9,]{2,7})/;
          const match = md.match(priceRegex);
          if (match) {
            const parsed = Number(match[1].replace(/,/g, ""));
            if (Number.isFinite(parsed) && parsed > 0) {
              offers.push({
                storeName: targetStore.name,
                title: query,
                priceLocal: Math.round(parsed),
                currency: cfg.currency,
                condition: targetStore.type === "USED" ? "USED" : "NEW",
                url: targetStore.searchUrl(query),
                source: "crawl4ai",
                inStock: true,
              });
              source = source === "SERPAPI" ? "SERPAPI" : "CRAWL4AI";
            }
          }
        }
      }
    } catch (err) {
      console.warn("Crawl4AI scrape failed, falling back:", err);
    }
  }

  // 4. Deep-linked regional store fallbacks so every product ALWAYS has working store links
  const eligibleStores = cfg.stores.filter((s) => s.domains.includes(domain));
  for (const store of eligibleStores) {
    if (!offers.some((o) => o.storeName.toLowerCase() === store.name.toLowerCase())) {
      offers.push({
        storeName: store.name,
        title: `Search "${query}" on ${store.name}`,
        priceLocal: 0,
        currency: cfg.currency,
        condition: store.type === "USED" ? "USED" : "NEW",
        url: store.searchUrl(query),
        source: "regional-fallback",
        inStock: true,
      });
    }
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 1000 * 60 * 60 * 24);
  await prisma.priceCache.upsert({
    where: { queryKey },
    update: { payloadJson: JSON.stringify(offers), source, fetchedAt: now, expiresAt },
    create: { queryKey, region, domain, payloadJson: JSON.stringify(offers), source, fetchedAt: now, expiresAt },
  });

  return NextResponse.json({
    cached: false,
    source,
    region,
    currency: cfg.currency,
    liveKeysConfigured: {
      serpapi: Boolean(serpKey),
      crawl4ai: Boolean(crawlKey),
    },
    fetchedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    offers,
  });
}
