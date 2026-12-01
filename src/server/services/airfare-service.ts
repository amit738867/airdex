import type {
  CalendarRequest,
  FareCalendar,
  FareCalendarDay,
  FareInsight,
  InsightsRequest,
  PopularRoute,
  RouteDateRequest,
  RouteInsights,
  SearchOfferSet,
  SearchRequest,
  FlightOffer as DomainFlightOffer,
} from "@/domain/airfare/types";
import { calendarDays, monthKey } from "@/lib/dates";
import { getAirportByCode } from "@/lib/airports";
import { providerService } from "@/server/providers";
import { observationRepository } from "@/server/intelligence/observation-repository";
import {
  DEMO_MINIMUM_SAMPLE,
  DEMO_POPULAR_ROUTE_SEEDS,
  DEMO_SOURCE,
  buildCalendarFare,
  buildCuratedPopularRoute,
  buildHistory,
  buildOffers,
  buildSnapshot,
  buildTrend,
} from "@/server/mock/airfare-data";

export interface AirfareService {
  searchFlights(request: SearchRequest): Promise<SearchOfferSet | null>;
  getFareInsight(request: RouteDateRequest): Promise<FareInsight | null>;
  getFareCalendar(request: CalendarRequest): Promise<FareCalendar | null>;
  getRouteInsights(request: InsightsRequest): Promise<RouteInsights | null>;
  getPopularRoutes(): Promise<PopularRoute[]>;
}

function toInsight(
  request: RouteDateRequest,
  windowDays: number,
): FareInsight | null {
  const snapshot = buildSnapshot({
    origin: request.origin,
    destination: request.destination,
    departureDate: request.departureDate,
    returnDate: request.returnDate,
    tripType: request.tripType,
    passengers: request.passengers,
    cabin: request.cabin,
  });

  if (!snapshot) {
    return null;
  }

  return {
    route: {
      origin: snapshot.origin,
      destination: snapshot.destination,
    },
    departureDate: request.departureDate,
    returnDate: request.returnDate,
    tripType: request.tripType,
    passengers: request.passengers,
    cabin: request.cabin,
    currency: "USD",
    observedFare: snapshot.observedFare,
    typicalLow: snapshot.typicalLow,
    typicalMedian: snapshot.typicalMedian,
    typicalHigh: snapshot.typicalHigh,
    sampleSize: snapshot.sampleSize,
    minimumSampleSize: DEMO_MINIMUM_SAMPLE,
    windowDays,
    status: snapshot.status,
    hasReliableContext: snapshot.hasReliableContext,
    freshness: snapshot.freshness,
    observedAt: snapshot.observedAt,
    source: DEMO_SOURCE,
    dataKind: "demo",
    history: buildHistory(
      {
        origin: request.origin,
        destination: request.destination,
        departureDate: request.departureDate,
        returnDate: request.returnDate,
        tripType: request.tripType,
        passengers: request.passengers,
        cabin: request.cabin,
      },
      snapshot.typicalMedian,
      windowDays,
    ),
  };
}

function filterOffers(
  offers: ReturnType<typeof buildOffers>,
  request: SearchRequest,
) {
  const { filters } = request;

  return offers.filter((offer) => {
    if (
      filters.maxStops !== null &&
      (offer.outbound.stops > filters.maxStops ||
        (offer.inbound?.stops ?? 0) > filters.maxStops)
    ) {
      return false;
    }
    if (filters.airline && offer.airlineCode !== filters.airline) {
      return false;
    }
    if (filters.maxPrice !== null && offer.totalFare > filters.maxPrice) {
      return false;
    }
    if (filters.departureWindow === "morning" && offer.departureMinutes >= 720) {
      return false;
    }
    if (
      filters.departureWindow === "afternoon" &&
      (offer.departureMinutes < 720 || offer.departureMinutes >= 1020)
    ) {
      return false;
    }
    if (filters.departureWindow === "evening" && offer.departureMinutes < 1020) {
      return false;
    }
    return true;
  });
}

function sortOffers(
  offers: ReturnType<typeof buildOffers>,
  request: SearchRequest,
) {
  return [...offers].sort((a, b) => {
    if (request.filters.sort === "duration") {
      return a.durationMinutes - b.durationMinutes;
    }
    if (request.filters.sort === "departure") {
      return a.departureMinutes - b.departureMinutes;
    }
    return a.totalFare - b.totalFare;
  });
}

