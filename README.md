# AIRDEX — Independent Airfare Intelligence

> Independent airfare intelligence for travelers. Know whether an observed airfare is genuinely low, typical, or high against validated historical context—without manufactured urgency or speculative forecasts.

---

## 1. What AIRDEX Does & The Problem It Solves

### The Traveler Problem
Online travel agencies (OTAs) and flight search engines are optimized for immediate conversion. They employ aggressive marketing tactics:
- **Manufactured Urgency:** Artificial countdown timers ("3 seats left at this price!").
- **Unsubstantiated Predictions:** Black-box AI forecasts claiming to guarantee that fares "will drop" or "will rise".
- **Misleading Baselines:** Comparing a bare-bones hand-baggage-only fare against a full-service fare to create the illusion of a massive discount.
- **Speculative Charts:** Graphing smoothly interpolated lines across missing dates to make charts appear complete.

### The AIRDEX Solution
AIRDEX provides **explainable, transparent fare intelligence**:
- **Strict Comparable Cohorts:** Fares are grouped strictly by origin, destination, travel dates, trip type, cabin class, passenger basis, currency, and baggage conditions. Basic fares without baggage are never compared to checked-baggage fares without an explicit comparability note.
- **Strict Sample Thresholds:** Descriptive metrics (median, 25th percentile $Q_1$, 75th percentile $Q_3$, interquartile range) are computed only when at least **5 valid observations ($N \ge 5$)** exist. When $N < 5$, AIRDEX displays an honest *"Not enough history yet"* state.
- **Explainable Price Status:** Every classification ("Below usual", "Typical", "Above usual") shows its exact comparison window, baseline, sample count, and formula.
- **Honest Data Visualization:** Timestamped observations are plotted with visible gaps for unobserved periods. Missing dates are never falsely interpolated.

---

## 2. Implemented Screens & Features

| Screen / Feature | Route | Description & Status |
| :--- | :--- | :--- |
| **Search & Discovery** | `/search` | Multi-provider flight comparison with sorting (price, duration, departure) and facet filtering (stops, airlines, departure window, max price). |
| **Route & Date Detail** | `/routes/[origin]/[destination]/[date]` | Deep fare context: Explainable Intelligence Card, observation history chart with gap handling, and inline Watchlist & Alert trigger card. |
| **Fare Calendar** | `/calendar` | Monthly departure grid comparing equivalent flight dates with clear non-color status indicators and honest no-data states. |
| **Market Insights** | `/insights` | 6-month historical trends, low-fare day counts, and conceptual India Airfare Index benchmark. |
| **Saved Watchlist** | `/watchlist` | Dedicated consumer watchlist showing saved flight itineraries with one-click access to context and calendars. |
| **Fare Alerts** | `/alerts` | Server-side alert dashboard supporting target-price thresholds and percentage-drop triggers with 24-hour cooldowns. |
| **Traveler Profile** | `/profile` | User preferences: home airport, preferred currency, session identity, and notification channel status. |
| **Transparency & Methodology** | `/about` | Public documentation of statistical formulas, cohort definitions, sample thresholds, and anti-hype commitments. |
| **System & Provider Health** | `/api/health` | Structured JSON health check for uptime monitors, container orchestrators, and load balancers. |
| **Source Monitoring (Admin)** | `/admin/source-monitoring` | Internal dashboard for provider health, collection runs, latency, and error diagnostics (admin-only). |

---

## 3. Local Setup & Commands

### Prerequisites
- Node.js 20.x or 22.x
- npm 10.x+
- Git

### Installation
```bash
# Clone the repository
git clone https://github.com/your-username/airdex.git
cd airdex

# Install dependencies
npm install

# Copy environment variables template
cp .env.example .env.local
```

### Development & Operational Commands

| Command | Action |
| :--- | :--- |
| `npm run dev` | Start Next.js development server with Turbopack on `http://localhost:3000` |
| `npm run build` | Compile optimized production build |
| `npm run start` | Run production build |
| `npm run lint` | Run ESLint across codebase (0 errors required) |
| `npm run typecheck` | Run TypeScript compiler in `--noEmit` strict mode (0 errors required) |
| `npm test` | Run complete Vitest suite (71 passing tests) |
| `npm run check` | Run lint, typecheck, test, and build in sequence |

---

## 4. Environment Variables Reference

Configure these in `.env.local` for local execution or within your hosting provider's dashboard:

