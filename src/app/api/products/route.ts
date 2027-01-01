import { NextRequest, NextResponse } from "next/server";
import { queryProducts } from "@/lib/products";
import { prisma } from "@/lib/prisma";
import type { Domain, RegionCode } from "@/lib/types";

export const dynamic = "force-dynamic";

function parseDomain(raw: string | null): Domain {
  const up = (raw ?? "PC").toUpperCase();
  if (up === "LAPTOP" || up === "LAPTOPS") return "LAPTOP";
  if (up === "PHONE" || up === "PHONES" || up === "MOBILE") return "PHONE";
  return "PC";
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const domain = parseDomain(sp.get("domain"));
    const region = (sp.get("region") ?? "IN").toUpperCase() as RegionCode;
    const category = sp.get("category") ?? undefined;
    const search = sp.get("q") ?? sp.get("search") ?? undefined;
    const brand = sp.get("brand") ?? undefined;
    const condition = (sp.get("condition") ?? "ALL").toUpperCase() as "ALL" | "NEW" | "USED" | "REFURBISHED";
    const tier = sp.get("tier") ?? undefined;
    const featured = sp.get("featured") === "1" || sp.get("featured") === "true";
    const socket = sp.get("socket") ?? undefined;
    const ramType = sp.get("ramType") ?? undefined;
    const formFactor = sp.get("formFactor") ?? undefined;
    const minPrice = sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined;
    const maxPrice = sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined;
    const sort = (sp.get("sort") ?? "featured") as "featured" | "price_asc" | "price_desc" | "rating" | "performance";
    const limit = sp.get("limit") ? Number(sp.get("limit")) : 120;
    const includeDataset = sp.get("includeDataset") === "1" || sp.get("includeDataset") === "true";

    const [{ products, datasetMatches, region: resolvedRegion, verifiedCount }, datasetTotal] = await Promise.all([
      queryProducts({
        domain,
        region,
        category,
        search,
        brand,
        condition,
        tier,
        featured,
        socket,
        ramType,
        formFactor,
        minPrice,
        maxPrice,
        sort,
        limit,
        includeDataset,
      }),
      domain === "PC" ? prisma.datasetPart.count() : Promise.resolve(0),
    ]);

    const brands = Array.from(new Set(products.map((p) => p.brand))).sort();

    return NextResponse.json({
      domain,
      region: resolvedRegion,
      total: products.length,
      verifiedCount,
      datasetTotal,
      brands,
      products,
      datasetMatches,
    });
  } catch (err) {
    console.error("GET /api/products error:", err);
    return NextResponse.json(
      { error: "Failed to query catalog", detail: err instanceof Error ? err.message : "unknown" },
      { status: 500 }
    );
  }
}
