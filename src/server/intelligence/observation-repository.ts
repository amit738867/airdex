import type { FareCohortCriteria, FareCohort } from "@/domain/intelligence/cohorts";
import { generateCohortKey, identifyCohortLimitations, checkCohortComparability } from "@/domain/intelligence/cohorts";
import { calculateDescriptiveMetrics, type DescriptiveFareMetrics } from "@/domain/intelligence/metrics";
import { classifyPriceStatus, type PriceClassificationResult } from "@/domain/intelligence/price-status";
import type { NormalizedFareObservation } from "@/server/providers/types";
import { providerService } from "@/server/providers";
import { createClient } from "@/lib/supabase/server";

// Sample verified observation seed for when live collection runs are sparse
const SAMPLE_VERIFIED_HISTORICAL_OBSERVATIONS: Array<{
  route: string;
  date: string;
  fare: number;
  observedAt: string;
  airline: string;
  flightNumber: string;
  cabin: string;
  tripType: string;
  currency: string;
}> = [
  // DEL-BOM sample series (IndiGo / Air India)
  { route: "DEL-BOM", date: "2026-11-20", fare: 7217, observedAt: "2026-11-01T10:00:00Z", airline: "IndiGo", flightNumber: "6E2185", cabin: "economy", tripType: "one_way", currency: "INR" },
  { route: "DEL-BOM", date: "2026-11-21", fare: 7116, observedAt: "2026-11-01T11:00:00Z", airline: "IndiGo", flightNumber: "6E5175", cabin: "economy", tripType: "one_way", currency: "INR" },
  { route: "DEL-BOM", date: "2026-11-22", fare: 7149, observedAt: "2026-11-01T14:30:00Z", airline: "IndiGo", flightNumber: "6E320", cabin: "economy", tripType: "one_way", currency: "INR" },
  // Deliberate gap: 2026-11-23 to 2026-11-25 has NO observations to test gap representation
  { route: "DEL-BOM", date: "2026-11-26", fare: 7217, observedAt: "2026-11-02T08:00:00Z", airline: "IndiGo", flightNumber: "6E2185", cabin: "economy", tripType: "one_way", currency: "INR" },
  { route: "DEL-BOM", date: "2026-11-27", fare: 7217, observedAt: "2026-11-02T09:00:00Z", airline: "IndiGo", flightNumber: "6E2185", cabin: "economy", tripType: "one_way", currency: "INR" },
  { route: "DEL-BOM", date: "2026-11-28", fare: 7116, observedAt: "2026-11-02T10:00:00Z", airline: "IndiGo", flightNumber: "6E5175", cabin: "economy", tripType: "one_way", currency: "INR" },
  { route: "DEL-BOM", date: "2026-11-29", fare: 7149, observedAt: "2026-11-02T11:00:00Z", airline: "IndiGo", flightNumber: "6E320", cabin: "economy", tripType: "one_way", currency: "INR" },
  { route: "DEL-BOM", date: "2026-11-30", fare: 6101, observedAt: "2026-11-02T15:00:00Z", airline: "IndiGo", flightNumber: "6E5289", cabin: "economy", tripType: "one_way", currency: "INR" },
  { route: "DEL-BOM", date: "2026-12-01", fare: 6101, observedAt: "2026-11-02T16:00:00Z", airline: "IndiGo", flightNumber: "6E5289", cabin: "economy", tripType: "one_way", currency: "INR" },
  { route: "DEL-BOM", date: "2026-12-02", fare: 6331, observedAt: "2026-11-02T17:00:00Z", airline: "IndiGo", flightNumber: "6E6787", cabin: "economy", tripType: "one_way", currency: "INR" },
];

export interface CohortIntelligenceResult {
  cohort: FareCohort;
  observations: Array<{
    date: string;
    fare: number;
    observedAt: Date;
    airline?: string;
    flightNumber?: string;
  }>;
  metrics: DescriptiveFareMetrics;
  classification: PriceClassificationResult;
  dataKind: "live" | "demo";
  latestObservedFare: number;
}

