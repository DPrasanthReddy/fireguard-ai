"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Play, Square, Flame, CloudFog, CircleCheck, AlertTriangle } from "lucide-react";
import { LabelBadge } from "@/components/badges";

interface DetectResponse {
  label: "fire" | "smoke" | "normal";
  confidence: number;
  fireRatio: number;
  smokeRatio: number;
  annotatedImagePath: string | null;
  incidentCreated: boolean;
  incident: { id: number } | null;
}

interface LogEntry extends DetectResponse {
  time: string;
}

const SAMPLE_INTERVAL_MS = 4000;

function playAlertBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.setValueAtTime(660, ctx.currentTime + 0.15);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.3);
    osc.stop(ctx.currentTime + 0.5);
  } catch {
    // ignore audio failures (e.g. autoplay restrictions)
  }
}

export default function CameraMonitor() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const busyRef = useRef(false);

  const [monitoring, setMonitoring] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [latest, setLatest] = useState<DetectResponse | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [alertBanner, setAlertBanner] = useState<{ label: "fire" | "smoke"; incidentId: number } | null>(null);

  const captureAndDetect = useCallback(async () => {
    if (busyRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return;

    busyRef.current = true;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      busyRef.current = false;
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      async (blob) => {
        if (!blob) {
          busyRef.current = false;
          return;
        }
        try {
          const formData = new FormData();
          formData.append("image", blob, "frame.jpg");
          formData.append("source", "camera");
          const res = await fetch("/api/detect", { method: "POST", body: formData });
          const data: DetectResponse = await res.json();
          setLatest(data);
          setLog((prev) => [{ ...data, time: new Date().toLocaleTimeString() }, ...prev].slice(0, 8));

          if (data.incidentCreated && data.incident && (data.label === "fire" || data.label === "smoke")) {
            setAlertBanner({ label: data.label, incidentId: data.incident.id });
            playAlertBeep();
          }
        } catch {
          // swallow transient errors from a single frame
        } finally {
          busyRef.current = false;
        }
      },
      "image/jpeg",
      0.82,
    );
  }, []);

  const start = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setMonitoring(true);
      intervalRef.current = setInterval(captureAndDetect, SAMPLE_INTERVAL_MS);
    } catch {
      setCameraError("Could not access camera. Please grant camera permission and try again.");
    }
  };

  const stop = useCallback(() => {
    setMonitoring(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => () => stop(), [stop]);

  return (
    <div className="space-y-6">
      {alertBanner ? (
        <div
          className={`flex items-center justify-between rounded-2xl px-5 py-4 text-white shadow-lg ${
            alertBanner.label === "fire" ? "bg-gradient-to-r from-red-600 to-orange-500" : "bg-gradient-to-r from-amber-500 to-yellow-500"
          }`}
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 animate-pulse" />
            <p className="text-sm font-semibold">
              {alertBanner.label === "fire" ? "🔥 FIRE DETECTED" : "💨 SMOKE DETECTED"} — Incident #{alertBanner.incidentId} logged & alert sent.
            </p>
          </div>
          <button onClick={() => setAlertBanner(null)} className="text-xs font-medium underline underline-offset-2">
            Dismiss
          </button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.25)] ring-1 ring-slate-100 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900">Live Camera Feed</h2>
            </div>
            {monitoring ? (
              <button
                onClick={stop}
                className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Square className="h-3.5 w-3.5" /> Stop Monitoring
              </button>
            ) : (
              <button
                onClick={start}
                className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-red-600 to-orange-500 px-3 py-1.5 text-xs font-semibold text-white shadow"
              >
                <Play className="h-3.5 w-3.5" /> Start Monitoring
              </button>
            )}
          </div>

          <div className="relative aspect-video overflow-hidden rounded-xl bg-slate-950">
            <video ref={videoRef} muted playsInline className="h-full w-full object-cover" />
            {!monitoring ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400">
                <Camera className="h-8 w-8" />
                <p className="text-sm">Camera is off. Click “Start Monitoring”.</p>
              </div>
            ) : (
              <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
                </span>
                Analyzing every {SAMPLE_INTERVAL_MS / 1000}s
              </div>
            )}
          </div>
          {cameraError ? <p className="mt-3 text-xs font-medium text-red-600">{cameraError}</p> : null}
          <canvas ref={canvasRef} className="hidden" />
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.25)] ring-1 ring-slate-100">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">Current Frame Status</h2>
          {latest ? (
            <div className="space-y-3">
              <LabelBadge label={latest.label} />
              <p className="text-3xl font-bold text-slate-900">{(latest.confidence * 100).toFixed(1)}%</p>
              <p className="text-xs text-slate-400">Confidence score</p>
              {latest.annotatedImagePath ? (
                <img src={latest.annotatedImagePath} alt="latest frame" className="mt-2 w-full rounded-lg" />
              ) : null}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-slate-400">
              <CircleCheck className="h-6 w-6" />
              <p className="text-sm">Waiting for first frame…</p>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-[0_10px_30px_-15px_rgba(15,23,42,0.25)] ring-1 ring-slate-100">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Live Detection Log</h2>
        {log.length === 0 ? (
          <p className="text-sm text-slate-400">No frames analyzed yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {log.map((entry, idx) => (
              <li key={idx} className="flex items-center justify-between py-2.5 text-sm">
                <div className="flex items-center gap-3">
                  {entry.label === "fire" ? (
                    <Flame className="h-4 w-4 text-red-500" />
                  ) : entry.label === "smoke" ? (
                    <CloudFog className="h-4 w-4 text-amber-500" />
                  ) : (
                    <CircleCheck className="h-4 w-4 text-emerald-500" />
                  )}
                  <span className="capitalize text-slate-700">{entry.label}</span>
                </div>
                <span className="text-xs text-slate-400">{entry.time}</span>
                <span className="text-xs font-semibold text-slate-600">{(entry.confidence * 100).toFixed(1)}%</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
