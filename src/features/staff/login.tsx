"use client";

import { ChefHat, ClipboardList, Delete, LayoutDashboard, Lock } from "lucide-react";
import { motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PlatoraMark } from "@/components/brand/brand-theme";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/api/client";
import type { StaffMember, StaffRole } from "@/lib/types";
import { cn } from "@/lib/utils";

export const HOME_FOR: Record<StaffRole, string> = {
  KITCHEN: "/staff/kitchen",
  WAITER: "/staff/waiter",
  MANAGER: "/staff/manager",
};

const DEMO = [
  { code: "K101", pin: "1111", label: "Kitchen", icon: ChefHat },
  { code: "W201", pin: "2222", label: "Waiter", icon: ClipboardList },
  { code: "M301", pin: "3333", label: "Manager", icon: LayoutDashboard },
];

export function StaffLogin() {
  const router = useRouter();
  const params = useSearchParams();
  const [code, setCode] = useState(params.get("as") ?? "");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [shake, setShake] = useState(0);

  async function submit(fullPin = pin, staffCode = code) {
    if (!staffCode.trim() || fullPin.length !== 4) return;
    setBusy(true);
    setError(null);
    try {
      const { staff } = await api<{ staff: StaffMember }>("/api/staff/login", { body: { code: staffCode, pin: fullPin } });
      const next = params.get("next");
      const allowed = next && (staff.role === "MANAGER" || next.startsWith(HOME_FOR[staff.role]));
      router.replace(allowed ? next : HOME_FOR[staff.role]);
    } catch (err) {
      setError(errorMessage(err));
      setPin("");
      setShake((s) => s + 1);
      setBusy(false);
    }
  }

  function press(d: string) {
    if (busy || pin.length >= 4) return;
    setError(null);
    const next = pin + d;
    setPin(next);
    if (next.length === 4) void submit(next);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (/^\d$/.test(e.key)) press(e.key);
      if (e.key === "Backspace") setPin((p) => p.slice(0, -1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className="flex min-h-dvh flex-1 bg-night text-night-text">
      {/* Brand panel */}
      <div className="relative hidden flex-1 overflow-hidden lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_20%_20%,#17654f_0%,transparent_60%),radial-gradient(60%_50%_at_80%_80%,rgba(240,130,15,.25)_0%,transparent_60%)]" />
        <svg className="absolute inset-0 size-full opacity-[0.06]" aria-hidden>
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M40 0H0V40" fill="none" stroke="white" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
        <div className="relative flex h-full flex-col justify-between p-14">
          <div className="flex items-center gap-3">
            <PlatoraMark className="size-10" />
            <span className="text-lg font-bold">Platora Floor</span>
          </div>
          <div>
            <h1 className="max-w-md font-display text-5xl leading-[1.05] font-semibold">Run the floor, not the paperwork.</h1>
            <p className="mt-4 max-w-md text-night-muted">
              Live tickets for the kitchen, a task list for every server, and a bird&apos;s-eye view for the manager — all in sync.
            </p>
          </div>
          <p className="text-xs text-night-muted">Signed sessions · PIN lockout after 5 attempts · Role-based access</p>
        </div>
      </div>

      {/* PIN pad */}
      <div className="flex w-full flex-col items-center justify-center px-6 py-10 lg:w-[520px] lg:border-l lg:border-night-line lg:bg-night-1">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-3 lg:hidden">
            <PlatoraMark className="size-9" />
            <span className="font-bold">Platora Floor</span>
          </div>
          <h2 className="mt-8 text-2xl font-bold lg:mt-0">Staff sign in</h2>
          <p className="mt-1 text-sm text-night-muted">Enter your staff ID and 4-digit PIN.</p>

          <label htmlFor="staff-code" className="mt-6 block text-xs font-semibold tracking-wider text-night-muted uppercase">
            Staff ID
          </label>
          <input
            id="staff-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 8))}
            autoComplete="username"
            placeholder="e.g. K101"
            className="mt-2 h-14 w-full rounded-2xl border border-night-line bg-night-2 px-4 font-mono text-lg tracking-widest outline-none placeholder:text-night-muted/60 focus:border-pine-400 focus:ring-4 focus:ring-pine-500/20"
          />

          <p className="mt-6 text-xs font-semibold tracking-wider text-night-muted uppercase">PIN</p>
          <motion.div key={shake} animate={shake ? { x: [0, -10, 10, -6, 6, 0] } : {}} transition={{ duration: 0.35 }} className="mt-3 flex justify-center gap-4" aria-live="polite">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={cn(
                  "size-4 rounded-full transition-all",
                  i < pin.length ? "scale-110 bg-saffron-400" : "bg-night-3 ring-1 ring-night-line",
                  error && "bg-rose-500",
                )}
              />
            ))}
          </motion.div>
          <p role="alert" className="mt-3 h-5 text-center text-sm text-rose-300">
            {error}
          </p>

          <div className="mt-2 grid grid-cols-3 gap-3">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <PadKey key={d} onClick={() => press(d)}>
                {d}
              </PadKey>
            ))}
            <PadKey onClick={() => setPin("")} aria-label="Clear PIN" className="text-sm font-semibold text-night-muted">
              Clear
            </PadKey>
            <PadKey onClick={() => press("0")}>0</PadKey>
            <PadKey onClick={() => setPin((p) => p.slice(0, -1))} aria-label="Delete last digit">
              <Delete className="size-6" />
            </PadKey>
          </div>

          <Button size="xl" className="mt-5 w-full" loading={busy} disabled={!code || pin.length !== 4} onClick={() => submit()}>
            <Lock className="size-4" /> Sign in
          </Button>

          <div className="mt-8 rounded-2xl border border-dashed border-night-line p-4">
            <p className="text-xs font-semibold tracking-wider text-night-muted uppercase">Demo accounts</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {DEMO.map((d) => (
                <button
                  key={d.code}
                  onClick={() => {
                    setCode(d.code);
                    setPin("");
                    void submit(d.pin, d.code);
                  }}
                  className="flex flex-col items-center gap-1 rounded-xl bg-night-2 px-2 py-3 text-xs transition-colors hover:bg-night-3"
                >
                  <d.icon className="size-4 text-pine-300" />
                  <span className="font-semibold">{d.label}</span>
                  <span className="font-mono text-[10px] text-night-muted">
                    {d.code} · {d.pin}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PadKey({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "grid h-16 place-items-center rounded-2xl bg-night-2 text-2xl font-semibold transition-all hover:bg-night-3 active:scale-95 active:bg-pine-800",
        className,
      )}
      {...props}
    />
  );
}
