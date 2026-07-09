"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

export function TrendChart({ data }: { data: { date: string; fire: number; smoke: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="fireGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.35} />
            <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="smokeGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
        <Tooltip
          contentStyle={{ borderRadius: 12, border: "1px solid #e2e8f0", fontSize: 12 }}
          labelStyle={{ fontWeight: 600 }}
        />
        <Area type="monotone" dataKey="fire" stroke="#ef4444" fill="url(#fireGradient)" strokeWidth={2} name="Fire" />
        <Area type="monotone" dataKey="smoke" stroke="#f59e0b" fill="url(#smokeGradient)" strokeWidth={2} name="Smoke" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function DistributionChart({ fire, smoke }: { fire: number; smoke: number }) {
  const data = [
    { name: "Fire", value: fire, color: "#ef4444" },
    { name: "Smoke", value: smoke, color: "#f59e0b" },
  ];
  const hasData = fire + smoke > 0;

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={hasData ? data : [{ name: "No incidents yet", value: 1, color: "#e2e8f0" }]}
          dataKey="value"
          nameKey="name"
          innerRadius={55}
          outerRadius={80}
          paddingAngle={hasData ? 4 : 0}
        >
          {(hasData ? data : [{ name: "No incidents yet", value: 1, color: "#e2e8f0" }]).map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        {hasData ? <Legend verticalAlign="bottom" height={24} iconType="circle" iconSize={8} /> : null}
        {hasData ? <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} /> : null}
      </PieChart>
    </ResponsiveContainer>
  );
}
