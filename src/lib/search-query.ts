import type {
  Airport,
  CabinClass,
  DepartureWindow,
  FlightSort,
  SearchCriteria,
  SearchFilters,
  TripType,
} from "@/domain/airfare/types";
import { getAirportByCode } from "@/lib/airports";
import { isBeforeIsoDate, isIsoDate, toIsoDate } from "@/lib/dates";

export const DEMO_DEFAULT_DATE = "2026-11-20";
export const DEMO_DEFAULT_RETURN = "2026-11-27";
export const DEMO_DEFAULT_MONTH = "2026-11";

export const DEFAULT_SEARCH_FILTERS: SearchFilters = {
  sort: "price",
  maxStops: null,
  airline: null,
  departureWindow: "any",
  maxPrice: null,
};

export interface ParsedSearchQuery {
  hasSearch: boolean;
  criteria: SearchCriteria | null;
  filters: SearchFilters;
  errors: Record<string, string>;
}

export interface RouteDetailQuery {
  criteria: SearchCriteria | null;
  windowDays: number;
  errors: Record<string, string>;
}

export interface CalendarQuery {
  criteria: SearchCriteria | null;
  month: string;
  errors: Record<string, string>;
}

export interface InsightsQuery {
  origin: Airport | null;
  destination: Airport | null;
  month: string;
  cabin: CabinClass;
  hasRoute: boolean;
  errors: Record<string, string>;
}

type RawParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function parseAirport(value: string): Airport | null {
  return getAirportByCode(value);
}

function parseTripType(value: string): TripType {
  return value === "one_way" ? "one_way" : "round_trip";
}

function parseCabin(value: string): CabinClass {
  if (
    value === "premium_economy" ||
    value === "business" ||
    value === "first"
  ) {
    return value;
  }
  return "economy";
}

function parsePassengers(value: string): number {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed)) {
    return 1;
  }
  return Math.min(9, Math.max(1, parsed));
}

function parseSort(value: string): FlightSort {
  if (value === "duration" || value === "departure") {
    return value;
  }
  return "price";
}

function parseDepartureWindow(value: string): DepartureWindow {
  if (value === "morning" || value === "afternoon" || value === "evening") {
    return value;
  }
  return "any";
}

function parseStops(value: string): number | null {
  if (value === "0" || value === "1" || value === "2") {
    return Number(value);
  }
  return null;
}

