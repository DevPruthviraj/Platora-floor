"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ChefHat, Lock, ShoppingBag, Trash2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Avatar, DietMark, Stepper } from "@/components/ui/misc";
import { Sheet } from "@/components/ui/sheet";
import { api, ApiClientError, errorMessage, idempotencyKey } from "@/lib/api/client";
import type { Order, SharedCart } from "@/lib/types";
import { cn, money } from "@/lib/utils";
import { useGuest, type CartMode } from "./guest-context";
import { lineDetail, unitPrice } from "./pricing";

export function CartSheet() {
  const { cartOpen, setCartOpen } = useGuest();
  return (
    <Sheet open={cartOpen} onClose={() => setCartOpen(false)} title="Your order" description="Review before sending to the kitchen">
      <CartContents onDone={() => setCartOpen(false)} />
    </Sheet>
  );
}

/** Inline cart used in the desktop menu layout (Swiggy / Uber Eats web pattern). */
export function CartPanel() {
  return (
    <div className="rounded-[28px] border border-line bg-surface p-5 shadow-card">
      <h2 className="text-lg font-bold">Your order</h2>
      <p className="text-sm text-ink-3">Review before sending to the kitchen</p>
      <div className="mt-4">
        <CartContents />
      </div>
    </div>
  );
}

function ModeTabs({ mode, onChange, sharedCount }: { mode: CartMode; onChange: (m: CartMode) => void; sharedCount: number }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1" role="tablist" aria-label="Cart type">
      {(
        [
          { id: "mine", label: "Just me", icon: ShoppingBag },
          { id: "table", label: "Table cart", icon: Users },
        ] as const
      ).map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={mode === t.id}
          onClick={() => onChange(t.id)}
          className={cn(
            "flex h-10 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all",
            mode === t.id ? "bg-surface text-ink shadow-sm" : "text-ink-3 hover:text-ink-2",
          )}
        >
          <t.icon className="size-4" /> {t.label}
          {t.id === "table" && sharedCount > 0 && (
            <span className="grid min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] text-accent-ink">{sharedCount}</span>
          )}
        </button>
      ))}
    </div>
  );
}

function CartContents({ onDone }: { onDone?: () => void }) {
  const g = useGuest();
  const { view, cartMode, setCartMode } = g;
  if (!view) return null;
  const sharedCount = view.session.sharedCart.lines.reduce((s, l) => s + l.qty, 0);

  if (!view.canOrder) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <div className="grid size-12 place-items-center rounded-2xl bg-surface-2 text-ink-3">
          <Lock className="size-5" />
        </div>
        <p className="font-semibold">Ordering is paused</p>
        <p className="max-w-xs text-sm text-ink-3">The bill has been requested for this table. Open the Bill tab to go back to ordering.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ModeTabs mode={cartMode} onChange={setCartMode} sharedCount={sharedCount} />
      {cartMode === "mine" ? <PersonalCart onDone={onDone} /> : <TableCart cart={view.session.sharedCart} onDone={onDone} />}
    </div>
  );
}

function EmptyCart({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center">
      <div className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand-strong">
        <ChefHat className="size-5" />
      </div>
      <p className="text-sm text-ink-3">{text}</p>
    </div>
  );
}

