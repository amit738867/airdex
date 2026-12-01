"use client";

import Link from "next/link";
import { ArrowUpRight, Info, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";

const statusRows = [
  { label: "Live search", value: "EaseMyTrip · Indian domestic" },
  { label: "Fare calendar", value: "ixigo route graphs" },
  { label: "NLP search", value: "Gemini AI + rule engine" },
  { label: "Booking / payments", value: "Not connected" },
  { label: "Notifications", value: "Not connected" },
  { label: "Demo data labels", value: "Clearly marked" },
];

export function PreviewStatusDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <IconButton label="Preview status" variant="ghost" size="sm">
          <Info aria-hidden="true" className="size-4" />
        </IconButton>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <Badge variant="brand" className="w-fit">
            Live Beta
          </Badge>
          <DialogTitle>Data status</DialogTitle>
          <DialogDescription>
            AIRDEX fetches real-time flight inventory from EaseMyTrip for
            Indian domestic routes, and historical fare graphs from ixigo.
            No booking or payment is made.
          </DialogDescription>
        </DialogHeader>

        <dl className="mt-6 divide-y divide-border rounded-2xl border border-border bg-surface-subtle/60 px-4">
          {statusRows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 py-3"
            >
              <dt className="text-xs font-semibold text-muted">{row.label}</dt>
              <dd className="text-right text-xs font-black text-foreground">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-primary/15 bg-primary-soft px-4 py-3 text-xs leading-5 text-primary-hover">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <p>
            Live fares are observed from EaseMyTrip and are shown as
            intelligence context only. AIRDEX does not book, quote, or
            guarantee any price.
          </p>
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <button
              type="button"
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              Close
            </button>
          </DialogClose>
          <DialogClose asChild>
            <Link
              href="/#coverage"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              Coverage & limits
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
