import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/cn";

export const buttonVariants = cva(
  "focus-ring inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-transparent text-[11px] font-black uppercase tracking-[0.16em] transition-all duration-300 outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-busy:cursor-wait",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground shadow-[0_18px_40px_-18px_rgba(5,150,105,0.65)] hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-[0_20px_40px_-16px_rgba(5,150,105,0.45)] active:translate-y-0",
        secondary:
          "border-border bg-surface text-foreground shadow-[0_8px_24px_-18px_rgba(15,23,42,0.35)] hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary-hover",
        ghost:
          "text-muted hover:bg-primary-soft hover:text-primary-hover",
        soft: "bg-primary-soft text-primary-hover hover:bg-primary hover:text-primary-foreground",
        danger:
          "bg-danger text-white shadow-[0_16px_34px_-18px_rgba(220,38,38,0.55)] hover:-translate-y-0.5 hover:bg-danger/90",
        link: "h-auto rounded-none px-0 text-primary-hover underline-offset-4 hover:underline",
      },
      size: {
        default: "h-12 px-6",
        sm: "h-10 px-5 text-[10px]",
        lg: "h-14 px-8 text-xs",
        icon: "size-11 p-0",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  loadingLabel?: string;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  loadingLabel = "Loading",
  disabled,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      type={asChild ? undefined : type}
      data-slot="button"
      aria-busy={loading || undefined}
      disabled={asChild ? undefined : disabled || loading}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          <span className="sr-only">{loadingLabel}</span>
        </>
      ) : null}
      {children}
    </Comp>
  );
}
