"use client";

import { AlertCircle, Check, ChefHat, Clock, ReceiptText, Users, UtensilsCrossed } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DietMark } from "@/components/ui/misc";
import { api, errorMessage } from "@/lib/api/client";
import { GUEST_STEPS, ORDER_STATUS } from "@/lib/status";
import type { Order } from "@/lib/types";
import { cn, money, timeOfDay } from "@/lib/utils";
import { useNow } from "@/lib/use-now";
import { useGuest } from "./guest-context";

export function OrdersView() {
  const { view, token } = useGuest();
  const now = useNow(10_000);
  if (!view) return null;
  const live = view.orders.filter((o) => ["PLACED", "ACCEPTED", "PREPARING", "READY"].includes(o.status));
  const done = view.orders.filter((o) => !live.includes(o));

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 lg:px-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[28px] leading-tight font-semibold">Orders</h1>
          <p className="text-sm text-ink-3">
            Everything ordered at {view.table.name} — updates live.
          </p>
        </div>
        {view.canOrder && (
          <Link href={`/t/${token}`}>
            <Button variant="soft" size="sm">
              <UtensilsCrossed className="size-4" /> Order more
            </Button>
          </Link>
        )}
      </div>

      {!view.orders.length && (
        <div className="mt-10 flex flex-col items-center rounded-[28px] border border-dashed border-line bg-surface px-6 py-14 text-center">
          <div className="grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
            <ChefHat className="size-6" />
          </div>
          <p className="mt-4 font-semibold">No orders yet</p>
          <p className="mt-1 max-w-xs text-sm text-ink-3">Pick something from the menu — you&apos;ll be able to follow it from the kitchen to your table.</p>
          <Link href={`/t/${token}`} className="mt-5">
            <Button>Browse the menu</Button>
          </Link>
        </div>
      )}

      {live.length > 0 && (
        <section className="mt-6 space-y-4" aria-label="In progress">
          {live.map((o) => (
            <OrderCard key={o.id} order={o} mine={o.placedBy.participantId === view.me.id} now={now} />
          ))}
        </section>
      )}

      {done.length > 0 && (
        <section className="mt-8" aria-label="Completed">
          <h2 className="mb-3 text-xs font-bold tracking-[0.14em] text-ink-3 uppercase">Earlier</h2>
          <div className="space-y-3">
            {done.map((o) => (
              <OrderCard key={o.id} order={o} mine={o.placedBy.participantId === view.me.id} now={now} compact />
            ))}
          </div>
        </section>
      )}

      {view.orders.length > 0 && view.session.status === "ACTIVE" && (
        <Link
          href={`/t/${token}/bill`}
          className="mt-8 flex items-center gap-3 rounded-3xl border border-line bg-surface p-4 shadow-card transition-colors hover:bg-surface-2"
        >
          <span className="grid size-11 place-items-center rounded-2xl bg-saffron-100 text-saffron-700">
            <ReceiptText className="size-5" />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-bold">Done eating?</span>
            <span className="block text-xs text-ink-3">Request the bill and pay together or split it.</span>
          </span>
          <span className="text-sm font-bold text-brand">View bill</span>
        </Link>
      )}
    </div>
  );
}

