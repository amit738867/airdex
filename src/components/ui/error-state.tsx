import * as React from "react";
import { AlertTriangle } from "lucide-react";

import { cn } from "@/lib/cn";

export interface ErrorStateProps
  extends Omit<React.ComponentProps<"div">, "title"> {
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
}

export function ErrorState({
  title = "Something went wrong",
  description = "We could not load this section. Please try again.",
  action,
  className,
  ...props
}: ErrorStateProps) {
  return (
    <div
      data-slot="error-state"
      role="alert"
      className={cn(
        "rounded-card border border-danger/20 bg-danger-soft px-6 py-8 text-center",
        className,
      )}
      {...props}
    >
      <div className="mx-auto flex size-11 items-center justify-center rounded-2xl border border-danger/15 bg-surface text-danger">
        <AlertTriangle aria-hidden="true" className="size-5" />
      </div>
      <h3 className="mt-4 font-display text-lg font-black tracking-[-0.03em] text-foreground">
        {title}
      </h3>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-danger/80">
        {description}
      </p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
