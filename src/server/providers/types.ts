import type { CabinClass, TripType } from "@/domain/airfare/types";

export type ProviderName = "skyscanner" | "easemytrip" | "ixigo";

export type ProviderType = "autosuggest" | "flight_availability" | "fare_calendar" | "route_graph";

export interface ProviderConfig {
  name: ProviderName;
  displayName: string;
  baseUrl: string;
  accessMethod: "api" | "feed" | "manual";
  authConfig?: Record<string, unknown>;
  headers?: Record<string, string>;
  rateLimit?: {
    requestsPerMinute: number;
    requestsPerDay: number;
  };
  enabled: boolean;
  supportedTypes: ProviderType[];
  supportedCabins: CabinClass[];
  supportedTripTypes: TripType[];
  supportedCurrencies: string[];
}

export interface CollectionRun {
  id: string;
  providerName: ProviderName;
  providerType: ProviderType;
  startedAt: Date;
  completedAt?: Date;
  status: "pending" | "running" | "completed" | "failed" | "partial";
  recordsCollected: number;
  recordsRejected: number;
  recordsSkipped: number;
  error?: string;
  metadata?: Record<string, unknown>;
}

export interface ProviderAdapter {
  readonly name: ProviderName;
  readonly supportedTypes: ProviderType[];
  
  initialize(): Promise<void>;
  healthCheck(): Promise<ProviderHealth>;
  
  searchAirports?(query: string, limit?: number): Promise<AirportSuggestion[]>;
  searchFlights?(params: FlightSearchParams): Promise<FlightOffer[]>;
  getFareCalendar?(params: FareCalendarParams): Promise<FareCalendarDay[]>;
  getRouteGraph?(params: RouteGraphParams): Promise<RouteGraphData>;
  
  close(): Promise<void>;
}

export interface ProviderHealth {
  healthy: boolean;
  latencyMs?: number;
  lastChecked: Date;
  error?: string;
  status?: "live" | "mock" | "unverified" | "unavailable";
  rateLimitRemaining?: {
    minute: number;
    day: number;
  };
}

export interface AirportSuggestion {
  code: string;
  name: string;
  city: string;
  country: string;
  iataCode: string;
  type: "airport" | "city";
  source?: string;
}

export interface FlightSearchParams {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  tripType: "round_trip" | "one_way";
  passengers: number;
  cabin: "economy" | "premium_economy" | "business" | "first";
  currency?: string;
  maxStops?: number;
  airlines?: string[];
}

export interface FlightLeg {
  flightNumber: string;
  departureTime: string;
  arrivalTime: string;
  departureAirport: string;
  arrivalAirport: string;
  durationMinutes: number;
  stops: number;
  departureDayOffset: number;
  arrivalDayOffset: number;
}

export interface FlightOffer {
  id: string;
  providerName: string;
  airlineCode: string;
  airlineName: string;
  flightIdentifier?: string | null;
  outbound: FlightLeg;
  inbound: FlightLeg | null;
  farePerPassenger: number;
  totalFare: number;
  currency: string;
  baseFare?: number | null;
  taxes?: number | null;
  additionalFees?: number | null;
  cabin: "economy" | "premium_economy" | "business" | "first";
  tripType: "round_trip" | "one_way";
  passengers: number;
  baggage?: string | null;
  fareConditions?: string | null;
  fareClass?: string | null;
  bookingUrl?: string | null;
  sourceReference?: string | null;
  observedAt: Date;
  rawData?: unknown;
}

export interface FareCalendarParams {
  origin: string;
  destination: string;
  month: string;
  cabin: "economy" | "premium_economy" | "business" | "first";
  tripType?: "round_trip" | "one_way";
  passengers?: number;
  currency?: string;
}

export interface FareCalendarDay {
  date: string;
  fare: number | null;
  currency: string;
  status?: "below_usual" | "typical" | "above_usual";
  hasData: boolean;
  sampleSize?: number;
  source?: string;
  isCalendarEstimate: true; // Explicitly marked so cannot be confused with individual flight itineraries
}

export interface RouteGraphParams {
  origin: string;
  destination: string;
  startDate: string; // YYYY-MM-DD or DDMMYYYY
  endDate: string;
  cabin: "economy" | "premium_economy" | "business" | "first";
  currency?: string;
}

export interface RouteGraphData {
  origin: string;
  destination: string;
  cabin: string;
  currency: string;
  dataPoints: RouteGraphPoint[];
  ranges?: {
    lowMax: number;
    typicalMax: number;
    highMax: number;
  };
  source: string;
  observedAt: Date;
  isRouteGraphEstimate: true; // Explicitly marked separate from flight-level offers
}

export interface RouteGraphPoint {
  date: string; // YYYY-MM-DD
  fare: number | null;
  airline?: string | null;
  airlineCode?: string | null;
  flightNumber?: string | null;
  foundAt?: Date | null;
  sampleSize?: number;
  low?: number;
  high?: number;
  median?: number;
}

export interface NormalizedFareObservation {
  id?: string;
  routeId: string;
  originAirport: string;
  destinationAirport: string;
  providerName: string;
  providerType: ProviderType;
  departureDate: string;
  returnDate?: string | null;
  tripType: "round_trip" | "one_way";
  passengers: number;
  cabin: string;
  fareAmount: number;
  observedPrice: number; // Compatibility alias
  currency: string;
  baseFare: number | null;
  taxes: number | null;
  additionalFees: number | null;
  baggage: string | null;
  fareConditions: string | null;
  fareClass: string | null;
  airlineCode: string | null;
  airlineName: string | null;
  flightNumbers: string[];
  flightIdentifier: string | null;
  departureTimes: string[];
  arrivalTimes: string[];
  durationMinutes: number[];
  stops: number[];
  providerSourceReference: string | null;
  observedAt: Date;
  collectionRunId: string;
  dataQualityStatus: "verified" | "unverified" | "incomplete" | "warning";
  validationWarnings: string[];
  sourceType: "demo" | "live" | "manual";
  collectionStatus: "pending" | "completed" | "failed" | "partial";
  sampleSize?: number;
  confidenceScore?: number;
  rawData?: Record<string, unknown> | null;
  notes?: string | null;
}

export interface RecheckResult {
  matched: boolean;
  previousObservation?: NormalizedFareObservation;
  newObservation?: NormalizedFareObservation;
  fareChange?: number;
  fareChangePercent?: number;
  status: "matched" | "unmatched" | "unavailable" | "error";
  priceMovement: "increased" | "decreased" | "unchanged" | "unverified";
  message: string;
  disclaimer: string;
}

export interface CollectionResult {
  success: boolean;
  observations: NormalizedFareObservation[];
  errors: CollectionError[];
  stats: {
    collected: number;
    rejected: number;
    skipped: number;
  };
}

export interface CollectionError {
  code: string;
  message: string;
  context?: Record<string, unknown>;
  severity: "warning" | "error";
}

export type ObservationSourceType = "demo" | "live" | "manual";
export type CollectionStatus = "pending" | "completed" | "failed" | "partial";
