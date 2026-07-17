# 🛡️ SafeMap AI — Community Urban Safety Platform

> **Real-time incident reporting and risk analytics powered by community data.**  
> Completely anonymous. No personal data collected. Built with privacy at its core.

---

## 📌 Overview

**SafeMap AI** is a full-stack web application that lets citizens anonymously report safety incidents (theft, harassment, suspicious activity, unsafe zones) in their city. The app visualizes these incidents on an interactive map, analyzes trends over time, and provides a dedicated portal for authorities to monitor high-risk zones and respond accordingly.

This project was built using **Next.js 16 (App Router)**, a **Neon PostgreSQL** serverless database, **Leaflet** for interactive mapping, and **Recharts** for analytics visualizations.

---

## 🚀 Features

### 🗺️ Interactive Incident Map
- Real-time map powered by **Leaflet + OpenStreetMap** (no Google Maps API key needed)
- Color-coded markers per incident category
- Clickable popups showing incident details
- Auto-zooms and fits to show all incidents on load
- Refreshes every 30 seconds for live updates

### 📊 Analytics Dashboard
- **Line chart** of incident trends over time
- **Pie chart** and **bar chart** for incident category distribution
- **AI-calculated risk zones** using a K-Means style clustering algorithm
- Top 5 highest-risk zones with color-coded scores (Low / Medium / High)
- Adjustable time range: 7 days, 30 days, or 90 days

### 📝 Incident Reporting
- Simple, anonymous reporting form (no login required)
- "Use Current Location" button for browser geolocation
- Manual coordinate entry (latitude/longitude)
- 5 category types: **Theft**, **Harassment**, **Suspicious Activity**, **Unsafe Zone**, **Other**
- Optional 500-character description
- Validated before submission

### 👮 Authority Portal
- Dedicated dashboard for law enforcement and city planners
- Top 10 priority zones sorted by risk score
- Activity spike detection (>20% above weekly average)
- Strategic recommendations based on live data
- Weekly trend line and category bar charts

### 🔐 Privacy First
- Zero personal data collected
- All location data is approximate to protect anonymity
- No authentication required for reporting
- Aggregated data only

---

## 🗂️ Project Structure

```
crime/
├── app/                        # Next.js App Router pages
│   ├── page.tsx                # Landing/Home page
│   ├── layout.tsx              # Root layout with DB initializer & analytics
│   ├── globals.css             # Global CSS + Leaflet overrides
│   ├── dashboard/
│   │   └── page.tsx            # Interactive map dashboard for citizens
│   ├── analytics/
│   │   └── page.tsx            # Trends, charts & risk zone analytics
│   ├── authority/
│   │   └── page.tsx            # Authority portal with priority zones
│   ├── report/
│   │   └── page.tsx            # Anonymous incident submission form
│   └── api/
│       ├── init/route.ts       # Auto-initializes DB tables & seeds mock data
│       ├── incidents/route.ts  # GET/POST for incident records
│       └── analytics/route.ts # GET analytics (trends, categories, risk-zones, area-stats)
│
├── components/
│   ├── leaflet-map.tsx         # Interactive Leaflet map with real OSM tiles
│   ├── incident-map.tsx        # Legacy placeholder map + MapLegend component
│   ├── area-insights.tsx       # Sidebar area risk & category breakdown widget
│   ├── db-initializer.tsx      # Client component that calls /api/init on load
│   ├── theme-provider.tsx      # Dark/light mode theme wrapper
│   └── ui/                     # Shadcn/Radix UI component library
│
├── hooks/
│   ├── use-toast.ts            # Toast notification hook
│   └── use-mobile.ts           # Mobile viewport detection hook
│
├── lib/
│   └── utils.ts                # Utility functions (cn helper)
│
├── scripts/
│   └── setup-database.js       # Standalone script to manually set up DB
│
├── .env.local                  # LOCAL environment variables (not committed)
├── next.config.mjs             # Next.js configuration
├── tsconfig.json               # TypeScript configuration
└── package.json                # Project dependencies
```

---

