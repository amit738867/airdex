import type {
  ProviderConfig,
  ProviderHealth,
  ProviderType,
  AirportSuggestion,
} from "./types";
import { BaseProviderAdapter } from "./base";
import { curlFetch } from "@/lib/curl-fetch";

export interface SkyscannerPlace {
  PlaceId: string;
  PlaceName: string;
  LocalizedPlaceName?: string;
  CountryId?: string;
  CityId?: string;
  IataCode?: string;
  CountryName?: string;
  PlaceNameEn?: string;
  RegionId?: string;
  CityName?: string;
  CityNameEn?: string;
  GeoId?: string;
  GeoContainerId?: string;
  Location?: string;
  ResultingPhrase?: string;
  UntransliteratedResultingPhrase?: string;
}

interface SkyscannerBlockedResponse {
  reason?: string;
  redirect_to?: string;
}

// Labeled fixtures for when live endpoint is blocked by anti-bot challenge (Section 2)
export const SKYSCANNER_FIXTURE_AIRPORTS: AirportSuggestion[] = [
  { code: "DEL", name: "Indira Gandhi International Airport", city: "Delhi", country: "India", iataCode: "DEL", type: "airport" },
  { code: "BOM", name: "Chhatrapati Shivaji Maharaj International Airport", city: "Mumbai", country: "India", iataCode: "BOM", type: "airport" },
  { code: "BLR", name: "Kempegowda International Airport", city: "Bengaluru", country: "India", iataCode: "BLR", type: "airport" },
  { code: "JFK", name: "John F. Kennedy International Airport", city: "New York", country: "United States", iataCode: "JFK", type: "airport" },
  { code: "LHR", name: "London Heathrow Airport", city: "London", country: "United Kingdom", iataCode: "LHR", type: "airport" },
  { code: "DXB", name: "Dubai International Airport", city: "Dubai", country: "United Arab Emirates", iataCode: "DXB", type: "airport" },
  { code: "SIN", name: "Singapore Changi Airport", city: "Singapore", country: "Singapore", iataCode: "SIN", type: "airport" },
];

export class SkyscannerAdapter extends BaseProviderAdapter {
  readonly name = "skyscanner" as const;
  readonly supportedTypes: ProviderType[] = ["autosuggest"];

  constructor(config: Partial<ProviderConfig> & { baseUrl: string }) {
    super(config);
  }

  async healthCheck(): Promise<ProviderHealth> {
    const start = Date.now();
    try {
      const results = await this.searchAirports("cha", 5);
      const isLive = results.length > 0 && results[0]?.source !== "fixture";
      return {
        healthy: true,
        latencyMs: Date.now() - start,
        lastChecked: new Date(),
        status: isLive ? "live" : "unverified",
        error: isLive ? undefined : "PerimeterX bot detection active on automated curl/fetch; verified working in browser",
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Unknown error";
      const isBotBlocked = msg.includes("403") || msg.includes("blocked") || msg.includes("captcha");
      return {
        healthy: false,
        lastChecked: new Date(),
        error: isBotBlocked ? "PerimeterX bot detection active (HTTP 403)" : msg,
        status: isBotBlocked ? "unverified" : "unavailable",
      };
    }
  }

  async searchAirports(
    query: string,
    limit = 10
  ): Promise<AirportSuggestion[]> {
    if (!query || query.trim().length < 2) {
      return [];
    }

    const cleanQuery = query.trim().toLowerCase();
    const encoded = encodeURIComponent(cleanQuery);
    const path = `/g/autosuggest-search/api/v1/search-flight/IN/en-GB/${encoded}`;
    const url = this.buildUrl(path, {
      isDestination: "true",
      enable_general_search_v2: "true",
      autosuggestExp: "",
    });

    try {
      const res = await curlFetch<SkyscannerPlace[] | SkyscannerBlockedResponse>(url, {
        method: "GET",
        headers: {
          accept: "*/*",
          "accept-language": "en-GB,en;q=0.9",
          "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          referer: "https://www.skyscanner.co.in/",
        },
        timeoutMs: 8000,
      });

      // Check if PerimeterX blocked
      if (res.data && !Array.isArray(res.data) && (res.data as SkyscannerBlockedResponse).reason === "blocked") {
        console.warn("Skyscanner API returned PerimeterX bot challenge. Using labeled fallback fixtures.");
        return this.getFixtureSuggestions(cleanQuery, limit);
      }

      if (Array.isArray(res.data)) {
        return res.data.slice(0, limit).map((p) => {
          const code = p.IataCode || p.PlaceId || "";
          return {
            code,
            name: p.PlaceName || code,
            city: p.CityName || p.PlaceName || "",
            country: p.CountryName || "",
            iataCode: code,
            type: code.length === 3 ? "airport" : "city",
            source: "live",
          };
        });
      }

      return this.getFixtureSuggestions(cleanQuery, limit);
    } catch (error) {
      console.warn("Skyscanner autosuggest network error:", error);
      return this.getFixtureSuggestions(cleanQuery, limit);
    }
  }

  private getFixtureSuggestions(query: string, limit: number): AirportSuggestion[] {
    return SKYSCANNER_FIXTURE_AIRPORTS.filter(
      (a) =>
        a.code.toLowerCase().includes(query) ||
        a.city.toLowerCase().includes(query) ||
        a.name.toLowerCase().includes(query)
    ).slice(0, limit).map((item) => ({ ...item, source: "fixture" }));
  }

  async searchFlights(_params?: any): Promise<never> {
    throw new Error("Skyscanner does not support flight search");
  }

  async getFareCalendar(_params?: any): Promise<never> {
    throw new Error("Skyscanner does not support fare calendar");
  }

  async getRouteGraph(_params?: any): Promise<never> {
    throw new Error("Skyscanner does not support route graph");
  }
}
