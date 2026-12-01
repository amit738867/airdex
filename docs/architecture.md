# AIRDEX Architecture and Data Model

## 1. Current state

Phase 1 is a runnable Next.js App Router shell. It contains presentation, design tokens, and accessible primitives only. There is no live fare provider, database, authentication, scheduled job, or notification delivery. The fare context shown on the home page is explicitly illustrative.

The architecture below is the proposed direction for Phase 2 onward, not a description of implemented functionality.

## 2. Architectural goals

- Keep presentation, domain reasoning, provider access, persistence, scheduling, and notification delivery independent.
- Make data provenance and freshness first-class, not metadata bolted onto a fare card.
- Allow provider replacement without changing fare-classification rules or UI components.
- Make every alert decision auditable: what was observed, when, from where, and why a notification was sent.
- Prefer boring, observable infrastructure over clever abstractions.
- Keep provider secrets server-only and minimize personal data.

## 3. Stack decision

| Concern | Choice | Reason |
| --- | --- | --- |
| Framework | Next.js 16 App Router | Server rendering, route handlers, server actions, typed route conventions, strong deployment story |
| Language | TypeScript, strict mode | Domain and provider boundaries benefit from explicit types |
| UI | React 19, Tailwind CSS 4, reusable primitives | Fast iteration with local design tokens and no runtime CSS-in-JS |
| Icons | Lucide | Consistent accessible SVG icons |
| Validation | Zod (proposed) | Validate provider payloads, API inputs, and job payloads at boundaries |
| Database | PostgreSQL (proposed) | Relational route/observation/alert model, strong indexing, JSONB for raw payloads |
| ORM/migrations | Prisma or Drizzle (undecided) | Either is viable; choose after the first provider contract is confirmed |
| Jobs | Inngest or durable cron + queue (undecided) | Scheduling, retries, and run visibility are required for ingestion and alert evaluation |
| Auth | TBD | Must support email/password or magic link, session security, and account deletion |
| Email | TBD | Must support templates, bounce handling, unsubscribe, and idempotency |

No database, auth, validation, or job dependency is installed in Phase 1. The UI uses no client-side data fetching.

## 4. Layer boundaries

```
Browser
  |
  v
src/app (App Router: pages, layouts, route handlers, server actions)
  |
  v
src/server/services (use cases and authorization)
  |--------------------|--------------------|--------------------|
  v                    v                    v                    v
domain logic       provider adapters    repositories         notifications
(pure rules)       (external APIs)      (PostgreSQL)         (email/push)
                                            ^
                                            |
                                 scheduled jobs / workers
```

### `src/app`

Routing and composition only. Pages and layouts render server components and delegate data access to services. Route handlers and server actions validate input with Zod, call services, and shape serializable responses. No provider SDK calls or SQL in components.

### `src/components`

- `components/ui`: accessible primitives such as `Button`, `Input`, `Badge`, and `Card`.
- `components/layout`: sticky header and footer.
- `components/home`, later feature folders: presentation components that receive typed view models.
- Components do not import provider adapters or ORM clients.

### `src/domain` (planned)

Pure TypeScript. No React, network, database, clock, or environment access. It owns:

- Fare classification rules.
- Typical-band construction.
- Confidence/freshness evaluation.
- Currency and passenger normalization rules.
- Alert eligibility and deduplication rules.
- Invariants for route/date/cabin matching.

This layer must be unit-testable with deterministic fixtures.

### `src/server/providers` (planned)

One adapter per external source. Adapters translate provider-specific responses into a shared normalized shape. They do not write to the database, decide low/typical/high, or render UI. Each adapter exports metadata for coverage, attribution, rate limits, and data-use constraints.

### `src/server/repositories` (planned)

Persistence interfaces and implementations. Repositories own SQL/ORM queries and mapping between rows and domain records. Services never import an ORM directly.

### `src/server/jobs` (planned)

Scheduled or event-driven workflows:

- fare ingestion per provider/route cohort;
- daily statistical aggregation;
- alert evaluation after successful ingestion;
- notification dispatch and retry;
- coverage refresh and stale-source reporting.

Jobs are idempotent with explicit run keys and retry policies.

### `src/server/notifications` (planned)

Channel adapters (email first, push later). Notification templates are versioned. Delivery is idempotent, logged, and separated from alert evaluation.

### `src/lib`

Configuration, environment parsing, formatting, and framework-agnostic helpers. Provider keys must never be imported into client components.

## 5. Proposed repository structure

Current Phase 1:

```
src/
  app/
    globals.css
    layout.tsx
    page.tsx
  components/
    home/
    layout/
    ui/
  lib/
    cn.ts
    site.ts
docs/
  product-spec.md
  reference-audit.md
  architecture.md
  phase-1-report.md
```

Planned growth:

```
src/
  app/
    (marketing)/
    (app)/
      search/
      insights/[routeKey]/
      calendar/
      watchlist/
      alerts/
    api/
      providers/
      jobs/
  components/
    ui/
    layout/
    search/
    insights/
    calendar/
    alerts/
    coverage/
  domain/
    fare/
    alerts/
    coverage/
  server/
    providers/
    repositories/
    services/
    jobs/
    notifications/
    db/
  lib/
```

Keep route groups for public marketing and authenticated app surfaces. Avoid a generic `utils` dumping ground; group by concern.

## 6. Primary request flows

### Search

1. Validate origin, destination, dates, passengers, and cabin.
2. Resolve airports and build a normalized route key.
3. Ask enabled provider adapters for options within rate budgets.
4. Normalize currency, taxes, stops, durations, and observation time.
5. Deduplicate offers and attach provider attribution.
6. Persist permitted observations asynchronously or through the ingestion service.
7. Return typed options plus coverage and freshness metadata.

### Fare insight

1. Load the observed fare and its provenance.
2. Load comparable historical statistics for route, cabin, trip length, season, and advance-purchase window.
3. If sample size or freshness is insufficient, return an explicit `insufficient_data` insight.
4. Otherwise classify against the typical band and return a view model containing evidence, confidence, and limitations.
5. Never render a classification without a source/freshness payload.

### Fare calendar

1. Build the requested date window with timezone-safe dates.
2. Load cached daily fare summaries for each date.
3. Mark dates with no or stale data as `unknown` rather than interpolating silently.
4. Return accessible labels alongside color states.

### Alerts

1. User saves a tracked route with route key, date window, cabin, passengers, currency, and target amount.
2. Alert creation validates the target, contact channel, cadence, and ownership.
3. After ingestion and aggregation succeed, evaluate active alerts for affected routes.
4. Domain logic decides eligibility and deduplication.
5. Notification service sends through the chosen channel with a delivery key.
6. Record notification result and apply cooldown before the next send.

## 7. Provider adapter contract

```ts
export type ProviderId = "provider_a" | "provider_b";

export interface ProviderCoverageInfo {
  provider: ProviderId;
  attribution: string;
  supportedRegions: string[];
  maxLookaheadDays: number;
  lastSuccessfulSyncAt: Date | null;
}

export interface NormalizedFareObservation {
  provider: ProviderId;
  providerOfferId: string;
  originIata: string;
  destinationIata: string;
  departureDate: string; // ISO date, no time
  returnDate: string | null;
  cabin: "economy" | "premium_economy" | "business" | "first";
  passengers: number;
  currency: string;
  totalPrice: number;
  taxesIncluded: boolean;
  stops: number;
  durationMinutes: number;
  observedAt: Date;
  expiresAt: Date | null;
  deepLink: string | null;
}

export interface FareProvider {
  readonly id: ProviderId;
  readonly coverage: ProviderCoverageInfo;
  search(input: NormalizedSearchInput): Promise<NormalizedFareObservation[]>;
  healthCheck(): Promise<{ ok: boolean; checkedAt: Date; detail?: string }>;
}
```

