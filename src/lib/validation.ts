import { z } from 'zod';

// Airport validation
export const iataCodeSchema = z.string().length(3, 'Must be a 3-letter IATA code').toUpperCase();
export const icaoCodeSchema = z.string().length(4, 'Must be a 4-letter ICAO code').toUpperCase().optional();

export const airportCreateSchema = z.object({
  iataCode: iataCodeSchema,
  icaoCode: icaoCodeSchema,
  name: z.string().min(1).max(200),
  city: z.string().min(1).max(100),
  country: z.string().length(2, 'Country must be a 2-letter code').toUpperCase(),
  timezone: z.string().min(1),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export const airportSearchSchema = z.object({
  q: z.string().min(1).max(100),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

// Provider validation
export const providerCreateSchema = z.object({
  name: z.string().min(1).max(100),
  displayName: z.string().min(1).max(200),
  baseUrl: z.string().url().optional().or(z.literal('')).optional().nullable(),
  accessMethod: z.enum(['api', 'feed', 'manual'] as const),
  authConfig: z.record(z.string(), z.unknown()).optional(),
  freshness: z.string().optional(),
  coverage: z.string().optional(),
});

export const providerHealthUpdateSchema = z.object({
  health: z.enum(['healthy', 'degraded', 'down', 'unknown'] as const),
});

// Route validation
export const routeCreateSchema = z.object({
  originId: z.string().cuid(),
  destinationId: z.string().cuid(),
  cabin: z.enum(['economy', 'premium_economy', 'business', 'first'] as const),
  tripType: z.enum(['round_trip', 'one_way'] as const),
}).refine(data => data.originId !== data.destinationId, {
  message: 'Origin and destination must be different',
  path: ['destinationId'],
});

// Fare Observation validation
export const fareObservationCreateSchema = z.object({
  routeId: z.string().cuid(),
  providerId: z.string().cuid(),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD').optional().nullable(),
  tripType: z.enum(['round_trip', 'one_way'] as const),
  passengers: z.number().int().min(1).max(9),
  cabin: z.enum(['economy', 'premium_economy', 'business', 'first'] as const),
  observedPrice: z.number().positive(),
  currency: z.string().length(3).default('USD'),
  observedAt: z.string().datetime().optional(),
  sourceType: z.enum(['demo', 'live', 'manual'] as const).default('demo'),
  collectionStatus: z.enum(['pending', 'completed', 'failed', 'partial'] as const).default('completed'),
  airlineCode: z.string().length(2).optional(),
  airlineName: z.string().max(100).optional(),
  flightNumbers: z.array(z.string()).optional(),
  departureTimes: z.array(z.string().datetime()).optional(),
  arrivalTimes: z.array(z.string().datetime()).optional(),
  durationMinutes: z.array(z.number().int().positive()).optional(),
  stops: z.array(z.number().int().min(0)).optional(),
  baggage: z.string().max(200).optional(),
  fareConditions: z.string().max(500).optional(),
  fareClass: z.string().max(10).optional(),
  sampleSize: z.number().int().min(0).optional(),
  confidenceScore: z.number().min(0).max(1).optional(),
  rawData: z.record(z.string(), z.unknown()).optional(),
  notes: z.string().max(1000).optional(),
});

export const fareObservationFiltersSchema = z.object({
  routeId: z.string().cuid().optional(),
  providerId: z.string().cuid().optional(),
  departureDateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  departureDateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sourceType: z.enum(['demo', 'live', 'manual']).optional(),
  cabin: z.enum(['economy', 'premium_economy', 'business', 'first']).optional(),
  tripType: z.enum(['round_trip', 'one_way']).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});

// Watchlist validation
export const watchlistCreateSchema = z.object({
  origin: iataCodeSchema,
  destination: iataCodeSchema,
  cabin: z.enum(['economy', 'premium_economy', 'business', 'first']).default('economy'),
  tripType: z.enum(['round_trip', 'one_way']).default('round_trip'),
  label: z.string().max(100).optional(),
}).refine(data => data.origin !== data.destination, {
  message: 'Origin and destination must be different',
  path: ['destination'],
});

export const watchlistUpdateSchema = z.object({
  label: z.string().max(100).optional(),
  notifyOnChange: z.boolean().optional(),
});

export const watchlistReorderSchema = z.object({
  routeIds: z.array(z.string().cuid()).min(1),
});

// Price Alert validation
export const priceAlertCreateSchema = z.object({
  origin: iataCodeSchema,
  destination: iataCodeSchema,
  cabin: z.enum(['economy', 'premium_economy', 'business', 'first']).default('economy'),
  tripType: z.enum(['round_trip', 'one_way']).default('round_trip'),
  targetPrice: z.number().positive(),
  currency: z.string().length(3).default('USD'),
  notificationChannels: z.array(z.enum(['email', 'push', 'in_app'])).default(['in_app']),
  notifyBelow: z.boolean().default(true),
  expiresAt: z.string().datetime().optional(),
}).refine(data => data.origin !== data.destination, {
  message: 'Origin and destination must be different',
  path: ['destination'],
});

export const priceAlertUpdateSchema = z.object({
  targetPrice: z.number().positive().optional(),
  notificationChannels: z.array(z.enum(['email', 'push', 'in_app'])).optional(),
  notifyBelow: z.boolean().optional(),
  status: z.enum(['active', 'paused', 'expired']).optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

// User Preferences validation
export const userPreferencesSchema = z.object({
  defaultCabin: z.enum(['economy', 'premium_economy', 'business', 'first']).optional(),
  defaultPassengers: z.number().int().min(1).max(9).optional(),
  defaultTripType: z.enum(['round_trip', 'one_way']).optional(),
  currency: z.string().length(3).optional(),
  timezone: z.string().optional(),
  emailNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
});

// Auth validation
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(1, 'Name is required').max(100),
});

// Search validation (from existing search-query)
export const searchCriteriaSchema = z.object({
  origin: iataCodeSchema,
  destination: iataCodeSchema,
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  returnDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  tripType: z.enum(['round_trip', 'one_way'] as const),
  passengers: z.number().int().min(1).max(9),
  cabin: z.enum(['economy', 'premium_economy', 'business', 'first'] as const),
}).refine(data => data.origin !== data.destination, {
  message: 'Origin and destination must be different',
  path: ['destination'],
});

export const searchFiltersSchema = z.object({
  sort: z.enum(['price', 'duration', 'departure'] as const).default('price'),
  maxStops: z.number().int().min(0).max(2).nullable().default(null).optional(),
  airline: z.string().length(2).toUpperCase().nullable().default(null).optional(),
  departureWindow: z.enum(['any', 'morning', 'afternoon', 'evening'] as const).default('any'),
  maxPrice: z.number().int().positive().nullable().default(null).optional(),
});

// Type exports
export type IATACode = z.infer<typeof iataCodeSchema>;
export type AirportCreate = z.infer<typeof airportCreateSchema>;
export type AirportSearch = z.infer<typeof airportSearchSchema>;
export type ProviderCreate = z.infer<typeof providerCreateSchema>;
export type ProviderHealthUpdate = z.infer<typeof providerHealthUpdateSchema>;
export type RouteCreate = z.infer<typeof routeCreateSchema>;
export type FareObservationCreate = z.infer<typeof fareObservationCreateSchema>;
export type FareObservationFilters = z.infer<typeof fareObservationFiltersSchema>;
export type WatchlistCreate = z.infer<typeof watchlistCreateSchema>;
export type WatchlistUpdate = z.infer<typeof watchlistUpdateSchema>;
export type WatchlistReorder = z.infer<typeof watchlistReorderSchema>;
export type PriceAlertCreate = z.infer<typeof priceAlertCreateSchema>;
export type PriceAlertUpdate = z.infer<typeof priceAlertUpdateSchema>;
export type UserPreferencesInput = z.infer<typeof userPreferencesSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type SearchCriteriaInput = z.infer<typeof searchCriteriaSchema>;
export type SearchFiltersInput = z.infer<typeof searchFiltersSchema>;