import "server-only";
import type {
  ActorRef,
  ActivityEvent,
  Bill,
  BillLine,
  CartLineInput,
  DiningTable,
  GuestSessionView,
  Order,
  OrderLine,
  OrderMode,
  OrderStatus,
  Participant,
  Payment,
  ServiceRequest,
  ServiceRequestType,
  SplitMode,
  StaffBoard,
  StaffMember,
  TableOverview,
  TableSession,
} from "@/lib/types";
import { badRequest, conflict, forbidden, notFound, unauthorized } from "./errors";
import { db, isSandboxPayments, newId, newToken, sha256, type Db } from "./store";
import { seedLiveFloor } from "./demo-floor";

const PAYMENT_TTL_MS = 5 * 60 * 1000;
const MAX_QTY = 20;
const ACTIVE_ORDER: OrderStatus[] = ["PLACED", "ACCEPTED", "PREPARING", "READY"];
const BILLABLE: OrderStatus[] = ["ACCEPTED", "PREPARING", "READY", "SERVED"];

const nowIso = () => new Date().toISOString();

function getDb(): Db {
  const d = db();
  if (!d.seeded) {
    d.seeded = true;
    seedLiveFloor();
  }
  expirePayments(d);
  return d;
}

function log(d: Db, kind: ActivityEvent["kind"], text: string, tableLabel?: string) {
  d.activity.unshift({ id: newId("evt"), at: nowIso(), kind, text, tableLabel });
  if (d.activity.length > 200) d.activity.length = 200;
}

// ---------------------------------------------------------------- QR / tenant

export function resolveQr(token: string) {
  const d = getDb();
  const tableId = d.qrTokens.get(token);
  if (!tableId) throw notFound("This QR code isn't active. Please ask a staff member for help.");
  const table = d.tables.find((t) => t.id === tableId)!;
  const sessionId = d.activeSessionByTable.get(tableId);
  const session = sessionId ? d.sessions.get(sessionId) : undefined;
  return {
    brand: d.brand,
    table,
    activeGuests: session?.participants.map((p) => p.name) ?? [],
  };
}

export function getMenu() {
  return getDb().menu;
}

// ---------------------------------------------------------------- Guest session

export interface GuestCtx {
  d: Db;
  table: DiningTable;
  session: TableSession;
  me: Participant;
}

function tableForToken(d: Db, qrToken: string) {
  const tableId = d.qrTokens.get(qrToken);
  if (!tableId) throw notFound("This QR code isn't active.");
  return d.tables.find((t) => t.id === tableId)!;
}

export function joinSession(qrToken: string, rawName: string, existingGuestToken?: string) {
  const d = getDb();
  const table = tableForToken(d, qrToken);
  const name = rawName.trim().replace(/\s+/g, " ");
  if (name.length < 2 || name.length > 24) throw badRequest("Please enter a name between 2 and 24 characters.");

  // Re-use an existing seat if the browser already joined this table's active session.
  if (existingGuestToken) {
    const ref = d.guestTokens.get(sha256(existingGuestToken));
    const s = ref && d.sessions.get(ref.sessionId);
    if (s && s.tableId === table.id && s.status !== "CLOSED") {
      return { guestToken: existingGuestToken, sessionId: s.id };
    }
  }

  let sessionId = d.activeSessionByTable.get(table.id);
  let session = sessionId ? d.sessions.get(sessionId) : undefined;
  if (!session || session.status === "CLOSED") {
    session = {
      id: newId("ses"),
      tableId: table.id,
      status: "ACTIVE",
      participants: [],
      sharedCart: { version: 0, lines: [] },
      openedAt: nowIso(),
    };
    sessionId = session.id;
    d.sessions.set(session.id, session);
    d.activeSessionByTable.set(table.id, session.id);
    log(d, "SESSION", `${table.name} opened by ${name}`, table.label);
  }
  if (session.participants.length >= 20) throw conflict("This table already has the maximum number of guests.");

  const participant: Participant = { id: newId("gst"), name, joinedAt: nowIso() };
  session.participants.push(participant);
  const guestToken = newToken();
  d.guestTokens.set(sha256(guestToken), { participantId: participant.id, sessionId: session.id });
  if (session.participants.length > 1) log(d, "SESSION", `${name} joined ${table.name}`, table.label);
  return { guestToken, sessionId: session.id };
}

