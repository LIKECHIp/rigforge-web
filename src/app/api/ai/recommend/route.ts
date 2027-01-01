import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { workerFetch, type WorkerAiChatResponse } from "@/lib/worker-client";
import { getRegionConfig } from "@/lib/regions";

export const dynamic = "force-dynamic";

const reqSchema = z.object({
  query: z.string().min(3).max(600),
  domain: z.enum(["PC", "LAPTOP", "PHONE"]).default("PC"),
  region: z.enum(["IN", "US", "GB", "EU", "AE", "GLOBAL"]).default("IN"),
  sessionId: z.string().optional(),
});

export async function GET() {
  return NextResponse.json({
    status: "ok",
    endpoint: "/api/ai/recommend",
    preferredEndpoint: "/api/ai/chat",
    methods: ["GET", "POST"],
    backend: "Cloudflare Workers AI + Live Store APIs + D1",
    supportedDomains: ["PC", "LAPTOP", "PHONE"],
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = reqSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request" },
        { status: 400 }
      );
    }

    const { query, domain, region, sessionId } = parsed.data;
    const cfg = getRegionConfig(region);
    const data = await workerFetch<WorkerAiChatResponse>("/ai/chat", {
      method: "POST",
      timeoutMs: 45000,
      body: JSON.stringify({ message: query, domain, region, sessionId }),
    });

    return NextResponse.json({
      source: "workers-ai",
      modelUsed: data.modelUsed,
      domain,
      region,
      currency: cfg.currency,
      query,
      reply: data.reply,
      searchQueries: data.searchQueries,
      verifiedListings: data.verifiedListings,
      webSources: data.webSources,
      sessionId: data.sessionId,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Recommendation failed" },
      { status: 500 }
    );
  }
}
