"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  AuthUserDTO,
  BuildState,
  CartItem,
  ChecklistStage,
  Domain,
  PCSlotKey,
  ProcurementChecklist,
  ProductDTO,
  RegionCode,
  SlotConditionMode,
  StoreListingDTO,
} from "./types";

export interface RigforgeState {
  // Active global context (100% isolated)
  activeDomain: Domain;
  setActiveDomain: (domain: Domain) => void;

  // Region & currency
  region: RegionCode;
  regionDetected: boolean;
  regionAutoLabel: string | null;
  setRegion: (region: RegionCode, manual?: boolean) => void;
  setRegionDetected: (region: RegionCode, label?: string | null) => void;

  // 3D performance mode
  highQuality3D: boolean;
  toggleQuality3D: () => void;

  // Global overlays
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  aiDrawerOpen: boolean;
  setAiDrawerOpen: (open: boolean) => void;
  supportModalOpen: boolean;
  setSupportModalOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  compareProduct: ProductDTO | null;
  setCompareProduct: (product: ProductDTO | null) => void;

  // Auth user mirror (real session lives in HTTP-only cookie)
  user: AuthUserDTO | null;
  setUser: (user: AuthUserDTO | null) => void;

  // Active custom PC build
  build: BuildState;
  setBuildSlot: (
    slot: PCSlotKey,
    product: ProductDTO,
    mode?: SlotConditionMode,
    listing?: StoreListingDTO
  ) => void;
  setSlotConditionMode: (slot: PCSlotKey, mode: SlotConditionMode) => void;
  removeBuildSlot: (slot: PCSlotKey) => void;
  clearBuild: () => void;
  replaceBuild: (next: BuildState) => void;

  // Unified multi-store cart (persists across ALL domains with domain badges)
  cart: CartItem[];
  addToCart: (product: ProductDTO, listing?: StoreListingDTO, qty?: number) => void;
  updateCartQty: (itemId: string, qty: number) => void;
  removeFromCart: (itemId: string) => void;
  clearCart: () => void;
  addManyToCart: (items: CartItem[]) => void;

  // Smart checkout procurement checklist
  checklist: ProcurementChecklist;
  toggleChecklistStage: (itemId: string, stage: ChecklistStage) => void;
  setChecklistNote: (itemId: string, note: string) => void;

  // Toasts
  toast: { id: number; message: string; tone: "cyan" | "emerald" | "amber" | "rose" } | null;
  showToast: (message: string, tone?: "cyan" | "emerald" | "amber" | "rose") => void;
  clearToast: () => void;
}

function pickListingForMode(product: ProductDTO, mode: SlotConditionMode): StoreListingDTO | undefined {
  if (mode === "NEW_ONLY") return product.bestNewListing ?? product.listings.find((l) => l.condition === "NEW") ?? product.listings[0];
  if (mode === "USED_ONLY") {
    return (
      product.bestUsedListing ??
      product.listings.find((l) => l.condition === "USED" || l.condition === "REFURBISHED") ??
      product.listings[0]
    );
  }
  return product.bestOverallListing ?? product.listings[0];
}

function makeCartItem(product: ProductDTO, listing: StoreListingDTO, qty = 1): CartItem {
  const id = `${product.id}::${listing.storeKey}::${listing.condition}`;
  return {
    id,
    productId: product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    domain: product.domain,
    category: product.category,
    condition: listing.condition,
    storeKey: listing.storeKey,
    storeName: listing.storeName,
    storeType: listing.storeType,
    region: listing.region,
    currency: listing.currency,
    unitPrice: listing.verified ? listing.priceLocal : null,
    shippingCost: listing.shippingCost,
    quantity: qty,
    deliveryDaysMin: listing.deliveryDaysMin,
    deliveryDaysMax: listing.deliveryDaysMax,
    deliveryLabel: listing.deliveryLabel,
    paymentMethods: listing.paymentMethods,
    url: listing.url,
    imageUrl: listing.imageUrl ?? product.primaryImageUrl ?? null,
    sellerRating: listing.sellerRating,
    verified: Boolean(listing.verified && listing.priceLocal !== null),
    verifiedAt: listing.verifiedAt ?? null,
    source: listing.source ?? null,
  };
}

let toastSeq = 0;

