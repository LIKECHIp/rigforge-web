import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getExistingGuestId, getOrCreateGuestId, getSessionUser, isRequestHttps } from "@/lib/auth";
import { generateShareCode, safeJsonParse } from "@/lib/format";
import { workerFetch, WorkerError } from "@/lib/worker-client";

export const dynamic = "force-dynamic";

interface D1BuildRow {
  id: string;
  user_id?: string | null;
  guest_id?: string | null;
  share_code: string;
  name: string;
  domain: string;
  region: string;
  mode: string;
  items_json: string;
  total_verified_local: number;
  unverified_count: number;
  currency: string;
  estimated_wattage: number;
  compatibility_json: string;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export function mapBuildRow(b: D1BuildRow) {
  return {
    id: b.id,
    shareCode: b.share_code,
    name: b.name,
    domain: b.domain,
    region: b.region,
    mode: b.mode,
    items: safeJsonParse(b.items_json, []),
    totalPriceLocal: b.total_verified_local,
    totalVerifiedLocal: b.total_verified_local,
    unverifiedCount: b.unverified_count ?? 0,
    currency: b.currency,
    estimatedWattage: b.estimated_wattage,
    compatibility: safeJsonParse(b.compatibility_json, {}),
    notes: b.notes ?? null,
    createdAt: b.created_at,
    updatedAt: b.updated_at,
  };
}

const saveBuildSchema = z.object({
  name: z.string().min(2).max(120),
  domain: z.enum(["PC", "LAPTOP", "PHONE"]).default("PC"),
  region: z.enum(["IN", "US", "GB", "EU", "AE", "GLOBAL"]).default("IN"),
  mode: z.enum(["new", "used", "hybrid"]).default("hybrid"),
  items: z.array(z.record(z.unknown())).min(1),
  totalPriceLocal: z.number().nonnegative().optional(),
  totalVerifiedLocal: z.number().nonnegative().optional(),
  unverifiedCount: z.number().int().nonnegative().optional(),
  currency: z.string().min(3).max(5),
  estimatedWattage: z.number().int().nonnegative().optional(),
  compatibility: z.record(z.unknown()).optional(),
  notes: z.string().max(600).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const share = req.nextUrl.searchParams.get("share")?.trim();
    if (share) {
      const res = await workerFetch<{ build: D1BuildRow }>(`/builds?share=${encodeURIComponent(share)}`);
      return NextResponse.json({ build: mapBuildRow(res.build) });
    }

    const user = await getSessionUser();
    const guestId = await getExistingGuestId();
    if (!user && !guestId) return NextResponse.json({ builds: [] });

    const qs = new URLSearchParams();
    if (user?.id) qs.set("userId", user.id);
    if (guestId) qs.set("guestId", guestId);
    const res = await workerFetch<{ builds: D1BuildRow[] }>(`/builds?${qs.toString()}`);
    return NextResponse.json({ builds: (res.builds ?? []).map(mapBuildRow) });
  } catch (err) {
    if (err instanceof WorkerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load builds" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = saveBuildSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid build payload" },
        { status: 400 }
      );
    }

    const user = await getSessionUser();
    const guestId = user ? null : await getOrCreateGuestId(isRequestHttps(req));

    const res = await workerFetch<{ build: D1BuildRow }>("/builds", {
      method: "POST",
      body: JSON.stringify({
        userId: user?.id ?? null,
        guestId,
        shareCode: generateShareCode(),
        name: parsed.data.name.trim(),
        domain: parsed.data.domain,
        region: parsed.data.region,
        mode: parsed.data.mode,
        items: parsed.data.items,
        totalVerifiedLocal: parsed.data.totalVerifiedLocal ?? parsed.data.totalPriceLocal ?? 0,
        unverifiedCount: parsed.data.unverifiedCount ?? 0,
        currency: parsed.data.currency,
        estimatedWattage: parsed.data.estimatedWattage ?? 0,
        compatibility: parsed.data.compatibility ?? { status: "compatible" },
        notes: parsed.data.notes ?? null,
      }),
    });

    return NextResponse.json({ build: mapBuildRow(res.build) }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save build" },
      { status: 500 }
    );
  }
}
