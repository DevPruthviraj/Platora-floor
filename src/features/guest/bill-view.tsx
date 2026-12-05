"use client";

import { Check, CheckCircle2, Divide, Info, ListChecks, PenLine, ReceiptText, Star, Wallet } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/brand/brand-theme";
import { Button } from "@/components/ui/button";
import { Avatar, Stepper } from "@/components/ui/misc";
import { api, errorMessage } from "@/lib/api/client";
import type { Bill, Payment, SplitMode } from "@/lib/types";
import { cn, money, timeOfDay } from "@/lib/utils";
import { useGuest } from "./guest-context";
import { PaySheet } from "./pay-sheet";

export function BillView() {
  const { view } = useGuest();
  if (!view) return null;
  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 lg:px-8">
      {view.session.status === "ACTIVE" && <BeforeBill />}
      {view.session.status === "BILL_REQUESTED" && view.bill && <OpenBill bill={view.bill} />}
      {(view.session.status === "SETTLED" || view.session.status === "CLOSED") && view.bill && <Receipt bill={view.bill} />}
    </div>
  );
}

// ------------------------------------------------------------------ before the bill

function BeforeBill() {
  const { view, auth, refresh, token } = useGuest();
  const [busy, setBusy] = useState(false);
  if (!view) return null;
  const billable = view.orders.filter((o) => ["ACCEPTED", "PREPARING", "READY", "SERVED"].includes(o.status));
  const running = billable.reduce((s, o) => s + o.subtotal, 0);

  async function request() {
    setBusy(true);
    try {
      await api("/api/guest/bill", { body: { action: "request" }, guest: auth });
      await refresh();
      toast.success("Bill ready", { description: "Choose how you'd like to pay." });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-display text-[28px] font-semibold">Bill</h1>
      <p className="text-sm text-ink-3">One bill for the whole table. Pay together, split equally, or pay for your own dishes.</p>

      <div className="mt-6 rounded-[28px] bg-brand p-6 text-brand-ink shadow-float">
        <p className="text-sm text-white/70">Running total (before GST)</p>
        <p className="mt-1 font-display text-4xl font-semibold tabular">{money(running)}</p>
        <p className="mt-1 text-sm text-white/70">
          {billable.length} order{billable.length === 1 ? "" : "s"} · {view.session.participants.length} guest
          {view.session.participants.length === 1 ? "" : "s"} at {view.table.name}
        </p>
        <div className="mt-4 flex -space-x-2">
          {view.session.participants.map((p) => (
            <Avatar key={p.id} name={p.name} className="size-8 ring-2 ring-brand" />
          ))}
        </div>
      </div>

      {!view.canRequestBill.ok && (
        <p className="mt-4 flex items-start gap-2 rounded-2xl bg-surface-2 px-4 py-3 text-sm text-ink-2">
          <Info className="mt-0.5 size-4 shrink-0" /> {view.canRequestBill.reason}
        </p>
      )}

      <Button size="xl" className="mt-5 w-full" disabled={!view.canRequestBill.ok} loading={busy} onClick={request}>
        <ReceiptText className="size-5" /> Request the bill
      </Button>
      <p className="mt-3 text-center text-xs text-ink-3">
        Requesting the bill pauses new orders. Changed your mind? You can go back to ordering until someone pays.
      </p>
      {billable.length === 0 && (
        <Link href={`/t/${token}`} className="mt-6 block text-center text-sm font-semibold text-brand">
          Browse the menu →
        </Link>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ open bill + split

function BillCard({ bill, highlightMine }: { bill: Bill; highlightMine?: string }) {
  const { resolved } = useGuest();
  const byPerson = useMemo(() => {
    const m = new Map<string, typeof bill.lines>();
    for (const l of bill.lines) m.set(l.orderedBy, [...(m.get(l.orderedBy) ?? []), l]);
    return [...m.entries()];
  }, [bill]);
  if (!resolved) return null;
  const pct = resolved.brand.taxes;

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-line bg-surface shadow-card">
      <div className="flex items-center gap-3 border-b border-dashed border-line p-5">
        <BrandLogo brand={resolved.brand} className="size-11 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg leading-tight font-semibold">{resolved.brand.name}</p>
          <p className="text-xs text-ink-3">
            Bill {bill.number} · GSTIN {resolved.brand.gstin}
          </p>
        </div>
      </div>

      <div className="space-y-4 p-5">
        {byPerson.map(([person, lines]) => (
          <div key={person}>
            <p className="mb-1.5 flex items-center gap-2 text-xs font-bold text-ink-3">
              <Avatar name={person} className="size-5 text-[9px]" /> {person}
              {person === highlightMine && <span className="rounded bg-brand-soft px-1 text-[10px] text-brand-strong">You</span>}
            </p>
            <ul className="space-y-1">
              {lines.map((l) => (
                <li key={l.id} className="flex items-start justify-between gap-3 text-sm">
                  <span className="min-w-0">
                    {l.qty} × {l.name}
                    {l.detail && <span className="block text-xs text-ink-3">{l.detail}</span>}
                  </span>
                  <span className="flex items-center gap-1.5 tabular">
                    {l.paidByPaymentId && <Check className="size-3.5 text-emerald-600" aria-label="Paid" />}
                    {money(l.total)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <dl className="space-y-1.5 border-t border-dashed border-line p-5 text-sm">
        <Row label="Item total" value={money(bill.subtotal)} />
        <Row label={`CGST (${pct.cgstPct}%)`} value={money(bill.cgst)} />
        <Row label={`SGST (${pct.sgstPct}%)`} value={money(bill.sgst)} />
        {bill.roundOff !== 0 && <Row label="Round off" value={`${bill.roundOff > 0 ? "+" : "−"}${money(Math.abs(bill.roundOff))}`} />}
        <div className="flex items-center justify-between pt-2 text-base font-bold">
          <dt>Grand total</dt>
          <dd className="tabular">{money(bill.total)}</dd>
        </div>
      </dl>

      {/* perforation */}
      <div className="absolute top-[76px] -left-3 size-6 rounded-full bg-canvas" aria-hidden />
      <div className="absolute top-[76px] -right-3 size-6 rounded-full bg-canvas" aria-hidden />
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-ink-2">
      <dt>{label}</dt>
      <dd className="tabular">{value}</dd>
    </div>
  );
}

const MODES: { id: SplitMode; label: string; hint: string; icon: typeof Wallet }[] = [
  { id: "FULL", label: "Pay full amount", hint: "Treat the table", icon: Wallet },
  { id: "EQUAL", label: "Split equally", hint: "Everyone pays the same", icon: Divide },
  { id: "ITEMS", label: "Pay for my items", hint: "Pick what you had", icon: ListChecks },
  { id: "CUSTOM", label: "Custom amount", hint: "Enter any amount", icon: PenLine },
];

function OpenBill({ bill }: { bill: Bill }) {
  const { view, auth, refresh, resolved } = useGuest();
  const me = view!.me;
  const [mode, setMode] = useState<SplitMode>("FULL");
  const [parts, setParts] = useState(Math.max(2, view!.session.participants.length));
  const reservedLines = new Set(view!.payments.filter((p) => p.status === "PENDING").flatMap((p) => p.lineIds ?? []));
  const unpaidLines = bill.lines.filter((l) => !l.paidByPaymentId && !reservedLines.has(l.id));
  const [picked, setPicked] = useState<Set<string>>(() => new Set(unpaidLines.filter((l) => l.orderedBy === me.name).map((l) => l.id)));
  const [custom, setCustom] = useState("");
  const [busy, setBusy] = useState(false);
  const [activePaymentId, setActivePaymentId] = useState<string | null>(null);

  const available = bill.outstanding - bill.reserved;
  const myPending = view!.payments.find((p) => p.status === "PENDING" && p.payer.participantId === me.id);
  const activePayment: Payment | undefined = view!.payments.find((p) => p.id === (activePaymentId ?? myPending?.id));

  const estimate = (() => {
    switch (mode) {
      case "FULL":
        return available;
      case "EQUAL":
        return Math.min(available, Math.ceil(bill.total / parts / 100) * 100);
      case "ITEMS": {
        const lines = unpaidLines.filter((l) => picked.has(l.id));
        if (!lines.length) return 0;
        if (lines.length === unpaidLines.length) return available;
        return Math.min(available, Math.round((lines.reduce((s, l) => s + l.total, 0) * bill.total) / bill.subtotal));
      }
      case "CUSTOM":
        return Math.round(Number(custom || 0) * 100);
    }
  })();
  const valid = estimate >= 100 && estimate <= available;

  async function pay() {
    setBusy(true);
    try {
      const p = await api<Payment>("/api/guest/payments", {
        body: { mode, parts, lineIds: [...picked], amount: mode === "CUSTOM" ? estimate : undefined },
        guest: auth,
      });
      setActivePaymentId(p.id);
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function reopen() {
    try {
      await api("/api/guest/bill", { body: { action: "reopen" }, guest: auth });
      await refresh();
      toast.success("Back to ordering");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  const paidPct = bill.total ? Math.round((bill.paid / bill.total) * 100) : 0;
  const payments = view!.payments.filter((p) => p.status === "SUCCESS" || p.status === "PENDING");

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
      <div>
        <h1 className="font-display text-[28px] font-semibold">Your bill</h1>
        <p className="mb-5 text-sm text-ink-3">Requested {view!.session.billRequestedAt ? `at ${timeOfDay(view!.session.billRequestedAt)}` : ""}</p>
        <BillCard bill={bill} highlightMine={me.name} />
        {payments.length === 0 && (
          <button onClick={reopen} className="mt-4 text-sm font-semibold text-brand underline-offset-4 hover:underline">
            Forgot something? Go back to ordering
          </button>
        )}
      </div>

      <div className="space-y-4 lg:sticky lg:top-24">
        {/* Paid progress */}
        <div className="rounded-[28px] bg-brand p-5 text-brand-ink shadow-float">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-sm text-white/70">Left to pay</p>
              <p className="font-display text-4xl font-semibold tabular">{money(bill.outstanding)}</p>
            </div>
            <p className="text-right text-sm text-white/70">
              of {money(bill.total)}
              <br />
              <span className="font-semibold text-white">{money(bill.paid)} paid</span>
            </p>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/15">
            <motion.div className="h-full rounded-full bg-accent" initial={false} animate={{ width: `${paidPct}%` }} />
          </div>
          {payments.length > 0 && (
            <ul className="mt-4 space-y-2">
              {payments.map((p) => (
                <li key={p.id} className="flex items-center gap-2 text-sm">
                  <Avatar name={p.payer.name} className="size-6 text-[9px] ring-1 ring-white/30" />
                  <span className="flex-1">{p.payer.participantId === me.id ? "You" : p.payer.name}</span>
                  <span className="tabular">{money(p.amount)}</span>
                  <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-bold", p.status === "SUCCESS" ? "bg-emerald-400/20 text-emerald-100" : "bg-white/15 text-white")}>
                    {p.status === "SUCCESS" ? "Paid" : "Paying…"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {available > 0 ? (
          <div className="rounded-[28px] border border-line bg-surface p-5 shadow-card">
            <h2 className="font-bold">How would you like to pay?</h2>
            <div className="mt-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Payment split">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  role="radio"
                  aria-checked={mode === m.id}
                  onClick={() => setMode(m.id)}
                  className={cn(
                    "flex flex-col items-start gap-2 rounded-2xl border p-3 text-left transition-all",
                    mode === m.id ? "border-brand bg-brand-soft/50 ring-2 ring-brand/20" : "border-line hover:bg-surface-2",
                  )}
                >
                  <m.icon className={cn("size-5", mode === m.id ? "text-brand" : "text-ink-3")} />
                  <span>
                    <span className="block text-sm font-bold">{m.label}</span>
                    <span className="block text-[11px] text-ink-3">{m.hint}</span>
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-4">
              {mode === "EQUAL" && (
                <div className="flex items-center justify-between rounded-2xl bg-surface-2 p-3">
                  <span className="text-sm font-semibold">Split between</span>
                  <div className="flex items-center gap-3">
                    <Stepper size="sm" qty={parts} max={20} onChange={(q) => setParts(Math.max(2, q))} />
                    <span className="text-sm text-ink-3">people</span>
                  </div>
                </div>
              )}
              {mode === "ITEMS" && (
                <ul className="max-h-64 space-y-1 overflow-y-auto rounded-2xl bg-surface-2 p-2">
                  {unpaidLines.length === 0 && <li className="p-3 text-sm text-ink-3">All items are paid or being paid.</li>}
                  {unpaidLines.map((l) => {
                    const on = picked.has(l.id);
                    return (
                      <li key={l.id}>
                        <label className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-surface">
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() =>
                              setPicked((prev) => {
                                const n = new Set(prev);
                                if (n.has(l.id)) n.delete(l.id);
                                else n.add(l.id);
                                return n;
                              })
                            }
                            className="size-4.5 accent-[var(--brand)]"
                          />
                          <span className="min-w-0 flex-1 text-sm">
                            {l.qty} × {l.name}
                            <span className="block text-[11px] text-ink-3">{l.orderedBy}</span>
                          </span>
                          <span className="text-sm tabular">{money(l.total)}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
              {mode === "CUSTOM" && (
                <label className="flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15">
                  <span className="text-lg font-bold text-ink-3">₹</span>
                  <input
                    inputMode="decimal"
                    value={custom}
                    onChange={(e) => setCustom(e.target.value.replace(/[^\d.]/g, "").replace(/(\.\d{0,2}).*/, "$1"))}
                    placeholder={(available / 100).toFixed(0)}
                    aria-label="Amount in rupees"
                    className="h-14 w-full bg-transparent text-xl font-bold outline-none tabular"
                  />
                </label>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-ink-3">{mode === "ITEMS" ? "Your share incl. GST" : "You pay"}</span>
              <span className="text-lg font-bold tabular">{money(Math.max(0, estimate))}</span>
            </div>
            {mode === "CUSTOM" && estimate > available && <p className="mt-1 text-xs text-rose-600">Maximum is {money(available)}.</p>}
            <Button size="xl" className="mt-3 w-full" disabled={!valid || !!myPending} loading={busy} onClick={pay}>
              Pay {money(Math.max(0, estimate))} with UPI
            </Button>
            {myPending && (
              <button onClick={() => setActivePaymentId(myPending.id)} className="mt-2 w-full text-sm font-semibold text-brand">
                Resume your pending payment →
              </button>
            )}
            <p className="mt-3 text-center text-[11px] text-ink-3">Payments go directly to {resolved?.brand.name}. Secured by UPI.</p>
          </div>
        ) : (
          <div className="rounded-[28px] border border-line bg-surface p-5 text-sm text-ink-2 shadow-card">
            A payment for the remaining amount is in progress. This page updates automatically.
          </div>
        )}
      </div>

      <PaySheet payment={activePayment ?? null} onClose={() => setActivePaymentId(null)} />
    </div>
  );
}

// ------------------------------------------------------------------ receipt

function Receipt({ bill }: { bill: Bill }) {
  const { view, auth, leave } = useGuest();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [sent, setSent] = useState(false);
  const closed = view?.session.status === "CLOSED";

  async function sendFeedback() {
    try {
      await api("/api/guest/feedback", { body: { rating, comment }, guest: auth });
      setSent(true);
      toast.success("Thanks for the feedback!");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center py-6 text-center">
        <div className="grid size-20 place-items-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="size-10" />
        </div>
        <h1 className="mt-4 font-display text-3xl font-semibold">All paid. Thank you!</h1>
        <p className="mt-1 text-sm text-ink-3">
          {money(bill.total)} received · {closed ? "Your table is all set." : "We'll clear the table once everything is served."}
        </p>
      </motion.div>

      <BillCard bill={bill} />

      <div className="mt-6 rounded-[28px] border border-line bg-surface p-5 shadow-card">
        {sent ? (
          <p className="text-center text-sm font-semibold text-brand">Thanks — we read every note. See you again soon!</p>
        ) : (
          <>
            <h2 className="font-bold">How was everything?</h2>
            <div className="mt-3 flex gap-2" role="radiogroup" aria-label="Rating">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)}>
                  <Star className={cn("size-9 transition-colors", n <= rating ? "fill-accent text-accent" : "text-line")} />
                </button>
              ))}
            </div>
            {rating > 0 && (
              <>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Anything we should know? (optional)"
                  className="mt-3 w-full resize-none rounded-2xl border border-line bg-surface px-4 py-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/15"
                />
                <Button className="mt-2 w-full" onClick={sendFeedback}>
                  Send feedback
                </Button>
              </>
            )}
          </>
        )}
      </div>

      {closed && (
        <Button variant="outline" size="lg" className="mt-4 w-full" onClick={leave}>
          Start a new visit
        </Button>
      )}
    </div>
  );
}
