"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  SORT_OPTIONS,
  DEPARTURE_WINDOW_OPTIONS,
  STOPS_OPTIONS,
} from "@/lib/airfare-format";
import { buildSearchHref } from "@/lib/search-query";
import type { SearchCriteria, SearchFilters } from "@/domain/airfare/types";


interface ResultsToolbarProps {
  criteria: SearchCriteria;
  filters: SearchFilters;
  airlines: Array<{ code: string; name: string }>;
  resultCount: number;
}

export function ResultsToolbar({
  criteria,
  filters,
  airlines,
  resultCount,
}: ResultsToolbarProps) {
  const router = useRouter();
    const [isPending, startTransition] = React.useTransition();

  const activeFilters =
    (filters.maxStops !== null ? 1 : 0) +
    (filters.airline ? 1 : 0) +
    (filters.departureWindow !== "any" ? 1 : 0) +
    (filters.maxPrice !== null ? 1 : 0);

  function updateFilters(nextFilters: SearchFilters) {
    startTransition(() => {
      router.push(buildSearchHref(criteria, nextFilters));
    });
  }

  function handleSortChange(value: string) {
    updateFilters({ ...filters, sort: value as SearchFilters["sort"] });
  }

  function handleStopsChange(value: string) {
    const stops = value === "any" ? null : Number(value);
    updateFilters({ ...filters, maxStops: stops });
  }

  function handleAirlineChange(value: string) {
    updateFilters({ ...filters, airline: value || null });
  }

  function handleTimeChange(value: string) {
    updateFilters({ ...filters, departureWindow: value as SearchFilters["departureWindow"] });
  }

  function handlePriceSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const value = Number(formData.get("maxPrice"));
    updateFilters({ ...filters, maxPrice: Number.isFinite(value) && value > 0 ? value : null });
  }

  function handleReset() {
    startTransition(() => {
      router.push(buildSearchHref(criteria, {
        sort: "price",
        maxStops: null,
        airline: null,
        departureWindow: "any",
        maxPrice: null,
      }));
    });
  }

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {/* Header with count and reset */}
      <div className="flex items-center justify-between gap-2 text-[10px] font-black text-muted uppercase">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <SlidersHorizontal aria-hidden="true" className="size-3.5 sm:size-4 text-primary" />
          <span>{resultCount} verified offer{resultCount === 1 ? "" : "s"}</span>
        </div>
        {activeFilters > 0 && (
          <Badge variant="neutral" className="gap-1 text-[9px] py-0.5">
            {activeFilters} active
            <Button
              variant="ghost"
              size="icon"
              onClick={handleReset}
              className="size-4 p-0 text-[9px] hover:bg-slate-200/60 rounded-full"
              aria-label="Reset filters"
            >
              <X aria-hidden="true" className="size-2.5" />
            </Button>
          </Badge>
        )}
      </div>

      {/* Filter controls grid: 2 cols on mobile, 6 cols on sm+ */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 sm:grid-cols-6 items-end">
        <Select
          id="results-sort"
          label="Sort"
          value={filters.sort}
          onChange={(e) => handleSortChange(e.target.value)}
          options={SORT_OPTIONS}
          containerClassName="col-span-2 sm:col-span-2"
        />
        <Select
          id="results-stops"
          label="Stops"
          value={filters.maxStops === null ? "any" : String(filters.maxStops)}
          onChange={(e) => handleStopsChange(e.target.value)}
          options={STOPS_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          containerClassName="col-span-1"
        />
        <Select
          id="results-time"
          label="Departure"
          value={filters.departureWindow}
          onChange={(e) => handleTimeChange(e.target.value)}
          options={DEPARTURE_WINDOW_OPTIONS}
          containerClassName="col-span-1"
        />
        <Select
          id="results-airline"
          label="Airline"
          value={filters.airline ?? "any"}
          onChange={(e) => handleAirlineChange(e.target.value)}
          options={[
            { value: "any", label: "Any airline" },
            ...airlines.map((a) => ({ value: a.code, label: a.name })),
          ]}
          containerClassName="col-span-2 sm:col-span-1"
        />
        <form onSubmit={handlePriceSubmit} className="col-span-2 sm:col-span-1">
          <label htmlFor="results-max-price" className="flex flex-col gap-1 sm:gap-1.5">
            <span className="text-[9px] sm:text-[10px] font-black tracking-[0.16em] sm:tracking-[0.2em] text-muted uppercase">Max fare</span>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Input
                id="results-max-price"
                type="number"
                min="1"
                step="100"
                value={filters.maxPrice?.toString() ?? ""}
                onChange={() => {}}
                className="h-10 sm:h-12 text-xs sm:text-sm font-bold"
                placeholder="Any max"
                aria-busy={isPending}
              />
              <Button type="submit" size="sm" loading={isPending} loadingLabel="Applying" className="h-10 sm:h-12 px-3 sm:px-4 text-[10px]">
                Apply
              </Button>
            </div>
          </label>
        </form>
      </div>
    </div>
  );
}
