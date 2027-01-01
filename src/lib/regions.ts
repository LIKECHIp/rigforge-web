import type { Condition, Domain, PaymentMethod, RegionCode } from "./types";

export interface StoreDefinition {
  key: string;
  name: string;
  type: "NEW" | "USED";
  domains: Domain[]; // Which product domains this store carries
  searchUrl: (query: string) => string;
  homeUrl: string;
  shippingBaseUsd: number;
  deliveryDaysMin: number;
  deliveryDaysMax: number;
  deliveryLabel: string;
  paymentMethods: PaymentMethod[];
  sellerRating: number;
  priceMultiplier: number; // Relative to baseline new/used price
  returnPolicy: string;
  warrantyGuide: string;
  supportsRefurbished?: boolean;
}

export interface RegionConfig {
  code: RegionCode;
  name: string;
  shortLabel: string;
  flagCode: string;
  currency: string;
  symbol: string;
  locale: string;
  usdToLocal: number;
  marketAdjustment: number; // Duties/taxes/local retail factor
  stores: StoreDefinition[];
}

const enc = (q: string) => encodeURIComponent(q.trim());

export const INDIA_STORES: StoreDefinition[] = [
  {
    key: "amazon_in",
    name: "Amazon.in",
    type: "NEW",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.amazon.in/s?k=${enc(q)}`,
    homeUrl: "https://www.amazon.in",
    shippingBaseUsd: 0,
    deliveryDaysMin: 2,
    deliveryDaysMax: 4,
    deliveryLabel: "2-4 Days (Prime / Standard)",
    paymentMethods: ["COD", "UPI", "CARD", "NO_COST_EMI", "EMI", "NET_BANKING"],
    sellerRating: 4.7,
    priceMultiplier: 1.02,
    returnPolicy: "7-day replacement for defective or damaged electronics (unboxing video recommended).",
    warrantyGuide: "Official brand warranty via GST invoice; verify seller badge (Appario/RetailEZ/Clicktech).",
  },
  {
    key: "flipkart",
    name: "Flipkart",
    type: "NEW",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.flipkart.com/search?q=${enc(q)}`,
    homeUrl: "https://www.flipkart.com",
    shippingBaseUsd: 0,
    deliveryDaysMin: 2,
    deliveryDaysMax: 4,
    deliveryLabel: "2-4 Days (Open-Box Delivery)",
    paymentMethods: ["COD", "UPI", "CARD", "NO_COST_EMI", "EMI", "WALLET"],
    sellerRating: 4.5,
    priceMultiplier: 1.01,
    returnPolicy: "7-day service center replacement on laptops/phones; Open-Box inspection at doorstep.",
    warrantyGuide: "Save e-invoice from My Orders; verify seal & serial number before sharing delivery OTP.",
  },
  {
    key: "mdcomputers",
    name: "MDComputers",
    type: "NEW",
    domains: ["PC", "LAPTOP"],
    searchUrl: (q) => `https://mdcomputers.in/index.php?route=product/search&search=${enc(q)}`,
    homeUrl: "https://mdcomputers.in",
    shippingBaseUsd: 3.5,
    deliveryDaysMin: 4,
    deliveryDaysMax: 7,
    deliveryLabel: "4-7 Days (Insured Courier)",
    paymentMethods: ["UPI", "CARD", "EMI", "NET_BANKING"],
    sellerRating: 4.8,
    priceMultiplier: 0.97,
    returnPolicy: "3-day DOA report window; manufacturer RMA applies after opening.",
    warrantyGuide: "Authorized PC distributor partner with GST billing and insured pan-India shipping.",
  },
  {
    key: "vedant",
    name: "Vedant Computers",
    type: "NEW",
    domains: ["PC", "LAPTOP"],
    searchUrl: (q) => `https://www.vedantcomputers.com/index.php?route=product/search&search=${enc(q)}`,
    homeUrl: "https://www.vedantcomputers.com",
    shippingBaseUsd: 3.5,
    deliveryDaysMin: 4,
    deliveryDaysMax: 7,
    deliveryLabel: "4-7 Days (Insured Courier)",
    paymentMethods: ["UPI", "CARD", "EMI", "NET_BANKING"],
    sellerRating: 4.8,
    priceMultiplier: 0.96,
    returnPolicy: "3-day transit damage claim window with full unboxing video.",
    warrantyGuide: "Direct Indian distributor stock (Rashi, Acro, Supertron) for full serial warranty.",
  },
  {
    key: "primeabgb",
    name: "PrimeABGB",
    type: "NEW",
    domains: ["PC"],
    searchUrl: (q) => `https://www.primeabgb.com/?s=${enc(q)}&post_type=product`,
    homeUrl: "https://www.primeabgb.com",
    shippingBaseUsd: 4.0,
    deliveryDaysMin: 4,
    deliveryDaysMax: 7,
    deliveryLabel: "4-7 Days (Mumbai Dispatch)",
    paymentMethods: ["UPI", "CARD", "EMI", "NET_BANKING"],
    sellerRating: 4.7,
    priceMultiplier: 0.98,
    returnPolicy: "72-hour defective reporting window; RMA handled through brand service center.",
    warrantyGuide: "One of India's longest-running Lamington Road PC specialists; genuine GST invoices.",
  },
  {
    key: "elitehubs",
    name: "EliteHubs",
    type: "NEW",
    domains: ["PC", "LAPTOP"],
    searchUrl: (q) => `https://elitehubs.com/search?q=${enc(q)}`,
    homeUrl: "https://elitehubs.com",
    shippingBaseUsd: 3.0,
    deliveryDaysMin: 3,
    deliveryDaysMax: 6,
    deliveryLabel: "3-6 Days (Pan-India Air)",
    paymentMethods: ["UPI", "CARD", "NO_COST_EMI", "EMI", "NET_BANKING"],
    sellerRating: 4.7,
    priceMultiplier: 0.99,
    returnPolicy: "48-hour transit damage claim with mandatory unboxing video.",
    warrantyGuide: "Strong esports peripheral & custom PC catalog with authorized distributor backing.",
  },
  {
    key: "croma",
    name: "Croma",
    type: "NEW",
    domains: ["LAPTOP", "PHONE", "PC"],
    searchUrl: (q) => `https://www.croma.com/searchB?q=${enc(q)}%3Arelevance`,
    homeUrl: "https://www.croma.com",
    shippingBaseUsd: 0,
    deliveryDaysMin: 1,
    deliveryDaysMax: 3,
    deliveryLabel: "1-3 Days / Store Pickup",
    paymentMethods: ["UPI", "CARD", "NO_COST_EMI", "EMI", "COD", "LOCAL_PICKUP"],
    sellerRating: 4.5,
    priceMultiplier: 1.04,
    returnPolicy: "7-day replacement for manufacturing defects; store handover available.",
    warrantyGuide: "Tata-backed nationwide retail; optional ZipCare extended warranty available.",
  },
  {
    key: "reliance_digital",
    name: "Reliance Digital",
    type: "NEW",
    domains: ["LAPTOP", "PHONE", "PC"],
    searchUrl: (q) => `https://www.reliancedigital.in/search?q=${enc(q)}`,
    homeUrl: "https://www.reliancedigital.in",
    shippingBaseUsd: 0,
    deliveryDaysMin: 1,
    deliveryDaysMax: 4,
    deliveryLabel: "1-4 Days / ResQ Store",
    paymentMethods: ["UPI", "CARD", "NO_COST_EMI", "EMI", "COD", "LOCAL_PICKUP"],
    sellerRating: 4.4,
    priceMultiplier: 1.03,
    returnPolicy: "Instant inspection at store pickup; standard brand DOA policy online.",
    warrantyGuide: "Backed by ResQ service centers across India with bank-card instant discounts.",
  },
  {
    key: "olx_in",
    name: "OLX India",
    type: "USED",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.olx.in/items/q-${enc(q).replace(/%20/g, "-")}`,
    homeUrl: "https://www.olx.in",
    shippingBaseUsd: 0,
    deliveryDaysMin: 0,
    deliveryDaysMax: 1,
    deliveryLabel: "Same-Day Local Meetup",
    paymentMethods: ["LOCAL_PICKUP", "UPI", "COD"],
    sellerRating: 4.0,
    priceMultiplier: 0.92,
    returnPolicy: "No platform returns — test in person before handing over cash/UPI.",
    warrantyGuide: "Always ask for original invoice, box, FurMark/CrystalDiskInfo, and verify IMEI on Sanchar Saathi.",
  },
  {
    key: "zoukart",
    name: "Zoukart",
    type: "USED",
    domains: ["PC", "LAPTOP"],
    searchUrl: (q) => `https://zoukart.com/?s=${enc(q)}&post_type=product`,
    homeUrl: "https://zoukart.com",
    shippingBaseUsd: 5.0,
    deliveryDaysMin: 4,
    deliveryDaysMax: 8,
    deliveryLabel: "4-8 Days (Escrow / Courier)",
    paymentMethods: ["ESCROW", "UPI", "CARD", "NET_BANKING"],
    sellerRating: 4.3,
    priceMultiplier: 0.98,
    returnPolicy: "Admin-escrow testing window on eligible used PC deals.",
    warrantyGuide: "Popular Indian enthusiast marketplace; prefer listings with remaining brand warranty.",
  },
  {
    key: "gameloot",
    name: "GameLoot",
    type: "USED",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://gameloot.in/?s=${enc(q)}&post_type=product`,
    homeUrl: "https://gameloot.in",
    shippingBaseUsd: 0,
    deliveryDaysMin: 3,
    deliveryDaysMax: 6,
    deliveryLabel: "3-6 Days (Tested Pre-Owned)",
    paymentMethods: ["COD", "UPI", "CARD", "EMI", "NET_BANKING"],
    sellerRating: 4.5,
    priceMultiplier: 1.08,
    returnPolicy: "7-day replacement window + 30-day GameLoot testing warranty on pre-owned hardware.",
    warrantyGuide: "Benchmarked prior to dispatch; safer middle ground than peer-to-peer classifieds.",
    supportsRefurbished: true,
  },
  {
    key: "techenclave",
    name: "TechEnclave Classifieds",
    type: "USED",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://techenclave.com/search/1/?q=${enc(q)}&o=date`,
    homeUrl: "https://techenclave.com/forums/classifieds.33/",
    shippingBaseUsd: 4.5,
    deliveryDaysMin: 3,
    deliveryDaysMax: 7,
    deliveryLabel: "3-7 Days (Forum Rep Sellers)",
    paymentMethods: ["UPI", "NET_BANKING", "ESCROW"],
    sellerRating: 4.6,
    priceMultiplier: 0.95,
    returnPolicy: "Typically 3-day personal testing warranty agreed in thread.",
    warrantyGuide: "Check seller feedback score, handwritten date-stamped pics, and CPU-Z/GPU-Z screenshots.",
  },
  {
    key: "fb_marketplace_in",
    name: "Facebook Marketplace",
    type: "USED",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.facebook.com/marketplace/search/?query=${enc(q)}`,
    homeUrl: "https://www.facebook.com/marketplace",
    shippingBaseUsd: 0,
    deliveryDaysMin: 0,
    deliveryDaysMax: 2,
    deliveryLabel: "Same-Day Local Pickup",
    paymentMethods: ["LOCAL_PICKUP", "UPI", "COD"],
    sellerRating: 3.9,
    priceMultiplier: 0.9,
    returnPolicy: "Final sale upon pickup. Never send advance booking money.",
    warrantyGuide: "Meet in a safe public spot or seller home to stress-test under load before paying.",
  },
  {
    key: "cashify",
    name: "Cashify",
    type: "USED",
    domains: ["LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.cashify.in/buy-refurbished-mobile-phones?search=${enc(q)}`,
    homeUrl: "https://www.cashify.in",
    shippingBaseUsd: 0,
    deliveryDaysMin: 2,
    deliveryDaysMax: 5,
    deliveryLabel: "2-5 Days (Certified Refurb)",
    paymentMethods: ["COD", "UPI", "CARD", "NO_COST_EMI", "EMI"],
    sellerRating: 4.5,
    priceMultiplier: 1.06,
    returnPolicy: "15-day refund window & 6-month Cashify refurbished warranty.",
    warrantyGuide: "32-point quality check with certified grades (Superb / Good / Fair).",
    supportsRefurbished: true,
  },
];

