# Reference Design Audit: Signalist

## 1. Scope and method

The supplied `signalist-main.zip` was extracted to `signalist-main/` and its source was inspected as a visual reference only. No Signalist code, business logic, assets, branding, or stock-market content was copied into AIRDEX. AIRDEX was created in a separate directory and repository.

I inspected the following files directly. Some large files were read partially, as noted.

### Application shell and styles

- `app/globals.css` — full
- `app/layout.tsx` — full
- `app/(root)/layout.tsx` — full
- `app/(root)/template.tsx` — full
- `app/(root)/page.tsx` — full
- `app/(root)/dashboard/page.tsx` — full
- `app/(root)/watchlist/page.tsx` — full
- `app/(root)/stocks/[symbol]/page.tsx` — full
- `app/(auth)/layout.tsx` — full
- `app/(auth)/sign-in/page.tsx` — full
- `app/(auth)/sign-up/page.tsx` — first 160 lines
- `package.json` — full
- `tsconfig.json` — full
- `next.config.ts` — full
- `components.json` — full
- `README.md` — checked; empty

### Components

- `components/Header.tsx` — full
- `components/NavItems.tsx` — full
- `components/SideNavHandle.tsx` — full
- `components/SearchInline.tsx` — full
- `components/SearchCommand.tsx` — full
- `components/AlertModal.tsx` — full
- `components/AlertsList.tsx` — full
- `components/WatchlistTable.tsx` — first 220 lines
- `components/StockHeaderActions.tsx` — full
- `components/forms/InputField.tsx` — full
- `components/forms/SelectField.tsx` — full
- `components/forms/FooterLink.tsx` — full
- `components/ui/button.tsx` — full
- `components/ui/input.tsx` — full
- `lib/utils.ts` — full
- `lib/constants.ts` — first 120 lines

Files such as `MarketNews.tsx`, `UserDropdown.tsx`, `WatchlistButton.tsx`, the Firebase/MongoDB/Inngest/Nodemailer modules, and API routes were not used as visual references and were not examined in detail.

## 2. Specific visual patterns observed

### Design tokens and global canvas

`app/globals.css` defines a light slate canvas (`#f8fafc`), near-black foreground (`#020617`), emerald primary (`#059669`), soft slate border (`#e2e8f0`), and a 1rem base radius. It adds a fixed radial background wash, Inter body text, Outfit headings at weight 900 with tight tracking, and a custom 5px scrollbar.

The same file defines reusable utilities:

- `glass-card`: near-white translucent card, 24px backdrop blur, 1px soft border, very large diffuse shadow.
- `glass-header`: sticky, top-aligned, z-index 50, translucent slate background, 16px backdrop blur, no bottom border.
- `yellow-btn`: despite the name, a black pill/rounded button with white uppercase text, wide letter spacing, 3.5rem height, emerald hover, lift, and shadow.
- `heading-large`: responsive display heading from 3rem to 7rem, weight 950, negative letter spacing.
- `hero-grid`, `heatmap-wrapper`, `sidebar-wrapper`: page-specific grid and card shells.

### Typography

`app/layout.tsx` loads Inter and Outfit through `next/font/google` and exposes them as CSS variables. Headings use Outfit with very heavy weights and tight tracking. Body copy is Inter with relaxed line height. Micro-labels repeatedly use 10–12px uppercase text with 0.2–0.5em letter spacing.

### Header and navigation

`components/Header.tsx` uses a 96px sticky translucent header (`glass-header`) with a three-part layout: wordmark at left, a centered rounded container of dot navigation, and account actions at right. It adds a subtle one-pixel bottom shadow line.

`components/NavItems.tsx` is the strongest navigation idea: each route is a small dot. The active dot scales up and turns near-black; hover/focus reveals a floating uppercase label in a white bordered chip. Motion is handled by Framer Motion with a 0.4s custom easing. The nav is visually minimal but needs an accessible text fallback, which AIRDEX adds.

`components/SideNavHandle.tsx` adds fixed, edge-mounted vertical navigation handles with large radii, icon wells, and 0.7s transitions. This is distinctive but would compete with a fare-search task, so AIRDEX does not reproduce it.

### Page rhythm and cards

`app/(root)/layout.tsx` wraps content in a 1550px max-width container with generous responsive padding and a large vertical rhythm. Cards in `app/(root)/dashboard/page.tsx` and `app/(root)/stocks/[symbol]/page.tsx` use 35–48px radii, white surfaces, slate-100 borders, deep layered shadows, and emerald accents on hover. `app/(root)/page.tsx` places a hero heading and search panel above three editorial feature columns with icon wells and numbered expectations.

