"use client";

import { AlarmClockPlus, BellRing, Check, CheckCheck, ChefHat, Clock, Flame, History, Inbox, Play, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import type { Order } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { clock, cn, minutesSince, timeOfDay } from "@/lib/utils";
import { EmptyLane, SharedBadge, StatusPill, TicketLines } from "./shared";
import { useStaff } from "./staff-context";

type Lane = "new" | "cooking" | "ready";

const LANES: { id: Lane; title: string; icon: typeof Inbox; accent: string }[] = [
  { id: "new", title: "New", icon: Inbox, accent: "text-saffron-300" },
  { id: "cooking", title: "Cooking", icon: Flame, accent: "text-violet-300" },
  { id: "ready", title: "Ready for pickup", icon: BellRing, accent: "text-emerald-300" },
];

const REJECT_REASONS = ["Item out of stock", "Kitchen closing", "Can't make this customisation", "Duplicate order"];

export function KitchenBoard() {
  const { board } = useStaff();
  const now = useNow(1000);
  const [lane, setLane] = useState<Lane>("new");
  const [showDone, setShowDone] = useState(false);
  const [rejecting, setRejecting] = useState<Order | null>(null);

  const lanes = useMemo(() => {
    const orders = board?.orders ?? [];
    const byAge = (a: Order, b: Order) => a.createdAt.localeCompare(b.createdAt);
    return {
      new: orders.filter((o) => o.status === "PLACED").sort(byAge),
      cooking: orders.filter((o) => o.status === "ACCEPTED" || o.status === "PREPARING").sort((a, b) => (a.readyBy ?? "").localeCompare(b.readyBy ?? "")),
      ready: orders.filter((o) => o.status === "READY").sort(byAge),
      done: orders.filter((o) => ["SERVED", "REJECTED", "CANCELLED"].includes(o.status)).slice(0, 30),
    };
  }, [board?.orders]);

  if (!board) return null;
  const s = board.stats;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Summary strip */}
      <div className="flex flex-wrap items-center gap-2 border-b border-night-line px-4 py-3 lg:px-6">
        <h1 className="mr-2 flex items-center gap-2 text-lg font-bold">
          <ChefHat className="size-5 text-saffron-300" /> Kitchen
        </h1>
        <Kpi label="New" value={s.placed} tone="saffron" pulse={s.placed > 0} />
        <Kpi label="Cooking" value={s.inKitchen} tone="violet" />
        <Kpi label="Ready" value={s.ready} tone="emerald" />
        <Kpi label="Avg prep" value={s.avgPrepMins !== null ? `${s.avgPrepMins}m` : "—"} tone="muted" />
        <Button variant="nightGhost" size="sm" className="ml-auto" onClick={() => setShowDone(true)}>
          <History className="size-4" /> Completed ({lanes.done.length})
        </Button>
      </div>

      {/* Lane switcher (phones / small tablets) */}
      <div className="grid grid-cols-3 gap-1 border-b border-night-line p-2 lg:hidden" role="tablist">
        {LANES.map((l) => (
          <button
            key={l.id}
            role="tab"
            aria-selected={lane === l.id}
            onClick={() => setLane(l.id)}
            className={cn(
              "flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold",
              lane === l.id ? "bg-night-3 text-night-text" : "text-night-muted",
            )}
          >
            <l.icon className={cn("size-4", l.accent)} />
            {l.id === "ready" ? "Ready" : l.title}
            <span className="rounded-md bg-night-2 px-1.5 text-xs tabular">{lanes[l.id].length}</span>
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 gap-4 p-4 lg:grid-cols-3 lg:p-6">
        {LANES.map((l) => (
          <section key={l.id} className={cn("flex min-h-0 flex-col", lane !== l.id && "hidden lg:flex")} aria-label={l.title}>
            <div className="mb-3 hidden items-center gap-2 lg:flex">
              <l.icon className={cn("size-4.5", l.accent)} />
              <h2 className="font-bold">{l.title}</h2>
              <span className="rounded-lg bg-night-2 px-2 py-0.5 text-xs font-bold tabular">{lanes[l.id].length}</span>
            </div>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pb-4 lg:max-h-[calc(100dvh-210px)] lg:pr-1">
              <AnimatePresence initial={false}>
                {lanes[l.id].map((o) => (
                  <Ticket key={o.id} order={o} now={now} onReject={() => setRejecting(o)} />
                ))}
              </AnimatePresence>
              {!lanes[l.id].length && (
                <EmptyLane
                  icon={l.icon}
                  text={l.id === "new" ? "No new tickets. Nice and calm." : l.id === "cooking" ? "Nothing on the stove." : "Nothing waiting at the pass."}
                />
              )}
            </div>
          </section>
        ))}
      </div>

      <RejectSheet order={rejecting} onClose={() => setRejecting(null)} />
      <Sheet open={showDone} onClose={() => setShowDone(false)} title="Completed tickets" description="Served, rejected and cancelled today" tone="night" size="lg">
        <ul className="divide-y divide-night-line">
          {lanes.done.map((o) => (
            <li key={o.id} className="flex items-center gap-3 py-3 text-sm">
              <span className="w-12 font-mono font-bold text-night-muted">#{o.number}</span>
              <span className="w-10 font-bold">{o.tableLabel}</span>
              <span className="min-w-0 flex-1 truncate text-night-muted">{o.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}</span>
              <StatusPill status={o.status} />
            </li>
          ))}
          {!lanes.done.length && <li className="py-8 text-center text-night-muted">Nothing completed yet.</li>}
        </ul>
      </Sheet>
    </div>
  );
}

function Kpi({ label, value, tone, pulse }: { label: string; value: number | string; tone: "saffron" | "violet" | "emerald" | "muted"; pulse?: boolean }) {
  const tones = {
    saffron: "bg-saffron-500/10 text-saffron-200",
    violet: "bg-violet-500/10 text-violet-200",
    emerald: "bg-emerald-500/10 text-emerald-200",
    muted: "bg-night-2 text-night-muted",
  };
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm", tones[tone])}>
      {pulse && <span className="size-2 animate-pulse rounded-full bg-saffron-400" />}
      {label} <b className="font-mono tabular">{value}</b>
    </span>
  );
}

function urgency(order: Order, now: number) {
  if (order.status === "PLACED") {
    const m = minutesSince(order.createdAt, now);
    return m >= 5 ? "late" : m >= 2 ? "warn" : "ok";
  }
  if (order.status === "READY") {
    const at = order.timeline.find((t) => t.status === "READY")?.at ?? order.updatedAt;
    return minutesSince(at, now) >= 4 ? "late" : "ok";
  }
  if (!order.readyBy) return "ok";
  const left = (new Date(order.readyBy).getTime() - now) / 60000;
  return left < 0 ? "late" : left < 3 ? "warn" : "ok";
}

const BAND = { ok: "bg-pine-500", warn: "bg-saffron-400", late: "bg-rose-500" };

function Ticket({ order, now, onReject }: { order: Order; now: number; onReject: () => void }) {
  const { orderAction } = useStaff();
  const suggested = order.lines.length > 3 ? 20 : 15;
  const [eta, setEta] = useState<number>(suggested);
  const [busy, setBusy] = useState<string | null>(null);
  const u = urgency(order, now);

  async function act(key: string, body: Parameters<typeof orderAction>[1]) {
    setBusy(key);
    await orderAction(order.id, body);
    setBusy(null);
  }

  const readyAt = order.timeline.find((t) => t.status === "READY")?.at;
  const msLeft = order.readyBy ? new Date(order.readyBy).getTime() - now : 0;
  const late = msLeft < 0;
  const etaClock = `${late ? "+" : ""}${Math.floor(Math.abs(msLeft) / 60000)}:${String(Math.floor((Math.abs(msLeft) % 60000) / 1000)).padStart(2, "0")}`;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, scale: 0.96, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
      className={cn(
        "overflow-hidden rounded-3xl border bg-night-1 shadow-lg",
        u === "late" ? "border-rose-500/40" : order.status === "PLACED" ? "border-saffron-400/30" : "border-night-line",
      )}
    >
      <div className={cn("h-1.5", BAND[u])} />
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-2xl bg-night-3 text-lg font-extrabold">{order.tableLabel}</span>
            <div>
              <p className="flex items-center gap-2 font-mono text-sm font-bold">
                #{order.number} {order.mode === "SHARED" && <SharedBadge />}
              </p>
              <p className="text-xs text-night-muted">
                {order.placedBy.name} · {timeOfDay(order.createdAt)}
              </p>
            </div>
          </div>
          <div className="text-right">
            {order.status === "PLACED" && (
              <p className={cn("font-mono text-lg font-bold tabular", u === "late" ? "text-rose-300" : u === "warn" ? "text-saffron-300" : "text-night-text")}>
                {clock(order.createdAt, now)}
              </p>
            )}
            {(order.status === "ACCEPTED" || order.status === "PREPARING") && (
              <>
                <p className={cn("font-mono text-lg font-bold tabular", late ? "text-rose-300" : u === "warn" ? "text-saffron-300" : "text-night-text")}>{etaClock}</p>
                <p className="text-[10px] tracking-wide text-night-muted uppercase">{late ? "over ETA" : "to ETA"}</p>
              </>
            )}
            {order.status === "READY" && readyAt && (
              <p className={cn("font-mono text-lg font-bold tabular", u === "late" ? "text-rose-300" : "text-emerald-300")}>{clock(readyAt, now)}</p>
            )}
          </div>
        </div>

        <div className="mt-4">
          <TicketLines order={order} large />
        </div>

        {order.acceptedBy && order.status !== "PLACED" && (
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-night-muted">
            <Check className="size-3" /> Accepted by <b className="text-night-text">{order.acceptedBy.name}</b>
            {order.delayed && <span className="ml-1 rounded bg-rose-500/15 px-1.5 text-rose-300">delayed</span>}
          </p>
        )}

        {/* Actions */}
        <div className="mt-4 space-y-2">
          {order.status === "PLACED" && (
            <>
              <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Estimated preparation time">
                {[10, 15, 20, 30].map((m) => (
                  <button
                    key={m}
                    role="radio"
                    aria-checked={eta === m}
                    onClick={() => setEta(m)}
                    className={cn(
                      "h-10 rounded-xl text-sm font-bold transition-colors",
                      eta === m ? "bg-saffron-400 text-[#3b1d06]" : "bg-night-3 text-night-muted hover:text-night-text",
                    )}
                  >
                    {m}m
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <Button variant="night" size="lg" className="px-4" onClick={onReject} aria-label="Reject order">
                  <X className="size-4" />
                </Button>
                <Button variant="accent" size="lg" className="flex-1" loading={busy === "accept"} onClick={() => act("accept", { action: "accept", etaMins: eta })}>
                  <Clock className="size-4" /> Accept · {eta} min
                </Button>
              </div>
            </>
          )}
          {order.status === "ACCEPTED" && (
            <div className="flex gap-2">
              <Button variant="night" size="lg" className="flex-1" loading={busy === "start"} onClick={() => act("start", { action: "start" })}>
                <Play className="size-4" /> Start
              </Button>
              <Button size="lg" className="flex-1 bg-emerald-600 text-white hover:bg-emerald-500" loading={busy === "ready"} onClick={() => act("ready", { action: "ready" })}>
                <CheckCheck className="size-4" /> Ready
              </Button>
            </div>
          )}
          {order.status === "PREPARING" && (
            <div className="flex gap-2">
              <Button variant="night" size="lg" className="px-4" loading={busy === "delay"} onClick={() => act("delay", { action: "delay", addMins: 5 })} title="Add 5 minutes and tell the guest">
                <AlarmClockPlus className="size-4" /> +5
              </Button>
              <Button size="lg" className="flex-1 bg-emerald-600 text-white hover:bg-emerald-500" loading={busy === "ready"} onClick={() => act("ready", { action: "ready" })}>
                <CheckCheck className="size-4" /> Mark ready
              </Button>
            </div>
          )}
          {order.status === "READY" && (
            <p className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500/10 py-2.5 text-sm font-semibold text-emerald-300">
              <BellRing className="size-4" /> Waiting for a server to pick up
            </p>
          )}
        </div>
      </div>
    </motion.article>
  );
}

function RejectSheet({ order, onClose }: { order: Order | null; onClose: () => void }) {
  const { orderAction } = useStaff();
  const [reason, setReason] = useState(REJECT_REASONS[0]!);
  const [other, setOther] = useState("");
  const [busy, setBusy] = useState(false);
  const final = reason === "Other" ? other.trim() : reason;

  async function reject() {
    if (!order || !final) return;
    setBusy(true);
    const ok = await orderAction(order.id, { action: "reject", reason: final });
    setBusy(false);
    if (ok) onClose();
  }

  return (
    <Sheet
      open={!!order}
      onClose={onClose}
      tone="night"
      title={order ? `Reject #${order.number} · ${order.tableLabel}?` : ""}
      description="The guest sees this reason and won't be charged."
      footer={
        <div className="flex gap-2">
          <Button variant="night" className="flex-1" onClick={onClose}>
            Keep order
          </Button>
          <Button variant="danger" className="flex-1" loading={busy} disabled={!final} onClick={reject}>
            Reject order
          </Button>
        </div>
      }
    >
      <div className="space-y-2">
        {[...REJECT_REASONS, "Other"].map((r) => (
          <label
            key={r}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-sm",
              reason === r ? "border-rose-400/60 bg-rose-500/10" : "border-night-line hover:bg-night-2",
            )}
          >
            <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="accent-rose-500" />
            {r}
          </label>
        ))}
        {reason === "Other" && (
          <input
            autoFocus
            value={other}
            maxLength={120}
            onChange={(e) => setOther(e.target.value)}
            placeholder="Short reason for the guest"
            className="h-12 w-full rounded-2xl border border-night-line bg-night-2 px-4 text-sm outline-none focus:border-rose-400"
          />
        )}
      </div>
    </Sheet>
  );
}
