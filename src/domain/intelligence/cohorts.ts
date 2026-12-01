import type { CabinClass, TripType } from "@/domain/airfare/types";

/**
 * Criteria that define an exact comparable airfare cohort.
 * Observations must match on these criteria to be grouped together.
 */
export interface FareCohortCriteria {
  originAirport: string;
  destinationAirport: string;
  departureDate: string; // ISO YYYY-MM-DD
  returnDate?: string | null; // ISO YYYY-MM-DD for round trips
  tripType: TripType;
  cabin: CabinClass;
  passengers: number;
  currency: string;
  baggageIncluded?: boolean | null; // true if checked baggage is included
  refundable?: boolean | null; // true if refundable/flexible fare
}

export interface CohortLimitation {
  field: string;
  description: string;
  severity: "info" | "warning";
}

export interface FareCohort {
  key: string;
  criteria: FareCohortCriteria;
  description: string;
  limitations: CohortLimitation[];
}

/**
 * Generates a unique, deterministic string key for a comparable cohort.
 */
export function generateCohortKey(criteria: FareCohortCriteria): string {
  const parts = [
    criteria.originAirport.toUpperCase(),
    criteria.destinationAirport.toUpperCase(),
    criteria.departureDate,
    criteria.returnDate || "OW",
    criteria.tripType,
    criteria.cabin,
    `PAX${criteria.passengers}`,
    criteria.currency.toUpperCase(),
    criteria.baggageIncluded === true ? "BAG" : criteria.baggageIncluded === false ? "NOBAG" : "BAG_UNSPECIFIED",
    criteria.refundable === true ? "REF" : criteria.refundable === false ? "NONREF" : "REF_UNSPECIFIED",
  ];
  return parts.join("::");
}

/**
 * Checks whether two fare observations are strictly comparable.
 * If not comparable, returns an array of specific discrepancies.
 */
export function checkCohortComparability(
  a: FareCohortCriteria,
  b: FareCohortCriteria
): { comparable: boolean; discrepancies: string[] } {
  const discrepancies: string[] = [];

  if (a.originAirport.toUpperCase() !== b.originAirport.toUpperCase()) {
    discrepancies.push(`Origin airport mismatch (${a.originAirport} vs ${b.originAirport})`);
  }
  if (a.destinationAirport.toUpperCase() !== b.destinationAirport.toUpperCase()) {
    discrepancies.push(`Destination airport mismatch (${a.destinationAirport} vs ${b.destinationAirport})`);
  }
  if (a.departureDate !== b.departureDate) {
    discrepancies.push(`Departure date mismatch (${a.departureDate} vs ${b.departureDate})`);
  }
  if (a.tripType !== b.tripType) {
    discrepancies.push(`Trip type mismatch (${a.tripType} vs ${b.tripType})`);
  }
  if (a.tripType === "round_trip" && a.returnDate !== b.returnDate) {
    discrepancies.push(`Return date mismatch (${a.returnDate} vs ${b.returnDate})`);
  }
  if (a.cabin !== b.cabin) {
    discrepancies.push(`Cabin class mismatch (${a.cabin} vs ${b.cabin})`);
  }
  if (a.passengers !== b.passengers) {
    discrepancies.push(`Passenger count mismatch (${a.passengers} vs ${b.passengers})`);
  }
  if (a.currency.toUpperCase() !== b.currency.toUpperCase()) {
    discrepancies.push(`Currency mismatch (${a.currency} vs ${b.currency})`);
  }

  // Baggage comparability: Never compare hand-baggage-only to checked baggage without documenting
  if (a.baggageIncluded !== undefined && b.baggageIncluded !== undefined && a.baggageIncluded !== null && b.baggageIncluded !== null) {
    if (a.baggageIncluded !== b.baggageIncluded) {
      discrepancies.push(
        `Baggage allowance mismatch: ${a.baggageIncluded ? "Includes checked baggage" : "Cabin baggage only"} vs ${b.baggageIncluded ? "Includes checked baggage" : "Cabin baggage only"}`
      );
    }
  }

  // Fare condition comparability
  if (a.refundable !== undefined && b.refundable !== undefined && a.refundable !== null && b.refundable !== null) {
    if (a.refundable !== b.refundable) {
      discrepancies.push(
        `Flexibility mismatch: ${a.refundable ? "Refundable" : "Non-refundable"} vs ${b.refundable ? "Refundable" : "Non-refundable"}`
      );
    }
  }

  return {
    comparable: discrepancies.length === 0,
    discrepancies,
  };
}

/**
 * Documents limitations of the cohort where complete equivalence cannot be proven from provider data.
 */
export function identifyCohortLimitations(criteria: FareCohortCriteria): CohortLimitation[] {
  const limitations: CohortLimitation[] = [];

  if (criteria.baggageIncluded === null || criteria.baggageIncluded === undefined) {
    limitations.push({
      field: "baggage",
      description: "Provider does not explicitly guarantee checked baggage inclusion for all itineraries in this cohort.",
      severity: "warning",
    });
  }

  if (criteria.refundable === null || criteria.refundable === undefined) {
    limitations.push({
      field: "refundable",
      description: "Cancellation/change fee rules vary across airlines in this cohort; baseline reflects total ticket price regardless of flexibility tier.",
      severity: "info",
    });
  }

  return limitations;
}

