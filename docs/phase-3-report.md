# AIRDEX Phase 3 — Sample Experience Report

## Scope

Phase 3 delivers a working sample experience across five traveler-facing routes, all powered by a typed local mock service layer. Every interaction (search, filter, sort, calendar navigation, route detail, insights) works against deterministic demo data. No live provider, booking, authentication, or persistence is connected.

## Routes Implemented

| Route | Description | Status |
|-------|-------------|--------|
| `/` | Home — search form, popular demo routes, recent searches (localStorage) | ✅ Working |
| `/search` | Search results — sortable/filterable offer grid, insight summary, compact search form | ✅ Working |
| `/routes/[origin]/[destination]/[date]` | Route/date detail — fare context, history placeholder, quick links, watch CTA (disabled) | ✅ Working |
| `/calendar` | Fare calendar — monthly grid with status badges, month navigation, legend | ✅ Working |
| `/insights` | Route/market insights — 6-month trend, calendar summary, India index concept area | ✅ Working |
| `/design` | Design system reference (hidden, noindex) | ✅ Preserved from Phase 2 |

## Components Added

### Domain & Service Layer
- `src/domain/airfare/types.ts` — `Airport`, `SearchCriteria`, `SearchFilters`, `FlightOffer`, `FareInsight`, `FareCalendar`, `FareCalendarDay`, `PopularRoute`, `RouteInsights`, `SearchOfferSet`, request types.
- `src/server/mock/airfare-data.ts` — Deterministic seed data (airlines, curated snapshots for JFK-LIS, LHR-JFK, DEL-BOM, SFO-NRT, CDG-DUB), stale route set (BOS-MIA, FRA-DUB), generators: `buildSnapshot`, `buildHistory`, `buildOffers`, `buildTrend`, `buildCalendarFare`, `buildCuratedPopularRoute`.
- `src/server/services/airfare-service.ts` — `AirfareService` interface + `MockAirfareService` implementation with `searchFlights`, `getFareInsight`, `getFareCalendar`, `getRouteInsights`, `getPopularRoutes`.

### Helpers & Formatting
- `src/lib/dates.ts` — ISO validation, add days/months, month keys, calendar days, weekday offsets, formatters.
- `src/lib/airfare-format.ts` — Cabin/trip/sort/window labels, passenger/stops options, fare status labels/descriptions/badge variants, currency/duration/clock/observed-at formatting.
- `src/lib/search-query.ts` — `parseSearchQuery`, `parseRouteDetailQuery`, `parseCalendarQuery`, `parseInsightsQuery`, `buildSearchHref`, `buildRouteHref`, `buildCalendarHref`, `buildInsightsHref`, defaults (2027-03-14 / 2027-03-21 / 2027-03), validation.

### Client-Side Demo Storage
- `src/lib/demo-storage.ts` — `useSyncExternalStore` hooks for recent searches (max 4), watchlist (max 20), alerts (max 20). Cross-tab sync via custom `storage` event + custom event. Types: `RecentSearch`, `WatchedRoute`, `DemoAlert`.

### UI Components (New)
- `src/components/search/search-form.tsx` — Full search form with origin/destination autocomplete (swap), trip type, conditional return date, passengers, cabin, validation, recent-search recording, `useTransition` navigation.
- `src/components/home/fare-context-preview.tsx` — Server-rendered fare context card using `FareInsight`: observed fare, typical band visualization, status badge, sample size, freshness, detail link.
- `src/components/home/popular-routes.tsx` — 4-card grid from `PopularRoute[]` with status badge, sample fare, typical range, link to search.
- `src/components/home/recent-searches.tsx` — Client component using `useDemoList`, shows recent searches or empty state.
- `src/components/airfare/fare-summary.tsx` — Reusable compact insight strip for search/calendar pages.
- `src/components/airfare/offer-card.tsx` — Offer card with airline, outbound/return legs (time, duration, stops, flight number), baggage/conditions, total + per-person price, detail link.
- `src/components/airfare/results-toolbar.tsx` — Client toolbar with sort, stops, airline, departure window, max price inputs; updates URL via `router.push` with `useTransition`.

### Loading / Error States
- `loading.tsx` and `error.tsx` for `/search`, `/routes/[...]/[date]`, `/calendar`, `/insights`.
- Reuses `LoadingSkeleton`, `ErrorState`, `EmptyState` primitives.

