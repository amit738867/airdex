import type {
  Airport,
  CabinClass,
  FareHistoryPoint,
  FareStatus,
  FlightLeg,
  FlightOffer,
  SearchCriteria,
  TripType,
} from "@/domain/airfare/types";
import { getAirportByCode } from "@/lib/airports";
import {
  addDaysIso,
  addMonthsIso,
  isIsoDate,
  monthKey,
  recentMonthKeys,
} from "@/lib/dates";
import { formatClock } from "@/lib/airfare-format";
import { DEMO_DEFAULT_DATE } from "@/lib/search-query";

export const DEMO_SOURCE = "AIRDEX sample provider";
export const DEMO_OBSERVED_AT = "2026-11-01T09:20:00.000Z";
export const DEMO_STALE_OBSERVED_AT = "2026-10-27T09:20:00.000Z";
export const DEMO_HISTORY_ANCHOR = "2026-11-01";
export const DEMO_MINIMUM_SAMPLE = 24;
export const DEMO_CURRENCY = "USD" as const;

export const DEMO_DISCLAIMER =
  "Sample inventory and sample history. Not a live fare, a booking, or a guarantee.";

export const CABIN_MULTIPLIERS: Record<CabinClass, number> = {
  economy: 1,
  premium_economy: 1.62,
  business: 3.1,
  first: 4.9,
};

export const DEMO_AIRLINES = [
  { code: "TP", name: "TAP Air Portugal" },
  { code: "DL", name: "Delta Air Lines" },
  { code: "UA", name: "United Airlines" },
  { code: "BA", name: "British Airways" },
  { code: "AF", name: "Air France" },
  { code: "KL", name: "KLM" },
  { code: "LH", name: "Lufthansa" },
  { code: "IB", name: "Iberia" },
  { code: "AI", name: "Air India" },
  { code: "EK", name: "Emirates" },
  { code: "QR", name: "Qatar Airways" },
  { code: "SQ", name: "Singapore Airlines" },
  { code: "QF", name: "Qantas" },
  { code: "AC", name: "Air Canada" },
] as const;

export const DEMO_STALE_ROUTE_KEYS = new Set(["BOS-MIA", "FRA-DUB"]);

export const DEMO_POPULAR_ROUTE_SEEDS = [
  {
    origin: "DEL",
    destination: "BOM",
    date: "2026-11-20",
    label: "Delhi to Mumbai",
  },
  {
    origin: "DEL",
    destination: "BLR",
    date: "2026-11-22",
    label: "Delhi to Bengaluru",
  },
  {
    origin: "BOM",
    destination: "GOI",
    date: "2026-11-25",
    label: "Mumbai to Goa",
  },
  {
    origin: "DEL",
    destination: "CCU",
    date: "2026-11-28",
    label: "Delhi to Kolkata",
  },
] as const;

interface CuratedSnapshot {
  median: number;
  observed: number;
  sampleSize: number;
}

const CURATED_SNAPSHOTS: Record<string, CuratedSnapshot> = {
  "JFK-LIS-2027-03-14-economy-1-round_trip": {
    median: 720,
    observed: 588,
    sampleSize: 64,
  },
  "LHR-JFK-2027-03-18-economy-1-round_trip": {
    median: 780,
    observed: 806,
    sampleSize: 52,
  },
  "DEL-BOM-2027-03-14-economy-1-round_trip": {
    median: 138,
    observed: 108,
    sampleSize: 47,
  },
  "SFO-NRT-2027-04-05-economy-1-round_trip": {
    median: 980,
    observed: 1210,
    sampleSize: 39,
  },
  "CDG-DUB-2027-03-21-economy-1-round_trip": {
    median: 246,
    observed: 232,
    sampleSize: 31,
  },
};

