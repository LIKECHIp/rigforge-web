import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { CURATED_PRODUCTS } from "./catalog-seed-data";

const prisma = new PrismaClient();

const DATASET_FILE_CATEGORY_MAP: Record<string, string> = {
  "cpu.json": "cpu",
  "video-card.json": "gpu",
  "motherboard.json": "motherboard",
  "memory.json": "ram",
  "internal-hard-drive.json": "storage",
  "external-hard-drive.json": "storage",
  "power-supply.json": "psu",
  "case.json": "case",
  "cpu-cooler.json": "cooler",
  "case-fan.json": "fan",
  "fan-controller.json": "fan",
  "case-accessory.json": "cable_rgb",
  "monitor.json": "monitor",
  "keyboard.json": "keyboard",
  "mouse.json": "mouse",
  "headphones.json": "headset",
  "speakers.json": "headset",
  "webcam.json": "webcam",
  "ups.json": "ups",
  "thermal-paste.json": "thermal_paste",
  "optical-drive.json": "cable_rgb",
  "sound-card.json": "headset",
  "wired-network-card.json": "cable_rgb",
  "wireless-network-card.json": "cable_rgb",
  "os.json": "cable_rgb",
};

function inferBrand(name: string): string {
  const first = name.trim().split(/\s+/)[0] || "Generic";
  return first.replace(/[^a-zA-Z0-9.+&-]/g, "").slice(0, 28) || "Generic";
}

function inferRamType(name: string, speed: unknown): string | null {
  const txt = `${name} ${Array.isArray(speed) ? speed.join(" ") : String(speed ?? "")}`.toUpperCase();
  if (txt.includes("DDR5")) return "DDR5";
  if (txt.includes("DDR4")) return "DDR4";
  if (txt.includes("DDR3")) return "DDR3";
  return null;
}

async function seedCuratedProducts() {
  console.log(`Seeding ${CURATED_PRODUCTS.length} curated hardware spec sheets (ZERO synthetic store prices)...`);
  for (const item of CURATED_PRODUCTS) {
    await prisma.product.upsert({
      where: { slug: item.slug },
      update: {
        name: item.name,
        brand: item.brand,
        domain: item.domain,
        category: item.category,
        sku: item.sku ?? null,
        description: item.description,
        specsJson: JSON.stringify(item.specs),
        priceUsdNew: item.priceUsdNew,
        priceUsdUsed: item.priceUsdUsed ?? null,
        priceUsdRefurb: item.priceUsdRefurb ?? null,
        rating: item.rating,
        reviewCount: item.reviewCount,
        stockStatus: item.stockStatus ?? "IN_STOCK",
        tdpWatts: item.tdpWatts ?? 0,
        performanceScore: item.performanceScore,
        tierRank: item.tierRank,
        socket: item.socket ?? null,
        ramType: item.ramType ?? null,
        formFactor: item.formFactor ?? null,
        gpuLengthMm: item.gpuLengthMm ?? null,
        coolerHeightMm: item.coolerHeightMm ?? null,
        maxGpuLengthMm: item.maxGpuLengthMm ?? null,
        maxCoolerHeightMm: item.maxCoolerHeightMm ?? null,
        wattage: item.wattage ?? null,
        releaseYear: item.releaseYear ?? 2025,
        isFeatured: item.isFeatured ?? false,
        source: "curated",
      },
      create: {
        slug: item.slug,
        name: item.name,
        brand: item.brand,
        domain: item.domain,
        category: item.category,
        sku: item.sku ?? null,
        description: item.description,
        specsJson: JSON.stringify(item.specs),
        priceUsdNew: item.priceUsdNew,
        priceUsdUsed: item.priceUsdUsed ?? null,
        priceUsdRefurb: item.priceUsdRefurb ?? null,
        rating: item.rating,
        reviewCount: item.reviewCount,
        stockStatus: item.stockStatus ?? "IN_STOCK",
        tdpWatts: item.tdpWatts ?? 0,
        performanceScore: item.performanceScore,
        tierRank: item.tierRank,
        socket: item.socket ?? null,
        ramType: item.ramType ?? null,
        formFactor: item.formFactor ?? null,
        gpuLengthMm: item.gpuLengthMm ?? null,
        coolerHeightMm: item.coolerHeightMm ?? null,
        maxGpuLengthMm: item.maxGpuLengthMm ?? null,
        maxCoolerHeightMm: item.maxCoolerHeightMm ?? null,
        wattage: item.wattage ?? null,
        releaseYear: item.releaseYear ?? 2025,
        isFeatured: item.isFeatured ?? false,
        source: "curated",
      },
    });
  }
  // Remove any legacy synthetic StoreListing rows so fake prices never survive
  await prisma.storeListing.deleteMany({});
  console.log("Curated specs seeded; legacy synthetic store listings removed.");
}