class MockAirfareService implements AirfareService {
  async searchFlights(request: SearchRequest): Promise<SearchOfferSet | null> {
    const insight = toInsight(
      {
        origin: request.criteria.origin,
        destination: request.criteria.destination,
        departureDate: request.criteria.departureDate,
        returnDate: request.criteria.returnDate,
        tripType: request.criteria.tripType,
        passengers: request.criteria.passengers,
        cabin: request.criteria.cabin,
        windowDays: 90,
      },
      90,
    );

    if (!insight) {
      return null;
    }

    const snapshot = buildSnapshot(request.criteria);
    if (!snapshot) {
      return null;
    }

    const allOffers = buildOffers(snapshot);
    const availableAirlines = Array.from(
      new Map(
        allOffers.map((offer) => [
          offer.airlineCode,
          { code: offer.airlineCode, name: offer.airlineName },
        ]),
      ).values(),
    ).sort((a, b) => a.name.localeCompare(b.name));
    const filtered = filterOffers(allOffers, request);

    return {
      offers: sortOffers(filtered, request),
      insight,
      availableAirlines,
      source: DEMO_SOURCE,
      dataKind: "demo",
    };
  }

  async getFareInsight(
    request: RouteDateRequest,
  ): Promise<FareInsight | null> {
    return toInsight(request, request.windowDays);
  }

  async getFareCalendar(
    request: CalendarRequest,
  ): Promise<FareCalendar | null> {
    const snapshot = buildSnapshot({
      origin: request.origin,
      destination: request.destination,
      departureDate: `${monthKey(request.month)}-15`,
      returnDate: null,
      tripType: request.tripType,
      passengers: request.passengers,
      cabin: request.cabin,
    });

    if (!snapshot) {
      return null;
    }

    const days: FareCalendarDay[] = calendarDays(request.month).map((date) => {
      const calendarFare = buildCalendarFare(
        request.origin,
        request.destination,
        date,
        request.cabin,
        request.passengers,
      );

      return {
        date,
        fare: calendarFare.fare,
        status: calendarFare.status,
        hasData: calendarFare.fare !== null,
        observedAt: calendarFare.fare !== null ? snapshot.observedAt : null,
      };
    });

    return {
      origin: snapshot.origin,
      destination: snapshot.destination,
      month: `${monthKey(request.month)}-01`,
      cabin: request.cabin,
      tripType: request.tripType,
      passengers: request.passengers,
      typicalLow: snapshot.typicalLow,
      typicalHigh: snapshot.typicalHigh,
      days,
      lowCount: days.filter((day) => day.status === "below_usual").length,
      noDataCount: days.filter((day) => !day.hasData).length,
      source: DEMO_SOURCE,
      dataKind: "demo",
    };
  }

  async getRouteInsights(
    request: InsightsRequest,
  ): Promise<RouteInsights | null> {
    const snapshot = buildSnapshot({
      origin: request.origin,
      destination: request.destination,
      departureDate: `${monthKey(request.month)}-15`,
      returnDate: null,
      tripType: "round_trip",
      passengers: 1,
      cabin: request.cabin,
    });

    if (!snapshot) {
      return null;
    }

    const days = calendarDays(request.month).map((date) => ({
      date,
      ...buildCalendarFare(
        request.origin,
        request.destination,
        date,
        request.cabin,
        1,
      ),
    }));
    const fareDays = days.filter(
      (day): day is { date: string; fare: number; sampleSize: number; status: FareCalendarDay["status"] } =>
        day.fare !== null,
    );
    const lowest = fareDays.reduce<{ date: string; fare: number } | null>(
      (current, day) => {
        if (!current || day.fare < current.fare) {
          return { date: day.date, fare: day.fare };
        }
        return current;
      },
      null,
    );

    return {
      origin: snapshot.origin,
      destination: snapshot.destination,
      cabin: request.cabin,
      month: `${monthKey(request.month)}-01`,
      trend: buildTrend(
        request.origin,
        request.destination,
        request.cabin,
        request.month,
      ),
      lowFareDays: days.filter((day) => day.status === "below_usual").length,
      noDataDays: days.filter((day) => day.fare === null).length,
      lowestSampleDate: lowest?.date ?? null,
      lowestSampleFare: lowest?.fare ?? null,
      source: DEMO_SOURCE,
      dataKind: "demo",
    };
  }

