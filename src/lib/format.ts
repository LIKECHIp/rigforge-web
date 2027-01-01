import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { getRegionConfig } from "./regions";
import type { Condition, Domain, RegionCode } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMoney(amount: number, regionOrCurrency?: RegionCode | string | null): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  let currency = "INR";
  let locale = "en-IN";

  if (regionOrCurrency) {
    const up = regionOrCurrency.toUpperCase();
    if (["INR", "USD", "GBP", "EUR", "AED"].includes(up)) {
      currency = up;
      locale =
        up === "INR" ? "en-IN" : up === "GBP" ? "en-GB" : up === "EUR" ? "de-DE" : up === "AED" ? "en-AE" : "en-US";
    } else {
      const cfg = getRegionConfig(up as RegionCode);
      currency = cfg.currency;
      locale = cfg.locale;
    }
  }

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: safe % 1 === 0 ? 0 : 2,
  }).format(safe);
}

export function conditionMeta(condition: Condition) {
  switch (condition) {
    case "NEW":
      return {
        label: "Brand New",
        short: "New",
        className: "border-emerald-400/35 bg-emerald-500/12 text-emerald-300",
      };
    case "USED":
      return {
        label: "Used / Pre-Owned",
        short: "Used",
        className: "border-amber-400/35 bg-amber-500/12 text-amber-300",
      };
    case "REFURBISHED":
      return {
        label: "Refurbished",
        short: "Refurb",
        className: "border-cyan-400/35 bg-cyan-500/12 text-cyan-300",
      };
  }
}

export function domainMeta(domain: Domain) {
  switch (domain) {
    case "PC":
      return { label: "PC Builds & Parts", short: "PC", href: "/builder", accent: "#00E5FF" };
    case "LAPTOP":
      return { label: "Laptops", short: "Laptops", href: "/laptops", accent: "#FFB020" };
    case "PHONE":
      return { label: "Mobile Phones", short: "Phones", href: "/phones", accent: "#10B981" };
  }
}

export function categoryLabel(category: string): string {
  const map: Record<string, string> = {
    cpu: "CPU",
    gpu: "GPU",
    motherboard: "Motherboard",
    ram: "RAM",
    storage: "Storage",
    psu: "PSU",
    case: "Cabinet",
    cooler: "Cooler",
    fan: "Case Fans",
    monitor: "Monitor",
    keyboard: "Keyboard",
    mouse: "Mouse",
    mousepad: "Mousepad",
    headset: "Headset / Mic",
    webcam: "Webcam",
    ups: "UPS",
    thermal_paste: "Thermal Paste",
    cable_rgb: "Cables / RGB",
    laptop_gaming: "Gaming Laptop",
    laptop_ultrabook: "Ultrabook",
    laptop_creator: "Creator Laptop",
    laptop_student: "Student Laptop",
    phone_flagship: "Flagship Phone",
    phone_camera: "Camera Phone",
    phone_gaming: "Gaming Phone",
    phone_budget: "Value Phone",
  };
  return map[category] ?? category.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function calcEmi(principal: number, months: number, annualRatePct: number): {
  monthly: number;
  totalPayable: number;
  interest: number;
} {
  if (principal <= 0 || months <= 0) return { monthly: 0, totalPayable: 0, interest: 0 };
  if (annualRatePct <= 0) {
    return { monthly: Math.round(principal / months), totalPayable: Math.round(principal), interest: 0 };
  }
  const r = annualRatePct / 12 / 100;
  const pow = Math.pow(1 + r, months);
  const monthly = (principal * r * pow) / (pow - 1);
  const totalPayable = monthly * months;
  return {
    monthly: Math.round(monthly),
    totalPayable: Math.round(totalPayable),
    interest: Math.round(totalPayable - principal),
  };
}

export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export function generateTicketId(): string {
  const yr = new Date().getFullYear();
  const rnd = Math.floor(1000 + Math.random() * 9000);
  return `RF-${yr}-${rnd}`;
}

export function formatRelativeTime(iso?: string | null): string {
  if (!iso) return "";
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return "just now";
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function generateShareCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "RG-";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}