function OrderCard({ order, mine, now, compact }: { order: Order; mine: boolean; now: number; compact?: boolean }) {
  const { auth, refresh } = useGuest();
  const [busy, setBusy] = useState(false);
  const meta = ORDER_STATUS[order.status];
  const stepIndex = GUEST_STEPS.findIndex((s) => s.status === order.status);
  const failed = order.status === "REJECTED" || order.status === "CANCELLED";
  const minsLeft = order.readyBy ? Math.ceil((new Date(order.readyBy).getTime() - now) / 60000) : null;

  async function cancel() {
    setBusy(true);
    try {
      await api(`/api/guest/orders/${order.id}/cancel`, { method: "POST", guest: auth });
      await refresh();
      toast.success(`Order #${order.number} cancelled`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("overflow-hidden rounded-[28px] border border-line bg-surface shadow-card", compact && "opacity-90")}
    >
      <div className="flex items-start justify-between gap-3 p-4 pb-0 sm:p-5 sm:pb-0">
        <div>
          <p className="flex items-center gap-2 text-[15px] font-bold">
            Order #{order.number}
            {order.mode === "SHARED" && (
              <span className="inline-flex items-center gap-1 rounded-md bg-brand-soft px-1.5 py-0.5 text-[11px] text-brand-strong">
                <Users className="size-3" /> Table order
              </span>
            )}
          </p>
          <p className="mt-0.5 text-xs text-ink-3">
            {mine ? "You" : order.placedBy.name} · {timeOfDay(order.createdAt)} · {money(order.subtotal)}
          </p>
        </div>
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold", meta.light)}>
          <span className={cn("size-1.5 rounded-full", meta.dot, !failed && !compact && "animate-pulse")} />
          {meta.guest}
        </span>
      </div>

      {!compact && !failed && (
        <div className="px-4 pt-4 sm:px-5">
          {/* Progress tracker */}
          <ol className="flex items-center" aria-label="Order progress">
            {GUEST_STEPS.map((s, i) => {
              const reached = i <= stepIndex;
              const current = i === stepIndex;
              return (
                <li key={s.status} className="flex flex-1 items-center last:flex-none">
                  <div className="flex flex-col items-center gap-1">
                    <span
                      className={cn(
                        "grid size-7 place-items-center rounded-full text-[11px] font-bold transition-colors",
                        reached ? "bg-brand text-brand-ink" : "bg-surface-2 text-ink-3",
                        current && "animate-pulse-ring",
                      )}
                    >
                      {reached && !current ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                    </span>
                    <span className={cn("text-[10px] font-semibold", reached ? "text-ink" : "text-ink-3")}>{s.label}</span>
                  </div>
                  {i < GUEST_STEPS.length - 1 && (
                    <span className={cn("mx-1 mb-4 h-0.5 flex-1 rounded-full", i < stepIndex ? "bg-brand" : "bg-surface-2")} />
                  )}
                </li>
              );
            })}
          </ol>

          <div className="mt-3 flex items-center gap-2 rounded-2xl bg-surface-2 px-3.5 py-2.5 text-sm">
            <Clock className="size-4 text-ink-3" />
            {order.status === "PLACED" && <span>Waiting for the kitchen to confirm…</span>}
            {(order.status === "ACCEPTED" || order.status === "PREPARING") &&
              (minsLeft !== null && minsLeft > 0 ? (
                <span>
                  {order.delayed ? "Running a little late — " : ""}ready in about <b className="tabular">{minsLeft} min</b>
                </span>
              ) : (
                <span>Almost ready — finishing touches</span>
              ))}
            {order.status === "READY" && <span className="font-semibold text-emerald-700">Ready! Your server is bringing it over.</span>}
          </div>
        </div>
      )}

      {order.status === "REJECTED" && (
        <div className="mx-4 mt-4 flex gap-2 rounded-2xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 sm:mx-5">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>
            The kitchen couldn&apos;t prepare this order{order.rejectReason ? `: ${order.rejectReason}` : "."} You won&apos;t be charged for it.
          </span>
        </div>
      )}

      <ul className="space-y-1.5 p-4 sm:p-5">
        {order.lines.map((l) => (
          <li key={l.id} className="flex items-start gap-2.5 text-sm">
            <DietMark diet={l.diet} className="mt-0.5" />
            <span className="min-w-0 flex-1">
              <span className="font-semibold">{l.qty} × </span>
              {l.name}
              {(l.variantName || l.addons.length > 0) && (
                <span className="block text-xs text-ink-3">{[l.variantName, ...l.addons.map((a) => a.name)].filter(Boolean).join(" · ")}</span>
              )}
              {l.addedBy && order.mode === "SHARED" && <span className="block text-xs text-ink-3">for {l.addedBy}</span>}
            </span>
            <span className="text-ink-2 tabular">{money(l.lineTotal)}</span>
          </li>
        ))}
      </ul>

      {mine && order.status === "PLACED" && (
        <div className="border-t border-line px-4 py-3 sm:px-5">
          <Button variant="ghost" size="sm" loading={busy} onClick={cancel} className="text-rose-600 hover:bg-rose-50 hover:text-rose-700">
            Cancel order
          </Button>
        </div>
      )}
    </motion.article>
  );
}
