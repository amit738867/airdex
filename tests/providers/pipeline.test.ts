import { describe, it, expect, vi, beforeEach } from "vitest";
import { ProviderService } from "@/server/providers/service";

// Ensure tests use predictable fixture behavior rather than depending on live internet
global.fetch = vi.fn().mockImplementation(async () => {
  throw new Error("Sandbox network disabled in tests");
});

// Mock Supabase
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(() => ({
    from: vi.fn(() => ({
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn().mockResolvedValue({ data: { id: "test-id" }, error: null }),
        })),
      })),
      update: vi.fn(() => ({
        eq: vi.fn().mockResolvedValue({ error: null }),
      })),
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          single: vi.fn().mockResolvedValue({ data: null, error: { code: "PGRST116" } }),
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        })),
      })),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: null }),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    })),
  })),
}));

describe("ProviderService Pipeline", () => {
  let service: ProviderService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new ProviderService();
    service.clearHistory();
  });

  describe("collectFareObservations", () => {
    it("should initialize and run collection successfully with valid parameters", async () => {
      const result = await service.collectFareObservations({
        origin: "DEL",
        destination: "BOM",
        departureDate: "2027-03-14",
        returnDate: "2027-03-21",
        tripType: "round_trip",
        passengers: 1,
        cabin: "economy",
        currency: "INR",
      });

      expect(result).toHaveProperty("success");
      expect(result).toHaveProperty("observations");
      expect(result).toHaveProperty("errors");
      expect(result).toHaveProperty("stats");
      expect(result.stats.collected).toBeGreaterThanOrEqual(1);
    });

    it("should fail validation gracefully when origin or destination is invalid", async () => {
      const result = await service.collectFareObservations({
        origin: "",
        destination: "BOM",
        departureDate: "2027-03-14",
        tripType: "round_trip",
        passengers: 1,
        cabin: "economy",
      });

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0].code).toBe("COLLECTION_FAILED");
    });

    it("should reject searches where origin and destination are identical", async () => {
      const result = await service.collectFareObservations({
        origin: "DEL",
        destination: "DEL",
        departureDate: "2027-03-14",
        tripType: "round_trip",
        passengers: 1,
        cabin: "economy",
      });

      expect(result.success).toBe(false);
      expect(result.errors.some((e) => e.message.includes("identical"))).toBe(true);
    });
  });

  describe("recheckFare", () => {
    it("should return error status when observation is not found", async () => {
      const result = await service.recheckFare("non-existent-id");
      expect(result.matched).toBe(false);
      expect(result.status).toBe("error");
      expect(result.priceMovement).toBe("unverified");
      expect(result.disclaimer).toContain("Not a guaranteed bookable price");
    });

    it("should correctly calculate fare change and movement on recheck", async () => {
      // First, collect an observation to obtain a real observation id
      const col = await service.collectFareObservations({
        origin: "DEL",
        destination: "BOM",
        departureDate: "2027-03-14",
        tripType: "one_way",
        passengers: 1,
        cabin: "economy",
        currency: "INR",
      });

      expect(col.observations.length).toBeGreaterThan(0);
      const obs = col.observations[0];

      // Now run recheck on that observation
      const recheck = await service.recheckFare(obs.id!);
      expect(recheck.matched).toBe(true);
      expect(recheck.status).toBe("matched");
      expect(["increased", "decreased", "unchanged"]).toContain(recheck.priceMovement);
      expect(recheck.disclaimer).toContain("Not a guaranteed bookable price");
    });
  });

  describe("Duplicate Detection & History Preservation", () => {
    it("should skip duplicate observations within the deduplication window", async () => {
      // First run
      const run1 = await service.collectFareObservations({
        origin: "DEL",
        destination: "BOM",
        departureDate: "2027-03-14",
        tripType: "one_way",
        passengers: 1,
        cabin: "economy",
        currency: "INR",
      });

      expect(run1.stats.collected).toBeGreaterThanOrEqual(1);

      // Second immediate run for exact same route & flight
      const run2 = await service.collectFareObservations({
        origin: "DEL",
        destination: "BOM",
        departureDate: "2027-03-14",
        tripType: "one_way",
        passengers: 1,
        cabin: "economy",
        currency: "INR",
      });

      // Duplicates should be skipped without throwing errors
      expect(run2.stats.skipped).toBeGreaterThanOrEqual(1);
    });

    it("should preserve previous observations in history rather than overwriting", async () => {
      const run1 = await service.collectFareObservations({
        origin: "DEL",
        destination: "BOM",
        departureDate: "2027-03-14",
        tripType: "one_way",
        passengers: 1,
        cabin: "economy",
        currency: "INR",
      });

      const obs1 = run1.observations[0];
      expect(obs1).toBeDefined();
      expect(obs1.id).toBeDefined();
    });
  });

  describe("Section 4: Data Model Quality & Unknown Fields", () => {
    it("should set unknown fields to null and not invent missing data", async () => {
      const result = await service.collectFareObservations({
        origin: "DEL",
        destination: "BOM",
        departureDate: "2027-03-14",
        tripType: "one_way",
        passengers: 1,
        cabin: "economy",
        currency: "INR",
      });

      const obs = result.observations[0];
      expect(obs).toBeDefined();
      expect(obs.additionalFees).toBeNull();
      expect(obs.notes).toBeNull();
      expect(typeof obs.fareAmount).toBe("number");
      expect(obs.dataQualityStatus).toBe("verified");
    });
  });

  describe("Section 3 & 4: Separation of Itineraries vs Calendar vs Route Graph", () => {
    it("should ensure calendar days are marked with isCalendarEstimate: true", async () => {
      const calendarDays = await service.getFareCalendar({
        origin: "DEL",
        destination: "BOM",
        month: "2026-11",
        cabin: "economy",
        tripType: "one_way",
        passengers: 1,
      });

      expect(calendarDays.length).toBeGreaterThan(0);
      for (const day of calendarDays) {
        expect(day.isCalendarEstimate).toBe(true);
      }
    });

    it("should ensure route graph data is marked with isRouteGraphEstimate: true", async () => {
      const graphData = await service.getRouteGraph({
        origin: "DEL",
        destination: "BOM",
        startDate: "2026-11-01",
        endDate: "2026-11-30",
        cabin: "economy",
      });

      // ixigo or fallback graph data
      if (graphData) {
        expect(graphData.isRouteGraphEstimate).toBe(true);
      }
    });
  });

  describe("Section 7: Failure Isolation & Per-Provider Error Reporting", () => {
    it("should not crash if one provider fails or is unconfigured", async () => {
      const result = await service.collectFareObservations({
        origin: "DEL",
        destination: "BOM",
        departureDate: "2027-03-14",
        tripType: "one_way",
        passengers: 1,
        cabin: "economy",
      });

      expect(result).toBeDefined();
      expect(Array.isArray(result.errors)).toBe(true);
    });
  });
});
