"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Loader2, RefreshCcw } from "lucide-react";
import { LabelBadge, StatusBadge, SourceBadge } from "@/components/badges";

interface Incident {
  id: number;
  label: "fire" | "smoke";
  confidence: number;
  imagePath: string;
  annotatedImagePath: string | null;
  source: string;
  status: "active" | "resolved";
  createdAt: string;
  resolvedAt: string | null;
}

const STATUS_FILTERS = ["all", "active", "resolved"] as const;
const LABEL_FILTERS = ["all", "fire", "smoke"] as const;

export default function IncidentsTable() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>("all");
  const [labelFilter, setLabelFilter] = useState<(typeof LABEL_FILTERS)[number]>("all");
  const [resolvingId, setResolvingId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/incidents");
    const data = await res.json();
    setIncidents(data.incidents ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      incidents.filter((i) => {
        if (statusFilter !== "all" && i.status !== statusFilter) return false;
        if (labelFilter !== "all" && i.label !== labelFilter) return false;
        return true;
      }),
    [incidents, statusFilter, labelFilter],
  );

  const resolve = async (id: number) => {
    setResolvingId(id);
    const res = await fetch(`/api/incidents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "resolved" }),
    });
    if (res.ok) {
      setIncidents((prev) =>
        prev.map((i) => (i.id === id ? { ...i, status: "resolved", resolvedAt: new Date().toISOString() } : i)),
      );
    }
    setResolvingId(null);
  };

  return (
    <div className="rounded-2xl bg-white p-5 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.25)] ring-1 ring-slate-100">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <FilterGroup label="Status" value={statusFilter} options={STATUS_FILTERS} onChange={setStatusFilter} />
          <FilterGroup label="Type" value={labelFilter} options={LABEL_FILTERS} onChange={setLabelFilter} />
        </div>
        <button
          onClick={load}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <RefreshCcw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16 text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center text-slate-400">
          <CheckCircle2 className="h-8 w-8" />
          <p className="text-sm">No incidents match this filter.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wide text-slate-400">
                <th className="pb-3 font-medium">Snapshot</th>
                <th className="pb-3 font-medium">ID</th>
                <th className="pb-3 font-medium">Type</th>
                <th className="pb-3 font-medium">Confidence</th>
                <th className="pb-3 font-medium">Source</th>
                <th className="pb-3 font-medium">Detected At</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((incident) => (
                <tr key={incident.id}>
                  <td className="py-3">
                    <img
                      src={incident.annotatedImagePath ?? incident.imagePath}
                      alt={`incident-${incident.id}`}
                      className="h-12 w-16 rounded-lg object-cover ring-1 ring-slate-200"
                    />
                  </td>
                  <td className="py-3 font-mono text-xs text-slate-500">#{incident.id}</td>
                  <td className="py-3"><LabelBadge label={incident.label} /></td>
                  <td className="py-3 font-medium text-slate-700">{(incident.confidence * 100).toFixed(1)}%</td>
                  <td className="py-3"><SourceBadge source={incident.source} /></td>
                  <td className="py-3 text-slate-500">{new Date(incident.createdAt).toLocaleString()}</td>
                  <td className="py-3"><StatusBadge status={incident.status} /></td>
                  <td className="py-3">
                    {incident.status === "active" ? (
                      <button
                        onClick={() => resolve(incident.id)}
                        disabled={resolvingId === incident.id}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {resolvingId === incident.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                        Mark Resolved
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">
                        {incident.resolvedAt ? `Resolved ${new Date(incident.resolvedAt).toLocaleTimeString()}` : "Resolved"}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function FilterGroup<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 p-1 text-xs">
      <span className="px-2 text-slate-400">{label}</span>
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={`rounded-md px-2.5 py-1 font-medium capitalize transition ${
            value === opt ? "bg-white text-slate-900 shadow" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}
