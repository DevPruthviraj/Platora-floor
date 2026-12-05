"use client";

import { ArrowRight, Clock, MapPin, Users } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { BrandLogo } from "@/components/brand/brand-theme";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/misc";
import { errorMessage } from "@/lib/api/client";
import { useGuest } from "./guest-context";

export function Welcome() {
  const { resolved, join } = useGuest();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!resolved) return null;
  const { brand, table, activeGuests } = resolved;
  const trimmed = name.trim();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (trimmed.length < 2) {
      setError("Please enter at least 2 characters.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await join(trimmed);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col overflow-hidden bg-brand-strong lg:flex-row">
      {/* Decorative brand backdrop */}
      <div className="pointer-events-none absolute inset-0 opacity-60" aria-hidden>
        <div className="absolute -top-24 -left-20 size-80 rounded-full bg-brand blur-3xl" />
        <div className="absolute top-40 -right-24 size-72 rounded-full bg-accent/30 blur-3xl" />
        <svg className="absolute inset-0 size-full opacity-[0.07]" aria-hidden>
          <defs>
            <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.4" fill="white" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#dots)" />
        </svg>
      </div>

      <div className="relative flex flex-1 flex-col justify-between px-6 pt-10 pb-8 text-white lg:px-16 lg:py-16">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <BrandLogo brand={brand} className="size-16 rounded-2xl shadow-xl ring-4 ring-white/10 lg:size-20" />
          <h1 className="mt-6 font-display text-[40px] leading-[1.05] font-semibold tracking-tight lg:text-6xl">{brand.name}</h1>
          <p className="mt-2 text-base text-white/70 lg:text-lg">{brand.tagline}</p>
          <div className="mt-6 flex flex-wrap gap-2 text-[13px]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur">
              <MapPin className="size-3.5" /> {brand.address.split(",").slice(0, 2).join(",")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 backdrop-blur">
              <Clock className="size-3.5" /> {brand.openingHours}
            </span>
          </div>
        </motion.div>

        <motion.div
          className="mt-10 hidden lg:block"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <p className="max-w-sm text-sm leading-relaxed text-white/60">
            Order from your phone, follow every dish from the kitchen, and settle the bill together — no app download needed.
          </p>
        </motion.div>
      </div>

      <motion.div
        className="relative rounded-t-[32px] bg-canvas px-6 pt-7 pb-8 pb-safe shadow-2xl lg:my-10 lg:mr-10 lg:w-[440px] lg:self-center lg:rounded-[32px] lg:p-10"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", damping: 26, stiffness: 220, delay: 0.1 }}
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-ink-3 uppercase">You&apos;re seated at</p>
            <p className="mt-1 text-2xl font-bold text-ink">
              {table.name} <span className="text-base font-medium text-ink-3">· {table.area}</span>
            </p>
          </div>
          <div className="grid size-14 place-items-center rounded-2xl bg-brand text-xl font-bold text-brand-ink">{table.label}</div>
        </div>

        {activeGuests.length > 0 && (
          <div className="mt-5 flex items-center gap-3 rounded-2xl bg-brand-soft/60 px-4 py-3">
            <div className="flex -space-x-2">
              {activeGuests.slice(0, 3).map((g) => (
                <Avatar key={g} name={g} className="size-7 ring-2 ring-canvas" />
              ))}
            </div>
            <p className="text-sm text-brand-strong">
              <Users className="mr-1 inline size-3.5" />
              <b>{activeGuests.slice(0, 2).join(", ")}</b>
              {activeGuests.length > 2 ? ` +${activeGuests.length - 2}` : ""} already ordering here
            </p>
          </div>
        )}

        <form onSubmit={submit} className="mt-6" noValidate>
          <label htmlFor="guest-name" className="text-sm font-semibold text-ink">
            What should we call you?
          </label>
          <p className="mt-0.5 text-xs text-ink-3">Your name shows on your orders so your table knows who ordered what.</p>
          <input
            id="guest-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="given-name"
            maxLength={24}
            placeholder="e.g. Rahul"
            aria-invalid={!!error}
            aria-describedby={error ? "guest-name-error" : undefined}
            className="mt-3 h-14 w-full rounded-2xl border border-line bg-surface px-4 text-base text-ink outline-none transition placeholder:text-ink-3 focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
          {error && (
            <p id="guest-name-error" role="alert" className="mt-2 text-sm font-medium text-rose-600">
              {error}
            </p>
          )}
          <Button type="submit" size="xl" className="mt-4 w-full" loading={busy} disabled={trimmed.length < 2}>
            {activeGuests.length ? "Join the table" : "Start ordering"} <ArrowRight className="size-5" />
          </Button>
        </form>
        <p className="mt-4 text-center text-[11px] text-ink-3">
          No sign-up · Pay securely at the end · Powered by <span className="font-semibold text-ink-2">Platora</span>
        </p>
      </motion.div>
    </div>
  );
}