export const useRigforgeStore = create<RigforgeState>()(
  persist(
    (set, get) => ({
      activeDomain: "PC",
      setActiveDomain: (activeDomain) => set({ activeDomain }),

      region: "IN",
      regionDetected: false,
      regionAutoLabel: null,
      setRegion: (region, manual = true) =>
        set({ region, regionDetected: manual ? true : get().regionDetected }),
      setRegionDetected: (region, label = null) =>
        set((s) => (s.regionDetected ? { regionAutoLabel: label } : { region, regionDetected: true, regionAutoLabel: label })),

      highQuality3D: true,
      toggleQuality3D: () => set((s) => ({ highQuality3D: !s.highQuality3D })),

      commandOpen: false,
      setCommandOpen: (commandOpen) => set({ commandOpen }),
      cartDrawerOpen: false,
      setCartDrawerOpen: (cartDrawerOpen) => set({ cartDrawerOpen }),
      aiDrawerOpen: false,
      setAiDrawerOpen: (aiDrawerOpen) => set({ aiDrawerOpen }),
      supportModalOpen: false,
      setSupportModalOpen: (supportModalOpen) => set({ supportModalOpen }),
      authModalOpen: false,
      setAuthModalOpen: (authModalOpen) => set({ authModalOpen }),
      compareProduct: null,
      setCompareProduct: (compareProduct) => set({ compareProduct }),

      user: null,
      setUser: (user) => set({ user }),

      build: {},
      setBuildSlot: (slot, product, mode = "BEST_VALUE", listing) => {
        const chosen = listing ?? pickListingForMode(product, mode);
        if (!chosen) return;
        set((s) => ({
          build: {
            ...s.build,
            [slot]: { product, conditionMode: mode, selectedListing: chosen },
          },
        }));
      },
      setSlotConditionMode: (slot, mode) => {
        const entry = get().build[slot];
        if (!entry) return;
        const chosen = pickListingForMode(entry.product, mode);
        if (!chosen) return;
        set((s) => ({
          build: {
            ...s.build,
            [slot]: { ...entry, conditionMode: mode, selectedListing: chosen },
          },
        }));
      },
      removeBuildSlot: (slot) =>
        set((s) => {
          const next = { ...s.build };
          delete next[slot];
          return { build: next };
        }),
      clearBuild: () => set({ build: {} }),
      replaceBuild: (build) => set({ build }),

      cart: [],
      addToCart: (product, listing, qty = 1) => {
        const chosen = listing ?? product.bestOverallListing ?? product.listings[0];
        if (!chosen) return;
        const nextItem = makeCartItem(product, chosen, qty);
        set((s) => {
          const existing = s.cart.find((i) => i.id === nextItem.id);
          if (existing) {
            return {
              cart: s.cart.map((i) =>
                i.id === nextItem.id ? { ...i, quantity: i.quantity + qty } : i
              ),
            };
          }
          return { cart: [...s.cart, nextItem] };
        });
        get().showToast(`Added ${product.name} (${chosen.storeName}) to cart`, "emerald");
      },
      updateCartQty: (itemId, qty) =>
        set((s) => ({
          cart:
            qty <= 0
              ? s.cart.filter((i) => i.id !== itemId)
              : s.cart.map((i) => (i.id === itemId ? { ...i, quantity: qty } : i)),
        })),
      removeFromCart: (itemId) =>
        set((s) => ({ cart: s.cart.filter((i) => i.id !== itemId) })),
      clearCart: () => set({ cart: [] }),
      addManyToCart: (items) => {
        set((s) => {
          const map = new Map<string, CartItem>(s.cart.map((i) => [i.id, i]));
          for (const it of items) {
            const existing = map.get(it.id);
            if (existing) {
              map.set(it.id, { ...existing, quantity: existing.quantity + it.quantity });
            } else {
              map.set(it.id, it);
            }
          }
          return { cart: Array.from(map.values()) };
        });
        get().showToast(`Added ${items.length} item${items.length === 1 ? "" : "s"} to Unified Cart`, "cyan");
      },

      checklist: {},
      toggleChecklistStage: (itemId, stage) =>
        set((s) => {
          const cur = s.checklist[itemId] ?? { ordered: false, shipped: false, delivered: false };
          const nextVal = !cur[stage];
          const updated = {
            ...cur,
            [stage]: nextVal,
            ...(stage === "delivered" && nextVal ? { ordered: true, shipped: true } : {}),
            ...(stage === "shipped" && nextVal ? { ordered: true } : {}),
            updatedAt: new Date().toISOString(),
          };
          return { checklist: { ...s.checklist, [itemId]: updated } };
        }),
      setChecklistNote: (itemId, note) =>
        set((s) => {
          const cur = s.checklist[itemId] ?? { ordered: false, shipped: false, delivered: false };
          return {
            checklist: {
              ...s.checklist,
              [itemId]: { ...cur, note, updatedAt: new Date().toISOString() },
            },
          };
        }),

      toast: null,
      showToast: (message, tone = "cyan") => {
        const id = ++toastSeq;
        set({ toast: { id, message, tone } });
        if (typeof window !== "undefined") {
          window.setTimeout(() => {
            if (get().toast?.id === id) set({ toast: null });
          }, 3200);
        }
      },
      clearToast: () => set({ toast: null }),
    }),
    {
      name: "rigforge-state-v2",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        activeDomain: s.activeDomain,
        region: s.region,
        regionDetected: s.regionDetected,
        highQuality3D: s.highQuality3D,
        build: s.build,
        cart: s.cart,
        checklist: s.checklist,
      }),
    }
  )
);
