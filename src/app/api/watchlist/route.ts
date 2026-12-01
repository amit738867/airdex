import { NextResponse } from "next/server";
import { alertService } from "@/server/alerts/service";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await auth();
    const { searchParams } = new URL(request.url);

    let userId: string | undefined;
    if (session?.user?.role === "admin") {
      userId = searchParams.get("userId") || undefined;
    } else if (session?.user?.id) {
      userId = session.user.id;
    } else if (process.env.NODE_ENV === "development") {
      userId = searchParams.get("userId") || "anonymous-local";
    } else {
      userId = "anonymous-local";
    }

    const items = alertService.listWatchlist(userId);

    return NextResponse.json({ watchlist: items });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch watchlist" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();
    const body = await request.json();

    let userId = session?.user?.id;
    if (!userId) {
      if (process.env.NODE_ENV === "development") {
        userId = body.userId || "anonymous-local";
      } else {
        userId = "anonymous-local";
      }
    }

    if (!body.originAirport || !body.destinationAirport || !body.departureDate) {
      return NextResponse.json(
        { error: "originAirport, destinationAirport, and departureDate are required." },
        { status: 400 }
      );
    }

    const item = alertService.createWatchlistItem({
      userId,
      originAirport: body.originAirport.toUpperCase(),
      destinationAirport: body.destinationAirport.toUpperCase(),
      departureDate: body.departureDate,
      returnDate: body.returnDate || null,
      tripType: body.tripType || "one_way",
      cabin: body.cabin || "economy",
      passengers: body.passengers || 1,
      label: body.label || null,
      alertId: body.alertId || null,
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to add to watchlist" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing watchlist item id parameter" }, { status: 400 });
    }

    const deleted = alertService.deleteWatchlistItem(id);
    if (!deleted) {
      return NextResponse.json({ error: `Watchlist item ${id} not found.` }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: `Watchlist item ${id} removed.` });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to remove from watchlist" },
      { status: 500 }
    );
  }
}
