import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { workerFetch, type WorkerHealthResponse } from "@/lib/worker-client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [products, datasetParts, workerHealth] = await Promise.all([
      prisma.product.count().catch(() => 0),
      prisma.datasetPart.count().catch(() => 0),
      workerFetch<WorkerHealthResponse>("/health", { timeoutMs: 5000 }).catch(() => null),
    ]);

    return NextResponse.json({
      status: workerHealth?.status === "ok" ? "ok" : "degraded",
      app: "RIGFORGE",
      version: "2.0.0",
      timestamp: new Date().toISOString(),
      catalog: {
        products,
        datasetParts,
        source: "docyx/pc-part-dataset + curated specs (zero synthetic prices)",
      },
      backend: workerHealth
        ? {
            connected: true,
            worker: workerHealth.worker,
            bindings: workerHealth.bindings,
            counts: workerHealth.counts,
          }
        : {
            connected: false,
            bindings: { d1: false, workersAi: false },
          },
      integrations: {
        workersAi: Boolean(workerHealth?.bindings?.workersAi),
        gemini: Boolean(process.env.GEMINI_API_KEY || workerHealth?.integrations?.gemini),
        serpapi: Boolean(process.env.SERPAPI_KEY || workerHealth?.integrations?.serpapi),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { status: "error", message: err instanceof Error ? err.message : "Health check failed" },
      { status: 500 }
    );
  }
}
