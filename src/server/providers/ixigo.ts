import type {
  ProviderConfig,
  ProviderHealth,
  ProviderType,
  RouteGraphParams,
  RouteGraphData,
  RouteGraphPoint,
} from "./types";
import { BaseProviderAdapter } from "./base";
import { curlFetch } from "@/lib/curl-fetch";

interface IxigoResultItem {
  airline: string;
  airlineCode: string;
  flightNumber: string;
  date: string; // DD-MM-YYYY
  found: number; // millisecond timestamp
  fare: number;
  providerId?: string;
  searchId?: string;
}

interface IxigoResponse {
  data?: {
    returning?: unknown;
    going?: {
      origin: string;
      destination: string;
      startDate: string;
      endDate: string;
      results: IxigoResultItem[];
      ranges?: {
        G?: [number, number]; // Green / low
        Y?: [number, number]; // Yellow / typical
        R?: [number, number]; // Red / high
      };
    };
    showOutlook?: boolean;
  };
  errors?: unknown;
}

export class IxigoAdapter extends BaseProviderAdapter {
  readonly name = "ixigo" as const;
  readonly supportedTypes: ProviderType[] = ["route_graph"];

  constructor(config: Partial<ProviderConfig> & { baseUrl: string }) {
    super(config);
  }

  async healthCheck(): Promise<ProviderHealth> {
    const start = Date.now();
    try {
      // Query a short test range
      const today = new Date();
      const nextWeek = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
      const nextMonth = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

      const res = await this.getRouteGraph({
        origin: "IXC",
        destination: "DEL",
        startDate: this.formatToDDMMYYYY(nextWeek),
        endDate: this.formatToDDMMYYYY(nextMonth),
        cabin: "economy",
        currency: "INR",
      });

      return {
        healthy: res.dataPoints.length > 0,
        latencyMs: Date.now() - start,
        lastChecked: new Date(),
        status: "live",
      };
    } catch (error) {
      return {
        healthy: false,
        lastChecked: new Date(),
        error: error instanceof Error ? error.message : "Health check failed",
        status: "unavailable",
      };
    }
  }

  async searchAirports(_query?: any): Promise<never> {
    throw new Error("ixigo does not support airport search");
  }

  async searchFlights(_params?: any): Promise<never> {
    throw new Error("ixigo does not support flight search");
  }

  async getFareCalendar(_params?: any): Promise<never> {
    throw new Error("ixigo does not support fare calendar");
  }

  async getRouteGraph(params: RouteGraphParams): Promise<RouteGraphData> {
    const origin = params.origin.toUpperCase();
    const destination = params.destination.toUpperCase();
    const cabin = params.cabin || "economy";
    const currency = params.currency || "INR";

    const classCode = this.mapCabinToClass(cabin);
    const startDateFormatted = this.ensureDDMMYYYY(params.startDate);
    const endDateFormatted = this.ensureDDMMYYYY(params.endDate);

    const url = this.buildUrl("/api/v2/graphs/data/new", {
      origin,
      destination,
      class: classCode,
      startDate: startDateFormatted,
      endDate: endDateFormatted,
      currency,
    });

    const headers: Record<string, string> = {
      accept: "*/*",
      "accept-language": "en-US,en;q=0.9",
      apikey: "ixiweb!2$",
      appversion: "2",
      clientid: "ixiweb",
      "content-type": "application/json; charset=UTF-8",
      deviceid: "46eee9ec75fb415abb6f",
      ixisrc: "ixiweb",
      uuid: "46eee9ec75fb415abb6f",
      "x-request-webappversion": "2.78.1",
      "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/151.0.0.0 Safari/537.36",
    };

    const res = await curlFetch<IxigoResponse>(url, {
      method: "GET",
      headers,
      timeoutMs: 15000,
    });

    const response = res.data;
    const going = response.data?.going;
    const rawResults = going?.results || [];

    const dataPoints: RouteGraphPoint[] = rawResults.map((item) => {
      // item.date is DD-MM-YYYY, normalize to ISO YYYY-MM-DD
      const isoDate = this.dmyToIso(item.date);
      return {
        date: isoDate,
        fare: item.fare,
        airline: item.airline,
        airlineCode: item.airlineCode,
        flightNumber: item.flightNumber,
        foundAt: item.found ? new Date(item.found) : null,
      };
    });

    const ranges = going?.ranges;

    return {
      origin,
      destination,
      cabin,
      currency,
      dataPoints,
      ranges: ranges
        ? {
            lowMax: ranges.G ? ranges.G[1] : 0,
            typicalMax: ranges.Y ? ranges.Y[1] : 0,
            highMax: ranges.R ? ranges.R[1] : 0,
          }
        : undefined,
      source: "ixigo",
      observedAt: new Date(),
      isRouteGraphEstimate: true as const,
    };
  }

  private mapCabinToClass(cabin: string): string {
    switch (cabin) {
      case "business":
        return "b";
      case "premium_economy":
        return "p";
      case "first":
        return "f";
      default:
        return "e";
    }
  }

  /**
   * Converts ISO YYYY-MM-DD or existing DDMMYYYY into required DDMMYYYY format
   */
  private ensureDDMMYYYY(dateStr: string): string {
    if (!dateStr) {
      return this.formatToDDMMYYYY(new Date());
    }
    // If already 8 digits DDMMYYYY
    if (/^\d{8}$/.test(dateStr)) {
      return dateStr;
    }
    // If YYYY-MM-DD
    const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) {
      const [, y, m, d] = match;
      return `${d}${m}${y}`;
    }
    return dateStr.replace(/[^0-9]/g, "");
  }

  private formatToDDMMYYYY(date: Date): string {
    const d = String(date.getDate()).padStart(2, "0");
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const y = date.getFullYear();
    return `${d}${m}${y}`;
  }

  /**
   * Converts DD-MM-YYYY to YYYY-MM-DD
   */
  private dmyToIso(dmy: string): string {
    const parts = dmy.split("-");
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return dmy;
  }
}
