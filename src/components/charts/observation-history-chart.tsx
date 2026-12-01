"use client";

import * as React from "react";
import { format } from "date-fns";
import { AlertCircle } from "lucide-react";
import { cn } from "@/lib/cn";

export interface ChartObservationPoint {
  date: string; // ISO YYYY-MM-DD
  fare: number | null;
  observedAt?: string | Date;
  airline?: string;
  flightNumber?: string;
}

export interface ObservationHistoryChartProps {
  observations: ChartObservationPoint[];
  typicalRange?: [number, number] | null;
  medianFare?: number | null;
  currency?: string;
  windowDays?: number;
  lastObservedAt?: string | Date | null;
  className?: string;
}

export function ObservationHistoryChart({
  observations,
  typicalRange,
  medianFare,
  currency = "INR",
  windowDays = 30,
  lastObservedAt,
  className,
}: ObservationHistoryChartProps) {
  const [activePoint, setActivePoint] = React.useState<ChartObservationPoint | null>(null);

  const currencySymbol = currency === "INR" ? "₹" : currency === "USD" ? "$" : `${currency} `;

  // Filter valid points with numbers
  const validPoints = React.useMemo(() => {
    return observations
      .filter((p) => typeof p.fare === "number" && p.fare > 0 && !isNaN(p.fare))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [observations]);

  // Identify date gaps (> 1 calendar day between consecutive valid points)
  const gaps = React.useMemo(() => {
    const detected: Array<{ from: string; to: string; daysGap: number }> = [];
    for (let i = 0; i < validPoints.length - 1; i++) {
      const d1 = new Date(validPoints[i].date).getTime();
      const d2 = new Date(validPoints[i + 1].date).getTime();
      const diffDays = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
      if (diffDays > 1) {
        detected.push({
          from: validPoints[i].date,
          to: validPoints[i + 1].date,
          daysGap: diffDays - 1,
        });
      }
    }
    return detected;
  }, [validPoints]);

  if (validPoints.length === 0) {
    return (
      <div className={cn("flex flex-col items-center justify-center p-8 border border-border rounded-xl bg-surface-subtle/50 text-center", className)}>
        <AlertCircle className="size-8 text-muted mb-2" />
        <p className="font-display font-bold text-foreground">No Historical Observations</p>
        <p className="text-xs text-muted max-w-sm mt-1">
          No verified fare observations have been recorded for this cohort yet. Gaps are shown honestly; values are never manufactured.
        </p>
      </div>
    );
  }

  // Calculate scales
  const fares = validPoints.map((p) => p.fare as number);
  const minFareVal = Math.min(...fares, typicalRange ? typicalRange[0] : Infinity);
  const maxFareVal = Math.max(...fares, typicalRange ? typicalRange[1] : -Infinity);
  const paddingY = (maxFareVal - minFareVal) * 0.15 || 500;
  const yMin = Math.max(0, Math.floor((minFareVal - paddingY) / 100) * 100);
  const yMax = Math.ceil((maxFareVal + paddingY) / 100) * 100;
  const yRange = yMax - yMin || 1;

  // SVG dimensions
  const width = 640;
  const height = 240;
  const paddingLeft = 65;
  const paddingRight = 25;
  const paddingTop = 25;
  const paddingBottom = 40;
  const plotWidth = width - paddingLeft - paddingRight;
  const plotHeight = height - paddingTop - paddingBottom;

  const getX = (index: number) => {
    if (validPoints.length === 1) return paddingLeft + plotWidth / 2;
    return paddingLeft + (index / (validPoints.length - 1)) * plotWidth;
  };

  const getY = (fare: number) => {
    return paddingTop + plotHeight - ((fare - yMin) / yRange) * plotHeight;
  };

  // Generate line segments (break line if gap > 2 days to NOT interpolate missing data)
  const segments: Array<Array<{ x: number; y: number; point: ChartObservationPoint }>> = [];
  let currentSegment: Array<{ x: number; y: number; point: ChartObservationPoint }> = [];

  validPoints.forEach((p, idx) => {
    const pt = { x: getX(idx), y: getY(p.fare as number), point: p };
    if (idx === 0) {
      currentSegment.push(pt);
    } else {
      const prevDate = new Date(validPoints[idx - 1].date).getTime();
      const currDate = new Date(p.date).getTime();
      const diffDays = Math.round((currDate - prevDate) / (1000 * 60 * 60 * 24));
      if (diffDays > 2) {
        // Gap exists: close current segment and start fresh (do NOT interpolate)
        segments.push(currentSegment);
        currentSegment = [pt];
      } else {
        currentSegment.push(pt);
      }
    }
  });
  if (currentSegment.length > 0) {
    segments.push(currentSegment);
  }

  return (
    <div className={cn("space-y-3", className)}>
      {/* Chart Meta & Legend Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-4 text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-primary inline-block" />
            <span>Observed fare</span>
          </span>
          {typicalRange && (
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 h-2 rounded bg-emerald-500/20 border border-emerald-500/40 inline-block" />
              <span>Typical range ({currencySymbol}{typicalRange[0].toLocaleString()}–{currencySymbol}{typicalRange[1].toLocaleString()})</span>
            </span>
          )}
          {gaps.length > 0 && (
            <span className="flex items-center gap-1.5 text-warning font-medium">
              <span className="w-3.5 border-t border-dashed border-warning inline-block" />
              <span>{gaps.length} observation gap{gaps.length === 1 ? "" : "s"} (no data)</span>
            </span>
          )}
        </div>
        {lastObservedAt && (
          <span className="text-[11px] text-muted">
            Last observation: {format(new Date(lastObservedAt), "MMM d, yyyy HH:mm")} ({windowDays}d window)
          </span>
        )}
      </div>

      {/* SVG Plot Canvas */}
      <div className="relative border border-border rounded-xl bg-surface p-3 overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible select-none">
          {/* Y Axis Grid Lines & Labels */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const fareVal = Math.round(yMin + ratio * yRange);
            const yPos = paddingTop + plotHeight - ratio * plotHeight;
            return (
              <g key={ratio}>
                <line
                  x1={paddingLeft}
                  y1={yPos}
                  x2={width - paddingRight}
                  y2={yPos}
                  stroke="currentColor"
                  className="text-border"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <text
                  x={paddingLeft - 8}
                  y={yPos + 4}
                  textAnchor="end"
                  className="fill-muted text-[10px] font-mono"
                >
                  {currencySymbol}{fareVal.toLocaleString()}
                </text>
              </g>
            );
          })}

          {/* Typical Range Shaded Band */}
          {typicalRange && (
            <rect
              x={paddingLeft}
              y={getY(typicalRange[1])}
              width={plotWidth}
              height={Math.max(2, getY(typicalRange[0]) - getY(typicalRange[1]))}
              className="fill-emerald-500/10 stroke-emerald-500/30"
              strokeDasharray="2 2"
            />
          )}

          {/* Median Reference Line */}
          {medianFare && (
            <line
              x1={paddingLeft}
              y1={getY(medianFare)}
              x2={width - paddingRight}
              y2={getY(medianFare)}
              stroke="#059669"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
          )}

          {/* Line Segments (Only drawn between non-gap consecutive observations) */}
          {segments.map((seg, sIdx) => {
            if (seg.length < 2) return null;
            const pathData = seg
              .map((pt, pIdx) => (pIdx === 0 ? `M ${pt.x} ${pt.y}` : `L ${pt.x} ${pt.y}`))
              .join(" ");
            return (
              <path
                key={sIdx}
                d={pathData}
                fill="none"
                stroke="#059669"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          {/* Observation Points */}
          {validPoints.map((pt, idx) => {
            const cx = getX(idx);
            const cy = getY(pt.fare as number);
            const isHovered = activePoint?.date === pt.date;

            return (
              <g
                key={idx}
                className="cursor-pointer transition-transform"
                onMouseEnter={() => setActivePoint(pt)}
                onMouseLeave={() => setActivePoint(null)}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={isHovered ? 6 : 4}
                  className={cn(
                    "transition-all fill-surface stroke-primary stroke-[2.5]",
                    isHovered && "fill-primary stroke-surface shadow-md"
                  )}
                />
                {/* X Axis Date Label */}
                {(idx === 0 || idx === validPoints.length - 1 || idx % Math.ceil(validPoints.length / 5) === 0) && (
                  <text
                    x={cx}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-muted text-[10px]"
                  >
                    {format(new Date(pt.date), "MMM d")}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Active Point Floating Tooltip */}
        {activePoint && (
          <div className="absolute top-4 right-4 bg-foreground text-background text-xs rounded-lg p-2.5 shadow-lg pointer-events-none animate-in fade-in">
            <p className="font-semibold text-emerald-400">
              {currencySymbol}{(activePoint.fare ?? 0).toLocaleString()}
            </p>
            <p className="text-[11px] text-zinc-300">
              Date: {format(new Date(activePoint.date), "MMMM d, yyyy")}
            </p>
            {activePoint.airline && (
              <p className="text-[10px] text-zinc-400">
                {activePoint.airline} {activePoint.flightNumber || ""}
              </p>
            )}
            <p className="text-[9px] text-zinc-400 mt-1">
              Verified historical observation
            </p>
          </div>
        )}
      </div>

      {/* Explicit Gap Disclosure */}
      {gaps.length > 0 && (
        <div className="rounded-lg bg-warning/10 border border-warning/20 p-2.5 text-xs text-warning flex items-start gap-2">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Observation Gaps Detected: </span>
            {gaps.map((g, i) => (
              <span key={i}>
                {i > 0 && ", "}
                {g.daysGap} day{g.daysGap === 1 ? "" : "s"} between {format(new Date(g.from), "MMM d")} and {format(new Date(g.to), "MMM d")}
              </span>
            ))}
            . Missing dates are not interpolated; only verified timestamps are plotted.
          </div>
        </div>
      )}
    </div>
  );
}