export const US_STORES: StoreDefinition[] = [
  {
    key: "amazon_us",
    name: "Amazon.com",
    type: "NEW",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.amazon.com/s?k=${enc(q)}`,
    homeUrl: "https://www.amazon.com",
    shippingBaseUsd: 0,
    deliveryDaysMin: 1,
    deliveryDaysMax: 3,
    deliveryLabel: "1-3 Days (Prime)",
    paymentMethods: ["CARD", "EMI", "NO_COST_EMI", "WALLET"],
    sellerRating: 4.7,
    priceMultiplier: 1.0,
    returnPolicy: "30-day return window for most sold-by-Amazon electronics.",
    warrantyGuide: "Verify 'Ships from & Sold by Amazon.com' for effortless manufacturer warranty support.",
  },
  {
    key: "newegg",
    name: "Newegg",
    type: "NEW",
    domains: ["PC", "LAPTOP"],
    searchUrl: (q) => `https://www.newegg.com/p/pl?d=${enc(q)}`,
    homeUrl: "https://www.newegg.com",
    shippingBaseUsd: 5.99,
    deliveryDaysMin: 3,
    deliveryDaysMax: 6,
    deliveryLabel: "3-6 Days (Ground)",
    paymentMethods: ["CARD", "EMI", "WALLET"],
    sellerRating: 4.5,
    priceMultiplier: 0.99,
    returnPolicy: "30-day Hassle-Free Return on Shipped & Sold by Newegg items.",
    warrantyGuide: "Check seller filter to avoid third-party scalpers; great combo bundles.",
  },
  {
    key: "bestbuy",
    name: "Best Buy",
    type: "NEW",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.bestbuy.com/site/searchpage.jsp?st=${enc(q)}`,
    homeUrl: "https://www.bestbuy.com",
    shippingBaseUsd: 0,
    deliveryDaysMin: 1,
    deliveryDaysMax: 3,
    deliveryLabel: "1-3 Days / 1-hr Pickup",
    paymentMethods: ["CARD", "NO_COST_EMI", "EMI", "WALLET", "LOCAL_PICKUP"],
    sellerRating: 4.6,
    priceMultiplier: 1.02,
    returnPolicy: "15-day standard return (60 days for Total members).",
    warrantyGuide: "Authorized US retailer with instant in-store pickup and price-match guarantee.",
  },
  {
    key: "microcenter",
    name: "Micro Center",
    type: "NEW",
    domains: ["PC", "LAPTOP"],
    searchUrl: (q) => `https://www.microcenter.com/search/search_results.aspx?Ntt=${enc(q)}`,
    homeUrl: "https://www.microcenter.com",
    shippingBaseUsd: 0,
    deliveryDaysMin: 0,
    deliveryDaysMax: 1,
    deliveryLabel: "In-Store Reservation (Same Day)",
    paymentMethods: ["CARD", "LOCAL_PICKUP", "EMI"],
    sellerRating: 4.9,
    priceMultiplier: 0.95,
    returnPolicy: "15-day component return / 30-day general electronics in-store.",
    warrantyGuide: "Best CPU + Motherboard + RAM bundle pricing in the US (often in-store only).",
  },
  {
    key: "bhphoto",
    name: "B&H Photo",
    type: "NEW",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.bhphotovideo.com/c/search?q=${enc(q)}`,
    homeUrl: "https://www.bhphotovideo.com",
    shippingBaseUsd: 0,
    deliveryDaysMin: 2,
    deliveryDaysMax: 4,
    deliveryLabel: "2-4 Days (Free Expedited)",
    paymentMethods: ["CARD", "NO_COST_EMI", "WALLET"],
    sellerRating: 4.8,
    priceMultiplier: 1.0,
    returnPolicy: "30-day return on unopened/eligible tech (note laptop exception).",
    warrantyGuide: "Trusted NYC retailer with Payboo tax-equivalent benefits and fast shipping.",
  },
  {
    key: "ebay_us",
    name: "eBay",
    type: "USED",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.ebay.com/sch/i.html?_nkw=${enc(q)}`,
    homeUrl: "https://www.ebay.com",
    shippingBaseUsd: 8,
    deliveryDaysMin: 3,
    deliveryDaysMax: 7,
    deliveryLabel: "3-7 Days (Buyer Protection)",
    paymentMethods: ["CARD", "WALLET", "ESCROW"],
    sellerRating: 4.6,
    priceMultiplier: 1.0,
    returnPolicy: "eBay Money Back Guarantee covers 'Item Not As Described' within 30 days.",
    warrantyGuide: "Filter 'Sold Items' to verify fair market value; check seller rating > 98%.",
    supportsRefurbished: true,
  },
  {
    key: "jawa",
    name: "Jawa.gg",
    type: "USED",
    domains: ["PC"],
    searchUrl: (q) => `https://www.jawa.gg/shop?query=${enc(q)}`,
    homeUrl: "https://www.jawa.gg",
    shippingBaseUsd: 9,
    deliveryDaysMin: 3,
    deliveryDaysMax: 6,
    deliveryLabel: "3-6 Days (48-hr Buyer Protection)",
    paymentMethods: ["CARD", "ESCROW", "WALLET"],
    sellerRating: 4.7,
    priceMultiplier: 0.96,
    returnPolicy: "48-hour test & dispute window after carrier delivery confirmation.",
    warrantyGuide: "Dedicated gamer-to-gamer PC hardware marketplace with verified sellers.",
  },
  {
    key: "swappa",
    name: "Swappa",
    type: "USED",
    domains: ["LAPTOP", "PHONE"],
    searchUrl: (q) => `https://swappa.com/search?q=${enc(q)}`,
    homeUrl: "https://swappa.com",
    shippingBaseUsd: 0,
    deliveryDaysMin: 2,
    deliveryDaysMax: 5,
    deliveryLabel: "2-5 Days (Staff-Verified IMEI)",
    paymentMethods: ["CARD", "WALLET", "ESCROW"],
    sellerRating: 4.8,
    priceMultiplier: 1.01,
    returnPolicy: "PayPal buyer protection + strict ESN/IMEI clean verification.",
    warrantyGuide: "Zero junk listings — every phone is photo-verified with battery health disclosed.",
  },
  {
    key: "backmarket_us",
    name: "Back Market",
    type: "USED",
    domains: ["LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.backmarket.com/en-us/search?q=${enc(q)}`,
    homeUrl: "https://www.backmarket.com",
    shippingBaseUsd: 0,
    deliveryDaysMin: 2,
    deliveryDaysMax: 5,
    deliveryLabel: "2-5 Days (1-yr Warranty)",
    paymentMethods: ["CARD", "EMI", "WALLET"],
    sellerRating: 4.5,
    priceMultiplier: 1.09,
    returnPolicy: "30-day money-back guarantee & 1-year refurbisher warranty.",
    warrantyGuide: "Professional refurbishers with clear cosmetic grading (Premium/Excellent/Good).",
    supportsRefurbished: true,
  },
  {
    key: "fb_marketplace_us",
    name: "Facebook Marketplace",
    type: "USED",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.facebook.com/marketplace/search/?query=${enc(q)}`,
    homeUrl: "https://www.facebook.com/marketplace",
    shippingBaseUsd: 0,
    deliveryDaysMin: 0,
    deliveryDaysMax: 2,
    deliveryLabel: "Same-Day Local Meetup",
    paymentMethods: ["LOCAL_PICKUP", "COD"],
    sellerRating: 4.0,
    priceMultiplier: 0.9,
    returnPolicy: "As-is local exchange; inspect & benchmark before paying.",
    warrantyGuide: "Meet near a police station safe zone or bring a small test setup for PC hardware.",
  },
];

export const GB_STORES: StoreDefinition[] = [
  {
    key: "amazon_uk",
    name: "Amazon.co.uk",
    type: "NEW",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.amazon.co.uk/s?k=${enc(q)}`,
    homeUrl: "https://www.amazon.co.uk",
    shippingBaseUsd: 0,
    deliveryDaysMin: 1,
    deliveryDaysMax: 3,
    deliveryLabel: "1-3 Days (Prime UK)",
    paymentMethods: ["CARD", "EMI", "WALLET"],
    sellerRating: 4.7,
    priceMultiplier: 1.0,
    returnPolicy: "30-day UK return policy.",
    warrantyGuide: "Covered under UK Consumer Rights Act + manufacturer warranty.",
  },
  {
    key: "scan_uk",
    name: "Scan UK",
    type: "NEW",
    domains: ["PC", "LAPTOP"],
    searchUrl: (q) => `https://www.scan.co.uk/search?q=${enc(q)}`,
    homeUrl: "https://www.scan.co.uk",
    shippingBaseUsd: 6,
    deliveryDaysMin: 1,
    deliveryDaysMax: 3,
    deliveryLabel: "1-3 Days (DPD Courier)",
    paymentMethods: ["CARD", "EMI", "WALLET"],
    sellerRating: 4.8,
    priceMultiplier: 0.98,
    returnPolicy: "14-day distance selling returns.",
    warrantyGuide: "Flagship UK enthusiast store with ScanCare insurance options.",
  },
  {
    key: "overclockers_uk",
    name: "Overclockers UK",
    type: "NEW",
    domains: ["PC", "LAPTOP"],
    searchUrl: (q) => `https://www.overclockers.co.uk/search?sSearch=${enc(q)}`,
    homeUrl: "https://www.overclockers.co.uk",
    shippingBaseUsd: 6,
    deliveryDaysMin: 2,
    deliveryDaysMax: 4,
    deliveryLabel: "2-4 Days (DPD)",
    paymentMethods: ["CARD", "EMI", "WALLET"],
    sellerRating: 4.6,
    priceMultiplier: 0.99,
    returnPolicy: "14-day cooling-off return window.",
    warrantyGuide: "Authorized UK distributor for GPU, CPU, and custom cooling lines.",
  },
  {
    key: "cex_uk",
    name: "CeX UK",
    type: "USED",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://uk.webuy.com/search?stext=${enc(q)}`,
    homeUrl: "https://uk.webuy.com",
    shippingBaseUsd: 3.5,
    deliveryDaysMin: 2,
    deliveryDaysMax: 5,
    deliveryLabel: "2-5 Days (5-yr CeX Warranty)",
    paymentMethods: ["CARD", "WALLET", "LOCAL_PICKUP"],
    sellerRating: 4.4,
    priceMultiplier: 1.07,
    returnPolicy: "14-day online return + 5-year CeX warranty on tested pre-owned items.",
    warrantyGuide: "Grade A/B/C clearly marked; unmatched peace of mind on used GPUs/phones.",
    supportsRefurbished: true,
  },
  {
    key: "ebay_uk",
    name: "eBay UK",
    type: "USED",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.ebay.co.uk/sch/i.html?_nkw=${enc(q)}`,
    homeUrl: "https://www.ebay.co.uk",
    shippingBaseUsd: 6,
    deliveryDaysMin: 2,
    deliveryDaysMax: 6,
    deliveryLabel: "2-6 Days (Royal Mail / Evri)",
    paymentMethods: ["CARD", "WALLET", "ESCROW"],
    sellerRating: 4.5,
    priceMultiplier: 0.96,
    returnPolicy: "30-day eBay Money Back Guarantee.",
    warrantyGuide: "Check seller feedback and request stress-test screenshots for used parts.",
  },
];

export const EU_STORES: StoreDefinition[] = [
  {
    key: "amazon_de",
    name: "Amazon.de",
    type: "NEW",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.amazon.de/s?k=${enc(q)}`,
    homeUrl: "https://www.amazon.de",
    shippingBaseUsd: 0,
    deliveryDaysMin: 2,
    deliveryDaysMax: 4,
    deliveryLabel: "2-4 Days (EU Prime)",
    paymentMethods: ["CARD", "EMI", "WALLET"],
    sellerRating: 4.7,
    priceMultiplier: 1.0,
    returnPolicy: "30-day EU return window.",
    warrantyGuide: "2-year statutory EU warranty applies.",
  },
  {
    key: "mindfactory",
    name: "Mindfactory",
    type: "NEW",
    domains: ["PC"],
    searchUrl: (q) => `https://www.mindfactory.de/search_result.php?search_query=${enc(q)}`,
    homeUrl: "https://www.mindfactory.de",
    shippingBaseUsd: 9,
    deliveryDaysMin: 2,
    deliveryDaysMax: 5,
    deliveryLabel: "2-5 Days (DHL)",
    paymentMethods: ["CARD", "NET_BANKING", "WALLET"],
    sellerRating: 4.7,
    priceMultiplier: 0.95,
    returnPolicy: "14-day EU Widerrufsrecht return right.",
    warrantyGuide: "Benchmark EU pricing for PC builders with genuine manufacturer warranties.",
  },
  {
    key: "alternate_eu",
    name: "Alternate",
    type: "NEW",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.alternate.de/listing.xhtml?q=${enc(q)}`,
    homeUrl: "https://www.alternate.de",
    shippingBaseUsd: 7,
    deliveryDaysMin: 2,
    deliveryDaysMax: 5,
    deliveryLabel: "2-5 Days (DHL EU)",
    paymentMethods: ["CARD", "EMI", "WALLET"],
    sellerRating: 4.6,
    priceMultiplier: 1.01,
    returnPolicy: "14-day statutory return window.",
    warrantyGuide: "2-year statutory EU warranty + strong laptop/phone stock.",
  },
  {
    key: "backmarket_eu",
    name: "Back Market EU",
    type: "USED",
    domains: ["LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.backmarket.de/de-de/search?q=${enc(q)}`,
    homeUrl: "https://www.backmarket.de",
    shippingBaseUsd: 0,
    deliveryDaysMin: 2,
    deliveryDaysMax: 5,
    deliveryLabel: "2-5 Days (2-yr Refurb Warranty)",
    paymentMethods: ["CARD", "EMI", "WALLET"],
    sellerRating: 4.6,
    priceMultiplier: 1.07,
    returnPolicy: "30-day return + 24-month refurbished warranty.",
    warrantyGuide: "Professionally audited devices across Germany, France, Spain, NL.",
    supportsRefurbished: true,
  },
  {
    key: "ebay_de",
    name: "eBay.de",
    type: "USED",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.ebay.de/sch/i.html?_nkw=${enc(q)}`,
    homeUrl: "https://www.ebay.de",
    shippingBaseUsd: 7,
    deliveryDaysMin: 3,
    deliveryDaysMax: 6,
    deliveryLabel: "3-6 Days (EU Insured)",
    paymentMethods: ["CARD", "WALLET", "ESCROW"],
    sellerRating: 4.5,
    priceMultiplier: 0.96,
    returnPolicy: "eBay Käuferschutz buyer protection on eligible listings.",
    warrantyGuide: "Filter for 'Gebraucht' + invoice ('Rechnung vorhanden').",
  },
];

export const AE_STORES: StoreDefinition[] = [
  {
    key: "amazon_ae",
    name: "Amazon.ae",
    type: "NEW",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.amazon.ae/s?k=${enc(q)}`,
    homeUrl: "https://www.amazon.ae",
    shippingBaseUsd: 0,
    deliveryDaysMin: 1,
    deliveryDaysMax: 2,
    deliveryLabel: "1-2 Days (UAE Prime)",
    paymentMethods: ["COD", "CARD", "NO_COST_EMI", "EMI"],
    sellerRating: 4.7,
    priceMultiplier: 1.0,
    returnPolicy: "15-day UAE return policy.",
    warrantyGuide: "Check TDRA/UAE official warranty badge for phones.",
  },
  {
    key: "noon_ae",
    name: "Noon",
    type: "NEW",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.noon.com/uae-en/search/?q=${enc(q)}`,
    homeUrl: "https://www.noon.com",
    shippingBaseUsd: 0,
    deliveryDaysMin: 1,
    deliveryDaysMax: 2,
    deliveryLabel: "Next-Day Express",
    paymentMethods: ["COD", "CARD", "NO_COST_EMI", "EMI", "WALLET"],
    sellerRating: 4.5,
    priceMultiplier: 0.99,
    returnPolicy: "15-day easy return on Noon Express fulfilled tech.",
    warrantyGuide: "Look for Noon Express yellow tag for authentic warranty coverage.",
  },
  {
    key: "microless",
    name: "Microless",
    type: "NEW",
    domains: ["PC", "LAPTOP"],
    searchUrl: (q) => `https://uae.microless.com/search/?query=${enc(q)}`,
    homeUrl: "https://uae.microless.com",
    shippingBaseUsd: 5,
    deliveryDaysMin: 1,
    deliveryDaysMax: 4,
    deliveryLabel: "1-4 Days (Dubai Dispatch)",
    paymentMethods: ["COD", "CARD", "EMI"],
    sellerRating: 4.6,
    priceMultiplier: 0.98,
    returnPolicy: "7-day unopened return + brand warranty support.",
    warrantyGuide: "Middle East's go-to PC builder & gaming laptop retailer.",
  },
  {
    key: "dubizzle",
    name: "Dubizzle UAE",
    type: "USED",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://dubai.dubizzle.com/classified/search/?keywords=${enc(q)}`,
    homeUrl: "https://dubai.dubizzle.com",
    shippingBaseUsd: 0,
    deliveryDaysMin: 0,
    deliveryDaysMax: 1,
    deliveryLabel: "Same-Day Dubai/AD Meetup",
    paymentMethods: ["LOCAL_PICKUP", "COD"],
    sellerRating: 4.1,
    priceMultiplier: 0.9,
    returnPolicy: "Local inspection recommended before payment.",
    warrantyGuide: "Verify original purchase receipt and TDRA sticker.",
  },
  {
    key: "revibe_ae",
    name: "Revibe",
    type: "USED",
    domains: ["LAPTOP", "PHONE"],
    searchUrl: (q) => `https://revibe.me/search?q=${enc(q)}`,
    homeUrl: "https://revibe.me",
    shippingBaseUsd: 0,
    deliveryDaysMin: 1,
    deliveryDaysMax: 3,
    deliveryLabel: "1-3 Days (12-mo Warranty)",
    paymentMethods: ["COD", "CARD", "NO_COST_EMI", "EMI"],
    sellerRating: 4.6,
    priceMultiplier: 1.07,
    returnPolicy: "10-day return & 1-year warranty on refurbished phones/laptops.",
    warrantyGuide: "50-point quality check with battery health guarantee.",
    supportsRefurbished: true,
  },
];

export const GLOBAL_STORES: StoreDefinition[] = [
  {
    key: "amazon_global",
    name: "Amazon Global",
    type: "NEW",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.amazon.com/s?k=${enc(q)}`,
    homeUrl: "https://www.amazon.com",
    shippingBaseUsd: 18,
    deliveryDaysMin: 5,
    deliveryDaysMax: 12,
    deliveryLabel: "5-12 Days (DHL/Import Duties)",
    paymentMethods: ["CARD", "WALLET"],
    sellerRating: 4.6,
    priceMultiplier: 1.03,
    returnPolicy: "30-day international return; duties deposit refunded if over-estimated.",
    warrantyGuide: "Check international warranty coverage before importing GPUs or phones.",
  },
  {
    key: "aliexpress",
    name: "AliExpress",
    type: "NEW",
    domains: ["PC", "PHONE"],
    searchUrl: (q) => `https://www.aliexpress.com/wholesale?SearchText=${enc(q)}`,
    homeUrl: "https://www.aliexpress.com",
    shippingBaseUsd: 0,
    deliveryDaysMin: 10,
    deliveryDaysMax: 24,
    deliveryLabel: "10-24 Days (Choice Shipping)",
    paymentMethods: ["CARD", "WALLET", "ESCROW"],
    sellerRating: 4.3,
    priceMultiplier: 0.91,
    returnPolicy: "15-day buyer protection via AliExpress Choice dispute system.",
    warrantyGuide: "Ideal for cooling fans, cables, thermal pads, and older Xeon/AM4 CPUs.",
  },
  {
    key: "temu",
    name: "Temu",
    type: "NEW",
    domains: ["PC"],
    searchUrl: (q) => `https://www.temu.com/search_result.html?search_key=${enc(q)}`,
    homeUrl: "https://www.temu.com",
    shippingBaseUsd: 0,
    deliveryDaysMin: 8,
    deliveryDaysMax: 18,
    deliveryLabel: "8-18 Days (Standard Global)",
    paymentMethods: ["CARD", "WALLET"],
    sellerRating: 4.1,
    priceMultiplier: 0.89,
    returnPolicy: "90-day return window on first return per order.",
    warrantyGuide: "Stick to accessories (desk mats, keycaps, cable combs); skip PSUs/storage.",
  },
  {
    key: "ebay_global",
    name: "eBay",
    type: "USED",
    domains: ["PC", "LAPTOP", "PHONE"],
    searchUrl: (q) => `https://www.ebay.com/sch/i.html?_nkw=${enc(q)}`,
    homeUrl: "https://www.ebay.com",
    shippingBaseUsd: 16,
    deliveryDaysMin: 7,
    deliveryDaysMax: 18,
    deliveryLabel: "7-18 Days (Global Shipping)",
    paymentMethods: ["CARD", "WALLET", "ESCROW"],
    sellerRating: 4.5,
    priceMultiplier: 0.98,
    returnPolicy: "eBay International Shipping buyer protection.",
    warrantyGuide: "Confirm customs fees & voltage compatibility before ordering.",
    supportsRefurbished: true,
  },
];

export const REGIONS: Record<RegionCode, RegionConfig> = {
  IN: {
    code: "IN",
    name: "India",
    shortLabel: "IN · ₹",
    flagCode: "IN",
    currency: "INR",
    symbol: "₹",
    locale: "en-IN",
    usdToLocal: 84.5,
    marketAdjustment: 1.12, // GST + import delta
    stores: INDIA_STORES,
  },
  US: {
    code: "US",
    name: "United States",
    shortLabel: "US · $",
    flagCode: "US",
    currency: "USD",
    symbol: "$",
    locale: "en-US",
    usdToLocal: 1,
    marketAdjustment: 1.0,
    stores: US_STORES,
  },
  GB: {
    code: "GB",
    name: "United Kingdom",
    shortLabel: "UK · £",
    flagCode: "GB",
    currency: "GBP",
    symbol: "£",
    locale: "en-GB",
    usdToLocal: 0.79,
    marketAdjustment: 1.08,
    stores: GB_STORES,
  },
  EU: {
    code: "EU",
    name: "Europe",
    shortLabel: "EU · €",
    flagCode: "EU",
    currency: "EUR",
    symbol: "€",
    locale: "de-DE",
    usdToLocal: 0.92,
    marketAdjustment: 1.1,
    stores: EU_STORES,
  },
  AE: {
    code: "AE",
    name: "UAE",
    shortLabel: "AE · AED",
    flagCode: "AE",
    currency: "AED",
    symbol: "AED ",
    locale: "en-AE",
    usdToLocal: 3.67,
    marketAdjustment: 1.04,
    stores: AE_STORES,
  },
  GLOBAL: {
    code: "GLOBAL",
    name: "Global",
    shortLabel: "GL · $",
    flagCode: "GL",
    currency: "USD",
    symbol: "$",
    locale: "en-US",
    usdToLocal: 1,
    marketAdjustment: 1.02,
    stores: GLOBAL_STORES,
  },
};

export const REGION_LIST: RegionConfig[] = [
  REGIONS.IN,
  REGIONS.US,
  REGIONS.GB,
  REGIONS.EU,
  REGIONS.AE,
  REGIONS.GLOBAL,
];

const EU_COUNTRIES = new Set([
  "DE", "FR", "IT", "ES", "NL", "BE", "AT", "PL", "SE", "FI", "DK", "IE", "PT", "CZ", "RO", "HU", "GR", "SK", "BG", "HR", "LT", "LV", "EE", "SI", "LU", "CY", "MT",
]);

export function countryCodeToRegion(countryCode?: string | null): RegionCode {
  if (!countryCode) return "IN";
  const c = countryCode.toUpperCase();
  if (c === "IN") return "IN";
  if (c === "US") return "US";
  if (c === "GB" || c === "UK") return "GB";
  if (c === "AE") return "AE";
  if (EU_COUNTRIES.has(c)) return "EU";
  return "GLOBAL";
}

export function getRegionConfig(code?: string | null): RegionConfig {
  if (!code) return REGIONS.IN;
  const upper = code.toUpperCase() as RegionCode;
  return REGIONS[upper] ?? REGIONS.IN;
}

export function usdToLocalRounded(usd: number, regionCode: RegionCode): number {
  const cfg = getRegionConfig(regionCode);
  const raw = usd * cfg.usdToLocal * cfg.marketAdjustment;
  if (cfg.currency === "INR") return Math.max(99, Math.round(raw / 50) * 50);
  if (cfg.currency === "AED") return Math.max(10, Math.round(raw / 5) * 5);
  return Math.max(1, Math.round(raw));
}

export function localShippingRounded(shippingUsd: number, regionCode: RegionCode): number {
  if (shippingUsd <= 0) return 0;
  const cfg = getRegionConfig(regionCode);
  const raw = shippingUsd * cfg.usdToLocal;
  if (cfg.currency === "INR") return Math.round(raw / 10) * 10;
  return Math.round(raw * 100) / 100;
}

export function paymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case "COD": return "Cash on Delivery";
    case "UPI": return "UPI";
    case "CARD": return "Cards";
    case "EMI": return "EMI";
    case "NO_COST_EMI": return "No-Cost EMI";
    case "NET_BANKING": return "Net Banking";
    case "WALLET": return "Digital Wallet";
    case "LOCAL_PICKUP": return "Local Pickup / Cash Inspect";
    case "ESCROW": return "Escrow / Buyer Protect";
    default: return method;
  }
}

