import { Flame, CloudFog, AlertTriangle, CheckCircle2, ListChecks } from "lucide-react";
import { db } from "@/db";
import { incidents, alerts } from "@/db/schema";
import { desc } from "drizzle-orm";
import Topbar from "@/components/Topbar";
import StatCard from "@/components/StatCard";
import { TrendChart, DistributionChart } from "@/components/Charts";
import { LabelBadge, StatusBadge, SourceBadge } from "@/components/badges";
import Link from "next/link";

export const dynamic = "force-dynamic";

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export default async function DashboardPage() {
  const allIncidents = await db.select().from(incidents).orderBy(desc(incidents.createdAt));
  const recentAlerts = await db.select().from(alerts).orderBy(desc(alerts.createdAt)).limit(5);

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
  const trend = days.map((day) => ({
    date: day.slice(5),
    fire: allIncidents.filter((inc) => dayKey(new Date(inc.createdAt)) === day && inc.label === "fire").length,
    smoke: allIncidents.filter((inc) => dayKey(new Date(inc.createdAt)) === day && inc.label === "smoke").length,
  }));

  const recentIncidents = allIncidents.slice(0, 6);

  return (
    <>
      <Topbar title="Dashboard" subtitle="Real-time overview of fire & smoke incidents" />
      <main className="flex-1 space-y-6 p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard label="Total Incidents" value={total} icon={ListChecks} accent="slate" />
          <StatCard label="Active" value={active} icon={AlertTriangle} accent="red" sub="Needs attention" />
          <StatCard label="Resolved" value={resolved} icon={CheckCircle2} accent="emerald" />
          <StatCard label="Fire Events" value={fire} icon={Flame} accent="red" />
          <StatCard label="Smoke Events" value={smoke} icon={CloudFog} accent="amber" />
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="rounded-2xl bg-white p-5 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.25)] ring-1 ring-slate-100 xl:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Incidents — Last 7 Days</h2>
                <p className="text-xs text-slate-400">Fire vs smoke detections over time</p>
              </div>
            </div>
            <TrendChart data={trend} />
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.25)] ring-1 ring-slate-100">
            <h2 className="mb-1 text-sm font-semibold text-slate-900">Fire vs Smoke</h2>
            <p className="mb-2 text-xs text-slate-400">Overall distribution</p>
            <DistributionChart fire={fire} smoke={smoke} />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="rounded-2xl bg-white p-5 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.25)] ring-1 ring-slate-100 xl:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Recent Incidents</h2>
              <Link href="/incidents" className="text-xs font-semibold text-red-600 hover:text-red-700">
                View all →
              </Link>
            </div>
            {recentIncidents.length === 0 ? (
              <EmptyState />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wide text-slate-400">
                      <th className="pb-2 font-medium">Type</th>
                      <th className="pb-2 font-medium">Confidence</th>
                      <th className="pb-2 font-medium">Source</th>
                      <th className="pb-2 font-medium">Time</th>
                      <th className="pb-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentIncidents.map((incident) => (
                      <tr key={incident.id}>
                        <td className="py-2.5"><LabelBadge label={incident.label} /></td>
                        <td className="py-2.5 font-medium text-slate-700">{(incident.confidence * 100).toFixed(1)}%</td>
                        <td className="py-2.5"><SourceBadge source={incident.source} /></td>
                        <td className="py-2.5 text-slate-500">{new Date(incident.createdAt).toLocaleString()}</td>
                        <td className="py-2.5"><StatusBadge status={incident.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.25)] ring-1 ring-slate-100">
            <h2 className="mb-4 text-sm font-semibold text-slate-900">Recent Alerts</h2>
            {recentAlerts.length === 0 ? (
              <EmptyState label="No alerts triggered yet" />
            ) : (
              <ul className="space-y-3">
                {recentAlerts.map((alert) => (
                  <li key={alert.id} className="flex gap-3 rounded-xl bg-slate-50 p-3">
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        alert.type === "fire" ? "bg-red-100 text-red-600" : "bg-amber-100 text-amber-600"
                      }`}
                    >
                      {alert.type === "fire" ? <Flame className="h-3.5 w-3.5" /> : <CloudFog className="h-3.5 w-3.5" />}
                    </div>
                    <div>
                      <p className="text-xs leading-relaxed text-slate-700">{alert.message}</p>
                      <p className="mt-1 text-[11px] text-slate-400">{new Date(alert.createdAt).toLocaleString()}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </main>
    </>
  );
}

function EmptyState({ label = "No incidents logged yet" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 py-10 text-center">
      <CheckCircle2 className="h-6 w-6 text-emerald-400" />
      <p className="text-sm text-slate-500">{label}</p>
      <p className="text-xs text-slate-400">Try the Upload or Live Camera page to run a detection.</p>
    </div>
  );
}
