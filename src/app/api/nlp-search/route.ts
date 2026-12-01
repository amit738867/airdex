import { NextResponse } from "next/server";
import { sampleAirports } from "@/lib/airports";
import { callGemini, GeminiFlightAssistantResponse, ChatMessageContext } from "@/lib/gemini";

// Map common aliases, city names, and misspellings to IATA airport codes
const CITY_TO_IATA: Record<string, string> = {
  bombay: "BOM",
  mumbai: "BOM",
  delhi: "DEL",
  "new delhi": "DEL",
  bangalore: "BLR",
  bengaluru: "BLR",
  calcutta: "CCU",
  kolkata: "CCU",
  madras: "MAA",
  chennai: "MAA",
  hyderabad: "HYD",
  hydrabad: "HYD",
  chandigarh: "IXC",
  goa: "GOI",
  dabolim: "GOI",
  mopa: "GOX",
  pune: "PNQ",
  ahmedabad: "AMD",
  kochi: "COK",
  cochin: "COK",
  jaipur: "JAI",
  lucknow: "LKO",
  amritsar: "ATQ",
  varanasi: "VNS",
  banaras: "VNS",
  kashi: "VNS",
  patna: "PAT",
  guwahati: "GAU",
  srinagar: "SXR",
  bhubaneswar: "BBI",
  indore: "IDR",
  nagpur: "NAG",
  coimbatore: "CJB",
  surat: "STV",
  visakhapatnam: "VTZ",
  vizag: "VTZ",
  vadodara: "BDQ",
  dehradun: "DED",
  ranchi: "IXR",
  raipur: "RPR",
  mangalore: "IXE",
  trichy: "TRZ",
  madurai: "IXM",
  bagdogra: "IXB",
  dubai: "DXB",
  london: "LHR",
  singapore: "SIN",
  "new york": "JFK",
  nyc: "JFK",
};

interface ParsedFlightQuery {
  origin: string | null;
  destination: string | null;
  departureDate: string | null;
  returnDate: string | null;
  tripType: "round_trip" | "one_way";
  passengers: number;
  cabin: "economy" | "premium_economy" | "business" | "first";
}

function resolveCityOrCode(raw: string): string | null {
  const clean = raw.trim().toLowerCase().replace(/[^a-z0-9 ]/g, "");
  if (!clean || clean.length < 2) return null;
  if (CITY_TO_IATA[clean]) return CITY_TO_IATA[clean];

  const exactMatch = sampleAirports.find(
    (a) => a.code.toLowerCase() === clean || a.city.toLowerCase() === clean
  );
  if (exactMatch) return exactMatch.code;

  if (clean.length >= 4) {
    const nameMatch = sampleAirports.find((a) => a.name.toLowerCase().includes(clean));
    if (nameMatch) return nameMatch.code;
  }

  if (clean.length === 3) return clean.toUpperCase();
  return null;
}

