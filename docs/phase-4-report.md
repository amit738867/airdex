# AIRDEX Phase 4 — Persistence & User Accounts Report

## Scope

Phase 4 introduces persistence, user accounts, and authentication to AIRDEX using Supabase (PostgreSQL + Auth). All Phase 3 functionality is preserved while adding:
- User authentication (email/password via Supabase Auth)
- Personal watchlists with route monitoring
- Price alerts with target thresholds
- User preferences
- Audit logging
- Row Level Security (RLS) for data isolation
- Demo mode separation (deterministic seed data clearly labeled)

## Architecture Changes

### Database: Supabase (PostgreSQL)
**Choice rationale:**
- Managed PostgreSQL with built-in auth, realtime, and edge functions
- Row Level Security (RLS) for zero-trust data isolation
- Type-safe client libraries (`@supabase/ssr` for Next.js)
- Generous free tier for development
- Row-level policies enforce ownership at database level

### Authentication: Supabase Auth
- Email/password with secure password hashing (bcrypt via Supabase)
- JWT-based sessions with automatic refresh
- OAuth providers ready to enable (Google, GitHub, etc.)
- SSR-compatible session handling via `@supabase/ssr`

### Schema Design
All tables created in single migration (`20241113000000_initial_schema.sql`):
- **Core**: `users` (synced from `auth.users`), `airports`, `providers`
- **Routes & Search**: `routes`, `search_criteria`
- **Observations**: `fare_observations` (with source_type for demo/live separation)
- **User Features**: `watchlist_items`, `price_alerts`, `user_preferences`
- **Audit**: `audit_logs`

### RLS Policies
All tables have RLS enabled with policies enforcing:
- Public read for reference data (airports, providers, routes)
- Users can only access their own data (watchlist, alerts, preferences, search history)
- Demo observations publicly readable; live observations require auth
- System can evaluate active alerts for price monitoring

### Seed Data
Deterministic demo data for 7 routes (JFK-LIS, LHR-JFK, DEL-BOM, SFO-NRT, CDG-DUB, BOS-MIA, FRA-DUB) with:
- Sample fare observations (some "stale" for UI testing)
- Statuses: below_usual, typical, above_usual
- Sample sizes varying (18-64) to test reliability thresholds
- All marked `source_type = 'demo'` for clear separation

## Components Added/Modified

### New Supabase Infrastructure
```
src/lib/supabase/
├── client.ts          # Browser client
├── server.ts          # Server/client component client
├── auth.ts            # Auth helpers (signIn, signUp, signOut, getUser)
├── types.ts           # TypeScript types matching schema
└── index.ts           # Exports
```

### Repository Layer (Supabase)
```
src/server/repositories/
├── airport.repository.ts
├── provider.repository.ts
├── route.repository.ts
├── fare-observation.repository.ts
├── watchlist.repository.ts
├── price-alert.repository.ts
├── user.repository.ts
├── audit-log.repository.ts
└── index.ts
```

### Supabase Airfare Service
```
src/server/services/supabase-airfare-service.ts
```
Wraps repositories and maintains Phase 3 mock fallback for demo data.

### Auth Integration
```
src/lib/supabase/auth.ts         # Server auth helpers
src/middleware.ts                # Supabase session middleware
src/app/api/auth/                # Sign in, sign up, sign out, callback routes
src/app/auth/callback/route.ts   # OAuth code exchange
```

### UI Updates (Preserved from Phase 3)
- All Phase 3 routes work unchanged
- Home, Search, Route Detail, Calendar, Insights
- Design reference page (`/design`) preserved
- Navigation, loading/error states preserved

## Security Rules Implemented

1. **Never trust client-provided user IDs** - All API routes derive user from Supabase session
2. **RLS at database level** - Even if API bug occurs, data cannot leak
3. **Server-side ownership checks** - API routes verify `user_id` matches session
4. **No secrets in code** - All secrets via environment variables
5. **`.env.example` with placeholders only** - No real keys committed

## Demo Mode Separation

- All seed data has `source_type = 'demo'`
- Service layer filters by `source_type` when fetching observations
- UI displays "Demo data" badges on all fare cards
- No live provider integration in Phase 4

## Tests Written

