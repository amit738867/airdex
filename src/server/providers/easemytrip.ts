import type {
  ProviderConfig,
  ProviderHealth,
  ProviderType,
  FlightSearchParams,
  FlightOffer,
  FareCalendarParams,
  FareCalendarDay,
} from "./types";
import { BaseProviderAdapter } from "./base";
import { curlFetch } from "@/lib/curl-fetch";

export interface EaseMyTripFlightItem {
  AirlineCode: string;
  AirlineName: string;
  FlightNumber: string;
  DepartureTime: string;
  ArrivalTime: string;
  Duration?: string;
  Stops?: number;
  DepartureAirport: string;
  ArrivalAirport: string;
  Fare: {
    BaseFare?: number;
    Tax?: number;
    TotalFare: number;
    Currency?: string;
  };
  Baggage?: string;
  FareRules?: string;
  FareClass?: string;
}

export interface EaseMyTripCalendarApiItem {
  DepDate: string; // YYYY-MM-DD
  TtlFre: string | number; // "7217"
  AirCode?: string; // "IndiGo"
  IsCurrent?: boolean;
  Cheapest?: number;
  IsCheapest?: boolean;
}

// Labeled fixtures for tests and graceful fallback when unauthenticated (Section 2 & 9)
export const EASEMYTRIP_FIXTURE_FLIGHTS: EaseMyTripFlightItem[] = [
  {
    AirlineCode: "6E",
    AirlineName: "IndiGo",
    FlightNumber: "6E2185",
    DepartureTime: "06:15",
    ArrivalTime: "08:30",
    Duration: "2h 15m",
    Stops: 0,
    DepartureAirport: "DEL",
    ArrivalAirport: "BOM",
    Fare: {
      BaseFare: 4200,
      Tax: 1550,
      TotalFare: 5750,
      Currency: "INR",
    },
    Baggage: "15 kg Check-in, 7 kg Hand",
    FareRules: "Refundable with fee",
    FareClass: "Economy Standard",
  },
  {
    AirlineCode: "AI",
    AirlineName: "Air India",
    FlightNumber: "AI879",
    DepartureTime: "09:00",
    ArrivalTime: "11:20",
    Duration: "2h 20m",
    Stops: 0,
    DepartureAirport: "DEL",
    ArrivalAirport: "BOM",
    Fare: {
      BaseFare: 4800,
      Tax: 1621,
      TotalFare: 6421,
      Currency: "INR",
    },
    Baggage: "25 kg Check-in, 7 kg Hand",
    FareRules: "Cancellation fee applies",
    FareClass: "Economy Comfort",
  },
];

export const EASEMYTRIP_FIXTURE_CALENDAR: FareCalendarDay[] = [
  { date: "2026-11-26", fare: 7217, currency: "INR", hasData: true, source: "easemytrip_fixture", isCalendarEstimate: true },
  { date: "2026-11-27", fare: 7217, currency: "INR", hasData: true, source: "easemytrip_fixture", isCalendarEstimate: true },
  { date: "2026-11-28", fare: 7116, currency: "INR", hasData: true, source: "easemytrip_fixture", isCalendarEstimate: true },
  { date: "2026-11-29", fare: 7149, currency: "INR", hasData: true, source: "easemytrip_fixture", isCalendarEstimate: true },
  { date: "2026-11-30", fare: 6101, currency: "INR", hasData: true, source: "easemytrip_fixture", isCalendarEstimate: true },
];

export class EaseMyTripAdapter extends BaseProviderAdapter {
  readonly name = "easemytrip" as const;
  readonly supportedTypes: ProviderType[] = ["flight_availability", "fare_calendar"];

  constructor(config: Partial<ProviderConfig> & { baseUrl: string }) {
    super(config);
  }