| Variable | Scope | Description & Source |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Public / Client | Canonical URL of the deployment (e.g. `https://airdex.yourdomain.com`). |
| `NEXT_PUBLIC_SUPABASE_URL` | Public / Client | Supabase Project API URL from Supabase Dashboard > Project Settings > API. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public / Client | Supabase Anon Public API Key. |
| `DATABASE_URL` | Server Only | PostgreSQL connection string with connection pooling (e.g. Supabase port 6543 pooler). |
| `SUPABASE_SERVICE_ROLE_KEY` | Server Only | Elevated Supabase key for server-side ingestion tasks. Keep strictly secret. |
| `EASEMYTRIP_BASE_URL` | Server Only | EaseMyTrip service node URL (`https://flightservice-node.easemytrip.com`). |
| `IXIGO_BASE_URL` | Server Only | ixigo service URL (`https://www.ixigo.com`). |
| `SKYSCANNER_BASE_URL` | Server Only | Skyscanner autosuggest endpoint (`https://www.skyscanner.co.in`). |
| `RESEND_API_KEY` | Server Only | Resend API key for transactional email alert notifications. |
| `ALERT_FROM_EMAIL` | Server Only | Verified sender email address (e.g. `alerts@airdex.yourdomain.com`). |
| `SMTP_HOST` / `SMTP_USER` / `SMTP_PASSWORD` | Server Only | Optional fallback credentials for SMTP mail delivery. |
| `ENABLE_LIVE_PROVIDER` | Server Only | Set `true` to enable outbound HTTP requests to live providers; `false` uses verified fixtures. |
| `ENABLE_NOTIFICATIONS` | Server Only | Set `true` to dispatch email notifications when alerts trigger. |
| `ADMIN_BYPASS` | Server Only | Must be `false` in production. Allows local admin role in development. |
| `COLLECTION_CRON_SECRET` | Server Only | Bearer token to authorize scheduled cron collection jobs calling `/api/collect`. |

---

## 5. Database Setup & Migrations

AIRDEX utilizes PostgreSQL with Supabase for user storage, price alerts, watchlists, fare observations, and collection audits.

### Migration Files
The migrations are located in `supabase/migrations/`:
1. `20241113000000_initial_schema.sql` — Core tables: `users`, `accounts`, `sessions`, `airports`, `routes`, `providers`, `fare_observations`, `price_alerts`, `watchlist_items`, `user_preferences`.
2. `20241114000001_provider_configs_and_collection_runs.sql` — Operational tables: `provider_configs`, `collection_runs`, `source_monitoring`.

### Applying Migrations
```bash
# Using Supabase CLI:
supabase link --project-ref your-project-ref
supabase db push

# Or run the SQL files directly in the Supabase SQL Editor.

# Generate Prisma Client:
npx prisma generate
```

### In-Memory Fallback
If PostgreSQL / Supabase credentials are not provided or the network is unreachable, AIRDEX automatically uses an internal in-memory repository for alerts, watchlists, and observation benchmarks, ensuring the application remains interactive and testable.

---

## 6. Data Providers, Permissions, Coverage & Limitations

| Provider | Purpose | Status & Permissions | Coverage | Limitations |
| :--- | :--- | :--- | :--- | :--- |
| **EaseMyTrip** | Flight availability, pricing matrix & fare calendar | Direct HTTP payload integration. Verified working via automated fetch. | Primary Indian domestic routes (DEL, BOM, BLR, MAA, CCU, HYD, etc.) | Session tokens (`TKN` / `TraceId`) rotate; requires periodic refresh or automated token generation. |
| **ixigo** | Route fare trends & graph history | Direct HTTP API integration. Verified working with public client ID. | Major domestic and select international routes from India | Returns route-level lowest fares rather than specific flight numbers. |
| **Skyscanner** | Airport autocomplete & suggestion search | Public suggestion API. Verified working in browser sessions. | Global airport catalog | PerimeterX bot detection can block automated non-browser curl requests; falls back to static airport dictionary. |

### Refresh Cadence
- **Live Search (`/search`):** Fetched on-demand with 15-minute in-memory caching.
- **Fare Calendar (`/calendar`):** Refreshed every 6 hours during background collection.
- **Historical Observations:** Ingested via scheduled cron runs into the observation store.

---

## 7. Status of Data & Features

