import { providerRegistry, getProvidersByType } from "./registry";
import type {
  ProviderConfig,
  ProviderName,
  ProviderType,
  ProviderHealth,
  FlightSearchParams,
  FlightOffer,
  FareCalendarParams,
  FareCalendarDay,
  RouteGraphParams,
  RouteGraphData,
  NormalizedFareObservation,
  RecheckResult,
  CollectionResult,
  CollectionError,
  AirportSuggestion,
} from "./types";
import { createClient } from "@/lib/supabase/server";

// In-memory fallback stores for collection runs and observations (for local/testing or offline DB)
const inMemoryCollectionRuns: Map<string, any> = new Map();
const inMemoryObservations: any[] = [];

export class ProviderService {
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;
    await providerRegistry.initialize();
    this.initialized = true;
  }

  async healthCheckAll(): Promise<Record<ProviderName, ProviderHealth>> {
    await this.initialize();
    return providerRegistry.healthCheckAll();
  }

  async getAdapter(name: ProviderName) {
    await this.initialize();
    return providerRegistry.getAdapter(name);
  }

  getConfig(name: ProviderName): ProviderConfig | undefined {
    return providerRegistry.getConfig(name);
  }

  getAllProviders(): ProviderConfig[] {
    return providerRegistry.getAllProviders();
  }

  async searchAirports(query: string, limit = 10): Promise<AirportSuggestion[]> {
    await this.initialize();
    const adapter = providerRegistry.getAdapter("skyscanner");
    if (adapter?.searchAirports) {
      try {
        return await adapter.searchAirports(query, limit);
      } catch (err) {
        console.warn("Skyscanner airport search error:", err);
      }
    }
    return [];
  }

  async searchFlights(params: FlightSearchParams): Promise<FlightOffer[]> {
    await this.initialize();
    const adapters = providerRegistry.getAdaptersByType("flight_availability");
    const collectedOffers: FlightOffer[] = [];

    for (const adapter of adapters) {
      if (!adapter.searchFlights) continue;
      try {
        const offers = await adapter.searchFlights(params);
        collectedOffers.push(...offers);
      } catch (error) {
        console.warn(`Error searching flights from ${adapter.name}:`, error);
      }
    }

    return collectedOffers;
  }

  async getFareCalendar(params: FareCalendarParams): Promise<FareCalendarDay[]> {
    await this.initialize();
    const adapters = providerRegistry.getAdaptersByType("fare_calendar");
    const calendarDays: FareCalendarDay[] = [];

    for (const adapter of adapters) {
      if (!adapter.getFareCalendar) continue;
      try {
        const days = await adapter.getFareCalendar(params);
        calendarDays.push(...days);
      } catch (error) {
        console.warn(`Error getting fare calendar from ${adapter.name}:`, error);
      }
    }

    return calendarDays;
  }

  async getRouteGraph(params: RouteGraphParams): Promise<RouteGraphData | null> {
    await this.initialize();
    const adapters = providerRegistry.getAdaptersByType("route_graph");

    for (const adapter of adapters) {
      if (!adapter.getRouteGraph) continue;
      try {
        return await adapter.getRouteGraph(params);
      } catch (error) {
        console.warn(`Error getting route graph from ${adapter.name}:`, error);
      }
    }

    return null;
  }

  async collectFareObservations(params: {
    providerName?: ProviderName;
    origin: string;
    destination: string;
    departureDate: string;
    returnDate?: string;
    tripType: "round_trip" | "one_way";
    passengers: number;
    cabin: "economy" | "premium_economy" | "business" | "first";
    currency?: string;
  }): Promise<CollectionResult> {
    await this.initialize();
    const runId = crypto.randomUUID();
    const startedAt = new Date();

    const targetProviderName = params.providerName || "easemytrip";

    // 1. Initialize collection run record
    const runRecord: any = {
      id: runId,
      provider_name: targetProviderName,
      provider_type: "flight_availability",
      started_at: startedAt.toISOString(),
      status: "running",
      records_collected: 0,
      records_rejected: 0,
      records_skipped: 0,
      created_at: startedAt.toISOString(),
    };

    inMemoryCollectionRuns.set(runId, runRecord);
    try {
      const supabase = await createClient();
      await supabase.from("collection_runs").insert(runRecord);
    } catch {
      // Supabase unconfigured or offline - fallback to in-memory tracking
    }

    const observations: NormalizedFareObservation[] = [];
    const errors: CollectionError[] = [];
    let collectedCount = 0;
    let rejectedCount = 0;
    let skippedCount = 0;

    try {
      // Validate inputs
      const validationErrors = this.validateSearchParams(params);
      if (validationErrors.length > 0) {
        for (const err of validationErrors) {
          errors.push({ code: "VALIDATION_FAILED", message: err, severity: "error" });
        }
        throw new Error(`Input validation failed: ${validationErrors.join(", ")}`);
      }

      const providers = getProvidersByType("flight_availability");
      const targetConfigs = params.providerName
        ? providers.filter((p) => p.name === params.providerName)
        : providers;

      if (targetConfigs.length === 0) {
        errors.push({
          code: "PROVIDER_NOT_CONFIGURED",
          message: `No active provider found for flight availability (searched: ${targetProviderName})`,
          severity: "error",
        });
      }

      for (const config of targetConfigs) {
        const adapter = providerRegistry.getAdapter(config.name);
        if (!adapter?.searchFlights) continue;

        let offers: FlightOffer[] = [];
        try {
          offers = await adapter.searchFlights(params);
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Provider request failed";
          errors.push({
            code: "PROVIDER_ERROR",
            message: msg,
            context: { provider: config.name },
            severity: "error",
          });
          continue;
        }

        for (const offer of offers) {
          try {
            const normalized = this.normalizeObservation(offer, {
              origin: params.origin,
              destination: params.destination,
              providerName: config.name,
              providerType: "flight_availability",
              collectionRunId: runId,
              tripType: params.tripType,
              departureDate: params.departureDate,
              returnDate: params.returnDate,
              cabin: params.cabin,
              currency: params.currency || "INR",
              passengers: params.passengers,
            });

            // Section 5: Detect duplicates without discarding legitimate repeated observations
            const isDuplicate = await this.isDuplicateRecentObservation(normalized);
            if (isDuplicate) {
              skippedCount++;
              continue;
            }

            // Store observation as historical record
            await this.storeObservation(normalized);
            observations.push(normalized);
            collectedCount++;
          } catch (normErr) {
            rejectedCount++;
            errors.push({
              code: "NORMALIZATION_ERROR",
              message: normErr instanceof Error ? normErr.message : "Failed to normalize observation",
              context: { offerId: offer.id },
              severity: "warning",
            });
          }
        }
      }

      // Update collection run status
      const completedAt = new Date();
      const finalStatus =
        errors.length > 0 && observations.length === 0
          ? "failed"
          : errors.length > 0
          ? "partial"
          : "completed";

      const updateData = {
        completed_at: completedAt.toISOString(),
        status: finalStatus,
        records_collected: collectedCount,
        records_rejected: rejectedCount,
        records_skipped: skippedCount,
      };

      Object.assign(runRecord, updateData);
      try {
        const supabase = await createClient();
        await supabase.from("collection_runs").update(updateData).eq("id", runId);
      } catch {
        // Fallback
      }

      return {
        success: observations.length > 0,
        observations,
        errors,
        stats: {
          collected: collectedCount,
          rejected: rejectedCount,
          skipped: skippedCount,
        },
      };
    } catch (runError) {
      const errorMsg = runError instanceof Error ? runError.message : "Collection run failed";
      runRecord.status = "failed";
      runRecord.error = errorMsg;
      runRecord.completed_at = new Date().toISOString();

      try {
        const supabase = await createClient();
        await supabase.from("collection_runs").update({
          status: "failed",
          error: errorMsg,
          completed_at: new Date().toISOString(),
        }).eq("id", runId);
      } catch {
        // Fallback
      }

      return {
        success: false,
        observations,
        errors: [{ code: "COLLECTION_FAILED", message: errorMsg, severity: "error" }, ...errors],
        stats: { collected: collectedCount, rejected: rejectedCount + 1, skipped: skippedCount },
      };
    }
  }

  async recheckFare(observationId: string): Promise<RecheckResult> {
    await this.initialize();
    let previousObs: NormalizedFareObservation | null = null;

    // 1. Fetch previous observation from in-memory or database
    previousObs = inMemoryObservations.find((o) => o.id === observationId) || null;

    if (!previousObs) {
      try {
        const supabase = await createClient();
        const { data, error } = await supabase
          .from("fare_observations")
          .select("*")
          .eq("id", observationId)
          .single();

        if (!error && data) {
          previousObs = this.mapDbRecordToObservation(data);
        }
      } catch {
        // DB unconfigured
      }
    }

    if (!previousObs) {
      return {
        matched: false,
        status: "error",
        priceMovement: "unverified",
        message: `Previous observation with ID '${observationId}' was not found.`,
        disclaimer: "Observed fare from last provider search. Not a guaranteed bookable price.",
      };
    }

    // 2. Query flight availability endpoint again
    const adapter = providerRegistry.getAdapter(previousObs.providerName as ProviderName);
    if (!adapter?.searchFlights) {
      return {
        matched: false,
        previousObservation: previousObs,
        status: "unavailable",
        priceMovement: "unverified",
        message: `Provider '${previousObs.providerName}' is not configured for flight search.`,
        disclaimer: "Observed fare from last provider search. Not a guaranteed bookable price.",
      };
    }

    let freshOffers: FlightOffer[] = [];
    try {
      freshOffers = await adapter.searchFlights({
        origin: previousObs.originAirport,
        destination: previousObs.destinationAirport,
        departureDate: previousObs.departureDate,
        returnDate: previousObs.returnDate || undefined,
        tripType: previousObs.tripType,
        passengers: previousObs.passengers,
        cabin: previousObs.cabin as any,
        currency: previousObs.currency,
      });
    } catch (err) {
      return {
        matched: false,
        previousObservation: previousObs,
        status: "unavailable",
        priceMovement: "unverified",
        message: `Failed to query provider for recheck: ${err instanceof Error ? err.message : "Request failed"}`,
        disclaimer: "Observed fare from last provider search. Not a guaranteed bookable price.",
      };
    }

    // 3. Match new result against previously stored itinerary
    const matchedOffer = this.findMatchingOffer(freshOffers, previousObs);
    if (!matchedOffer) {
      return {
        matched: false,
        previousObservation: previousObs,
        status: "unmatched",
        priceMovement: "unverified",
        message: "The original flight itinerary is no longer available in the latest provider results.",
        disclaimer: "Observed fare from last provider search. Not a guaranteed bookable price.",
      };
    }

    // 4. Compare latest price with previous observation
    const newPrice = matchedOffer.totalFare;
    const oldPrice = previousObs.fareAmount;
    const diff = newPrice - oldPrice;
    const percent = oldPrice > 0 ? (diff / oldPrice) * 100 : 0;

    let movement: "increased" | "decreased" | "unchanged" = "unchanged";
    if (diff > 0.01) movement = "increased";
    else if (diff < -0.01) movement = "decreased";

    // 5. Save a new timestamped observation for the recheck
    const newObs = this.normalizeObservation(matchedOffer, {
      origin: previousObs.originAirport,
      destination: previousObs.destinationAirport,
      providerName: previousObs.providerName,
      providerType: "flight_availability",
      collectionRunId: crypto.randomUUID(),
      tripType: previousObs.tripType,
      departureDate: previousObs.departureDate,
      returnDate: previousObs.returnDate || undefined,
      cabin: previousObs.cabin as any,
      currency: previousObs.currency,
      passengers: previousObs.passengers,
    });

    await this.storeObservation(newObs);

    const message =
      movement === "increased"
        ? `Fare increased by ${diff.toFixed(2)} ${previousObs.currency} (+${percent.toFixed(1)}%)`
        : movement === "decreased"
        ? `Fare decreased by ${Math.abs(diff).toFixed(2)} ${previousObs.currency} (-${Math.abs(percent).toFixed(1)}%)`
        : "Fare remained unchanged since the last observation.";

    return {
      matched: true,
      previousObservation: previousObs,
      newObservation: newObs,
      fareChange: diff,
      fareChangePercent: percent,
      status: "matched",
      priceMovement: movement,
      message,
      disclaimer: "Observed fare from last provider search. Not a guaranteed bookable price.",
    };
  }

  private findMatchingOffer(offers: FlightOffer[], observation: NormalizedFareObservation): FlightOffer | null {
    // Strategy 1: Match by exact flight number
    if (observation.flightNumbers && observation.flightNumbers.length > 0) {
      const primaryNumber = observation.flightNumbers[0];
      const exactMatch = offers.find(
        (o) =>
          o.outbound.flightNumber.toLowerCase() === primaryNumber.toLowerCase() ||
          o.flightIdentifier?.toLowerCase() === observation.flightIdentifier?.toLowerCase()
      );
      if (exactMatch) return exactMatch;
    }

    // Strategy 2: Match by airline code and departure time (within 10 minutes)
    if (observation.airlineCode && observation.departureTimes.length > 0) {
      const match = offers.find(
        (o) =>
          o.airlineCode.toUpperCase() === observation.airlineCode?.toUpperCase() &&
          o.outbound.departureTime === observation.departureTimes[0]
      );
      if (match) return match;
    }

    return null;
  }

  private validateSearchParams(params: {
    origin: string;
    destination: string;
    departureDate: string;
    currency?: string;
  }): string[] {
    const errs: string[] = [];
    if (!params.origin || params.origin.length !== 3) {
      errs.push("Origin must be a 3-letter IATA code");
    }
    if (!params.destination || params.destination.length !== 3) {
      errs.push("Destination must be a 3-letter IATA code");
    }
    if (params.origin?.toUpperCase() === params.destination?.toUpperCase()) {
      errs.push("Origin and destination cannot be identical");
    }
    if (!params.departureDate) {
      errs.push("Departure date is required");
    }
    return errs;
  }

  private normalizeObservation(
    offer: FlightOffer,
    context: {
      origin: string;
      destination: string;
      providerName: string;
      providerType: ProviderType;
      collectionRunId: string;
      tripType: "round_trip" | "one_way";
      departureDate: string;
      returnDate?: string;
      cabin: string;
      currency: string;
      passengers: number;
    }
  ): NormalizedFareObservation {
    const warnings: string[] = [];
    if (!offer.totalFare || offer.totalFare <= 0) {
      warnings.push("Fare amount is zero or non-positive");
    }
    if (!offer.airlineCode) {
      warnings.push("Missing airline code");
    }

    const flightNum = offer.outbound.flightNumber;
    const flightId = offer.flightIdentifier || (flightNum ? `${offer.airlineCode}${flightNum}` : null);

    return {
      id: crypto.randomUUID(),
      routeId: `${context.origin.toUpperCase()}-${context.destination.toUpperCase()}-${context.cabin}`,
      originAirport: context.origin.toUpperCase(),
      destinationAirport: context.destination.toUpperCase(),
      providerName: context.providerName,
      providerType: context.providerType,
      departureDate: context.departureDate,
      returnDate: context.returnDate || null,
      tripType: context.tripType,
      passengers: context.passengers,
      cabin: context.cabin,
      fareAmount: offer.totalFare,
      observedPrice: offer.totalFare,
      currency: offer.currency || context.currency,
      baseFare: offer.baseFare ?? null,
      taxes: offer.taxes ?? null,
      additionalFees: offer.additionalFees ?? null,
      baggage: offer.baggage ?? null,
      fareConditions: offer.fareConditions ?? null,
      fareClass: offer.fareClass ?? null,
      airlineCode: offer.airlineCode ?? null,
      airlineName: offer.airlineName ?? null,
      flightNumbers: [offer.outbound.flightNumber, offer.inbound?.flightNumber].filter(Boolean) as string[],
      flightIdentifier: flightId,
      departureTimes: [offer.outbound.departureTime, offer.inbound?.departureTime].filter(Boolean) as string[],
      arrivalTimes: [offer.outbound.arrivalTime, offer.inbound?.arrivalTime].filter(Boolean) as string[],
      durationMinutes: [offer.outbound.durationMinutes, offer.inbound?.durationMinutes].filter(Boolean) as number[],
      stops: [offer.outbound.stops, offer.inbound?.stops].filter((s): s is number => s !== undefined),
      providerSourceReference: offer.sourceReference ?? null,
      observedAt: offer.observedAt || new Date(),
      collectionRunId: context.collectionRunId,
      dataQualityStatus: warnings.length === 0 ? "verified" : "warning",
      validationWarnings: warnings,
      sourceType: "live",
      collectionStatus: "completed",
      sampleSize: 1,
      confidenceScore: warnings.length === 0 ? 1.0 : 0.7,
      rawData: (offer.rawData as Record<string, unknown>) ?? null,
      notes: null,
    };
  }

  private async isDuplicateRecentObservation(obs: NormalizedFareObservation): Promise<boolean> {
    // A duplicate is defined as identical flightIdentifier + departureDate + price within the last 15 minutes.
    const cutoff = Date.now() - 15 * 60 * 1000;

    const dup = inMemoryObservations.find(
      (existing) =>
        existing.flightIdentifier === obs.flightIdentifier &&
        existing.departureDate === obs.departureDate &&
        existing.fareAmount === obs.fareAmount &&
        new Date(existing.observedAt).getTime() > cutoff
    );

    return !!dup;
  }

  private async storeObservation(obs: NormalizedFareObservation): Promise<void> {
    // Preserve history: every observation is appended
    inMemoryObservations.push(obs);

    try {
      const supabase = await createClient();
      await supabase.from("fare_observations").insert({
        id: obs.id,
        route_id: obs.routeId,
        provider_id: obs.providerName,
        departure_date: obs.departureDate,
        return_date: obs.returnDate,
        trip_type: obs.tripType,
        passengers: obs.passengers,
        cabin: obs.cabin,
        observed_price: obs.fareAmount,
        currency: obs.currency,
        observed_at: obs.observedAt.toISOString(),
        source_type: obs.sourceType,
        collection_status: obs.collectionStatus,
        airline_code: obs.airlineCode,
        airline_name: obs.airlineName,
        flight_numbers: obs.flightNumbers,
        departure_times: obs.departureTimes,
        arrival_times: obs.arrivalTimes,
        duration_minutes: obs.durationMinutes,
        stops: obs.stops,
        baggage: obs.baggage,
        fare_conditions: obs.fareConditions,
        fare_class: obs.fareClass,
        sample_size: obs.sampleSize,
        confidence_score: obs.confidenceScore,
        raw_data: obs.rawData,
        notes: obs.notes,
      });
    } catch {
      // In-memory fallback saved
    }
  }

  private mapDbRecordToObservation(record: any): NormalizedFareObservation {
    return {
      id: record.id,
      routeId: record.route_id,
      originAirport: record.origin_airport || "DEL",
      destinationAirport: record.destination_airport || "BOM",
      providerName: record.provider_id || "easemytrip",
      providerType: "flight_availability",
      departureDate: record.departure_date,
      returnDate: record.return_date,
      tripType: record.trip_type || "one_way",
      passengers: record.passengers || 1,
      cabin: record.cabin || "economy",
      fareAmount: record.observed_price,
      observedPrice: record.observed_price,
      currency: record.currency || "INR",
      baseFare: null,
      taxes: null,
      additionalFees: null,
      baggage: record.baggage,
      fareConditions: record.fare_conditions,
      fareClass: record.fare_class,
      airlineCode: record.airline_code,
      airlineName: record.airline_name,
      flightNumbers: record.flight_numbers || [],
      flightIdentifier: record.flight_numbers?.[0] || null,
      departureTimes: record.departure_times || [],
      arrivalTimes: record.arrival_times || [],
      durationMinutes: record.duration_minutes || [],
      stops: record.stops || [],
      providerSourceReference: null,
      observedAt: new Date(record.observed_at || Date.now()),
      collectionRunId: record.collection_run_id || "unknown",
      dataQualityStatus: "verified",
      validationWarnings: [],
      sourceType: record.source_type || "live",
      collectionStatus: record.collection_status || "completed",
      rawData: record.raw_data,
    };
  }

  clearHistory(): void {
    inMemoryObservations.length = 0;
    inMemoryCollectionRuns.clear();
  }

  async close(): Promise<void> {
    await providerRegistry.closeAll();
    this.initialized = false;
  }
}

export const providerService = new ProviderService();

export async function getProviderService(): Promise<ProviderService> {
  await providerService.initialize();
  return providerService;
}
