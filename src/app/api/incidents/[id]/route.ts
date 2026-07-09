import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { incidents } from "@/db/schema";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const incidentId = Number(id);

  if (Number.isNaN(incidentId)) {
    return NextResponse.json({ error: "Invalid incident id" }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const nextStatus = body?.status === "active" ? "active" : "resolved";

  const [updated] = await db
    .update(incidents)
    .set({
      status: nextStatus,
      resolvedAt: nextStatus === "resolved" ? new Date() : null,
    })
    .where(eq(incidents.id, incidentId))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Incident not found" }, { status: 404 });
  }

  return NextResponse.json({ incident: updated });
}
