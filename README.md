# RIGFORGE — Unified Region-Aware PC Builder, Multi-Store Aggregator & Tech Commerce Hub

Full-stack **Next.js (App Router, TypeScript)** + **React Three Fiber (3D WebGL)** + **GSAP ScrollTrigger** + **Framer Motion** + **Tailwind CSS v4** + **Prisma ORM (SQLite local / 1-line switch to Supabase PostgreSQL)** + **Vercel AI SDK (Gemini + deterministic local fallback)** platform for **PC Builds & Parts**, **Laptops**, and **Mobile Phones**.

## Architecture Overview

```mermaid
flowchart LR
  UI["Next.js App Router + Glassmorphism UI"] --> ThreeD["R3F 3D WebGL Backdrop (PC / Laptop / Phone)"]
  UI --> Store["Zustand Persisted Store (Cart, Build, Region, Domain)"]
  UI --> API["Next.js Route Handlers (/api/*)"]
  API --> DB["Prisma ORM (SQLite default -> Postgres/Supabase)"]
  DB --> DS["66,778+ docyx/pc-part-dataset Archive"]
  API --> Compat["Real-Time Compatibility & Wattage Engine"]
  API --> AI["/api/ai/recommend (Gemini Live or Local Fallback)"]
  API --> Price["/api/prices/live (SerpApi + Crawl4AI + 24h Cache)"]
  API --> Geo["/api/region (ipwho.is -> ipapi.co -> IN fallback)"]
```

## Core Features

- **100% Context-Isolated Category Switcher**: Switch between `PC Builds & Parts`, `Laptops`, and `Mobile Phones` — catalog, `Cmd/Ctrl+K` search, filters, featured deals, 3D WebGL model, and AI Advisor context isolate completely.
- **Unified Multi-Store Cart**: Stays accessible across all categories with clear `PC` / `LAPTOP` / `PHONE` badges and condition tags (`Brand New` / `Used / Pre-Owned` / `Refurbished`).
- **Region-Aware Store Engine**: Auto-detects region via IP (`/api/region`) with instant manual override for **India (INR)**, **USA (USD)**, **UK (GBP)**, **Europe (EUR)**, **UAE (AED)**, and **Global (USD)** across real New retailers and Used/Refurbished marketplaces.
- **18-Slot Custom PC Builder (`/builder`)**: 9 Core slots + 9 Peripherals/Accessories, per-slot toggle (`New Only` / `Used Only` / `Best Value`), live socket, DDR4/DDR5, cabinet form factor, GPU clearance, cooler height, PSU +20% headroom, and CPU/GPU bottleneck analysis.
- **Real Open-Dataset Backbone**: Imports all **66,778 real PC part records** from `docyx/pc-part-dataset` (MIT) into SQLite (`DatasetPart`), searchable inside `Cmd/Ctrl+K` and the Builder Archive tab.
- **AI Tech Architect (`/ai-advisor` + Floating Drawer)**: Returns **All-New**, **All-Used** (with safety checklist), **Smart Hybrid** recommendations, Best Choice Verdict, and one-click `Load into Builder` / `Add All to Unified Cart`. Works offline out-of-the-box and upgrades to Gemini when `GEMINI_API_KEY` is added.
- **Smart Checkout Planner (`/checkout-planner`)**: Groups cart by store, displays payment badges (COD, UPI, Cards, EMI, No-Cost EMI, Local Pickup / Cash Inspection), interactive monthly EMI calculator (`3/6/9/12m`), synchronized arrival timeline, persisted Ordered/Shipped/Delivered checklist, Markdown export, and printable PDF plan.
- **Dashboard & Support (`/dashboard`, `/support`)**: Save, clone, share (`?share=RG-XXXX`), and export builds (JSON/CSV/Markdown), DB-backed price alerts, interactive Used-Part Safety Inspection Checklist, FAQ accordion, regional warranty/return guide, and tracked support tickets (`RF-2027-XXXX`).

## Local Setup

```bash
npm install
cp .env.example .env.local   # Optional: add GEMINI_API_KEY, SERPAPI_KEY, CRAWL4AI_KEY
npx prisma generate
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- Seeded local test account (optional — Guest sessions also work immediately): `demo@rigforge.gg` / `rigforge2027`

## 1-Line Switch to Supabase / PostgreSQL

1. In `prisma/schema.prisma`, change `provider = "sqlite"` to `provider = "postgresql"`.
2. Set `DATABASE_URL` in `.env.local` (and Vercel Project Env) to your Supabase PostgreSQL URI.
3. Run `npx prisma db push && npx tsx prisma/seed.ts`.

## Optional Live API Keys (Free Tiers)

| Env Variable | Purpose | Where to Get |
|---|---|---|
| `GEMINI_API_KEY` | Live Gemini AI Tech Architect | [Google AI Studio](https://aistudio.google.com/apikey) |
| `SERPAPI_KEY` | Live Google Shopping / Amazon / eBay pricing | [SerpApi](https://serpapi.com/) (250 free/mo) |
| `CRAWL4AI_KEY` | Live regional store scraping | [Crawl4AI Cloud](https://crawl4ai.com/) (1,000 free/mo) |
| `NEXTAUTH_SECRET` | JWT session cookie signing key | `openssl rand -base64 32` |

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import into Vercel — `vercel.json` automatically runs `npx prisma generate && npm run build`.
3. Paste your environment variables (`DATABASE_URL`, `NEXTAUTH_SECRET`, and optional live keys) and click **Deploy**.
