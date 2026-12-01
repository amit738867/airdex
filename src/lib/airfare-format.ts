import type {
  CabinClass,
  DepartureWindow,
  FareStatus,
  FlightSort,
  TripType,
} from "@/domain/airfare/types";
import { parseIsoDate } from "@/lib/dates";

export const CABIN_LABELS: Record<CabinClass, string> = {
  economy: "Economy",
  premium_economy: "Premium economy",
  business: "Business",
  first: "First",
};

export const TRIP_TYPE_LABELS: Record<TripType, string> = {
  round_trip: "Round trip",
  one_way: "One way",
};

export const FLIGHT_SORT_LABELS: Record<FlightSort, string> = {
  price: "Lowest price",
  duration: "Shortest duration",
  departure: "Departure time",
};

export const DEPARTURE_WINDOW_LABELS: Record<DepartureWindow, string> = {
  any: "Any time",
  morning: "Morning · before 12",
  afternoon: "Afternoon · 12–17",
  evening: "Evening · after 17",
};

export const CABIN_OPTIONS = Object.entries(CABIN_LABELS).map(
  ([value, label]) => ({ value, label }),
);

export const TRIP_TYPE_OPTIONS = Object.entries(TRIP_TYPE_LABELS).map(
  ([value, label]) => ({ value, label }),
);

export const SORT_OPTIONS = Object.entries(FLIGHT_SORT_LABELS).map(
  ([value, label]) => ({ value, label }),
);

export const DEPARTURE_WINDOW_OPTIONS = Object.entries(
  DEPARTURE_WINDOW_LABELS,
).map(([value, label]) => ({ value, label }));

export const PASSENGER_OPTIONS = Array.from({ length: 9 }, (_, index) => ({
  value: String(index + 1),
  label: `${index + 1} ${index === 0 ? "passenger" : "passengers"}`,
}));

export const STOPS_OPTIONS = [
  { value: "any", label: "Any number of stops" },
  { value: "0", label: "Nonstop only" },
  { value: "1", label: "1 stop or fewer" },
  { value: "2", label: "2 stops or fewer" },
] as const;

export const FARE_STATUS_LABELS: Record<FareStatus, string> = {
  below_usual: "Below usual",
  typical: "Typical",
  above_usual: "Above usual",
};

export const FARE_STATUS_DESCRIPTIONS: Record<FareStatus, string> = {
  below_usual: "The observed live fare sits below the median market baseline.",
  typical: "The observed live fare sits inside the normal historical band.",
  above_usual: "The observed live fare sits above the median market baseline.",
};

export const FARE_STATUS_BADGE_VARIANT: Record<
  FareStatus,
  "success" | "neutral" | "warning"
> = {
  below_usual: "success",
  typical: "neutral",
  above_usual: "warning",
};

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatCurrency(value: number, currency: string = "INR"): string {
  if (currency.toUpperCase() === "USD") {
    return usd.format(value);
  }
  return inr.format(value);
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0 ? `${hours}h` : `${hours}h ${remainder}m`;
}

export function formatClock(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function formatObservedAt(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(new Date(value));
}

export function formatSampleDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(parseIsoDate(value));
}
