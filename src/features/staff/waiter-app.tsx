"use client";

import { BellRing, CheckCircle2, ClipboardList, Hand, LayoutGrid, ReceiptText, UtensilsCrossed } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Order, ServiceRequest, ServiceRequestType } from "@/lib/types";
import { useNow } from "@/lib/use-now";
import { cn, minutesSince, money } from "@/lib/utils";
import { EmptyLane, SharedBadge, TicketLines } from "./shared";
import { useStaff } from "./staff-context";
import { TableSheet, TableTile } from "./tables";

const REQUEST_LABEL: Record<ServiceRequestType, string> = {
  CALL_WAITER: "Wants a server",
  WATER: "Water",
  CUTLERY: "Cutlery",
  NAPKINS: "Napkins",
  ISSUE: "Reported an issue",
};

type Tab = "tasks" | "tables";

export function WaiterApp() {
  const { board } = useStaff();
  const now = useNow(5000);
  const [tab, setTab] = useState<Tab>("tasks");
  const [openTable, setOpenTable] = useState<string | null>(null);

  const ready = useMemo(() => (board?.orders ?? []).filter((o) => o.status === "READY").sort((a, b) => a.updatedAt.localeCompare(b.updatedAt)), [board?.orders]);
  const requests = useMemo(() => (board?.serviceRequests ?? []).filter((r) => r.status !== "DONE"), [board?.serviceRequests]);
  const bills = useMemo(() => (board?.tables ?? []).filter((t) => t.state === "BILL_REQUESTED" || t.state === "PAYMENT_PENDING"), [board?.tables]);
  if (!board) return null;
  const taskCount = ready.length + requests.length;
  const table = board.tables.find((t) => t.table.id === openTable) ?? null;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-4 lg:px-6 lg:py-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="flex items-center gap-2 text-lg font-bold">
          <ClipboardList className="size-5 text-saffron-300" /> Service
        </h1>
        <div className="ml-auto grid grid-cols-2 gap-1 rounded-2xl bg-night-2 p-1" role="tablist">
          {(
            [
              { id: "tasks", label: "Tasks", icon: BellRing, count: taskCount },
              { id: "tables", label: "Tables", icon: LayoutGrid, count: board.stats.activeTables },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn("flex h-9 items-center gap-2 rounded-xl px-4 text-sm font-semibold", tab === t.id ? "bg-night-3 text-night-text" : "text-night-muted")}
            >
              <t.icon className="size-4" /> {t.label}
              <span className={cn("rounded-md px-1.5 text-xs tabular", t.id === "tasks" && t.count ? "bg-saffron-400 text-[#3b1d06]" : "bg-night-1")}>{t.count}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === "tasks" ? (
        <div className="mt-5 grid gap-6 lg:grid-cols-3">
          <Column title="Ready to serve" icon={UtensilsCrossed} count={ready.length} accent="text-emerald-300">
            <AnimatePresence initial={false}>
              {ready.map((o) => (
                <ServeCard key={o.id} order={o} now={now} />
              ))}
            </AnimatePresence>
            {!ready.length && <EmptyLane icon={CheckCircle2} text="All food is out. ðŸ‘Œ" />}
          </Column>
          <Column title="Guest requests" icon={Hand} count={requests.length} accent="text-saffron-300">
            <AnimatePresence initial={false}>
              {requests.map((r) => (
                <RequestCard key={r.id} req={r} now={now} meId={board.me.id} />
              ))}
            </AnimatePresence>
            {!requests.length && <EmptyLane icon={Hand} text="No one is waving for you." />}
          </Column>
          <Column title="Bills open" icon={ReceiptText} count={bills.length} accent="text-sky-300">
            {bills.map((t) => (
              <button
                key={t.table.id}
                onClick={() => setOpenTable(t.table.id)}
                className="flex w-full items-center gap-3 rounded-3xl border border-sky-400/30 bg-sky-400/[0.06] p-4 text-left hover:bg-sky-400/10"
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-night-3 text-lg font-extrabold">{t.table.label}</span>
                <span className="flex-1">
                  <span className="block text-sm font-bold">{t.state === "PAYMENT_PENDING" ? "Guest is paying now" : "Bill requested"}</span>
                  <span className="block text-xs text-night-muted">{t.bill ? `${money(t.bill.outstanding)} due of ${money(t.bill.total)}` : "Calculatingâ€¦"}</span>
                </span>
              </button>
            ))}
            {!bills.length && <EmptyLane icon={ReceiptText} text="No bills waiting." />}
          </Column>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {board.tables.map((t) => (
            <TableTile key={t.table.id} t={t} now={now} onOpen={() => setOpenTable(t.table.id)} />
          ))}
        </div>
      )}

      <TableSheet t={table} onClose={() => setOpenTable(null)} />
    </div>
  );
}