  async getPopularRoutes(): Promise<PopularRoute[]> {
    return DEMO_POPULAR_ROUTE_SEEDS.flatMap((seed) => {
      const snapshot = buildCuratedPopularRoute(
        seed.origin,
        seed.destination,
        seed.date,
      );

      if (!snapshot) {
        return [];
      }

      return [
        {
          origin: snapshot.origin,
          destination: snapshot.destination,
          sampleDate: seed.date,
          sampleFare: snapshot.observedFare,
          typicalLow: snapshot.typicalLow,
          typicalHigh: snapshot.typicalHigh,
          status: snapshot.status,
          dataKind: "demo" as const,
        },
      ];
    });
  }
}

export class HybridAirfareService implements AirfareService {
  private mockService = new MockAirfareService();

  async searchFlights(request: SearchRequest): Promise<SearchOfferSet | null> {
    const { criteria, filters } = request;

    // 1. Try live search through ProviderService (EaseMyTrip adapter)
    try {
      const liveOffers = await providerService.searchFlights({
        origin: criteria.origin,
        destination: criteria.destination,
        departureDate: criteria.departureDate,
        returnDate: criteria.returnDate || undefined,
        tripType: criteria.tripType,
        passengers: criteria.passengers,
        cabin: criteria.cabin,
        currency: "INR",
        maxStops: filters.maxStops ?? undefined,
        airlines: filters.airline ? [filters.airline] : undefined,
      });

      if (liveOffers && liveOffers.length > 0) {
        // Map provider FlightOffer -> DomainFlightOffer
        const domainOffers: DomainFlightOffer[] = liveOffers.map((offer) => {
          const departureMinutes = (() => {
            const parts = offer.outbound.departureTime.split(":");
            if (parts.length >= 2) {
              return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
            }
            return 0;
          })();

          return {
            id: offer.id,
            airlineCode: offer.airlineCode,
            airlineName: offer.airlineName,
            outbound: {
              flightNumber: offer.outbound.flightNumber,
              departureTime: offer.outbound.departureTime,
              arrivalTime: offer.outbound.arrivalTime,
              departureAirport: offer.outbound.departureAirport,
              arrivalAirport: offer.outbound.arrivalAirport,
              arrivalDayOffset: offer.outbound.arrivalDayOffset,
              durationMinutes: offer.outbound.durationMinutes,
              stops: offer.outbound.stops,
            },
            inbound: offer.inbound
              ? {
                  flightNumber: offer.inbound.flightNumber,
                  departureTime: offer.inbound.departureTime,
                  arrivalTime: offer.inbound.arrivalTime,
                  departureAirport: offer.inbound.departureAirport,
                  arrivalAirport: offer.inbound.arrivalAirport,
                  arrivalDayOffset: offer.inbound.arrivalDayOffset,
                  durationMinutes: offer.inbound.durationMinutes,
                  stops: offer.inbound.stops,
                }
              : null,
            farePerPassenger: offer.farePerPassenger,
            totalFare: offer.totalFare,
            currency: offer.currency || "INR",
            cabin: criteria.cabin,
            tripType: criteria.tripType,
            passengers: criteria.passengers,
            baggage: offer.baggage || "Standard baggage allowance",
            fareConditions: offer.fareConditions || "Standard fare rules",
            source: offer.providerName ? `EaseMyTrip (${offer.providerName})` : "EaseMyTrip Live",
            observedAt: offer.observedAt ? offer.observedAt.toISOString() : new Date().toISOString(),
            dataKind: "live",
            durationMinutes: offer.outbound.durationMinutes,
            departureMinutes,
          };
        });

        // Filter offers using existing criteria
        const filteredOffers = domainOffers.filter((offer) => {
          if (filters.maxStops !== null && offer.outbound.stops > filters.maxStops) {
            return false;
          }
          if (filters.airline !== null && offer.airlineCode !== filters.airline) {
            return false;
          }
          if (filters.maxPrice !== null && offer.totalFare > filters.maxPrice) {
            return false;
          }
          if (filters.departureWindow === "morning" && offer.departureMinutes >= 720) {
            return false;
          }
          if (
            filters.departureWindow === "afternoon" &&
            (offer.departureMinutes < 720 || offer.departureMinutes >= 1020)
          ) {
            return false;
          }
          if (filters.departureWindow === "evening" && offer.departureMinutes < 1020) {
            return false;
          }
          return true;
        });

        // Sort offers
        const sortedOffers = [...filteredOffers].sort((a, b) => {
          if (filters.sort === "duration") {
            return a.durationMinutes - b.durationMinutes;
          }
          if (filters.sort === "departure") {
            return a.departureMinutes - b.departureMinutes;
          }
          return a.totalFare - b.totalFare;
        });

        // Get intelligence for the route to provide context
        const lowestOfferFare = sortedOffers[0]?.farePerPassenger || domainOffers[0]?.farePerPassenger || 0;
        const intelligence = await observationRepository.getCohortIntelligence(
          {
            originAirport: criteria.origin.toUpperCase(),
            destinationAirport: criteria.destination.toUpperCase(),
            departureDate: criteria.departureDate,
            returnDate: criteria.returnDate,
            tripType: criteria.tripType,
            cabin: criteria.cabin,
            passengers: criteria.passengers,
            currency: "INR",
          },
          lowestOfferFare,
          90
        );

        const originAirport = getAirportByCode(criteria.origin) || {
          code: criteria.origin.toUpperCase(),
          city: criteria.origin.toUpperCase(),
          name: `${criteria.origin.toUpperCase()} Airport`,
          country: "India",
        };
        const destinationAirport = getAirportByCode(criteria.destination) || {
          code: criteria.destination.toUpperCase(),
          city: criteria.destination.toUpperCase(),
          name: `${criteria.destination.toUpperCase()} Airport`,
          country: "India",
        };

        const fareStatus: FareInsight["status"] =
          intelligence.classification.status === "insufficient_data"
            ? null
            : intelligence.classification.status;

        const insight: FareInsight = {
          route: {
            origin: originAirport,
            destination: destinationAirport,
          },
          departureDate: criteria.departureDate,
          returnDate: criteria.returnDate,
          tripType: criteria.tripType,
          passengers: criteria.passengers,
          cabin: criteria.cabin,
          currency: "INR",
          observedFare: lowestOfferFare,
          typicalLow: intelligence.metrics.p25Fare ?? lowestOfferFare,
          typicalMedian: intelligence.metrics.medianFare ?? lowestOfferFare,
          typicalHigh: intelligence.metrics.p75Fare ?? lowestOfferFare,
          sampleSize: intelligence.metrics.observationCount,
          minimumSampleSize: intelligence.metrics.minimumSampleSize,
          windowDays: 90,
          status: fareStatus,
          hasReliableContext: intelligence.metrics.hasEnoughHistory,
          freshness: "recent",
          observedAt: new Date().toISOString(),
          source: "EaseMyTrip Live Availability",
          dataKind: "live",
          history: intelligence.observations.map((o) => ({
            date: o.date,
            fare: o.fare,
          })),
        };

        const availableAirlines = Array.from(
          new Map(
            domainOffers.map((offer) => [
              offer.airlineCode,
              { code: offer.airlineCode, name: offer.airlineName },
            ]),
          ).values(),
        ).sort((a, b) => a.name.localeCompare(b.name));

        return {
          offers: sortedOffers,
          insight,
          availableAirlines,
          source: "EaseMyTrip Live Availability",
          dataKind: "live",
        };
      }
    } catch (err) {
      console.warn("Live flight search error, falling back to mock:", err);
    }

    // 2. Fall back to mock
    return this.mockService.searchFlights(request);
  }

