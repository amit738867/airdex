import * as React from "react";

import { cn } from "@/lib/cn";

const containerSizes = {
  narrow: "max-w-3xl",
  default: "max-w-7xl",
  wide: "max-w-[90rem]",
  full: "max-w-none",
} as const;

export interface ContainerProps extends React.ComponentProps<"div"> {
  size?: keyof typeof containerSizes;
}

export function Container({
  size = "default",
  className,
  ...props
}: ContainerProps) {
  return (
    <div
      data-slot="container"
      className={cn(
        "mx-auto w-full px-gutter",
        containerSizes[size],
        className,
      )}
      {...props}
    />
  );
}
