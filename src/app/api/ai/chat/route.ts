import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { workerFetch, WorkerError, type WorkerAiChatResponse } from "@/lib/worker-client";
import type { Domain, RegionCode } from "@/lib/types";

export const dynamic = "force-dynamic";

const chatSchema = z.object({
  message: z.string().min(2).max(1200),
  domain: z.enum(["PC", "LAPTOP", "PHONE"]).default("PC"),
  region: z.enum(["IN", "US", "GB", "EU", "AE", "GLOBAL"]).default("IN"),
  sessionId: z.string().min(3).max(80).optional(),
});

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("sessionId")?.trim();
  const domain = (req.nextUrl.searchParams.get("domain") || "PC").toUpperCase();
  if (!sessionId) {
    return NextResponse.json({ messages: [] });
  }
  try {
    const data = await workerFetch<{
      messages: Array<{
        id: string;
        role: "user" | "assistant";
        content: string;
        domain: string;
        region: string;
        meta_json?: string | null;
        created_at: string;
      }>;
    }>(`/ai/history/${encodeURIComponent(sessionId)}?domain=${encodeURIComponent(domain)}`, {
      timeoutMs: 8000,
    });
    return NextResponse.json({
      messages: (data.messages ?? []).map((m) => {
        let meta: { modelUsed?: string; searchQueries?: string[] } = {};
        if (m.meta_json) {
          try {
            meta = JSON.parse(m.meta_json);
          } catch {
            meta = {};
          }
        }
        return {
          id: m.id,
          role: m.role,
          content: m.content,
          modelUsed: meta.modelUsed,
          searchQueries: meta.searchQueries,
          createdAt: m.created_at,
        };
      }),
    });
  } catch {
    return NextResponse.json({ messages: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = chatSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid message" },
        { status: 400 }
      );
    }

    const data = await workerFetch<WorkerAiChatResponse>("/ai/chat", {
      method: "POST",
      timeoutMs: 45000,
      body: JSON.stringify({
        message: parsed.data.message.trim(),
        domain: parsed.data.domain as Domain,
        region: parsed.data.region as RegionCode,
        sessionId: parsed.data.sessionId,
      }),
    });

    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof WorkerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI chat request failed" },
      { status: 500 }
    );
  }
}
