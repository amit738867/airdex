export type CabinClass =
  | "economy"
  | "premium_economy"
  | "business"
  | "first";

export type TripType = "round_trip" | "one_way";

export type FlightSort = "price" | "duration" | "departure";

export type DepartureWindow = "any" | "morning" | "afternoon" | "evening";

export type FareStatus = "below_usual" | "typical" | "above_usual";

export type DemoFreshness = "recent" | "stale" | "unavailable" | "illustrative";

export interface Airport {
  code: string;
  city: string;
  name: string;
  country: string;
}

export interface SearchCriteria {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string | null;
  tripType: TripType;
  passengers: number;
  cabin: CabinClass;
}

export interface SearchFilters {
  sort: FlightSort;
  maxStops: number | null;
  airline: string | null;
  departureWindow: DepartureWindow;
  maxPrice: number | null;
}

export interface SearchRequest {
  criteria: SearchCriteria;
  filters: SearchFilters;
}

export interface FlightLeg {
  flightNumber: string;
  departureTime: string;
  arrivalTime: string;
  departureAirport?: string;
  arrivalAirport?: string;
  arrivalDayOffset: number;
  durationMinutes: number;
  stops: number;
}

export interface FlightOffer {
  id: string;
  airlineCode: string;
  airlineName: string;
  outbound: FlightLeg;
  inbound: FlightLeg | null;
  farePerPassenger: number;
  totalFare: number;
  currency: string;
  cabin: CabinClass;
  tripType: TripType;
  passengers: number;
  baggage: string;
  fareConditions: string;
  source: string;
  observedAt: string;
  dataKind: "live" | "demo";
  durationMinutes: number;
  departureMinutes: number;
}

export interface FareHistoryPoint {
  date: string;
  fare: number | null;
}

export interface FareInsight {
  route: {
    origin: Airport;
    destination: Airport;
  };
  departureDate: string;
  returnDate: string | null;
  tripType: TripType;
  passengers: number;
  cabin: CabinClass;
  currency: string;
  observedFare: number;
  typicalLow: number;
  typicalMedian: number;
  typicalHigh: number;
  sampleSize: number;
  minimumSampleSize: number;
  windowDays: number;
  status: FareStatus | null;
  hasReliableContext: boolean;
  freshness: DemoFreshness;
  observedAt: string;
  source: string;
  dataKind: "live" | "demo";
  history: FareHistoryPoint[];
}

export interface FareCalendarDay {
  date: string;
  fare: number | null;
  status: FareStatus | null;
  hasData: boolean;
  observedAt: string | null;
}

export interface FareCalendar {
  origin: Airport;
  destination: Airport;
  month: string;
  cabin: CabinClass;
  tripType: TripType;
  passengers: number;
  typicalLow: number;
  typicalHigh: number;
  days: FareCalendarDay[];
  lowCount: number;
  noDataCount: number;
  source: string;
  dataKind: "live" | "demo";
}

export interface PopularRoute {
  origin: Airport;
  destination: Airport;
  sampleDate: string;
  sampleFare: number;
  typicalLow: number;
  typicalHigh: number;
  status: FareStatus | null;
  dataKind: "live" | "demo";
}

export interface MonthlyFarePoint {
  month: string;
  median: number;
  low: number;
  high: number;
  sampleSize: number;
}

export interface RouteInsights {
  origin: Airport;
  destination: Airport;
  cabin: CabinClass;
  month: string;
  trend: MonthlyFarePoint[];
  lowFareDays: number;
  noDataDays: number;
  lowestSampleDate: string | null;
  lowestSampleFare: number | null;
  source: string;
  dataKind: "live" | "demo";
}

export interface SearchOfferSet {
  offers: FlightOffer[];
  insight: FareInsight;
  availableAirlines: Array<{ code: string; name: string }>;
  source: string;
  dataKind: "live" | "demo";
}

export interface RouteDateRequest {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string | null;
  tripType: TripType;
  passengers: number;
  cabin: CabinClass;
  windowDays: number;
}

export interface CalendarRequest {
  origin: string;
  destination: string;
  month: string;
  tripType: TripType;
  passengers: number;
  cabin: CabinClass;
}

export interface InsightsRequest {
  origin: string;
  destination: string;
  month: string;
  cabin: CabinClass;
}
