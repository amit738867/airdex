import * as React from "react";
import { Clock3, FlaskConical, HelpCircle, Radio, TriangleAlert } from "lucide-react";

import { cn } from "@/lib/cn";

export type FreshnessStatus =
  | "live"
  | "recent"
  | "stale"
  | "unavailable"
  | "illustrative"
  | "unknown";

const freshnessStyles: Record<
  FreshnessStatus,
  { icon: React.ReactNode; label: string; className: string }
> = {
  live: {
    icon: <Radio aria-hidden="true" className="size-3.5" />,
    label: "Live",
    className: "border-success/15 bg-success-soft text-success",
  },
  recent: {
    icon: <Clock3 aria-hidden="true" className="size-3.5" />,
    label: "Updated recently",
    className: "border-success/15 bg-success-soft text-success",
  },
  stale: {
    icon: <TriangleAlert aria-hidden="true" className="size-3.5" />,
    label: "May be stale",
    className: "border-warning/15 bg-warning-soft text-warning",
  },
  unavailable: {
    icon: <HelpCircle aria-hidden="true" className="size-3.5" />,
    label: "No data",
    className: "border-border bg-surface-subtle text-muted",
  },
  illustrative: {
    icon: <FlaskConical aria-hidden="true" className="size-3.5" />,
    label: "Illustrative",
    className: "border-warning/15 bg-warning-soft text-warning",
  },
  unknown: {
    icon: <HelpCircle aria-hidden="true" className="size-3.5" />,
    label: "Freshness unknown",
    className: "border-border bg-surface-subtle text-muted",
  },
};

export interface DataFreshnessProps extends React.ComponentProps<"span"> {
  status?: FreshnessStatus;
  label?: string;
  timestamp?: string;
  source?: string;
}

export function DataFreshness({
  status = "unknown",
  label,
  timestamp,
  source,
  className,
  ...props
}: DataFreshnessProps) {
  const style = freshnessStyles[status];
  const text = label ?? style.label;
  const detail = [timestamp, source].filter(Boolean).join(" · ");

  return (
    <span
      data-slot="data-freshness"
      data-status={status}
      title={detail || text}
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[9px] font-black tracking-[0.14em] uppercase",
        style.className,
        className,
      )}
      {...props}
    >
      {style.icon}
      <span>{text}</span>
      {timestamp ? (
        <span className="font-bold tracking-[0.06em] normal-case opacity-75">
          {timestamp}
        </span>
      ) : null}
    </span>
  );
}