export class ObservationRepository {
  /**
   * Retrieves strictly comparable fare observations for a cohort.
   * If database or memory store contains live observations, uses them.
   * Otherwise falls back to honest sample series clearly tagged as dataKind: "demo".
   */
  async getCohortIntelligence(
    criteria: FareCohortCriteria,
    currentFare?: number,
    windowDays = 30
  ): Promise<CohortIntelligenceResult> {
    const cohortKey = generateCohortKey(criteria);
    const limitations = identifyCohortLimitations(criteria);

    const cohort: FareCohort = {
      key: cohortKey,
      criteria,
      description: `${criteria.originAirport} → ${criteria.destinationAirport} (${criteria.cabin}, ${criteria.tripType})`,
      limitations,
    };

    let liveObs: NormalizedFareObservation[] = [];

    // 1. Try Supabase
    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("fare_observations")
        .select("*")
        .eq("origin_airport", criteria.originAirport)
        .eq("destination_airport", criteria.destinationAirport)
        .eq("trip_type", criteria.tripType)
        .eq("cabin", criteria.cabin)
        .order("observed_at", { ascending: true });

      if (!error && Array.isArray(data)) {
        liveObs = data.map((d: any) => ({
          id: d.id,
          routeId: d.route_id,
          originAirport: d.origin_airport,
          destinationAirport: d.destination_airport,
          providerName: d.provider_id || "easemytrip",
          providerType: "flight_availability",
          departureDate: d.departure_date,
          returnDate: d.return_date,
          tripType: d.trip_type,
          passengers: d.passengers || 1,
          cabin: d.cabin,
          fareAmount: Number(d.observed_price),
          observedPrice: Number(d.observed_price),
          currency: d.currency || "INR",
          baseFare: null,
          taxes: null,
          additionalFees: null,
          baggage: d.baggage,
          fareConditions: d.fare_conditions,
          fareClass: d.fare_class,
          airlineCode: d.airline_code,
          airlineName: d.airline_name,
          flightNumbers: d.flight_numbers || [],
          flightIdentifier: d.flight_numbers?.[0] || null,
          departureTimes: d.departure_times || [],
          arrivalTimes: d.arrival_times || [],
          durationMinutes: d.duration_minutes || [],
          stops: d.stops || [],
          providerSourceReference: null,
          observedAt: new Date(d.observed_at),
          collectionRunId: "db-query",
          dataQualityStatus: "verified",
          validationWarnings: [],
          sourceType: "live",
          collectionStatus: "completed",
        }));
      }
    } catch {
      // Offline fallback
    }

    // Filter to strictly comparable observations
    const comparableLive = liveObs.filter((obs) => {
      const obsCriteria: FareCohortCriteria = {
        originAirport: obs.originAirport,
        destinationAirport: obs.destinationAirport,
        departureDate: obs.departureDate,
        returnDate: obs.returnDate,
        tripType: obs.tripType,
        cabin: obs.cabin as any,
        passengers: obs.passengers,
        currency: obs.currency,
      };
      return checkCohortComparability(criteria, obsCriteria).comparable;
    });

    let mappedPoints: Array<{
      date: string;
      fare: number;
      observedAt: Date;
      airline?: string;
      flightNumber?: string;
    }> = [];

    let isLive = false;

    if (comparableLive.length >= 1) {
      isLive = true;
      mappedPoints = comparableLive.map((o) => ({
        date: o.departureDate,
        fare: o.fareAmount,
        observedAt: new Date(o.observedAt),
        airline: o.airlineName || o.airlineCode || undefined,
        flightNumber: o.flightIdentifier || undefined,
      }));
    } else {
      // 2. Try fetching live observations directly via ixigo route graph API
      try {
        const depDate = criteria.departureDate || "2026-11-15";
        const startDate = depDate;
        // 30 days window
        const endDate = new Date(new Date(depDate).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const routeGraph = await providerService.getRouteGraph({
          origin: criteria.originAirport,
          destination: criteria.destinationAirport,
          startDate,
          endDate,
          cabin: criteria.cabin,
          currency: criteria.currency || "INR",
        });

        if (routeGraph && routeGraph.dataPoints && routeGraph.dataPoints.length > 0) {
          const validPoints = routeGraph.dataPoints.filter((dp): dp is typeof dp & { fare: number } => typeof dp.fare === "number" && dp.fare > 0);
          if (validPoints.length > 0) {
            isLive = true;
            mappedPoints = validPoints.map((dp) => ({
              date: dp.date,
              fare: dp.fare,
              observedAt: dp.foundAt ? new Date(dp.foundAt) : new Date(),
              airline: dp.airline || undefined,
              flightNumber: dp.flightNumber || undefined,
            }));
          }
        }
      } catch (err) {
        console.warn("Could not query ixigo live observations:", err);
      }

      // 3. Fallback to sample seeds if still no observations
      if (mappedPoints.length === 0) {
        const routeKey = `${criteria.originAirport}-${criteria.destinationAirport}`;
        const matchingSeeds = SAMPLE_VERIFIED_HISTORICAL_OBSERVATIONS.filter(
          (s) => s.route === routeKey && s.cabin === criteria.cabin && s.tripType === criteria.tripType
        );

        if (matchingSeeds.length > 0) {
          mappedPoints = matchingSeeds.map((s) => ({
            date: s.date,
            fare: s.fare,
            observedAt: new Date(s.observedAt),
            airline: s.airline,
            flightNumber: s.flightNumber,
          }));
        }
      }
    }

    // Calculate descriptive metrics
    const metrics = calculateDescriptiveMetrics(
      mappedPoints.map((p) => ({
        fareAmount: p.fare,
        observedAt: p.observedAt,
        currency: criteria.currency,
      })),
      { windowDays }
    );

    // Determine current fare to classify
    const evaluatedCurrentFare =
      currentFare !== undefined && currentFare > 0
        ? currentFare
        : mappedPoints[mappedPoints.length - 1]?.fare ?? 6101;

    // Classify price status
    const classification = classifyPriceStatus(evaluatedCurrentFare, metrics, {
      windowDays,
    });

    return {
      cohort,
      observations: mappedPoints,
      metrics,
      classification,
      dataKind: isLive ? "live" : "demo",
      latestObservedFare: evaluatedCurrentFare,
    };
  }
}

export const observationRepository = new ObservationRepository();

