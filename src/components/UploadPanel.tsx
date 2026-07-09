"use client";

import { useCallback, useRef, useState } from "react";
import { UploadCloud, Loader2, ImageIcon, Sparkles, CircleCheckBig } from "lucide-react";
import { LabelBadge } from "@/components/badges";

interface DetectResponse {
  label: "fire" | "smoke" | "normal";
  confidence: number;
  fireRatio: number;
  smokeRatio: number;
  coreRatio: number;
  imagePath: string;
  annotatedImagePath: string | null;
  incidentCreated: boolean;
  incident: { id: number } | null;
}

export default function UploadPanel() {
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DetectResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((f: File | null) => {
    if (!f) return;
    setFile(f);
    setResult(null);
    setError(null);
    const url = URL.createObjectURL(f);
    setPreview(url);
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragging(false);
      const f = e.dataTransfer.files?.[0];
      handleFile(f ?? null);
    },
    [handleFile],
  );

  const analyze = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("source", "upload");
      const res = await fetch("/api/detect", { method: "POST", body: formData });
      if (!res.ok) throw new Error("Detection request failed");
      const data: DetectResponse = await res.json();
      setResult(data);
    } catch {
      setError("Something went wrong while analyzing the image. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-2xl bg-white p-6 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.25)] ring-1 ring-slate-100">
        <h2 className="mb-1 text-sm font-semibold text-slate-900">1. Provide an image</h2>
        <p className="mb-4 text-xs text-slate-400">JPG, PNG or WEBP. Drag & drop or click to browse.</p>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center transition ${
            dragging ? "border-red-400 bg-red-50/50" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
          }`}
        >
          {preview ? (
            <img src={preview} alt="preview" className="max-h-56 rounded-lg object-contain shadow" />
          ) : (
            <>
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
                <UploadCloud className="h-7 w-7 text-red-500" />
              </div>
              <p className="text-sm font-medium text-slate-700">Drop an image here, or click to browse</p>
              <p className="mt-1 text-xs text-slate-400">Simulates a CCTV snapshot for analysis</p>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
        </div>

        <button
          onClick={analyze}
          disabled={!file || loading}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-orange-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-red-900/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? "Analyzing frame with AI model…" : "Analyze Image"}
        </button>
        {error ? <p className="mt-3 text-xs font-medium text-red-600">{error}</p> : null}
      </div>

      <div className="rounded-2xl bg-white p-6 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.25)] ring-1 ring-slate-100">
        <h2 className="mb-1 text-sm font-semibold text-slate-900">2. Detection result</h2>
        <p className="mb-4 text-xs text-slate-400">Model output, confidence & incident status</p>

        {!result ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 text-center text-slate-400">
            <ImageIcon className="h-8 w-8" />
            <p className="text-sm">Run an analysis to see results here</p>
          </div>
        ) : (
          <div className="space-y-4">
            {result.annotatedImagePath ? (
              <img src={result.annotatedImagePath} alt="annotated" className="w-full rounded-lg shadow" />
            ) : null}

            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
              <div>
                <p className="text-xs text-slate-400">Prediction</p>
                <div className="mt-1"><LabelBadge label={result.label} /></div>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">Confidence</p>
                <p className="text-2xl font-bold text-slate-900">{(result.confidence * 100).toFixed(1)}%</p>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <RatioBar label="Fire pixel ratio" value={result.fireRatio} color="bg-red-500" />
              <RatioBar label="Hot-core ratio" value={result.coreRatio} color="bg-orange-400" />
              <RatioBar label="Smoke/haze ratio" value={result.smokeRatio} color="bg-amber-500" />
            </div>

            {result.label !== "normal" ? (
              <div className="flex items-start gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-inset ring-red-100">
                <CircleCheckBig className="mt-0.5 h-4 w-4 shrink-0" />
                <p>
                  {result.incidentCreated
                    ? `Incident #${result.incident?.id} logged and an alert has been triggered.`
                    : "Matched an already-active incident — alert was not duplicated."}
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-100">
                <CircleCheckBig className="mt-0.5 h-4 w-4 shrink-0" />
                <p>No fire or smoke detected. No incident was created.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function RatioBar({ label, value, color }: { label: string; value: number; color: string }) {
  const pct = Math.min(100, value * 100);
  return (
    <div>
      <div className="mb-1 flex justify-between text-slate-500">
        <span>{label}</span>
        <span className="font-medium text-slate-700">{pct.toFixed(1)}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