export function authGuest(qrToken: string | null, guestToken: string | null): GuestCtx {
  const d = getDb();
  if (!qrToken || !guestToken) throw unauthorized("Please scan the table QR again.");
  const table = tableForToken(d, qrToken);
  const ref = d.guestTokens.get(sha256(guestToken));
  if (!ref) throw unauthorized("Your table session has ended. Please scan the QR again.");
  const session = d.sessions.get(ref.sessionId);
  if (!session || session.tableId !== table.id) throw unauthorized("Please scan the table QR again.");
  const me = session.participants.find((p) => p.id === ref.participantId);
  if (!me) throw unauthorized();
  return { d, table, session, me };
}

// ---------------------------------------------------------------- Lines / pricing

function buildLines(d: Db, inputs: CartLineInput[], addedBy?: Map<number, string>): OrderLine[] {
  if (!Array.isArray(inputs) || inputs.length === 0) throw badRequest("Your cart is empty.");
  if (inputs.length > 50) throw badRequest("Too many items in one order.");
  return inputs.map((input, idx) => {
    const item = d.menu.items.find((i) => i.id === input.itemId);
    if (!item) throw badRequest("An item in your cart is no longer on the menu.", "ITEM_NOT_FOUND");
    if (!item.available) throw conflict(`${item.name} just sold out. Please remove it to continue.`, "ITEM_UNAVAILABLE");
    const qty = Math.floor(Number(input.qty));
    if (!Number.isFinite(qty) || qty < 1 || qty > MAX_QTY) throw badRequest(`Quantity must be between 1 and ${MAX_QTY}.`);

    let unit = item.price;
    let variantName: string | undefined;
    if (item.variants?.length) {
      const v = item.variants.find((x) => x.id === input.variantId) ?? item.variants[0]!;
      unit = v.price;
      variantName = v.name;
    }
    const addonIds = Array.isArray(input.addonIds) ? [...new Set(input.addonIds)] : [];
    const addons: OrderLine["addons"] = [];
    for (const group of item.addonGroups ?? []) {
      const picked = group.options.filter((o) => addonIds.includes(o.id));
      if (picked.length > group.max) throw badRequest(`Pick at most ${group.max} for “${group.name}”.`);
      for (const o of picked) addons.push({ name: o.name, price: o.price });
    }
    const known = (item.addonGroups ?? []).flatMap((g) => g.options.map((o) => o.id));
    if (addonIds.some((a) => !known.includes(a))) throw badRequest("Invalid customisation selected.");

    unit += addons.reduce((s, a) => s + a.price, 0);
    const note = typeof input.note === "string" ? input.note.trim().slice(0, 140) || undefined : undefined;
    return {
      id: newId("ol"),
      itemId: item.id,
      name: item.name,
      diet: item.diet,
      variantName,
      addons,
      unitPrice: unit,
      qty,
      note,
      lineTotal: unit * qty,
      addedBy: addedBy?.get(idx),
    };
  });
}

function createOrder(ctx: GuestCtx, lines: OrderLine[], mode: OrderMode, idempotencyKey?: string): Order {
  const { d, session, table, me } = ctx;
  if (idempotencyKey) {
    const existing = d.idempotency.get(`${session.id}:${idempotencyKey}`);
    if (existing) return d.orders.find((o) => o.id === existing)!;
  }
  if (session.status !== "ACTIVE") throw conflict("The bill has been requested, so new orders are paused.", "SESSION_NOT_ACTIVE");
  const at = nowIso();
  const order: Order = {
    id: newId("ord"),
    number: ++d.orderSeq,
    sessionId: session.id,
    tableId: table.id,
    tableLabel: table.label,
    mode,
    placedBy: { participantId: me.id, name: me.name },
    lines,
    subtotal: lines.reduce((s, l) => s + l.lineTotal, 0),
    status: "PLACED",
    delayed: false,
    timeline: [{ status: "PLACED", at, by: { kind: "GUEST", id: me.id, name: me.name } }],
    createdAt: at,
    updatedAt: at,
  };
  d.orders.push(order);
  if (idempotencyKey) d.idempotency.set(`${session.id}:${idempotencyKey}`, order.id);
  log(d, "ORDER", `#${order.number} placed by ${me.name} · ${lines.reduce((s, l) => s + l.qty, 0)} items`, table.label);
  return order;
}

