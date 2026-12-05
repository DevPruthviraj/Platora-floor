"use client";

import { BellRing, ClipboardList, QrCode, ReceiptText, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BrandLogo, BrandTheme } from "@/components/brand/brand-theme";
import { Avatar } from "@/components/ui/misc";
import { cn } from "@/lib/utils";
import { CartSheet } from "./cart";
import { GuestProvider, useGuest } from "./guest-context";
import { HelpSheet } from "./help-sheet";
import { GuestSplash } from "./splash";
import { Welcome } from "./welcome";

export function GuestApp({ token, children }: { token: string; children: React.ReactNode }) {
  return (
    <GuestProvider token={token}>
      <Gate>{children}</Gate>
    </GuestProvider>
  );
}

function Gate({ children }: { children: React.ReactNode }) {
  const { resolved, resolveError, guestToken, view } = useGuest();
  if (resolveError) return <InvalidQr />;
  if (!resolved) return <GuestSplash />;
  return (
    <BrandTheme brand={resolved.brand} className="flex min-h-dvh flex-1 flex-col">
      {!guestToken ? <Welcome /> : !view ? <GuestSplash label="Loading your table" /> : <Chrome>{children}</Chrome>}
    </BrandTheme>
  );
}

function InvalidQr() {
  return (
    <div className="grid min-h-dvh flex-1 place-items-center bg-canvas px-6">
      <div className="max-w-sm text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-3xl bg-saffron-100 text-saffron-700">
          <QrCode className="size-8" />
        </div>
        <h1 className="mt-5 text-xl font-bold">This QR code isn&apos;t active</h1>
        <p className="mt-2 text-sm text-ink-3">
          It may have been replaced or the table is closed. Please ask a member of staff to help you get seated.
        </p>
      </div>
    </div>
  );
}

const NAV = [
  { href: "", label: "Menu", icon: UtensilsCrossed },
  { href: "/orders", label: "Orders", icon: ClipboardList },
  { href: "#help", label: "Help", icon: BellRing },
  { href: "/bill", label: "Bill", icon: ReceiptText },
] as const;

function Chrome({ children }: { children: React.ReactNode }) {
  const { resolved, view, token } = useGuest();
  const pathname = usePathname();
  const [helpOpen, setHelpOpen] = useState(false);
  if (!resolved || !view) return null;
  const { brand } = resolved;
  const base = `/t/${token}`;
  const activeOrders = view.orders.filter((o) => ["PLACED", "ACCEPTED", "PREPARING", "READY"].includes(o.status)).length;
  const openHelp = view.serviceRequests.filter((r) => r.status !== "DONE").length;
  const billBadge = view.session.status === "BILL_REQUESTED" ? "•" : null;

  const isActive = (href: string) => (href === "" ? pathname === base : pathname.startsWith(base + href));

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-canvas">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-canvas/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 lg:px-8">
          <Link href={base} className="flex min-w-0 items-center gap-3">
            <BrandLogo brand={brand} className="size-10 rounded-xl shadow-sm" />
            <div className="min-w-0">
              <p className="truncate font-display text-[17px] leading-tight font-semibold">{brand.name}</p>
              <p className="truncate text-xs text-ink-3">
                {view.table.name} · {view.table.area}
              </p>
            </div>
          </Link>

          <nav className="ml-6 hidden items-center gap-1 md:flex" aria-label="Guest navigation">
            {NAV.map((n) =>
              n.href === "#help" ? (
                <button
                  key={n.label}
                  onClick={() => setHelpOpen(true)}
                  className="relative inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold text-ink-2 hover:bg-surface-2"
                >
                  <n.icon className="size-4" /> {n.label}
                  {openHelp > 0 && <span className="size-2 rounded-full bg-accent" />}
                </button>
              ) : (
                <Link
                  key={n.label}
                  href={base + n.href}
                  className={cn(
                    "relative inline-flex h-10 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-colors",
                    isActive(n.href) ? "bg-brand-soft text-brand-strong" : "text-ink-2 hover:bg-surface-2",
                  )}
                >
                  <n.icon className="size-4" /> {n.label}
                  {n.label === "Orders" && activeOrders > 0 && (
                    <span className="grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] text-accent-ink">{activeOrders}</span>
                  )}
                </Link>
              ),
            )}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden -space-x-2 sm:flex" title={view.session.participants.map((p) => p.name).join(", ")}>
              {view.session.participants.slice(0, 4).map((p) => (
                <Avatar key={p.id} name={p.name} className="size-8 ring-2 ring-canvas" />
              ))}
            </div>
            <span className="rounded-xl bg-brand px-2.5 py-1.5 text-sm font-bold text-brand-ink">{view.table.label}</span>
          </div>
        </div>
        {view.session.status === "CLOSED" && (
          <div className="bg-brand-strong px-4 py-2 text-center text-sm text-white">This visit has ended — thank you for dining with us.</div>
        )}
      </header>

      <main className="flex-1 pb-24 md:pb-10">{children}</main>

      {/* Mobile bottom navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-safe backdrop-blur-xl md:hidden"
        aria-label="Guest navigation"
      >
        <div className="grid grid-cols-4">
          {NAV.map((n) => {
            const active = n.href !== "#help" && isActive(n.href);
            const badge = n.label === "Orders" ? activeOrders || null : n.label === "Help" ? (openHelp ? "•" : null) : n.label === "Bill" ? billBadge : null;
            const inner = (
              <>
                <span className={cn("relative grid h-8 w-14 place-items-center rounded-full transition-colors", active && "bg-brand-soft")}>
                  <n.icon className={cn("size-5", active ? "text-brand-strong" : "text-ink-3")} strokeWidth={active ? 2.4 : 2} />
                  {badge && (
                    <span className="absolute -top-0.5 right-1.5 grid min-w-4.5 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-ink">
                      {badge}
                    </span>
                  )}
                </span>
                <span className={cn("text-[11px] font-semibold", active ? "text-brand-strong" : "text-ink-3")}>{n.label}</span>
              </>
            );
            return n.href === "#help" ? (
              <button key={n.label} onClick={() => setHelpOpen(true)} className="flex flex-col items-center gap-0.5 py-2">
                {inner}
              </button>
            ) : (
              <Link key={n.label} href={base + n.href} className="flex flex-col items-center gap-0.5 py-2">
                {inner}
              </Link>
            );
          })}
        </div>
      </nav>

      <HelpSheet open={helpOpen} onClose={() => setHelpOpen(false)} />
      <CartSheet />
    </div>
  );
}
