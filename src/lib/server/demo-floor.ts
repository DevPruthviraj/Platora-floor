import "server-only";
import type { Order } from "@/lib/types";
import { db, isDemoMode } from "./store";
import {
  authGuest,
  joinSession,
  mutateSharedCart,
  placeIndividualOrder,
  raiseServiceRequest,
  requestBill,
  staffOrderAction,
  submitSharedCart,
} from "./domain";

/** Moves an order's timestamps into the past so the demo floor looks "lived in". */
function backdate(order: Order, minutesAgo: number[]) {
  order.timeline.forEach((t, i) => {
    const m = minutesAgo[Math.min(i, minutesAgo.length - 1)]!;
    t.at = new Date(Date.now() - m * 60000).toISOString();
  });
  order.createdAt = order.timeline[0]!.at;
  order.updatedAt = order.timeline[order.timeline.length - 1]!.at;
  if (order.etaMins && order.timeline[1]) {
    order.readyBy = new Date(new Date(order.timeline[1].at).getTime() + order.etaMins * 60000).toISOString();
  }
}

/**
 * Seeds a realistic lunch service: a few occupied tables with orders in every state.
 * Disabled with PLATORA_DEMO=off.
 */
export function seedLiveFloor() {
  if (!isDemoMode()) return;
  const d = db();
  const token = (tableId: string) => [...d.qrTokens.entries()].find(([, t]) => t === tableId)![0];
  const staff = (code: string) => d.staff.find((s) => s.code === code)!;
  const ravi = staff("K101");
  const anita = staff("K102");
  const arjun = staff("W201");

  const seat = (tableId: string, name: string) => {
    const { guestToken } = joinSession(token(tableId), name);
    return authGuest(token(tableId), guestToken);
  };

  // P1 — three friends, everything served, bill requested
  const vikram = seat("tbl_9", "Vikram");
  seat("tbl_9", "Aisha");
  seat("tbl_9", "Kabir");
  const p1a = placeIndividualOrder(vikram, [
    { itemId: "itm_dahi_puri", addonIds: [], qty: 1 },
    { itemId: "itm_chilli_chicken", addonIds: ["ad_extra_spicy"], qty: 1 },
    { itemId: "itm_kokum", addonIds: [], qty: 3 },
  ]);
  staffOrderAction(ravi, p1a.id, { action: "accept", etaMins: 15 });
  staffOrderAction(ravi, p1a.id, { action: "start" });
  staffOrderAction(ravi, p1a.id, { action: "ready" });
  staffOrderAction(arjun, p1a.id, { action: "serve" });
  backdate(p1a, [58, 56, 55, 42, 40]);
  const p1b = placeIndividualOrder(vikram, [
    { itemId: "itm_biryani", addonIds: [], qty: 1 },
    { itemId: "itm_garlic_naan", addonIds: [], qty: 3 },
    { itemId: "itm_paneer_lababdar", addonIds: [], qty: 1 },
  ]);
  staffOrderAction(anita, p1b.id, { action: "accept", etaMins: 20 });
  staffOrderAction(anita, p1b.id, { action: "start" });
  staffOrderAction(anita, p1b.id, { action: "ready" });
  staffOrderAction(arjun, p1b.id, { action: "serve" });
  backdate(p1b, [38, 37, 36, 19, 17]);
  requestBill(vikram);

  // T5 — Priya, food ready to serve + water request
  const priya = seat("tbl_5", "Priya");
  const t5 = placeIndividualOrder(priya, [
    { itemId: "itm_butter_chicken", variantId: "var_bc_reg", addonIds: [], qty: 1 },
    { itemId: "itm_garlic_naan", addonIds: [], qty: 2 },
    { itemId: "itm_mango_lassi", addonIds: [], qty: 1 },
  ]);
  staffOrderAction(anita, t5.id, { action: "accept", etaMins: 15 });
  staffOrderAction(anita, t5.id, { action: "start" });
  staffOrderAction(anita, t5.id, { action: "ready" });
  backdate(t5, [21, 20, 19, 2]);
  raiseServiceRequest(priya, "WATER");

  // T2 — couple: one order cooking, one shared order just placed
  const rahul = seat("tbl_2", "Rahul");
  const meera = seat("tbl_2", "Meera");
  const t2a = placeIndividualOrder(rahul, [
    { itemId: "itm_paneer_tikka", variantId: "var_pt_half", addonIds: ["ad_mint"], qty: 1 },
    { itemId: "itm_prawn_koliwada", addonIds: [], qty: 1, note: "Chutney on the side please" },
  ]);
  staffOrderAction(ravi, t2a.id, { action: "accept", etaMins: 15 });
  staffOrderAction(ravi, t2a.id, { action: "start" });
  backdate(t2a, [13, 12, 11]);
  mutateSharedCart(meera, { op: "add", line: { itemId: "itm_dal_ember", addonIds: [], qty: 1 } });
  mutateSharedCart(rahul, { op: "add", line: { itemId: "itm_laccha", addonIds: [], qty: 2 } });
  const t2b = submitSharedCart(meera, meera.session.sharedCart.version);
  backdate(t2b, [1]);

  // T7 — Neha just ordered
  const neha = seat("tbl_7", "Neha");
  const t7 = placeIndividualOrder(neha, [
    { itemId: "itm_garden_bowl", addonIds: ["ad_tofu"], qty: 1 },
    { itemId: "itm_cold_coffee", addonIds: ["ad_icecream"], qty: 1 },
  ]);
  backdate(t7, [3]);

  // T3 — accepted, not started yet
  const dev = seat("tbl_3", "Dev");
  const t3 = placeIndividualOrder(dev, [
    { itemId: "itm_murgh_tikka", variantId: "var_mt_full", addonIds: [], qty: 1 },
    { itemId: "itm_jeera_rice", addonIds: [], qty: 1 },
  ]);
  staffOrderAction(ravi, t3.id, { action: "accept", etaMins: 20 });
  backdate(t3, [6, 5]);

  // Back-date session openings to match their first orders.
  for (const s of d.sessions.values()) {
    const first = d.orders.filter((o) => o.sessionId === s.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
    if (first) s.openedAt = new Date(new Date(first.createdAt).getTime() - 4 * 60000).toISOString();
  }
  // Seeding noise shouldn't show in the activity feed as "just now".
  d.activity.length = 0;
  d.activity.push({ id: "evt_seed", at: new Date().toISOString(), kind: "SESSION", text: "Lunch service started" });
}