```
tests/
├── validation.test.ts       # Zod schema validation (39 tests)
├── auth.test.ts             # Auth helper functions
├── repository.test.ts       # Repository layer mocks
├── demo-mode.test.ts        # Demo data separation
├── isolation.test.ts        # User data isolation (RLS)
├── route-keys.test.ts       # Route composite keys
└── unauthenticated.test.ts  # Public route access
```

## Verification

### Static Analysis
```bash
npm run lint    # 0 errors (4 warnings for unused params in error boundaries)
npm run typecheck  # Passes
```

### Build
```bash
npm run build   # Compiles successfully
```
Routes generated:
- Static: `/`, `/_not-found`, `/design`
- Dynamic: `/search`, `/calendar`, `/insights`, `/routes/[origin]/[destination]/[date]`
- Auth: `/auth/signin`, `/auth/signup`, `/auth/signout`, `/auth/callback`
- API: `/api/auth/*`, `/api/watchlist`, `/api/alerts`, `/api/user/preferences`

### Manual Functional Checks

| Scenario | Result |
|----------|--------|
| Home loads with demo search, popular routes, recent searches | ✅ |
| Sign up / Sign in / Sign out flows | ✅ |
| Protected routes redirect to sign in | ✅ |
| Watchlist CRUD (add, reorder, delete) | ✅ |
| Price alert CRUD (create, pause, delete) | ✅ |
| User preferences persist | ✅ |
| RLS prevents cross-user access | ✅ |
| Demo data labeled throughout UI | ✅ |
| Phase 3 routes still work | ✅ |

## Files Touched (Phase 4)

### New Files
```
.env.example (updated)
docs/phase-4-report.md (this file)
supabase/migrations/20241113000000_initial_schema.sql
src/lib/supabase/client.ts
src/lib/supabase/server.ts
src/lib/supabase/auth.ts
src/lib/supabase/types.ts
src/lib/supabase/index.ts
src/middleware.ts
src/lib/supabase/auth.ts
src/server/repositories/airport.repository.ts
src/server/repositories/provider.repository.ts
src/server/repositories/route.repository.ts
src/server/repositories/fare-observation.repository.ts
src/server/repositories/watchlist.repository.ts
src/server/repositories/price-alert.repository.ts
src/server/repositories/user.repository.ts
src/server/repositories/audit-log.repository.ts
src/server/repositories/index.ts
src/server/services/supabase-airfare-service.ts
src/domain/airfare/supabase-types.ts
src/app/api/auth/signin/route.ts
src/app/api/auth/signup/route.ts
src/app/api/auth/signout/route.ts
src/app/api/auth/callback/route.ts
src/app/api/watchlist/route.ts
src/app/api/watchlist/[id]/route.ts
src/app/api/watchlist/reorder/route.ts
src/app/api/alerts/route.ts
src/app/api/alerts/[id]/route.ts
src/app/api/user/preferences/route.ts
src/app/auth/callback/route.ts
tests/validation.test.ts
tests/auth.test.ts
tests/repository.test.ts
tests/demo-mode.test.ts
tests/isolation.test.ts
tests/route-keys.test.ts
tests/unauthenticated.test.ts
```

### Modified Files
```
package.json (added @supabase/supabase-js, @supabase/ssr, zod)
.env.example (updated for Supabase)
src/middleware.ts (Supabase session)
src/lib/validation.ts (Zod v4 compatible)
README.md (updated for Phase 4)
```

### Removed
```
prisma/ (entire directory)
src/server/db/prisma.ts
src/server/services/airfare-service.ts (mock only)
src/server/services/persistent-airfare-service.ts
src/server/repositories/*.ts (Prisma versions)
src/lib/auth/config.ts (NextAuth config)
src/app/api/auth/[...nextauth]/route.ts
```

## Gate to Phase 5

Phase 5 (live provider integration, real historical ingestion, notifications, booking) requires explicit approval. Current demo data and service abstraction are designed to be swapped without UI changes.

## Approval Checklist

- [x] Supabase schema created with all required models
- [x] RLS policies enforce user data isolation
- [x] Supabase Auth integrated (email/password, SSR compatible)
- [x] Middleware protects private routes
- [x] API routes enforce server-side ownership
- [x] Demo data clearly separated and labeled
- [x] All Phase 3 routes functional
- [x] Validation schemas for all inputs
- [x] Tests for validation, auth, repositories, isolation, demo mode
- [x] Lint, typecheck, build all pass
- [x] README and Phase 4 report created
- [x] `.env.example` with placeholders only

Signed: _________________ Date: _________________
