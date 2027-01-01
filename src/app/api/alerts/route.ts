import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getExistingGuestId, getOrCreateGuestId, getSessionUser, isRequestHttps } from "@/lib/auth";

export const dynamic = "force-dynamic";

const alertSchema = z.object({
  productId: z.string().optional().nullable(),
  productName: z.string().min(2).max(160),
  domain: z.enum(["PC", "LAPTOP", "PHONE"]).default("PC"),
  region: z.enum(["IN", "US", "GB", "EU", "AE", "GLOBAL"]).default("IN"),
  currency: z.string().min(3).max(5).default("INR"),
  targetPrice: z.number().positive(),
  currentPrice: z.number().nonnegative(),
  condition: z.enum(["ANY", "NEW", "USED", "REFURBISHED"]).default("ANY"),
  email: z.string().email().max(120),
});

export async function GET() {
  const user = await getSessionUser();
  const guestId = await getExistingGuestId();
  const where = user
    ? guestId
      ? { OR: [{ userId: user.id }, { guestId }] }
      : { userId: user.id }
    : guestId
      ? { guestId }
      : { userId: "__none__" };

  const alerts = await prisma.priceAlert.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ alerts });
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
    const status = parsed.data.currentPrice <= parsed.data.targetPrice ? "TRIGGERED" : "ACTIVE";

    const alert = await prisma.priceAlert.create({
      data: {
        userId: user?.id ?? null,
        guestId,
        productId: parsed.data.productId ?? null,
        productName: parsed.data.productName.trim(),
        domain: parsed.data.domain,
        region: parsed.data.region,
        currency: parsed.data.currency,
        targetPrice: parsed.data.targetPrice,
        currentPrice: parsed.data.currentPrice,
        condition: parsed.data.condition,
        email: parsed.data.email.trim().toLowerCase(),
        status,
      },
    });

    return NextResponse.json({ alert }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create alert" },
      { status: 500 }
    );
  }
}
