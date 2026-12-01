import { NextResponse } from "next/server";
import { alertService } from "@/server/alerts/service";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const session = await auth();
    const existing = alertService.getAlert(id);

    if (!existing) {
      return NextResponse.json({ error: `Alert with ID ${id} not found.` }, { status: 404 });
    }

    const isOwner = !session?.user?.id || existing.userId === session.user.id || existing.userId === "anonymous-local";
    const isAdmin = session?.user?.role === "admin";
    if (!isOwner && !isAdmin && process.env.NODE_ENV !== "development") {
      return NextResponse.json({ error: "Forbidden: You do not own this alert." }, { status: 403 });
    }

    const body = await request.json();
    const updated = alertService.updateAlert(id, body);

    return NextResponse.json({ alert: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update alert" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    const session = await auth();
    const existing = alertService.getAlert(id);

    if (!existing) {
      return NextResponse.json({ error: `Alert with ID ${id} not found.` }, { status: 404 });
    }

    const isOwner = !session?.user?.id || existing.userId === session.user.id || existing.userId === "anonymous-local";
    const isAdmin = session?.user?.role === "admin";
    if (!isOwner && !isAdmin && process.env.NODE_ENV !== "development") {
      return NextResponse.json({ error: "Forbidden: You do not own this alert." }, { status: 403 });
    }

    alertService.deleteAlert(id);

    return NextResponse.json({ success: true, message: `Alert ${id} deleted.` });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete alert" },
      { status: 500 }
    );
  }
}
