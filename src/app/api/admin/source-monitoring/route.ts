import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized. Admin privileges required." }, { status: 401 });
  }

  const supabase = await createClient();
  
  const { data, error } = await supabase
    .from("source_monitoring")
    .select("*")
    .order("provider_name");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data: data || [] });
}

export async function POST(request: Request) {
  const session = await auth();
  
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized. Admin privileges required." }, { status: 401 });
  }

  const supabase = await createClient();
  const body = await request.json();

  const { data, error } = await supabase
    .from("source_monitoring")
    .upsert({
      provider_name: body.provider_name,
      provider_type: body.provider_type,
      status: body.status || "unknown",
      is_configured: body.is_configured || false,
      is_live: body.is_live || false,
      last_checked: new Date().toISOString(),
    }, {
      onConflict: "provider_name,provider_type",
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}