import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { CURATED_PRODUCTS } from "./catalog-seed-data";
import { ALL_REGIONS_KEYS, buildStoreListingsForProduct } from "../src/lib/regions";

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function generateShareCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "RG-";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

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
  console.log(`Seeding ${CURATED_PRODUCTS.length} curated products across PC, Laptops, and Phones...`);
  for (const item of CURATED_PRODUCTS) {
    const product = await prisma.product.upsert({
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

    // Rebuild store listings cleanly for IN, US, GB, EU, AE, GLOBAL
    await prisma.storeListing.deleteMany({ where: { productId: product.id } });
    const allListings = ALL_REGIONS_KEYS.flatMap((region) =>
      buildStoreListingsForProduct({
        productId: product.id,
        productName: product.name,
        domain: product.domain as "PC" | "LAPTOP" | "PHONE",
        priceUsdNew: product.priceUsdNew,
        priceUsdUsed: product.priceUsdUsed,
        priceUsdRefurb: product.priceUsdRefurb,
        region,
      })
    );
    await prisma.storeListing.createMany({ data: allListings });
  }
  console.log(`Curated products + multi-region store listings seeded.`);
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
  if (existingCount > 0) {
    await prisma.datasetPart.deleteMany({});
  }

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

    // SQLite safe batch size
    const chunkSize = 1000;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      await prisma.datasetPart.createMany({ data: chunk });
    }
    totalInserted += rows.length;
    console.log(`  + ${file.padEnd(28)} ${String(rows.length).padStart(6)} records`);
  }
  console.log(`Total DatasetPart indexed: ${totalInserted.toLocaleString()} real PC parts!`);
}

async function seedDemoAccountAndSamples() {
  const demoEmail = "demo@rigforge.gg";
  const existing = await prisma.user.findUnique({ where: { email: demoEmail } });
  const demoUser =
    existing ??
    (await prisma.user.create({
      data: {
        email: demoEmail,
        name: "Arjun Mehta (Demo)",
        passwordHash: hashPassword("rigforge2027"),
        region: "IN",
        role: "USER",
      },
    }));

  const buildCount = await prisma.savedBuild.count({ where: { userId: demoUser.id } });
  if (buildCount === 0) {
    const rtx3060 = await prisma.product.findUnique({ where: { slug: "nvidia-rtx-3060-12gb" } });
    const r55600 = await prisma.product.findUnique({ where: { slug: "amd-ryzen-5-5600" } });
    const b550 = await prisma.product.findUnique({ where: { slug: "msi-b550m-pro-vdh-wifi" } });
    const ram = await prisma.product.findUnique({ where: { slug: "corsair-vengeance-lpx-16gb-ddr4-3200" } });
    const ssd = await prisma.product.findUnique({ where: { slug: "wd-blue-sn580-1tb-nvme" } });
    const psu = await prisma.product.findUnique({ where: { slug: "corsair-cx650-650w-bronze" } });
    const pcCase = await prisma.product.findUnique({ where: { slug: "montech-air-903-max" } });

    const sampleItems = [
      r55600 && { slot: "cpu", productId: r55600.id, name: r55600.name, condition: "USED", storeName: "TechEnclave Classifieds", priceLocal: 7100 },
      b550 && { slot: "motherboard", productId: b550.id, name: b550.name, condition: "NEW", storeName: "Vedant Computers", priceLocal: 9900 },
      rtx3060 && { slot: "gpu", productId: rtx3060.id, name: rtx3060.name, condition: "USED", storeName: "GameLoot", priceLocal: 18200 },
      ram && { slot: "ram", productId: ram.id, name: ram.name, condition: "NEW", storeName: "MDComputers", priceLocal: 3500 },
      ssd && { slot: "storage", productId: ssd.id, name: ssd.name, condition: "NEW", storeName: "Amazon.in", priceLocal: 5650 },
      psu && { slot: "psu", productId: psu.id, name: psu.name, condition: "NEW", storeName: "MDComputers", priceLocal: 5900 },
      pcCase && { slot: "case", productId: pcCase.id, name: pcCase.name, condition: "NEW", storeName: "EliteHubs", priceLocal: 6950 },
    ].filter(Boolean);

    await prisma.savedBuild.create({
      data: {
        userId: demoUser.id,
        shareCode: generateShareCode(),
        name: "₹57K Hybrid 1080p + Local AI Rig",
        domain: "PC",
        region: "IN",
        mode: "hybrid",
        itemsJson: JSON.stringify(sampleItems),
        totalPriceLocal: 57200,
        currency: "INR",
        estimatedWattage: 325,
        compatibilityJson: JSON.stringify({ status: "compatible", issues: [] }),
        notes: "New PSU + SSD + RAM paired with verified pre-owned RTX 3060 12GB for OBS & Ollama.",
      },
    });
  }

  const alertCount = await prisma.priceAlert.count({ where: { userId: demoUser.id } });
  if (alertCount === 0) {
    const rtx5070 = await prisma.product.findUnique({ where: { slug: "nvidia-rtx-5070-12gb" } });
    const pixel = await prisma.product.findUnique({ where: { slug: "google-pixel-9-pro-256" } });
    await prisma.priceAlert.createMany({
      data: [
        {
          userId: demoUser.id,
          productId: rtx5070?.id ?? null,
          productName: "NVIDIA GeForce RTX 5070 12GB",
          domain: "PC",
          region: "IN",
          currency: "INR",
          targetPrice: 48000,
          currentPrice: 52500,
          condition: "ANY",
          email: demoEmail,
          status: "ACTIVE",
        },
        {
          userId: demoUser.id,
          productId: pixel?.id ?? null,
          productName: "Google Pixel 9 Pro (16GB / 256GB)",
          domain: "PHONE",
          region: "IN",
          currency: "INR",
          targetPrice: 68000,
          currentPrice: 72500,
          condition: "REFURBISHED",
          email: demoEmail,
          status: "ACTIVE",
        },
      ],
    });
  }
}

async function main() {
  const start = Date.now();
  await seedCuratedProducts();
  await seedDatasetIndex();
  await seedDemoAccountAndSamples();
  const [prodCount, dsCount, listCount] = await Promise.all([
    prisma.product.count(),
    prisma.datasetPart.count(),
    prisma.storeListing.count(),
  ]);
  console.log(
    `Done in ${((Date.now() - start) / 1000).toFixed(1)}s — Products: ${prodCount}, DatasetParts: ${dsCount.toLocaleString()}, StoreListings: ${listCount.toLocaleString()}`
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
