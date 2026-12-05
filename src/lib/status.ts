import type { OrderStatus } from "./types";

export const ORDER_STATUS: Record<
  OrderStatus,
  { label: string; guest: string; light: string; night: string; dot: string }
> = {
  PLACED: {
    label: "New",
    guest: "Sent to kitchen",
    light: "bg-saffron-100 text-saffron-700",
    night: "bg-saffron-500/15 text-saffron-300 ring-1 ring-saffron-400/30",
    dot: "bg-saffron-400",
  },
  ACCEPTED: {
    label: "Accepted",
    guest: "Accepted",
    light: "bg-sky-100 text-sky-800",
    night: "bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30",
    dot: "bg-sky-400",
  },
  PREPARING: {
    label: "Cooking",
    guest: "Being prepared",
    light: "bg-violet-100 text-violet-800",
    night: "bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/30",
    dot: "bg-violet-400",
  },
  READY: {
    label: "Ready",
    guest: "Ready — on its way",
    light: "bg-emerald-100 text-emerald-800",
    night: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30",
    dot: "bg-emerald-400",
  },
  SERVED: {
    label: "Served",
    guest: "Served",
    light: "bg-stone-100 text-stone-700",
    night: "bg-white/5 text-night-muted ring-1 ring-white/10",
    dot: "bg-stone-400",
  },
  REJECTED: {
    label: "Rejected",
    guest: "Couldn't be prepared",
    light: "bg-rose-100 text-rose-800",
    night: "bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/30",
    dot: "bg-rose-400",
  },
  CANCELLED: {
    label: "Cancelled",
    guest: "Cancelled",
    light: "bg-stone-100 text-stone-500",
    night: "bg-white/5 text-night-muted ring-1 ring-white/10",
    dot: "bg-stone-400",
  },
};

export const GUEST_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "PLACED", label: "Sent" },
  { status: "ACCEPTED", label: "Accepted" },
  { status: "PREPARING", label: "Cooking" },
  { status: "READY", label: "Ready" },
  { status: "SERVED", label: "Served" },
];