export function getStoreDefinition(regionCode: RegionCode, storeKey: string): StoreDefinition | undefined {
  return getRegionConfig(regionCode).stores.find((s) => s.key === storeKey);
}

/** Deterministic pseudo-hash in [-1, 1] so fallback regional store deltas look realistic and stable. */
export function stableVariance(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 500 - 1;
}

export function buildStoreListingsForProduct(params: {
  productId: string;
  productName: string;
  domain: Domain;
  priceUsdNew: number;
  priceUsdUsed?: number | null;
  priceUsdRefurb?: number | null;
  region: RegionCode;
}) {
  const cfg = getRegionConfig(params.region);
  const eligible = cfg.stores.filter((s) => s.domains.includes(params.domain));
  const now = Date.now();
  const expiresAt = new Date(now + 1000 * 60 * 60 * 24);

  return eligible.map((store) => {
    const isUsedStore = store.type === "USED";
    const condition: Condition = isUsedStore
      ? store.supportsRefurbished && params.priceUsdRefurb
        ? "REFURBISHED"
        : "USED"
      : "NEW";
    const baseUsd =
      condition === "REFURBISHED"
        ? params.priceUsdRefurb ?? params.priceUsdUsed ?? params.priceUsdNew * 0.72
        : condition === "USED"
          ? params.priceUsdUsed ?? params.priceUsdNew * 0.65
          : params.priceUsdNew;

    const jitter = 1 + stableVariance(`${params.productId}:${store.key}`) * 0.045;
    const priceLocal = usdToLocalRounded(baseUsd * store.priceMultiplier * jitter, params.region);

    return {
      productId: params.productId,
      region: params.region,
      storeKey: store.key,
      storeName: store.name,
      storeType: store.type,
      condition,
      priceLocal,
      currency: cfg.currency,
      shippingCost: localShippingRounded(store.shippingBaseUsd, params.region),
      deliveryDaysMin: store.deliveryDaysMin,
      deliveryDaysMax: store.deliveryDaysMax,
      deliveryLabel: store.deliveryLabel,
      paymentMethodsJson: JSON.stringify(store.paymentMethods),
      url: store.searchUrl(params.productName),
      inStock: stableVariance(`${params.productId}:stock:${store.key}`) > -0.88,
      sellerRating: store.sellerRating,
      isLive: false,
      expiresAt,
    };
  });
}

export const ALL_REGIONS_KEYS: RegionCode[] = ["IN", "US", "GB", "EU", "AE", "GLOBAL"];
