import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await auth();
  
  if (!session?.user || session.user.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized. Admin privileges required." }, { status: 401 });
  }

  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  
  const limit = parseInt(searchParams.get("limit") || "20");
  const provider = searchParams.get("provider");
  const status = searchParams.get("status");

  let query = supabase
    .from("collection_runs")
    .select("*")
    .order("started_at", { ascending: false })
    .limit(limit);

  if (provider) {
    query = query.eq("provider_name", provider);
  }
  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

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
    .from("collection_runs")
    .insert({
      provider_name: body.provider_name,
      provider_type: body.provider_type,
      status: "pending",
      metadata: body.metadata || {},
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}