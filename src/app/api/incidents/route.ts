import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { incidents } from "@/db/schema";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const label = searchParams.get("label");

  const rows = await db.select().from(incidents).orderBy(desc(incidents.createdAt));

  const filtered = rows.filter((row) => {
    if (status && status !== "all" && row.status !== status) return false;
    if (label && label !== "all" && row.label !== label) return false;
    return true;
  });

  return NextResponse.json({ incidents: filtered });
}
