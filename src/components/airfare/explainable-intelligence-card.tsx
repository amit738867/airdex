import * as React from "react";
import { TrendingDown, TrendingUp, Minus, HelpCircle, ShieldAlert, Info } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { PriceClassificationResult } from "@/domain/intelligence/price-status";
import type { CohortLimitation } from "@/domain/intelligence/cohorts";

interface ExplainableIntelligenceCardProps {
  classification: PriceClassificationResult;
  limitations?: CohortLimitation[];
  className?: string;
}

export function ExplainableIntelligenceCard({
  classification,
  limitations = [],
  className,
}: ExplainableIntelligenceCardProps) {
  const {
    status,
    statusLabel,
    hasEnoughHistory,
    currentFare,
    baselineFare,
    typicalRange,
    comparisonWindowDays,
    sampleCount,
    minimumSampleSize,
    currency,
    plainExplanation,
    certaintyLevel,
    certaintyDisclaimer,
  } = classification;

  const currencySymbol = currency === "INR" ? "₹" : currency === "USD" ? "$" : `${currency} `;

  return (
    <Card className={`p-5 space-y-4 ${className || ""}`}>
      {/* Header with Classification Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <span className="text-[10px] font-mono tracking-widest text-muted uppercase block">
            Explainable Fare Status
          </span>
          <div className="flex items-center gap-2.5 mt-1">
            {status === "below_usual" && (
              <Badge variant="success" className="bg-emerald-600 text-white flex items-center gap-1.5 px-2.5 py-1">
                <TrendingDown className="size-3.5" />
                {statusLabel}
              </Badge>
            )}
            {status === "typical" && (
              <Badge variant="neutral" className="flex items-center gap-1.5 px-2.5 py-1">
                <Minus className="size-3.5" />
                {statusLabel}
              </Badge>
            )}
            {status === "above_usual" && (
              <Badge variant="warning" className="flex items-center gap-1.5 px-2.5 py-1">
                <TrendingUp className="size-3.5" />
                {statusLabel}
              </Badge>
            )}
            {(!hasEnoughHistory || status === null) && (
              <Badge variant="neutral" className="bg-muted/20 text-muted-foreground flex items-center gap-1.5 px-2.5 py-1">
                <HelpCircle className="size-3.5" />
                {statusLabel}
              </Badge>
            )}

            <span className="text-xs text-muted">
              {sampleCount} sample{sampleCount === 1 ? "" : "s"} (min {minimumSampleSize})
            </span>
          </div>
        </div>

        <div className="text-right">
          <span className="text-[10px] text-muted block">Observed Fare</span>
          <span className="font-display text-2xl font-black text-foreground">
            {currencySymbol}{currentFare.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Plain Language Explanation Box */}
      <div className="rounded-xl border border-border bg-surface-subtle p-3.5 text-xs text-foreground leading-relaxed">
        <p className="font-medium">{plainExplanation}</p>
      </div>

      {/* Baseline & Range Details */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="rounded-lg border border-border p-2.5 bg-surface">
          <span className="text-[10px] text-muted block uppercase tracking-wider">Comparison Window</span>
          <span className="font-semibold text-foreground mt-0.5 block">
            Last {comparisonWindowDays} days
          </span>
        </div>

        <div className="rounded-lg border border-border p-2.5 bg-surface">
          <span className="text-[10px] text-muted block uppercase tracking-wider">Baseline (Median)</span>
          <span className="font-semibold text-foreground mt-0.5 block">
            {baselineFare !== null ? `${currencySymbol}${baselineFare.toLocaleString()}` : "—"}
          </span>
        </div>

        <div className="rounded-lg border border-border p-2.5 bg-surface">
          <span className="text-[10px] text-muted block uppercase tracking-wider">Typical Range (25th–75th)</span>
          <span className="font-semibold text-foreground mt-0.5 block">
            {typicalRange ? `${currencySymbol}${typicalRange[0].toLocaleString()} – ${currencySymbol}${typicalRange[1].toLocaleString()}` : "Not enough data"}
          </span>
        </div>

        <div className="rounded-lg border border-border p-2.5 bg-surface">
          <span className="text-[10px] text-muted block uppercase tracking-wider">Certainty Level</span>
          <span className="font-semibold text-foreground mt-0.5 capitalize block">
            {certaintyLevel}
          </span>
        </div>
      </div>

      {/* Cohort Equivalence & Limitations Section */}
      {limitations.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
            <Info className="size-3.5 text-muted" />
            <span>Cohort Limitations & Equivalence Notes</span>
          </div>
          <div className="space-y-1 text-[11px] text-muted">
            {limitations.map((lim, idx) => (
              <div key={idx} className="flex items-start gap-1.5">
                <span className="text-warning mt-0.5">•</span>
                <span>{lim.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Statistical Disclaimer */}
      <div className="flex items-start gap-2 pt-1 border-t border-border text-[10px] text-muted">
        <ShieldAlert className="size-3.5 shrink-0 mt-0.5" />
        <p>{certaintyDisclaimer}</p>
      </div>
    </Card>
  );
}
