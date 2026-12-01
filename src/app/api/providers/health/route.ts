import { NextResponse } from "next/server";
import { providerRegistry } from "@/server/providers/registry";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await providerRegistry.initialize();
    const health = await providerRegistry.healthCheckAll();
    
    return NextResponse.json({ data: health });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}