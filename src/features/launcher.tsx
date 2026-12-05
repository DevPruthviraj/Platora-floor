"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, ChefHat, ClipboardList, LayoutDashboard, QrCode, Smartphone } from "lucide-react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { BrandLogo, PlatoraMark } from "@/components/brand/brand-theme";
import { Skeleton } from "@/components/ui/misc";
import { api } from "@/lib/api/client";
import { useOrigin } from "@/lib/session-store";
import type { DiningTable } from "@/lib/types";

interface LauncherData {
  brand: { name: string; logoUrl: string };
  tables: (DiningTable & { token: string })[];
}

/**
 * Demo launcher (development / pilot only — disabled with PLATORA_DEMO=off).
 * In production, guests arrive via printed table QR codes and staff via /staff/login.
 */
export function Launcher() {
  const { data, error } = useQuery({ queryKey: ["launcher"], queryFn: () => api<LauncherData>("/api/dev/tables") });
  const origin = useOrigin();

  return (
    <div className="min-h-dvh bg-night text-night-text">
      <div className="mx-auto max-w-6xl px-5 py-10 lg:py-16">
        <div className="flex items-center gap-3">
          <PlatoraMark className="size-10" />
          <div>
            <p className="text-lg font-bold">Platora Floor</p>
            <p className="text-sm text-night-muted">Guest ordering · Kitchen · Service · Floor manager</p>
          </div>
        </div>

        <h1 className="mt-10 max-w-3xl font-display text-4xl leading-tight font-semibold lg:text-5xl">
          One portal for the guest at the table and the team behind the pass.
        </h1>
        <p className="mt-4 max-w-2xl text-night-muted">
          Open a table as a guest on your phone, then sign in as kitchen, waiter or manager in another window to watch orders move in real time.
        </p>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            { href: "/staff/login?as=K101", icon: ChefHat, title: "Kitchen display", desc: "Ticket board with timers, ETAs and bump-to-ready.", cred: "K101 · PIN 1111" },
            { href: "/staff/login?as=W201", icon: ClipboardList, title: "Waiter app", desc: "Table map, ready-to-serve and guest requests.", cred: "W201 · PIN 2222" },
            { href: "/staff/login?as=M301", icon: LayoutDashboard, title: "Floor manager", desc: "Live kitchen pipeline, tables and staff activity.", cred: "M301 · PIN 3333" },
          ].map((c) => (
            <Link
              key={c.title}
              href={c.href}
              className="group rounded-3xl border border-night-line bg-night-1 p-5 transition-colors hover:border-pine-500/50 hover:bg-night-2"
            >
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-2xl bg-pine-900 text-pine-200">
                  <c.icon className="size-5" />
                </span>
                <ArrowUpRight className="size-5 text-night-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <p className="mt-4 font-bold">{c.title}</p>
              <p className="mt-1 text-sm text-night-muted">{c.desc}</p>
              <p className="mt-4 inline-block rounded-lg bg-night-3 px-2 py-1 font-mono text-xs text-saffron-300">{c.cred}</p>
            </Link>
          ))}
        </div>

        <div className="mt-14 flex items-end justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <QrCode className="size-5 text-saffron-300" /> Table QR codes
            </h2>
            <p className="mt-1 text-sm text-night-muted">
              <Smartphone className="mr-1 inline size-4" />
              Scan with your phone (same Wi-Fi network) or click to open as a guest.
            </p>
          </div>
          {data && (
            <div className="hidden items-center gap-2 sm:flex">
              <BrandLogo brand={data.brand} className="size-8 rounded-lg" />
              <span className="text-sm font-semibold">{data.brand.name}</span>
            </div>
          )}
        </div>

        {error && <p className="mt-6 text-sm text-rose-300">Demo launcher is disabled.</p>}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {!data && !error && Array.from({ length: 12 }, (_, i) => <Skeleton key={i} className="h-48 bg-night-2" />)}
          {data?.tables.map((t) => (
            <Link
              key={t.id}
              href={`/t/${t.token}`}
              target="_blank"
              className="flex flex-col items-center rounded-3xl border border-night-line bg-night-1 p-4 transition-colors hover:border-saffron-400/50"
            >
              <div className="rounded-2xl bg-white p-2.5">
                <QRCodeSVG value={`${origin}/t/${t.token}`} size={104} marginSize={0} />
              </div>
              <p className="mt-3 font-bold">{t.name}</p>
              <p className="text-xs text-night-muted">
                {t.area} · {t.seats} seats
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