  async getFareInsight(request: RouteDateRequest): Promise<FareInsight | null> {
    try {
      const intelligence = await observationRepository.getCohortIntelligence(
        {
          originAirport: request.origin.toUpperCase(),
          destinationAirport: request.destination.toUpperCase(),
          departureDate: request.departureDate,
          returnDate: request.returnDate,
          tripType: request.tripType,
          cabin: request.cabin,
          passengers: request.passengers,
          currency: "INR",
        },
        undefined,
        request.windowDays
      );

      if (intelligence.observations.length > 0) {
        const originAirport = getAirportByCode(request.origin) || {
          code: request.origin.toUpperCase(),
          city: request.origin.toUpperCase(),
          name: `${request.origin.toUpperCase()} Airport`,
          country: "India",
        };
        const destinationAirport = getAirportByCode(request.destination) || {
          code: request.destination.toUpperCase(),
          city: request.destination.toUpperCase(),
          name: `${request.destination.toUpperCase()} Airport`,
          country: "India",
        };

        const fareStatus: FareInsight["status"] =
          intelligence.classification.status === "insufficient_data"
            ? null
            : intelligence.classification.status;

        return {
          route: {
            origin: originAirport,
            destination: destinationAirport,
          },
          departureDate: request.departureDate,
          returnDate: request.returnDate,
          tripType: request.tripType,
          passengers: request.passengers,
          cabin: request.cabin,
          currency: "INR",
          observedFare: intelligence.latestObservedFare,
          typicalLow: intelligence.metrics.p25Fare ?? intelligence.latestObservedFare,
          typicalMedian: intelligence.metrics.medianFare ?? intelligence.latestObservedFare,
          typicalHigh: intelligence.metrics.p75Fare ?? intelligence.latestObservedFare,
          sampleSize: intelligence.metrics.observationCount,
          minimumSampleSize: intelligence.metrics.minimumSampleSize,
          windowDays: request.windowDays,
          status: fareStatus,
          hasReliableContext: intelligence.metrics.hasEnoughHistory,
          freshness: "recent",
          observedAt: new Date().toISOString(),
          source: intelligence.dataKind === "live" ? "ixigo / EaseMyTrip" : DEMO_SOURCE,
          dataKind: intelligence.dataKind,
          history: intelligence.observations.map((o) => ({
            date: o.date,
            fare: o.fare,
          })),
        };
      }
    } catch (err) {
      console.warn("Live getFareInsight error, falling back to mock:", err);
    }

    return this.mockService.getFareInsight(request);
  }

