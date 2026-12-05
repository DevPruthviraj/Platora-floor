"use client";

import { BellRing, CircleDollarSign, Clock, Hand, ReceiptText, Users } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { Avatar } from "@/components/ui/misc";
import type { TableOverview } from "@/lib/types";
import { cn, minutesSince, money, shortDuration, timeOfDay } from "@/lib/utils";
import { StatusPill, TicketLines } from "./shared";

export const TABLE_STATE: Record<TableOverview["state"], { label: string; tile: string; chip: string; dot: string }> = {
  AVAILABLE: { label: "Available", tile: "border-night-line bg-night-1", chip: "bg-white/5 text-night-muted", dot: "bg-night-muted" },
  ACTIVE: { label: "Dining", tile: "border-pine-500/40 bg-pine-500/[0.07]", chip: "bg-pine-500/15 text-pine-200", dot: "bg-pine-400" },
  ATTENTION: { label: "Needs attention", tile: "border-saffron-400/60 bg-saffron-400/[0.08]", chip: "bg-saffron-400/15 text-saffron-200", dot: "bg-saffron-400" },
  BILL_REQUESTED: { label: "Bill requested", tile: "border-sky-400/50 bg-sky-400/[0.07]", chip: "bg-sky-400/15 text-sky-200", dot: "bg-sky-400" },
  PAYMENT_PENDING: { label: "Paying", tile: "border-violet-400/50 bg-violet-400/[0.07]", chip: "bg-violet-400/15 text-violet-200", dot: "bg-violet-400" },
  SETTLED: { label: "Paid", tile: "border-emerald-400/50 bg-emerald-400/[0.07]", chip: "bg-emerald-400/15 text-emerald-200", dot: "bg-emerald-400" },
};

export function TableTile({ t, onOpen, now }: { t: TableOverview; onOpen: () => void; now: number }) {
  const meta = TABLE_STATE[t.state];
  const live = t.orders.filter((o) => ["PLACED", "ACCEPTED", "PREPARING", "READY"].includes(o.status)).length;
  return (
    <button
      onClick={onOpen}
      className={cn(
        "relative flex min-h-36 flex-col rounded-3xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-xl",
        meta.tile,
        t.state === "ATTENTION" && "animate-pulse-ring",
      )}
    >
      <div className="flex items-start justify-between">
        <span className="text-2xl font-extrabold">{t.table.label}</span>
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold", meta.chip)}>
          <span className={cn("size-1.5 rounded-full", meta.dot)} />
          {meta.label}
        </span>
      </div>
      <p className="text-xs text-night-muted">
        {t.table.area} · {t.table.seats} seats
      </p>
      {t.session ? (
        <div className="mt-auto space-y-1.5 pt-3 text-xs">
          <p className="flex items-center gap-1.5 text-night-muted">
            <Users className="size-3.5" /> {t.session.guestCount} · <Clock className="size-3.5" /> {shortDuration(minutesSince(t.session.openedAt, now))}
          </p>
          <div className="flex flex-wrap gap-1">
            {t.readyToServe > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-bold text-emerald-300">
                <BellRing className="size-3" /> {t.readyToServe} ready
              </span>
            )}
            {t.openRequests > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-saffron-400/15 px-1.5 py-0.5 font-bold text-saffron-200">
                <Hand className="size-3" /> {t.openRequests}
              </span>
            )}
            {live > 0 && t.readyToServe === 0 && <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-night-muted">{live} in kitchen</span>}
            {t.bill && (
              <span className="inline-flex items-center gap-1 rounded-md bg-sky-400/15 px-1.5 py-0.5 font-bold text-sky-200">
                <CircleDollarSign className="size-3" /> {money(t.bill.outstanding)} due
              </span>
            )}
          </div>
        </div>
      ) : (
        <p className="mt-auto pt-3 text-xs text-night-muted/70">Free</p>
      )}
    </button>
  );
}

export function TableSheet({ t, onClose, footer }: { t: TableOverview | null; onClose: () => void; footer?: (t: TableOverview) => React.ReactNode }) {
  return (
    <Sheet
      open={!!t}
      onClose={onClose}
      tone="night"
      size="lg"
      title={t ? `${t.table.name} · ${t.table.area}` : ""}
      description={t?.session ? `Opened ${timeOfDay(t.session.openedAt)} · ${TABLE_STATE[t.state].label}` : "No active guests"}
    >
      {t && (
        <div className="space-y-5">
          {t.session && (
            <div className="flex flex-wrap items-center gap-2">
              {t.session.participants.map((p) => (
                <span key={p.id} className="inline-flex items-center gap-2 rounded-full bg-night-2 py-1 pr-3 pl-1 text-sm">
                  <Avatar name={p.name} tone="night" className="size-6 text-[10px]" /> {p.name}
                </span>
              ))}
            </div>
          )}

          {t.bill && (
            <div className="grid grid-cols-3 gap-2 rounded-2xl bg-night-2 p-4 text-center">
              <div>
                <p className="text-[11px] text-night-muted uppercase">Total</p>
                <p className="font-bold tabular">{money(t.bill.total)}</p>
              </div>
              <div>
                <p className="text-[11px] text-night-muted uppercase">Paid</p>
                <p className="font-bold text-emerald-300 tabular">{money(t.bill.paid)}</p>
              </div>
              <div>
                <p className="text-[11px] text-night-muted uppercase">Due</p>
                <p className="font-bold text-sky-200 tabular">{money(t.bill.outstanding)}</p>
              </div>
              <p className="col-span-3 mt-1 flex items-center justify-center gap-1.5 text-xs text-night-muted">
                <ReceiptText className="size-3.5" /> Guests pay by UPI QR. Payment status updates only from the gateway.
              </p>
            </div>
          )}

          {t.orders.length === 0 && <p className="py-6 text-center text-sm text-night-muted">No orders yet.</p>}
          {t.orders.map((o) => (
            <div key={o.id} className="rounded-2xl border border-night-line p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-sm font-bold">
                  #{o.number} <span className="font-normal text-night-muted">· {o.placedBy.name} · {timeOfDay(o.createdAt)}</span>
                </p>
                <StatusPill status={o.status} delayed={o.delayed} />
              </div>
              <TicketLines order={o} />
              <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-night-muted">
                {o.acceptedBy && <span>Accepted: {o.acceptedBy.name}</span>}
                {o.markedReadyBy && <span>Ready: {o.markedReadyBy.name}</span>}
                {o.servedBy && <span>Served: {o.servedBy.name}</span>}
                {o.rejectReason && <span className="text-rose-300">Rejected: {o.rejectReason}</span>}
              </p>
            </div>
          ))}
          {footer?.(t)}
        </div>
      )}
    </Sheet>
  );
}
