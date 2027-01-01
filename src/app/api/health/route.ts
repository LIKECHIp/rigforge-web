import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [products, datasetParts, storeListings, savedBuilds, supportTickets] = await Promise.all([
      prisma.product.count(),
      prisma.datasetPart.count(),
      prisma.storeListing.count(),
      prisma.savedBuild.count(),
      prisma.supportTicket.count(),
    ]);

    return NextResponse.json({
      status: "ok",
      app: "RIGFORGE",
      version: "1.0.0",
      timestamp: new Date().toISOString(),
      database: {
        connected: true,
        products,
        datasetParts,
        storeListings,
        savedBuilds,
        supportTickets,
      },
      integrations: {
        gemini: Boolean(process.env.GEMINI_API_KEY),
        serpapi: Boolean(process.env.SERPAPI_KEY),
        crawl4ai: Boolean(process.env.CRAWL4AI_KEY),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { status: "error", message: err instanceof Error ? err.message : "Database unavailable" },
      { status: 500 }
    );
  }
}
