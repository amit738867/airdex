import { NextResponse } from "next/server";
import { alertService } from "@/server/alerts/service";
import type { NormalizedFareObservation } from "@/server/providers/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const observations: NormalizedFareObservation[] = body.observations || [];

    const results = alertService.evaluateAllActiveAlerts(observations);
    const triggeredCount = results.filter((r) => r.triggered).length;

    return NextResponse.json({
      success: true,
      evaluatedCount: results.length,
      triggeredCount,
      results,
      triggerHistory: alertService.getTriggerHistory(),
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to evaluate alerts" },
      { status: 500 }
    );
  }
}

