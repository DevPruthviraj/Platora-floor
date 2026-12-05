"use client";

import { ArrowRight, ChefHat, Plus, Search, Star, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ItemArt } from "@/components/brand/item-art";
import { DietMark, Skeleton, Stepper } from "@/components/ui/misc";
import { ORDER_STATUS } from "@/lib/status";
import type { MenuItem } from "@/lib/types";
import { cn, money } from "@/lib/utils";
import { CartPanel } from "./cart";
import { useGuest } from "./guest-context";
import { ItemSheet } from "./item-sheet";
import { isCustomisable } from "./pricing";
import { TagChips } from "./tags";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function MenuView() {
  const { menu, view, cartCount, cartTotal, setCartOpen, token, qtyForItem, setQty, cart, addToCart, cartMode } = useGuest();
  const [query, setQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [bestOnly, setBestOnly] = useState(false);
  const [selected, setSelected] = useState<MenuItem | null>(null);
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const chipRail = useRef<HTMLDivElement>(null);

  const sections = useMemo(() => {
    if (!menu) return [];
    const q = query.trim().toLowerCase();
    return menu.categories
      .map((c) => ({
        category: c,
        items: menu.items.filter(
          (i) =>
            i.categoryId === c.id &&
            (!vegOnly || i.diet === "VEG") &&
            (!bestOnly || i.tags.includes("BESTSELLER")) &&
            (!q || i.name.toLowerCase().includes(q) || i.description.toLowerCase().includes(q)),
        ),
      }))
      .filter((s) => s.items.length);
  }, [menu, query, vegOnly, bestOnly]);

  // Scroll-spy for the category chips.
  useEffect(() => {
    const els = sections.map((s) => document.getElementById(`cat-${s.category.id}`)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveCat(visible[0].target.id.replace("cat-", ""));
      },
      { rootMargin: "-140px 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sections]);

  useEffect(() => {
    if (!activeCat || !chipRail.current) return;
    const chip = chipRail.current.querySelector<HTMLElement>(`[data-cat="${activeCat}"]`);
    chip?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [activeCat]);

  if (!view) return null;
  const live = view.orders.filter((o) => ["PLACED", "ACCEPTED", "PREPARING", "READY"].includes(o.status));
  const sharedCount = view.session.sharedCart.lines.reduce((s, l) => s + l.qty, 0);

  function jump(id: string) {
    const el = document.getElementById(`cat-${id}`);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 128, behavior: "smooth" });
  }

  const useTableCart = cartMode === "table";
  function quickAdd(item: MenuItem) {
    if (isCustomisable(item) || useTableCart) setSelected(item);
    else addToCart({ itemId: item.id, addonIds: [], qty: 1 });
  }

  return (
    <div className="mx-auto max-w-7xl lg:grid lg:grid-cols-[200px_minmax(0,1fr)_360px] lg:gap-8 lg:px-8 lg:pt-6">
      {/* Desktop category rail */}
      <aside className="hidden lg:block">
        <nav className="sticky top-24 space-y-1" aria-label="Menu categories">
          <p className="px-3 pb-2 text-xs font-bold tracking-[0.14em] text-ink-3 uppercase">Menu</p>
          {sections.map((s) => (
            <button
              key={s.category.id}
              onClick={() => jump(s.category.id)}
              className={cn(
                "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors",
                activeCat === s.category.id ? "bg-brand text-brand-ink" : "text-ink-2 hover:bg-surface-2",
              )}
            >
              {s.category.name}
              <span className={cn("text-xs", activeCat === s.category.id ? "text-brand-ink/70" : "text-ink-3")}>{s.items.length}</span>
            </button>
          ))}
        </nav>
      </aside>

      <div className="min-w-0">
        {/* Greeting + live order strip */}
        <section className="px-4 pt-5 lg:px-0 lg:pt-0">
          <p className="text-sm text-ink-3">{greeting()},</p>
          <h1 className="font-display text-[28px] leading-tight font-semibold">{view.me.name}, what are we having?</h1>

          {live.length > 0 && (
            <Link
              href={`/t/${token}/orders`}
              className="mt-4 flex items-center gap-3 rounded-2xl bg-brand p-3.5 text-brand-ink shadow-float transition-transform active:scale-[0.99]"
            >
              <span className="relative grid size-10 shrink-0 place-items-center rounded-xl bg-white/15">
                <ChefHat className="size-5" />
                <span className="absolute -top-1 -right-1 size-3 animate-pulse rounded-full bg-accent ring-2 ring-brand" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold">
                  {live.length === 1 ? `Order #${live[0]!.number}` : `${live.length} orders in progress`}
                </p>
                <p className="truncate text-xs text-white/75">
                  {live.length === 1 ? ORDER_STATUS[live[0]!.status].guest : live.map((o) => `#${o.number} ${ORDER_STATUS[o.status].label}`).join(" · ")}
                </p>
              </div>
              <ArrowRight className="size-5 opacity-80" />
            </Link>
          )}
        </section>

        {/* Search + filters + category chips */}
        <div className="sticky top-16 z-20 mt-4 bg-canvas/95 pb-2 backdrop-blur-xl">
          <div className="flex items-center gap-2 px-4 pt-2 lg:px-0">
            <label className="relative flex-1">
              <span className="sr-only">Search the menu</span>
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-ink-3" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search dishes, drinks…"
                className="h-11 w-full rounded-2xl border border-line bg-surface pr-9 pl-10 text-sm outline-none placeholder:text-ink-3 focus:border-brand focus:ring-4 focus:ring-brand/15"
              />
              {query && (
                <button aria-label="Clear search" onClick={() => setQuery("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-ink-3 hover:bg-surface-2">
                  <X className="size-4" />
                </button>
              )}
            </label>
            <button
              onClick={() => setVegOnly((v) => !v)}
              aria-pressed={vegOnly}
              className={cn(
                "flex h-11 items-center gap-2 rounded-2xl border px-3 text-sm font-semibold transition-colors",
                vegOnly ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-line bg-surface text-ink-2",
              )}
            >
              <DietMark diet="VEG" /> <span className="hidden sm:inline">Veg only</span>
              <span className="sm:hidden">Veg</span>
            </button>
            <button
              onClick={() => setBestOnly((v) => !v)}
              aria-pressed={bestOnly}
              className={cn(
                "hidden h-11 items-center gap-2 rounded-2xl border px-3 text-sm font-semibold transition-colors sm:flex",
                bestOnly ? "border-saffron-500 bg-saffron-50 text-saffron-700" : "border-line bg-surface text-ink-2",
              )}
            >
              <Star className="size-4" /> Bestsellers
            </button>
          </div>
          <div ref={chipRail} className="no-scrollbar mt-2 flex gap-2 overflow-x-auto px-4 lg:hidden">
            {sections.map((s) => (
              <button
                key={s.category.id}
                data-cat={s.category.id}
                onClick={() => jump(s.category.id)}
                className={cn(
                  "h-9 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors",
                  activeCat === s.category.id ? "bg-ink text-white" : "bg-surface text-ink-2 ring-1 ring-line",
                )}
              >
                {s.category.name}
              </button>
            ))}
          </div>
        </div>

        {/* Menu sections */}
        <div className="px-4 lg:px-0">
          {!menu &&
            Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="mt-4 h-32" />)}
          {menu && !sections.length && (
            <div className="py-16 text-center">
              <p className="font-semibold">No dishes match your filters</p>
              <button
                className="mt-2 text-sm font-semibold text-brand underline-offset-4 hover:underline"
                onClick={() => {
                  setQuery("");
                  setVegOnly(false);
                  setBestOnly(false);
                }}
              >
                Clear filters
              </button>
            </div>
          )}
          {sections.map((s) => (
            <section key={s.category.id} id={`cat-${s.category.id}`} className="scroll-mt-32 pt-6" aria-labelledby={`h-${s.category.id}`}>
              <div className="mb-3 flex items-baseline justify-between">
                <h2 id={`h-${s.category.id}`} className="font-display text-xl font-semibold">
                  {s.category.name}
                </h2>
                <span className="text-xs text-ink-3">{s.category.blurb}</span>
              </div>
              <div className="grid gap-3 xl:grid-cols-2">
                {s.items.map((item) => {
                  const simpleLine = cart.find((l) => l.itemId === item.id && !l.variantId && !l.addonIds.length && !l.note);
                  return (
                    <ItemCard
                      key={item.id}
                      item={item}
                      qty={useTableCart ? 0 : qtyForItem(item.id)}
                      canOrder={view.canOrder}
                      onOpen={() => setSelected(item)}
                      onAdd={() => quickAdd(item)}
                      onQty={!isCustomisable(item) && simpleLine ? (q) => setQty(simpleLine.key, q) : undefined}
                    />
                  );
                })}
              </div>
            </section>
          ))}
          <p className="py-10 text-center text-xs text-ink-3">
            All prices in ₹ and exclusive of GST · Please inform staff of any allergies
          </p>
        </div>
      </div>

      {/* Desktop cart */}
      <aside className="hidden lg:block">
        <div className="sticky top-24">
          <CartPanel />
        </div>
      </aside>

      {/* Floating cart bar (phones & tablets) */}
      {view.canOrder && (cartCount > 0 || sharedCount > 0) && (
        <div className="fixed inset-x-0 bottom-[72px] z-30 px-4 md:bottom-6 lg:hidden">
          <button
            onClick={() => setCartOpen(true)}
            className="mx-auto flex h-15 w-full max-w-xl items-center gap-3 rounded-2xl bg-brand px-4 text-left text-brand-ink shadow-float transition-transform active:scale-[0.98]"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-white/15 text-sm font-bold">{cartCount || sharedCount}</span>
            <span className="flex-1">
              <span className="block text-sm font-bold">{cartCount ? money(cartTotal) : "Table cart"}</span>
              <span className="block text-xs text-white/75">
                {cartCount ? `${cartCount} item${cartCount > 1 ? "s" : ""} in your cart` : `${sharedCount} shared item${sharedCount > 1 ? "s" : ""}`}
                {cartCount > 0 && sharedCount > 0 ? ` · ${sharedCount} shared` : ""}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-bold">
              View cart <ArrowRight className="size-4" />
            </span>
          </button>
        </div>
      )}

      <ItemSheet item={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function ItemCard({
  item,
  qty,
  canOrder,
  onOpen,
  onAdd,
  onQty,
}: {
  item: MenuItem;
  qty: number;
  canOrder: boolean;
  onOpen: () => void;
  onAdd: () => void;
  onQty?: (q: number) => void;
}) {
  const from = item.variants?.length ? Math.min(...item.variants.map((v) => v.price)) : item.price;
  const soldOut = !item.available;
  return (
    <article
      className={cn(
        "group flex gap-4 rounded-3xl border border-line bg-surface p-4 shadow-card transition-shadow hover:shadow-lg",
        soldOut && "opacity-70",
      )}
    >
      <button onClick={onOpen} disabled={soldOut} className="min-w-0 flex-1 text-left" aria-label={`View ${item.name}`}>
        <div className="flex flex-wrap items-center gap-1.5">
          <DietMark diet={item.diet} />
          <TagChips tags={item.tags.slice(0, 2)} />
        </div>
        <h3 className="mt-1.5 text-[16px] leading-snug font-bold">{item.name}</h3>
        <p className="mt-0.5 text-[15px] font-semibold tabular">
          {item.variants?.length ? <span className="text-xs font-medium text-ink-3">from </span> : null}
          {money(from)}
        </p>
        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-3">{item.description}</p>
      </button>

      <div className="relative w-28 shrink-0 sm:w-32">
        <button onClick={onOpen} disabled={soldOut} className="block w-full" tabIndex={-1} aria-hidden>
          <ItemArt art={item.art} dimmed={soldOut} className="aspect-square w-full rounded-2xl" />
        </button>
        <div className="absolute inset-x-2 -bottom-3 flex justify-center">
          {soldOut ? (
            <span className="rounded-xl bg-surface px-3 py-2 text-xs font-bold text-rose-600 shadow-md ring-1 ring-line">Sold out</span>
          ) : !canOrder ? null : qty > 0 && onQty ? (
            <Stepper size="sm" qty={qty} onChange={onQty} />
          ) : (
            <button
              onClick={onAdd}
              className="flex h-9 w-full items-center justify-center gap-1 rounded-xl bg-surface text-sm font-extrabold text-brand shadow-md ring-1 ring-line transition-transform hover:bg-brand-soft active:scale-95"
            >
              {qty > 0 ? `${qty} added` : "ADD"} <Plus className="size-4" strokeWidth={3} />
            </button>
          )}
        </div>
        {isCustomisable(item) && !soldOut && canOrder && <p className="mt-4 text-center text-[10px] text-ink-3">Customisable</p>}
      </div>
    </article>
  );
}