`app/(root)/watchlist/page.tsx` is less visually resolved than the rest: it mixes a light marketing shell with a dark sidebar. AIRDEX avoids that inconsistency.

### Search treatment

`components/SearchInline.tsx` uses an oversized rounded search field with a dark outline on focus, large uppercase display text, a subtle gradient halo, staggered result cards, and a clear empty state. `components/SearchCommand.tsx` provides a dialog-based search with a dark translucent panel, `⌘K` cue, loader, and live-feed footer.

AIRDEX keeps the prominent search surface and clear empty/preview state, but does not copy the command palette or invent a live-feed indicator.

### Forms and actions

`components/forms/InputField.tsx` and `components/forms/SelectField.tsx` use 64px controls, large 24px radii, tiny uppercase labels, white backgrounds, and strong focus borders. `components/ui/button.tsx` and `components/ui/input.tsx` are standard shadcn-style primitives with focus rings and disabled states.

`components/AlertModal.tsx` pairs a dark, editorial dialog header with a white form body, uppercase field labels, a two-column condition/threshold layout, and a full-width black/emerald submit button. `components/AlertsList.tsx` uses compact white cards with large radius, tiny status labels, emerald condition icons, and a prominent threshold value.

AIRDEX adapts this into reusable `Button`, `Input`, `Badge`, and `Card` primitives with accessible focus states and slightly denser sizing for fare data.

### Motion and responsiveness

`app/(root)/template.tsx` performs a 1.3s direction-aware horizontal page transition. Card hovers use 0.5–0.7s ease-out transitions, lift, and border color shifts. Layouts stack search/results and dashboard/sidebar columns at large breakpoints.

AIRDEX uses the same restrained lift and color transitions but avoids full-page slide animation, especially for users who prefer reduced motion. It adds `prefers-reduced-motion` handling globally.

### Engineering conventions

The reference uses Next.js 16, React 19, TypeScript, Tailwind CSS 4, Lucide icons, and shadcn-style primitives. `components.json` confirms the `new-york` style, slate base, CSS variables, and `@/` aliases. `lib/utils.ts` provides the standard `cn` helper.

Not copied: `next.config.ts` disables TypeScript and ESLint build failures. AIRDEX intentionally keeps both checks active. The reference README is empty; AIRDEX documents setup and limitations.

## 3. Patterns reproduced in AIRDEX

- Light slate canvas with a restrained emerald primary and soft radial background wash.
- Inter for body copy and Outfit for bold, compact display headings.
- Heavy but compact headings with tight letter spacing instead of oversized marketing type.
- Sticky translucent header with a compact dot/pill navigation; active item gets a visible label, not only a hover label.
- Generous vertical spacing and a 7xl content container.
- Rounded white cards, thin slate borders, subtle lift shadows, and restrained emerald hover states.
- Small uppercase labels for metadata and form fields.
- Tall rounded inputs with clear focus rings and a disabled primary action where a feature is not ready.
- A dark card header for the fare-context preview, echoing the reference's dark alert/dialog header treatment.
- Editorial feature triads and a coverage/trust panel.
- Responsive stacking and simplified mobile navigation.

## 4. Deliberate adaptations and exclusions

- **No Signalist branding, copy, stock pages, tickers, market data, TradingView widgets, or Firebase/MongoDB/Inngest/Nodemailer logic.**
- **No dark-mode toggle.** The reference root hardcodes `className="dark"` while most page styles assume a light canvas. AIRDEX commits to a coherent light theme.
- **No side navigation handles or command palette.** Both add visual complexity without helping the fare decision.
- **No 48px radius on every card.** AIRDEX uses a 2rem card token so dense fare data remains readable.
- **No 1.3s page transitions.** Motion is limited to hover/focus transitions and honors reduced-motion preferences.
- **No claimed live feed.** The home shell labels all fare values as illustrative and states that no provider is connected.
- **Accessibility improvements.** Focus rings, semantic landmarks, visible active labels, `aria-current`, descriptive chart text, labeled form controls, and non-color status text are included from the shell.

## 5. Reference deviations that matter

The reference's visual language is strong, but several choices are intentionally not carried forward:

- Its light marketing pages and dark base HTML class are inconsistent.
- Its navigation relies on dots and hover labels, which is hard to understand without a pointer.
- Its most polished screens are market-data wrappers; AIRDEX needs a different information hierarchy around fare confidence.
- Its motion duration is long for a utility app used repeatedly.

The AIRDEX shell keeps the reference's editorial confidence, spacing, typography, and emerald/slate palette while prioritizing scanability, honesty, and accessible repeated use.
