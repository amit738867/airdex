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
      return NextResponse.json({ error: "Unauthorized. Please sign in to view alerts." }, { status: 401 });
    }

    const alerts = alertService.listAlerts(userId);
    const configState = alertService.getNotificationConfigState();

    return NextResponse.json({
      alerts,
      notificationConfig: configState,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch alerts" },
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
        return NextResponse.json({ error: "Unauthorized. Please sign in to create alerts." }, { status: 401 });
      }
    }

    if (!body.originAirport || !body.destinationAirport || !body.departureDate) {
      return NextResponse.json(
        { error: "originAirport, destinationAirport, and departureDate are required." },
        { status: 400 }
      );
    }

    if (body.triggerType === "target_price" && (!body.targetPrice || body.targetPrice <= 0)) {
      return NextResponse.json(
        { error: "Positive targetPrice is required for target_price alerts." },
        { status: 400 }
      );
    }

    if (body.triggerType === "percentage_drop" && (!body.percentageDrop || body.percentageDrop <= 0 || !body.baselinePrice)) {
      return NextResponse.json(
        { error: "Positive percentageDrop and baselinePrice are required for percentage_drop alerts." },
        { status: 400 }
      );
    }

    const alert = alertService.createAlert({
      userId,
      originAirport: body.originAirport.toUpperCase(),
      destinationAirport: body.destinationAirport.toUpperCase(),
      departureDate: body.departureDate,
      returnDate: body.returnDate || null,
      tripType: body.tripType || "one_way",
      cabin: body.cabin || "economy",
      passengers: body.passengers || 1,
      currency: body.currency || "INR",
      triggerType: body.triggerType || "target_price",
      targetPrice: body.targetPrice ?? null,
      percentageDrop: body.percentageDrop ?? null,
      baselinePrice: body.baselinePrice ?? null,
      channels: body.channels || ["in_app"],
      notificationEmail: body.notificationEmail || null,
      cooldownHours: body.cooldownHours ?? 24,
    });

    const configState = alertService.getNotificationConfigState();

    return NextResponse.json(
      {
        alert,
        notificationConfig: configState,
      },
      { status: 201 }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create alert" },
      { status: 500 }
    );
  }
}
