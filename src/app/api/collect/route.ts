import { NextResponse } from "next/server";
import { providerService } from "@/server/providers/service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const origin = body.origin;
    const destination = body.destination;
    const departureDate = body.departureDate || body.departure_date;
    const returnDate = body.returnDate || body.return_date;
    const tripType = body.tripType || body.trip_type || "round_trip";
    const passengers = body.passengers || 1;
    const cabin = body.cabin || "economy";
    const currency = body.currency || "INR";
    const providerName = body.providerName || body.provider_name;

    if (!origin || !destination || !departureDate) {
      return NextResponse.json(
        { error: "Missing required parameters: origin, destination, departureDate" },
        { status: 400 }
      );
    }

    await providerService.initialize();

    const result = await providerService.collectFareObservations({
      providerName,
      origin,
      destination,
      departureDate,
      returnDate,
      tripType,
      passengers,
      cabin,
      currency,
    });

    return NextResponse.json({ data: result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Collection failed" },
      { status: 500 }
    );
  }
}
