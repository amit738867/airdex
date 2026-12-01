import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/cn";

const iconButtonVariants = cva(
  "focus-ring inline-flex items-center justify-center rounded-full border border-transparent transition-all duration-300 outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground shadow-[0_14px_30px_-16px_rgba(5,150,105,0.7)] hover:-translate-y-0.5 hover:bg-primary-hover",
        secondary:
          "border-border bg-surface text-foreground shadow-sm hover:border-primary/30 hover:bg-primary-soft hover:text-primary-hover",
        ghost: "text-muted hover:bg-primary-soft hover:text-primary-hover",
        soft: "bg-primary-soft text-primary-hover hover:bg-primary hover:text-primary-foreground",
        danger: "bg-danger-soft text-danger hover:bg-danger hover:text-white",
      },
      size: {
        sm: "size-9",
        default: "size-11",
        lg: "size-12",
      },
    },
    defaultVariants: {
      variant: "secondary",
      size: "default",
    },
  },
);

export interface IconButtonProps
  extends Omit<React.ComponentProps<"button">, "children">,
    VariantProps<typeof iconButtonVariants> {
  label: string;
  children: React.ReactNode;
  asChild?: boolean;
}

export function IconButton({
  label,
  className,
  variant,
  size,
  asChild = false,
  children,
  type = "button",
  ...props
}: IconButtonProps) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      type={asChild ? undefined : type}
      data-slot="icon-button"
      aria-label={label}
      title={label}
      className={cn(iconButtonVariants({ variant, size, className }))}
      {...props}
    >
      {children}
    </Comp>
  );
}
