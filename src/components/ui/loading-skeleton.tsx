import * as React from "react";

import { cn } from "@/lib/cn";

type SkeletonVariant = "line" | "card" | "chart" | "avatar" | "table";

export interface LoadingSkeletonProps extends React.ComponentProps<"div"> {
  label?: string;
  variant?: SkeletonVariant;
  count?: number;
}

const lineWidths = ["w-[92%]", "w-[74%]", "w-[84%]", "w-[58%]"];

function SkeletonShape({ variant }: { variant: SkeletonVariant }) {
  if (variant === "avatar") {
    return <div className="size-12 animate-pulse rounded-full bg-surface-strong" />;
  }

  if (variant === "chart") {
    return (
      <div className="chart-grid relative h-56 overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="absolute right-6 bottom-6 left-6 flex items-end gap-2">
          {[34, 52, 44, 68, 58, 76, 64].map((height, index) => (
            <div
              key={index}
              className="flex-1 animate-pulse rounded-t-md bg-primary/15"
              style={{ height: `${height}%` }}
            />
          ))}
        </div>
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <div className="size-10 animate-pulse rounded-xl bg-surface-strong" />
        <div className="h-3 w-2/3 animate-pulse rounded-full bg-surface-strong" />
        <div className="h-3 w-full animate-pulse rounded-full bg-surface-strong" />
        <div className="h-3 w-4/5 animate-pulse rounded-full bg-surface-strong" />
      </div>
    );
  }

  if (variant === "table") {
    return (
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="flex items-center gap-3">
            <div className="size-8 animate-pulse rounded-lg bg-surface-strong" />
            <div className="h-3 flex-1 animate-pulse rounded-full bg-surface-strong" />
            <div className="h-3 w-16 animate-pulse rounded-full bg-surface-strong" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {lineWidths.map((width) => (
        <div
          key={width}
          className={cn("h-3 animate-pulse rounded-full bg-surface-strong", width)}
        />
      ))}
    </div>
  );
}

export function LoadingSkeleton({
  label = "Loading content",
  variant = "line",
  count = 1,
  className,
  ...props
}: LoadingSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn("space-y-3", className)}
      {...props}
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} aria-hidden="true">
          <SkeletonShape variant={variant} />
        </div>
      ))}
    </div>
  );
}
