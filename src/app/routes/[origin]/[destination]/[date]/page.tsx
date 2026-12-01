import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, LineChart } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataFreshness } from "@/components/ui/data-freshness";
import { ErrorState } from "@/components/ui/error-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { CABIN_LABELS, TRIP_TYPE_LABELS } from "@/lib/airfare-format";
import { addDaysIso, formatDateMedium, formatMonthLong } from "@/lib/dates";
import { buildRouteHref, buildCalendarHref, buildInsightsHref, parseRouteDetailQuery } from "@/lib/search-query";
import type { TripType } from "@/domain/airfare/types";
import { getAirportByCode } from "@/lib/airports";
import { observationRepository } from "@/server/intelligence/observation-repository";
import { ExplainableIntelligenceCard } from "@/components/airfare/explainable-intelligence-card";
import { ObservationHistoryChart } from "@/components/charts/observation-history-chart";
import { WatchlistAlertCard } from "@/components/airfare/watchlist-alert-card";

export const dynamic = "force-dynamic";

interface RouteDetailPageProps {
  params: Promise<{ origin: string; destination: string; date: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function RouteDetailPage({
  params,
  searchParams,
}: RouteDetailPageProps) {
  const { origin, destination, date } = await params;
  const query = await searchParams;
  const parsed = parseRouteDetailQuery(query, getAirportByCode(origin), getAirportByCode(destination), date);

  if (parsed.errors.origin || parsed.errors.destination || parsed.errors.departure) {
    return (
      <main className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
        <ErrorState
          title="Invalid route"
          description="The requested route or date is not valid."
          action={<Link href="/"><Button>Back to home</Button></Link>}
        />
      </main>
    );
  }

  const criteria = parsed.criteria ?? {
    origin,
    destination,
    departureDate: date,
    returnDate: null,
    tripType: "round_trip" as TripType,
    passengers: 1,
    cabin: "economy" as const,
  };

  const originAirport = getAirportByCode(origin);
  const destinationAirport = getAirportByCode(destination);

  if (!originAirport || !destinationAirport) {
    notFound();
  }

  const prevDate = addDaysIso(date, -1);
  const nextDate = addDaysIso(date, 1);
  const prevHref = buildRouteHref({ ...criteria, departureDate: prevDate }, prevDate, parsed.windowDays);
  const nextHref = buildRouteHref({ ...criteria, departureDate: nextDate }, nextDate, parsed.windowDays);

  // Retrieve comparable fare intelligence
  const intelligence = await observationRepository.getCohortIntelligence(
    {
      originAirport: origin.toUpperCase(),
      destinationAirport: destination.toUpperCase(),
      departureDate: date,
      returnDate: criteria.returnDate,
      tripType: criteria.tripType,
      cabin: criteria.cabin,
      passengers: criteria.passengers,
      currency: "INR",
    },
    undefined,
    parsed.windowDays
  );

  return (
    <main className="mx-auto max-w-7xl px-3 sm:px-8 lg:px-10 py-6 sm:py-14">
      <nav className="mb-4 sm:mb-8 flex items-center gap-1.5 sm:gap-2 text-[9px] sm:text-[10px] font-black text-muted uppercase overflow-x-auto whitespace-nowrap pb-1" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-primary">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/search?origin=${origin}&destination=${destination}&departure=${date}&trip=${criteria.tripType}&passengers=${criteria.passengers}&cabin=${criteria.cabin}`} className="hover:text-primary">Search</Link>
        <span aria-hidden="true">/</span>
        <span className="text-foreground">{origin} → {destination}</span>
      </nav>

      <SectionHeading
        title={
          <>
            <span className="text-foreground">{originAirport.code}</span>
            <span aria-hidden="true" className="mx-1.5 text-border-strong">→</span>
            <span className="text-foreground">{destinationAirport.code}</span>
          </>
        }
        description={
          <>
            {originAirport.city} → {destinationAirport.city} · {formatDateMedium(date)} · {TRIP_TYPE_LABELS[criteria.tripType]} · {criteria.passengers} passenger{criteria.passengers === 1 ? "" : "s"} · {CABIN_LABELS[criteria.cabin]}
          </>
        }
        action={
          <div className="flex items-center gap-2">
            <Link
              href={buildCalendarHref(criteria, date.slice(0, 7))}
              className="focus-ring inline-flex items-center gap-1.5 text-[10px] font-black tracking-[0.16em] text-primary-hover uppercase hover:text-primary"
            >
              <CalendarDays aria-hidden="true" className="size-3.5" />
              Calendar
            </Link>
            <Link
              href={buildInsightsHref(criteria, date)}
              className="focus-ring inline-flex items-center gap-1.5 text-[10px] font-black tracking-[0.16em] text-primary-hover uppercase hover:text-primary"
            >
              <LineChart aria-hidden="true" className="size-3.5" />
              Insights
            </Link>
          </div>
        }
      />

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4 sm:space-y-6">
          {/* Explainable Intelligence Card with Classification & Plain Explanation */}
          <div className="space-y-2">
            <div className="flex items-center justify-end px-1">
              <div className="flex items-center gap-1">
                <Link
                  href={prevHref}
                  className="focus-ring p-1.5 rounded-full hover:bg-surface-subtle text-muted transition-colors"
                  aria-label={`Previous day ${formatDateMedium(prevDate)}`}
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                </Link>
                <span className="text-xs font-mono">{date}</span>
                <Link
                  href={nextHref}
                  className="focus-ring p-1.5 rounded-full hover:bg-surface-subtle text-muted transition-colors"
                  aria-label={`Next day ${formatDateMedium(nextDate)}`}
                >
                  <ChevronRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
            </div>

            <ExplainableIntelligenceCard
              classification={intelligence.classification}
              limitations={intelligence.cohort.limitations}
            />
          </div>

          {/* Actual Timestamped Observations Chart with Explicit Gap Representation */}
          <Card className="p-3.5 sm:p-5 space-y-3 rounded-[20px] sm:rounded-card">
            <div>
              <h3 className="font-display text-base sm:text-lg font-black tracking-[-0.03em] text-foreground">
                Historical Observation Series
              </h3>
              <p className="text-xs text-muted">
                Actual verified observations over time. No values are manufactured; missing dates are represented as visible gaps.
              </p>
            </div>

            <ObservationHistoryChart
              observations={intelligence.observations}
              typicalRange={intelligence.classification.typicalRange}
              medianFare={intelligence.metrics.medianFare}
              currency={intelligence.classification.currency}
              windowDays={parsed.windowDays}
              lastObservedAt={intelligence.metrics.mostRecentObservationAt}
            />
          </Card>
        </div>

        {/* Watchlist & Server-Side Alerts Column */}
        <div className="space-y-4 sm:space-y-6">
          <WatchlistAlertCard
            originAirport={origin.toUpperCase()}
            destinationAirport={destination.toUpperCase()}
            departureDate={date}
            returnDate={criteria.returnDate}
            tripType={criteria.tripType}
            cabin={criteria.cabin}
            passengers={criteria.passengers}
            currentFare={intelligence.latestObservedFare}
            currency={intelligence.classification.currency}
          />

          <Card className="p-4 sm:p-5 rounded-[20px] sm:rounded-card">
            <h3 className="font-display text-base sm:text-lg font-black tracking-[-0.03em] text-foreground mb-3 sm:mb-4">Cohort Specifications</h3>
            <dl className="space-y-2 text-xs leading-6 text-muted">
              <div className="flex justify-between border-b border-border pb-1">
                <dt>Route</dt>
                <dd className="font-semibold text-foreground">{origin} → {destination}</dd>
              </div>
              <div className="flex justify-between border-b border-border pb-1">
                <dt>Cabin</dt>
                <dd className="font-semibold text-foreground capitalize">{criteria.cabin}</dd>
              </div>
              <div className="flex justify-between border-b border-border pb-1">
                <dt>Trip Type</dt>
                <dd className="font-semibold text-foreground capitalize">{criteria.tripType.replace("_", " ")}</dd>
              </div>
              <div className="flex justify-between border-b border-border pb-1">
                <dt>Currency</dt>
                <dd className="font-semibold text-foreground">{intelligence.classification.currency}</dd>
              </div>
              <div className="flex justify-between border-b border-border pb-1">
                <dt>Min Sample Threshold</dt>
                <dd className="font-semibold text-foreground">{intelligence.metrics.minimumSampleSize} observations</dd>
              </div>
              <div className="flex justify-between">
                <dt>Observations Count</dt>
                <dd className="font-semibold text-foreground">{intelligence.metrics.observationCount}</dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5">
            <h3 className="font-display text-lg font-black tracking-[-0.03em] text-foreground mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link
                  href={buildCalendarHref(criteria, date.slice(0, 7))}
                  className="focus-ring flex items-center gap-2 text-sm text-primary-hover hover:text-primary"
                >
                  <CalendarDays aria-hidden="true" className="size-4" />
                  Open fare calendar for {formatMonthLong(date)}
                </Link>
              </li>
              <li>
                <Link
                  href={buildInsightsHref(criteria, date)}
                  className="focus-ring flex items-center gap-2 text-sm text-primary-hover hover:text-primary"
                >
                  <LineChart aria-hidden="true" className="size-4" />
                  View route insights
                </Link>
              </li>
              <li>
                <Link
                  href={`/search?origin=${origin}&destination=${destination}&departure=${date}&trip=${criteria.tripType}&passengers=${criteria.passengers}&cabin=${criteria.cabin}`}
                  className="focus-ring flex items-center gap-2 text-sm text-primary-hover hover:text-primary"
                >
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                  Search live availability
                </Link>
              </li>
            </ul>
          </Card>
        </div>
      </div>

      <p className="mt-10 text-center text-[10px] text-muted">
        AIRDEX Independent Airfare Intelligence. Descriptive statistics calculated strictly over validated observations.
      </p>
    </main>
  );
}
