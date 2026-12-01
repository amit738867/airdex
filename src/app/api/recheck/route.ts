import { NextResponse } from "next/server";
import { providerService } from "@/server/providers/service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const observationId = body.observation_id || body.observationId;

    if (!observationId) {
      return NextResponse.json(
        { error: "Missing required parameter: observation_id or observationId" },
        { status: 400 }
      );
    }

    await providerService.initialize();

    const result = await providerService.recheckFare(observationId);

    return NextResponse.json({ data: result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Recheck failed" },
      { status: 500 }
    );
  }
}