export function placeIndividualOrder(ctx: GuestCtx, lines: CartLineInput[], idempotencyKey?: string) {
  return createOrder(ctx, buildLines(ctx.d, lines), "INDIVIDUAL", idempotencyKey);
}

// ---------------------------------------------------------------- Shared cart

export type SharedCartOp =
  | { op: "add"; line: CartLineInput }
  | { op: "setQty"; lineId: string; qty: number }
  | { op: "remove"; lineId: string };

export function mutateSharedCart(ctx: GuestCtx, action: SharedCartOp) {
  const { d, session, me } = ctx;
  if (session.status !== "ACTIVE") throw conflict("Ordering is paused while the bill is open.");
  const cart = session.sharedCart;
  if (action.op === "add") {
    buildLines(d, [action.line]); // validate
    if (cart.lines.length >= 50) throw badRequest("The table cart is full.");
    cart.lines.push({ ...action.line, addonIds: action.line.addonIds ?? [], id: newId("scl"), addedBy: { id: me.id, name: me.name } });
  } else {
    const line = cart.lines.find((l) => l.id === action.lineId);
    if (!line) throw notFound("That item was already removed from the table cart.");
    if (action.op === "remove" || action.qty <= 0) cart.lines = cart.lines.filter((l) => l.id !== action.lineId);
    else line.qty = Math.min(MAX_QTY, Math.floor(action.qty));
  }
  cart.version++;
  return cart;
}

export function submitSharedCart(ctx: GuestCtx, expectedVersion: number, idempotencyKey?: string) {
  const { d, session } = ctx;
  if (idempotencyKey) {
    const existing = d.idempotency.get(`${session.id}:${idempotencyKey}`);
    if (existing) return d.orders.find((o) => o.id === existing)!;
  }
  const cart = session.sharedCart;
  if (cart.version !== expectedVersion) {
    throw conflict("Someone at your table just changed the shared cart. Please review it and confirm again.", "CART_CHANGED");
  }
  const addedBy = new Map(cart.lines.map((l, i) => [i, l.addedBy.name]));
  const lines = buildLines(d, cart.lines, addedBy);
  const order = createOrder(ctx, lines, "SHARED", idempotencyKey);
  cart.lines = [];
  cart.version++;
  return order;
}

export function cancelOrder(ctx: GuestCtx, orderId: string) {
  const { d, session, me } = ctx;
  const order = d.orders.find((o) => o.id === orderId && o.sessionId === session.id);
  if (!order) throw notFound("Order not found.");
  if (order.placedBy.participantId !== me.id) throw forbidden("Only the person who placed this order can cancel it.");
  if (order.status !== "PLACED") throw conflict("The kitchen has already accepted this order. Please ask your server for help.");
  transition(d, order, "CANCELLED", { kind: "GUEST", id: me.id, name: me.name });
  return order;
}

// ---------------------------------------------------------------- Service requests

const REQUEST_LABEL: Record<ServiceRequestType, string> = {
  CALL_WAITER: "needs a server",
  WATER: "requested water",
  CUTLERY: "requested cutlery",
  NAPKINS: "requested napkins",
  ISSUE: "reported an issue",
};

export function raiseServiceRequest(ctx: GuestCtx, type: ServiceRequestType, note?: string) {
  const { d, session, table, me } = ctx;
  if (!(type in REQUEST_LABEL)) throw badRequest("Unknown request type.");
  if (session.status === "CLOSED") throw conflict("This table session has ended.");
  const dup = d.serviceRequests.find((r) => r.sessionId === session.id && r.type === type && r.status !== "DONE");
  if (dup) return dup;
  const req: ServiceRequest = {
    id: newId("srq"),
    sessionId: session.id,
    tableId: table.id,
    tableLabel: table.label,
    type,
    note: note?.trim().slice(0, 140) || undefined,
    raisedBy: me.name,
    status: "OPEN",
    createdAt: nowIso(),
  };
  d.serviceRequests.push(req);
  log(d, "SERVICE", `${table.name} ${REQUEST_LABEL[type]}`, table.label);
  return req;
}

