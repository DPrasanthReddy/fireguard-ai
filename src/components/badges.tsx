import type { ReactNode } from "react";
import { Flame, CloudFog, CircleCheck, Camera, Upload as UploadIcon } from "lucide-react";

export function LabelBadge({ label }: { label: string }) {
  const config: Record<string, { classes: string; icon: ReactNode; text: string }> = {
    fire: {
      classes: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200",
      icon: <Flame className="h-3.5 w-3.5" />,
      text: "Fire",
    },
    smoke: {
      classes: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200",
      icon: <CloudFog className="h-3.5 w-3.5" />,
      text: "Smoke",
    },
    normal: {
      classes: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
      icon: <CircleCheck className="h-3.5 w-3.5" />,
      text: "Normal",
    },
  };
  const c = config[label] ?? config.normal;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${c.classes}`}>
      {c.icon}
      {c.text}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  if (status === "resolved") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-slate-200">
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
        Resolved
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-200">
      <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-red-500" />
      </span>
      Active
    </span>
  );
}

export function SourceBadge({ source }: { source: string }) {
  const isCamera = source === "camera";
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200">
      {isCamera ? <Camera className="h-3.5 w-3.5" /> : <UploadIcon className="h-3.5 w-3.5" />}
      {isCamera ? "Camera" : "Upload"}
    </span>
  );
}
