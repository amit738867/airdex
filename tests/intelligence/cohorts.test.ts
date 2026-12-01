import { describe, it, expect } from "vitest";
import {
  generateCohortKey,
  checkCohortComparability,
  identifyCohortLimitations,
  type FareCohortCriteria,
} from "@/domain/intelligence/cohorts";

describe("Comparable Fare Cohorts (Phase 6)", () => {
  const baseCriteria: FareCohortCriteria = {
    originAirport: "DEL",
    destinationAirport: "BOM",
    departureDate: "2026-11-30",
    returnDate: null,
    tripType: "one_way",
    cabin: "economy",
    passengers: 1,
    currency: "INR",
    baggageIncluded: true,
    refundable: false,
  };

  it("should generate deterministic cohort keys", () => {
    const key1 = generateCohortKey(baseCriteria);
    const key2 = generateCohortKey({ ...baseCriteria });
    expect(key1).toBe(key2);
    expect(key1).toContain("DEL::BOM::2026-11-30::OW::one_way::economy::PAX1::INR::BAG::NONREF");
  });

  it("should confirm comparability when all criteria match", () => {
    const candidate: FareCohortCriteria = { ...baseCriteria };
    const res = checkCohortComparability(baseCriteria, candidate);
    expect(res.comparable).toBe(true);
    expect(res.discrepancies).toHaveLength(0);
  });

  it("should reject comparison between different routes", () => {
    const candidate: FareCohortCriteria = { ...baseCriteria, destinationAirport: "BLR" };
    const res = checkCohortComparability(baseCriteria, candidate);
    expect(res.comparable).toBe(false);
    expect(res.discrepancies[0]).toContain("Destination airport mismatch");
  });

  it("should reject comparison between different travel dates", () => {
    const candidate: FareCohortCriteria = { ...baseCriteria, departureDate: "2026-12-01" };
    const res = checkCohortComparability(baseCriteria, candidate);
    expect(res.comparable).toBe(false);
    expect(res.discrepancies[0]).toContain("Departure date mismatch");
  });

  it("should reject comparison between different cabins", () => {
    const candidate: FareCohortCriteria = { ...baseCriteria, cabin: "business" };
    const res = checkCohortComparability(baseCriteria, candidate);
    expect(res.comparable).toBe(false);
    expect(res.discrepancies[0]).toContain("Cabin class mismatch");
  });

  it("should reject comparison between different currencies", () => {
    const candidate: FareCohortCriteria = { ...baseCriteria, currency: "USD" };
    const res = checkCohortComparability(baseCriteria, candidate);
    expect(res.comparable).toBe(false);
    expect(res.discrepancies[0]).toContain("Currency mismatch");
  });

  it("should never compare basic fare without baggage to checked baggage without explanation", () => {
    const candidate: FareCohortCriteria = { ...baseCriteria, baggageIncluded: false };
    const res = checkCohortComparability(baseCriteria, candidate);
    expect(res.comparable).toBe(false);
    expect(res.discrepancies.some((d) => d.includes("Baggage allowance mismatch"))).toBe(true);
  });

  it("should never compare refundable fare to non-refundable without explanation", () => {
    const candidate: FareCohortCriteria = { ...baseCriteria, refundable: true };
    const res = checkCohortComparability(baseCriteria, candidate);
    expect(res.comparable).toBe(false);
    expect(res.discrepancies.some((d) => d.includes("Flexibility mismatch"))).toBe(true);
  });

  it("should document cohort limitations when baggage or refundability is unspecified", () => {
    const unspecCriteria: FareCohortCriteria = {
      ...baseCriteria,
      baggageIncluded: null,
      refundable: null,
    };
    const limitations = identifyCohortLimitations(unspecCriteria);
    expect(limitations.length).toBeGreaterThanOrEqual(2);
    expect(limitations.some((l) => l.field === "baggage")).toBe(true);
    expect(limitations.some((l) => l.field === "refundable")).toBe(true);
  });
});

