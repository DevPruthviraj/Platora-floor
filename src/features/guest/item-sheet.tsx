"use client";

import { Check, Clock, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ItemArt } from "@/components/brand/item-art";
import { Button } from "@/components/ui/button";
import { DietMark, Stepper } from "@/components/ui/misc";
import { Sheet } from "@/components/ui/sheet";
import { api, errorMessage } from "@/lib/api/client";
import type { MenuItem } from "@/lib/types";
import { cn, money } from "@/lib/utils";
import { useGuest } from "./guest-context";
import { unitPrice } from "./pricing";
import { TagChips } from "./tags";

export function ItemSheet({ item, onClose }: { item: MenuItem | null; onClose: () => void }) {
  return (
    <Sheet open={!!item} onClose={onClose} className="sm:max-w-xl">
      {item && <ItemForm key={item.id} item={item} onClose={onClose} />}
    </Sheet>
  );
}

function ItemForm({ item, onClose }: { item: MenuItem; onClose: () => void }) {
  const { addToCart, cartMode, auth, refresh } = useGuest();
  const [variantId, setVariantId] = useState(item.variants?.[0]?.id);
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState(false);
  const price = unitPrice(item, variantId, addonIds) * qty;

  function toggleAddon(groupId: string, id: string) {
    const group = item.addonGroups!.find((g) => g.id === groupId)!;
    setAddonIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      const inGroup = prev.filter((x) => group.options.some((o) => o.id === x));
      if (group.max === 1) return [...prev.filter((x) => !inGroup.includes(x)), id];
      if (inGroup.length >= group.max) {
        toast.message(`You can pick up to ${group.max} for “${group.name}”.`);
        return prev;
      }
      return [...prev, id];
    });
  }

  async function add() {
    const line = { itemId: item.id, variantId, addonIds, qty, note: note.trim() || undefined };
    if (cartMode === "table") {
      setBusy(true);
      try {
        await api("/api/guest/shared-cart", { body: { op: "add", line }, guest: auth });
        await refresh();
        toast.success(`Added to the table cart`, { description: item.name });
        onClose();
      } catch (err) {
        toast.error(errorMessage(err));
      } finally {
        setBusy(false);
      }
      return;
    }
    addToCart(line);
    toast.success(`Added to your cart`, { description: `${qty} × ${item.name}` });
    onClose();
  }

  return (
    <div className="-mx-5 -mt-1 sm:-mx-6">
      <ItemArt art={item.art} className="h-48 sm:h-56" />
      <div className="px-5 pt-5 sm:px-6">
        <div className="flex items-center gap-2">
          <DietMark diet={item.diet} />
          <TagChips tags={item.tags} />
        </div>
        <h2 className="mt-2 font-display text-2xl leading-tight font-semibold">{item.name}</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{item.description}</p>
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink-3">
          <Clock className="size-3.5" /> Usually ready in ~{item.prepMins} min
        </p>

        {item.variants?.length ? (
          <fieldset className="mt-6">
            <legend className="flex w-full items-center justify-between text-sm font-bold">
              Choose a size <span className="rounded-md bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-ink-3">Required</span>
            </legend>
            <div className="mt-3 space-y-2">
              {item.variants.map((v) => (
                <label
                  key={v.id}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 transition-colors",
                    variantId === v.id ? "border-brand bg-brand-soft/40" : "border-line hover:bg-surface-2",
                  )}
                >
                  <input type="radio" name="variant" className="sr-only" checked={variantId === v.id} onChange={() => setVariantId(v.id)} />
                  <span className={cn("grid size-5 place-items-center rounded-full border-2", variantId === v.id ? "border-brand" : "border-ink-3/40")}>
                    {variantId === v.id && <span className="size-2.5 rounded-full bg-brand" />}
                  </span>
                  <span className="flex-1 text-sm font-medium">{v.name}</span>
                  <span className="text-sm font-semibold tabular">{money(v.price)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}

        {item.addonGroups?.map((g) => (
          <fieldset key={g.id} className="mt-6">
            <legend className="flex w-full items-center justify-between text-sm font-bold">
              {g.name} <span className="text-[11px] font-semibold text-ink-3">Up to {g.max}</span>
            </legend>
            <div className="mt-3 space-y-2">
              {g.options.map((o) => {
                const on = addonIds.includes(o.id);
                return (
                  <label
                    key={o.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 transition-colors",
                      on ? "border-brand bg-brand-soft/40" : "border-line hover:bg-surface-2",
                    )}
                  >
                    <input type="checkbox" className="sr-only" checked={on} onChange={() => toggleAddon(g.id, o.id)} />
                    <span className={cn("grid size-5 place-items-center rounded-md border-2", on ? "border-brand bg-brand text-brand-ink" : "border-ink-3/40")}>
                      {on && <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                    <span className="flex-1 text-sm font-medium">{o.name}</span>
                    <span className="text-sm text-ink-2 tabular">{o.price ? `+${money(o.price)}` : "Free"}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}

        <div className="mt-6">
          <label htmlFor="item-note" className="text-sm font-bold">
            Note for the kitchen <span className="font-normal text-ink-3">(optional)</span>
          </label>
          <textarea
            id="item-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={140}
            rows={2}
            placeholder="e.g. No coriander, please"
            className="mt-2 w-full resize-none rounded-2xl border border-line bg-surface px-4 py-3 text-sm outline-none placeholder:text-ink-3 focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
        </div>
      </div>

      <div className="sticky bottom-0 mt-4 flex items-center gap-3 border-t border-line bg-surface px-5 py-4 pb-safe sm:px-6">
        <Stepper qty={qty} onChange={(q) => setQty(Math.max(1, q))} />
        <Button size="lg" className="flex-1" onClick={add} loading={busy}>
          {cartMode === "table" && <Users className="size-4" />}
          {cartMode === "table" ? "Add to table cart" : "Add to cart"} · {money(price)}
        </Button>
      </div>
    </div>
  );
}
