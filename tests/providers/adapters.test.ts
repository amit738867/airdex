import { describe, it, expect, vi, beforeEach } from "vitest";
import { SkyscannerAdapter } from "@/server/providers/skyscanner";
import { EaseMyTripAdapter } from "@/server/providers/easemytrip";
import { IxigoAdapter } from "@/server/providers/ixigo";
import { ProviderRegistry } from "@/server/providers/registry";
import { ProviderService } from "@/server/providers/service";
import { curlFetch } from "@/lib/curl-fetch";

// Mock curlFetch globally
vi.mock("@/lib/curl-fetch", () => ({
  curlFetch: vi.fn(),
}));

describe("Provider Adapters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (curlFetch as any).mockResolvedValue({
      statusCode: 200,
      data: {},
      rawText: "{}",
    });
  });

  describe("SkyscannerAdapter", () => {
    let adapter: SkyscannerAdapter;

    beforeEach(() => {
      adapter = new SkyscannerAdapter({
        baseUrl: "https://www.skyscanner.co.in",
        headers: { "User-Agent": "test" },
        rateLimit: { requestsPerMinute: 30, requestsPerDay: 1000 },
      });
    });

    it("should initialize correctly", async () => {
      await adapter.initialize();
      expect((adapter as any).initialized).toBe(true);
    });

    it("should search airports with flat array schema", async () => {
      const mockPlaces = [
        {
          PlaceId: "JFK",
          PlaceName: "John F. Kennedy International Airport",
          CityName: "New York",
          CountryName: "United States",
          IataCode: "JFK",
        },
        {
          PlaceId: "LHR",
          PlaceName: "Heathrow Airport",
          CityName: "London",
          CountryName: "United Kingdom",
          IataCode: "LHR",
        },
      ];

      (curlFetch as any).mockResolvedValueOnce({
        statusCode: 200,
        data: mockPlaces,
        rawText: JSON.stringify(mockPlaces),
      });

      const results = await adapter.searchAirports("JFK", 5);
      expect(results).toHaveLength(2);
      expect(results[0].iataCode).toBe("JFK");
      expect(results[0].type).toBe("airport");
    });

    it("should return empty array for short queries", async () => {
      const results = await adapter.searchAirports("J");
      expect(results).toEqual([]);
    });

    it("should handle bot detection and fallback to labeled fixture", async () => {
      (curlFetch as any).mockResolvedValueOnce({
        statusCode: 200,
        data: { reason: "blocked", redirect_to: "/sttc/px/captcha-v2" },
        rawText: '{"reason":"blocked"}',
      });

      const results = await adapter.searchAirports("JFK");
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].source).toBe("fixture");
    });

    it("should not support flight search", async () => {
      await expect(adapter.searchFlights({} as any)).rejects.toThrow(
        "Skyscanner does not support flight search"
      );
    });

    it("should not support fare calendar", async () => {
      await expect(adapter.getFareCalendar({} as any)).rejects.toThrow(
        "Skyscanner does not support fare calendar"
      );
    });

    it("should not support route graph", async () => {
      await expect(adapter.getRouteGraph({} as any)).rejects.toThrow(
        "Skyscanner does not support route graph"
      );
    });

    it("should perform health check", async () => {
      (curlFetch as any).mockResolvedValueOnce({
        statusCode: 200,
        data: [],
        rawText: "[]",
      });

      const health = await adapter.healthCheck();
      expect(health.healthy).toBe(true);
      expect(health.latencyMs).toBeGreaterThanOrEqual(0);
    });
  });

  describe("EaseMyTripAdapter", () => {
    let adapter: EaseMyTripAdapter;

    beforeEach(() => {
      adapter = new EaseMyTripAdapter({
        baseUrl: "https://flightservice-node.easemytrip.com",
        headers: {},
        rateLimit: { requestsPerMinute: 20, requestsPerDay: 500 },
      });
    });

    it("should initialize correctly", async () => {
      await adapter.initialize();
      expect(adapter.initialized).toBe(true);
    });

    it("should parse duration strings correctly", () => {
      expect(adapter.parseDuration("2h 30m")).toBe(150);
      expect(adapter.parseDuration("1h")).toBe(60);
      expect(adapter.parseDuration("45m")).toBe(45);
      expect(adapter.parseDuration("invalid")).toBe(0);
    });

    it("should search flights using real EaseMyTrip response format", async () => {
      const mockEmtResponse = {
        j: [
          {
            s: [
              {
                id: 1,
                TF: 6101,
                TT: 1720,
                b: [{ FL: [0], JyTm: "02h 05m", CT: "DEL-BOM" }],
              },
            ],
          },
        ],
        dctFltDtl: {
          "0": {
            FlightName: "IndiGo",
            AC: "6E",
            FN: "5289",
            OG: "DEL",
            DT: "BOM",
            DTM: "07:10",
            ATM: "09:15",
            DUR: "02h 05m",
            BW: "15",
            HBW: "7",
            CB: "ECONOMY",
          },
        },
      };

      (curlFetch as any).mockResolvedValueOnce({
        statusCode: 200,
        data: mockEmtResponse,
        rawText: JSON.stringify(mockEmtResponse),
      });

      const offers = await adapter.searchFlights({
        origin: "DEL",
        destination: "BOM",
        departureDate: "2026-11-30",
        passengers: 1,
        cabin: "economy",
        tripType: "one_way",
      });

      expect(offers).toHaveLength(1);
      expect(offers[0].airlineCode).toBe("6E");
      expect(offers[0].airlineName).toBe("IndiGo");
      expect(offers[0].farePerPassenger).toBe(6101);
      expect(offers[0].baseFare).toBe(4381);
      expect(offers[0].taxes).toBe(1720);
    });

    it("should parse fare calendar using EaseMyTrip array format", async () => {
      const mockCalendar = [
        { DepDate: "2026-11-26", TtlFre: "7217", AirCode: "IndiGo" },
        { DepDate: "2026-11-27", TtlFre: "7217", AirCode: "IndiGo" },
      ];

      (curlFetch as any).mockResolvedValueOnce({
        statusCode: 200,
        data: mockCalendar,
        rawText: JSON.stringify(mockCalendar),
      });

      const days = await adapter.getFareCalendar({
        origin: "DEL",
        destination: "BOM",
        month: "2026-11",
        cabin: "economy",
        tripType: "one_way",
        passengers: 1,
      });

      expect(days).toHaveLength(2);
      expect(days[0].date).toBe("2026-11-26");
      expect(days[0].fare).toBe(7217);
      expect(days[0].isCalendarEstimate).toBe(true);
    });

    it("should not support route graph", async () => {
      await expect(adapter.getRouteGraph({} as any)).rejects.toThrow(
        "EaseMyTrip does not support route graph"
      );
    });

    it("should perform health check", async () => {
      (curlFetch as any).mockResolvedValueOnce({
        statusCode: 200,
        data: [{ DepDate: "2026-11-26", TtlFre: "7217" }],
        rawText: "[]",
      });

      const health = await adapter.healthCheck();
      expect(health.healthy).toBe(true);
    });
  });

  describe("IxigoAdapter", () => {
    let adapter: IxigoAdapter;

    beforeEach(() => {
      adapter = new IxigoAdapter({
        baseUrl: "https://www.ixigo.com",
        headers: {},
        rateLimit: { requestsPerMinute: 15, requestsPerDay: 300 },
      });
    });

    it("should initialize correctly", async () => {
      await adapter.initialize();
      expect(adapter.initialized).toBe(true);
    });

    it("should parse route graph data", async () => {
      const mockIxigo = {
        data: {
          going: {
            origin: "DEL",
            destination: "BOM",
            startDate: "30-11-2026",
            endDate: "30-11-2027",
            results: [
              {
                airline: "IndiGo",
                airlineCode: "6E",
                flightNumber: "6E320",
                date: "03-12-2026",
                found: 1793630479000,
                fare: 7217.0,
              },
            ],
            ranges: {
              G: [3000, 6000],
              Y: [6001, 8000],
              R: [8001, 15000],
            },
          },
        },
      };

      (curlFetch as any).mockResolvedValueOnce({
        statusCode: 200,
        data: mockIxigo,
        rawText: JSON.stringify(mockIxigo),
      });

      const res = await adapter.getRouteGraph({
        origin: "DEL",
        destination: "BOM",
        startDate: "30112026",
        endDate: "30112027",
        cabin: "economy",
      });

      expect(res.dataPoints).toHaveLength(1);
      expect(res.dataPoints[0].date).toBe("2026-12-03");
      expect(res.dataPoints[0].fare).toBe(7217);
      expect(res.dataPoints[0].airlineCode).toBe("6E");
      expect(res.isRouteGraphEstimate).toBe(true);
      expect(res.ranges?.typicalMax).toBe(8000);
    });

    it("should not support flight search", async () => {
      await expect(adapter.searchFlights({} as any)).rejects.toThrow(
        "ixigo does not support flight search"
      );
    });

    it("should not support fare calendar", async () => {
      await expect(adapter.getFareCalendar({} as any)).rejects.toThrow(
        "ixigo does not support fare calendar"
      );
    });

    it("should not support airport search", async () => {
      await expect(adapter.searchAirports("JFK")).rejects.toThrow(
        "ixigo does not support airport search"
      );
    });
  });

  describe("ProviderRegistry", () => {
    let registry: ProviderRegistry;

    beforeEach(() => {
      registry = new ProviderRegistry();
    });

    it("should initialize all enabled providers", async () => {
      await registry.initialize();
      const adapters = registry.getAllAdapters();
      expect(adapters.length).toBeGreaterThan(0);
    });

    it("should get adapter by name", async () => {
      await registry.initialize();
      const adapter = registry.getAdapter("skyscanner");
      expect(adapter).toBeDefined();
      expect(adapter?.name).toBe("skyscanner");
    });

    it("should get providers by type", async () => {
      await registry.initialize();
      const flightAdapters = registry.getAdaptersByType("flight_availability");
      expect(flightAdapters.length).toBeGreaterThan(0);
    });

    it("should health check all providers", async () => {
      await registry.initialize();
      const health = await registry.healthCheckAll();
      expect(health).toBeDefined();
    });

    it("should close all adapters", async () => {
      await registry.initialize();
      await registry.closeAll();
      expect(registry.getAllAdapters().length).toBe(0);
    });
  });

  describe("ProviderService", () => {
    let service: ProviderService;

    beforeEach(() => {
      service = new ProviderService();
    });

    it("should initialize", async () => {
      await service.initialize();
      expect((service as any).initialized).toBe(true);
    });

    it("should search airports via Skyscanner", async () => {
      await service.initialize();
      const results = await service.searchAirports("JFK", 5);
      expect(Array.isArray(results)).toBe(true);
    });

    it("should search flights across providers", async () => {
      await service.initialize();
      const results = await service.searchFlights({
        origin: "JFK",
        destination: "LIS",
        departureDate: "2027-03-14",
        returnDate: "2027-03-21",
        tripType: "round_trip",
        passengers: 1,
        cabin: "economy",
      });
      expect(Array.isArray(results)).toBe(true);
    });

    it("should get fare calendar", async () => {
      await service.initialize();
      const results = await service.getFareCalendar({
        origin: "JFK",
        destination: "LIS",
        month: "2027-03",
        cabin: "economy",
        tripType: "round_trip",
        passengers: 1,
      });
      expect(Array.isArray(results)).toBe(true);
    });

    it("should get route graph", async () => {
      await service.initialize();
      const result = await service.getRouteGraph({
        origin: "JFK",
        destination: "LIS",
        startDate: "2027-03-14",
        endDate: "2027-04-14",
        cabin: "economy",
      });
      expect(result === null || typeof result === "object").toBe(true);
    });
  });
});