function Column({ title, icon: Icon, count, accent, children }: { title: string; icon: typeof Hand; count: number; accent: string; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <div className="mb-3 flex items-center gap-2">
        <Icon className={cn("size-4.5", accent)} />
        <h2 className="font-bold">{title}</h2>
        <span className="rounded-lg bg-night-2 px-2 py-0.5 text-xs font-bold tabular">{count}</span>
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function ServeCard({ order, now }: { order: Order; now: number }) {
  const { orderAction } = useStaff();
  const [busy, setBusy] = useState(false);
  const readyAt = order.timeline.find((t) => t.status === "READY")?.at ?? order.updatedAt;
  const waiting = minutesSince(readyAt, now);
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 40 }}
      className={cn("rounded-3xl border bg-night-1 p-4", waiting >= 4 ? "border-rose-500/40" : "border-emerald-400/30")}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-emerald-500/15 text-lg font-extrabold text-emerald-200">{order.tableLabel}</span>
          <div>
            <p className="flex items-center gap-2 text-sm font-bold">
              #{order.number} {order.mode === "SHARED" && <SharedBadge />}
            </p>
            <p className="text-xs text-night-muted">for {order.placedBy.name}</p>
          </div>
        </div>
        <span className={cn("text-xs font-bold", waiting >= 4 ? "text-rose-300" : "text-emerald-300")}>{waiting ? `${waiting}m at pass` : "just now"}</span>
      </div>
      <div className="mt-3">
        <TicketLines order={order} />
      </div>
      <Button
        size="lg"
        className="mt-4 w-full bg-emerald-600 text-white hover:bg-emerald-500"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          if (await orderAction(order.id, { action: "serve" })) toast.success(`#${order.number} served at ${order.tableLabel}`);
          setBusy(false);
        }}
      >
        <CheckCircle2 className="size-4" /> Mark served
      </Button>
    </motion.article>
  );
}

function RequestCard({ req, now, meId }: { req: ServiceRequest; now: number; meId: string }) {
  const { requestAction } = useStaff();
  const [busy, setBusy] = useState<"ack" | "done" | null>(null);
  const mins = minutesSince(req.createdAt, now);
  const mine = req.acknowledgedBy?.id === meId;
  async function act(a: "ack" | "done") {
    setBusy(a);
    await requestAction(req.id, a);
    setBusy(null);
  }
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 40 }}
      className={cn(
        "rounded-3xl border bg-night-1 p-4",
        req.type === "ISSUE" ? "border-rose-500/40" : req.status === "OPEN" ? "border-saffron-400/40" : "border-night-line",
      )}
    >
      <div className="flex items-center gap-3">
        <span className={cn("grid size-12 place-items-center rounded-2xl text-lg font-extrabold", req.type === "ISSUE" ? "bg-rose-500/15 text-rose-200" : "bg-saffron-400/15 text-saffron-200")}>
          {req.tableLabel}
        </span>
        <div className="flex-1">
          <p className="text-sm font-bold">{REQUEST_LABEL[req.type]}</p>
          <p className="text-xs text-night-muted">
            {req.raisedBy} Â· {mins ? `${mins}m ago` : "just now"}
            {req.acknowledgedBy && ` Â· ${mine ? "You're" : `${req.acknowledgedBy.name} is`} on it`}
          </p>
        </div>
      </div>
      {req.note && <p className="mt-3 rounded-xl bg-night-2 px-3 py-2 text-sm">â€œ{req.note}â€</p>}
      <div className="mt-4 flex gap-2">
        {req.status === "OPEN" && (
          <Button variant="night" className="flex-1" loading={busy === "ack"} onClick={() => act("ack")}>
            I&apos;m on it
          </Button>
        )}
        <Button className="flex-1" loading={busy === "done"} onClick={() => act("done")}>
          <CheckCircle2 className="size-4" /> Done
        </Button>
      </div>
    </motion.article>
  );
}