function PersonalCart({ onDone }: { onDone?: () => void }) {
  const { cart, cartTotal, itemsById, setQty, clearCart, auth, token, refresh } = useGuest();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const keyRef = useRef<string | null>(null); // same key across retries → no duplicate orders

  if (!cart.length) return <EmptyCart text="Your cart is empty. Add something delicious from the menu." />;

  async function place() {
    setBusy(true);
    keyRef.current ??= idempotencyKey();
    try {
      const order = await api<Order>("/api/guest/orders", {
        body: { lines: cart.map(({ itemId, variantId, addonIds, qty, note }) => ({ itemId, variantId, addonIds, qty, note })) },
        guest: auth,
        idempotencyKey: keyRef.current,
      });
      keyRef.current = null;
      clearCart();
      await refresh();
      toast.success(`Order #${order.number} sent to the kitchen`, { description: "We'll show live updates on the Orders tab." });
      onDone?.();
      router.push(`/t/${token}/orders`);
    } catch (err) {
      if (err instanceof ApiClientError && err.status < 500) keyRef.current = null;
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <ul className="divide-y divide-line">
        {cart.map((l) => {
          const item = itemsById.get(l.itemId);
          if (!item) return null;
          const detail = lineDetail(item, l);
          return (
            <li key={l.key} className="flex items-start gap-3 py-3">
              <DietMark diet={item.diet} className="mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] leading-snug font-semibold">{item.name}</p>
                {detail && <p className="text-xs text-ink-3">{detail}</p>}
                {l.note && <p className="mt-0.5 text-xs text-saffron-700 italic">“{l.note}”</p>}
                <p className="mt-1 text-sm font-semibold tabular">{money(unitPrice(item, l.variantId, l.addonIds) * l.qty)}</p>
              </div>
              <Stepper size="sm" qty={l.qty} onChange={(q) => setQty(l.key, q)} />
            </li>
          );
        })}
      </ul>
      <div className="rounded-2xl bg-surface-2 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-2">Item total</span>
          <span className="font-bold tabular">{money(cartTotal)}</span>
        </div>
        <p className="mt-1 text-xs text-ink-3">GST is added on the final bill. Pay once at the end of your meal.</p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="lg" aria-label="Clear cart" onClick={clearCart} className="px-4">
          <Trash2 className="size-4" />
        </Button>
        <Button size="lg" className="flex-1" loading={busy} onClick={place}>
          Place order · {money(cartTotal)}
        </Button>
      </div>
    </>
  );
}

function TableCart({ cart, onDone }: { cart: SharedCart; onDone?: () => void }) {
  const { itemsById, auth, refresh, view, token } = useGuest();
  const qc = useQueryClient();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const keyRef = useRef<string | null>(null);

  const total = cart.lines.reduce((s, l) => {
    const item = itemsById.get(l.itemId);
    return item ? s + unitPrice(item, l.variantId, l.addonIds) * l.qty : s;
  }, 0);

  async function change(lineId: string, qty: number) {
    try {
      await api("/api/guest/shared-cart", { body: qty <= 0 ? { op: "remove", lineId } : { op: "setQty", lineId, qty }, guest: auth });
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function submit() {
    setBusy(true);
    keyRef.current ??= idempotencyKey();
    try {
      const order = await api<Order>("/api/guest/shared-cart/submit", {
        body: { version: cart.version },
        guest: auth,
        idempotencyKey: keyRef.current,
      });
      keyRef.current = null;
      await qc.invalidateQueries({ queryKey: ["guest-session"] });
      toast.success(`Table order #${order.number} sent to the kitchen`);
      setConfirming(false);
      onDone?.();
      router.push(`/t/${token}/orders`);
    } catch (err) {
      keyRef.current = null;
      toast.error(errorMessage(err));
      await refresh();
      setConfirming(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex items-start gap-3 rounded-2xl border border-dashed border-brand/30 bg-brand-soft/40 p-3 text-sm text-brand-strong">
        <Users className="mt-0.5 size-4 shrink-0" />
        <p>
          Everyone at {view?.table.name} can add to this cart. Anyone can send it — it goes to the kitchen as one order.
        </p>
      </div>
      {!cart.lines.length ? (
        <EmptyCart text="The table cart is empty. Choose “Table cart” and add dishes to share." />
      ) : (
        <>
          <ul className="divide-y divide-line">
            {cart.lines.map((l) => {
              const item = itemsById.get(l.itemId);
              if (!item) return null;
              const detail = lineDetail(item, l);
              return (
                <li key={l.id} className="flex items-start gap-3 py-3">
                  <Avatar name={l.addedBy.name} className="size-7 text-[10px]" />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-[15px] leading-snug font-semibold">
                      <DietMark diet={item.diet} /> {item.name}
                    </p>
                    <p className="text-xs text-ink-3">
                      Added by {l.addedBy.name}
                      {detail ? ` · ${detail}` : ""}
                    </p>
                    <p className="mt-1 text-sm font-semibold tabular">{money(unitPrice(item, l.variantId, l.addonIds) * l.qty)}</p>
                  </div>
                  <Stepper size="sm" qty={l.qty} onChange={(q) => change(l.id, q)} />
                </li>
              );
            })}
          </ul>
          {confirming ? (
            <div className="rounded-2xl border border-accent/40 bg-saffron-50 p-4">
              <p className="text-sm font-semibold text-ink">Send the table order now?</p>
              <p className="mt-1 text-xs text-ink-2">
                {cart.lines.length} dishes from {new Set(cart.lines.map((l) => l.addedBy.name)).size} people go to the kitchen together.
              </p>
              <div className="mt-3 flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setConfirming(false)}>
                  Not yet
                </Button>
                <Button className="flex-1" loading={busy} onClick={submit}>
                  Yes, send
                </Button>
              </div>
            </div>
          ) : (
            <Button size="lg" className="w-full" onClick={() => setConfirming(true)}>
              Send table order · {money(total)}
            </Button>
          )}
        </>
      )}
    </>
  );
}
