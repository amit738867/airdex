import { CircleHelp, Minus, TrendingDown, TrendingUp } from "lucide-react";

import type { FareInsight } from "@/domain/airfare/types";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DataFreshness } from "@/components/ui/data-freshness";
import {
  FARE_STATUS_BADGE_VARIANT,
  FARE_STATUS_DESCRIPTIONS,
  FARE_STATUS_LABELS,
  formatCurrency,
  formatObservedAt,
} from "@/lib/airfare-format";
import { cn } from "@/lib/cn";

interface FareSummaryProps {
  insight: FareInsight;
  className?: string;
}

export function FareSummary({ insight, className }: FareSummaryProps) {
  const StatusIcon =
    insight.status === "below_usual"
      ? TrendingDown
      : insight.status === "above_usual"
        ? TrendingUp
        : insight.status === "typical"
          ? Minus
          : CircleHelp;

  return (
    <Card className={cn("overflow-hidden rounded-[20px] sm:rounded-card", className)}>
      <div className="grid grid-cols-2 divide-x divide-y divide-border/60 bg-border/40 sm:divide-none sm:gap-px sm:bg-border lg:grid-cols-4">
        <div className="bg-surface p-3.5 sm:p-5">
          <p className="text-[8px] sm:text-[9px] font-black tracking-[0.14em] sm:tracking-[0.18em] text-muted uppercase">
            {insight.dataKind === "live" ? "Observed lowest" : "Sample observed"}
          </p>
          <p className="mt-1 sm:mt-2 font-display text-xl sm:text-3xl font-black tracking-[-0.04em] sm:tracking-[-0.05em] text-foreground">
            {formatCurrency(insight.observedFare, insight.currency)}
          </p>
          <p className="mt-0.5 sm:mt-1 text-[9px] sm:text-[10px] font-bold text-muted truncate">
            {insight.passengers} pax · {insight.tripType === "round_trip" ? "round trip" : "one way"}
          </p>
        </div>

        <div className="bg-surface p-3.5 sm:p-5">
          <p className="text-[8px] sm:text-[9px] font-black tracking-[0.14em] sm:tracking-[0.18em] text-muted uppercase">
            Typical range
          </p>
          <p className="mt-1 sm:mt-2 text-base sm:text-xl font-black tracking-[-0.03em] text-foreground">
            {formatCurrency(insight.typicalLow, insight.currency)}–{formatCurrency(insight.typicalHigh, insight.currency)}
          </p>
          <p className="mt-0.5 sm:mt-1 text-[9px] sm:text-[10px] font-bold text-muted truncate">
            Median {formatCurrency(insight.typicalMedian, insight.currency)}
          </p>
        </div>

        <div className="bg-surface p-3.5 sm:p-5">
          <p className="text-[8px] sm:text-[9px] font-black tracking-[0.14em] sm:tracking-[0.18em] text-muted uppercase">
            Fare read
          </p>
          <div className="mt-1 sm:mt-2 flex items-center gap-1.5">
            {insight.status ? (
              <Badge variant={FARE_STATUS_BADGE_VARIANT[insight.status]} className="text-[9px] px-2 py-0.5">
                {FARE_STATUS_LABELS[insight.status]}
              </Badge>
            ) : (
              <Badge variant="neutral" className="text-[9px] px-2 py-0.5">Limited sample</Badge>
            )}
          </div>
          <p className="mt-1 sm:mt-2 text-[9px] sm:text-[10px] leading-4 sm:leading-5 text-muted line-clamp-2">
            {insight.status
              ? FARE_STATUS_DESCRIPTIONS[insight.status]
              : "Not enough observations."}
          </p>
        </div>

        <div className="bg-surface p-3.5 sm:p-5">
          <p className="text-[8px] sm:text-[9px] font-black tracking-[0.14em] sm:tracking-[0.18em] text-muted uppercase">
            Context quality
          </p>
          <p className="mt-1 sm:mt-2 flex items-center gap-1.5 text-base sm:text-xl font-black tracking-[-0.03em] text-foreground">
            <StatusIcon aria-hidden="true" className="size-4 sm:size-5 text-primary shrink-0" />
            <span className="truncate">{insight.sampleSize} verified</span>
          </p>
          <p className="mt-0.5 sm:mt-1 text-[9px] sm:text-[10px] font-bold text-muted truncate">
            {insight.windowDays}-day window
          </p>
        </div>
      </div>
    </Card>
  );
}
