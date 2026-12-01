import * as React from "react";
import { ChartNoAxesCombined } from "lucide-react";

import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingSkeleton } from "@/components/ui/loading-skeleton";
import { cn } from "@/lib/cn";

export type ChartState = "ready" | "loading" | "empty" | "error";

export interface ChartFrameProps
  extends Omit<React.ComponentProps<"div">, "title"> {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  legend?: React.ReactNode;
  state?: ChartState;
  emptyMessage?: string;
  errorMessage?: string;
  action?: React.ReactNode;
  plotClassName?: string;
}

export function ChartFrame({
  title,
  description,
  actions,
  meta,
  legend,
  state = "ready",
  emptyMessage = "Not enough data to draw this chart yet.",
  errorMessage = "This chart could not be loaded. No values are being shown.",
  action,
  plotClassName,
  children,
  className,
  ...props
}: ChartFrameProps) {
  return (
    <Card className={cn("overflow-hidden", className)} {...props}>
      <div className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div>
          <h3 className="font-display text-lg font-black tracking-[-0.03em] text-foreground">
            {title}
          </h3>
          {description ? (
            <p className="mt-1.5 max-w-md text-xs leading-5 text-muted">
              {description}
            </p>
          ) : null}
        </div>
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>

      <div className={cn("p-5 sm:p-6", plotClassName)}>
        {state === "loading" ? <LoadingSkeleton variant="chart" /> : null}
        {state === "empty" ? (
          <EmptyState
            icon={<ChartNoAxesCombined aria-hidden="true" className="size-5" />}
            title="No chart data"
            description={emptyMessage}
            action={action}
            className="py-10"
          />
        ) : null}
        {state === "error" ? (
          <ErrorState description={errorMessage} action={action} />
        ) : null}
        {state === "ready" ? children : null}
      </div>

      {legend || meta ? (
        <div className="flex flex-col gap-3 border-t border-border bg-surface-subtle/60 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          {legend ? <div className="text-[10px] text-muted">{legend}</div> : null}
          {meta ? <div className="text-[10px] text-muted">{meta}</div> : null}
        </div>
      ) : null}
    </Card>
  );
}

export interface ChartPlaceholderProps extends React.ComponentProps<"div"> {
  label?: string;
  height?: string;
}

export function ChartPlaceholder({
  label = "Chart data will appear when a verified source is connected.",
  height = "h-64",
  className,
  ...props
}: ChartPlaceholderProps) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        "chart-grid relative overflow-hidden rounded-2xl border border-border bg-surface",
        height,
        className,
      )}
      {...props}
    >
      <div
        aria-hidden="true"
        className="absolute inset-6 flex items-end gap-2 opacity-60"
      >
        {[28, 44, 36, 58, 46, 68, 52, 74, 62, 80].map((barHeight, index) => (
          <div
            key={index}
            className="flex-1 rounded-t-md bg-primary/10"
            style={{ height: `${barHeight}%` }}
          />
        ))}
      </div>
      <div className="absolute inset-0 flex items-center justify-center bg-surface/45">
        <p className="max-w-xs rounded-full border border-border bg-surface px-4 py-2 text-center text-[10px] font-black tracking-[0.12em] text-muted uppercase shadow-sm">
          {label}
        </p>
      </div>
    </div>
  );
}
