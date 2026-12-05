export type { StaffBoard } from "@/lib/types";

/** Mirrors the server's KitchenAction (kept client-side to avoid importing server modules). */
export type KitchenActionBody =
  | { action: "accept"; etaMins: number }
  | { action: "reject"; reason: string }
  | { action: "start" }
  | { action: "delay"; addMins: number }
  | { action: "ready" }
  | { action: "serve" };
