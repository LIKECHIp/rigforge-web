import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getExistingGuestId, getOrCreateGuestId, getSessionUser, isRequestHttps } from "@/lib/auth";
import { workerFetch } from "@/lib/worker-client";

export const dynamic = "force-dynamic";

interface D1AlertRow {
  id: string;
  product_id?: string | null;
  product_name: string;
  domain: string;
  region: string;
  currency: string;
  target_price: number;
  last_verified_price?: number | null;
  condition: string;
  email: string;
  status: string;
  created_at: string;
}

function mapAlert(a: D1AlertRow) {
  return {
    id: a.id,
    productId: a.product_id ?? null,
    productName: a.product_name,
    domain: a.domain,
    region: a.region,
    currency: a.currency,
    targetPrice: a.target_price,
    currentPrice: a.last_verified_price ?? null,
    lastVerifiedPrice: a.last_verified_price ?? null,
    condition: a.condition,
    email: a.email,
    status: a.status,
    createdAt: a.created_at,
  };
}

const alertSchema = z.object({
  productId: z.string().optional().nullable(),
  productName: z.string().min(2).max(160),
  domain: z.enum(["PC", "LAPTOP", "PHONE"]).default("PC"),
  region: z.enum(["IN", "US", "GB", "EU", "AE", "GLOBAL"]).default("IN"),
  currency: z.string().min(3).max(5).default("INR"),
  targetPrice: z.number().positive(),
  currentPrice: z.number().nonnegative().nullable().optional(),
  lastVerifiedPrice: z.number().nonnegative().nullable().optional(),
  condition: z.enum(["ANY", "NEW", "USED", "REFURBISHED"]).default("ANY"),
  email: z.string().email().max(120),
});

export async function GET() {
  try {
    const user = await getSessionUser();
    const guestId = await getExistingGuestId();
    if (!user && !guestId) return NextResponse.json({ alerts: [] });

    const qs = new URLSearchParams();
    if (user?.id) qs.set("userId", user.id);
    if (guestId) qs.set("guestId", guestId);
    const res = await workerFetch<{ alerts: D1AlertRow[] }>(`/alerts?${qs.toString()}`);
    return NextResponse.json({ alerts: (res.alerts ?? []).map(mapAlert) });
  } catch {
    return NextResponse.json({ alerts: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = alertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid price alert input" },
        { status: 400 }
      );
    }

    const user = await getSessionUser();
    const guestId = user ? null : await getOrCreateGuestId(isRequestHttps(req));
    const lastVerified = parsed.data.lastVerifiedPrice ?? parsed.data.currentPrice ?? null;
    const status = lastVerified !== null && lastVerified > 0 && lastVerified <= parsed.data.targetPrice ? "TRIGGERED" : "ACTIVE";

    const res = await workerFetch<{ alert: D1AlertRow }>("/alerts", {
      method: "POST",
      body: JSON.stringify({
        userId: user?.id ?? null,
        guestId,
        productId: parsed.data.productId ?? null,
        productName: parsed.data.productName.trim(),
        domain: parsed.data.domain,
        region: parsed.data.region,
        currency: parsed.data.currency,
        targetPrice: parsed.data.targetPrice,
        lastVerifiedPrice: lastVerified,
        condition: parsed.data.condition,
        email: parsed.data.email.trim().toLowerCase(),
        status,
      }),
    });

    return NextResponse.json({ alert: mapAlert(res.alert) }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create alert" },
      { status: 500 }
    );
  }
}
