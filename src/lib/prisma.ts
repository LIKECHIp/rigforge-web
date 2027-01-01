import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

function resolveRuntimeDatabaseUrl(): string | undefined {
  const configured = process.env.DATABASE_URL;
  // On Vercel Serverless with SQLite, copy the build-seeded dev.db into writable /tmp once per cold start.
  // Switching DATABASE_URL to a PostgreSQL/Supabase URL bypasses this automatically.
  const isSqlite = !configured || configured.startsWith("file:");
  const isBuildPhase =
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.NEXT_PHASE === "phase-export";

  if (process.env.VERCEL && isSqlite && !isBuildPhase) {
    const tmpPath = "/tmp/rigforge-dev.db";
    const candidates = [
      path.join(process.cwd(), "prisma", "dev.db"),
      path.join(process.cwd(), "dev.db"),
    ];
    if (!fs.existsSync(tmpPath)) {
      const source = candidates.find((c) => fs.existsSync(c));
      if (source) {
        try {
          fs.copyFileSync(source, tmpPath);
        } catch (err) {
          console.warn("Could not copy SQLite DB to /tmp:", err);
        }
      }
    }
    if (fs.existsSync(tmpPath)) {
      return `file:${tmpPath}`;
    }
  }
  return configured;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const runtimeUrl = resolveRuntimeDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(runtimeUrl ? { datasources: { db: { url: runtimeUrl } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