### Navigation & Layout Updates
- `src/lib/site.ts` — `mainNav` updated to Home / Search / Calendar / Insights (route-based).
- `src/components/layout/nav-items.tsx` — Active state now uses `usePathname()` exact match; wrapped in `Suspense` for prerender compatibility.
- Home page hero now uses real `SearchForm`, `FareContextPreview` with service data, `PopularRoutes`, `RecentSearches`.
- Coverage section updated to Phase 3 data status (deterministic demo, last observed timestamp).
- Footer updated to "Phase 3 sample experience" copy.

## Verification

### Static Analysis
- `npm run lint` — 0 errors, 4 warnings (unused `error` param in Next.js error boundaries — required signature).
- `npm run typecheck` — passes.

### Build
- `npm run build` — compiles successfully.
- Static pages: `/`, `/_not-found`, `/design`
- Partial prerender (dynamic): `/search`, `/calendar`, `/insights`, `/routes/[origin]/[destination]/[date]`
- `/design` includes `<meta name="robots" content="noindex, nofollow, noarchive" />`.

### Functional Checks (Manual)
| Scenario | Result |
|----------|--------|
| Home loads with search form, popular routes, recent searches | ✅ |
| Search form validates (origin≠dest, future dates, return≥departure) | ✅ |
| Search form submits → `/search` with correct query params | ✅ |
| `/search` renders insight summary + offer grid | ✅ |
| Sort dropdown (price/duration/departure) updates results | ✅ |
| Filters (stops, airline, time, max price) update results | ✅ |
| Reset filters button works | ✅ |
| Empty state when filters exclude all offers | ✅ |
| Offer card link → route detail page | ✅ |
| Route detail shows fare context, history placeholder, quick links | ✅ |
| Prev/Next day navigation on detail page | ✅ |
| Calendar grid renders days with status rings/badges | ✅ |
| Month navigation (prev/next) works | ✅ |
| Calendar day link → route detail for that date | ✅ |
| Insights page shows trend cards, low-fare count, best sample | ✅ |
| Insights quick links navigate correctly | ✅ |
| Recent searches persist in localStorage, appear on home | ✅ |
| Recent searches empty state shows when none | ✅ |
| Design page accessible, noindex, not in nav | ✅ |

## Known Limitations (Intentional)

- **History/Trend charts** — Placeholder text only; chart library not added (Phase 4).
- **Target price alerts** — UI present but disabled ("Coming in a future phase").
- **India Airfare Index** — Conceptual area only, no calculation.
- **No live data** — All data deterministic, labeled "Demo data".
- **No booking flow** — No checkout, payment, or confirmation.
- **No authentication** — Watchlist/alerts are local to browser only.
- **No dark mode** — Light theme only per design system.

## Files Touched (Phase 3 Additions)

```
src/
├── domain/airfare/types.ts
├── server/mock/airfare-data.ts
├── server/services/airfare-service.ts
├── lib/dates.ts
├── lib/airfare-format.ts
├── lib/search-query.ts
├── lib/demo-storage.ts
├── lib/site.ts
├── app/page.tsx
├── app/search/page.tsx
├── app/search/loading.tsx
├── app/search/error.tsx
├── app/routes/[origin]/[destination]/[date]/page.tsx
├── app/routes/[origin]/[destination]/[date]/loading.tsx
├── app/routes/[origin]/[destination]/[date]/error.tsx
├── app/calendar/page.tsx
├── app/calendar/loading.tsx
├── app/calendar/error.tsx
├── app/insights/page.tsx
├── app/insights/loading.tsx
├── app/insights/error.tsx
├── components/search/search-form.tsx
├── components/home/fare-context-preview.tsx
├── components/home/popular-routes.tsx
├── components/home/recent-searches.tsx
├── components/airfare/fare-summary.tsx
├── components/airfare/offer-card.tsx
├── components/airfare/results-toolbar.tsx
├── components/layout/nav-items.tsx
└── components/layout/site-header.tsx
```

## Gate to Phase 4

Phase 4 (live provider integration, real historical ingestion, authentication, notifications, booking) requires explicit approval. Current demo data and service abstraction are designed to be swapped without UI changes.

## Approval

- [ ] Design system & shell preserved
- [ ] All five routes functional with deterministic demo data
- [ ] Sort/filter/calendar/navigation interactions working
- [ ] Loading/error/empty/stale states present
- [ ] No live provider, booking, or fake transactions
- [ ] README and Phase 3 report created
- [ ] `npm run check` passes

Signed: _________________ Date: _________________
