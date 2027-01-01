import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getExistingGuestId, getOrCreateGuestId, getSessionUser, isRequestHttps } from "@/lib/auth";
import { generateTicketId } from "@/lib/format";

export const dynamic = "force-dynamic";

const ticketSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(120),
  category: z.string().min(2).max(60),
  region: z.enum(["IN", "US", "GB", "EU", "AE", "GLOBAL"]).default("IN"),
  orderOrStore: z.string().max(120).optional(),
  subject: z.string().min(4).max(160),
  message: z.string().min(10).max(2000),
});

export async function GET(req: NextRequest) {
  const lookup = req.nextUrl.searchParams.get("ticketId")?.trim().toUpperCase();
  if (lookup) {
    const found = await prisma.supportTicket.findUnique({ where: { ticketId: lookup } });
    if (!found) return NextResponse.json({ error: "Ticket ID not found" }, { status: 404 });
    return NextResponse.json({ ticket: found });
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

  const tickets = await prisma.supportTicket.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 25,
  });
  return NextResponse.json({ tickets });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ticketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please complete all required fields." },
        { status: 400 }
      );
    }

    const user = await getSessionUser();
    const guestId = user ? null : await getOrCreateGuestId(isRequestHttps(req));

    let ticketId = generateTicketId();
    // Avoid rare collision
    const exists = await prisma.supportTicket.findUnique({ where: { ticketId } });
    if (exists) ticketId = generateTicketId();

    const ticket = await prisma.supportTicket.create({
      data: {
        ticketId,
        userId: user?.id ?? null,
        guestId,
        name: parsed.data.name.trim(),
        email: parsed.data.email.trim().toLowerCase(),
        category: parsed.data.category,
        region: parsed.data.region,
        orderOrStore: parsed.data.orderOrStore?.trim() || null,
        subject: parsed.data.subject.trim(),
        message: parsed.data.message.trim(),
        status: "OPEN",
      },
    });

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not submit ticket" },
      { status: 500 }
    );
  }
}
