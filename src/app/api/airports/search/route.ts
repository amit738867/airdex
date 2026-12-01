import { NextResponse } from "next/server";
import { providerService } from "@/server/providers";
import { sampleAirports } from "@/lib/airports";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") || searchParams.get("query") || "").trim();

    if (!query || query.length < 2) {
      return NextResponse.json({ airports: sampleAirports.slice(0, 15) });
    }

    // 1. First search local comprehensive airport list
    const qLower = query.toLowerCase();
    const localMatches = sampleAirports.filter(
      (a) =>
        a.code.toLowerCase().includes(qLower) ||
        a.city.toLowerCase().includes(qLower) ||
        a.name.toLowerCase().includes(qLower)
    );

    // 2. Fetch live suggestions from Skyscanner autosuggest
    try {
      const liveSuggestions = await providerService.searchAirports(query, 8);
      if (liveSuggestions && liveSuggestions.length > 0) {
        // Merge without duplicates
        const seen = new Set<string>();
        const merged = [];

        for (const live of liveSuggestions) {
          if (!seen.has(live.code)) {
            seen.add(live.code);
            merged.push({
              code: live.code,
              city: live.city || live.name,
              name: live.name,
              country: live.country || "India",
            });
          }
        }

        for (const local of localMatches) {
          if (!seen.has(local.code)) {
            seen.add(local.code);
            merged.push(local);
          }
        }

        return NextResponse.json({ airports: merged.slice(0, 12), source: "skyscanner_live" });
      }
    } catch (err) {
      console.warn("Skyscanner live suggestion fetch warning:", err);
    }

    return NextResponse.json({ airports: localMatches.slice(0, 12), source: "catalog" });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Airport search failed" },
      { status: 500 }
    );
  }
}

