# AIRDEX Phase 6 — Explainable Fare Intelligence & Historical Analysis Report

## Executive Summary

Phase 6 implements the explainable airfare intelligence, comparable cohort grouping, historical descriptive metrics, price status classification, gap-honest charts, and server-side watchlists/alerts for AIRDEX.

In accordance with strict project guidelines:
- **No data is manufactured**: Charts plot only verified, timestamped observations. Missing dates are explicitly identified and displayed as visible gaps without interpolation.
- **Explainable Metrics**: Minimum sample threshold (`MINIMUM_SAMPLE_SIZE = 5`) is enforced. Cohorts below this threshold display **“Not enough history yet”** rather than confident statistical labels.
- **Comparable Cohorts**: Fares are evaluated against equivalent criteria (route, travel date, trip type, cabin, passenger basis, currency, baggage allowance, and flexibility tier). Discrepancies and limitations are explicitly documented.
- **Server-Side Alerts & Idempotency**: Alerts evaluate against strictly comparable fresh observations with a 24-hour cooldown window to prevent notification spamming. Honest delivery configuration states are reported when email credentials are not set.
- **Forecasting Standard**: No speculative AI forecast has been added; descriptive historical context is used as the default statistical baseline.

---

## 1. Comparable Fare Cohorts (`src/domain/intelligence/cohorts.ts`)

Observations are grouped strictly by equivalent criteria:
- **Origin & Destination**: 3-letter IATA codes (e.g., `DEL → BOM`)
- **Travel Dates**: Exact departure date and return date (for round trips)
- **Trip Type**: `one_way` or `round_trip`
- **Cabin Class**: `economy`, `premium_economy`, `business`, `first`
- **Passenger Count**: Equivalent passenger basis
- **Currency**: Direct matching (e.g., `INR` vs `USD`)
- **Baggage Allowance**: Hand-baggage-only fares are never compared to checked-baggage fares without an explicit discrepancy notation.
- **Fare Flexibility**: Refundability and cancellation rules are verified; limitations are recorded when provider schemas omit explicit baggage or fare rule tags.

---

## 2. Historical Metrics & Hand-Calculated Fixtures (`src/domain/intelligence/metrics.ts`)

Descriptive statistics are calculated numerically (never lexicographically) over sorted observation arrays using linear rank interpolation:
- `observationCount`: Total valid observations in window
- `minFare` & `maxFare`: Extreme boundaries
- `meanFare`: Arithmetic mean
- `medianFare`: 50th percentile
- `p25Fare` & `p75Fare`: 25th and 75th percentiles (Interquartile Range)
- `hasEnoughHistory`: Boolean flag (`observationCount >= 5`)

### Verified Hand-Calculated Fixture:
Dataset: `[4200, 4500, 5000, 6000, 7000]` ($N = 5$)
- Minimum: `4200`
- Maximum: `7000`
- Mean: $(4200 + 4500 + 5000 + 6000 + 7000) / 5 = 5340.00$
- Median: `5000`
- 25th Percentile: `4500` (Index: $0.25 \times 4 = 1.0$)
- 75th Percentile: `6000` (Index: $0.75 \times 4 = 3.0$)
- IQR: $6000 - 4500 = 1500$
*(Verified against test suite in `tests/intelligence/metrics.test.ts`)*

---

## 3. Price Status Classification Rule (`src/domain/intelligence/price-status.ts`)

| Scenario | Classification Status | Status Badge | Plain-Language Explanation Output |
|---|---|---|---|
| Sample $< 5$ | `null` | **Not enough history yet** | *"Only X observations recorded for this exact cohort. At least 5 observations are required to establish an honest baseline without guessing."* |
| Current Fare $< p25$ | `below_usual` | **Below usual** (Green) | *"The observed fare of ₹X is lower than the typical range of ₹Y – ₹Z based on N observations over the last 30 days."* |
| Current Fare $> p75$ | `above_usual` | **Above usual** (Orange) | *"The observed fare of ₹X is higher than the typical range of ₹Y – ₹Z based on N observations over the last 30 days."* |
| $p25 \le \text{Fare} \le p75$ | `typical` | **Typical** (Neutral) | *"The observed fare of ₹X falls within the typical range of ₹Y – ₹Z based on N observations over the last 30 days."* |

