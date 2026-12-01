import * as React from "react";

import { cn } from "@/lib/cn";

export interface SectionHeadingProps
  extends Omit<React.ComponentProps<"div">, "title"> {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  align?: "left" | "center";
  as?: "h1" | "h2" | "h3";
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "left",
  as = "h2",
  className,
  ...props
}: SectionHeadingProps) {
  const Heading = as;

  return (
    <div
      data-slot="section-heading"
      className={cn("flex flex-col gap-4", className)}
      {...props}
    >
      <div
        className={cn(
          "flex flex-col gap-6",
          action && "sm:flex-row sm:items-end sm:justify-between",
        )}
      >
        <div
          className={cn(
            "max-w-2xl",
            align === "center" && "mx-auto flex flex-col items-center text-center",
          )}
        >
          {eyebrow ? (
            <p className="mb-3 flex items-center gap-2 text-[10px] font-black tracking-[0.22em] text-primary-hover uppercase">
              <span className="h-px w-5 bg-primary/40" aria-hidden="true" />
              {eyebrow}
            </p>
          ) : null}
          <Heading
            className={cn(
              "font-display font-black text-foreground",
              as === "h1" ? "text-display-lg" : "text-display-sm",
            )}
          >
            {title}
          </Heading>
          {description ? (
            <p className="mt-4 text-sm leading-7 text-muted sm:text-base">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </div>
  );
}
