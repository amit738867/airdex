import Link from "next/link";
import { Plane } from "lucide-react";

import { cn } from "@/lib/cn";
import { siteConfig } from "@/lib/site";

export interface BrandProps
  extends Omit<React.ComponentProps<typeof Link>, "href"> {
  href?: string;
  showTagline?: boolean;
  markClassName?: string;
}

export function Brand({
  href = "/",
  showTagline = true,
  className,
  markClassName,
  ...props
}: BrandProps) {
  return (
    <Link
      href={href}
      aria-label={`${siteConfig.name} home`}
      className={cn(
        "focus-ring group inline-flex items-center gap-3 rounded-full outline-none",
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          "flex size-10 items-center justify-center rounded-2xl border border-border bg-surface text-primary shadow-sm transition-colors group-hover:border-primary/30 group-hover:bg-primary-soft",
          markClassName,
        )}
      >
        <Plane aria-hidden="true" className="size-[18px]" strokeWidth={2.2} />
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-xl font-black tracking-[-0.06em] text-foreground">
          {siteConfig.name}
        </span>
        {showTagline ? (
          <span className="mt-1 hidden text-[9px] font-bold tracking-[0.24em] text-muted uppercase sm:block">
            Fare intelligence
          </span>
        ) : null}
      </span>
    </Link>
  );
}