## ⚙️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org/) (App Router, TypeScript) |
| Database | [Neon PostgreSQL](https://neon.tech/) (serverless) |
| ORM / Query | [`@neondatabase/serverless`](https://github.com/neondatabase/serverless) |
| Map | [Leaflet](https://leafletjs.com/) + [react-leaflet](https://react-leaflet.js.org/) |
| Charts | [Recharts](https://recharts.org/) |
| UI Library | [Radix UI](https://www.radix-ui.com/) + [shadcn/ui](https://ui.shadcn.com/) |
| Styling | Tailwind CSS v4 |
| Icons | [Lucide React](https://lucide.dev/) |
| Analytics | [Vercel Analytics](https://vercel.com/analytics) |
| Fonts | Geist / Geist Mono (Google Fonts) |

---

## 🛠️ Getting Started

### 1. Prerequisites

- **Node.js** v18 or higher
- A **Neon** account (free tier works perfectly) at [neon.tech](https://neon.tech)

### 2. Clone & Install

```bash
git clone <your-repo-url>
cd crime
npm install
```

### 3. Set Up Environment Variables

Create a `.env.local` file in the project root:

```env
# Neon PostgreSQL connection string
DATABASE_URL=postgres://user:password@hostname/database?sslmode=require
```

> Get your `DATABASE_URL` from the Neon console → your project → **Connection string**.

### 4. Run Development Server

```bash
npm run dev
```

Open your browser and navigate to [http://localhost:3000](http://localhost:3000).

> 💡 The database tables (`incidents`, `analytics_cache`) and mock seed data (~154 incidents) are **auto-created on first load** by the `/api/init` route.

### 5. Manual Database Setup (Optional)

If you prefer to initialize the database manually:

```bash
node scripts/setup-database.js
```

---

## 📡 API Reference

All API routes live under `/api/`.

### `GET /api/init`
Initializes the database. Creates tables and indexes if they don't exist, then seeds ~154 mock incidents. Called automatically on app load.

**Response:**
```json
{ "status": "initialized" | "already_initialized" }
```

---

### `GET /api/incidents`
Fetch recent incidents, optionally filtered by location and time range.

| Query Param | Default | Description |
|---|---|---|
| `lat` | — | Filter by latitude |
| `lng` | — | Filter by longitude |
| `radius` | `0.1` | Degrees radius (~11km) |
| `days` | `30` | Max age of incidents |

**Response:** Array of incident objects.

### `POST /api/incidents`
Report a new anonymous incident.

**Body:**
```json
{
  "latitude": 40.7128,
  "longitude": -74.0060,
  "category": "theft",
  "description": "Optional description"
}
```

---

### `GET /api/analytics`
Returns analytics data based on the `type` query parameter.

| `type` | Description |
|---|---|
| `risk-zones` | K-Means clustered risk zones with risk scores |
| `trends` | Daily incident counts grouped by date |
| `categories` | Count + percentage per incident category |
| `area-stats` | Detailed stats for a specific lat/lng area |

Additional params: `days`, `lat`, `lng`, `radius`.

---

## 🧮 Risk Scoring Algorithm

Risk scores are computed on server using a multi-factor weighted formula:

```
Risk Score = Frequency (50%) + Recency (30%) + Spike Detection (20%)
```

- **Frequency Score**: How many incidents happened relative to the worst cluster
- **Recency Score**: How recent the incidents are (newer = higher risk)
- **Spike Bonus**: +20 points if incident count spiked above average

Score ranges: `0–100` → **Low** (< 30) | **Medium** (30–65) | **High** (> 65)

---

## 🗺️ Navigation

| Route | Description |
|---|---|
| `/` | Welcome / landing page |
| `/dashboard` | Live map with incident markers and area insights |
| `/analytics` | Charts, trends, and risk zone analysis |
| `/report` | Anonymous incident submission form |
| `/authority` | Authority portal: priority zones + spike alerts |

---

## 🌍 Incident Categories

| Category | Description |
|---|---|
| `theft` | Bag theft, phone theft, bike theft, etc. |
| `harassment` | Verbal or physical harassment |
| `suspicious_activity` | Suspicious behavior or persons |
| `unsafe_zone` | Structural hazards, poor lighting, etc. |
| `other` | Any other safety concern |

---

## 🚀 Deployment

This project is ready to deploy on **Vercel** (recommended):

1. Push your project to GitHub
2. Import it in [vercel.com/new](https://vercel.com/new)
3. Set the `DATABASE_URL` environment variable in Vercel's project settings
4. Deploy — the database initializes automatically on first request

---

## 📄 License

This project is for educational and community safety purposes. All incident data is anonymous and aggregated.

---

> *Built with ❤️ to make communities safer, one report at a time.*
