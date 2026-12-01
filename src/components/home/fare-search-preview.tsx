import { Info, Search } from "lucide-react";

import { AirportAutocomplete } from "@/components/ui/airport-autocomplete";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DatePicker } from "@/components/ui/date-picker";
import { Select } from "@/components/ui/select";
import { sampleAirports } from "@/lib/airports";

const newYork = sampleAirports.find((airport) => airport.code === "JFK");
const lisbon = sampleAirports.find((airport) => airport.code === "LIS");

export function FareSearchPreview() {
  return (
    <Card className="relative p-5 shadow-lift sm:p-7">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[10px] font-black tracking-[0.24em] text-primary-hover uppercase">
            Plan a fare check
          </p>
          <h2 className="mt-2 font-display text-xl font-black tracking-[-0.04em] text-foreground">
            Search structure preview
          </h2>
        </div>
        <Badge variant="warning">Preview only</Badge>
      </div>

      <div role="search" aria-label="Preview fare search" className="mt-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <AirportAutocomplete
            id="origin"
            name="origin"
            label="From"
            options={sampleAirports}
            defaultValue={newYork}
            placeholder="New York (JFK)"
            describedBy="search-preview-note"
            maxResults={5}
          />
          <AirportAutocomplete
            id="destination"
            name="destination"
            label="To"
            options={sampleAirports}
            defaultValue={lisbon}
            placeholder="Lisbon (LIS)"
            describedBy="search-preview-note"
            maxResults={5}
          />
          <DatePicker
            id="departure"
            name="departure"
            label="Departure"
            defaultValue="2026-05-14"
            aria-describedby="search-preview-note"
          />
          <DatePicker
            id="return"
            name="return"
            label="Return"
            defaultValue="2026-05-21"
            aria-describedby="search-preview-note"
          />
          <Select
            id="travelers"
            name="travelers"
            label="Travelers"
            defaultValue="1"
            aria-describedby="search-preview-note"
            options={[
              { value: "1", label: "1 traveler" },
              { value: "2", label: "2 travelers" },
              { value: "3", label: "3 travelers" },
              { value: "4", label: "4 travelers" },
            ]}
          />
          <Select
            id="cabin"
            name="cabin"
            label="Cabin"
            defaultValue="economy"
            aria-describedby="search-preview-note"
            options={[
              { value: "economy", label: "Economy" },
              { value: "premium", label: "Premium economy" },
              { value: "business", label: "Business" },
              { value: "first", label: "First" },
            ]}
          />
        </div>

        <Button
          disabled
          className="mt-4 h-14 w-full"
          aria-describedby="search-preview-note"
        >
          <Search aria-hidden="true" className="size-4" />
          Search fares · preview only
        </Button>
      </div>

      <p
        id="search-preview-note"
        className="mt-5 flex items-start gap-2 rounded-2xl bg-surface-subtle px-4 py-3 text-xs leading-5 text-muted"
      >
        <Info
          aria-hidden="true"
          className="mt-0.5 size-3.5 shrink-0 text-primary"
        />
        Layout preview only. No request is sent and no fare provider is
        connected.
      </p>
    </Card>
  );
}
