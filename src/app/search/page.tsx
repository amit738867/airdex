import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, LineChart, Plane } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { SearchForm } from "@/components/search/search-form";
import { SmartSearchInterface } from "@/components/search/smart-search-interface";
import { PlaneCursor } from "@/components/ui/plane-cursor";
import { FareSummary } from "@/components/airfare/fare-summary";
import { OfferCard } from "@/components/airfare/offer-card";
import { ResultsToolbar } from "@/components/airfare/results-toolbar";
import { CABIN_LABELS } from "@/lib/airfare-format";
import { formatDateMedium } from "@/lib/dates";
import { buildRouteHref, buildSearchHref, parseSearchQuery } from "@/lib/search-query";
import { airfareService } from "@/server/services/airfare-service";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const parsed = parseSearchQuery(params);

  // ── No search params: Clean redirect to homepage hero search ──────────────
  if (!parsed.hasSearch) {
    redirect("/");
  }

  // ── Validation errors ─────────────────────────────────────────────────────
  if (parsed.errors.origin || parsed.errors.destination || parsed.errors.departure) {
    return (
      <main id="main-content" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
        <ErrorState
          title="Invalid search"
          description="Please check your search parameters and try again."
          action={
            <Link href="/">
              <Button>New search</Button>
            </Link>
          }
        />
      </main>
    );
  }

  // ── Valid search — show results ───────────────────────────────────────────
  const criteria = parsed.criteria!;

  const results = await airfareService.searchFlights({
    criteria,
    filters: parsed.filters,
  });

  if (!results) {
    return (
      <main id="main-content" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
        <ErrorState
          title="No results found"
          description="We couldn't fetch flights for this route. Please try a different route or date."
          action={
            <Link href="/search">
              <Button>New search</Button>
            </Link>
          }
        />
      </main>
    );
  }

  const { offers, insight, availableAirlines } = results;
  const detailHref = buildRouteHref(criteria);

  const description = `${formatDateMedium(criteria.departureDate)} · ${
    criteria.tripType === "round_trip" ? "round trip" : "one way"
  } · ${criteria.passengers} passenger${criteria.passengers === 1 ? "" : "s"} · ${CABIN_LABELS[criteria.cabin]}`;

  return (
    <main id="main-content" className="mx-auto max-w-7xl px-3 sm:px-8 lg:px-10 py-6 sm:py-10">
      {/* Breadcrumb */}
      <nav
        className="mb-4 sm:mb-8 flex items-center gap-1.5 sm:gap-2 text-[9px] sm:text-[10px] font-black text-slate-400 uppercase tracking-widest overflow-x-auto whitespace-nowrap pb-1"
        aria-label="Breadcrumb"
      >
        <Link href="/" className="hover:text-primary transition-colors">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href="/search" className="hover:text-primary transition-colors">Search</Link>
        <span aria-hidden="true">/</span>
        <span className="text-foreground">{criteria.origin} → {criteria.destination}</span>
      </nav>

      {/* Top search bar for quick query re-entry */}
      <div className="mb-6 sm:mb-10 max-w-3xl">
        <SmartSearchInterface variant="compact" />
      </div>

      <div className="mb-6 sm:mb-8">
        <SectionHeading
          title={
            <>
              <span className="text-foreground">{criteria.origin}</span>
              <span aria-hidden="true" className="mx-2 text-slate-300">→</span>
              <span className="text-foreground">{criteria.destination}</span>
            </>
          }
          description={description}
        />
      </div>

      {/* Intelligence summary card */}
      <Card className="mb-6 sm:mb-8 overflow-hidden rounded-[20px] sm:rounded-[28px] border-black/[0.05] shadow-[0_8px_30px_-12px_rgba(15,23,42,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 bg-slate-50/70 px-4 sm:px-6 py-3 sm:py-4">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Route intelligence
          </span>
          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href={`/calendar?${new URLSearchParams({
                origin: criteria.origin,
                destination: criteria.destination,
                month: criteria.departureDate.slice(0, 7),
                trip: criteria.tripType,
                passengers: String(criteria.passengers),
                cabin: criteria.cabin,
              })}`}
              className="focus-ring inline-flex items-center gap-1 text-[10px] font-black tracking-[0.14em] text-primary hover:text-primary-hover uppercase transition-colors"
            >
              <CalendarDays aria-hidden="true" className="size-3.5" />
              Calendar
            </Link>
            <span aria-hidden="true" className="w-px h-3 bg-slate-200" />
            <Link
              href={`/insights?${new URLSearchParams({
                origin: criteria.origin,
                destination: criteria.destination,
                month: criteria.departureDate.slice(0, 7),
                cabin: criteria.cabin,
              })}`}
              className="focus-ring inline-flex items-center gap-1 text-[10px] font-black tracking-[0.14em] text-primary hover:text-primary-hover uppercase transition-colors"
            >
              <LineChart aria-hidden="true" className="size-3.5" />
              Insights
            </Link>
          </div>
        </div>
        <FareSummary insight={insight} />
      </Card>

      {/* Filter toolbar */}
      <Card className="mb-6 sm:mb-8 p-3.5 sm:p-6 rounded-[20px] sm:rounded-[28px] border-black/[0.05] shadow-[0_8px_30px_-12px_rgba(15,23,42,0.06)]">
        <SearchForm initialCriteria={criteria} variant="compact" className="mb-5 sm:mb-6" />
        <ResultsToolbar
          criteria={criteria}
          filters={parsed.filters}
          airlines={availableAirlines}
          resultCount={offers.length}
        />
      </Card>

      {/* Flight offers */}
      {offers.length > 0 ? (
        <section aria-labelledby="results-heading">
          <h2 id="results-heading" className="sr-only">
            {results.dataKind === "live" ? "Live flight offers" : "Flight offers"}
          </h2>
          <div className="grid gap-3 sm:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((offer) => (
              <OfferCard key={offer.id} offer={offer} detailHref={detailHref} />
            ))}
          </div>
        </section>
      ) : (
        <EmptyState
          className="mt-8"
          icon={<Plane aria-hidden="true" className="size-5" />}
          title="No offers match your filters"
          description="Try broadening your filters or start a new search."
          action={
            <Link href={buildSearchHref(criteria)}>
              <Button>Reset filters</Button>
            </Link>
          }
        />
      )}

      <p className="mt-8 sm:mt-12 text-center text-[10px] text-slate-400 font-semibold tracking-wider uppercase">
        {results.dataKind === "live"
          ? "Observed live provider inventory via EaseMyTrip · Independent fare intelligence"
          : "All fares are deterministic samples · No live inventory, no booking"}
      </p>
    </main>
  );
}
