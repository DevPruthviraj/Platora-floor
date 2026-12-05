"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Diet } from "@/lib/types";

/** Indian FSSAI-style veg / non-veg / egg indicator. */
export function DietMark({ diet, className }: { diet: Diet; className?: string }) {
  const color = diet === "VEG" ? "#1f9d55" : diet === "EGG" ? "#d97706" : "#c0392b";
  const label = diet === "VEG" ? "Vegetarian" : diet === "EGG" ? "Contains egg" : "Non-vegetarian";
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={cn("inline-grid size-4 shrink-0 place-items-center rounded-[4px] border-[1.5px] bg-white", className)}
      style={{ borderColor: color }}
    >
      {diet === "NON_VEG" ? (
        <span className="block size-0 border-x-[4px] border-b-[7px] border-x-transparent" style={{ borderBottomColor: color }} />
      ) : (
        <span className="block size-2 rounded-full" style={{ background: color }} />
      )}
    </span>
  );
}

export function Stepper({
  qty,
  onChange,
  size = "md",
  max = 20,
}: {
  qty: number;
  onChange: (q: number) => void;
  size?: "sm" | "md";
  max?: number;
}) {
  const s = size === "sm" ? "h-8 text-sm" : "h-10 text-[15px]";
  const b = size === "sm" ? "w-8" : "w-10";
  return (
    <div className={cn("inline-flex items-center rounded-xl bg-brand text-brand-ink shadow-sm", s)}>
      <button type="button" aria-label="Decrease quantity" onClick={() => onChange(qty - 1)} className={cn("grid h-full place-items-center rounded-l-xl hover:bg-black/10", b)}>
        <Minus className="size-4" strokeWidth={2.5} />
      </button>
      <span className="min-w-6 text-center font-bold tabular" aria-live="polite">
        {qty}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={qty >= max}
        onClick={() => onChange(qty + 1)}
        className={cn("grid h-full place-items-center rounded-r-xl hover:bg-black/10 disabled:opacity-40", b)}
      >
        <Plus className="size-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-surface-2", className)} />;
}

export function Avatar({ name, className, tone = "light" }: { name: string; className?: string; tone?: "light" | "night" }) {
  const palette = tone === "night"
    ? ["bg-pine-800 text-pine-100", "bg-saffron-700/40 text-saffron-200", "bg-sky-900/60 text-sky-200", "bg-violet-900/60 text-violet-200", "bg-rose-900/50 text-rose-200"]
    : ["bg-pine-100 text-pine-800", "bg-saffron-100 text-saffron-700", "bg-sky-100 text-sky-800", "bg-violet-100 text-violet-800", "bg-rose-100 text-rose-800"];
  const idx = [...name].reduce((s, c) => s + c.charCodeAt(0), 0) % palette.length;
  const letters = name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
  return (
    <span className={cn("inline-grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold", palette[idx], className)} aria-hidden>
      {letters}
    </span>
  );
}
