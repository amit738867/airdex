"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, Search } from "lucide-react";

import type {
  Airport,
  CabinClass,
  SearchCriteria,
  TripType,
} from "@/domain/airfare/types";
import { AirportAutocomplete } from "@/components/ui/airport-autocomplete";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { IconButton } from "@/components/ui/icon-button";
import { Select } from "@/components/ui/select";
import { sampleAirports } from "@/lib/airports";
import { getAirportByCode } from "@/lib/airports";
import {
  CABIN_OPTIONS,
  PASSENGER_OPTIONS,
  TRIP_TYPE_OPTIONS,
} from "@/lib/airfare-format";
import { isBeforeIsoDate, toIsoDate } from "@/lib/dates";
import { recordRecentSearch } from "@/lib/demo-storage";
import {
  buildSearchHref,
  DEMO_DEFAULT_DATE,
  DEMO_DEFAULT_RETURN,
} from "@/lib/search-query";
import { cn } from "@/lib/cn";

const FALLBACK_CRITERIA: SearchCriteria = {
  origin: "DEL",
  destination: "BOM",
  departureDate: DEMO_DEFAULT_DATE,
  returnDate: DEMO_DEFAULT_RETURN,
  tripType: "round_trip",
  passengers: 1,
  cabin: "economy",
};

interface SearchFormProps {
  initialCriteria?: SearchCriteria;
  variant?: "hero" | "compact";
  className?: string;
}

type FormErrors = Partial<
  Record<"origin" | "destination" | "departure" | "return", string>
>;

function airportOrDefault(code: string): Airport | null {
  return getAirportByCode(code);
}