// ---------------------------------------------------------------- Kitchen / service transitions

const ALLOWED: Record<OrderStatus, OrderStatus[]> = {
  PLACED: ["ACCEPTED", "REJECTED", "CANCELLED"],
  ACCEPTED: ["PREPARING", "READY"],
  PREPARING: ["READY"],
  READY: ["SERVED"],
  SERVED: [],
  REJECTED: [],
  CANCELLED: [],
};

function transition(d: Db, order: Order, to: OrderStatus, by: ActorRef, note?: string) {
  if (!ALLOWED[order.status].includes(to)) {
    throw conflict(`Order #${order.number} is already ${order.status.toLowerCase()}.`, "INVALID_TRANSITION");
  }
  const at = nowIso();
  order.status = to;
  order.updatedAt = at;
  order.timeline.push({ status: to, at, by, note });
  maybeCloseSession(d, order.sessionId);
}

export type KitchenAction =
  | { action: "accept"; etaMins: number }
  | { action: "reject"; reason: string }
  | { action: "start" }
  | { action: "delay"; addMins: number }
  | { action: "ready" }
  | { action: "serve" };

const KITCHEN_ACTIONS = new Set(["accept", "reject", "start", "delay", "ready"]);

export function staffOrderAction(staff: StaffMember, orderId: string, a: KitchenAction) {
  const d = getDb();
  const order = d.orders.find((o) => o.id === orderId);
  if (!order) throw notFound("Order not found.");
  const isKitchen = KITCHEN_ACTIONS.has(a.action);
  if (isKitchen && staff.role === "WAITER") throw forbidden("Only kitchen staff can update preparation.");
  if (!isKitchen && staff.role === "KITCHEN") throw forbidden("Only service staff can mark food as served.");
  const by: ActorRef = { kind: "STAFF", id: staff.id, name: staff.name, role: staff.role };
  const table = d.tables.find((t) => t.id === order.tableId)!;

  switch (a.action) {
    case "accept": {
      const eta = Math.floor(Number(a.etaMins));
      if (!Number.isFinite(eta) || eta < 1 || eta > 120) throw badRequest("ETA must be between 1 and 120 minutes.");
      transition(d, order, "ACCEPTED", by, `ETA ${eta} min`);
      order.etaMins = eta;
      order.readyBy = new Date(Date.now() + eta * 60000).toISOString();
      order.acceptedBy = by;
      log(d, "KITCHEN", `${staff.name} accepted #${order.number} · ETA ${eta}m`, table.label);
      break;
    }
    case "reject": {
      const reason = (a.reason ?? "").trim().slice(0, 120);
      if (!reason) throw badRequest("Please choose a reason so the guest knows what happened.");
      transition(d, order, "REJECTED", by, reason);
      order.rejectReason = reason;
      log(d, "KITCHEN", `${staff.name} rejected #${order.number} — ${reason}`, table.label);
      break;
    }
    case "start":
      transition(d, order, "PREPARING", by);
      log(d, "KITCHEN", `#${order.number} is being prepared`, table.label);
      break;
    case "delay": {
      if (!["ACCEPTED", "PREPARING"].includes(order.status)) throw conflict("Only orders in progress can be delayed.");
      const add = Math.floor(Number(a.addMins));
      if (!Number.isFinite(add) || add < 1 || add > 60) throw badRequest("Delay must be 1–60 minutes.");
      const base = Math.max(Date.now(), order.readyBy ? new Date(order.readyBy).getTime() : Date.now());
      order.readyBy = new Date(base + add * 60000).toISOString();
      order.etaMins = (order.etaMins ?? 0) + add;
      order.delayed = true;
      order.updatedAt = nowIso();
      order.timeline.push({ status: "DELAYED", at: order.updatedAt, by, note: `+${add} min` });
      log(d, "KITCHEN", `#${order.number} delayed by ${add}m`, table.label);
      break;
    }
    case "ready":
      transition(d, order, "READY", by);
      order.markedReadyBy = by;
      log(d, "KITCHEN", `#${order.number} is ready to serve`, table.label);
      break;
    case "serve":
      transition(d, order, "SERVED", by);
      order.servedBy = by;
      log(d, "SERVICE", `${staff.name} served #${order.number}`, table.label);
      break;
    default:
      throw badRequest("Unknown action.");
  }
  return order;
}

