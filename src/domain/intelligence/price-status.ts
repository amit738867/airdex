import type { DescriptiveFareMetrics } from "./metrics";

export type PriceStatus = "below_usual" | "typical" | "above_usual" | "insufficient_data";

export interface PriceClassificationResult {
  status: PriceStatus | null;
  statusLabel: string;
  hasEnoughHistory: boolean;
  currentFare: number;
  baselineFare: number | null;
  baselineType: "median" | "none";
  typicalRange: [number, number] | null;
  comparisonWindowDays: number;
  sampleCount: number;
  minimumSampleSize: number;
  currency: string;
  plainExplanation: string;
  certaintyLevel: "insufficient" | "indicative" | "moderate" | "high";
  certaintyDisclaimer: string;
}

export interface ClassifyPriceOptions {
  windowDays?: number;
  bufferPercent?: number; // e.g. 5% fallback buffer when p25 === p75
}

/**
 * Classifies a current fare observation against a cohort's historical baseline.
 * Follows strict statistical explainability rules:
 * - If sample size < threshold: returns status = null and label = "Not enough history yet"
 * - If sample size >= threshold: classifies based on 25th-75th percentile typical range
 */
export function classifyPriceStatus(
  currentFare: number,
  metrics: DescriptiveFareMetrics,
  options: ClassifyPriceOptions = {}
): PriceClassificationResult {
  const windowDays = options.windowDays ?? 30;
  const currencySymbol = metrics.currency === "INR" ? "₹" : metrics.currency === "USD" ? "$" : `${metrics.currency} `;

  // 1. Check for minimum sample size threshold
  if (!metrics.hasEnoughHistory || metrics.observationCount < metrics.minimumSampleSize) {
    return {
      status: null,
      statusLabel: "Not enough history yet",
      hasEnoughHistory: false,
      currentFare,
      baselineFare: metrics.medianFare,
      baselineType: metrics.medianFare !== null ? "median" : "none",
      typicalRange: null,
      comparisonWindowDays: windowDays,
      sampleCount: metrics.observationCount,
      minimumSampleSize: metrics.minimumSampleSize,
      currency: metrics.currency,
      plainExplanation: `Only ${metrics.observationCount} observation${metrics.observationCount === 1 ? "" : "s"} recorded for this comparable cohort. At least ${metrics.minimumSampleSize} observations are required to establish an honest baseline without guessing.`,
      certaintyLevel: "insufficient",
      certaintyDisclaimer: "Descriptive history only. Fares change frequently and small sample sizes do not imply statistical certainty.",
    };
  }

  // 2. Establish typical baseline range
  let lowerBound = metrics.p25Fare ?? metrics.minFare ?? currentFare;
  let upperBound = metrics.p75Fare ?? metrics.maxFare ?? currentFare;

  // Handle degenerate cases where p25 === p75 (e.g. all observed fares identical)
  if (lowerBound === upperBound && metrics.medianFare !== null) {
    const buffer = metrics.medianFare * (options.bufferPercent ? options.bufferPercent / 100 : 0.05);
    lowerBound = Math.round((metrics.medianFare - buffer) * 100) / 100;
    upperBound = Math.round((metrics.medianFare + buffer) * 100) / 100;
  }

  const typicalRange: [number, number] = [lowerBound, upperBound];

  // Determine certainty level based on sample count
  let certaintyLevel: "indicative" | "moderate" | "high" = "indicative";
  if (metrics.observationCount >= 25) {
    certaintyLevel = "high";
  } else if (metrics.observationCount >= 10) {
    certaintyLevel = "moderate";
  }

  // 3. Classify relative to range
  if (currentFare < lowerBound) {
    return {
      status: "below_usual",
      statusLabel: "Below usual",
      hasEnoughHistory: true,
      currentFare,
      baselineFare: metrics.medianFare,
      baselineType: "median",
      typicalRange,
      comparisonWindowDays: windowDays,
      sampleCount: metrics.observationCount,
      minimumSampleSize: metrics.minimumSampleSize,
      currency: metrics.currency,
      plainExplanation: `The observed fare of ${currencySymbol}${currentFare.toLocaleString()} is lower than the typical range of ${currencySymbol}${lowerBound.toLocaleString()} – ${currencySymbol}${upperBound.toLocaleString()} based on ${metrics.observationCount} observations over the last ${windowDays} days.`,
      certaintyLevel,
      certaintyDisclaimer: "Observed fare from recent provider observations. Does not guarantee future price stability or seat availability.",
    };
  }

  if (currentFare > upperBound) {
    return {
      status: "above_usual",
      statusLabel: "Above usual",
      hasEnoughHistory: true,
      currentFare,
      baselineFare: metrics.medianFare,
      baselineType: "median",
      typicalRange,
      comparisonWindowDays: windowDays,
      sampleCount: metrics.observationCount,
      minimumSampleSize: metrics.minimumSampleSize,
      currency: metrics.currency,
      plainExplanation: `The observed fare of ${currencySymbol}${currentFare.toLocaleString()} is higher than the typical range of ${currencySymbol}${lowerBound.toLocaleString()} – ${currencySymbol}${upperBound.toLocaleString()} based on ${metrics.observationCount} observations over the last ${windowDays} days.`,
      certaintyLevel,
      certaintyDisclaimer: "Observed fare from recent provider observations. Does not guarantee future price stability or seat availability.",
    };
  }

  return {
    status: "typical",
    statusLabel: "Typical",
    hasEnoughHistory: true,
    currentFare,
    baselineFare: metrics.medianFare,
    baselineType: "median",
    typicalRange,
    comparisonWindowDays: windowDays,
    sampleCount: metrics.observationCount,
    minimumSampleSize: metrics.minimumSampleSize,
    currency: metrics.currency,
    plainExplanation: `The observed fare of ${currencySymbol}${currentFare.toLocaleString()} falls within the typical range of ${currencySymbol}${lowerBound.toLocaleString()} – ${currencySymbol}${upperBound.toLocaleString()} based on ${metrics.observationCount} observations over the last ${windowDays} days.`,
    certaintyLevel,
    certaintyDisclaimer: "Observed fare from recent provider observations. Does not guarantee future price stability or seat availability.",
  };
}

