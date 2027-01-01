import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { generateText } from "ai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateLocalFallbackRecommendation } from "@/lib/ai-fallback";
import { queryProducts } from "@/lib/products";
import { getRegionConfig } from "@/lib/regions";
import type { AIRecommendationResponse, Domain, RegionCode } from "@/lib/types";

export const dynamic = "force-dynamic";

const reqSchema = z.object({
  query: z.string().min(3).max(600),
  domain: z.enum(["PC", "LAPTOP", "PHONE"]).default("PC"),
  region: z.enum(["IN", "US", "GB", "EU", "AE", "GLOBAL"]).default("IN"),
});

/** GET handler for health/status checks & capability discovery */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    endpoint: "/api/ai/recommend",
    methods: ["GET", "POST"],
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    fallbackReady: true,
    supportedDomains: ["PC", "LAPTOP", "PHONE"],
    usage: "POST { query, domain: 'PC' | 'LAPTOP' | 'PHONE', region: 'IN' | 'US' | 'GB' | 'EU' | 'AE' | 'GLOBAL' }",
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

    const { query, domain, region } = parsed.data as {
      query: string;
      domain: Domain;
      region: RegionCode;
    };

    // Always build a rock-solid local baseline first so we have exact verified productIds, URLs, and fallback safety
    const baseline = await generateLocalFallbackRecommendation({ query, domain, region });

    const geminiKey = process.env.GEMINI_API_KEY;
    if (!geminiKey) {
      return NextResponse.json(baseline);
    }

    // Upgrade narrative, verdict, pros/cons, and follow-up tips with live Google Gemini when key is present
    try {
      const cfg = getRegionConfig(region);
      const { products } = await queryProducts({ domain, region, limit: 40 });
      const catalogDigest = products
        .slice(0, 30)
        .map(
          (p) =>
            `[${p.category}] ${p.name} | New: ${p.bestNewListing?.priceLocal ?? "N/A"} ${cfg.currency} (${p.bestNewListing?.storeName ?? ""}) | Used: ${p.bestUsedListing?.priceLocal ?? "N/A"} ${cfg.currency}`
        )
        .join("\n");

      const googleProvider = createGoogleGenerativeAI({ apiKey: geminiKey });
      const modelId = process.env.GEMINI_MODEL || "gemini-2.5-flash";

      const { text } = await generateText({
        model: googleProvider(modelId),
        system: `You are RIGFORGE AI Tech Architect, strictly locked to domain=${domain} and region=${cfg.name} (${cfg.currency}). NEVER recommend products outside ${domain}. Return ONLY a compact JSON object with keys: headline (string), verdict (string), recommendedMode ("new"|"used"|"hybrid"), followUpTips (array of 3 short strings).`,
        prompt: `User request: "${query}"\n\nBaseline totals computed from live DB:\n- All-New: ${baseline.allNew.totalLocal} ${cfg.currency}\n- All-Used: ${baseline.allUsed.totalLocal} ${cfg.currency}\n- Smart Hybrid: ${baseline.hybrid.totalLocal} ${cfg.currency}\n\nAvailable regional catalog snapshot:\n${catalogDigest}`,
        maxTokens: 500,
      });

      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const aiMeta = JSON.parse(jsonMatch[0]) as Partial<{
          headline: string;
          verdict: string;
          recommendedMode: "new" | "used" | "hybrid";
          followUpTips: string[];
        }>;
        const enriched: AIRecommendationResponse = {
          ...baseline,
          source: "gemini",
          headline: aiMeta.headline || baseline.headline,
          verdict: aiMeta.verdict || baseline.verdict,
          recommendedMode: aiMeta.recommendedMode || baseline.recommendedMode,
          followUpTips:
            Array.isArray(aiMeta.followUpTips) && aiMeta.followUpTips.length > 0
              ? aiMeta.followUpTips.slice(0, 4)
              : baseline.followUpTips,
        };
        return NextResponse.json(enriched);
      }
    } catch (geminiErr) {
      console.warn("Gemini enrichment failed; returning deterministic local recommendation:", geminiErr);
    }

    return NextResponse.json(baseline);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Recommendation failed" },
      { status: 500 }
    );
  }
}
