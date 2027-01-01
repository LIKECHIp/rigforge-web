import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { mapProductToDTO } from "@/lib/products";
import type { RegionCode } from "@/lib/types";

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
      include: { listings: { where: { region } } },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product: mapProductToDTO(product, region) });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to fetch product" },
      { status: 500 }
    );
  }
}
