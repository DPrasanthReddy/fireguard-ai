import type { LucideIcon } from "lucide-react";

const ACCENTS = {
  red: { gradient: "from-red-500 to-orange-400", iconBg: "bg-red-50", text: "text-red-600" },
  amber: { gradient: "from-amber-500 to-yellow-400", iconBg: "bg-amber-50", text: "text-amber-600" },
  emerald: { gradient: "from-emerald-500 to-teal-400", iconBg: "bg-emerald-50", text: "text-emerald-600" },
  slate: { gradient: "from-slate-700 to-slate-500", iconBg: "bg-slate-100", text: "text-slate-700" },
} as const;

export default function StatCard({
  label,
  value,
  icon: Icon,
  accent,
  sub,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  accent: keyof typeof ACCENTS;
  sub?: string;
}) {
  const theme = ACCENTS[accent];

  return (
    <div className="relative overflow-hidden rounded-2xl bg-white p-5 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.25)] ring-1 ring-slate-100">
      <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${theme.gradient}`} />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
          {sub ? <p className="mt-1 text-xs text-slate-400">{sub}</p> : null}
        </div>
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${theme.iconBg}`}>
          <Icon className={`h-5 w-5 ${theme.text}`} />
        </div>
      </div>
    </div>
  );
}
