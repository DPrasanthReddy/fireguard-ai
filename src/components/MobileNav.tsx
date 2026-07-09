"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Flame, LayoutDashboard, Camera, UploadCloud, ListChecks } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/camera", label: "Camera", icon: Camera },
  { href: "/upload", label: "Upload", icon: UploadCloud },
  { href: "/incidents", label: "Incidents", icon: ListChecks },
];

export default function MobileNav() {
  const pathname = usePathname();

  return (
    <div className="flex items-center justify-between border-b border-slate-200 bg-slate-950 px-4 py-3 lg:hidden">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-red-500 to-orange-400">
          <Flame className="h-4 w-4 text-white" />
        </div>
        <span className="text-sm font-semibold text-white">FireGuard AI</span>
      </div>
      <nav className="flex gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                isActive ? "bg-white/15 text-white" : "text-slate-400 hover:text-white"
              }`}
              title={item.label}
            >
              <Icon className="h-4 w-4" />
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
