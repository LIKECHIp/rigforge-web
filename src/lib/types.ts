export type Domain = "PC" | "LAPTOP" | "PHONE";

export type RegionCode = "IN" | "US" | "GB" | "EU" | "AE" | "GLOBAL";

export type Condition = "NEW" | "USED" | "REFURBISHED";

export type SlotConditionMode = "NEW_ONLY" | "USED_ONLY" | "BEST_VALUE";

export type BuildMode = "new" | "used" | "hybrid";

export type TierRank = "budget" | "entry" | "midrange" | "upper_mid" | "flagship";

export type PaymentMethod =
  | "COD"
  | "UPI"
  | "CARD"
  | "EMI"
  | "NO_COST_EMI"
  | "NET_BANKING"
  | "WALLET"
  | "LOCAL_PICKUP"
  | "ESCROW";

export type PCSlotKey =
  | "cpu"
  | "motherboard"
  | "gpu"
  | "ram"
  | "storage"
  | "psu"
  | "case"
  | "cooler"
  | "fan"
  | "monitor"
  | "keyboard"
  | "mouse"
  | "mousepad"
  | "headset"
  | "webcam"
  | "ups"
  | "thermal_paste"
  | "cable_rgb";

export interface PCSlotMeta {
  key: PCSlotKey;
  label: string;
  shortLabel: string;
  group: "core" | "peripheral";
  required: boolean;
  description: string;
}

export const PC_SLOTS: PCSlotMeta[] = [
  { key: "cpu", label: "Processor (CPU)", shortLabel: "CPU", group: "core", required: true, description: "Compute core & socket anchor" },
  { key: "motherboard", label: "Motherboard", shortLabel: "Mobo", group: "core", required: true, description: "Platform socket, RAM & expansion" },
  { key: "gpu", label: "Graphics Card (GPU)", shortLabel: "GPU", group: "core", required: true, description: "Gaming, rendering & local AI acceleration" },
  { key: "ram", label: "Memory (RAM)", shortLabel: "RAM", group: "core", required: true, description: "System memory kit (DDR4 / DDR5)" },
  { key: "storage", label: "SSD / HDD Storage", shortLabel: "Storage", group: "core", required: true, description: "NVMe OS drive & bulk storage" },
  { key: "psu", label: "Power Supply (PSU)", shortLabel: "PSU", group: "core", required: true, description: "Wattage headroom & efficiency rail" },
  { key: "case", label: "Cabinet / Case", shortLabel: "Case", group: "core", required: true, description: "Form factor, airflow & clearances" },
  { key: "cooler", label: "CPU Cooler", shortLabel: "Cooler", group: "core", required: false, description: "Air tower or AIO liquid cooling" },
  { key: "fan", label: "Case Fans", shortLabel: "Fans", group: "core", required: false, description: "Intake/exhaust airflow & RGB kit" },
  { key: "monitor", label: "Monitor", shortLabel: "Monitor", group: "peripheral", required: false, description: "Display resolution & refresh rate" },
  { key: "keyboard", label: "Keyboard", shortLabel: "Keyboard", group: "peripheral", required: false, description: "Mechanical or low-profile switches" },
  { key: "mouse", label: "Mouse", shortLabel: "Mouse", group: "peripheral", required: false, description: "Ergonomic & ultralight sensor mice" },
  { key: "mousepad", label: "Mousepad", shortLabel: "Mousepad", group: "peripheral", required: false, description: "Control or speed desk surface" },
  { key: "headset", label: "Headset / Mic", shortLabel: "Audio", group: "peripheral", required: false, description: "Closed-back headset or USB condenser mic" },
  { key: "webcam", label: "Webcam", shortLabel: "Webcam", group: "peripheral", required: false, description: "Streaming & video call optics" },
  { key: "ups", label: "UPS / Surge Protector", shortLabel: "UPS", group: "peripheral", required: false, description: "Battery backup & surge protection" },
  { key: "thermal_paste", label: "Thermal Paste", shortLabel: "Paste", group: "peripheral", required: false, description: "High-conductivity interface compound" },
  { key: "cable_rgb", label: "Cables / RGB", shortLabel: "Cables", group: "peripheral", required: false, description: "Sleeved extensions & ARGB hubs" },
];

export const LAPTOP_CATEGORIES = [
  { key: "all", label: "All Laptops" },
  { key: "laptop_gaming", label: "Gaming" },
  { key: "laptop_ultrabook", label: "Ultrabook" },
  { key: "laptop_creator", label: "Creator" },
  { key: "laptop_student", label: "Student & Value" },
] as const;

