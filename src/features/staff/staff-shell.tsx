"use client";

import { Bell, BellOff, ChefHat, ClipboardList, LayoutDashboard, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { BrandLogo, PlatoraMark } from "@/components/brand/brand-theme";
import { Avatar } from "@/components/ui/misc";
import type { StaffRole } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { cn } from "@/lib/utils";
import { HOME_FOR } from "./login";
import { StaffProvider, useStaff } from "./staff-context";

const TABS = [
  { href: "/staff/manager", label: "Overview", icon: LayoutDashboard, roles: ["MANAGER"] },
  { href: "/staff/kitchen", label: "Kitchen", icon: ChefHat, roles: ["KITCHEN", "MANAGER"] },
  { href: "/staff/waiter", label: "Service", icon: ClipboardList, roles: ["WAITER", "MANAGER"] },
] as const satisfies readonly { href: string; label: string; icon: unknown; roles: readonly StaffRole[] }[];

const ROLE_LABEL: Record<StaffRole, string> = { KITCHEN: "Kitchen", WAITER: "Service", MANAGER: "Floor manager" };

export function StaffConsole({ children }: { children: React.ReactNode }) {
  return (
    <StaffProvider>
      <Shell>{children}</Shell>
    </StaffProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { board, isLive, logout, soundOn, setSoundOn } = useStaff();
  const pathname = usePathname();
  const router = useRouter();
  const now = useNow(15_000);
  const role = board?.me.role;

  // Keep each role inside the screens it is allowed to use.
  useEffect(() => {
    if (!role) return;
    const tab = TABS.find((t) => pathname.startsWith(t.href));
    if (pathname === "/staff" || (tab && !(tab.roles as readonly StaffRole[]).includes(role))) router.replace(HOME_FOR[role]);
  }, [pathname, role, router]);

  const tabs = TABS.filter((t) => role && (t.roles as readonly StaffRole[]).includes(role));

  if (!board) {
    return (
      <div className="grid min-h-dvh flex-1 place-items-center bg-night text-night-muted">
        <div className="flex items-center gap-3">
          <PlatoraMark className="size-8 animate-pulse" />
          <span className="text-sm">Connecting to the floor…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-night text-night-text">
      <header className="sticky top-0 z-30 border-b border-night-line bg-night/90 backdrop-blur-xl">
        <div className="flex h-16 items-center gap-3 px-4 lg:px-6">
          <BrandLogo brand={board.brand} className="size-9 shrink-0 rounded-xl" />
          <div className="hidden min-w-0 sm:block">
            <p className="truncate text-sm leading-tight font-bold">{board.brand.name}</p>
            <p className="text-xs text-night-muted">
              {board.brand.address.split(",")[1]?.trim()} · {ROLE_LABEL[board.me.role]}
            </p>
          </div>

          {tabs.length > 1 && (
            <nav className="ml-4 hidden items-center gap-1 rounded-2xl bg-night-2 p-1 md:flex" aria-label="Console sections">
              {tabs.map((t) => {
                const active = pathname.startsWith(t.href);
                return (
                  <Link
                    key={t.href}
                    href={t.href}
                    className={cn(
                      "inline-flex h-9 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-colors",
                      active ? "bg-night-3 text-night-text shadow" : "text-night-muted hover:text-night-text",
                    )}
                  >
                    <t.icon className="size-4" /> {t.label}
                  </Link>
                );
              })}
            </nav>
          )}

          <div className="ml-auto flex items-center gap-2">
            <span
              className={cn(
                "hidden items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold sm:inline-flex",
                isLive ? "bg-emerald-500/10 text-emerald-300" : "bg-rose-500/10 text-rose-300",
              )}
              role="status"
            >
              <span className={cn("size-2 rounded-full", isLive ? "animate-pulse bg-emerald-400" : "bg-rose-400")} />
              {isLive ? "Live" : "Reconnecting"}
            </span>
            <span className="hidden font-mono text-sm text-night-muted tabular lg:inline">
              {new Date(now).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
            </span>
            <button
              onClick={() => setSoundOn(!soundOn)}
              className="grid size-10 place-items-center rounded-xl text-night-muted hover:bg-night-3 hover:text-night-text"
              aria-label={soundOn ? "Mute alerts" : "Unmute alerts"}
              title={soundOn ? "Alerts on" : "Alerts muted"}
            >
              {soundOn ? <Bell className="size-4.5" /> : <BellOff className="size-4.5" />}
            </button>
            <div className="flex items-center gap-2 rounded-2xl bg-night-2 py-1 pr-1 pl-1.5">
              <Avatar name={board.me.name} tone="night" />
              <div className="hidden pr-1 sm:block">
                <p className="text-xs leading-tight font-semibold">{board.me.name}</p>
                <p className="font-mono text-[10px] text-night-muted">{board.me.code}</p>
              </div>
              <button
                onClick={logout}
                className="grid size-8 place-items-center rounded-xl text-night-muted hover:bg-night-3 hover:text-rose-300"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className={cn("flex min-h-0 flex-1 flex-col", tabs.length > 1 && "pb-20 md:pb-0")}>{children}</main>

      {tabs.length > 1 && (
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-night-line bg-night-1/95 pb-safe backdrop-blur-xl md:hidden" aria-label="Console sections">
          <div className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
            {tabs.map((t) => {
              const active = pathname.startsWith(t.href);
              return (
                <Link key={t.href} href={t.href} className="flex flex-col items-center gap-0.5 py-2.5">
                  <t.icon className={cn("size-5", active ? "text-saffron-300" : "text-night-muted")} />
                  <span className={cn("text-[11px] font-semibold", active ? "text-night-text" : "text-night-muted")}>{t.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
