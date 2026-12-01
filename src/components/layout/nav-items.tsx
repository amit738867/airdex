"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/cn";
import { mainNav } from "@/lib/site";

export function NavItems() {
  const pathname = usePathname();

  return (
    <ul className="flex items-center gap-0.5">
      {mainNav.map((item) => {
        const isActive = pathname === item.href;

        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={isActive ? "location" : undefined}
              className={cn(
                "focus-ring group flex h-9 items-center gap-2 rounded-full px-3 text-[10px] font-black tracking-[0.16em] uppercase transition-all duration-300 outline-none",
                isActive
                  ? "bg-primary-soft text-primary-hover"
                  : "text-muted hover:bg-surface-subtle hover:text-foreground",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rounded-full transition-all duration-300",
                  isActive
                    ? "scale-125 bg-primary"
                    : "bg-border-strong group-hover:bg-foreground",
                )}
              />
              <span
                className={cn(
                  "overflow-hidden whitespace-nowrap transition-all duration-300",
                  isActive
                    ? "max-w-32 opacity-100"
                    : "max-w-0 opacity-0 group-hover:max-w-32 group-hover:opacity-100 group-focus-visible:max-w-32 group-focus-visible:opacity-100",
                )}
              >
                {item.label}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
