export const DEFAULT_MINIMUM_SAMPLE_SIZE = 5;

export interface CohortMetricsOptions {
  minimumSampleSize?: number;
  windowDays?: number;
}

export interface DescriptiveFareMetrics {
  observationCount: number;
  minimumSampleSize: number;
  hasEnoughHistory: boolean;
  minFare: number | null;
  maxFare: number | null;
  medianFare: number | null;
  p25Fare: number | null;
  p75Fare: number | null;
  iqr: number | null;
  meanFare: number | null;
  mostRecentObservationAt: Date | null;
  oldestObservationAt: Date | null;
  currency: string;
}

export interface RawObservationInput {
  fareAmount: number;
  observedAt: Date | string;
  currency?: string;
  isValid?: boolean;
}

/**
 * Calculates accurate descriptive metrics for a cohort of fare observations.
 * If the observation count is below the minimum threshold, hasEnoughHistory is false
 * and percentiles/medians should not be cited as statistically authoritative.
 */
export function calculateDescriptiveMetrics(
  observations: RawObservationInput[],
  options: CohortMetricsOptions = {}
): DescriptiveFareMetrics {
  const minThreshold = options.minimumSampleSize ?? DEFAULT_MINIMUM_SAMPLE_SIZE;

  // Filter valid observations with positive fares
  const valid = observations
    .filter((o) => (o.isValid !== false) && typeof o.fareAmount === "number" && o.fareAmount > 0 && !isNaN(o.fareAmount))
    .sort((a, b) => new Date(a.observedAt).getTime() - new Date(b.observedAt).getTime());

  const count = valid.length;
  const currency = valid[0]?.currency || "INR";

  if (count === 0) {
    return {
      observationCount: 0,
      minimumSampleSize: minThreshold,
      hasEnoughHistory: false,
      minFare: null,
      maxFare: null,
      medianFare: null,
      p25Fare: null,
      p75Fare: null,
      iqr: null,
      meanFare: null,
      mostRecentObservationAt: null,
      oldestObservationAt: null,
      currency,
    };
  }

  const oldestDate = new Date(valid[0].observedAt);
  const mostRecentDate = new Date(valid[valid.length - 1].observedAt);

  // If count is less than minimum sample threshold, report raw counts and min/max but flag hasEnoughHistory = false
  const fares = valid.map((o) => o.fareAmount).sort((a, b) => a - b);
  const minFare = fares[0];
  const maxFare = fares[fares.length - 1];
  const sum = fares.reduce((acc, val) => acc + val, 0);
  const meanFare = Math.round((sum / count) * 100) / 100;

  if (count < minThreshold) {
    return {
      observationCount: count,
      minimumSampleSize: minThreshold,
      hasEnoughHistory: false,
      minFare,
      maxFare,
      medianFare: calculatePercentile(fares, 50),
      p25Fare: null,
      p75Fare: null,
      iqr: null,
      meanFare,
      mostRecentObservationAt: mostRecentDate,
      oldestObservationAt: oldestDate,
      currency,
    };
  }

  const medianFare = calculatePercentile(fares, 50);
  const p25Fare = calculatePercentile(fares, 25);
  const p75Fare = calculatePercentile(fares, 75);
  const iqr = p75Fare !== null && p25Fare !== null ? Math.round((p75Fare - p25Fare) * 100) / 100 : null;

  return {
    observationCount: count,
    minimumSampleSize: minThreshold,
    hasEnoughHistory: true,
    minFare,
    maxFare,
    medianFare,
    p25Fare,
    p75Fare,
    iqr,
    meanFare,
    mostRecentObservationAt: mostRecentDate,
    oldestObservationAt: oldestDate,
    currency,
  };
}

/**
 * Calculates the p-th percentile from an already sorted array of numbers
 * using standard linear interpolation between ranks.
 */
export function calculatePercentile(sortedValues: number[], percentile: number): number | null {
  if (sortedValues.length === 0) return null;
  if (percentile <= 0) return sortedValues[0];
  if (percentile >= 100) return sortedValues[sortedValues.length - 1];

  // Rank index based on continuous percentile
  const index = (percentile / 100) * (sortedValues.length - 1);
  const lower = Math.floor(index);
  const upper = Math.ceil(index);
  const weight = index - lower;

  if (lower === upper) {
    return Math.round(sortedValues[lower] * 100) / 100;
  }

  const interpolated = sortedValues[lower] * (1 - weight) + sortedValues[upper] * weight;
  return Math.round(interpolated * 100) / 100;
}

