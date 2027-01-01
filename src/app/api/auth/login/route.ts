import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isRequestHttps, setSessionCookie, signSessionToken, verifyPassword } from "@/lib/auth";
import { workerFetch } from "@/lib/worker-client";
import type { RegionCode } from "@/lib/types";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });
    }

    const email = parsed.data.email.trim().toLowerCase();
    const data = await workerFetch<{
      user: {
        id: string;
        email: string;
        name: string;
        password_hash: string;
        role: string;
        region: string;
      } | null;
    }>(`/users/by-email?email=${encodeURIComponent(email)}`);

    const user = data?.user;
    if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    await setSessionCookie(token, isRequestHttps(req));

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        region: (user.region || "IN") as RegionCode,
        role: user.role,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sign-in failed" },
      { status: 500 }
    );
  }
}