Adapters must fail with typed errors (`rate_limited`, `unauthorized`, `provider_unavailable`, `invalid_response`) so the service layer can decide between degraded results and a hard failure. Raw payload retention is configurable and should be minimized.

## 8. Data model

PostgreSQL is proposed. Dates are stored as dates, timestamps as UTC, and money as integer minor units (for example cents) plus an ISO 4217 currency code. Never use floating point for money.

### `airport`

| Column | Type | Notes |
| --- | --- | --- |
| `iata` | `char(3)` PK | Uppercase IATA code |
| `name` | `text` | Display name |
| `city` | `text` | City label |
| `country_code` | `char(2)` | ISO country |
| `timezone` | `text` | IANA timezone |

### `route`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `origin_iata` | `char(3)` FK | |
| `destination_iata` | `char(3)` FK | |
| `trip_type` | `text` | `one_way` or `round_trip` |
| `cabin` | `text` | Normalized cabin |
| `created_at` | `timestamptz` | |
| unique | `(origin_iata, destination_iata, trip_type, cabin)` | Canonical route |

### `fare_observation`

One provider offer at one point in time.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `route_id` | `uuid` FK | |
| `departure_date` | `date` | |
| `return_date` | `date` nullable | |
| `passengers` | `smallint` | |
| `currency` | `char(3)` | |
| `total_price_minor` | `integer` | Total, not per passenger |
| `taxes_included` | `boolean` | |
| `stops` | `smallint` | |
| `duration_minutes` | `integer` | |
| `provider` | `text` | Adapter ID |
| `provider_offer_id` | `text` | Dedup key within provider |
| `observed_at` | `timestamptz` | |
| `expires_at` | `timestamptz` nullable | |
| `provenance` | `jsonb` | Permitted attribution/debug metadata |
| indexes | | `(route_id, departure_date, observed_at desc)`, `(provider, provider_offer_id)`, `(expires_at)` |

Retention: raw provider payloads should be short-lived (for example 30–90 days), while aggregated statistics may be retained longer. Confirm provider terms before storing or displaying any field.

### `daily_fare_stat`

Aggregated comparable history used for classification.

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `route_id` | `uuid` FK | |
| `departure_month` | `date` | First day of month or season bucket |
| `stay_length_bucket` | `smallint` | Nights: 1–3, 4–7, 8–14, 15+ |
| `advance_purchase_bucket` | `smallint` | Days before departure bucket |
| `currency` | `char(3)` | |
| `sample_size` | `integer` | |
| `p10_minor` | `integer` | |
| `p25_minor` | `integer` | Typical band lower edge |
| `p50_minor` | `integer` | Median |
| `p75_minor` | `integer` | Typical band upper edge |
| `p90_minor` | `integer` | |
| `computed_at` | `timestamptz` | |
| unique | `(route_id, departure_month, stay_length_bucket, advance_purchase_bucket, currency)` | |

### `tracked_route`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `user_id` | `uuid` FK | |
| `route_id` | `uuid` FK | |
| `label` | `text` nullable | User-facing name |
| `departure_date` | `date` nullable | Exact date or null for flexible |
| `departure_window_start` | `date` nullable | Flexible window start |
| `departure_window_end` | `date` nullable | Flexible window end |
| `return_date` | `date` nullable | |
| `passengers` | `smallint` | |
| `currency` | `char(3)` | |
| `created_at` | `timestamptz` | |
| `archived_at` | `timestamptz` nullable | |

### `price_alert`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `tracked_route_id` | `uuid` FK | |
| `target_amount_minor` | `integer` | |
| `currency` | `char(3)` | |
| `direction` | `text` | `at_or_below` initially |
| `channel` | `text` | `email` initially |
| `status` | `text` | `active`, `paused`, `triggered`, `expired` |
| `cooldown_minutes` | `integer` | Prevent repeat sends |
| `last_triggered_at` | `timestamptz` nullable | |
| `created_at` | `timestamptz` | |
| unique | `(tracked_route_id)` | One primary alert per tracked route initially |

