import fs from "node:fs";
import path from "node:path";

const BASE_URL = "https://raw.githubusercontent.com/docyx/pc-part-dataset/main/data/json";
const FILES = [
  "case-accessory.json",
  "case-fan.json",
  "case.json",
  "cpu-cooler.json",
  "cpu.json",
  "external-hard-drive.json",
  "fan-controller.json",
  "headphones.json",
  "internal-hard-drive.json",
  "keyboard.json",
  "memory.json",
  "monitor.json",
  "motherboard.json",
  "mouse.json",
  "optical-drive.json",
  "os.json",
  "power-supply.json",
  "sound-card.json",
  "speakers.json",
  "thermal-paste.json",
  "ups.json",
  "video-card.json",
  "webcam.json",
  "wired-network-card.json",
  "wireless-network-card.json",
];

const targetDir = path.join(process.cwd(), "data", "pc-part-dataset");
fs.mkdirSync(targetDir, { recursive: true });

async function fetchOne(file) {
  const dest = path.join(targetDir, file);
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) {
    return;
  }
  const url = `${BASE_URL}/${file}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${file}: HTTP ${res.status}`);
  }
  const text = await res.text();
  fs.writeFileSync(dest, text, "utf8");
}

async function main() {
  const dbUrl = process.env.DATABASE_URL || "";
  if (dbUrl && !dbUrl.startsWith("file:")) {
    console.log("PostgreSQL DATABASE_URL detected; skipping dataset download if already seeded.");
    return;
  }
  console.log(`Fetching ${FILES.length} docyx/pc-part-dataset JSON files...`);
  const concurrency = 5;
  for (let i = 0; i < FILES.length; i += concurrency) {
    await Promise.all(FILES.slice(i, i + concurrency).map(fetchOne));
  }
  console.log("All dataset JSON files ready in data/pc-part-dataset.");
}

main().catch((err) => {
  console.error("Dataset fetch warning (continuing without blocking build):", err);
});