export function staffServiceRequestAction(staff: StaffMember, id: string, action: "ack" | "done") {
  const d = getDb();
  if (staff.role === "KITCHEN") throw forbidden();
  const req = d.serviceRequests.find((r) => r.id === id);
  if (!req) throw notFound("Request not found.");
  const by: ActorRef = { kind: "STAFF", id: staff.id, name: staff.name, role: staff.role };
  if (action === "ack") {
    if (req.status !== "OPEN") throw conflict(`${req.acknowledgedBy?.name ?? "Someone"} is already on it.`);
    req.status = "ACKNOWLEDGED";
    req.acknowledgedBy = by;
    req.acknowledgedAt = nowIso();
  } else {
    if (req.status === "DONE") throw conflict("Already completed.");
    req.status = "DONE";
    req.doneBy = by;
    req.doneAt = nowIso();
    req.acknowledgedBy ??= by;
    req.acknowledgedAt ??= req.doneAt;
    log(d, "SERVICE", `${staff.name} resolved ${req.tableLabel} request`, req.tableLabel);
  }
  return req;
}

// ---------------------------------------------------------------- Billing

function sessionOrders(d: Db, sessionId: string) {
  return d.orders.filter((o) => o.sessionId === sessionId);
}

function canRequestBill(d: Db, session: TableSession): { ok: boolean; reason?: string } {
  if (session.status !== "ACTIVE") return { ok: false, reason: "The bill has already been requested." };
  const orders = sessionOrders(d, session.id);
  if (!orders.some((o) => BILLABLE.includes(o.status))) return { ok: false, reason: "Place an order first — there's nothing to bill yet." };
  if (orders.some((o) => o.status === "PLACED")) return { ok: false, reason: "Waiting for the kitchen to confirm your latest order." };
  return { ok: true };
}

function computeBill(d: Db, session: TableSession, previous?: Bill): Bill {
  const lines: BillLine[] = sessionOrders(d, session.id)
    .filter((o) => BILLABLE.includes(o.status))
    .flatMap((o) =>
      o.lines.map((l) => ({
        id: l.id,
        orderId: o.id,
        orderNumber: o.number,
        name: l.name,
        detail: [l.variantName, ...l.addons.map((a) => a.name)].filter(Boolean).join(" · ") || undefined,
        qty: l.qty,
        unitPrice: l.unitPrice,
        total: l.lineTotal,
        orderedBy: l.addedBy ?? o.placedBy.name,
        paidByPaymentId: previous?.lines.find((p) => p.id === l.id)?.paidByPaymentId,
      })),
    );
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const cgst = Math.round((subtotal * d.brand.taxes.cgstPct) / 100);
  const sgst = Math.round((subtotal * d.brand.taxes.sgstPct) / 100);
  const raw = subtotal + cgst + sgst;
  const total = Math.round(raw / 100) * 100;
  const sessionPayments = d.payments.filter((p) => p.sessionId === session.id);
  const paid = sessionPayments.filter((p) => p.status === "SUCCESS").reduce((s, p) => s + p.amount, 0);
  const reserved = sessionPayments.filter((p) => p.status === "PENDING").reduce((s, p) => s + p.amount, 0);
  return {
    id: previous?.id ?? newId("bil"),
    number: previous?.number ?? `EL-${new Date().getFullYear()}-${String(++d.billSeq).padStart(6, "0")}`,
    sessionId: session.id,
    lines,
    subtotal,
    cgst,
    sgst,
    roundOff: total - raw,
    total,
    paid,
    reserved,
    outstanding: Math.max(0, total - paid),
    createdAt: previous?.createdAt ?? nowIso(),
  };
}

function refreshBill(d: Db, sessionId: string) {
  const session = d.sessions.get(sessionId)!;
  const prev = d.bills.get(sessionId);
  if (!prev) return null;
  const bill = computeBill(d, session, prev);
  d.bills.set(sessionId, bill);
  return bill;
}

