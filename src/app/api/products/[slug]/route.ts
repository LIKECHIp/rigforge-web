import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fetchVerifiedPool, mapProductToDTO } from "@/lib/products";
import type { Domain, RegionCode } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const region = (req.nextUrl.searchParams.get("region") ?? "IN").toUpperCase() as RegionCode;

    const product = await prisma.product.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const verifiedPool = await fetchVerifiedPool(region, product.domain as Domain);
    return NextResponse.json({ product: mapProductToDTO(product, region, verifiedPool) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch product" },
      { status: 500 }
    );
  }
}