async function seedDatasetIndex() {
  const existingCount = await prisma.datasetPart.count();
  if (existingCount >= 60000) {
    console.log(`DatasetPart already indexed with ${existingCount.toLocaleString()} real PC parts. Skipping re-import.`);
    return;
  }

  const dataDir = path.join(process.cwd(), "data", "pc-part-dataset");
  if (!fs.existsSync(dataDir)) {
    console.warn(`Dataset directory not found at ${dataDir}. Skipping bulk import.`);
    return;
  }

  const files = fs.readdirSync(dataDir).filter((f) => f.endsWith(".json")).sort();
  console.log(`Importing real records from ${files.length} docyx/pc-part-dataset JSON files...`);
  if (existingCount > 0) await prisma.datasetPart.deleteMany({});

  let totalInserted = 0;
  for (const file of files) {
    const fullPath = path.join(dataDir, file);
    const raw = fs.readFileSync(fullPath, "utf8");
    const records = JSON.parse(raw) as Record<string, unknown>[];
    const mappedCategory = DATASET_FILE_CATEGORY_MAP[file] ?? "cable_rgb";

    const rows = records
      .filter((r) => typeof r.name === "string" && r.name.trim().length > 0)
      .map((r, idx) => {
        const name = String(r.name).trim();
        const brand = inferBrand(name);
        const rawPrice = typeof r.price === "number" && r.price > 0 ? r.price : null;
        const socket = typeof r.socket === "string" ? r.socket : null;
        const formFactor =
          typeof r.form_factor === "string"
            ? r.form_factor
            : typeof r.type === "string" && file === "case.json"
              ? r.type
              : null;
        const wattage =
          typeof r.wattage === "number"
            ? Math.round(r.wattage)
            : typeof r.tdp === "number"
              ? Math.round(r.tdp)
              : null;
        const ramType = file === "memory.json" ? inferRamType(name, r.speed) : null;

        const { name: _n, price: _p, ...rest } = r;
        const searchText = `${name} ${brand} ${mappedCategory} ${socket ?? ""} ${ramType ?? ""} ${formFactor ?? ""}`.toLowerCase();
        return {
          externalKey: `${file}:${idx}`,
          name,
          brand,
          category: mappedCategory,
          sourceFile: file,
          priceUsd: rawPrice,
          specsJson: JSON.stringify(rest),
          searchText,
          socket,
          ramType,
          formFactor,
          wattage,
        };
      });

    const chunkSize = 1000;
    for (let i = 0; i < rows.length; i += chunkSize) {
      await prisma.datasetPart.createMany({ data: rows.slice(i, i + chunkSize) });
    }
    totalInserted += rows.length;
    console.log(`  + ${file.padEnd(28)} ${String(rows.length).padStart(6)} records`);
  }
  console.log(`Total DatasetPart indexed: ${totalInserted.toLocaleString()} real PC parts!`);
}

async function main() {
  const start = Date.now();
  await seedCuratedProducts();
  await seedDatasetIndex();
  const [prodCount, dsCount] = await Promise.all([
    prisma.product.count(),
    prisma.datasetPart.count(),
  ]);
  console.log(
    `Done in ${((Date.now() - start) / 1000).toFixed(1)}s — Curated specs: ${prodCount}, DatasetParts: ${dsCount.toLocaleString()} (Persistent user data & live quotes live in Cloudflare D1)`
  );
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