| Feature | Live Data | Demo / Sample Data | Notes |
| :--- | :---: | :---: | :--- |
| Airport Autocomplete | Yes | Yes (Fallback) | Real Skyscanner API with static 500+ airport fallback dictionary. |
| EaseMyTrip Flight Search | Yes | Yes (Fallback) | Active when `ENABLE_LIVE_PROVIDER=true`; verified labeled fixtures when offline. |
| ixigo Route Graph | Yes | Yes (Fallback) | Active when `ENABLE_LIVE_PROVIDER=true`; labeled fallback when offline. |
| Comparable Cohorts | Yes | — | Domain logic strictly groups observations by origin, dest, date, cabin, baggage. |
| Historical Metrics | Yes | — | Computes median, IQR, percentiles with $N \ge 5$ minimum sample threshold. |
| Watchlists | Yes | Local Storage | Persists via server API with localStorage cross-tab fallback. |
| Fare Alerts & Evaluation | Yes | — | Server-side evaluation with 24-hour cooldown and duplicate prevention. |
| In-App Notifications | Yes | — | Stored in trigger history and displayed on alerts dashboard. |
| Email Notifications | Pending Credentials | — | Activated once `RESEND_API_KEY` or SMTP credentials are configured. |
| India Airfare Index | Conceptual | Verified Model | Clearly marked as conceptual index until multi-route weighting is calibrated. |
| AI Price Forecasts | **Disabled** | **Disabled** | AIRDEX explicitly rejects speculative AI forecasts. |

---

## 8. Verification Results

All tests, typechecks, and builds run cleanly:

```bash
# 1. Vitest Suite
npm test
# Result: 6 test files passed, 71 tests passed (100%)
# - metrics.test.ts (5 passed)
# - cohorts.test.ts (9 passed)
# - alerts.test.ts (7 passed)
# - price-status.test.ts (6 passed)
# - pipeline.test.ts (11 passed)
# - adapters.test.ts (33 passed)

# 2. TypeScript Compiler
npm run typecheck
# Result: 0 errors (strict mode enabled)

# 3. ESLint
npm run lint
# Result: 0 errors

# 4. Production Build
npm run build
# Result: Successfully compiled and optimized in ~2.2s. All 22 routes generated.
```

---

## 9. Deployment Guide & Background Jobs

### Recommended Deployment Architecture
- **Frontend & API Routes:** **Vercel** or **Railway** (Node.js 20+ runtime).
- **Database & Auth:** **Supabase** (Managed PostgreSQL with Row Level Security).
- **Scheduled Ingestion (Cron):**
  - Use Vercel Cron Jobs (`vercel.json`) or an external scheduler (e.g. GitHub Actions, Cron-job.org) targeting `POST /api/collect`.
  - Pass the header `Authorization: Bearer <COLLECTION_CRON_SECRET>`.
- **Health Monitoring:** Point your uptime monitor (Better Stack, Datadog, Pingdom) to `GET /api/health`.

### Troubleshooting
1. **Font download failures in isolated CI environments:**
   Next.js fetches Google Fonts at build time. In air-gapped CI environments without internet access, configure self-hosted fonts in `src/app/layout.tsx`.
2. **Provider bot challenges (HTTP 403 / PerimeterX):**
   When running automated scrapers from shared cloud IP pools (e.g. AWS US-East), providers may trigger CAPTCHAs. Use a dedicated residential proxy or headless browser worker if live scraping is required.
3. **Email alerts showing "Delivery unconfigured":**
   Add `RESEND_API_KEY` and `ALERT_FROM_EMAIL` to your server environment variables.

---

## 10. Security & Privacy Architecture

- **Server-Side Authorization:** User-owned resources (price alerts, watchlists) enforce session ownership. Users cannot inspect or mutate another user's alerts.
- **Admin Isolation:** Provider monitoring and collection run logs (`/admin/source-monitoring`, `/api/admin/*`) require `role === "admin"`.
- **Zero Secret Leakage:** All API keys and database strings are server-only. No secrets appear in client bundles, public responses, or repository history.
- **Sanitized Errors:** API endpoints never expose raw stack traces, database schema details, or third-party provider credentials to callers.
- **Anti-Tracking Guarantee:** AIRDEX does not sell user flight queries, install third-party tracking pixels, or inject affiliate price markups.

---

## License
Proprietary — All rights reserved © 2026 AIRDEX.
