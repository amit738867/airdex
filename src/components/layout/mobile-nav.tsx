"use client";

import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";

import { Brand } from "@/components/layout/brand";
import { buttonVariants } from "@/components/ui/button";
import { DataFreshness } from "@/components/ui/data-freshness";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { mainNav } from "@/lib/site";

export function MobileNav() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <IconButton
          label="Open navigation"
          variant="secondary"
          size="sm"
          className="lg:hidden"
        >
          <Menu aria-hidden="true" className="size-4" />
        </IconButton>
      </DialogTrigger>

      <DialogContent
        showClose={false}
        className="top-0 right-0 left-auto h-dvh max-h-dvh w-[min(23rem,calc(100%-1.5rem))] -translate-x-0 -translate-y-0 rounded-none rounded-l-panel p-0 sm:p-0"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-border p-5">
            <DialogTitle className="sr-only">Navigation</DialogTitle>
            <DialogDescription className="sr-only">
              Primary AIRDEX navigation and preview actions.
            </DialogDescription>
            <Brand showTagline={false} />
            <DialogClose asChild>
              <IconButton label="Close navigation" variant="ghost" size="sm">
                <X aria-hidden="true" className="size-4" />
              </IconButton>
            </DialogClose>
          </div>

          <nav aria-label="Mobile primary" className="flex-1 overflow-y-auto p-4">
            <ul className="flex flex-col gap-1">
              {mainNav.map((item) => (
                <li key={item.href}>
                  <DialogClose asChild>
                    <Link
                      href={item.href}
                      className="focus-ring group flex items-start gap-3 rounded-2xl p-3 transition-colors outline-none hover:bg-surface-subtle"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 size-2 shrink-0 rounded-full border border-border-strong bg-surface transition-colors group-hover:border-primary group-hover:bg-primary"
                      />
                      <span>
                        <span className="block text-sm font-black text-foreground">
                          {item.label}
                        </span>
                        <span className="mt-0.5 block text-xs leading-5 text-muted">
                          {item.description}
                        </span>
                      </span>
                    </Link>
                  </DialogClose>
                </li>
              ))}
              <li className="my-2 border-t border-border pt-2">
                <span className="px-3 text-[10px] font-black tracking-wider text-subtle uppercase">Trust & Settings</span>
              </li>
              <li>
                <DialogClose asChild>
                  <Link
                    href="/about"
                    className="focus-ring group flex items-start gap-3 rounded-2xl p-3 transition-colors outline-none hover:bg-surface-subtle"
                  >
                    <span className="mt-1.5 size-2 shrink-0 rounded-full border border-border-strong bg-surface" />
                    <span>
                      <span className="block text-sm font-semibold text-foreground">Transparency & Methodology</span>
                      <span className="mt-0.5 block text-xs leading-5 text-muted">How AIRDEX evaluates cohorts and metrics</span>
                    </span>
                  </Link>
                </DialogClose>
              </li>
            </ul>
          </nav>

          <div className="space-y-4 border-t border-border p-5">
            <DataFreshness status="recent" label="Live Indian inventory" />
            <DialogClose asChild>
              <Link
                href="/search"
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className: "w-full",
                })}
              >
                Search flights
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </DialogClose>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
