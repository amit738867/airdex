"use client";

import * as React from "react";
import { ChevronDown, Loader2, MapPin, Search } from "lucide-react";

import { Field, fieldDescribedBy } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { AirportOption } from "@/lib/airports";
import { cn } from "@/lib/cn";

export type { AirportOption } from "@/lib/airports";

export interface AirportAutocompleteProps {
  id: string;
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  name?: string;
  value?: AirportOption | null;
  defaultValue?: AirportOption | null;
  onValueChange?: (airport: AirportOption | null) => void;
  options: AirportOption[];
  placeholder?: string;
  emptyMessage?: string;
  maxResults?: number;
  disabled?: boolean;
  loading?: boolean;
  required?: boolean;
  optional?: boolean;
  describedBy?: string;
  className?: string;
}

function formatAirport(airport: AirportOption) {
  return `${airport.city} (${airport.code})`;
}

export function AirportAutocomplete({
  id,
  label,
  hint,
  error,
  name,
  value,
  defaultValue = null,
  onValueChange,
  options,
  placeholder = "Search city or airport",
  emptyMessage = "No matching airports in this sample list.",
  maxResults = 8,
  disabled = false,
  loading = false,
  required = false,
  optional = false,
  describedBy,
  className,
}: AirportAutocompleteProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const listboxId = `${id}-listbox`;
  const describedByIds = [fieldDescribedBy(id, error, hint), describedBy]
    .filter(Boolean)
    .join(" ");
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = React.useState(defaultValue);
  const selected = isControlled ? value : internalValue;
  const [query, setQuery] = React.useState(selected ? formatAirport(selected) : "");
  const [open, setOpen] = React.useState(false);
  const [highlightedIndex, setHighlightedIndex] = React.useState(-1);

  const normalizedQuery = query.trim().toLowerCase();
  const selectedLabel = selected ? formatAirport(selected).toLowerCase() : "";
  const matchingOptions =
    !normalizedQuery || normalizedQuery === selectedLabel
      ? options
      : options.filter((airport) =>
          [airport.code, airport.city, airport.name, airport.country]
            .join(" ")
            .toLowerCase()
            .includes(normalizedQuery),
        );
  const filteredOptions = matchingOptions.slice(0, maxResults);

  const selectedCode = selected?.code ?? null;
  const [syncedSelectedCode, setSyncedSelectedCode] =
    React.useState(selectedCode);

  if (selectedCode !== syncedSelectedCode) {
    setSyncedSelectedCode(selectedCode);
    setQuery(selected ? formatAirport(selected) : "");
  }

  React.useEffect(() => {
    if (!open) {
      return;
    }

    function handlePointerDown(event: PointerEvent) {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setHighlightedIndex(-1);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  function updateSelection(airport: AirportOption | null) {
    if (!isControlled) {
      setInternalValue(airport);
    }
    onValueChange?.(airport);
  }

  function handleSelect(airport: AirportOption) {
    updateSelection(airport);
    setQuery(formatAirport(airport));
    setOpen(false);
    setHighlightedIndex(-1);
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    setQuery(event.target.value);
    setOpen(true);
    setHighlightedIndex(event.target.value.trim() ? 0 : -1);

    if (selected) {
      updateSelection(null);
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setHighlightedIndex((index) =>
        filteredOptions.length === 0
          ? -1
          : Math.min(index + 1, filteredOptions.length - 1),
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      setHighlightedIndex((index) =>
        index <= 0 ? 0 : Math.min(index - 1, filteredOptions.length - 1),
      );
      return;
    }

    if (event.key === "Enter") {
      if (!open) {
        return;
      }

      const highlighted = filteredOptions[highlightedIndex];
      if (highlighted) {
        event.preventDefault();
        handleSelect(highlighted);
      }
      return;
    }

    if (event.key === "Escape") {
      setOpen(false);
      setHighlightedIndex(-1);
      setQuery(selected ? formatAirport(selected) : "");
      return;
    }

    if (event.key === "Tab") {
      setOpen(false);
      setHighlightedIndex(-1);
    }
  }

  const activeOptionId =
    open && highlightedIndex >= 0 && filteredOptions[highlightedIndex]
      ? `${id}-option-${highlightedIndex}`
      : undefined;

  const input = (
    <div ref={rootRef} className="relative">
      <MapPin
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-subtle"
      />
      <Input
        id={id}
        name={name}
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-activedescendant={activeOptionId}
        aria-describedby={describedByIds || undefined}
        aria-invalid={Boolean(error) || undefined}
        aria-busy={loading || undefined}
        value={query}
        placeholder={placeholder}
        disabled={disabled || loading}
        className="pr-11 pl-11"
        onChange={handleInputChange}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        onBlur={(event) => {
          if (
            rootRef.current &&
            !rootRef.current.contains(event.relatedTarget as Node | null)
          ) {
            setOpen(false);
            setHighlightedIndex(-1);
          }
        }}
      />
      {loading ? (
        <Loader2
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 animate-spin text-primary"
        />
      ) : (
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-subtle transition-transform",
            open && "rotate-180",
          )}
        />
      )}

      {open ? (
        <div className="absolute top-[calc(100%+0.5rem)] right-0 left-0 z-[60] overflow-hidden rounded-2xl border border-border bg-surface shadow-lift">
          {loading ? (
            <div className="flex items-center gap-2 px-4 py-4 text-xs text-muted">
              <Loader2 aria-hidden="true" className="size-4 animate-spin text-primary" />
              Searching airports...
            </div>
          ) : filteredOptions.length === 0 ? (
            <div className="flex items-center gap-2 px-4 py-4 text-xs text-muted">
              <Search aria-hidden="true" className="size-4 text-subtle" />
              {emptyMessage}
            </div>
          ) : (
            <ul
              id={listboxId}
              role="listbox"
              aria-label={typeof label === "string" ? label : "Airport suggestions"}
              className="max-h-72 overflow-y-auto p-1.5"
            >
              {filteredOptions.map((airport, index) => {
                const isHighlighted = index === highlightedIndex;
                const isSelected = selected?.code === airport.code;

                return (
                  <li
                    key={`${airport.code}-${airport.name}`}
                    id={`${id}-option-${index}`}
                    role="option"
                    aria-selected={isSelected}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-4 rounded-xl px-3 py-2.5 transition-colors",
                      isHighlighted
                        ? "bg-primary-soft text-primary-hover"
                        : "text-foreground hover:bg-surface-subtle",
                    )}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => handleSelect(airport)}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-black text-foreground">
                        {airport.city}
                      </span>
                      <span className="block truncate text-[11px] text-muted">
                        {airport.name} · {airport.country}
                      </span>
                    </span>
                    <span className="rounded-lg border border-border bg-surface px-2 py-1 font-mono text-[10px] font-bold text-muted">
                      {airport.code}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}

      {name ? <input type="hidden" name={name} value={selected?.code ?? ""} /> : null}
    </div>
  );

  if (!label) {
    return <div className={className}>{input}</div>;
  }

  return (
    <Field
      id={id}
      label={label}
      hint={hint}
      error={error}
      required={required}
      optional={optional}
      className={className}
    >
      {input}
    </Field>
  );
}
