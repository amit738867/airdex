import Link from "next/link";
import { ArrowUpRight, Luggage, Plane, Clock } from "lucide-react";

import type { FlightOffer } from "@/domain/airfare/types";
import { formatCurrency, formatDuration } from "@/lib/airfare-format";
import { AirlineLogo } from "./airline-logo";

interface OfferCardProps {
  offer: FlightOffer;
  detailHref: string;
}

function stopsLabel(stops: number) {
  if (stops === 0) return "Direct";
  return `${stops} Stop${stops === 1 ? "" : "s"}`;
}

export function OfferCard({ offer, detailHref }: OfferCardProps) {
  const isDirect = offer.outbound.stops === 0;

  return (
    <div className="group relative flex flex-col justify-between overflow-hidden rounded-[22px] sm:rounded-[26px] border border-black/[0.07] bg-white p-4 sm:p-6 shadow-[0_4px_20px_-8px_rgba(28,20,23,0.06)] sm:shadow-[0_8px_30px_-10px_rgba(28,20,23,0.06)] transition-all duration-300 hover:border-primary/30 hover:shadow-[0_18px_45px_-10px_rgba(239,83,80,0.13)] hover:-translate-y-0.5">
      {/* ── Top Header: Transparent Airline Logo, Carrier Name, Flight # & Tags ── */}
      <div>
        <div className="flex items-center justify-between gap-2 sm:gap-3 pb-3 sm:pb-3.5 border-b border-slate-100/80">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <AirlineLogo
              airlineCode={offer.airlineCode}
              airlineName={offer.airlineName}
              size={34}
              className="shrink-0 sm:size-[38px]"
            />
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap min-w-0">
              <span className="font-display text-sm sm:text-base font-black tracking-tight text-foreground truncate">
                {offer.airlineName}
              </span>
              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-black tracking-wider text-slate-500 uppercase">
                {offer.outbound.flightNumber}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <span
              className={`rounded-full px-2 py-0.5 text-[9px] sm:text-[10px] font-black uppercase tracking-wider ${
                isDirect
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200/60"
                  : "bg-amber-50 text-amber-700 border border-amber-200/60"
              }`}
            >
              {stopsLabel(offer.outbound.stops)}
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] sm:text-[10px] font-black text-slate-600 uppercase tracking-wider capitalize">
              {offer.cabin}
            </span>
          </div>
        </div>

        {/* ── Flight Route & Schedule Row ── */}
        <div className="my-3 sm:my-4 rounded-xl sm:rounded-2xl bg-[#faf6f5] border border-slate-100/90 p-3 sm:p-4">
          <div className="flex items-center justify-between gap-1.5 sm:gap-3">
            {/* Departure City & Time */}
            <div className="min-w-[68px] sm:min-w-[76px]">
              <span className="text-[9px] sm:text-[10px] font-black tracking-widest text-slate-400 uppercase">
                {offer.outbound.departureAirport || "DEP"}
              </span>
              <p className="font-display text-xl sm:text-3xl font-black tracking-tight text-foreground">
                {offer.outbound.departureTime}
              </p>
              <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500">
                Departure
              </p>
            </div>

            {/* Flight Flight Path Indicator */}
            <div className="flex flex-1 flex-col items-center px-1 sm:px-2">
              <div className="flex items-center gap-1 text-[10px] sm:text-[11px] font-bold text-slate-600 mb-0.5 sm:mb-1">
                <Clock className="size-2.5 sm:size-3 text-slate-400" />
                <span>{formatDuration(offer.outbound.durationMinutes)}</span>
              </div>
              <div className="relative flex w-full items-center">
                <span className="size-1.5 sm:size-2 rounded-full border-2 border-primary bg-white shadow-xs" />
                <div className="h-0.5 flex-1 border-t-2 border-dashed border-slate-300" />
                <div className="mx-0.5 sm:mx-1 flex size-5 sm:size-6 shrink-0 items-center justify-center rounded-full bg-white shadow-xs border border-slate-200 text-primary">
                  <Plane className="size-3 sm:size-3.5 rotate-90" />
                </div>
                <div className="h-0.5 flex-1 border-t-2 border-dashed border-slate-300" />
                <span className="size-1.5 sm:size-2 rounded-full bg-primary" />
              </div>
              <span className="mt-1 text-[9px] sm:text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                {isDirect ? "Nonstop" : stopsLabel(offer.outbound.stops)}
              </span>
            </div>

            {/* Arrival City & Time */}
            <div className="min-w-[68px] sm:min-w-[76px] text-right">
              <span className="text-[9px] sm:text-[10px] font-black tracking-widest text-slate-400 uppercase">
                {offer.outbound.arrivalAirport || "ARR"}
              </span>
              <p className="font-display text-xl sm:text-3xl font-black tracking-tight text-foreground">
                {offer.outbound.arrivalTime}
              </p>
              <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500">
                {offer.outbound.arrivalDayOffset > 0
                  ? `+${offer.outbound.arrivalDayOffset} Day`
                  : "Arrival"}
              </p>
            </div>
          </div>
        </div>

        {/* Baggage & Fare Perks */}
        <div className="flex items-center justify-between text-[10px] sm:text-[11px] text-slate-500 px-0.5 sm:px-1">
          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
            <Luggage className="size-3 sm:size-3.5 text-slate-400 shrink-0" />
            <span className="font-medium text-slate-600 truncate">
              {offer.baggage || "15 kg Check-in, 7 kg Cabin"}
            </span>
          </div>
          <span className="font-semibold text-slate-400 truncate max-w-[120px] sm:max-w-[150px] shrink-0 text-right">
            {offer.fareConditions || "Standard fare rules"}
          </span>
        </div>
      </div>

      {/* ── Bottom Section: Total Fare & Action (Stacked on mobile, row on desktop) ── */}
      <div className="mt-4 sm:mt-5 border-t border-slate-100 pt-3 sm:pt-3.5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex items-baseline justify-between sm:block">
            <div>
              <span className="block truncate text-[9px] sm:text-[10px] font-black tracking-[0.12em] text-slate-400 uppercase whitespace-nowrap">
                Total ({offer.passengers} {offer.passengers === 1 ? "passenger" : "passengers"})
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-display text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                  {formatCurrency(offer.totalFare, offer.currency)}
                </span>
              </div>
            </div>
            <p className="text-[10px] sm:text-[11px] font-semibold text-slate-400 sm:mt-0.5">
              {formatCurrency(offer.farePerPassenger, offer.currency)} / person
            </p>
          </div>

          <Link
            href={detailHref}
            className="focus-ring group/btn w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 rounded-full bg-primary hover:bg-primary-hover px-5 py-3 sm:py-2.5 text-xs font-black tracking-wider text-white shadow-sm transition-all duration-200 hover:shadow-md hover:scale-[1.02] active:scale-[0.98] touch-manipulation"
          >
            <span>VIEW FARE CONTEXT</span>
            <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
