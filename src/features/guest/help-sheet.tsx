"use client";

import { AlertTriangle, CheckCircle2, Droplets, Hand, Loader2, Sparkle, UtensilsCrossed } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Sheet } from "@/components/ui/sheet";
import { api, errorMessage } from "@/lib/api/client";
import type { ServiceRequestType } from "@/lib/types";
import { cn, minutesSince } from "@/lib/utils";
import { useGuest } from "./guest-context";

const OPTIONS: { type: ServiceRequestType; label: string; hint: string; icon: typeof Hand }[] = [
  { type: "CALL_WAITER", label: "Call server", hint: "Someone will come over", icon: Hand },
  { type: "WATER", label: "Water", hint: "Refill for the table", icon: Droplets },
  { type: "CUTLERY", label: "Cutlery", hint: "Spoons, forks, plates", icon: UtensilsCrossed },
  { type: "NAPKINS", label: "Napkins", hint: "Tissues & wet wipes", icon: Sparkle },
  { type: "ISSUE", label: "Report an issue", hint: "Something isn't right", icon: AlertTriangle },
];

export function HelpSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { view, auth, refresh } = useGuest();
  const [busy, setBusy] = useState<ServiceRequestType | null>(null);
  const [issueOpen, setIssueOpen] = useState(false);
  const [note, setNote] = useState("");
  if (!view) return null;
  const open_ = view.serviceRequests.filter((r) => r.status !== "DONE");

  async function send(type: ServiceRequestType, extra?: string) {
    setBusy(type);
    try {
      await api("/api/guest/service-requests", { body: { type, note: extra }, guest: auth });
      await refresh();
      toast.success("Request sent", { description: "Your server has been notified." });
      setIssueOpen(false);
      setNote("");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Need anything?" description={`We'll notify the team serving ${view.table.name}.`}>
      {open_.length > 0 && (
        <ul className="mb-4 space-y-2">
          {open_.map((r) => {
            const opt = OPTIONS.find((o) => o.type === r.type)!;
            return (
              <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-brand-soft/60 px-4 py-3 text-sm">
                {r.status === "ACKNOWLEDGED" ? (
                  <CheckCircle2 className="size-5 text-brand" />
                ) : (
                  <Loader2 className="size-5 animate-spin text-brand" />
                )}
                <div className="flex-1">
                  <p className="font-semibold text-brand-strong">{opt.label}</p>
                  <p className="text-xs text-ink-2">
                    {r.status === "ACKNOWLEDGED" ? `${r.acknowledgedBy?.name ?? "Your server"} is on the way` : `Sent ${minutesSince(r.createdAt) || "<1"} min ago`}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="grid grid-cols-2 gap-3">
        {OPTIONS.map((o) => {
          const pending = open_.some((r) => r.type === o.type);
          return (
            <button
              key={o.type}
              disabled={busy !== null || pending}
              onClick={() => (o.type === "ISSUE" ? setIssueOpen(true) : send(o.type))}
              className={cn(
                "flex flex-col items-start gap-3 rounded-3xl border border-line bg-surface p-4 text-left transition-all hover:border-brand/40 hover:bg-brand-soft/30 active:scale-[0.98] disabled:opacity-60",
                o.type === "ISSUE" && "col-span-2 flex-row items-center",
              )}
            >
              <span className={cn("grid size-11 place-items-center rounded-2xl", o.type === "ISSUE" ? "bg-rose-100 text-rose-700" : "bg-brand-soft text-brand-strong")}>
                {busy === o.type ? <Loader2 className="size-5 animate-spin" /> : <o.icon className="size-5" />}
              </span>
              <span>
                <span className="block text-sm font-bold">{o.label}</span>
                <span className="block text-xs text-ink-3">{pending ? "Requested" : o.hint}</span>
              </span>
            </button>
          );
        })}
      </div>

      {issueOpen && (
        <div className="mt-4 rounded-3xl border border-rose-200 bg-rose-50 p-4">
          <label htmlFor="issue" className="text-sm font-semibold text-rose-900">
            Tell us what happened
          </label>
          <textarea
            id="issue"
            rows={3}
            maxLength={140}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. My dish is cold"
            className="mt-2 w-full resize-none rounded-2xl border border-rose-200 bg-white px-3 py-2 text-sm outline-none focus:ring-4 focus:ring-rose-200"
          />
          <button
            onClick={() => send("ISSUE", note)}
            disabled={busy !== null}
            className="mt-2 h-11 w-full rounded-2xl bg-rose-600 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            Send to manager
          </button>
        </div>
      )}
    </Sheet>
  );
}
