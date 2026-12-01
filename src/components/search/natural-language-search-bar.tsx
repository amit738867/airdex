"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, Sparkles, Loader2, ArrowRight } from "lucide-react";
import { buildSearchHref } from "@/lib/search-query";

interface NaturalLanguageSearchBarProps {
  className?: string;
  placeholder?: string;
}

export function NaturalLanguageSearchBar({
  className = "",
  placeholder = "e.g. 'book flight from bombay to delhi next week' or 'delhi to goa round trip'",
}: NaturalLanguageSearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/nlp-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Could not parse flight details. Try 'DEL to BOM' or 'flights from Mumbai to Delhi'");
        setLoading(false);
        return;
      }

      const { origin, destination, departureDate, returnDate, tripType, passengers, cabin } = data.parsedCriteria;
      const targetUrl = buildSearchHref({
        origin,
        destination,
        departureDate,
        returnDate,
        tripType,
        passengers,
        cabin,
      });

      router.push(targetUrl);
    } catch (err) {
      setError("Search request failed. Please check your connection.");
      setLoading(false);
    }
  };

  const suggestions = [
    "flight from bombay to delhi",
    "delhi to bangalore round trip",
    "mumbai to goa next weekend",
    "delhi to kolkata 2 passengers",
  ];

  return (
    <div className={`w-full ${className}`}>
      <form onSubmit={handleSearch} className="relative group">
        <div className="relative flex items-center w-full rounded-full border-2 border-border/80 bg-surface/90 shadow-[0_8px_30px_rgb(0,0,0,0.06)] backdrop-blur-xl transition-all duration-300 focus-within:border-primary focus-within:shadow-[0_8px_30px_rgba(5,150,105,0.15)] group-hover:border-border-strong">
          <div className="flex items-center pl-6 pr-2 text-muted pointer-events-none">
            {loading ? (
              <Loader2 className="size-5 animate-spin text-primary" />
            ) : (
              <Search className="size-5 text-muted group-focus-within:text-primary transition-colors" />
            )}
          </div>

          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (error) setError(null);
            }}
            placeholder={placeholder}
            disabled={loading}
            className="w-full bg-transparent py-4 sm:py-5 px-2 text-sm sm:text-base font-semibold text-foreground placeholder:text-muted/60 focus:outline-none tracking-tight disabled:opacity-60"
          />

          <div className="flex items-center pr-2.5 sm:pr-3 gap-2">
            <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-subtle text-[10px] font-black tracking-wider text-muted uppercase border border-border">
              <Sparkles className="size-3 text-primary" />
              AI Search
            </span>

            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="focus-ring flex items-center justify-center size-10 sm:size-11 rounded-full bg-primary text-primary-foreground font-black transition-all duration-300 hover:bg-primary-hover hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100 shadow-sm"
              aria-label="Search flights"
            >
              {loading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ArrowRight className="size-4" />
              )}
            </button>
          </div>
        </div>
      </form>

      {error && (
        <p className="mt-2.5 px-4 text-xs font-semibold text-danger animate-in fade-in slide-in-from-top-1">
          {error}
        </p>
      )}

      {/* Suggested prompts in Signalist style */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 px-2">
        <span className="text-[10px] font-black tracking-[0.2em] text-muted uppercase flex items-center gap-1.5 mr-1">
          <span className="size-1.5 rounded-full bg-primary" />
          Try asking:
        </span>
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setQuery(s);
            }}
            className="focus-ring rounded-full border border-border bg-surface/60 hover:bg-surface hover:border-primary/40 px-3 py-1.5 text-xs font-bold text-foreground/80 hover:text-primary transition-all duration-200"
          >
            &ldquo;{s}&rdquo;
          </button>
        ))}
      </div>
    </div>
  );
}