function parseWithRuleEngine(query: string): ParsedFlightQuery | null {
  const text = query.toLowerCase().trim();

  let originStr = "";
  let destStr = "";

  const fromToMatch =
    text.match(/\bfrom\s+([a-z\s]+?)\s+to\s+([a-z\s]+?)(?:\s+(?:in|on|for|tomorrow|next|return|round|one|economy|business|passenger|\d{4})|$)/i) ||
    text.match(/\b([a-z]+)\s+to\s+([a-z]+)\b/i);

  if (fromToMatch) {
    originStr = fromToMatch[1];
    destStr = fromToMatch[2];
  } else {
    const betweenMatch = text.match(/between\s+([a-z\s]+?)\s+and\s+([a-z\s]+?)(?:\s+|$)/i);
    if (betweenMatch) {
      originStr = betweenMatch[1];
      destStr = betweenMatch[2];
    }
  }

  originStr = originStr.replace(/^from\s+/i, "").trim();
  destStr = destStr.trim();

  let origin = originStr ? resolveCityOrCode(originStr) : null;
  let destination = destStr ? resolveCityOrCode(destStr) : null;

  if (!destination) {
    const toSingleMatch =
      text.match(/(?:to|visit|reach|in|for)\s+([a-z\s]+?)(?:\s+(?:on|for|tomorrow|next|return|round|one|economy|business|passenger|\d{4})|$)/i) ||
      text.match(/(?:tomorrow|next week|weekend|today)\s+([a-z]+)\b/i);
    if (toSingleMatch) {
      destination = resolveCityOrCode(toSingleMatch[1].trim());
    }
  }

  if (!origin) {
    const fromSingleMatch = text.match(
      /(?:from|leaving|departing|origin)\s+([a-z\s]+?)(?:\s+(?:on|for|tomorrow|next|return|round|one|economy|business|passenger|\d{4})|$)/i
    );
    if (fromSingleMatch) {
      origin = resolveCityOrCode(fromSingleMatch[1].trim());
    }
  }

  if (!origin && !destination) {
    for (const token of text.split(/\s+/)) {
      const code = resolveCityOrCode(token);
      if (code) {
        destination = code;
        break;
      }
    }
  }

  const now = new Date();
  let departureDate: string | null = null;
  const returnDate: string | null = null;
  let tripType: "round_trip" | "one_way" = "one_way";

  if (text.includes("round trip") || text.includes("return")) {
    tripType = "round_trip";
  }

  if (text.includes("tomorrow")) {
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    departureDate = tomorrow.toISOString().slice(0, 10);
  } else if (text.includes("today")) {
    departureDate = now.toISOString().slice(0, 10);
  } else if (text.includes("next week")) {
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    departureDate = nextWeek.toISOString().slice(0, 10);
  } else if (text.includes("next weekend") || text.includes("this weekend") || text.includes("weekend")) {
    const daysUntilSaturday = ((6 - now.getDay() + 7) % 7) || 7;
    const weekendDate = new Date(now.getTime() + daysUntilSaturday * 24 * 60 * 60 * 1000);
    departureDate = weekendDate.toISOString().slice(0, 10);
  }

  let passengers = 1;
  const paxMatch = text.match(/(\d+)\s*(?:passengers?|pax|people|adults?)/i);
  if (paxMatch) {
    passengers = Math.min(9, Math.max(1, parseInt(paxMatch[1], 10)));
  }

  let cabin: "economy" | "premium_economy" | "business" | "first" = "economy";
  if (text.includes("business")) cabin = "business";
  else if (text.includes("first class") || text.includes("first")) cabin = "first";
  else if (text.includes("premium economy")) cabin = "premium_economy";

  return {
    origin,
    destination,
    departureDate,
    returnDate: tripType === "round_trip" ? returnDate : null,
    tripType,
    passengers,
    cabin,
  };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const query = body?.query;
    const currentFields = body?.currentFields || {};
    const messages: ChatMessageContext[] = body?.messages || [];

    if (!query || typeof query !== "string") {
      return NextResponse.json({ error: "Search query is required" }, { status: 400 });
    }

    const todayStr = new Date().toISOString().slice(0, 10);

    // ── 1. Interactive Multi-turn Gemini AI ──
    const geminiPrompt = `You are an intelligent, ultra-fast flight booking assistant.
Your job is to understand the user's intent from the current message and conversation history, update the flight search criteria, and provide a helpful, natural response.

Today's Date: ${todayStr}

Current Flight Criteria:
- Origin: ${currentFields.origin || "null"}
- Destination: ${currentFields.destination || "null"}
- Departure Date: ${currentFields.departureDate || "null"}
- Trip Type: ${currentFields.tripType || "one_way"}
- Cabin: ${currentFields.cabin || "economy"}
- Passengers: ${currentFields.passengers || 1}

Recent Conversation History:
${messages.slice(-4).map((m) => `${m.from === "user" ? "User" : "Assistant"}: "${m.text}"`).join("\n")}

Latest User Message:
"${query}"

Instructions:
1. Extract or update flight criteria:
   - "origin": 3-letter IATA code (e.g. DEL, BOM, CCU, BLR, VNS, HYD, GOI) or null if unknown.
   - "destination": 3-letter IATA code or null if unknown.
   - If the user previously was asked "Where are you flying from?" and answered with a city (like "VARANASI"), that is the origin (VNS), NOT the destination!
   - If the user was asked "Where would you like to fly to?" and answered with a city, that is the destination.
   - "departureDate": YYYY-MM-DD or null. If user said "tomorrow", calculate from ${todayStr}.
   - "isReadyToSearch": true if BOTH origin and destination are now known, else false.
2. Generate "reply":
   - A short, natural, friendly reply (1 sentence).
   - If ready to search: "Got it! Finding flights from [Origin] to [Destination] for [Date]..."
   - If missing origin: "Where are you flying from? (e.g. Delhi, Mumbai)"
   - If missing destination: "Got it, flying from [Origin]. Where would you like to fly to?"
   - If only destination is known: "Where will you be departing from to go to [Destination]?"

Output strictly JSON adhering to:
{
  "origin": "3-letter IATA code or null",
  "destination": "3-letter IATA code or null",
  "departureDate": "YYYY-MM-DD or null",
  "returnDate": "YYYY-MM-DD or null",
  "tripType": "one_way" | "round_trip",
  "passengers": 1,
  "cabin": "economy" | "premium_economy" | "business" | "first",
  "reply": "string",
  "isReadyToSearch": true | false
}`;

    const geminiResponseText = await callGemini(geminiPrompt, "gemini-3-flash-preview");
    if (geminiResponseText) {
      try {
        const parsed: GeminiFlightAssistantResponse = JSON.parse(geminiResponseText.trim());
        const originCode = parsed.origin ? resolveCityOrCode(parsed.origin) || parsed.origin : null;
        const destCode = parsed.destination ? resolveCityOrCode(parsed.destination) || parsed.destination : null;

        const isReady = Boolean(originCode && destCode);
        const resolvedDeparture = parsed.departureDate || currentFields.departureDate || new Date(Date.now() + 86400000).toISOString().slice(0, 10);

        return NextResponse.json({
          success: true,
          source: "gemini-3-flash",
          reply: parsed.reply,
          isReadyToSearch: isReady,
          parsedCriteria: {
            origin: originCode,
            destination: destCode,
            departureDate: resolvedDeparture,
            returnDate: parsed.returnDate || null,
            tripType: parsed.tripType || "one_way",
            passengers: parsed.passengers || 1,
            cabin: parsed.cabin || "economy",
          },
        });
      } catch (err) {
        console.warn("Failed to parse Gemini output JSON:", err);
      }
    }

    // ── 2. Rule-Engine Fast Fallback ──
    const ruleCriteria = parseWithRuleEngine(query);
    const origin = ruleCriteria?.origin || currentFields.origin || null;
    const destination = ruleCriteria?.destination || currentFields.destination || null;
    const departureDate = ruleCriteria?.departureDate || currentFields.departureDate || new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    const isReady = Boolean(origin && destination);
    let reply = "Where are you flying from? (e.g. Delhi, Mumbai)";
    if (origin && !destination) {
      reply = `Got it, flying from ${origin}. Where would you like to fly to?`;
    } else if (!origin && destination) {
      reply = `Where will you be departing from to go to ${destination}?`;
    } else if (isReady) {
      reply = `Finding best fares from ${origin} to ${destination}...`;
    }

    return NextResponse.json({
      success: true,
      source: "rule-engine-fallback",
      reply,
      isReadyToSearch: isReady,
      parsedCriteria: {
        origin,
        destination,
        departureDate,
        returnDate: ruleCriteria?.returnDate || null,
        tripType: ruleCriteria?.tripType || "one_way",
        passengers: ruleCriteria?.passengers || 1,
        cabin: ruleCriteria?.cabin || "economy",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to parse query" },
      { status: 500 }
    );
  }
}