describe("Provider Health Checks", () => {
  it("should report healthy status for working providers", async () => {
    const registry = new ProviderRegistry();
    await registry.initialize();
    const healthMap = await registry.healthCheckAll();

    for (const [, health] of Object.entries(healthMap)) {
      expect(health).toHaveProperty("healthy");
      expect(health).toHaveProperty("lastChecked");
      expect(health.lastChecked).toBeInstanceOf(Date);
    }
  });
});

describe("Retry Logic", () => {
  it("should retry on transient errors", async () => {
    const { withRetry } = await import("@/server/providers/base");
    let attempts = 0;

    const result = await withRetry(
      async () => {
        attempts++;
        if (attempts < 3) {
          throw new Error("ETIMEDOUT");
        }
        return "success";
      },
      { maxRetries: 3, baseDelayMs: 10 }
    );

    expect(result).toBe("success");
    expect(attempts).toBe(3);
  });

  it("should not retry on non-retryable errors", async () => {
    const { withRetry } = await import("@/server/providers/base");

    await expect(
      withRetry(
        async () => {
          throw new Error("Invalid input");
        },
        { maxRetries: 3, baseDelayMs: 10 }
      )
    ).rejects.toThrow("Invalid input");
  });

  it("should respect max retries", async () => {
    const { withRetry } = await import("@/server/providers/base");
    let attempts = 0;

    await expect(
      withRetry(
        async () => {
          attempts++;
          throw new Error("ETIMEDOUT");
        },
        { maxRetries: 2, baseDelayMs: 10 }
      )
    ).rejects.toThrow("ETIMEDOUT");

    expect(attempts).toBe(3); // Initial + 2 retries
  });
});