export function requestBill(ctx: GuestCtx) {
  const { d, session, table, me } = ctx;
  const check = canRequestBill(d, session);
  if (!check.ok) throw conflict(check.reason!);
  session.status = "BILL_REQUESTED";
  session.billRequestedAt = nowIso();
  const bill = computeBill(d, session, d.bills.get(session.id));
  d.bills.set(session.id, bill);
  log(d, "BILL", `${me.name} requested the bill for ${table.name}`, table.label);
  return bill;
}

export function reopenForOrdering(ctx: GuestCtx) {
  const { d, session, table } = ctx;
  if (session.status !== "BILL_REQUESTED") throw conflict("The bill isn't open.");
  const payments = d.payments.filter((p) => p.sessionId === session.id && (p.status === "SUCCESS" || p.status === "PENDING"));
  if (payments.length) throw conflict("A payment has already started, so the bill can't be reopened. Please ask your server.");
  session.status = "ACTIVE";
  session.billRequestedAt = undefined;
  log(d, "BILL", `${table.name} went back to ordering`, table.label);
}

// ---------------------------------------------------------------- Payments

export interface CreatePaymentInput {
  mode: SplitMode;
  parts?: number;
  lineIds?: string[];
  amount?: number; // paise, CUSTOM only
}

export function createPayment(ctx: GuestCtx, input: CreatePaymentInput) {
  const { d, session, me } = ctx;
  if (session.status !== "BILL_REQUESTED") throw conflict("Request the bill before paying.");
  const bill = refreshBill(d, session.id);
  if (!bill) throw conflict("Request the bill before paying.");
  const available = bill.outstanding - bill.reserved;
  if (available <= 0) {
    throw conflict(bill.reserved > 0 ? "Another payment for the remaining amount is in progress." : "This bill is fully paid.");
  }

  let amount: number;
  let lineIds: string[] | undefined;
  switch (input.mode) {
    case "FULL":
      amount = available;
      break;
    case "EQUAL": {
      const parts = Math.floor(Number(input.parts));
      if (!Number.isFinite(parts) || parts < 2 || parts > 20) throw badRequest("Split between 2 and 20 people.");
      amount = Math.min(available, Math.ceil(bill.total / parts / 100) * 100);
      break;
    }
    case "ITEMS": {
      const ids = new Set(input.lineIds ?? []);
      if (!ids.size) throw badRequest("Select at least one item to pay for.");
      const reservedLines = new Set(
        d.payments.filter((p) => p.sessionId === session.id && p.status === "PENDING").flatMap((p) => p.lineIds ?? []),
      );
      const picked = bill.lines.filter((l) => ids.has(l.id));
      if (picked.length !== ids.size) throw badRequest("Some selected items aren't on this bill.");
      if (picked.some((l) => l.paidByPaymentId || reservedLines.has(l.id))) throw conflict("Some selected items are already paid or being paid.");
      const unpaidRemaining = bill.lines.filter((l) => !l.paidByPaymentId && !reservedLines.has(l.id));
      const share = picked.reduce((s, l) => s + l.total, 0);
      amount = picked.length === unpaidRemaining.length ? available : Math.min(available, Math.round((share * bill.total) / bill.subtotal));
      lineIds = picked.map((l) => l.id);
      break;
    }
    case "CUSTOM": {
      const amt = Math.round(Number(input.amount));
      if (!Number.isFinite(amt) || amt < 100) throw badRequest("Enter an amount of at least ₹1.");
      if (amt > available) throw badRequest(`You can pay up to ₹${(available / 100).toFixed(2)}.`);
      amount = amt;
      break;
    }
    default:
      throw badRequest("Choose how you'd like to pay.");
  }

  const reference = `PLT${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  const upi = new URLSearchParams({
    pa: "ember-leaf.sandbox@platora", // sandbox VPA; real merchant VPA comes from the restaurant's gateway
    pn: d.brand.name,
    am: (amount / 100).toFixed(2),
    cu: "INR",
    tr: reference,
    tn: `Bill ${bill.number}`,
  });
  const payment: Payment = {
    id: newId("pay"),
    billId: bill.id,
    sessionId: session.id,
    mode: input.mode,
    amount,
    lineIds,
    payer: { participantId: me.id, name: me.name },
    status: "PENDING",
    reference,
    upiUri: `upi://pay?${upi.toString()}`,
    createdAt: nowIso(),
    expiresAt: new Date(Date.now() + PAYMENT_TTL_MS).toISOString(),
  };
  d.payments.push(payment);
  refreshBill(d, session.id);
  log(d, "PAYMENT", `${me.name} started a ₹${(amount / 100).toFixed(0)} payment`, ctx.table.label);
  return payment;
}

