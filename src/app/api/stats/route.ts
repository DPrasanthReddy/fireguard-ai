import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { incidents, alerts } from "@/db/schema";

export const runtime = "nodejs";

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function GET() {
  const allIncidents = await db.select().from(incidents).orderBy(desc(incidents.createdAt));
  const recentAlerts = await db.select().from(alerts).orderBy(desc(alerts.createdAt)).limit(6);

  const total = allIncidents.length;
  const active = allIncidents.filter((i) => i.status === "active").length;
  const resolved = allIncidents.filter((i) => i.status === "resolved").length;
  const fire = allIncidents.filter((i) => i.label === "fire").length;
  const smoke = allIncidents.filter((i) => i.label === "smoke").length;

  const days: string[] = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(dayKey(d));
  }

  const trend = days.map((day) => {
    const fireCount = allIncidents.filter(
      (inc) => dayKey(new Date(inc.createdAt)) === day && inc.label === "fire",
    ).length;
    const smokeCount = allIncidents.filter(
      (inc) => dayKey(new Date(inc.createdAt)) === day && inc.label === "smoke",
    ).length;
    return {
      date: day.slice(5),
      fire: fireCount,
      smoke: smokeCount,
    };
  });

  return NextResponse.json({
    totals: { total, active, resolved, fire, smoke },
    trend,
    recentIncidents: allIncidents.slice(0, 6),
    recentAlerts,
  });
}
