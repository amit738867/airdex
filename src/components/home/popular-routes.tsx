import Link from "next/link";
import { ArrowUpRight, CalendarDays, Plane } from "lucide-react";

import type { PopularRoute } from "@/domain/airfare/types";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  FARE_STATUS_BADGE_VARIANT,
  FARE_STATUS_LABELS,
  formatCurrency,
} from "@/lib/airfare-format";
import { addDaysIso, formatDateMedium } from "@/lib/dates";
import { buildSearchHref } from "@/lib/search-query";

interface PopularRoutesProps {
  routes: PopularRoute[];
}

export function PopularRoutes({ routes }: PopularRoutesProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {routes.map((route) => {
        const criteria = {
          origin: route.origin.code,
          destination: route.destination.code,
          departureDate: route.sampleDate,
          returnDate: addDaysIso(route.sampleDate, 7),
          tripType: "round_trip" as const,
          passengers: 1,
          cabin: "economy" as const,
        };

        return (
          <Card
            key={`${route.origin.code}-${route.destination.code}`}
            className="group flex flex-col overflow-hidden p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/25 hover:shadow-lift"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="flex size-10 items-center justify-center rounded-2xl border border-border bg-background text-primary">
                <Plane aria-hidden="true" className="size-4" />
              </span>
              {route.status ? (
                <Badge variant={FARE_STATUS_BADGE_VARIANT[route.status]}>
                  {FARE_STATUS_LABELS[route.status]}
                </Badge>
              ) : (
                <Badge variant="neutral">Limited sample</Badge>
              )}
            </div>

            <h3 className="mt-5 font-display text-xl font-black tracking-[-0.04em] text-foreground">
              {route.origin.city}
              <span className="mx-1.5 text-border-strong" aria-hidden="true">
                →
              </span>
              {route.destination.city}
            </h3>
            <p className="mt-1 text-[10px] font-black tracking-[0.16em] text-muted uppercase">
              {route.origin.code} · {route.destination.code}
            </p>

            <div className="mt-5 flex items-end justify-between gap-3">
              <div>
                <p className="text-[9px] font-black tracking-[0.16em] text-muted uppercase">
                  Sample round trip
                </p>
                <p className="mt-1 font-display text-2xl font-black tracking-[-0.05em] text-foreground">
                  {formatCurrency(route.sampleFare)}
                </p>
              </div>
              <p className="flex items-center gap-1.5 pb-1 text-[10px] font-bold text-muted">
                <CalendarDays aria-hidden="true" className="size-3.5" />
                {formatDateMedium(route.sampleDate)}
              </p>
            </div>

            <p className="mt-4 flex-1 text-[11px] leading-5 text-muted">
              Usual range {formatCurrency(route.typicalLow)}–
              {formatCurrency(route.typicalHigh)}. Demo data.
            </p>

            <Link
              href={buildSearchHref(criteria)}
              className="focus-ring mt-4 inline-flex items-center gap-1.5 rounded-full text-[10px] font-black tracking-[0.16em] text-primary-hover uppercase transition-colors hover:text-primary"
            >
              Explore sample fares
              <ArrowUpRight
                aria-hidden="true"
                className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
          </Card>
        );
      })}
    </div>
  );
}