export function cancelPayment(ctx: GuestCtx, paymentId: string) {
  const p = ctx.d.payments.find((x) => x.id === paymentId && x.sessionId === ctx.session.id);
  if (!p) throw notFound("Payment not found.");
  if (p.payer.participantId !== ctx.me.id) throw forbidden();
  if (p.status !== "PENDING") return p;
  p.status = "EXPIRED";
  refreshBill(ctx.d, ctx.session.id);
  return p;
}

function expirePayments(d: Db) {
  const now = Date.now();
  for (const p of d.payments) {
    if (p.status === "PENDING" && new Date(p.expiresAt).getTime() < now) {
      p.status = "EXPIRED";
      refreshBill(d, p.sessionId);
    }
  }
}

/**
 * Called by the (verified) payment gateway webhook. In sandbox mode the demo
 * "Simulate payment" button calls this through /api/dev/payments/[id]/simulate.
 * Idempotent: replays of the same event never double-settle.
 */
export function applyVerifiedPaymentResult(paymentId: string, result: "SUCCESS" | "FAILED") {
  const d = getDb();
  const p = d.payments.find((x) => x.id === paymentId);
  if (!p) throw notFound("Payment not found.");
  if (p.status !== "PENDING") return p;
  p.status = result;
  p.verifiedAt = nowIso();
  const bill = d.bills.get(p.sessionId);
  if (result === "SUCCESS" && bill && p.lineIds) {
    for (const l of bill.lines) if (p.lineIds.includes(l.id)) l.paidByPaymentId = p.id;
  }
  const updated = refreshBill(d, p.sessionId);
  const session = d.sessions.get(p.sessionId)!;
  const table = d.tables.find((t) => t.id === session.tableId)!;
  log(d, "PAYMENT", `${p.payer.name}'s ₹${(p.amount / 100).toFixed(0)} payment ${result === "SUCCESS" ? "succeeded" : "failed"}`, table.label);
  if (updated && updated.outstanding === 0 && session.status === "BILL_REQUESTED") {
    session.status = "SETTLED";
    session.settledAt = nowIso();
    log(d, "BILL", `${table.name} bill settled · ₹${(updated.total / 100).toFixed(0)}`, table.label);
    maybeCloseSession(d, session.id);
  }
  return p;
}

function maybeCloseSession(d: Db, sessionId: string) {
  const s = d.sessions.get(sessionId);
  if (!s || s.status !== "SETTLED") return;
  const pending = sessionOrders(d, sessionId).some((o) => ACTIVE_ORDER.includes(o.status));
  if (pending) return;
  s.status = "CLOSED";
  s.closedAt = nowIso();
  if (d.activeSessionByTable.get(s.tableId) === s.id) d.activeSessionByTable.delete(s.tableId);
  for (const r of d.serviceRequests) if (r.sessionId === s.id && r.status !== "DONE") r.status = "DONE";
  const table = d.tables.find((t) => t.id === s.tableId)!;
  log(d, "SESSION", `${table.name} is free again`, table.label);
}

export function leaveFeedback(ctx: GuestCtx, rating: number, comment?: string) {
  const r = Math.round(Number(rating));
  if (r < 1 || r > 5) throw badRequest("Rating must be 1–5.");
  ctx.session.feedback ??= [];
  ctx.session.feedback.push({ rating: r, comment: comment?.trim().slice(0, 300) || undefined, by: ctx.me.name, at: nowIso() });
}

// ---------------------------------------------------------------- Views