  async getFareCalendar(request: CalendarRequest): Promise<FareCalendar | null> {
    try {
      const mKey = monthKey(request.month);
      const daysInMonth = calendarDays(request.month);

      // 1. Try live EaseMyTrip fare calendar first
      const emtCalendar = await providerService.getFareCalendar({
        origin: request.origin.toUpperCase(),
        destination: request.destination.toUpperCase(),
        month: `${mKey}-01`,
        cabin: request.cabin,
        tripType: request.tripType,
        passengers: request.passengers,
        currency: "INR",
      });

      if (emtCalendar && emtCalendar.length > 0) {
        const pointsByDate = new Map<string, number>();
        for (const pt of emtCalendar) {
          if (typeof pt.fare === "number" && pt.fare > 0) {
            pointsByDate.set(pt.date, pt.fare);
          }
        }

        const validFares = Array.from(pointsByDate.values()).sort((a, b) => a - b);
        if (validFares.length > 0) {
          const p25 = validFares[Math.floor(validFares.length * 0.25)] ?? validFares[0];
          const p75 = validFares[Math.floor(validFares.length * 0.75)] ?? validFares[validFares.length - 1];

          const originAirport = getAirportByCode(request.origin) || {
            code: request.origin.toUpperCase(),
            city: request.origin.toUpperCase(),
            name: `${request.origin.toUpperCase()} Airport`,
            country: "India",
          };
          const destinationAirport = getAirportByCode(request.destination) || {
            code: request.destination.toUpperCase(),
            city: request.destination.toUpperCase(),
            name: `${request.destination.toUpperCase()} Airport`,
            country: "India",
          };

          const days: FareCalendarDay[] = daysInMonth.map((date) => {
            const fare = pointsByDate.get(date) ?? null;
            let status: FareCalendarDay["status"] = null;
            if (fare !== null) {
              if (fare < p25) status = "below_usual";
              else if (fare > p75) status = "above_usual";
              else status = "typical";
            }
            return {
              date,
              fare,
              status,
              hasData: fare !== null,
              observedAt: fare !== null ? new Date().toISOString() : null,
            };
          });

          return {
            origin: originAirport,
            destination: destinationAirport,
            month: `${mKey}-01`,
            cabin: request.cabin,
            tripType: request.tripType,
            passengers: request.passengers,
            typicalLow: p25,
            typicalHigh: p75,
            days,
            lowCount: days.filter((d) => d.status === "below_usual").length,
            noDataCount: days.filter((d) => !d.hasData).length,
            source: "EaseMyTrip Live Fare Calendar",
            dataKind: "live",
          };
        }
      }
    } catch (err) {
      console.warn("Live EaseMyTrip getFareCalendar error, falling back:", err);
    }

    // Fallback to mock
    return this.mockService.getFareCalendar(request);
  }