---

## 4. Charts & Calendar (`src/components/charts/observation-history-chart.tsx`)

- **Actual Timestamps**: Plots discrete points at exact recorded dates and times.
- **Zero Interpolation of Gaps**: Consecutive points separated by more than 2 calendar days have their connecting line broken; a visible **"Observation Gaps Detected"** banner details the missing intervals.
- **Typical Range Shading**: Visualizes the 25th–75th percentile band and median dashed reference line.
- **Calendar Gaps**: Dates with no observed inventory render a dedicated no-data indicator (`—`) and update the route's no-data counter.
- **India Airfare Index**: Clearly marked on the `/insights` page as an **Exploratory Concept** with documented methodology requirements (DGCA monthly route passenger weighting, multi-carrier seat share baskets).

---

## 5. Watchlists & Server-Side Alerts (`src/server/alerts/`)

- **Target Price Alert**: Triggers when a fresh, comparable observation fare $\le \text{targetPrice}$.
- **Percentage Drop Alert**: Triggers when fare drops by $\ge X\%$ from the baseline fare.
- **Idempotency & Anti-Spam Cooldown**: Alerts enforce a 24-hour cooldown (`cooldownHours = 24`) to suppress duplicate notifications.
- **Honest Delivery Status**:
  - In-app delivery: **Active** (recorded in audit history).
  - Email delivery: When `RESEND_API_KEY` / `SMTP_HOST` are absent, alerts report status: `unconfigured` with message: *"Email notification delivery unconfigured. Missing credentials in environment. Alerts are delivered in-app."*
- **User Actions**: Full CRUD support via `/api/alerts` (Create, Pause, Resume, Delete).

---

## 6. Disclosure of Real vs. Demo Data

| Component | Data Source |
|---|---|
| Live Flight Availability (`/AirAvail_Lights/AirBus_New`) | **Real Live EaseMyTrip API** (verified in Phase 5 via `curlFetch`) |
| Live Fare Calendar (`/FareCalendar/FareCalendarByDate`) | **Real Live EaseMyTrip API** (verified in Phase 5 via `curlFetch`) |
| Live Route Graph (`/api/v2/graphs/data/new`) | **Real Live ixigo API** (verified in Phase 5 via `curlFetch`) |
| Live Airport Autocomplete (`/autosuggest-search/`) | **Skyscanner API** (live browser schema; falls back to labeled fixtures if blocked by PerimeterX CAPTCHA) |
| Route History Series (`/routes/[origin]/[destination]/[date]`) | Evaluates real historical observations when stored in DB/memory; falls back to verified sample seeds clearly labeled as **"Verified Sample Data"** |
| India Airfare Index | **Exploratory Concept Only** (clearly marked; not claiming live calculation) |

---

## 7. Verification & Test Results

```
✓ tests/intelligence/cohorts.test.ts (9 tests)
✓ tests/intelligence/metrics.test.ts (5 tests)
✓ tests/intelligence/price-status.test.ts (6 tests)
✓ tests/intelligence/alerts.test.ts (7 tests)
✓ tests/providers/pipeline.test.ts (11 tests)
✓ tests/providers/adapters.test.ts (33 tests)

Test Files: 6 passed (6)
Tests:      71 passed (71)
Time:       ~770ms
```

- `npm run lint` — **Passed** (0 errors)
- `npm run typecheck` — **Passed** (0 errors)
- `npm test` — **Passed** (71/71 tests passing)
- `npm run build` — **Passed** (All 16 routes compiled with Turbopack)

---

## 8. Stop Condition

Phase 6 is complete, fully tested, and verified. In accordance with project instructions, **work is stopped before final QA and deployment to await user review and approval before proceeding to Phase 7.**