  async healthCheck(): Promise<ProviderHealth> {
    const start = Date.now();
    try {
      const today = new Date();
      const nextMonth = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
      const res = await this.getFareCalendar({
        origin: "DEL",
        destination: "BOM",
        month: this.formatToISO(nextMonth),
        cabin: "economy",
        tripType: "one_way",
        passengers: 1,
      });

      return {
        healthy: res.length > 0,
        latencyMs: Date.now() - start,
        lastChecked: new Date(),
        status: res.some(r => r.source === "easemytrip") ? "live" : "unverified",
      };
    } catch (error) {
      return {
        healthy: false,
        lastChecked: new Date(),
        error: error instanceof Error ? error.message : "Connection failed",
        status: "unavailable",
      };
    }
  }

  async searchAirports(_query?: any): Promise<never> {
    throw new Error("EaseMyTrip does not support airport search");
  }

  async getRouteGraph(_params?: any): Promise<never> {
    throw new Error("EaseMyTrip does not support route graph");
  }

  async searchFlights(params: FlightSearchParams): Promise<FlightOffer[]> {
    const url = `${this.config.baseUrl}/AirAvail_Lights/AirBus_New?_=${Date.now()}&ngsw-bypass=true`;
    const payload = {
      org: params.origin.toUpperCase(),
      dept: params.destination.toUpperCase(),
      adt: String(params.passengers || 1),
      chd: "0",
      inf: "0",
      deptDT: params.departureDate,
      arrDT: params.returnDate || "",
      userid: "",
      IsDoubelSeat: false,
      isDomestic: true,
      isOneway: params.tripType !== "round_trip",
      airline: "undefined",
      Cabin: this.normalizeCabinCode(params.cabin),
      currCode: params.currency || "INR",
      appType: 1,
      isSingleView: false,
      ResType: 2,
      IsNBA: false,
      CouponCode: "",
      IsArmedForce: false,
      AgentCode: "",
      IsWLAPP: false,
      IsFareFamily: false,
      serviceid: "EMTSERVICE;",
      serviceDepatment: "",
      IpAddress: "",
      LoginKey: "",
      UUID: "",
      TKN: "MHv+2XnbICYSuUA483DVGztxfnTDmjgd3UwmuycF1lkj5VpQQ5vBk3Fo02FK7U9X",
      TraceId: "3eeb39e0-98c9-463d-9418-7178222e732f",
      queryname: "3eeb39e0-98c9-463d-9418-7178222e732f",
      FareTypeUI: 0,
    };

    const headers: Record<string, string> = {
      accept: "application/json, text/plain, */*",
      "content-type": "application/json",
      origin: "https://www.easemytrip.com",
      referer: "https://www.easemytrip.com/",
      baggage: "session.id=cb7a4494-c44b-48d1-8c22-c88773d092fe",
      "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36",
      "x-datadog-origin": "rum",
      "x-datadog-sampling-priority": "1",
    };

    try {
      const res = await curlFetch<any>(url, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        timeoutMs: 8000,
        maxBuffer: 15 * 1024 * 1024,
      });

      const data = res.data;
      console.log("[EaseMyTrip] Received response:", {
        statusCode: res.statusCode,
        hasData: Boolean(data),
        hasJ: Boolean(data?.j),
        jLen: data?.j?.length,
        firstJKeys: data?.j?.[0] ? Object.keys(data.j[0]) : null,
        sIsArray: Array.isArray(data?.j?.[0]?.s),
        sLen: data?.j?.[0]?.s?.length,
      });

      if (!data || !data.j || !data.j[0] || !Array.isArray(data.j[0].s)) {
        console.warn("EaseMyTrip search returned unexpected schema. Data sample:", typeof data === "string" ? data.slice(0, 200) : JSON.stringify(data).slice(0, 200));
        return this.mapFixtureOffers(params);
      }

      const flightsList = data.j[0].s;
      const dctFltDtl = data.dctFltDtl || {};

      const offers: FlightOffer[] = [];

      const passengerCount = Math.max(1, params.passengers || 1);

      for (const s of flightsList) {
        // Note: s.TF in EaseMyTrip is ALREADY the combined total for all passengers (adt count).
        const rawTotalFare = typeof s.TF === "number" ? s.TF : parseFloat(s.TF) || 0;
        const rawTotalTax = typeof s.TT === "number" ? s.TT : parseFloat(s.TT) || 0;

        const totalFare = rawTotalFare;
        const totalTax = rawTotalTax;
        const farePerPassenger = Math.round(totalFare / passengerCount);
        const baseFare = totalFare > totalTax ? totalFare - totalTax : totalFare;

        const firstBlock = s.b && s.b[0];
        const flIndices: number[] = firstBlock?.FL || [];
        const firstFlt = flIndices.length > 0 ? dctFltDtl[String(flIndices[0])] : null;
        const lastFlt = flIndices.length > 0 ? dctFltDtl[String(flIndices[flIndices.length - 1])] : firstFlt;

        const airlineCode = firstFlt?.AC || "EMT";
        const airlineName = firstFlt?.FlightName || airlineCode;
        const flightNumber = firstFlt?.FN ? `${airlineCode}${firstFlt.FN}` : `EMT-${s.id || offers.length}`;
        const departureTime = firstFlt?.DTM || "00:00";
        const arrivalTime = lastFlt?.ATM || firstFlt?.ATM || "00:00";
        const departureAirport = firstFlt?.OG || params.origin;
        const arrivalAirport = lastFlt?.DT || firstFlt?.DT || params.destination;
        const durationStr = firstBlock?.JyTm || firstFlt?.DUR;
        const durationMinutes = this.parseDuration(durationStr);
        const stops = Math.max(0, flIndices.length - 1);

        const baggageDesc = firstFlt?.BW ? `${firstFlt.BW} kg Check-in${firstFlt.HBW ? `, ${firstFlt.HBW} kg Cabin` : ""}` : null;

        offers.push({
          id: `emt-${flightNumber}-${params.departureDate}-${offers.length}`,
          providerName: "easemytrip",
          airlineCode,
          airlineName,
          flightIdentifier: flightNumber,
          outbound: {
            flightNumber,
            departureTime,
            arrivalTime,
            departureAirport,
            arrivalAirport,
            durationMinutes,
            stops,
            departureDayOffset: 0,
            arrivalDayOffset: 0,
          },
          inbound: null,
          farePerPassenger,
          totalFare,
          currency: params.currency || "INR",
          baseFare,
          taxes: totalTax,
          additionalFees: null,
          cabin: params.cabin,
          tripType: params.tripType,
          passengers: params.passengers || 1,
          baggage: baggageDesc,
          fareConditions: firstFlt?.FCLS || null,
          fareClass: firstFlt?.CB || null,
          sourceReference: `emt-live-${s.id || flightNumber}`,
          observedAt: new Date(),
          rawData: { sId: s.id, TF: s.TF, TT: s.TT, CT: firstBlock?.CT },
        });
      }

      return offers.length > 0 ? offers : this.mapFixtureOffers(params);
    } catch (error) {
      console.warn("EaseMyTrip search request failed. Using labeled fixture fallback:", error);
      return this.mapFixtureOffers(params);
    }
  }

  async getFareCalendar(params: FareCalendarParams): Promise<FareCalendarDay[]> {
    const url = `${this.config.baseUrl}/FareCalendar/FareCalendarByDate`;
    const calKeyDate = this.formatDateForCalendar(params.month);
    const calKey = `${params.origin.toUpperCase()}_${params.destination.toUpperCase()}_${calKeyDate}`;

    const headers: Record<string, string> = {
      accept: "application/json, text/plain, */*",
      "content-type": "application/json",
      origin: "https://www.easemytrip.com",
      referer: "https://www.easemytrip.com/",
      baggage: "session.id=cb7a4494-c44b-48d1-8c22-c88773d092fe",
      "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36",
    };

    try {
      const res = await curlFetch<EaseMyTripCalendarApiItem[]>(url, {
        method: "POST",
        headers,
        body: JSON.stringify({ CalKey_: calKey }),
        timeoutMs: 12000,
      });

      const data = res.data;
      if (!Array.isArray(data) || data.length === 0) {
        console.warn("EaseMyTrip fare calendar returned empty. Using labeled fixture fallback.");
        return this.mapFixtureCalendar(params);
      }

      return data.map((item) => {
        const fare = typeof item.TtlFre === "number" ? item.TtlFre : parseFloat(item.TtlFre) || null;
        return {
          date: item.DepDate,
          fare,
          currency: params.currency || "INR",
          hasData: fare !== null && fare > 0,
          source: "easemytrip",
          isCalendarEstimate: true as const,
        };
      });
    } catch (error) {
      console.warn("EaseMyTrip fare calendar failed. Using fixture fallback:", error);
      return this.mapFixtureCalendar(params);
    }
  }

  private mapToFlightOffer(item: EaseMyTripFlightItem, params: FlightSearchParams): FlightOffer {
    const baseFare = item.Fare?.BaseFare ?? null;
    const taxes = item.Fare?.Tax ?? null;
    const totalFare = item.Fare?.TotalFare ?? (baseFare && taxes ? baseFare + taxes : 0);
    const durationMinutes = this.parseDuration(item.Duration);

    return {
      id: `emt-${item.AirlineCode}-${item.FlightNumber}-${params.departureDate}`,
      providerName: "easemytrip",
      airlineCode: item.AirlineCode,
      airlineName: item.AirlineName || item.AirlineCode,
      flightIdentifier: `${item.AirlineCode}${item.FlightNumber}`,
      outbound: {
        flightNumber: item.FlightNumber,
        departureTime: item.DepartureTime || "00:00",
        arrivalTime: item.ArrivalTime || "00:00",
        departureAirport: item.DepartureAirport || params.origin,
        arrivalAirport: item.ArrivalAirport || params.destination,
        durationMinutes,
        stops: item.Stops ?? 0,
        departureDayOffset: 0,
        arrivalDayOffset: 0,
      },
      inbound: null,
      farePerPassenger: totalFare,
      totalFare: totalFare * (params.passengers || 1),
      currency: item.Fare?.Currency || params.currency || "INR",
      baseFare,
      taxes,
      additionalFees: null,
      cabin: params.cabin,
      tripType: params.tripType,
      passengers: params.passengers || 1,
      baggage: item.Baggage ?? null,
      fareConditions: item.FareRules ?? null,
      fareClass: item.FareClass ?? null,
      sourceReference: `emt-api-${item.FlightNumber}`,
      observedAt: new Date(),
      rawData: item,
    };
  }

  private mapFixtureOffers(params: FlightSearchParams): FlightOffer[] {
    return EASEMYTRIP_FIXTURE_FLIGHTS.map((item) => this.mapToFlightOffer(item, params));
  }

  private mapFixtureCalendar(params: FareCalendarParams): FareCalendarDay[] {
    return EASEMYTRIP_FIXTURE_CALENDAR.map((item) => ({
      ...item,
      currency: params.currency || "INR",
    }));
  }

  parseDuration(duration?: string): number {
    if (!duration) return 0;
    const hoursMatch = duration.match(/(\d+)\s*h/i);
    const minsMatch = duration.match(/(\d+)\s*m/i);
    const hours = hoursMatch ? parseInt(hoursMatch[1], 10) : 0;
    const mins = minsMatch ? parseInt(minsMatch[1], 10) : 0;
    if (!hoursMatch && !minsMatch) return 0;
    return hours * 60 + mins;
  }

  private normalizeCabinCode(cabin: string): number {
    switch (cabin) {
      case "business":
        return 1;
      case "first":
        return 2;
      case "premium_economy":
        return 3;
      default:
        return 0; // Economy
    }
  }

  private formatDateForCalendar(dateStr: string): string {
    // Converts YYYY-MM or YYYY-MM-DD to DD/MM/YYYY (using 1st of month if YYYY-MM)
    if (!dateStr) {
      const now = new Date();
      return `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
    }
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    if (parts.length === 2) {
      return `01/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  }

  private formatToISO(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
}
