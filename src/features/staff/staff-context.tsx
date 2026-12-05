"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api, ApiClientError, errorMessage } from "@/lib/api/client";
import type { KitchenActionBody, StaffBoard } from "./types";

interface StaffContextValue {
  board: StaffBoard | undefined;
  isLive: boolean;
  orderAction: (orderId: string, body: KitchenActionBody) => Promise<boolean>;
  requestAction: (id: string, action: "ack" | "done") => Promise<boolean>;
  logout: () => Promise<void>;
  soundOn: boolean;
  setSoundOn: (v: boolean) => void;
}

const Ctx = createContext<StaffContextValue | null>(null);

export function useStaff() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStaff must be used inside <StaffProvider>");
  return v;
}

/** Short two-tone chime for new tickets / requests (no audio files needed). */
function chime() {
  try {
    const ctx = new AudioContext();
    [880, 1320].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = freq;
      o.type = "sine";
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.16);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.16 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.16 + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.16);
      o.stop(ctx.currentTime + i * 0.16 + 0.32);
    });
    setTimeout(() => void ctx.close(), 1000);
  } catch {
    /* audio not available */
  }
}

export function StaffProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [soundOn, setSoundOn] = useState(true);
  const q = useQuery({
    queryKey: ["staff-board"],
    queryFn: () => api<StaffBoard>("/api/staff/board"),
    refetchInterval: 2500,
    refetchIntervalInBackground: true,
  });

  useEffect(() => {
    if (q.error instanceof ApiClientError && q.error.status === 401) {
      router.replace(`/staff/login?next=${encodeURIComponent(window.location.pathname)}`);
    }
  }, [q.error, router]);

  // Alert on new kitchen tickets (kitchen/manager) or guest requests (waiter/manager).
  const seen = useRef<{ orders: Set<string>; requests: Set<string> } | null>(null);
  useEffect(() => {
    const b = q.data;
    if (!b) return;
    const newOrders = b.orders.filter((o) => o.status === "PLACED").map((o) => o.id);
    const newReqs = b.serviceRequests.filter((r) => r.status === "OPEN").map((r) => r.id);
    if (seen.current) {
      const freshOrders = b.me.role !== "WAITER" ? newOrders.filter((id) => !seen.current!.orders.has(id)) : [];
      const freshReqs = b.me.role !== "KITCHEN" ? newReqs.filter((id) => !seen.current!.requests.has(id)) : [];
      if (freshOrders.length || freshReqs.length) {
        if (soundOn) chime();
        for (const id of freshOrders) {
          const o = b.orders.find((x) => x.id === id)!;
          toast(`New order #${o.number} · ${o.tableLabel}`, { description: `${o.lines.reduce((s, l) => s + l.qty, 0)} items from ${o.placedBy.name}` });
        }
        for (const id of freshReqs) {
          const r = b.serviceRequests.find((x) => x.id === id)!;
          toast(`${r.tableLabel} needs attention`, { description: r.type.replace("_", " ").toLowerCase() });
        }
      }
    }
    seen.current = { orders: new Set([...(seen.current?.orders ?? []), ...newOrders]), requests: new Set([...(seen.current?.requests ?? []), ...newReqs]) };
  }, [q.data, soundOn]);

  const refresh = useCallback(() => qc.invalidateQueries({ queryKey: ["staff-board"] }), [qc]);

  const orderAction = useCallback(
    async (orderId: string, body: KitchenActionBody) => {
      try {
        await api(`/api/staff/orders/${orderId}`, { body });
        await refresh();
        return true;
      } catch (err) {
        toast.error(errorMessage(err));
        await refresh();
        return false;
      }
    },
    [refresh],
  );

  const requestAction = useCallback(
    async (id: string, action: "ack" | "done") => {
      try {
        await api(`/api/staff/service-requests/${id}`, { body: { action } });
        await refresh();
        return true;
      } catch (err) {
        toast.error(errorMessage(err));
        await refresh();
        return false;
      }
    },
    [refresh],
  );

  const logout = useCallback(async () => {
    await api("/api/staff/logout", { method: "POST" }).catch(() => null);
    qc.clear();
    router.replace("/staff/login");
  }, [qc, router]);

  return (
    <Ctx.Provider
      value={{ board: q.data, isLive: !q.isError && q.isSuccess, orderAction, requestAction, logout, soundOn, setSoundOn }}
    >
      {children}
    </Ctx.Provider>
  );
}
