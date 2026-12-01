"use client";

import Link from "next/link";
import { ArrowRight, Clock3, History } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  DEMO_STORAGE_KEYS,
  type RecentSearch,
  useDemoList,
} from "@/lib/demo-storage";
import { CABIN_LABELS, TRIP_TYPE_LABELS } from "@/lib/airfare-format";
import { formatDateMedium } from "@/lib/dates";
import { buildSearchHref } from "@/lib/search-query";

export function RecentSearches() {
  const searches = useDemoList<RecentSearch>(
    DEMO_STORAGE_KEYS.recentSearches,
  );

  if (searches.length === 0) {
    return (
      <EmptyState
        icon={<History aria-hidden="true" className="size-5" />}
        title="No recent searches on this device"
        description="Run a sample search and it will appear here. Recent routes stay in this browser only."
        className="py-8"
      />
    );
  }

  return (
    <Card className="divide-y divide-border overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-5 py-4">
        <div>
          <p className="text-[9px] font-black tracking-[0.2em] text-primary-hover uppercase">
            On this device
          </p>
          <h3 className="mt-1 font-display text-lg font-black tracking-[-0.03em] text-foreground">
            Recent sample searches
          </h3>
        </div>
        <Badge variant="neutral">Local only</Badge>
      </div>
      <ul>
        {searches.map((search) => {
          const criteria = {
            origin: search.origin,
            destination: search.destination,
            departureDate: search.departureDate,
            returnDate: search.returnDate,
            tripType: search.tripType,
            passengers: search.passengers,
            cabin: search.cabin,
          };

          return (
            <li key={search.id}>
              <Link
                href={buildSearchHref(criteria)}
                className="focus-ring group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-primary-soft/40"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-border bg-background text-muted">
                  <Clock3 aria-hidden="true" className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-black text-foreground">
                    {search.origin} → {search.destination}
                  </span>
                  <span className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-[10px] font-bold text-muted">
                    <span>
                      {formatDateMedium(search.departureDate)}
                      {search.returnDate
                        ? ` – ${formatDateMedium(search.returnDate)}`
                        : ""}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{TRIP_TYPE_LABELS[search.tripType]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{CABIN_LABELS[search.cabin]}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {search.passengers} passenger
                      {search.passengers === 1 ? "" : "s"}
                    </span>
                  </span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
