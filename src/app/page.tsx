import { prisma } from "@/lib/prisma";
import { HomeClient } from "@/components/home/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, datasetParts, storeListings] = await Promise.all([
    prisma.product.count().catch(() => 0),
    prisma.datasetPart.count().catch(() => 0),
    prisma.storeListing.count().catch(() => 0),
  ]);

  return <HomeClient counts={{ products, datasetParts, storeListings }} />;
}
