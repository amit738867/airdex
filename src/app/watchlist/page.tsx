import Link from "next/link";
import { Bookmark, Bell, ArrowRight, Trash2, CalendarDays, LineChart } from "lucide-react";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { alertService } from "@/server/alerts/service";
import { auth } from "@/lib/auth";
import { getAirportByCode } from "@/lib/airports";
import { buildRouteHref, buildCalendarHref } from "@/lib/search-query";
import { formatCurrency } from "@/lib/airfare-format";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Watchlist & Alerts | Track Flights & Price Drops",
  description: "Monitor saved flight itineraries and price drop threshold notifications in one unified dashboard.",
};

export default async function WatchlistAndAlertsPage() {
  const session = await auth();
  const userId = session?.user?.id || (process.env.NODE_ENV === "development" ? "anonymous-local" : undefined);
  const watchlistItems = alertService.listWatchlist(userId);
  const alerts = alertService.listAlerts(userId);

  return (
    <main className="min-h-[80vh] py-6 sm:py-14">
      <Container>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <SectionHeading
              title="Watchlist & Alerts"
              description="Monitor saved flight routes and configure price-drop notifications in one unified place."
              className="mt-1 sm:mt-3"
            />
          </div>
          <Link href="/search" className="w-full sm:w-auto">
            <Button variant="primary" className="w-full sm:w-auto h-12">
              Find New Route
              <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
          </Link>
        </div>

        {/* Section 1: Monitored Watchlist Routes */}
        <section className="mt-8 sm:mt-10">
          <div className="flex items-center gap-2 mb-3.5 sm:mb-4">
            <Bookmark aria-hidden="true" className="size-4 text-primary" />
            <h2 className="text-base sm:text-lg font-black text-foreground">Saved Flight Routes</h2>
            <Badge variant="neutral">{watchlistItems.length}</Badge>
          </div>

          {watchlistItems.length === 0 ? (
            <Card className="flex flex-col items-center justify-center p-6 sm:p-8 text-center bg-surface-subtle/50 rounded-2xl">
              <p className="text-xs sm:text-sm text-muted">
                No saved flight routes yet. Save routes while browsing flight results to track their fare history.
              </p>
              <div className="mt-4 flex gap-3">
                <Link href="/search?origin=DEL&destination=BOM&departure=2026-11-15&trip=one_way&passengers=1&cabin=economy" className="w-full sm:w-auto">
                  <Button variant="secondary" size="sm" className="w-full sm:w-auto">
                    Search DEL → BOM Fares
                  </Button>
                </Link>
              </div>
            </Card>
          ) : (
            <div className="grid gap-3.5 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {watchlistItems.map((item) => {
                const origin = getAirportByCode(item.originAirport);
                const destination = getAirportByCode(item.destinationAirport);
                const searchCriteria = {
                  origin: item.originAirport,
                  destination: item.destinationAirport,
                  departureDate: item.departureDate,
                  returnDate: item.returnDate ?? null,
                  tripType: item.tripType,
                  passengers: item.passengers,
                  cabin: item.cabin,
                };
                const detailHref = buildRouteHref(searchCriteria);
                const calHref = buildCalendarHref(searchCriteria, item.departureDate.slice(0, 7));

                return (
                  <Card key={item.id} className="flex flex-col justify-between p-4 sm:p-6 rounded-[20px] sm:rounded-card">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] sm:text-xs font-semibold text-muted uppercase tracking-wider">
                          {item.tripType === "round_trip" ? "Round Trip" : "One Way"} · {item.cabin}
                        </span>
                        <Badge variant="neutral" className="text-[10px]">Active Watch</Badge>
                      </div>

                      <div className="mt-2.5 sm:mt-3 flex items-baseline gap-2">
                        <span className="text-lg sm:text-xl font-black text-foreground">{item.originAirport}</span>
                        <span className="text-muted">→</span>
                        <span className="text-lg sm:text-xl font-black text-foreground">{item.destinationAirport}</span>
                      </div>
                      <p className="text-xs text-muted truncate">
                        {origin?.city || item.originAirport} to {destination?.city || item.destinationAirport}
                      </p>

                      <div className="mt-3 sm:mt-4 rounded-xl border border-border/80 bg-surface-subtle p-2.5 sm:p-3 text-xs">
                        <div className="flex justify-between">
                          <span className="text-muted">Departure:</span>
                          <span className="font-semibold text-foreground">{item.departureDate}</span>
                        </div>
                        {item.returnDate && (
                          <div className="mt-1 flex justify-between">
                            <span className="text-muted">Return:</span>
                            <span className="font-semibold text-foreground">{item.returnDate}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 sm:mt-6 flex items-center justify-between gap-2 border-t border-border pt-3 sm:pt-4">
                      <div className="flex items-center gap-2">
                        <Link href={detailHref}>
                          <Button variant="primary" size="sm" className="h-9 px-3 text-[10px]">
                            <LineChart aria-hidden="true" className="size-3.5" />
                            Context
                          </Button>
                        </Link>
                        <Link href={calHref}>
                          <Button variant="ghost" size="sm" className="h-9 px-3 text-[10px]">
                            <CalendarDays aria-hidden="true" className="size-3.5" />
                            Calendar
                          </Button>
                        </Link>
                      </div>
                      <form
                        action={`/api/watchlist?id=${encodeURIComponent(item.id)}`}
                        method="POST"
                      >
                        <Button variant="ghost" size="sm" type="submit" title="Remove from watchlist" className="size-9 p-0">
                          <Trash2 aria-hidden="true" className="size-4 text-muted hover:text-danger" />
                        </Button>
                      </form>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 2: Configured Price Drop Alerts */}
        <section className="mt-10 sm:mt-12">
          <div className="flex items-center gap-2 mb-3.5 sm:mb-4">
            <Bell aria-hidden="true" className="size-4 text-primary" />
            <h2 className="text-base sm:text-lg font-black text-foreground">Price Drop Alerts</h2>
            <Badge variant="neutral">{alerts.length}</Badge>
          </div>

          {alerts.length === 0 ? (
            <Card className="flex flex-col items-center justify-center p-6 sm:p-8 text-center bg-surface-subtle/50 rounded-2xl">
              <p className="text-xs sm:text-sm text-muted">
                No active price alerts. You can configure target threshold alerts from any route detail page to get notified whenever fares drop.
              </p>
            </Card>
          ) : (
            <div className="grid gap-3.5 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {alerts.map((alert) => {
                const origin = getAirportByCode(alert.originAirport);
                const destination = getAirportByCode(alert.destinationAirport);
                const detailHref = buildRouteHref({
                  origin: alert.originAirport,
                  destination: alert.destinationAirport,
                  departureDate: alert.departureDate,
                  returnDate: alert.returnDate ?? null,
                  tripType: alert.tripType,
                  passengers: alert.passengers,
                  cabin: alert.cabin,
                });

                return (
                  <Card key={alert.id} className="flex flex-col justify-between p-4 sm:p-6 rounded-[20px] sm:rounded-card">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] sm:text-xs font-semibold text-muted uppercase tracking-wider">
                          Target Alert
                        </span>
                        <Badge variant="success" className="text-[10px]">Active</Badge>
                      </div>

                      <div className="mt-2.5 sm:mt-3 flex items-baseline gap-2">
                        <span className="text-lg sm:text-xl font-black text-foreground">{alert.originAirport}</span>
                        <span className="text-muted">→</span>
                        <span className="text-lg sm:text-xl font-black text-foreground">{alert.destinationAirport}</span>
                      </div>
                      <p className="text-xs text-muted truncate">
                        {origin?.city || alert.originAirport} to {destination?.city || alert.destinationAirport} · {alert.departureDate}
                      </p>

                      <div className="mt-3 sm:mt-4 rounded-xl border border-border/80 bg-surface-subtle p-2.5 sm:p-3 text-xs space-y-1.5">
                        <div className="flex justify-between items-center">
                          <span className="text-muted">Target price:</span>
                          <span className="font-bold text-foreground">
                            {alert.targetPrice ? formatCurrency(alert.targetPrice, alert.currency || "INR") : "Any drop"}
                          </span>
                        </div>
                        {alert.percentageDrop && (
                          <div className="flex justify-between items-center">
                            <span className="text-muted">Required drop:</span>
                            <span className="font-semibold text-success">{alert.percentageDrop}%</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 sm:mt-6 flex items-center justify-between gap-2 border-t border-border pt-3 sm:pt-4">
                      <Link href={detailHref}>
                        <Button variant="primary" size="sm" className="h-9 px-3 text-[10px]">
                          <LineChart aria-hidden="true" className="size-3.5" />
                          View Route
                        </Button>
                      </Link>
                      <form
                        action={`/api/alerts?id=${encodeURIComponent(alert.id)}`}
                        method="POST"
                      >
                        <Button variant="ghost" size="sm" type="submit" title="Delete alert" className="size-9 p-0">
                          <Trash2 aria-hidden="true" className="size-4 text-muted hover:text-danger" />
                        </Button>
                      </form>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
                      </form>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </Container>
    </main>
  );
}
