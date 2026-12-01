import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, Plane } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataFreshness } from "@/components/ui/data-freshness";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { SectionHeading } from "@/components/ui/section-heading";
import { FareSummary } from "@/components/airfare/fare-summary";
import { CABIN_LABELS, formatCurrency } from "@/lib/airfare-format";
import { formatMonthLong } from "@/lib/dates";
import { buildRouteHref, buildCalendarHref, parseInsightsQuery } from "@/lib/search-query";
import type { SearchCriteria } from "@/domain/airfare/types";
import { airfareService } from "@/server/services/airfare-service";
import { getAirportByCode } from "@/lib/airports";


export const dynamic = "force-dynamic";

export const metadata = {
  title: "Route Insights | Historical Airfare Intelligence",
  description: "Evaluate typical fare ranges, 90-day observation curves, percentile bands, and market conditions on Indian domestic routes.",
};

interface InsightsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function InsightsPage({
  searchParams,
}: InsightsPageProps) {
  const query = await searchParams;
  const parsed = parseInsightsQuery(query);

  if (parsed.errors.origin || parsed.errors.destination) {
    return (
      <main className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
        <ErrorState
          title="Invalid insights"
          description="Please provide a valid origin and destination."
          action={<Link href="/"><Button>Back to home</Button></Link>}
        />
      </main>
    );
  }

  const origin = parsed.origin?.code ?? "DEL";
  const destination = parsed.destination?.code ?? "BOM";
  const cabin = parsed.cabin ?? "economy";

  const originAirport = getAirportByCode(origin);
  const destinationAirport = getAirportByCode(destination);

  if (!originAirport || !destinationAirport) {
    notFound();
  }

  const criteria: SearchCriteria = {
    origin,
    destination,
    departureDate: `${parsed.month}-15`,
    returnDate: null,
    tripType: "round_trip",
    passengers: 1,
    cabin,
  };

  const insights = await airfareService.getRouteInsights({
    origin,
    destination,
    month: parsed.month,
    cabin,
  });

  if (!insights) {
    notFound();
  }

  const sampleDate = `${parsed.month}-15`;
  const sampleHref = buildRouteHref(criteria, sampleDate, 90);
  const calendarHref = buildCalendarHref(criteria, parsed.month);

  return (
    <main className="mx-auto max-w-7xl px-3 sm:px-8 lg:px-10 py-6 sm:py-14">
      <nav className="mb-4 sm:mb-8 flex items-center gap-1.5 sm:gap-2 text-[9px] sm:text-[10px] font-black text-muted uppercase overflow-x-auto whitespace-nowrap pb-1" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-primary">Home</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/search?origin=${origin}&destination=${destination}&departure=${sampleDate}&trip=round_trip&passengers=1&cabin=${cabin}`} className="hover:text-primary">Search</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/routes/${origin}/${destination}/${sampleDate}?trip=round_trip&passengers=1&cabin=${cabin}`} className="hover:text-primary">Detail</Link>
        <span aria-hidden="true">/</span>
        <span className="text-foreground">Insights</span>
      </nav>

      <SectionHeading
        eyebrow="Route insights"
        title={
          <>
            <span className="text-foreground">{origin}</span>
            <span aria-hidden="true" className="mx-1.5 text-border-strong">→</span>
            <span className="text-foreground">{destination}</span>
          </>
        }
        description={
          <>
            {originAirport.city} → {destinationAirport.city} · {formatMonthLong(parsed.month)} · {CABIN_LABELS[cabin]} · 1 passenger · round trip
          </>
        }
        action={
          <Link
            href={calendarHref}
            className="focus-ring inline-flex items-center gap-1.5 text-[10px] font-black tracking-[0.16em] text-primary-hover uppercase hover:text-primary"
          >
            <CalendarDays aria-hidden="true" className="size-3.5" />
            Calendar
          </Link>
        }
      />

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4 sm:space-y-6">
          <Card className="overflow-hidden rounded-[20px] sm:rounded-card">
            <FareSummary
              insight={{
                route: { origin: originAirport, destination: destinationAirport },
                departureDate: sampleDate,
                returnDate: null,
                tripType: "round_trip",
                passengers: 1,
                cabin,
                currency: "INR",
                observedFare: insights.trend[0]?.median ?? 0,
                typicalLow: insights.trend[0]?.low ?? 0,
                typicalMedian: insights.trend[0]?.median ?? 0,
                typicalHigh: insights.trend[0]?.high ?? 0,
                sampleSize: insights.trend[0]?.sampleSize ?? 0,
                minimumSampleSize: 24,
                windowDays: 180,
                status: "typical",
                hasReliableContext: true,
                freshness: "recent",
                observedAt: new Date().toISOString(),
                source: insights.source,
                dataKind: insights.dataKind,
                history: insights.trend.map((t) => ({ date: `${t.month}-15`, fare: t.median ?? null })),
              }}
            />
          </Card>

          <Card className="p-3.5 sm:p-5 rounded-[20px] sm:rounded-card">
            <h3 className="font-display text-base sm:text-lg font-black tracking-[-0.03em] text-foreground mb-3 sm:mb-4">Monthly fare trend (6 months)</h3>
            <div className="h-64 sm:h-72 rounded-xl sm:rounded-2xl border border-border bg-background relative overflow-hidden flex items-end p-3.5 sm:p-6 gap-2 sm:gap-3">
              {insights.trend.length > 0 ? (
                insights.trend.map((point) => {
                  const maxFare = Math.max(...insights.trend.map(t => t.high || t.median || 10000));
                  const heightPercent = Math.min(100, Math.max(20, Math.round(((point.median || 5000) / maxFare) * 100)));
                  return (
                    <div key={point.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                      <span className="text-[10px] font-bold text-slate-400 group-hover:text-primary transition-colors">
                        {formatCurrency(point.median || 0, "INR")}
                      </span>
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className="w-full max-w-[48px] rounded-t-xl bg-primary/20 group-hover:bg-primary transition-all duration-300 relative"
                      >
                        <div
                          style={{ height: '35%' }}
                          className="w-full rounded-t-xl bg-primary/40 group-hover:bg-primary-hover transition-colors absolute bottom-0"
                        />
                      </div>
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">
                        {point.month.slice(5, 7)}/{point.month.slice(2, 4)}
                      </span>
                    </div>
                  );
                })
              ) : (
                <EmptyState
                  icon={<Plane aria-hidden="true" className="size-5" />}
                  title="No trend data"
                  description="Monthly historical trend data will appear once collected."
                />
              )}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {insights.trend.slice(-3).map((point) => (
                <div key={point.month} className="rounded-xl border border-border bg-background p-3">
                  <p className="text-[9px] font-black tracking-[0.18em] text-muted uppercase">
                    {formatMonthLong(point.month)}
                  </p>
                  <p className="mt-1 font-display text-xl font-black tracking-[-0.05em] text-foreground">
                    {formatCurrency(point.median, "INR")}
                  </p>
                  <p className="text-[10px] text-muted">
                    Range {formatCurrency(point.low, "INR")}–{formatCurrency(point.high, "INR")} · {point.sampleSize} samples
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="font-display text-lg font-black tracking-[-0.03em] text-foreground mb-4">Calendar summary for {formatMonthLong(parsed.month)}</h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-background p-4">
                <p className="text-[9px] font-black tracking-[0.18em] text-muted uppercase">Low fare days</p>
                <p className="mt-2 font-display text-3xl font-black tracking-[-0.06em] text-success">
                  {insights.lowFareDays}
                </p>
                <p className="text-[10px] text-muted">Below typical range</p>
              </div>
              <div className="rounded-xl border border-border bg-background p-4">
                <p className="text-[9px] font-black tracking-[0.18em] text-muted uppercase">No data days</p>
                <p className="mt-2 font-display text-3xl font-black tracking-[-0.06em] text-warning">
                  {insights.noDataDays}
                </p>
                <p className="text-[10px] text-muted">Missing observations</p>
              </div>
              <div className="rounded-xl border border-border bg-background p-4">
                <p className="text-[9px] font-black tracking-[0.18em] text-muted uppercase">Best sample</p>
                <p className="mt-2 font-display text-3xl font-black tracking-[-0.06em] text-foreground">
                  {insights.lowestSampleFare ? formatCurrency(insights.lowestSampleFare, "INR") : "—"}
                </p>
                <p className="text-[10px] text-muted">
                  {insights.lowestSampleDate ? formatMonthLong(insights.lowestSampleDate) : "—"}
                </p>
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="font-display text-lg font-black tracking-[-0.03em] text-foreground mb-4">Quick links</h3>
            <ul className="space-y-2">
              <li>
                <Link
                  href={sampleHref}
                  className="focus-ring flex items-center gap-2 text-sm text-primary-hover hover:text-primary"
                >
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                  Fare detail for {formatMonthLong(sampleDate).split(" ")[0]} 15
                </Link>
              </li>
              <li>
                <Link
                  href={calendarHref}
                  className="focus-ring flex items-center gap-2 text-sm text-primary-hover hover:text-primary"
                >
                  <CalendarDays aria-hidden="true" className="size-4" />
                  Open fare calendar
                </Link>
              </li>
              <li>
                <Link
                  href={`/search?origin=${origin}&destination=${destination}&departure=${sampleDate}&trip=round_trip&passengers=1&cabin=${cabin}`}
                  className="focus-ring flex items-center gap-2 text-sm text-primary-hover hover:text-primary"
                >
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                  Compare live fares
                </Link>
              </li>
            </ul>
          </Card>

          <Card className="p-5">
            <h3 className="font-display text-lg font-black tracking-[-0.03em] text-foreground mb-4">Route details</h3>
            <dl className="space-y-2 text-sm leading-6 text-muted">
              <div className="flex justify-between">
                <dt>Source</dt>
                <dd className="text-foreground">{insights.source}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Data type</dt>
                <dd className="text-foreground capitalize">{insights.dataKind === "live" ? "Live inventory" : insights.dataKind}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>

      <p className="mt-10 text-center text-[10px] text-muted">
        Observed live provider inventory via EaseMyTrip · Independent fare intelligence
      </p>
    </main>
  );
}
