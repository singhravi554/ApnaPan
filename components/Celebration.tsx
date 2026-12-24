"use client";

import type { CSSProperties } from "react";

const SPARKS = [
  { angle: "0deg", dist: "34px", color: "#C4622D", size: "6px" },
  { angle: "45deg", dist: "28px", color: "#2D6A4F", size: "5px" },
  { angle: "90deg", dist: "34px", color: "#E89162", size: "6px" },
  { angle: "135deg", dist: "28px", color: "#1B4332", size: "5px" },
  { angle: "180deg", dist: "34px", color: "#D97736", size: "6px" },
  { angle: "225deg", dist: "28px", color: "#40916C", size: "5px" },
  { angle: "270deg", dist: "34px", color: "#C4622D", size: "6px" },
  { angle: "315deg", dist: "28px", color: "#2D6A4F", size: "5px" },
];

export function SparkBurst() {
  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <span className="anim-ripple-ring absolute h-10 w-10 rounded-full border-2 border-moss/60" />
      {SPARKS.map((spark, i) => {
        const style: CSSProperties & { "--spark-angle": string; "--spark-dist": string } = {
          width: spark.size,
          height: spark.size,
          backgroundColor: spark.color,
          "--spark-angle": spark.angle,
          "--spark-dist": spark.dist,
        };
        return (
          <span
            key={i}
            className="anim-spark absolute left-1/2 top-1/2 rounded-full"
            style={style}
          />
        );
      })}
    </span>
  );
}

export type ToastState = {
  id: number;
  message: string;
  tone: "success" | "warm" | "neutral";
  closing?: boolean;
};

export function ToastBanner({ toast }: { toast: ToastState | null }) {
  if (!toast) return null;

  const badgeClass =
    toast.tone === "warm"
      ? "bg-clay text-white"
      : toast.tone === "success"
        ? "bg-leaf text-white"
        : "bg-ink/80 text-white";

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <div
        key={toast.id}
        className={`flex max-w-md items-center gap-3 rounded-2xl border border-line bg-white/95 px-4 py-3 text-sm font-semibold text-ink shadow-card backdrop-blur ${
          toast.closing ? "anim-toast-out" : "anim-toast-in"
        }`}
      >
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${badgeClass}`}>
          {toast.tone === "neutral" ? (
            <span className="h-2 w-2 rounded-full bg-white" />
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
              <path d="M5 12.5l4.5 4.5L19 7.5" className="anim-check-draw" />
            </svg>
          )}
        </span>
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
