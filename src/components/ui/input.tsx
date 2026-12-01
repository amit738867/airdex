import * as React from "react";

import { cn } from "@/lib/cn";

export function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "focus-ring flex h-12 w-full min-w-0 rounded-field border border-border bg-surface px-4 text-sm font-semibold text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] transition-all placeholder:font-normal placeholder:text-subtle hover:border-border-strong focus-visible:border-primary disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 aria-invalid:border-danger aria-invalid:bg-danger-soft aria-invalid:text-danger",
        className,
      )}
      {...props}
    />
  );
}