export const PHONE_CATEGORIES = [
  { key: "all", label: "All Phones" },
  { key: "phone_flagship", label: "Flagship" },
  { key: "phone_camera", label: "Camera" },
  { key: "phone_gaming", label: "Gaming" },
  { key: "phone_budget", label: "Value / Budget" },
] as const;

export interface StoreListingDTO {
  id: string;
  productId: string;
  region: RegionCode;
  storeKey: string;
  storeName: string;
  storeType: "NEW" | "USED";
  condition: Condition;
  priceLocal: number;
  currency: string;
  shippingCost: number;
  deliveryDaysMin: number;
  deliveryDaysMax: number;
  deliveryLabel: string;
  paymentMethods: PaymentMethod[];
  url: string;
  inStock: boolean;
  sellerRating: number;
  isLive: boolean;
  updatedAt?: string;
}

export interface ProductDTO {
  id: string;
  slug: string;
  name: string;
  brand: string;
  domain: Domain;
  category: string;
  sku?: string | null;
  description: string;
  specs: Record<string, string | number | boolean>;
  priceUsdNew: number;
  priceUsdUsed?: number | null;
  priceUsdRefurb?: number | null;
  rating: number;
  reviewCount: number;
  stockStatus: string;
  tdpWatts: number;
  performanceScore: number;
  tierRank: TierRank;
  socket?: string | null;
  ramType?: string | null;
  formFactor?: string | null;
  gpuLengthMm?: number | null;
  coolerHeightMm?: number | null;
  maxGpuLengthMm?: number | null;
  maxCoolerHeightMm?: number | null;
  wattage?: number | null;
  releaseYear: number;
  isFeatured: boolean;
  source: string;
  listings: StoreListingDTO[];
  bestNewListing?: StoreListingDTO | null;
  bestUsedListing?: StoreListingDTO | null;
  bestOverallListing?: StoreListingDTO | null;
}

export interface BuilderSlotEntry {
  product: ProductDTO;
  conditionMode: SlotConditionMode;
  selectedListing: StoreListingDTO;
}

export type BuildState = Partial<Record<PCSlotKey, BuilderSlotEntry>>;

export interface CompatibilityIssue {
  id: string;
  severity: "ok" | "warning" | "error";
  code: string;
  title: string;
  detail: string;
  slots: PCSlotKey[];
}

export interface CompatibilityReport {
  status: "compatible" | "warning" | "incompatible";
  estimatedWattage: number;
  recommendedPsuWatts: number;
  psuWattage: number | null;
  headroomPct: number | null;
  bottleneckPct: number | null;
  bottleneckSummary: string;
  bottleneckTarget: "balanced" | "cpu" | "gpu" | "unknown";
  issues: CompatibilityIssue[];
  checksPassed: number;
  totalChecks: number;
}

export interface CartItem {
  id: string; // productId + storeKey + condition
  productId: string;
  slug: string;
  name: string;
  brand: string;
  domain: Domain;
  category: string;
  condition: Condition;
  storeKey: string;
  storeName: string;
  storeType: "NEW" | "USED";
  region: RegionCode;
  currency: string;
  unitPrice: number;
  shippingCost: number;
  quantity: number;
  deliveryDaysMin: number;
  deliveryDaysMax: number;
  deliveryLabel: string;
  paymentMethods: PaymentMethod[];
  url: string;
  sellerRating: number;
}

export type ChecklistStage = "ordered" | "shipped" | "delivered";

export type ProcurementChecklist = Record<
  string,
  {
    ordered: boolean;
    shipped: boolean;
    delivered: boolean;
    note?: string;
    updatedAt?: string;
  }
>;

export interface AIBuildItem {
  slot: string;
  name: string;
  productId?: string;
  condition: Condition;
  priceLocal: number;
  storeName: string;
  storeUrl: string;
  reason: string;
}

export interface AIBuildOption {
  label: string;
  mode: BuildMode;
  totalLocal: number;
  currency: string;
  savingsPct?: number;
  estimatedWattage?: number;
  summary: string;
  pros: string[];
  cons: string[];
  safetyChecklist?: string[];
  items: AIBuildItem[];
}

export interface AIRecommendationResponse {
  id: string;
  source: "gemini" | "local-fallback";
  domain: Domain;
  region: RegionCode;
  currency: string;
  query: string;
  budgetLocal: number;
  headline: string;
  verdict: string;
  recommendedMode: BuildMode;
  recommendedStores: string[];
  allNew: AIBuildOption;
  allUsed: AIBuildOption;
  hybrid: AIBuildOption;
  followUpTips: string[];
}

export interface AuthUserDTO {
  id: string;
  email: string;
  name: string;
  region: RegionCode;
  role: string;
}
