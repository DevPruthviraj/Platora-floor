"use client";

import { CheckCircle2, FlaskConical, Loader2, ShieldCheck, Smartphone, XCircle } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { api, errorMessage } from "@/lib/api/client";
import type { Payment } from "@/lib/types";
import { money } from "@/lib/utils";
import { useNow } from "@/lib/use-now";
import { useGuest } from "./guest-context";

/**
 * Shows the gateway-generated dynamic UPI QR for one payment attempt.
 * The page NEVER marks anything paid itself — it waits for the server, which only
 * trusts the gateway's verified webhook.
 */
export function PaySheet({ payment, onClose }: { payment: Payment | null; onClose: () => void }) {
  return (
    <Sheet open={!!payment} onClose={onClose} title={payment ? `Pay ${money(payment.amount)}` : ""} description="Scan with any UPI app — GPay, PhonePe, Paytm, BHIM">
      {payment && <PayBody payment={payment} onClose={onClose} />}
    </Sheet>
  );
}

function PayBody({ payment, onClose }: { payment: Payment; onClose: () => void }) {
  const { view, auth, refresh, resolved } = useGuest();
  const now = useNow(1000);
  const [busy, setBusy] = useState<"SUCCESS" | "FAILED" | "cancel" | null>(null);
  const secsLeft = Math.max(0, Math.floor((new Date(payment.expiresAt).getTime() - now) / 1000));

  async function simulate(result: "SUCCESS" | "FAILED") {
    setBusy(result);
    try {
      await api(`/api/dev/payments/${payment.id}/simulate`, { body: { result }, guest: auth });
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function cancel() {
    setBusy("cancel");
    try {
      await api(`/api/guest/payments/${payment.id}/cancel`, { method: "POST", guest: auth });
      await refresh();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  if (payment.status === "SUCCESS") {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <div className="grid size-20 place-items-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="size-10" />
        </div>
        <p className="mt-4 text-xl font-bold">Payment received</p>
        <p className="mt-1 text-sm text-ink-3">
          {money(payment.amount)} · Ref {payment.reference}
        </p>
        <Button className="mt-6 w-full" size="lg" onClick={onClose}>
          Done
        </Button>
      </div>
    );
  }

  if (payment.status === "FAILED" || payment.status === "EXPIRED") {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <div className="grid size-20 place-items-center rounded-full bg-rose-100 text-rose-600">
          <XCircle className="size-10" />
        </div>
        <p className="mt-4 text-xl font-bold">{payment.status === "FAILED" ? "Payment failed" : "QR expired"}</p>
        <p className="mt-1 max-w-xs text-sm text-ink-3">No money was taken. If your bank debited you, it will be refunded automatically by your bank.</p>
        <Button className="mt-6 w-full" size="lg" onClick={onClose}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      <div className="rounded-[28px] bg-white p-4 shadow-card ring-1 ring-line">
        <QRCodeSVG
          value={payment.upiUri}
          size={224}
          level="M"
          marginSize={0}
          imageSettings={resolved ? { src: resolved.brand.logoUrl, height: 40, width: 40, excavate: true } : undefined}
        />
      </div>
      <p className="mt-4 flex items-center gap-2 text-sm text-ink-2">
        <Loader2 className="size-4 animate-spin text-brand" /> Waiting for payment confirmation…
      </p>
      <p className="mt-1 text-xs text-ink-3 tabular">
        QR expires in {Math.floor(secsLeft / 60)}:{String(secsLeft % 60).padStart(2, "0")} · Ref {payment.reference}
      </p>

      <a
        href={payment.upiUri}
        className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-brand-ink sm:hidden"
      >
        <Smartphone className="size-4" /> Open UPI app
      </a>

      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-ink-3">
        <ShieldCheck className="size-3.5 text-brand" /> Paid directly to {resolved?.brand.name}. We never see your UPI PIN.
      </p>

      {view?.sandboxPayments && (
        <div className="mt-5 w-full rounded-2xl border border-dashed border-saffron-400 bg-saffron-50 p-4">
          <p className="flex items-center gap-2 text-xs font-bold tracking-wide text-saffron-700 uppercase">
            <FlaskConical className="size-4" /> Sandbox mode
          </p>
          <p className="mt-1 text-xs text-ink-2">No real gateway is connected yet. Simulate the gateway&apos;s verified webhook:</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button size="sm" variant="brand" loading={busy === "SUCCESS"} disabled={!!busy} onClick={() => simulate("SUCCESS")}>
              Payment succeeds
            </Button>
            <Button size="sm" variant="outline" loading={busy === "FAILED"} disabled={!!busy} onClick={() => simulate("FAILED")}>
              Payment fails
            </Button>
          </div>
        </div>
      )}

      <Button variant="ghost" className="mt-3" loading={busy === "cancel"} disabled={!!busy} onClick={cancel}>
        Cancel this payment
      </Button>
    </div>
  );
}
