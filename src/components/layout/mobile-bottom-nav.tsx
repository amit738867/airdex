"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, LineChart, CalendarDays, Bookmark } from "lucide-react";

import { cn } from "@/lib/cn";

const MOBILE_ITEMS = [
  {
    href: "/search",
    label: "Search",
    icon: Search,
  },
  {
    href: "/calendar",
    label: "Calendar",
    icon: CalendarDays,
  },
  {
    href: "/insights",
    label: "Insights",
    icon: LineChart,
  },
  {
    href: "/watchlist",
    label: "Watchlist",
    icon: Bookmark,
  },
] as const;

export function MobileBottomNav() {
  const pathname = usePathname();

  // Hide on root home screen so jet zoom reveal has 100% immersive stage
  if (pathname === "/") {
    return null;
  }

  return (
    <nav
      aria-label="Mobile Navigation Bar"
      className="fixed bottom-0 left-0 right-0 z-40 block lg:hidden pb-[env(safe-area-inset-bottom,0px)]"
    >
      <div className="mx-auto max-w-md px-3 pb-2.5 pt-1">
        <div className="flex items-center justify-around rounded-[26px] border border-black/[0.08] bg-white/95 px-2 py-2 shadow-[0_12px_40px_-10px_rgba(28,20,23,0.18)] backdrop-blur-2xl">
          {MOBILE_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex flex-1 flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-all duration-200 active:scale-95 touch-manipulation",
                  isActive
                    ? "text-primary font-black"
                    : "text-slate-500 hover:text-slate-900 font-semibold"
                )}
              >
                <div
                  className={cn(
                    "flex size-8 items-center justify-center rounded-xl transition-all duration-200",
                    isActive ? "bg-primary-soft text-primary shadow-xs" : "bg-transparent"
                  )}
                >
                  <Icon
                    strokeWidth={isActive ? 2.6 : 2}
                    className="size-4.5"
                    aria-hidden="true"
                  />
                </div>
                <span className="mt-1 text-[10px] tracking-tight leading-none">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

