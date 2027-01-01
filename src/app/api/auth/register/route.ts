import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword, isRequestHttps, setSessionCookie, signSessionToken } from "@/lib/auth";
import type { RegionCode } from "@/lib/types";

const registerSchema = z.object({
  email: z.string().email().max(120),
  name: z.string().min(2).max(80),
  password: z.string().min(6).max(120),
  region: z.enum(["IN", "US", "GB", "EU", "AE", "GLOBAL"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        email,
        name: parsed.data.name.trim(),
        passwordHash: hashPassword(parsed.data.password),
        region: parsed.data.region ?? "IN",
      },
      select: { id: true, email: true, name: true, region: true, role: true },
    });

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    await setSessionCookie(token, isRequestHttps(req));

    return NextResponse.json({ user: { ...user, region: user.region as RegionCode } }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
