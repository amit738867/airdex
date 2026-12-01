# AIRDEX Product Specification

## 1. Product summary

AIRDEX is an independent, traveler-facing airfare intelligence app. It helps a traveler answer one question before booking:

> Is this fare relatively low, typical, or high for this route, season, cabin, and trip length?

AIRDEX is not a flight-search aggregator. Search is an input to the intelligence layer, not the product's end state. The durable value is trustworthy fare context, route tracking, and alerts that respect the user's actual booking threshold.

## 2. Target user

**Primary:** a planning traveler who has already found a fare, or is deciding whether to book now, and wants a credible second opinion before committing.

Characteristics:

- Flexible or semi-flexible on dates, but not an extreme deal hunter.
- Booking leisure trips across one or two airlines, often 2–6 months ahead.
- Comfortable with online booking, but skeptical of "cheap fare" claims.
- Values clarity over exhaustive inventory or loyalty-program optimization.

**Secondary:** a frequent traveler who tracks a small set of repeat routes and wants a target-price alert rather than a generic sale feed.

## 3. Core problem

Travelers see a fare but lack a trustworthy comparison. Existing flight search products optimize for showing many fares and redirecting to checkout. They rarely answer:

- Is this fare low for this specific route and time of year?
- How much data supports that claim?
- How fresh is it?
- Is the "cheap" fare actually typical once cabin, trip length, and date are considered?

Without that context, users overpay, wait too long, or distrust fare alerts.

## 4. Product principles

1. **Context before checkout.** Show the comparison before pushing a user to book.
2. **Honest coverage.** Never imply live data, broad coverage, or confidence that does not exist.
3. **Show the receipt.** Source, sample size, freshness, and limitations belong on the insight, not buried in a help page.
4. **One decision per view.** Low / typical / high, then the supporting evidence.
5. **Quiet alerts.** Alert on the user's target, not every price movement.
6. **No dark patterns.** No fabricated urgency, countdowns, or "only 2 seats left" pressure.

## 5. Primary user journeys (first release)

### J1. Search a route/date and inspect available flight options

- User enters origin, destination, departure date, optional return date, travelers, and cabin.
- User sees normalized flight options with airline, times, duration, stops, fare, and provider attribution.
- If no provider result exists, the user sees an explicit empty state with coverage limitations and a way to save the route for later.
- Acceptance: a search either returns attributed options or a clear reason why it cannot.

### J2. Open a route/date insight and compare current fare to history

- From a search result or route page, user opens the insight for that route/date.
- When historical data exists, user sees observed fare, classification (low / typical / high), typical band, sample size, freshness, source coverage, and the date window used.
- When data does not exist or is insufficient, user sees "not enough historical data" and the reason. The product must not invent a comparison.
- Acceptance: every classification exposes its evidence and last-updated time.

### J3. Compare departure dates in a fare calendar

- User views a month or multi-week grid of departure dates for one route.
- Each date displays a fare or a no-data state, with visual distinction between low, typical, high, and unknown.
- Selecting a date opens the corresponding insight or search context.
- Acceptance: color is never the only signal; values, labels, and accessible text carry the meaning.

### J4. Save a route and configure a target-price alert

- User saves a route/date window and sets a target total price, currency, and direction (at or below target).
- User confirms alert channel and sees the alert in a tracked-routes view.
- User can pause, edit, or delete the alert.
- Acceptance: an alert can only be created with a confirmed target, a valid contact channel, and a clear cadence expectation.

### J5. Understand source coverage, freshness, and limitations

- Every insight and alert surface links to a coverage explanation: which providers contributed, the observation window, sample size, known gaps, and when the data was last updated.
- The app states when a fare is illustrative, stale, partial, or unavailable.
- Acceptance: no screen implies that AIRDEX has live coverage where it does not.

## 6. MVP scope

### In scope

- Responsive public shell and design system.
- Route/date search with a provider-backed adapter result model.
- Normalized flight option cards with source attribution.
- Route/date fare insight with historical context when sufficient data exists.
- Fare calendar for a route/date window.
- Account creation and sign-in.
- Saved routes and target-price alerts.
- Scheduled ingestion and alert evaluation.
- Email notification delivery with idempotency and unsubscribe.
- Coverage and freshness disclosure surfaces.
- Operational essentials: structured logs, ingestion status, error states, rate limiting.

### Out of scope for the first release

- Booking or payment processing.
- Seat maps, baggage upsells, or ancillary pricing.
- Loyalty-program or credit-card optimization.
- Multi-city and open-jaw itineraries.
- Hotel, car, or package inventory.
- Social feeds, community fare voting, or influencer deals.
- Native mobile apps.
- Real-time price streaming or "book now" urgency mechanics.
- Predicting prices with a public accuracy claim. Initial classification is descriptive, not a forecast.
- Full international localization. Initial release is English and USD-first, with currency-aware data fields.

## 7. Success measures

- Percentage of insight views with an explicit data-quality status.
- Search-to-insight conversion.
- Saved-route creation rate.
- Alert creation completion rate.
- Alert precision: percentage of delivered alerts that meet the user's configured target.
- Notification complaint and unsubscribe rate.
- Data freshness: percentage of active routes with observations within the promised window.
- User comprehension: in usability testing, users can correctly explain why a fare was classified low/typical/high.

## 8. Risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Provider coverage is thin or inconsistent | Misleading classifications | Coverage-aware confidence, minimum sample thresholds, explicit unknown states, route-level coverage pages |
| Historical data is biased by old fare snapshots | Wrong "typical" band | Normalize by cabin, trip length, advance-purchase window, and season; retain provenance; recompute stats |
| Fare data changes quickly | Stale insight presented as current | Show observed-at and last-updated timestamps; expire observations; mark stale data |
| Provider terms restrict storage or display | Legal/product constraints | Review each provider contract before ingestion; store only permitted fields; configurable retention |
| Alerts become noisy or late | User distrust | Evaluate on ingestion completion, deduplicate, cooldown, target-based rules, clear delivery cadence |
| Classification appears authoritative | User harm | Use descriptive language, show band and sample size, avoid "buy now" claims, document limitations |
| Auth and PII scope creep | Security/compliance risk | Minimal account data, no payment data, server-only provider keys, retention policy |
| Scope expands into a full OTA | Loss of differentiation | Keep booking and ancillary flows out of MVP; optimize for the insight decision |

## 9. Release approach

- **Phase 1 (this repository state):** product/architecture documents, fresh scaffold, design tokens, accessible primitives, sticky header, minimal home shell with clearly labeled illustrative fare UI. No live data, auth, persistence, jobs, or notifications.
- **Phase 2 and later:** implement journeys in dependency order: provider adapter contract and search, historical stats and insight, fare calendar, accounts/saved routes, alert evaluation, notifications, coverage operations.

No phase should silently simulate a live provider. Demo or illustrative data must be labeled at the point of display.
