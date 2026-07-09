"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, LayoutDashboard, Camera, UploadCloud, ListChecks } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/camera", label: "Live Camera", icon: Camera },
  { href: "/upload", label: "Upload & Detect", icon: UploadCloud },
  { href: "/incidents", label: "Incidents", icon: ListChecks },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 flex-col bg-slate-950 text-slate-200 lg:flex">
      <div className="flex items-center gap-3 px-6 py-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-orange-400 shadow-lg shadow-red-900/40">
          <Flame className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold text-white leading-tight">FireGuard AI</p>
          <p className="text-[11px] text-slate-400 leading-tight">Smart Detection Platform</p>
        </div>
      </div>

      <nav className="mt-4 flex flex-1 flex-col gap-1 px-3">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "bg-white/10 text-white shadow-inner"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="h-4.5 w-4.5" strokeWidth={2} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="m-3 rounded-xl bg-white/5 p-4 text-xs text-slate-400">
        <p className="font-semibold text-slate-200">Final Year Project</p>
        <p className="mt-1 leading-relaxed">
          CSE — AI-Powered Smart Fire Detection &amp; Emergency Response Platform
        </p>
      </div>
    </aside>
  );
}
