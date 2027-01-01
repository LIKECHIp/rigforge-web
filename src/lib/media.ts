import type { Domain, ProductDTO } from "./types";

const CATEGORY_STUDIO_PHOTO: Record<string, string> = {
  gpu: "/images/cat-gpu.jpg",
  cpu: "/images/cat-cpu.jpg",
  motherboard: "/images/cat-cpu.jpg",
  ram: "/images/cat-cpu.jpg",
  storage: "/images/cat-cpu.jpg",
  psu: "/images/cat-case.jpg",
  case: "/images/cat-case.jpg",
  cooler: "/images/hero-pc.jpg",
  fan: "/images/cat-case.jpg",
  monitor: "/images/cat-setup.jpg",
  keyboard: "/images/cat-setup.jpg",
  mouse: "/images/cat-setup.jpg",
  mousepad: "/images/cat-setup.jpg",
  headset: "/images/cat-setup.jpg",
  webcam: "/images/cat-setup.jpg",
  ups: "/images/cat-case.jpg",
  thermal_paste: "/images/cat-cpu.jpg",
  cable_rgb: "/images/hero-pc.jpg",
};

export function getCategoryFallbackImage(domain: Domain, category?: string): string {
  if (domain === "LAPTOP") return "/images/hero-laptop.jpg";
  if (domain === "PHONE") return "/images/hero-phone.jpg";
  if (category && CATEGORY_STUDIO_PHOTO[category]) return CATEGORY_STUDIO_PHOTO[category];
  return "/images/hero-pc.jpg";
}

export function getProductDisplayImage(product: ProductDTO): { src: string; isLivePhoto: boolean } {
  const realImg =
    product.primaryImageUrl ||
    product.bestOverallListing?.imageUrl ||
    product.verifiedListings?.find((v) => v.imageUrl)?.imageUrl;
  if (realImg && /^https?:\/\//i.test(realImg)) {
    return { src: realImg, isLivePhoto: true };
  }
  return {
    src: getCategoryFallbackImage(product.domain, product.category),
    isLivePhoto: false,
  };
}