export function SearchForm({
  initialCriteria,
  variant = "hero",
  className,
}: SearchFormProps) {
  const router = useRouter();
  const initial = initialCriteria ?? FALLBACK_CRITERIA;
  const [origin, setOrigin] = React.useState<Airport | null>(
    airportOrDefault(initial.origin),
  );
  const [destination, setDestination] = React.useState<Airport | null>(
    airportOrDefault(initial.destination),
  );
  const [tripType, setTripType] = React.useState<TripType>(initial.tripType);
  const [departureDate, setDepartureDate] = React.useState(
    initial.departureDate,
  );
  const [returnDate, setReturnDate] = React.useState(
    initial.returnDate ?? "",
  );
  const [passengers, setPassengers] = React.useState(
    String(initial.passengers),
  );
  const [cabin, setCabin] = React.useState<CabinClass>(initial.cabin);
  const [errors, setErrors] = React.useState<FormErrors>({});
  const [isPending, startTransition] = React.useTransition();

  function validate(): FormErrors {
    const nextErrors: FormErrors = {};
    const today = toIsoDate(new Date());

    if (!origin) {
      nextErrors.origin = "Choose a departure airport from the list.";
    }
    if (!destination) {
      nextErrors.destination = "Choose a destination airport from the list.";
    }
    if (origin && destination && origin.code === destination.code) {
      nextErrors.destination = "Choose a different destination airport.";
    }
    if (!departureDate) {
      nextErrors.departure = "Choose a departure date.";
    } else if (isBeforeIsoDate(departureDate, today)) {
      nextErrors.departure = "Choose a future departure date.";
    }
    if (tripType === "round_trip") {
      if (!returnDate) {
        nextErrors.return = "Choose a return date for a round trip.";
      } else if (
        departureDate &&
        isBeforeIsoDate(returnDate, departureDate)
      ) {
        nextErrors.return = "Return must be on or after departure.";
      }
    }

    return nextErrors;
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0 || !origin || !destination) {
      return;
    }

    const criteria: SearchCriteria = {
      origin: origin.code,
      destination: destination.code,
      departureDate,
      returnDate: tripType === "round_trip" ? returnDate : null,
      tripType,
      passengers: Number(passengers),
      cabin,
    };

    recordRecentSearch(criteria);
    startTransition(() => {
      router.push(buildSearchHref(criteria));
    });
  }

  function swapAirports() {
    setOrigin(destination);
    setDestination(origin);
    setErrors({});
  }

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <form
      role="search"
      aria-label="Search sample airfares"
      onSubmit={handleSubmit}
      className={cn("space-y-4", className)}
    >
      {hasErrors ? (
        <div
          role="alert"
          className="rounded-2xl border border-danger/20 bg-danger-soft px-4 py-3 text-xs font-semibold text-danger"
        >
          Check the highlighted fields, then try again.
        </div>
      ) : null}

      <div className="grid gap-2 sm:gap-3 grid-cols-[1fr_auto_1fr] items-end">
        <AirportAutocomplete
          id="search-origin"
          label="From"
          options={sampleAirports}
          value={origin}
          onValueChange={(airport) => {
            setOrigin(airport);
            setErrors((current) => ({ ...current, origin: undefined }));
          }}
          error={errors.origin}
          placeholder="City / Code"
          required
          maxResults={6}
        />
        <IconButton
          label="Swap departure and destination"
          variant="secondary"
          size="default"
          onClick={swapAirports}
          className="size-10 sm:size-12 self-end mb-1 justify-self-center rounded-full shrink-0 shadow-xs"
        >
          <ArrowLeftRight aria-hidden="true" className="size-3.5 sm:size-4" />
        </IconButton>
        <AirportAutocomplete
          id="search-destination"
          label="To"
          options={sampleAirports}
          value={destination}
          onValueChange={(airport) => {
            setDestination(airport);
            setErrors((current) => ({ ...current, destination: undefined }));
          }}
          error={errors.destination}
          placeholder="City / Code"
          required
          maxResults={6}
        />
      </div>

      <div
        className={cn(
          "grid gap-2.5 sm:gap-4 grid-cols-2",
          variant === "hero"
            ? "sm:grid-cols-2 lg:grid-cols-3"
            : "sm:grid-cols-2 lg:grid-cols-3",
        )}
      >
        <Select
          id="search-trip-type"
          label="Trip type"
          value={tripType}
          onChange={(event) =>
            setTripType(
              event.target.value === "one_way" ? "one_way" : "round_trip",
            )
          }
          options={TRIP_TYPE_OPTIONS}
          containerClassName="col-span-1"
        />
        <DatePicker
          id="search-departure"
          label="Departure"
          value={departureDate}
          onChange={(event) => setDepartureDate(event.target.value)}
          error={errors.departure}
          required
          containerClassName="col-span-1"
        />
        {tripType === "round_trip" ? (
          <DatePicker
            id="search-return"
            label="Return"
            value={returnDate}
            onChange={(event) => setReturnDate(event.target.value)}
            error={errors.return}
            required
            containerClassName="col-span-1"
          />
        ) : null}
        <Select
          id="search-passengers"
          label="Passengers"
          value={passengers}
          onChange={(event) => setPassengers(event.target.value)}
          options={PASSENGER_OPTIONS}
          containerClassName="col-span-1"
        />
        <Select
          id="search-cabin"
          label="Cabin"
          value={cabin}
          onChange={(event) => setCabin(event.target.value as CabinClass)}
          options={CABIN_OPTIONS}
          containerClassName={tripType === "round_trip" ? "col-span-2 sm:col-span-1" : "col-span-1"}
        />
        <div className={cn("flex items-end", tripType === "round_trip" ? "col-span-2 sm:col-span-1" : "col-span-2 sm:col-span-1")}>
          <Button
            type="submit"
            size="lg"
            loading={isPending}
            loadingLabel="Comparing live fares"
            className="w-full h-12 sm:h-14 font-black"
          >
            <Search aria-hidden="true" className="size-4" />
            Compare fares
          </Button>
        </div>
      </div>

      <p className="text-[10px] leading-5 text-muted">
        AIRDEX aggregates verified live domestic and international airfare intelligence in real-time.
      </p>
    </form>
  );
}
