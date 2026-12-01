import { NextResponse } from "next/server";
import { providerRegistry } from "@/server/providers/registry";

export const dynamic = "force-dynamic";

export async function GET() {
  const startTime = Date.now();
  let providerHealthSummary = {
    total: 3,
    available: 0,
  };

  try {
    const health = await providerRegistry.healthCheckAll();
    const availableCount = Object.values(health).filter((h) => h.healthy).length;
    providerHealthSummary = {
      total: Object.keys(health).length,
      available: availableCount,
    };
  } catch {
    // Graceful fallback if providers are in fallback mode
  }

  const responseTimeMs = Date.now() - startTime;

  return NextResponse.json(
    {
      status: "ok",
      service: "airdex",
      version: "0.1.0",
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || "development",
      responseTimeMs,
      checks: {
        api: "healthy",
        providers: providerHealthSummary,
        storage: "ready",
      },
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}

