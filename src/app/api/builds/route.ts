import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getExistingGuestId, getOrCreateGuestId, getSessionUser, isRequestHttps } from "@/lib/auth";
import { generateShareCode, safeJsonParse } from "@/lib/format";

export const dynamic = "force-dynamic";

const saveBuildSchema = z.object({
  name: z.string().min(2).max(120),
  domain: z.enum(["PC", "LAPTOP", "PHONE"]).default("PC"),
  region: z.enum(["IN", "US", "GB", "EU", "AE", "GLOBAL"]).default("IN"),
  mode: z.enum(["new", "used", "hybrid"]).default("hybrid"),
  items: z.array(z.record(z.unknown())).min(1),
  totalPriceLocal: z.number().nonnegative(),
  currency: z.string().min(3).max(5),
  estimatedWattage: z.number().int().nonnegative().optional(),
  compatibility: z.record(z.unknown()).optional(),
  notes: z.string().max(600).optional(),
});

export async function GET(req: NextRequest) {
  const share = req.nextUrl.searchParams.get("share")?.trim();
  if (share) {
    const shared = await prisma.savedBuild.findUnique({ where: { shareCode: share } });
    if (!shared) return NextResponse.json({ error: "Build share code not found" }, { status: 404 });
    return NextResponse.json({
      build: {
        ...shared,
        items: safeJsonParse(shared.itemsJson, []),
        compatibility: safeJsonParse(shared.compatibilityJson, {}),
      },
    });
  }

  const user = await getSessionUser();
  const guestId = await getExistingGuestId();

  const where = user
    ? guestId
      ? { OR: [{ userId: user.id }, { guestId }] }
      : { userId: user.id }
    : guestId
      ? { guestId }
      : { userId: "__none__" };

  const rows = await prisma.savedBuild.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: 50,
  });

  // Fallback for brand-new visitors: include read-only featured demo showcase builds? No, keep user builds clean
  return NextResponse.json({
    builds: rows.map((b) => ({
      ...b,
      items: safeJsonParse(b.itemsJson, []),
      compatibility: safeJsonParse(b.compatibilityJson, {}),
    })),
  });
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

    const created = await prisma.savedBuild.create({
      data: {
        userId: user?.id ?? null,
        guestId,
        shareCode: generateShareCode(),
        name: parsed.data.name.trim(),
        domain: parsed.data.domain,
        region: parsed.data.region,
        mode: parsed.data.mode,
        itemsJson: JSON.stringify(parsed.data.items),
        totalPriceLocal: parsed.data.totalPriceLocal,
        currency: parsed.data.currency,
        estimatedWattage: parsed.data.estimatedWattage ?? 0,
        compatibilityJson: JSON.stringify(parsed.data.compatibility ?? { status: "compatible" }),
        notes: parsed.data.notes ?? null,
      },
    });

    return NextResponse.json(
      {
        build: {
          ...created,
          items: safeJsonParse(created.itemsJson, []),
          compatibility: safeJsonParse(created.compatibilityJson, {}),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save build" },
      { status: 500 }
    );
  }
}