const DEPARTURE_MINUTES = [395, 470, 610, 735, 860, 1010, 1120, 1245];
const RETURN_DEPARTURE_MINUTES = [420, 545, 680, 800, 930, 1080, 1195];
const BAGGAGE_OPTIONS = [
  "1 carry-on · 1 checked bag",
  "1 carry-on · 2 checked bags",
  "1 carry-on only",
  "1 personal item · 1 carry-on",
];
const FARE_CONDITIONS = [
  "Changes allowed for a fee · non-refundable",
  "Non-refundable · seat selection extra",
  "Refundable with a fee · changes allowed",
  "Non-refundable · standard seat included",
];

export function hashString(value: string): number {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

export function seededInt(seed: string, min: number, max: number): number {
  return min + (hashString(seed) % (max - min + 1));
}

export function routeKey(origin: string, destination: string): string {
  return `${origin.toUpperCase()}-${destination.toUpperCase()}`;
}

export function insightKey(criteria: SearchCriteria): string {
  return [
    criteria.origin,
    criteria.destination,
    criteria.departureDate,
    criteria.cabin,
    criteria.passengers,
    criteria.tripType,
  ].join("-");
}

function roundToFive(value: number): number {
  return Math.max(5, Math.round(value / 5) * 5);
}

function seasonalMultiplier(date: string): number {
  const month = Number(date.slice(5, 7));
  if (month === 12) {
    return 1.16;
  }
  if (month === 7 || month === 8) {
    return 1.11;
  }
  if (month === 6 || month === 9) {
    return 1.05;
  }
  return 1;
}

function tripMultiplier(tripType: TripType): number {
  return tripType === "round_trip" ? 1.82 : 1;
}

function baseFareForRoute(
  origin: Airport,
  destination: Airport,
  criteria: SearchCriteria,
): number {
  const sameCountry = origin.country === destination.country;
  const routeSeed = routeKey(origin.code, destination.code);
  const domesticBase = seededInt(routeSeed, 95, 230);
  const internationalBase = seededInt(routeSeed, 430, 920);
  const base = sameCountry ? domesticBase : internationalBase;
  const dateVariation =
    0.93 + seededInt(`${routeSeed}-${criteria.departureDate}`, 0, 120) / 1000;

  return roundToFive(
    base *
      CABIN_MULTIPLIERS[criteria.cabin] *
      tripMultiplier(criteria.tripType) *
      criteria.passengers *
      seasonalMultiplier(criteria.departureDate) *
      dateVariation,
  );
}

export interface Snapshot {
  criteria: SearchCriteria;
  origin: Airport;
  destination: Airport;
  median: number;
  observedFare: number;
  typicalLow: number;
  typicalMedian: number;
  typicalHigh: number;
  sampleSize: number;
  status: FareStatus | null;
  hasReliableContext: boolean;
  freshness: "recent" | "stale";
  observedAt: string;
}

function isStale(criteria: SearchCriteria): boolean {
  return DEMO_STALE_ROUTE_KEYS.has(
    routeKey(criteria.origin, criteria.destination),
  );
}

export function buildSnapshot(criteria: SearchCriteria): Snapshot | null {
  const origin = getAirportByCode(criteria.origin);
  const destination = getAirportByCode(criteria.destination);

  if (!origin || !destination || !isIsoDate(criteria.departureDate)) {
    return null;
  }

  const curated = CURATED_SNAPSHOTS[insightKey(criteria)];
  const median = curated?.median ?? baseFareForRoute(origin, destination, criteria);
  const typicalLow = roundToFive(median * 0.84);
  const typicalHigh = roundToFive(median * 1.24);
  const observedFare =
    curated?.observed ??
    roundToFive(
      median *
        (0.79 +
          seededInt(
            `${insightKey(criteria)}-observed`,
            0,
            48,
          ) /
            100),
    );
  const sampleSize =
    curated?.sampleSize ??
    seededInt(`${insightKey(criteria)}-sample`, 14, 82);
  const hasReliableContext = sampleSize >= DEMO_MINIMUM_SAMPLE;
  const status: FareStatus | null = !hasReliableContext
    ? null
    : observedFare < typicalLow
      ? "below_usual"
      : observedFare > typicalHigh
        ? "above_usual"
        : "typical";
  const stale = isStale(criteria);

  return {
    criteria,
    origin,
    destination,
    median,
    observedFare,
    typicalLow,
    typicalMedian: median,
    typicalHigh,
    sampleSize,
    status,
    hasReliableContext,
    freshness: stale ? "stale" : "recent",
    observedAt: stale ? DEMO_STALE_OBSERVED_AT : DEMO_OBSERVED_AT,
  };
}

export function buildHistory(
  criteria: SearchCriteria,
  median: number,
  windowDays: number,
): FareHistoryPoint[] {
  const step =
    windowDays <= 90 ? 1 : windowDays === 180 ? 2 : 4;
  const routeSeed = routeKey(criteria.origin, criteria.destination);
  const points: FareHistoryPoint[] = [];

  for (let offset = windowDays; offset >= 0; offset -= step) {
    const date = addDaysIso(DEMO_HISTORY_ANCHOR, -offset);
    const missing =
      seededInt(`${routeSeed}-${criteria.cabin}-${offset}-missing`, 0, 100) < 9;
    const wave = Math.sin(offset / (windowDays <= 90 ? 7 : 22));
    const noise =
      seededInt(`${routeSeed}-${criteria.cabin}-${offset}-noise`, -90, 90) /
      1000;
    const fare = roundToFive(median * (1 + wave * 0.11 + noise));

    points.push({
      date,
      fare: missing ? null : fare,
    });
  }

  return points;
}

function buildLeg(
  airlineCode: string,
  index: number,
  seed: string,
  returnLeg: boolean,
): FlightLeg {
  const minutesPool = returnLeg ? RETURN_DEPARTURE_MINUTES : DEPARTURE_MINUTES;
  const departureMinutes =
    minutesPool[(hashString(seed) + index) % minutesPool.length];
  const stops = index < 2 ? 0 : index < 4 ? 1 : 1 + (index % 2);
  const domesticish = seededInt(seed, 0, 10) > 6;
  const baseDuration = domesticish
    ? seededInt(`${seed}-duration`, 95, 235)
    : seededInt(`${seed}-duration`, 360, 640);
  const durationMinutes = baseDuration + stops * (55 + (index % 3) * 20);
  const arrivalMinutes = departureMinutes + durationMinutes;

  return {
    flightNumber: `${airlineCode}${seededInt(`${seed}-${index}-flight`, 120, 989)}`,
    departureTime: formatClock(departureMinutes),
    arrivalTime: formatClock(arrivalMinutes),
    arrivalDayOffset: Math.floor(arrivalMinutes / 1440),
    durationMinutes,
    stops,
  };
}

export function buildOffers(snapshot: Snapshot): FlightOffer[] {
  const { criteria, observedFare, origin, destination } = snapshot;
  const routeSeed = routeKey(origin.code, destination.code);
  const offset = seededInt(`${routeSeed}-airline`, 0, DEMO_AIRLINES.length - 1);
  const count = 6;

  return Array.from({ length: count }, (_, index) => {
    const airline = DEMO_AIRLINES[(offset + index) % DEMO_AIRLINES.length];
    const outbound = buildLeg(
      airline.code,
      index,
      `${routeSeed}-${criteria.departureDate}-out`,
      false,
    );
    const inbound =
      criteria.tripType === "round_trip"
        ? buildLeg(
            airline.code,
            index,
            `${routeSeed}-${criteria.returnDate ?? criteria.departureDate}-back`,
            true,
          )
        : null;
    const priceFactor =
      0.97 +
      index * 0.055 +
      seededInt(`${routeSeed}-${airline.code}-price`, 0, 95) / 1000;
    const farePerPassenger = roundToFive(observedFare * priceFactor);

    return {
      id: `${routeSeed}-${criteria.departureDate}-${airline.code}-${index}`,
      airlineCode: airline.code,
      airlineName: airline.name,
      outbound,
      inbound,
      farePerPassenger,
      totalFare: farePerPassenger * criteria.passengers,
      currency: DEMO_CURRENCY,
      cabin: criteria.cabin,
      tripType: criteria.tripType,
      passengers: criteria.passengers,
      baggage: BAGGAGE_OPTIONS[index % BAGGAGE_OPTIONS.length],
      fareConditions: FARE_CONDITIONS[index % FARE_CONDITIONS.length],
      source: DEMO_SOURCE,
      observedAt: snapshot.observedAt,
      dataKind: "demo",
      durationMinutes: outbound.durationMinutes,
      departureMinutes: Number(outbound.departureTime.replace(":", "")),
    };
  });
}

export function buildTrend(
  origin: string,
  destination: string,
  cabin: CabinClass,
  month: string,
): Array<{
  month: string;
  median: number;
  low: number;
  high: number;
  sampleSize: number;
}> {
  const months = recentMonthKeys(month, 6);

  return months.map((monthKeyValue) => {
    const anchorDate = `${monthKeyValue}-15`;
    const snapshot = buildSnapshot({
      origin,
      destination,
      departureDate: anchorDate,
      returnDate: addDaysIso(anchorDate, 7),
      tripType: "round_trip",
      passengers: 1,
      cabin,
    });
    const median = snapshot?.median ?? 0;

    return {
      month: monthKeyValue,
      median,
      low: roundToFive(median * 0.84),
      high: roundToFive(median * 1.24),
      sampleSize: snapshot?.sampleSize ?? 0,
    };
  });
}

export function buildCalendarFare(
  origin: string,
  destination: string,
  date: string,
  cabin: CabinClass,
  passengers: number,
): { fare: number | null; sampleSize: number; status: FareStatus | null } {
  const seed = `${routeKey(origin, destination)}-${date}-${cabin}`;
  const noData = seededInt(`${seed}-nodata`, 0, 100) < 11;

  if (noData) {
    return { fare: null, sampleSize: 0, status: null };
  }

  const snapshot = buildSnapshot({
    origin,
    destination,
    departureDate: date,
    returnDate: addDaysIso(date, 7),
    tripType: "round_trip",
    passengers,
    cabin,
  });

  if (!snapshot) {
    return { fare: null, sampleSize: 0, status: null };
  }

  const monthBand = buildSnapshot({
    origin,
    destination,
    departureDate: `${monthKey(date)}-15`,
    returnDate: addDaysIso(`${monthKey(date)}-15`, 7),
    tripType: "round_trip",
    passengers,
    cabin,
  });

  const fare = snapshot.observedFare;
  const status =
    snapshot.hasReliableContext && monthBand
      ? fare < monthBand.typicalLow
        ? "below_usual"
        : fare > monthBand.typicalHigh
          ? "above_usual"
          : "typical"
      : null;

  return {
    fare,
    sampleSize: snapshot.sampleSize,
    status,
  };
}

export function buildCuratedPopularRoute(
  origin: string,
  destination: string,
  date: string,
): Snapshot | null {
  const originAirport = getAirportByCode(origin);
  const destinationAirport = getAirportByCode(destination);

  if (!originAirport || !destinationAirport) {
    return null;
  }

  return buildSnapshot({
    origin,
    destination,
    departureDate: date,
    returnDate: addDaysIso(date, 7),
    tripType: "round_trip",
    passengers: 1,
    cabin: "economy",
  });
}

export function monthSeries(month: string): string[] {
  return recentMonthKeys(month, 6).map((value) => `${value}-01`);
}

export function nextMonth(month: string): string {
  return addMonthsIso(month, 1);
}

export function previousMonth(month: string): string {
  return addMonthsIso(month, -1);
}
