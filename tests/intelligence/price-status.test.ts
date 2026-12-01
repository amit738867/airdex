import { describe, it, expect } from "vitest";
import { classifyPriceStatus } from "@/domain/intelligence/price-status";
import type { DescriptiveFareMetrics } from "@/domain/intelligence/metrics";

describe("Price Status & Explainability (Phase 6)", () => {
  const readyMetrics: DescriptiveFareMetrics = {
    observationCount: 15,
    minimumSampleSize: 5,
    hasEnoughHistory: true,
    minFare: 5500,
    maxFare: 8500,
    medianFare: 7000,
    p25Fare: 6200,
    p75Fare: 7800,
    iqr: 1600,
    meanFare: 6980,
    mostRecentObservationAt: new Date("2026-11-02T12:00:00Z"),
    oldestObservationAt: new Date("2026-10-05T12:00:00Z"),
    currency: "INR",
  };

  const insufficientMetrics: DescriptiveFareMetrics = {
    observationCount: 2,
    minimumSampleSize: 5,
    hasEnoughHistory: false,
    minFare: 6000,
    maxFare: 6500,
    medianFare: 6250,
    p25Fare: null,
    p75Fare: null,
    iqr: null,
    meanFare: 6250,
    mostRecentObservationAt: new Date("2026-11-02T12:00:00Z"),
    oldestObservationAt: new Date("2026-11-01T12:00:00Z"),
    currency: "INR",
  };

  it("should show 'Not enough history yet' when below minimum threshold", () => {
    const res = classifyPriceStatus(6100, insufficientMetrics);
    expect(res.status).toBeNull();
    expect(res.statusLabel).toBe("Not enough history yet");
    expect(res.hasEnoughHistory).toBe(false);
    expect(res.certaintyLevel).toBe("insufficient");
    expect(res.plainExplanation).toContain("Only 2 observations recorded");
    expect(res.plainExplanation).toContain("At least 5 observations are required");
  });

  it("should classify fare as 'Below usual' when current fare is below p25", () => {
    const currentFare = 5800; // Below p25 = 6200
    const res = classifyPriceStatus(currentFare, readyMetrics, { windowDays: 30 });

    expect(res.status).toBe("below_usual");
    expect(res.statusLabel).toBe("Below usual");
    expect(res.hasEnoughHistory).toBe(true);
    expect(res.currentFare).toBe(5800);
    expect(res.baselineFare).toBe(7000);
    expect(res.typicalRange).toEqual([6200, 7800]);
    expect(res.plainExplanation).toContain("lower than the typical range of ₹6,200 – ₹7,800");
  });

  it("should classify fare as 'Above usual' when current fare is above p75", () => {
    const currentFare = 8200; // Above p75 = 7800
    const res = classifyPriceStatus(currentFare, readyMetrics, { windowDays: 30 });

    expect(res.status).toBe("above_usual");
    expect(res.statusLabel).toBe("Above usual");
    expect(res.plainExplanation).toContain("higher than the typical range of ₹6,200 – ₹7,800");
  });

  it("should classify fare as 'Typical' when current fare is within [p25, p75]", () => {
    const currentFare = 6900; // Between 6200 and 7800
    const res = classifyPriceStatus(currentFare, readyMetrics, { windowDays: 30 });

    expect(res.status).toBe("typical");
    expect(res.statusLabel).toBe("Typical");
    expect(res.plainExplanation).toContain("falls within the typical range of ₹6,200 – ₹7,800");
  });

  it("should handle degenerate cases where p25 === p75 with a buffer fallback", () => {
    const identicalFaresMetrics: DescriptiveFareMetrics = {
      ...readyMetrics,
      p25Fare: 7000,
      p75Fare: 7000,
      medianFare: 7000,
    };

    const res = classifyPriceStatus(6500, identicalFaresMetrics, { bufferPercent: 5 });
    expect(res.typicalRange).toBeDefined();
    expect(res.typicalRange![0]).toBeLessThan(7000);
    expect(res.typicalRange![1]).toBeGreaterThan(7000);
    expect(res.status).toBe("below_usual");
  });

  it("should reflect appropriate certainty levels based on sample count", () => {
    const smallRes = classifyPriceStatus(7000, { ...readyMetrics, observationCount: 6 });
    expect(smallRes.certaintyLevel).toBe("indicative");

    const modRes = classifyPriceStatus(7000, { ...readyMetrics, observationCount: 15 });
    expect(modRes.certaintyLevel).toBe("moderate");

    const highRes = classifyPriceStatus(7000, { ...readyMetrics, observationCount: 30 });
    expect(highRes.certaintyLevel).toBe("high");
  });
});