export function guestView(ctx: GuestCtx): GuestSessionView {
  const { d, session, table, me } = ctx;
  const bill = session.status === "ACTIVE" ? null : refreshBill(d, session.id);
  const { feedback: _feedback, ...sessionPublic } = session;
  void _feedback;
  return {
    table,
    session: sessionPublic,
    me,
    orders: sessionOrders(d, session.id).sort((a, b) => b.number - a.number),
    bill,
    payments: d.payments.filter((p) => p.sessionId === session.id),
    serviceRequests: d.serviceRequests.filter((r) => r.sessionId === session.id),
    canOrder: session.status === "ACTIVE",
    canRequestBill: canRequestBill(d, session),
    sandboxPayments: isSandboxPayments(),
  };
}

function prepMinutes(o: Order) {
  const acc = o.timeline.find((t) => t.status === "ACCEPTED");
  const rdy = o.timeline.find((t) => t.status === "READY");
  if (!acc || !rdy) return null;
  return (new Date(rdy.at).getTime() - new Date(acc.at).getTime()) / 60000;
}

export function staffBoard(me: StaffMember): StaffBoard {
  const d = getDb();
  const isManager = me.role === "MANAGER";
  const showMoney = me.role !== "KITCHEN";

  const tables: TableOverview[] = d.tables.map((table) => {
    const sid = d.activeSessionByTable.get(table.id);
    const s = sid ? d.sessions.get(sid) : undefined;
    if (!s) return { table, session: null, state: "AVAILABLE", orders: [], openRequests: 0, readyToServe: 0, bill: null };
    const orders = sessionOrders(d, s.id).sort((a, b) => b.number - a.number);
    const openRequests = d.serviceRequests.filter((r) => r.sessionId === s.id && r.status !== "DONE").length;
    const readyToServe = orders.filter((o) => o.status === "READY").length;
    const bill = d.bills.get(s.id);
    const pendingPay = d.payments.some((p) => p.sessionId === s.id && p.status === "PENDING");
    const state: TableOverview["state"] =
      s.status === "SETTLED" ? "SETTLED"
      : pendingPay ? "PAYMENT_PENDING"
      : s.status === "BILL_REQUESTED" ? "BILL_REQUESTED"
      : openRequests || readyToServe ? "ATTENTION"
      : "ACTIVE";
    const { sharedCart: _c, feedback: _f, ...rest } = s;
    void _c;
    void _f;
    return {
      table,
      session: { ...rest, guestCount: s.participants.length },
      state,
      orders,
      openRequests,
      readyToServe,
      bill: bill && showMoney && s.status !== "ACTIVE" ? { total: bill.total, paid: bill.paid, outstanding: bill.outstanding } : null,
    };
  });

  const orders = [...d.orders].sort((a, b) => b.number - a.number);
  const prepTimes = orders.map(prepMinutes).filter((x): x is number => x !== null);
  const salesToday = d.payments.filter((p) => p.status === "SUCCESS").reduce((s, p) => s + p.amount, 0);

  return {
    serverTime: nowIso(),
    brand: { name: d.brand.name, logoUrl: d.brand.logoUrl, address: d.brand.address, colors: d.brand.colors },
    me,
    orders,
    tables,
    serviceRequests: d.serviceRequests.filter((r) => r.status !== "DONE" || isManager).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    staff: d.staff.map(({ id, code, name, role }) => ({ id, code, name, role })),
    activity: isManager ? d.activity.slice(0, 60) : [],
    stats: {
      activeTables: tables.filter((t) => t.session).length,
      totalTables: tables.length,
      ordersToday: orders.length,
      placed: orders.filter((o) => o.status === "PLACED").length,
      inKitchen: orders.filter((o) => o.status === "ACCEPTED" || o.status === "PREPARING").length,
      ready: orders.filter((o) => o.status === "READY").length,
      served: orders.filter((o) => o.status === "SERVED").length,
      rejected: orders.filter((o) => o.status === "REJECTED" || o.status === "CANCELLED").length,
      openRequests: d.serviceRequests.filter((r) => r.status !== "DONE").length,
      avgPrepMins: prepTimes.length ? Math.round(prepTimes.reduce((a, b) => a + b, 0) / prepTimes.length) : null,
      salesToday: isManager ? salesToday : 0,
      guestsSeated: tables.reduce((s, t) => s + (t.session?.guestCount ?? 0), 0),
    },
  };
}