function parseMaxPrice(value: string): number | null {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parseFilters(params: RawParams): SearchFilters {
  return {
    sort: parseSort(firstValue(params.sort)),
    maxStops: parseStops(firstValue(params.stops)),
    airline: firstValue(params.airline).toUpperCase() || null,
    departureWindow: parseDepartureWindow(firstValue(params.time)),
    maxPrice: parseMaxPrice(firstValue(params.maxPrice)),
  };
}

function validateCriteria(
  origin: Airport | null,
  destination: Airport | null,
  departureDate: string,
  returnDate: string,
  tripType: TripType,
  passengers: number,
  cabin: CabinClass,
): { criteria: SearchCriteria | null; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  if (!origin) {
    errors.origin = "Choose a departure airport from the list.";
  }
  if (!destination) {
    errors.destination = "Choose a destination airport from the list.";
  }
  if (origin && destination && origin.code === destination.code) {
    errors.destination = "Choose a different destination airport.";
  }
  if (!isIsoDate(departureDate)) {
    errors.departure = "Choose a valid departure date.";
  } else if (isBeforeIsoDate(departureDate, toIsoDate(new Date()))) {
    errors.departure = "Choose a departure date in the future.";
  }

  if (tripType === "round_trip") {
    if (!isIsoDate(returnDate)) {
      errors.return = "Choose a valid return date.";
    } else if (
      isIsoDate(departureDate) &&
      isBeforeIsoDate(returnDate, departureDate)
    ) {
      errors.return = "Return must be on or after departure.";
    }
  }

  if (Object.keys(errors).length > 0 || !origin || !destination) {
    return { criteria: null, errors };
  }

  return {
    criteria: {
      origin: origin.code,
      destination: destination.code,
      departureDate,
      returnDate: tripType === "one_way" ? null : returnDate,
      tripType,
      passengers,
      cabin,
    },
    errors,
  };
}

export function parseSearchQuery(params: RawParams): ParsedSearchQuery {
  const originValue = firstValue(params.origin);
  const destinationValue = firstValue(params.destination);
  const departureDate = firstValue(params.departure) || DEMO_DEFAULT_DATE;
  const returnDate = firstValue(params.return) || DEMO_DEFAULT_RETURN;
  const tripType = parseTripType(firstValue(params.trip));
  const passengers = parsePassengers(firstValue(params.passengers));
  const cabin = parseCabin(firstValue(params.cabin));
  const hasSearch = Boolean(
    originValue || destinationValue || firstValue(params.departure),
  );

  if (!hasSearch) {
    return {
      hasSearch: false,
      criteria: null,
      filters: parseFilters(params),
      errors: {},
    };
  }

  const validation = validateCriteria(
    parseAirport(originValue),
    parseAirport(destinationValue),
    departureDate,
    returnDate,
    tripType,
    passengers,
    cabin,
  );

  return {
    hasSearch: true,
    criteria: validation.criteria,
    filters: parseFilters(params),
    errors: validation.errors,
  };
}

export function parseRouteDetailQuery(
  params: RawParams,
  origin: Airport | null,
  destination: Airport | null,
  departureDate: string,
): RouteDetailQuery {
  const tripType = parseTripType(firstValue(params.trip));
  const returnDate = firstValue(params.return) || DEMO_DEFAULT_RETURN;
  const validation = validateCriteria(
    origin,
    destination,
    departureDate,
    returnDate,
    tripType,
    parsePassengers(firstValue(params.passengers)),
    parseCabin(firstValue(params.cabin)),
  );
  const windowValue = Number.parseInt(firstValue(params.window), 10);
  const windowDays = [30, 90, 180, 365].includes(windowValue)
    ? windowValue
    : 90;

  return {
    criteria: validation.criteria,
    windowDays,
    errors: validation.errors,
  };
}

export function parseCalendarQuery(params: RawParams): CalendarQuery {
  const departureDate = firstValue(params.departure) || DEMO_DEFAULT_DATE;
  const returnDate = firstValue(params.return) || DEMO_DEFAULT_RETURN;
  const tripType = parseTripType(firstValue(params.trip));
  const validation = validateCriteria(
    parseAirport(firstValue(params.origin)),
    parseAirport(firstValue(params.destination)),
    departureDate,
    returnDate,
    tripType,
    parsePassengers(firstValue(params.passengers)),
    parseCabin(firstValue(params.cabin)),
  );
  const monthValue = firstValue(params.month);

  return {
    criteria: validation.criteria,
    month: /^\d{4}-\d{2}$/.test(monthValue)
      ? `${monthValue}-01`
      : `${departureDate.slice(0, 7)}-01`,
    errors: validation.errors,
  };
}

export function parseInsightsQuery(params: RawParams): InsightsQuery {
  const origin = parseAirport(firstValue(params.origin));
  const destination = parseAirport(firstValue(params.destination));
  const hasRoute = Boolean(
    firstValue(params.origin) || firstValue(params.destination),
  );
  const errors: Record<string, string> = {};

  if (hasRoute && !origin) {
    errors.origin = "Choose a departure airport from the list.";
  }
  if (hasRoute && !destination) {
    errors.destination = "Choose a destination airport from the list.";
  }
  if (origin && destination && origin.code === destination.code) {
    errors.destination = "Choose a different destination airport.";
  }

  const monthValue = firstValue(params.month);
  const cleanMonth = /^\d{4}-\d{2}/.test(monthValue)
    ? monthValue.slice(0, 7)
    : DEMO_DEFAULT_MONTH;

  return {
    origin,
    destination,
    month: cleanMonth,
    cabin: parseCabin(firstValue(params.cabin)),
    hasRoute,
    errors,
  };
}

function appendCriteria(params: URLSearchParams, criteria: SearchCriteria) {
  params.set("origin", criteria.origin);
  params.set("destination", criteria.destination);
  params.set("departure", criteria.departureDate);
  params.set("trip", criteria.tripType);
  params.set("passengers", String(criteria.passengers));
  params.set("cabin", criteria.cabin);
  if (criteria.returnDate) {
    params.set("return", criteria.returnDate);
  }
}

export function buildSearchHref(
  criteria: SearchCriteria,
  filters: SearchFilters = DEFAULT_SEARCH_FILTERS,
): string {
  const params = new URLSearchParams();
  appendCriteria(params, criteria);
  if (filters.sort !== "price") {
    params.set("sort", filters.sort);
  }
  if (filters.maxStops !== null) {
    params.set("stops", String(filters.maxStops));
  }
  if (filters.airline) {
    params.set("airline", filters.airline);
  }
  if (filters.departureWindow !== "any") {
    params.set("time", filters.departureWindow);
  }
  if (filters.maxPrice !== null) {
    params.set("maxPrice", String(filters.maxPrice));
  }
  return `/search?${params.toString()}`;
}

export function buildRouteHref(
  criteria: SearchCriteria,
  date = criteria.departureDate,
  windowDays = 90,
): string {
  const params = new URLSearchParams();
  params.set("trip", criteria.tripType);
  params.set("passengers", String(criteria.passengers));
  params.set("cabin", criteria.cabin);
  if (criteria.returnDate) {
    params.set("return", criteria.returnDate);
  }
  if (windowDays !== 90) {
    params.set("window", String(windowDays));
  }
  return `/routes/${criteria.origin}/${criteria.destination}/${date}?${params.toString()}`;
}

export function buildCalendarHref(
  criteria: SearchCriteria,
  month: string,
): string {
  const params = new URLSearchParams();
  params.set("origin", criteria.origin);
  params.set("destination", criteria.destination);
  params.set("month", month.slice(0, 7));
  params.set("trip", criteria.tripType);
  params.set("departure", criteria.departureDate);
  params.set("passengers", String(criteria.passengers));
  params.set("cabin", criteria.cabin);
  if (criteria.returnDate) {
    params.set("return", criteria.returnDate);
  }
  return `/calendar?${params.toString()}`;
}

export function buildInsightsHref(
  criteria: SearchCriteria,
  month = criteria.departureDate,
): string {
  const params = new URLSearchParams();
  params.set("origin", criteria.origin);
  params.set("destination", criteria.destination);
  params.set("month", month.slice(0, 7));
  params.set("cabin", criteria.cabin);
  return `/insights?${params.toString()}`;
}
