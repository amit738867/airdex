import { describe, it, expect } from "vitest";
import {
  calculateDescriptiveMetrics,
  calculatePercentile,
  DEFAULT_MINIMUM_SAMPLE_SIZE,
} from "@/domain/intelligence/metrics";

describe("Descriptive Historical Metrics (Phase 6)", () => {
  describe("Hand-Calculated Fixtures", () => {
    // Hand-calculated dataset:
    // Values: [4200, 4500, 5000, 6000, 7000]
    // N = 5
    // Min = 4200, Max = 7000
    // Sum = 26700 -> Mean = 26700 / 5 = 5340
    // Median (index 2) = 5000
    // 25th percentile (index 0.25 * 4 = 1) = 4500
    // 75th percentile (index 0.75 * 4 = 3) = 6000
    // IQR = 6000 - 4500 = 1500
    const fixtureData = [
      { fareAmount: 4200, observedAt: "2026-11-01T08:00:00Z" },
      { fareAmount: 4500, observedAt: "2026-11-02T12:00:00Z" },
      { fareAmount: 5000, observedAt: "2026-11-03T14:00:00Z" },
      { fareAmount: 6000, observedAt: "2026-11-04T16:00:00Z" },
      { fareAmount: 7000, observedAt: "2026-11-05T18:00:00Z" },
    ];

    it("should match exact hand-calculated statistical metrics", () => {
      const metrics = calculateDescriptiveMetrics(fixtureData, { minimumSampleSize: 5 });

      expect(metrics.observationCount).toBe(5);
      expect(metrics.hasEnoughHistory).toBe(true);
      expect(metrics.minFare).toBe(4200);
      expect(metrics.maxFare).toBe(7000);
      expect(metrics.meanFare).toBe(5340);
      expect(metrics.medianFare).toBe(5000);
      expect(metrics.p25Fare).toBe(4500);
      expect(metrics.p75Fare).toBe(6000);
      expect(metrics.iqr).toBe(1500);
      expect(metrics.oldestObservationAt).toEqual(new Date("2026-11-01T08:00:00Z"));
      expect(metrics.mostRecentObservationAt).toEqual(new Date("2026-11-05T18:00:00Z"));
    });

    it("should calculate exact percentiles with linear interpolation", () => {
      const sorted = [10, 20, 30, 40, 50];
      expect(calculatePercentile(sorted, 0)).toBe(10);
      expect(calculatePercentile(sorted, 50)).toBe(30);
      expect(calculatePercentile(sorted, 100)).toBe(50);
      expect(calculatePercentile(sorted, 25)).toBe(20);
      expect(calculatePercentile(sorted, 75)).toBe(40);
    });
  });

  describe("Minimum Sample Threshold Behavior", () => {
    it("should flag hasEnoughHistory = false when sample size is below threshold", () => {
      const smallSample = [
        { fareAmount: 6101, observedAt: "2026-11-01T10:00:00Z" },
        { fareAmount: 7116, observedAt: "2026-11-02T10:00:00Z" },
        { fareAmount: 7217, observedAt: "2026-11-03T10:00:00Z" },
      ];

      const metrics = calculateDescriptiveMetrics(smallSample, { minimumSampleSize: 5 });

      expect(metrics.observationCount).toBe(3);
      expect(metrics.minimumSampleSize).toBe(5);
      expect(metrics.hasEnoughHistory).toBe(false);
      expect(metrics.p25Fare).toBeNull();
      expect(metrics.p75Fare).toBeNull();
      expect(metrics.iqr).toBeNull();
      // Still provides factual count and min/max
      expect(metrics.minFare).toBe(6101);
      expect(metrics.maxFare).toBe(7217);
    });

    it("should handle empty observations cleanly without NaN or exceptions", () => {
      const metrics = calculateDescriptiveMetrics([]);
      expect(metrics.observationCount).toBe(0);
      expect(metrics.hasEnoughHistory).toBe(false);
      expect(metrics.minFare).toBeNull();
      expect(metrics.maxFare).toBeNull();
      expect(metrics.medianFare).toBeNull();
      expect(metrics.meanFare).toBeNull();
      expect(metrics.mostRecentObservationAt).toBeNull();
    });
  });

  describe("Timezone & Date Boundary Handling", () => {
    it("should correctly sort observations across UTC and midnight boundaries", () => {
      const unsorted = [
        { fareAmount: 6000, observedAt: "2026-11-02T01:30:00Z" },
        { fareAmount: 5000, observedAt: "2026-11-01T23:45:00Z" },
        { fareAmount: 5500, observedAt: "2026-11-02T00:05:00Z" },
        { fareAmount: 6200, observedAt: "2026-11-02T15:20:00Z" },
        { fareAmount: 5800, observedAt: "2026-11-02T08:10:00Z" },
      ];

      const metrics = calculateDescriptiveMetrics(unsorted, { minimumSampleSize: 5 });

      expect(metrics.oldestObservationAt).toEqual(new Date("2026-11-01T23:45:00Z"));
      expect(metrics.mostRecentObservationAt).toEqual(new Date("2026-11-02T15:20:00Z"));
      expect(metrics.observationCount).toBe(5);
    });
  });
});
