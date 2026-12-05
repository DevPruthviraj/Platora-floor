"use client";

import {
  Activity,
  BellRing,
  ChefHat,
  CircleDollarSign,
  Clock,
  Flame,
  Hand,
  LayoutGrid,
  ListOrdered,
  ReceiptText,
  Search,
  Timer,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Avatar } from "@/components/ui/misc";
import { ORDER_STATUS } from "@/lib/status";
import type { ActivityEvent, Order, OrderStatus, StaffBoard, StaffMember } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { cn, minutesSince, money, shortDuration, timeOfDay } from "@/lib/utils";
import { StatusPill } from "./shared";
import { useStaff } from "./staff-context";
import { TABLE_STATE, TableSheet } from "./tables";

type View = "overview" | "orders" | "tables";

export function ManagerDashboard() {
  const { board } = useStaff();
  const now = useNow(10_000);
  const [view, setView] = useState<View>("overview");
  const [openTable, setOpenTable] = useState<string | null>(null);
  if (!board) return null;
  const table = board.tables.find((t) => t.table.id === openTable) ?? null;

  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-5 lg:px-6 lg:py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-night-muted">
            {new Date(now).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
          </p>
          <h1 className="font-display text-3xl font-semibold">Floor overview</h1>
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-night-2 p-1" role="tablist" aria-label="Dashboard view">
          {(
            [
              { id: "overview", label: "Overview", icon: Activity },
              { id: "orders", label: "Orders", icon: ListOrdered },
              { id: "tables", label: "Tables", icon: LayoutGrid },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={view === t.id}
              onClick={() => setView(t.id)}
              className={cn("flex h-9 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold sm:px-4", view === t.id ? "bg-night-3 text-night-text shadow" : "text-night-muted hover:text-night-text")}
            >
              <t.icon className="size-4" /> {t.label}
            </button>
          ))}
        </div>
      </div>

      <Kpis board={board} />

      {view === "overview" && (
        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="space-y-6">
            <Pipeline board={board} />
            <Team board={board} />
            <Panel title="Live orders" icon={Flame} action={<button onClick={() => setView("orders")} className="text-xs font-semibold text-saffron-300 hover:underline">View all</button>}>
              <OrdersTable orders={board.orders.filter((o) => ["PLACED", "ACCEPTED", "PREPARING", "READY"].includes(o.status))} now={now} onTable={setOpenTable} />
            </Panel>
          </div>
          <div className="space-y-6">
            <Attention board={board} now={now} onTable={setOpenTable} />
            <Feed events={board.activity} />
          </div>
        </div>
      )}

      {view === "orders" && <AllOrders board={board} now={now} onTable={setOpenTable} />}

      {view === "tables" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {board.tables.map((t) => {
            const meta = TABLE_STATE[t.state];
            return (
              <button
                key={t.table.id}
                onClick={() => setOpenTable(t.table.id)}
                className={cn("flex flex-col rounded-3xl border p-4 text-left transition-colors hover:bg-night-2", meta.tile)}
              >
                <div className="flex items-center gap-3">
                  <span className="grid size-12 place-items-center rounded-2xl bg-night-3 text-lg font-extrabold">{t.table.label}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{t.table.name}</p>
                    <p className="truncate text-xs text-night-muted">
                      {t.session ? `${t.session.participants.map((p) => p.name).join(", ")} · ${shortDuration(minutesSince(t.session.openedAt, now))}` : `${t.table.seats} seats · ${t.table.area}`}
                    </p>
                  </div>
                  <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold", meta.chip)}>
                    <span className={cn("size-1.5 rounded-full", meta.dot)} /> {meta.label}
                  </span>
                </div>
                {t.orders.length > 0 ? (
                  <ul className="mt-4 space-y-2 border-t border-night-line pt-3">
                    {t.orders.map((o) => (
                      <li key={o.id} className="flex items-center gap-2 text-sm">
                        <span className="w-12 font-mono text-xs font-bold text-night-muted">#{o.number}</span>
                        <span className="min-w-0 flex-1 truncate">{o.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}</span>
                        <StatusPill status={o.status} delayed={o.delayed} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 border-t border-night-line pt-3 text-xs text-night-muted">{t.session ? "Browsing the menu…" : "Free"}</p>
                )}
                {t.bill && (
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-sky-200">
                    <ReceiptText className="size-3.5" /> {money(t.bill.paid)} paid · {money(t.bill.outstanding)} due
                  </p>
                )}
              </button>
            );
          })}
        </div>
      )}

      <TableSheet t={table} onClose={() => setOpenTable(null)} />
    </div>
  );
}

// ------------------------------------------------------------------ KPIs

function Kpis({ board }: { board: StaffBoard }) {
  const s = board.stats;
  const cards = [
    { label: "Tables occupied", value: `${s.activeTables}/${s.totalTables}`, sub: `${s.guestsSeated} guests seated`, icon: Users, tone: "text-pine-300 bg-pine-500/15" },
    { label: "Orders today", value: s.ordersToday, sub: `${s.served} served · ${s.rejected} rejected/cancelled`, icon: ListOrdered, tone: "text-sky-300 bg-sky-500/15" },
    { label: "In the kitchen", value: s.placed + s.inKitchen, sub: `${s.placed} new · ${s.inKitchen} cooking`, icon: ChefHat, tone: "text-violet-300 bg-violet-500/15" },
    { label: "Ready to serve", value: s.ready, sub: s.ready ? "Waiting at the pass" : "Pass is clear", icon: UtensilsCrossed, tone: "text-emerald-300 bg-emerald-500/15" },
    { label: "Avg prep time", value: s.avgPrepMins !== null ? `${s.avgPrepMins} min` : "—", sub: "Accepted → ready", icon: Timer, tone: "text-saffron-300 bg-saffron-500/15" },
    { label: "Collected today", value: money(s.salesToday), sub: `${s.openRequests} open guest request${s.openRequests === 1 ? "" : "s"}`, icon: CircleDollarSign, tone: "text-emerald-300 bg-emerald-500/15" },
  ];
  return (
    <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {cards.map((c) => (
        <div key={c.label} className="rounded-3xl border border-night-line bg-night-1 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-night-muted">{c.label}</p>
            <span className={cn("grid size-8 place-items-center rounded-xl", c.tone)}>
              <c.icon className="size-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tabular">{c.value}</p>
          <p className="mt-0.5 truncate text-[11px] text-night-muted">{c.sub}</p>
        </div>
      ))}
    </div>
  );
}

function Panel({ title, icon: Icon, action, children, className }: { title: string; icon: typeof Activity; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-3xl border border-night-line bg-night-1 p-5", className)} aria-label={title}>
      <div className="mb-4 flex items-center gap-2">
        <Icon className="size-4.5 text-saffron-300" />
        <h2 className="font-bold">{title}</h2>
        <div className="ml-auto">{action}</div>
      </div>
      {children}
    </section>
  );
}

// ------------------------------------------------------------------ Kitchen pipeline

const PIPE: { status: OrderStatus; color: string }[] = [
  { status: "PLACED", color: "bg-saffron-400" },
  { status: "ACCEPTED", color: "bg-sky-400" },
  { status: "PREPARING", color: "bg-violet-400" },
  { status: "READY", color: "bg-emerald-400" },
  { status: "SERVED", color: "bg-stone-500" },
  { status: "REJECTED", color: "bg-rose-500" },
];

function Pipeline({ board }: { board: StaffBoard }) {
  const counts = PIPE.map((p) => ({
    ...p,
    n: board.orders.filter((o) => (p.status === "REJECTED" ? o.status === "REJECTED" || o.status === "CANCELLED" : o.status === p.status)).length,
  }));
  const total = counts.reduce((s, c) => s + c.n, 0) || 1;
  return (
    <Panel title="Kitchen pipeline" icon={ChefHat}>
      <div className="flex h-4 overflow-hidden rounded-full bg-night-3" role="img" aria-label="Orders by status">
        {counts.map((c) => c.n > 0 && <div key={c.status} className={cn("h-full transition-all", c.color)} style={{ width: `${(c.n / total) * 100}%` }} />)}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
        {counts.map((c) => (
          <div key={c.status} className="rounded-2xl bg-night-2 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold text-night-muted">
              <span className={cn("size-2 rounded-full", c.color)} /> {c.status === "REJECTED" ? "Rejected" : ORDER_STATUS[c.status].label}
            </p>
            <p className="mt-1 text-xl font-bold tabular">{c.n}</p>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// ------------------------------------------------------------------ Team performance

function Team({ board }: { board: StaffBoard }) {
  const rows = useMemo(() => {
    const stat = (s: StaffMember) => ({
      accepted: board.orders.filter((o) => o.acceptedBy?.id === s.id).length,
      cooking: board.orders.filter((o) => o.acceptedBy?.id === s.id && (o.status === "ACCEPTED" || o.status === "PREPARING")).length,
      ready: board.orders.filter((o) => o.markedReadyBy?.id === s.id).length,
      served: board.orders.filter((o) => o.servedBy?.id === s.id).length,
      requests: board.serviceRequests.filter((r) => r.doneBy?.id === s.id).length,
    });
    return board.staff.filter((s) => s.role !== "MANAGER" || stat(s).accepted + stat(s).served > 0).map((s) => ({ s, ...stat(s) }));
  }, [board]);

  return (
    <Panel title="Team on shift" icon={Users}>
      <div className="-mx-5 overflow-x-auto px-5">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="text-left text-[11px] tracking-wide text-night-muted uppercase">
              <th className="pb-2 font-semibold">Staff</th>
              <th className="pb-2 text-right font-semibold">Accepted</th>
              <th className="pb-2 text-right font-semibold">Cooking now</th>
              <th className="pb-2 text-right font-semibold">Marked ready</th>
              <th className="pb-2 text-right font-semibold">Served</th>
              <th className="pb-2 text-right font-semibold">Requests done</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-night-line">
            {rows.map(({ s, accepted, cooking, ready, served, requests }) => (
              <tr key={s.id}>
                <td className="py-2.5">
                  <span className="flex items-center gap-2.5">
                    <Avatar name={s.name} tone="night" className="size-7 text-[10px]" />
                    <span>
                      <span className="block font-semibold">{s.name}</span>
                      <span className="block text-[11px] text-night-muted">
                        {s.role === "KITCHEN" ? "Kitchen" : s.role === "WAITER" ? "Service" : "Manager"} · {s.code}
                      </span>
                    </span>
                  </span>
                </td>
                <Num v={accepted} />
                <Num v={cooking} highlight />
                <Num v={ready} />
                <Num v={served} />
                <Num v={requests} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function Num({ v, highlight }: { v: number; highlight?: boolean }) {
  return <td className={cn("py-2.5 text-right font-mono tabular", v === 0 ? "text-night-muted/50" : highlight ? "font-bold text-violet-300" : "")}>{v}</td>;
}

// ------------------------------------------------------------------ Orders table

function OrdersTable({ orders, now, onTable }: { orders: Order[]; now: number; onTable: (id: string) => void }) {
  if (!orders.length) return <p className="py-8 text-center text-sm text-night-muted">No orders here.</p>;
  return (
    <>
      {/* Desktop table */}
      <div className="-mx-5 hidden overflow-x-auto px-5 md:block">
        <table className="w-full min-w-[820px] text-sm">
          <thead>
            <tr className="text-left text-[11px] tracking-wide text-night-muted uppercase">
              <th className="pb-2 font-semibold">Order</th>
              <th className="pb-2 font-semibold">Table</th>
              <th className="pb-2 font-semibold">Items</th>
              <th className="pb-2 font-semibold">Status</th>
              <th className="pb-2 font-semibold">Accepted by</th>
              <th className="pb-2 font-semibold">Served by</th>
              <th className="pb-2 text-right font-semibold">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-night-line">
            {orders.map((o) => (
              <tr key={o.id} className="align-top">
                <td className="py-3">
                  <p className="font-mono font-bold">#{o.number}</p>
                  <p className="text-[11px] text-night-muted">{o.placedBy.name}</p>
                </td>
                <td className="py-3">
                  <button onClick={() => onTable(o.tableId)} className="rounded-lg bg-night-3 px-2 py-1 font-bold hover:bg-night-2">
                    {o.tableLabel}
                  </button>
                </td>
                <td className="max-w-xs py-3">
                  <p className="line-clamp-2">{o.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}</p>
                  <p className="text-[11px] text-night-muted">{money(o.subtotal)}</p>
                </td>
                <td className="py-3">
                  <StatusPill status={o.status} delayed={o.delayed} />
                </td>
                <td className="py-3">{o.acceptedBy ? <StaffCell name={o.acceptedBy.name} /> : <span className="text-night-muted/50">—</span>}</td>
                <td className="py-3">{o.servedBy ? <StaffCell name={o.servedBy.name} /> : <span className="text-night-muted/50">—</span>}</td>
                <td className="py-3 text-right">
                  <OrderTime o={o} now={now} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="space-y-2 md:hidden">
        {orders.map((o) => (
          <li key={o.id} className="rounded-2xl bg-night-2 p-3">
            <div className="flex items-center gap-2">
              <button onClick={() => onTable(o.tableId)} className="rounded-lg bg-night-3 px-2 py-1 text-sm font-bold">
                {o.tableLabel}
              </button>
              <span className="font-mono text-sm font-bold">#{o.number}</span>
              <span className="ml-auto">
                <StatusPill status={o.status} delayed={o.delayed} />
              </span>
            </div>
            <p className="mt-2 line-clamp-2 text-sm">{o.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}</p>
            <p className="mt-1.5 flex flex-wrap gap-x-3 text-[11px] text-night-muted">
              <span>{o.placedBy.name}</span>
              {o.acceptedBy && <span>Accepted by {o.acceptedBy.name}</span>}
              {o.servedBy && <span>Served by {o.servedBy.name}</span>}
              <OrderTime o={o} now={now} />
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

function StaffCell({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Avatar name={name} tone="night" className="size-6 text-[9px]" />
      <span className="text-sm">{name}</span>
    </span>
  );
}

function OrderTime({ o, now }: { o: Order; now: number }) {
  if ((o.status === "ACCEPTED" || o.status === "PREPARING") && o.readyBy) {
    const left = Math.ceil((new Date(o.readyBy).getTime() - now) / 60000);
    return <span className={cn("text-xs font-semibold tabular", left < 0 ? "text-rose-300" : "text-night-text")}>{left < 0 ? `${-left}m late` : `ETA ${left}m`}</span>;
  }
  return <span className="text-xs text-night-muted tabular">{timeOfDay(o.createdAt)}</span>;
}

const FILTERS: { id: string; label: string; match: (o: Order) => boolean }[] = [
  { id: "all", label: "All", match: () => true },
  { id: "live", label: "In progress", match: (o) => ["PLACED", "ACCEPTED", "PREPARING", "READY"].includes(o.status) },
  { id: "new", label: "New", match: (o) => o.status === "PLACED" },
  { id: "cooking", label: "Cooking", match: (o) => o.status === "ACCEPTED" || o.status === "PREPARING" },
  { id: "ready", label: "Ready", match: (o) => o.status === "READY" },
  { id: "served", label: "Served", match: (o) => o.status === "SERVED" },
  { id: "rejected", label: "Rejected", match: (o) => o.status === "REJECTED" || o.status === "CANCELLED" },
];

function AllOrders({ board, now, onTable }: { board: StaffBoard; now: number; onTable: (id: string) => void }) {
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const f = FILTERS.find((x) => x.id === filter)!;
  const query = q.trim().toLowerCase();
  const list = board.orders.filter(
    (o) =>
      f.match(o) &&
      (!query ||
        `#${o.number}`.includes(query) ||
        o.tableLabel.toLowerCase().includes(query) ||
        o.placedBy.name.toLowerCase().includes(query) ||
        o.acceptedBy?.name.toLowerCase().includes(query) ||
        o.lines.some((l) => l.name.toLowerCase().includes(query))),
  );
  return (
    <Panel
      title={`All orders · ${list.length}`}
      icon={ListOrdered}
      className="mt-6"
      action={
        <label className="relative hidden sm:block">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-night-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search order, table, guest, staff, dish"
            aria-label="Search orders"
            className="h-9 w-72 rounded-xl border border-night-line bg-night-2 pr-3 pl-9 text-sm outline-none focus:border-pine-400"
          />
        </label>
      }
    >
      <div className="no-scrollbar -mx-5 mb-4 flex gap-2 overflow-x-auto px-5">
        {FILTERS.map((x) => {
          const n = board.orders.filter(x.match).length;
          return (
            <button
              key={x.id}
              onClick={() => setFilter(x.id)}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold",
                filter === x.id ? "bg-night-text text-night" : "bg-night-2 text-night-muted hover:text-night-text",
              )}
            >
              {x.label} <span className="tabular opacity-70">{n}</span>
            </button>
          );
        })}
      </div>
      <OrdersTable orders={list} now={now} onTable={onTable} />
    </Panel>
  );
}

// ------------------------------------------------------------------ Attention + feed

function Attention({ board, now, onTable }: { board: StaffBoard; now: number; onTable: (id: string) => void }) {
  const items = [
    ...board.orders
      .filter((o) => o.status === "PLACED" && minutesSince(o.createdAt, now) >= 3)
      .map((o) => ({ key: o.id, table: o.tableId, label: o.tableLabel, text: `#${o.number} not accepted for ${minutesSince(o.createdAt, now)}m`, icon: Clock, tone: "text-saffron-300" })),
    ...board.orders
      .filter((o) => (o.status === "ACCEPTED" || o.status === "PREPARING") && o.readyBy && new Date(o.readyBy).getTime() < now)
      .map((o) => ({ key: o.id, table: o.tableId, label: o.tableLabel, text: `#${o.number} is past its ETA`, icon: Flame, tone: "text-rose-300" })),
    ...board.orders
      .filter((o) => o.status === "READY")
      .map((o) => ({ key: o.id, table: o.tableId, label: o.tableLabel, text: `#${o.number} waiting at the pass`, icon: BellRing, tone: "text-emerald-300" })),
    ...board.serviceRequests
      .filter((r) => r.status !== "DONE")
      .map((r) => ({ key: r.id, table: r.tableId, label: r.tableLabel, text: `${r.type === "ISSUE" ? "Issue reported" : r.type.replace("_", " ").toLowerCase()}${r.acknowledgedBy ? ` · ${r.acknowledgedBy.name} on it` : ""}`, icon: Hand, tone: r.type === "ISSUE" ? "text-rose-300" : "text-saffron-300" })),
  ];
  return (
    <Panel title="Needs attention" icon={BellRing} action={<span className="rounded-lg bg-night-2 px-2 py-0.5 text-xs font-bold tabular">{items.length}</span>}>
      {items.length ? (
        <ul className="space-y-2">
          {items.map((i) => (
            <li key={i.key}>
              <button onClick={() => onTable(i.table)} className="flex w-full items-center gap-3 rounded-2xl bg-night-2 px-3 py-2.5 text-left text-sm hover:bg-night-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-night-3 text-xs font-extrabold">{i.label}</span>
                <i.icon className={cn("size-4 shrink-0", i.tone)} />
                <span className="min-w-0 flex-1 truncate first-letter:uppercase">{i.text}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-night-muted">All calm on the floor.</p>
      )}
    </Panel>
  );
}

const FEED_TONE: Record<ActivityEvent["kind"], string> = {
  ORDER: "bg-saffron-400",
  KITCHEN: "bg-violet-400",
  SERVICE: "bg-emerald-400",
  BILL: "bg-sky-400",
  PAYMENT: "bg-pine-400",
  SESSION: "bg-night-muted",
};

function Feed({ events }: { events: ActivityEvent[] }) {
  return (
    <Panel title="Live activity" icon={Activity}>
      <ol className="relative max-h-[520px] space-y-3 overflow-y-auto pr-1">
        {events.map((e) => (
          <li key={e.id} className="flex gap-3 text-sm">
            <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", FEED_TONE[e.kind])} />
            <div className="min-w-0 flex-1">
              <p className="leading-snug">
                {e.tableLabel && <b className="mr-1 font-mono text-xs text-night-muted">{e.tableLabel}</b>}
                {e.text}
              </p>
              <p className="text-[11px] text-night-muted">{timeOfDay(e.at)}</p>
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