  async getRouteInsights(request: InsightsRequest): Promise<RouteInsights | null> {
    try {
      const origin = request.origin.toUpperCase();
      const destination = request.destination.toUpperCase();
      const mKey = monthKey(request.month);

      const originAirport = getAirportByCode(origin) || {
        code: origin,
        city: origin,
        name: `${origin} Airport`,
        country: "India",
      };
      const destinationAirport = getAirportByCode(destination) || {
        code: destination,
        city: destination,
        name: `${destination} Airport`,
        country: "India",
      };

      // Generate 6 months for the trend
      const [yearStr, monthStr] = mKey.split("-");
      const startYear = parseInt(yearStr, 10);
      const startMonth = parseInt(monthStr, 10);

      const monthsToQuery: Array<{ monthStr: string; keyDate: string }> = [];
      for (let i = 0; i < 6; i++) {
        let y = startYear;
        let m = startMonth + i;
        while (m > 12) {
          m -= 12;
          y += 1;
        }
        const mFormatted = String(m).padStart(2, "0");
        monthsToQuery.push({
          monthStr: `${y}-${mFormatted}`,
          keyDate: `01/${mFormatted}/${y}`,
        });
      }

      // Query live calendar for these months in parallel
      const trendPromises = monthsToQuery.map(async ({ monthStr, keyDate }) => {
        try {
          const calDays = await providerService.getFareCalendar({
            origin,
            destination,
            month: `${monthStr}-01`,
            cabin: request.cabin,
            currency: "INR",
          });
          const fares = calDays
            .map((d) => d.fare)
            .filter((f): f is number => typeof f === "number" && f > 0)
            .sort((a, b) => a - b);

          if (fares.length > 0) {
            return {
              month: monthStr,
              median: fares[Math.floor(fares.length / 2)] || fares[0],
              low: fares[0],
              high: fares[fares.length - 1],
              sampleSize: fares.length,
            };
          }
        } catch {
          // ignore
        }
        return null;
      });

      const trendResults = await Promise.all(trendPromises);
      const validTrends = trendResults.filter((t): t is NonNullable<typeof t> => t !== null);

      if (validTrends.length > 0) {
        // Query the active month days for summary counts
        const activeMonthDays = await providerService.getFareCalendar({
          origin,
          destination,
          month: `${mKey}-01`,
          cabin: request.cabin,
          currency: "INR",
        });

        const activeFares = activeMonthDays
          .filter((d) => typeof d.fare === "number" && d.fare > 0)
          .map((d) => ({ date: d.date, fare: d.fare! }))
          .sort((a, b) => a.fare - b.fare);

        const currentMedian = validTrends[0]?.median ?? 6000;
        const lowThreshold = validTrends[0]?.low ?? (currentMedian * 0.85);

        const lowestSample = activeFares[0] ?? null;
        const lowFareDaysCount = activeFares.filter((d) => d.fare <= lowThreshold).length;
        const noDataDaysCount = Math.max(0, 30 - activeFares.length);

        return {
          origin: originAirport,
          destination: destinationAirport,
          cabin: request.cabin,
          month: `${mKey}-01`,
          trend: validTrends,
          lowFareDays: lowFareDaysCount,
          noDataDays: noDataDaysCount,
          lowestSampleDate: lowestSample?.date ?? null,
          lowestSampleFare: lowestSample?.fare ?? null,
          source: "EaseMyTrip Live Route Intelligence",
          dataKind: "live",
        };
      }
    } catch (err) {
      console.warn("Live getRouteInsights error, falling back to mock:", err);
    }

    return this.mockService.getRouteInsights(request);
  }

  async getPopularRoutes(): Promise<PopularRoute[]> {
    return this.mockService.getPopularRoutes();
  }
}

export const airfareService: AirfareService = new HybridAirfareService();

export const SAMPLE_DATA_NOTICE =
  "Live flight inventory is fetched from EaseMyTrip for Indian domestic routes. Fare calendar data is sourced from ixigo route graphs. Historical context grows with each observed search. No booking, payment, or notification service is connected.";

export const routeSlug = (origin: string, destination: string): string => {
  return `${origin.toUpperCase()}-${destination.toUpperCase()}`;
};

export function airlineOptionsFromOffers(
  offers: Array<{ airlineCode: string; airlineName: string }>,
) {
  const allAirlines = [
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
  ];
  return allAirlines
    .filter((airline) =>
      offers.some((offer) => offer.airlineCode === airline.code),
    )
    .map((airline) => ({
      value: airline.code,
      label: airline.name,
    }));
}

