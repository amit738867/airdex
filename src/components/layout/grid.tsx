import * as React from "react";

import { cn } from "@/lib/cn";

const gridColumns = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
  12: "grid-cols-1 lg:grid-cols-12",
} as const;

const gridGaps = {
  sm: "gap-3",
  md: "gap-5",
  lg: "gap-8",
  xl: "gap-12",
} as const;

const gridSpans = {
  1: "lg:col-span-1",
  2: "lg:col-span-2",
  3: "lg:col-span-3",
  4: "lg:col-span-4",
  5: "lg:col-span-5",
  6: "lg:col-span-6",
  7: "lg:col-span-7",
  8: "lg:col-span-8",
  9: "lg:col-span-9",
  10: "lg:col-span-10",
  11: "lg:col-span-11",
  12: "lg:col-span-12",
} as const;

export interface GridProps extends React.ComponentProps<"div"> {
  columns?: keyof typeof gridColumns;
  gap?: keyof typeof gridGaps;
}

export function Grid({
  columns = 12,
  gap = "md",
  className,
  ...props
}: GridProps) {
  return (
    <div
      data-slot="grid"
      className={cn("grid", gridColumns[columns], gridGaps[gap], className)}
      {...props}
    />
  );
}

export interface GridItemProps extends React.ComponentProps<"div"> {
  span?: keyof typeof gridSpans;
}

export function GridItem({ span, className, ...props }: GridItemProps) {
  return (
    <div
      data-slot="grid-item"
      className={cn(span ? gridSpans[span] : undefined, className)}
      {...props}
    />
  );
}
