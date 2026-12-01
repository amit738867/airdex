import Link from "next/link";
import {
  ArrowRight,
  CalendarRange,
  CircleHelp,
  Info,
  Minus,
  Plane,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import type { FareInsight } from "@/domain/airfare/types";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DataFreshness } from "@/components/ui/data-freshness";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  CABIN_LABELS,
  FARE_STATUS_DESCRIPTIONS,
  FARE_STATUS_LABELS,
  TRIP_TYPE_LABELS,
  formatCurrency,
  formatObservedAt,
} from "@/lib/airfare-format";
import { formatDateMedium, formatDateShort } from "@/lib/dates";

interface FareContextPreviewProps {
  insight: FareInsight;
  href: string;
}

export function FareContextPreview({ insight, href }: FareContextPreviewProps) {
  const fare = insight;
  const lower = Math.min(fare.observedFare, fare.typicalLow);
  const upper = Math.max(fare.observedFare, fare.typicalHigh);
  const padding = Math.max(40, (upper - lower) * 0.18);
  const scaleLow = Math.max(0, Math.floor((lower - padding) / 10) * 10);
  const scaleHigh = Math.ceil((upper + padding) / 10) * 10;
  const range = Math.max(1, scaleHigh - scaleLow);
  const pct = (value: number) =>
    Math.min(100, Math.max(0, ((value - scaleLow) / range) * 100));
  const markerPosition = pct(fare.observedFare);
  const typicalStart = pct(fare.typicalLow);
  const typicalWidth = pct(fare.typicalHigh) - typicalStart;
  const dateRange = fare.returnDate
    ? `${formatDateShort(fare.departureDate)} – ${formatDateMedium(fare.returnDate)}`
    : formatDateMedium(fare.departureDate);
  const StatusIcon =
    fare.status === "below_usual"
      ? TrendingDown
      : fare.status === "above_usual"
        ? TrendingUp
        : Minus;
  const statusLabel = fare.status
    ? FARE_STATUS_LABELS[fare.status]
    : "Limited sample";
  const statusDescription = fare.status
    ? FARE_STATUS_DESCRIPTIONS[fare.status]
    : "There is not enough sample history to label this fare confidently.";

  return (
    <Card
      id="fare-insight"
      className="relative scroll-mt-28 overflow-hidden shadow-lift"
    >
      <div className="relative overflow-hidden border-b border-foreground bg-foreground px-6 py-6 text-white">
        <div className="relative z-10 flex items-start justify-between gap-5">
          <div>
            <p className="flex items-center gap-2 text-[10px] font-black tracking-[0.22em] text-primary uppercase">
              <span
                className="size-1.5 rounded-full bg-primary"
                aria-hidden="true"
              />
              Fare context sample
            </p>
            <div className="mt-5 flex items-center gap-3">
              <div>
                <p className="font-display text-2xl font-black tracking-[-0.05em]">
                  {fare.route.origin.code}
                </p>
                <p className="text-[10px] font-bold tracking-[0.16em] text-white/55 uppercase">
                  {fare.route.origin.city}
                </p>
              </div>
              <span className="flex size-8 items-center justify-center rounded-full border border-white/10 bg-white/5">
                <ArrowRight aria-hidden="true" className="size-4 text-primary" />
              </span>
              <div>
                <p className="font-display text-2xl font-black tracking-[-0.05em]">
                  {fare.route.destination.code}
                </p>
                <p className="text-[10px] font-bold tracking-[0.16em] text-white/55 uppercase">
                  {fare.route.destination.city}
                </p>
              </div>
            </div>
          </div>
          <Badge variant="warning">Demo data</Badge>
        </div>

        <div className="relative z-10 mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[10px] font-bold tracking-[0.16em] text-white/55 uppercase">
          <span className="flex items-center gap-1.5">
            <CalendarRange aria-hidden="true" className="size-3.5" />
            {dateRange}
          </span>
          <span>{TRIP_TYPE_LABELS[fare.tripType]}</span>
          <span>{CABIN_LABELS[fare.cabin]}</span>
          <span>{fare.passengers} passenger{fare.passengers === 1 ? "" : "s"}</span>
        </div>

        <Plane
          aria-hidden="true"
          className="absolute -right-4 -bottom-8 size-36 rotate-[-18deg] text-white/[0.04]"
        />
      </div>

      <div className="p-6 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-black tracking-[0.2em] text-muted uppercase">
              Sample observed fare
            </p>
            <p className="mt-2 font-display text-5xl font-black tracking-[-0.06em] text-foreground">
              {formatCurrency(fare.observedFare)}
            </p>
          </div>
          <div className="max-w-56 rounded-2xl border border-primary/15 bg-primary-soft px-4 py-3">
            <p className="flex items-center gap-2 text-xs font-black text-primary-hover">
              <StatusIcon aria-hidden="true" className="size-4" />
              {statusLabel}
            </p>
            <p className="mt-1 text-xs leading-5 text-primary-hover/80">
              {statusDescription}
            </p>
          </div>
        </div>

        <div className="mt-7">
          <div className="flex items-center justify-between text-[10px] font-black tracking-[0.16em] text-muted uppercase">
            <span>{formatCurrency(scaleLow)}</span>
            <span>{formatCurrency(scaleHigh)}</span>
          </div>
          <div
            role="img"
            aria-label={`Sample fare range from ${formatCurrency(scaleLow)} to ${formatCurrency(scaleHigh)}. The sample fare is ${formatCurrency(fare.observedFare)}, with a typical range of ${formatCurrency(fare.typicalLow)} to ${formatCurrency(fare.typicalHigh)}.`}
            className="relative mt-3 h-3 rounded-full ring-1 ring-foreground/5 ring-inset"
            style={{
              background:
                "linear-gradient(90deg, #e0f2fe 0%, #ecfdf5 28%, #fef3c7 100%)",
            }}
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-0 rounded-full border-x border-primary/30 bg-primary/35"
              style={{
                left: `${typicalStart}%`,
                width: `${typicalWidth}%`,
              }}
            />
            <span
              aria-hidden="true"
              className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-surface bg-primary shadow-[0_0_0_1px_rgba(5,150,105,0.25),0_6px_14px_rgba(5,150,105,0.28)]"
              style={{ left: `${markerPosition}%` }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between text-[10px] font-bold text-muted">
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-info/30" aria-hidden="true" />
              Lower
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-primary/40" aria-hidden="true" />
              Typical range
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-warning/30" aria-hidden="true" />
              Higher
            </span>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-background p-4">
            <p className="text-[9px] font-black tracking-[0.18em] text-muted uppercase">
              Typical range
            </p>
            <p className="mt-1.5 text-sm font-black text-foreground">
              {formatCurrency(fare.typicalLow)}–{formatCurrency(fare.typicalHigh)}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-background p-4">
            <p className="text-[9px] font-black tracking-[0.18em] text-muted uppercase">
              Sample size
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-black text-foreground">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label="About sample size"
                    className="focus-ring rounded-full text-subtle transition-colors hover:text-primary"
                  >
                    <CircleHelp aria-hidden="true" className="size-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  This sample needs at least {fare.minimumSampleSize} observations
                  before AIRDEX labels a fare. Demo observations are deterministic.
                </TooltipContent>
              </Tooltip>
              {fare.sampleSize}
            </p>
          </div>
          <div className="col-span-2 rounded-2xl border border-border bg-background p-4 sm:col-span-1">
            <p className="text-[9px] font-black tracking-[0.18em] text-muted uppercase">
              Status
            </p>
            <p className="mt-1.5 text-sm font-black text-foreground">
              {fare.hasReliableContext ? "Context available" : "Limited context"}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-dashed border-border px-4 py-3 text-xs leading-5 text-muted">
          <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-primary" />
          <p>
            This is a sample snapshot, not a quote. Observed {formatObservedAt(fare.observedAt)} from {fare.source}.
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <DataFreshness
            status={fare.freshness}
            label={fare.freshness === "stale" ? "Sample may be stale" : "Sample data"}
            source={fare.source}
          />
          <Link
            href={href}
            className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-[10px] font-black tracking-[0.16em] uppercase transition-colors hover:bg-primary-soft hover:text-primary-hover"
          >
            View full context
            <ArrowRight aria-hidden="true" className="size-3.5" />
          </Link>
        </div>

        <p className="mt-4 flex items-center gap-1.5 text-[10px] font-black tracking-[0.16em] text-subtle uppercase">
          <ShieldCheck aria-hidden="true" className="size-3.5" />
          No provider connected · no booking
        </p>
      </div>
    </Card>
  );
}
