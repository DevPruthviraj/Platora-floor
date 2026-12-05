"use client";

import { Users } from "lucide-react";
import { DietMark } from "@/components/ui/misc";
import { ORDER_STATUS } from "@/lib/status";
import type { Order, OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function StatusPill({ status, delayed, className }: { status: OrderStatus; delayed?: boolean; className?: string }) {
  const m = ORDER_STATUS[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap", m.night, className)}>
      <span className={cn("size-1.5 rounded-full", m.dot)} />
      {m.label}
      {delayed && (status === "ACCEPTED" || status === "PREPARING") && <span className="text-rose-300">· late</span>}
    </span>
  );
}

export function TicketLines({ order, large }: { order: Order; large?: boolean }) {
  return (
    <ul className={cn("space-y-2", large && "space-y-2.5")}>
      {order.lines.map((l) => (
        <li key={l.id} className="flex gap-3">
          <span className={cn("grid shrink-0 place-items-center rounded-lg bg-night-3 font-mono font-bold text-saffron-200", large ? "h-8 min-w-8 px-1.5 text-base" : "h-6 min-w-6 px-1 text-xs")}>
            {l.qty}
          </span>
          <div className="min-w-0 flex-1">
            <p className={cn("flex items-center gap-2 leading-snug font-semibold", large ? "text-[15px]" : "text-sm")}>
              <DietMark diet={l.diet} className="size-3.5" />
              {l.name}
            </p>
            {(l.variantName || l.addons.length > 0) && (
              <p className="mt-0.5 text-xs text-night-muted">{[l.variantName, ...l.addons.map((a) => a.name)].filter(Boolean).join(" · ")}</p>
            )}
            {l.note && <p className="mt-1 rounded-md bg-saffron-400/10 px-2 py-1 text-xs font-medium text-saffron-200">“{l.note}”</p>}
            {order.mode === "SHARED" && l.addedBy && <p className="mt-0.5 text-[11px] text-night-muted">for {l.addedBy}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function SharedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-pine-500/15 px-1.5 py-0.5 text-[10px] font-bold text-pine-200">
      <Users className="size-3" /> TABLE
    </span>
  );
}

export function EmptyLane({ icon: Icon, text }: { icon: React.ComponentType<{ className?: string }>; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-night-line py-12 text-center text-sm text-night-muted">
      <Icon className="size-6 opacity-60" />
      {text}
    </div>
  );
}
