const rawAppUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");

export const siteConfig = {
  name: "AIRDEX",
  tagline: "Independent airfare intelligence for travelers.",
  description:
    "AIRDEX helps travelers judge whether an observed airfare is low, typical, or high against trustworthy historical context.",
  url: rawAppUrl.startsWith("http") ? rawAppUrl : `https://${rawAppUrl}`,
};

export const mainNav = [
  {
    href: "/search",
    label: "Search",
    description: "Compare observed offers with filters and sort.",
  },
  {
    href: "/insights",
    label: "Insights",
    description: "Route trends, market overview, and fare benchmarks.",
  },
  {
    href: "/calendar",
    label: "Fare Calendar",
    description: "View departure date fare matrix with comparable context.",
  },
  {
    href: "/watchlist",
    label: "Watchlist & Alerts",
    description: "Track monitored flight routes and price drop notifications.",
  },
] as const;

export const secondaryNav = [
  {
    href: "/about",
    label: "Transparency & Methodology",
    description: "Learn how AIRDEX evaluates cohorts, baselines, and sample thresholds.",
  },
] as const;

export const trustPoints = [
  "Validated historical context",
  "Strict comparable cohorts",
  "Honest no-data boundaries",
] as const;

export const illustrativeFare = {
  origin: "DEL",
  originCity: "Delhi",
  destination: "BOM",
  destinationCity: "Mumbai",
  dateRange: "30 Aug – 06 Sep",
  tripType: "Round trip",
  cabin: "Economy",
  observed: 5200,
  low: 4200,
  typicalLow: 4900,
  typicalHigh: 6100,
  high: 7800,
  currency: "INR",
  contextLabel: "Typical",
  contextDetail: "Within the typical interquartile range for this route and advance window.",
} as const;
