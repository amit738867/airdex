"use client";

import Link from "next/link";
import { CircleUserRound, Bell, Bookmark, FileText, Activity } from "lucide-react";

import {
  Dropdown,
  DropdownContent,
  DropdownItem,
  DropdownLabel,
  DropdownSeparator,
  DropdownTrigger,
} from "@/components/ui/dropdown";
import { IconButton } from "@/components/ui/icon-button";

export function HeaderActionsMenu() {
  return (
    <Dropdown>
      <DropdownTrigger asChild>
        <IconButton label="Account and menu" variant="secondary" size="sm">
          <CircleUserRound aria-hidden="true" className="size-4" />
        </IconButton>
      </DropdownTrigger>
      <DropdownContent className="w-56">
        <DropdownLabel>Traveler Workspace</DropdownLabel>
        <DropdownItem asChild>
          <Link href="/watchlist" className="flex items-center gap-2">
            <Bookmark aria-hidden="true" className="size-4 text-primary" />
            Watchlist & Alerts
          </Link>
        </DropdownItem>
        <DropdownSeparator />
        <DropdownLabel>About AIRDEX</DropdownLabel>
        <DropdownItem asChild>
          <Link href="/about" className="flex items-center gap-2">
            <FileText aria-hidden="true" className="size-4 text-muted" />
            Transparency & Methodology
          </Link>
        </DropdownItem>
        <DropdownSeparator />
        <DropdownItem asChild>
          <Link href="/admin/source-monitoring" className="flex items-center gap-2 text-xs text-muted">
            <Activity aria-hidden="true" className="size-3.5 text-warning" />
            Admin Operations
          </Link>
        </DropdownItem>
      </DropdownContent>
    </Dropdown>
  );
}