### `notification`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `alert_id` | `uuid` FK | |
| `user_id` | `uuid` FK | |
| `channel` | `text` | |
| `template_version` | `text` | |
| `dedupe_key` | `text` unique | Idempotency |
| `status` | `text` | `queued`, `sent`, `failed`, `suppressed` |
| `sent_at` | `timestamptz` nullable | |
| `error_code` | `text` nullable | |
| `created_at` | `timestamptz` | |

### `provider_coverage`

| Column | Type | Notes |
| --- | --- | --- |
| `provider` | `text` | |
| `scope` | `text` | Global, country, airport pair, route |
| `status` | `text` | `healthy`, `degraded`, `unavailable` |
| `last_success_at` | `timestamptz` nullable | |
| `last_error_at` | `timestamptz` nullable | |
| `detail` | `jsonb` | Non-secret status detail |

### `ingestion_run`

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` PK | |
| `provider` | `text` | |
| `run_key` | `text` unique | Idempotency |
| `started_at` | `timestamptz` | |
| `finished_at` | `timestamptz` nullable | |
| `status` | `text` | |
| `records_written` | `integer` | |
| `error_code` | `text` nullable | |

Indexes should be added from real query plans after Phase 2 data shape is confirmed. Do not over-index speculation.

## 9. Classification proposal

Provisional and subject to validation:

- Match on route, trip type, cabin, passengers, stay length bucket, season/month, and advance-purchase bucket.
- `typical` = observed fare within P25–P75.
- `low` = observed fare below P25.
- `high` = observed fare above P75.
- `insufficient_data` when sample size is below a configurable threshold (for example 20 comparable observations), the window is too sparse, or the newest sufficient statistic is older than the freshness limit.
- Confidence is `low`, `medium`, or `high` based on sample size, number of independent providers, freshness, and dispersion. Confidence must be visible in the UI.
- Do not claim prediction. The first release describes the current observation relative to history.

Thresholds must live in configuration and be unit-tested, not scattered through UI code.

## 10. Scheduled jobs and notifications

Proposed jobs:

1. `ingest-active-routes`: refresh observations for tracked and popular routes within provider quotas.
2. `compute-daily-stats`: aggregate observations into comparable buckets.
3. `evaluate-alerts`: after successful aggregation, find eligible alerts and compute decisions.
4. `deliver-notifications`: send queued notifications with retries and deduplication.
5. `refresh-provider-coverage`: update coverage health and stale warnings.

Alert delivery requirements:

- One send per alert per meaningful crossing, with cooldown.
- Timezone-aware delivery windows.
- Unsubscribe and account-deletion paths.
- Bounce/complaint handling.
- Template versioning and audit trail.
- No notification without a persisted observation and evidence snapshot.

## 11. Security, privacy, and operations

- Provider keys and database credentials are server-only environment variables.
- Validate all inputs and provider payloads at boundaries.
- Rate-limit search and alert creation.
- Use parameterized queries; never interpolate provider data into SQL.
- Store minimal account data; no payment data in the MVP.
- Provide account deletion and alert unsubscribe.
- Redact provider keys and personal data from logs.
- Track ingestion success, freshness, search latency, alert eligibility, send rate, and failure rate.
- Add a coverage/status surface before enabling alerts broadly.
- Review provider terms for caching, display, attribution, and retention before production ingestion.

## 12. Open decisions

- Fare provider(s) and contractual constraints.
- PostgreSQL ORM/migration tool.
- Authentication provider and session model.
- Job runner and queue.
- Email provider and deliverability setup.
- Minimum sample and freshness thresholds.
- Currency conversion policy for users comparing across currencies.
- Whether anonymous tracking is allowed before account creation.
- Data retention duration for raw observations and provider payloads.
