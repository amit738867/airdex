"use client";

import * as React from "react";

import type {
  CabinClass,
  SearchCriteria,
  TripType,
} from "@/domain/airfare/types";

export const DEMO_STORAGE_KEYS = {
  recentSearches: "airdex.recent-searches.v1",
  watchlist: "airdex.watchlist.v1",
  alerts: "airdex.alerts.v1",
} as const;

const STORAGE_EVENT = "airdex:demo-storage";

export interface RecentSearch {
  id: string;
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string | null;
  tripType: TripType;
  passengers: number;
  cabin: CabinClass;
  viewedAt: string;
}

export interface WatchedRoute {
  id: string;
  origin: string;
  destination: string;
  cabin: CabinClass;
  tripType: TripType;
  passengers: number;
  watchedAt: string;
}

export interface DemoAlert {
  id: string;
  origin: string;
  destination: string;
  cabin: CabinClass;
  tripType: TripType;
  passengers: number;
  targetPrice: number;
  currency: "USD";
  createdAt: string;
}

function notify() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STORAGE_EVENT));
  }
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getServerSnapshot() {
  return "[]";
}

function readList<T>(key: string): T[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const parsed = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeList<T>(key: string, value: T[]) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    notify();
  } catch {
    // Local demo storage can fail in private browsing; the UI remains usable.
  }
}

export function useDemoList<T>(key: string): T[] {
  const raw = React.useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(key) ?? "[]",
    getServerSnapshot,
  );

  return React.useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }, [raw]);
}

export function recordRecentSearch(criteria: SearchCriteria) {
  const list = readList<RecentSearch>(DEMO_STORAGE_KEYS.recentSearches);
  const id = [
    criteria.origin,
    criteria.destination,
    criteria.departureDate,
    criteria.cabin,
    criteria.tripType,
  ].join("-");
  const next: RecentSearch = {
    id,
    origin: criteria.origin,
    destination: criteria.destination,
    departureDate: criteria.departureDate,
    returnDate: criteria.returnDate,
    tripType: criteria.tripType,
    passengers: criteria.passengers,
    cabin: criteria.cabin,
    viewedAt: new Date().toISOString(),
  };

  writeList(
    DEMO_STORAGE_KEYS.recentSearches,
    [next, ...list.filter((item) => item.id !== id)].slice(0, 4),
  );
}

export function saveWatchedRoute(
  route: Omit<WatchedRoute, "id" | "watchedAt">,
) {
  const list = readList<WatchedRoute>(DEMO_STORAGE_KEYS.watchlist);
  const id = [
    route.origin,
    route.destination,
    route.cabin,
    route.tripType,
    route.passengers,
  ].join("-");

  writeList(DEMO_STORAGE_KEYS.watchlist, [
    { ...route, id, watchedAt: new Date().toISOString() },
    ...list.filter((item) => item.id !== id),
  ]);
}

export function removeWatchedRoute(id: string) {
  writeList(
    DEMO_STORAGE_KEYS.watchlist,
    readList<WatchedRoute>(DEMO_STORAGE_KEYS.watchlist).filter(
      (item) => item.id !== id,
    ),
  );
}

export function saveDemoAlert(
  alert: Omit<DemoAlert, "id" | "createdAt" | "currency">,
) {
  const list = readList<DemoAlert>(DEMO_STORAGE_KEYS.alerts);
  const id = [
    alert.origin,
    alert.destination,
    alert.cabin,
    alert.tripType,
    alert.passengers,
    alert.targetPrice,
  ].join("-");

  writeList(DEMO_STORAGE_KEYS.alerts, [
    {
      ...alert,
      id,
      currency: "USD",
      createdAt: new Date().toISOString(),
    },
    ...list.filter((item) => item.id !== id),
  ]);
}
