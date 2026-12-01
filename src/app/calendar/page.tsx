import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight, LineChart, ArrowUpRight } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataFreshness } from "@/components/ui/data-freshness";
import { ErrorState } from "@/components/ui/error-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { FareSummary } from "@/components/airfare/fare-summary";
import { CABIN_LABELS, TRIP_TYPE_LABELS, formatCurrency, FARE_STATUS_LABELS, FARE_STATUS_BADGE_VARIANT } from "@/lib/airfare-format";
import { addMonthsIso, calendarDays, formatMonthLong, monthKey } from "@/lib/dates";
import { buildRouteHref, buildInsightsHref, parseCalendarQuery } from "@/lib/search-query";
import type { TripType } from "@/domain/airfare/types";
import { airfareService } from "@/server/services/airfare-service";
import { getAirportByCode } from "@/lib/airports";


export const dynamic = "force-dynamic";

export const metadata = {
  title: "Fare Calendar | Month-at-a-Glance Route Prices",
  description: "Explore daily lowest fares and historical pricing benchmarks across entire months with AIRDEX fare calendar.",
};

interface CalendarPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CalendarPage({
  searchParams,
}: CalendarPageProps) {
  const query = await searchParams;
  const parsed = parseCalendarQuery(query);

  if (parsed.errors.origin || parsed.errors.destination || parsed.errors.departure) {
    return (
      <main className="mx-auto max-w-7xl px-5 py-20 x">
        <ErrorState
          title="Invalid calendar"
          description="Please check your calendar parameters and try again."
          action={<Link href="/"><Button>Back to home</Button></Link>}
        />
      </main>
    );
  }

  const criteria = parsed.criteria ?? {
    origin: "DEL",
    destination: "BOM",
    departureDate: "2026-11-20",
    returnDate: "2026-11-27",
    tripType: "round_trip" as TripType,
    passengers: 1,
    cabin: "economy" as const,
  };

  const calendar = await airfareService.getFareCalendar({
    origin: criteria.origin,
    destination: criteria.destination,
    month: parsed.month,
    tripType: criteria.tripType,
    passengers: criteria.passengers,
    cabin: criteria.cabin,
  });

  if (!calendar) {
    notFound();
  }

  const originAirport = getAirportByCode(criteria.origin);
  const destinationAirport = getAirportByCode(criteria.destination);

  if (!originAirport || !destinationAirport) {
    notFound();
  }

  const prevMonth = addMonthsIso(parsed.month, -1);
  const nextMonth = addMonthsIso(parsed.month, 1);

  const prevHref = `/calendar?${new URLSearchParams({
    origin: criteria.origin,
    destination: criteria.destination,
    month: monthKey(prevMonth),
    trip: criteria.tripType,
    passengers: String(criteria.passengers),
    cabin: criteria.cabin,
  })}`;
  const nextHref = `/calendar?${new URLSearchParams({
    origin: criteria.origin,
    destination: criteria.destination,
    month: monthKey(nextMonth),
    trip: criteria.tripType,
    passengers: String(criteria.passengers),
    cabin: criteria.cabin,
  })}`;

  const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  return (
    <main className="mx-auto max-w-7xl px-3 sm:px-8 lg:px-10 py-6 sm:py-14">
      <nav className="mb-4 sm:mb-8 flex items-center gap-1.5 sm:gap-2 text-[9px] sm:text-[10px] font-black text-muted uppercase tracking-wider overflow-x-auto whitespace-nowrap pb-1" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-primary">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/search?origin=${criteria.origin}&destination=${criteria.destination}&departure=${criteria.departureDate}&trip=${criteria.tripType}&passengers=${criteria.passengers}&cabin=${criteria.cabin}`} className="hover:text-primary">Search</Link>
        <span aria-hidden="true">/</span>
        <span className="text-foreground">{criteria.origin} → {criteria.destination}</span>
        <span aria-hidden="true">/</span>
        <span className="text-foreground">Calendar</span>
      </nav>

      <SectionHeading
        eyebrow="Fare calendar"
        title={
          <>
            <span className="text-foreground">{criteria.origin}</span>
            <span aria-hidden="true" className="mx-1.5 text-border-strong">→</span>
            <span className="text-foreground">{criteria.destination}</span>
          </>
        }
        description={
          <>
            {originAirport?.city} → {destinationAirport?.city} · {formatMonthLong(parsed.month)} · {TRIP_TYPE_LABELS[criteria.tripType]} · {criteria.passengers} passenger{criteria.passengers === 1 ? "" : "s"} · {CABIN_LABELS[criteria.cabin]}
          </>
        }
        action={
          <Link
            href={buildInsightsHref(criteria, parsed.month)}
            className="focus-ring inline-flex items-center gap-1.5 text-[10px] font-black tracking-[0.16em] text-primary-hover uppercase hover:text-primary"
          >
            <LineChart aria-hidden="true" className="size-3.5" />
            Route insights
          </Link>
        }
      />

      <Card className="my-5 sm:my-6 overflow-hidden rounded-[20px] sm:rounded-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-subtle/60 px-4 sm:px-5 py-2.5 sm:py-3">
          <span className="text-[10px] font-black uppercase tracking-wider text-muted">
            {formatMonthLong(parsed.month)} benchmark
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link href={prevHref} className="focus-ring p-1.5 sm:p-2 rounded-full hover:bg-primary-soft text-muted transition-colors" aria-label={`Previous month ${formatMonthLong(prevMonth)}`}>
              <ChevronLeft aria-hidden="true" className="size-4" />
            </Link>
            <span className="text-xs font-bold text-foreground">{parsed.month}</span>
            <Link href={nextHref} className="focus-ring p-1.5 sm:p-2 rounded-full hover:bg-primary-soft text-muted transition-colors" aria-label={`Next month ${formatMonthLong(nextMonth)}`}>
              <ChevronRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
        <FareSummary
          insight={{
            route: { origin: originAirport!, destination: destinationAirport! },
            departureDate: `${parsed.month}-15`,
            returnDate: criteria.returnDate,
            tripType: criteria.tripType,
            passengers: criteria.passengers,
            cabin: criteria.cabin,
            currency: calendar.dataKind === "live" ? "INR" : "USD",
            observedFare: calendar.typicalLow,
            typicalLow: calendar.typicalLow,
            typicalMedian: Math.round((calendar.typicalLow + calendar.typicalHigh) / 2),
            typicalHigh: calendar.typicalHigh,
            sampleSize: calendar.days.filter((d) => d.hasData).length,
            minimumSampleSize: 5,
            windowDays: 90,
            status: "typical",
            hasReliableContext: true,
            freshness: "recent",
            observedAt: new Date().toISOString(),
            source: calendar.source,
            dataKind: calendar.dataKind,
            history: [],
          }}
        />
      </Card>

      <Card className="p-2 sm:p-5 rounded-[20px] sm:rounded-card">
        <div className="grid gap-1 sm:gap-2">
          <div className="grid grid-cols-7 text-center text-[9px] sm:text-[10px] font-black text-muted uppercase">
            {weekdays.map((day) => (
              <div key={day} className="py-1.5 sm:py-2">{day}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {calendar.days.map((day) => {
              const dayNum = calendarDays(day.date)[0] ? parseInt(day.date.split("-")[2], 10) : 1;
              const isBelow = day.status === "below_usual";
              const isAbove = day.status === "above_usual";
              const isTypical = day.status === "typical";
              const hasData = day.hasData;

              return (
                <Link
                  key={day.date}
                  href={buildRouteHref(criteria, day.date, 90)}
                  className={cn(
                    "relative focus-ring min-h-[52px] sm:aspect-square flex flex-col items-center justify-center rounded-lg sm:rounded-xl p-1 transition-colors touch-manipulation",
                    hasData
                      ? "bg-surface hover:bg-primary-soft"
                      : "bg-surface-subtle text-muted",
                    isBelow && "ring-1.5 sm:ring-2 ring-success",
                    isAbove && "ring-1.5 sm:ring-2 ring-warning",
                    isTypical && "ring-1.5 sm:ring-2 ring-info",
                  )}
                  aria-label={hasData
                    ? `${dayNum} ${formatMonthLong(day.date)}: ${formatCurrency(day.fare!, calendar.dataKind === "live" ? "INR" : "USD")} (${day.status ? FARE_STATUS_LABELS[day.status] : "no status"})`
                    : `${dayNum} ${formatMonthLong(day.date)}: no data`}
                >
                  <span className={cn("font-black text-xs sm:text-sm", hasData ? "text-foreground" : "text-muted")}>
                    {dayNum}
                  </span>
                  {hasData && (
                    <span className="text-[8px] sm:text-[10px] font-black mt-0.5 truncate max-w-full">
                      {formatCurrency(day.fare!, calendar.dataKind === "live" ? "INR" : "USD")}
                    </span>
                  )}
                  {!hasData && (
                    <span className="text-[8px] sm:text-[9px] text-muted">—</span>
                  )}
                  {day.status && (
                    <span
                      className={cn(
                        "hidden sm:inline-block absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[8px] px-1.5 py-0.5 rounded-full font-black uppercase",
                        isBelow ? "bg-success-soft text-success" : isAbove ? "bg-warning-soft text-warning" : "bg-info-soft text-info"
                      )}
                    >
                      {FARE_STATUS_LABELS[day.status].slice(0, 3).toUpperCase()}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-2 text-[10px] font-bold text-muted">
          <span className="size-3 rounded-full bg-success" aria-hidden="true" />
          <span>Below usual ({calendar.lowCount} days)</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-bold text-muted">
          <span className="size-3 rounded-full bg-primary/40" aria-hidden="true" />
          <span>Typical range</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-bold text-muted">
          <span className="size-3 rounded-full bg-warning/30" aria-hidden="true" />
          <span>Above usual</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-bold text-muted sm:col-span-3">
          <span className="size-3 rounded-full bg-muted/30" aria-hidden="true" />
          <span>No data ({calendar.noDataCount} days)</span>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href={buildInsightsHref(criteria, parsed.month)}
          className="focus-ring inline-flex items-center gap-1.5 text-sm font-black text-primary-hover hover:text-primary"
        >
          <LineChart aria-hidden="true" className="size-4" />
          View route insights
        </Link>
        <Link
          href={`/search?origin=${criteria.origin}&destination=${criteria.destination}&departure=${criteria.departureDate}&trip=${criteria.tripType}&passengers=${criteria.passengers}&cabin=${criteria.cabin}`}
          className="focus-ring inline-flex items-center gap-1.5 text-sm font-black text-primary-hover hover:text-primary"
        >
          <ArrowUpRight aria-hidden="true" className="size-4" />
          Compare sample fares
        </Link>
      </div>

      <p className="mt-10 text-center text-[10px] text-muted">
        All fares are deterministic samples. No live inventory, no booking.
      </p>
    </main>
  );
}
