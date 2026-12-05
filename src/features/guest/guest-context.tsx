"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { readSession, useIsClient, useSessionValue, writeSession } from "@/lib/session-store";
import { api, ApiClientError, type GuestAuth } from "@/lib/api/client";
import type { BrandProfile, CartLineInput, DiningTable, GuestSessionView, MenuItem, MenuPayload } from "@/lib/types";
import { lineKey, unitPrice } from "./pricing";
import { GuestSplash } from "./splash";

export interface CartLine extends CartLineInput {
  key: string;
}

export type CartMode = "mine" | "table";

interface ResolveResult {
  brand: BrandProfile;
  table: DiningTable;
  activeGuests: string[];
}

interface GuestContextValue {
  token: string;
  resolved: ResolveResult | undefined;
  resolveError: unknown;
  guestToken: string | null;
  auth: GuestAuth;
  view: GuestSessionView | undefined;
  menu: MenuPayload | undefined;
  itemsById: Map<string, MenuItem>;
  join: (name: string) => Promise<void>;
  leave: () => void;
  refresh: () => Promise<unknown>;
  // personal cart
  cart: CartLine[];
  cartCount: number;
  cartTotal: number;
  addToCart: (line: CartLineInput) => void;
  setQty: (key: string, qty: number) => void;
  clearCart: () => void;
  qtyForItem: (itemId: string) => number;
  cartMode: CartMode;
  setCartMode: (m: CartMode) => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
}

const Ctx = createContext<GuestContextValue | null>(null);

export function useGuest() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useGuest must be used inside <GuestProvider>");
  return v;
}

const tokenKey = (t: string) => `platora:guest:${t}`;
const cartKey = (t: string) => `platora:cart:${t}`;

export function GuestProvider({ token, children }: { token: string; children: React.ReactNode }) {
  const qc = useQueryClient();
  const hydrated = useIsClient();
  // This tab's seat + cart live in sessionStorage (one guest per tab, cleared when the tab closes).
  const guestToken = useSessionValue(tokenKey(token));
  const cartRaw = useSessionValue(cartKey(token));
  const cart = useMemo<CartLine[]>(() => {
    try {
      return cartRaw ? (JSON.parse(cartRaw) as CartLine[]) : [];
    } catch {
      return [];
    }
  }, [cartRaw]);
  const setCart = useCallback(
    (update: (prev: CartLine[]) => CartLine[]) => {
      const prev = (() => {
        try {
          return JSON.parse(readSession(cartKey(token)) ?? "[]") as CartLine[];
        } catch {
          return [];
        }
      })();
      writeSession(cartKey(token), JSON.stringify(update(prev)));
    },
    [token],
  );
  const [cartMode, setCartMode] = useState<CartMode>("mine");
  const [cartOpen, setCartOpen] = useState(false);

  const auth = useMemo<GuestAuth>(() => ({ qrToken: token, guestToken }), [token, guestToken]);

  const resolveQ = useQuery({
    queryKey: ["qr", token],
    queryFn: () => api<ResolveResult>(`/api/public/qr/${encodeURIComponent(token)}`),
    staleTime: 5 * 60_000,
  });

  const menuQ = useQuery({
    queryKey: ["menu", token],
    queryFn: () => api<MenuPayload>(`/api/public/menu?token=${encodeURIComponent(token)}`),
    enabled: resolveQ.isSuccess,
    refetchInterval: 60_000,
  });

  const viewQ = useQuery({
    queryKey: ["guest-session", token, guestToken],
    queryFn: () => api<GuestSessionView>("/api/guest/session", { guest: auth }),
    enabled: hydrated && !!guestToken && resolveQ.isSuccess,
    refetchInterval: 3000,
    refetchIntervalInBackground: false,
  });

  const leave = useCallback(() => {
    writeSession(tokenKey(token), null);
    writeSession(cartKey(token), null);
    qc.removeQueries({ queryKey: ["guest-session", token] });
  }, [qc, token]);

  // Seat no longer valid (session ended / token revoked) → back to the welcome screen.
  useEffect(() => {
    if (viewQ.error instanceof ApiClientError && viewQ.error.status === 401) leave();
  }, [viewQ.error, leave]);

  const join = useCallback(
    async (name: string) => {
      const res = await api<{ guestToken: string }>("/api/guest/join", {
        body: { qrToken: token, name },
        guest: { qrToken: token, guestToken },
      });
      writeSession(tokenKey(token), res.guestToken);
    },
    [token, guestToken],
  );

  const itemsById = useMemo(() => new Map((menuQ.data?.items ?? []).map((i) => [i.id, i])), [menuQ.data]);

  const addToCart = useCallback((line: CartLineInput) => {
    const key = lineKey(line);
    setCart((prev) => {
      const existing = prev.find((l) => l.key === key);
      if (existing) return prev.map((l) => (l.key === key ? { ...l, qty: Math.min(20, l.qty + line.qty) } : l));
      return [...prev, { ...line, key }];
    });
  }, [setCart]);

  const setQty = useCallback((key: string, qty: number) => {
    setCart((prev) => (qty <= 0 ? prev.filter((l) => l.key !== key) : prev.map((l) => (l.key === key ? { ...l, qty: Math.min(20, qty) } : l))));
  }, [setCart]);

  const cartTotal = useMemo(
    () =>
      cart.reduce((sum, l) => {
        const item = itemsById.get(l.itemId);
        return item ? sum + unitPrice(item, l.variantId, l.addonIds) * l.qty : sum;
      }, 0),
    [cart, itemsById],
  );

  const value: GuestContextValue = {
    token,
    resolved: resolveQ.data,
    resolveError: resolveQ.error,
    guestToken: hydrated ? guestToken : null,
    auth,
    view: viewQ.data,
    menu: menuQ.data,
    itemsById,
    join,
    leave,
    refresh: () => qc.invalidateQueries({ queryKey: ["guest-session", token] }),
    cart,
    cartCount: cart.reduce((s, l) => s + l.qty, 0),
    cartTotal,
    addToCart,
    setQty,
    clearCart: () => writeSession(cartKey(token), null),
    qtyForItem: (itemId) => cart.filter((l) => l.itemId === itemId).reduce((s, l) => s + l.qty, 0),
    cartMode,
    setCartMode,
    cartOpen,
    setCartOpen,
  };

  return <Ctx.Provider value={value}>{hydrated ? children : <GuestSplash />}</Ctx.Provider>;
}
