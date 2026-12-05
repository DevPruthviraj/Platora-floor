/**
 * Shared domain types for Platora Floor.
 * Money is always an integer number of paise (1 INR = 100 paise) to avoid float errors.
 * These shapes are the contract the real backend will implement later.
 */

export type Paise = number;

// ---------- Tenant / brand ----------

export interface BrandProfile {
  tenantId: string;
  branchId: string;
  name: string;
  shortName: string;
  tagline: string;
  logoUrl: string;
  cuisine: string;
  address: string;
  phone: string;
  gstin: string;
  currency: "INR";
  colors: {
    brand: string;
    brandStrong: string;
    brandSoft: string;
    brandInk: string;
    accent: string;
    accentInk: string;
  };
  taxes: { cgstPct: number; sgstPct: number };
  openingHours: string;
}

// ---------- Tables ----------

export interface DiningTable {
  id: string;
  label: string; // "T5"
  name: string; // "Table 5"
  area: string; // "Indoor" | "Patio" ...
  seats: number;
}

// ---------- Menu ----------

export type Diet = "VEG" | "NON_VEG" | "EGG";
export type ItemTag = "BESTSELLER" | "CHEF_SPECIAL" | "NEW" | "SPICY";

export interface MenuVariant {
  id: string;
  name: string;
  price: Paise; // absolute price of this variant
}

export interface MenuAddon {
  id: string;
  name: string;
  price: Paise;
}

export interface MenuAddonGroup {
  id: string;
  name: string;
  max: number;
  options: MenuAddon[];
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: Paise; // base price (used when there are no variants)
  diet: Diet;
  tags: ItemTag[];
  available: boolean;
  prepMins: number;
  variants?: MenuVariant[];
  addonGroups?: MenuAddonGroup[];
  art: ItemArt;
}

/** Placeholder artwork until real photos are uploaded from the Studio portal. */
export interface ItemArt {
  icon: ArtIcon;
  from: string;
  to: string;
}

export type ArtIcon =
  | "soup"
  | "salad"
  | "flame"
  | "pizza"
  | "sandwich"
  | "wheat"
  | "drumstick"
  | "fish"
  | "leaf"
  | "coffee"
  | "cup"
  | "cake"
  | "icecream"
  | "cookie";

export interface MenuCategory {
  id: string;
  name: string;
  blurb: string;
}

export interface MenuPayload {
  categories: MenuCategory[];
  items: MenuItem[];
}

// ---------- Cart / orders ----------

export interface CartLineInput {
  itemId: string;
  variantId?: string;
  addonIds: string[];
  qty: number;
  note?: string;
}

export interface OrderLine {
  id: string;
  itemId: string;
  name: string;
  diet: Diet;
  variantName?: string;
  addons: { name: string; price: Paise }[];
  unitPrice: Paise; // snapshot at order time (variant + addons)
  qty: number;
  note?: string;
  lineTotal: Paise;
  addedBy?: string; // shared cart: participant name
}

export type OrderStatus =
  | "PLACED"
  | "ACCEPTED"
  | "PREPARING"
  | "READY"
  | "SERVED"
  | "REJECTED"
  | "CANCELLED";

export type OrderMode = "INDIVIDUAL" | "SHARED";

export interface ActorRef {
  kind: "GUEST" | "STAFF" | "SYSTEM";
  id?: string;
  name: string;
  role?: StaffRole;
}

export interface TimelineEntry {
  status: OrderStatus | "DELAYED";
  at: string; // ISO
  by: ActorRef;
  note?: string;
}

export interface Order {
  id: string;
  number: number;
  sessionId: string;
  tableId: string;
  tableLabel: string;
  mode: OrderMode;
  placedBy: { participantId: string; name: string };
  lines: OrderLine[];
  subtotal: Paise;
  status: OrderStatus;
  etaMins?: number;
  readyBy?: string; // ISO time the kitchen promised
  delayed: boolean;
  rejectReason?: string;
  acceptedBy?: ActorRef;
  markedReadyBy?: ActorRef;
  servedBy?: ActorRef;
  timeline: TimelineEntry[];
  createdAt: string;
  updatedAt: string;
}

// ---------- Table session ----------

export type SessionStatus = "ACTIVE" | "BILL_REQUESTED" | "SETTLED" | "CLOSED";

export interface Participant {
  id: string;
  name: string;
  joinedAt: string;
}

export interface SharedCart {
  version: number;
  lines: (CartLineInput & { id: string; addedBy: { id: string; name: string } })[];
}

export interface TableSession {
  id: string;
  tableId: string;
  status: SessionStatus;
  participants: Participant[];
  sharedCart: SharedCart;
  openedAt: string;
  billRequestedAt?: string;
  settledAt?: string;
  closedAt?: string;
  feedback?: { rating: number; comment?: string; by: string; at: string }[];
}

// ---------- Billing / payments ----------

export interface BillLine {
  id: string;
  orderId: string;
  orderNumber: number;
  name: string;
  detail?: string;
  qty: number;
  unitPrice: Paise;
  total: Paise;
  orderedBy: string;
  paidByPaymentId?: string;
}

export interface Bill {
  id: string;
  number: string;
  sessionId: string;
  lines: BillLine[];
  subtotal: Paise;
  cgst: Paise;
  sgst: Paise;
  roundOff: Paise;
  total: Paise;
  paid: Paise;
  reserved: Paise; // amount held by pending payments
  outstanding: Paise;
  createdAt: string;
}

export type SplitMode = "FULL" | "EQUAL" | "ITEMS" | "CUSTOM";
export type PaymentStatus = "PENDING" | "SUCCESS" | "FAILED" | "EXPIRED";

export interface Payment {
  id: string;
  billId: string;
  sessionId: string;
  mode: SplitMode;
  amount: Paise;
  lineIds?: string[];
  payer: { participantId: string; name: string };
  status: PaymentStatus;
  reference: string;
  upiUri: string;
  createdAt: string;
  expiresAt: string;
  verifiedAt?: string;
}

// ---------- Service requests ----------

export type ServiceRequestType = "CALL_WAITER" | "WATER" | "CUTLERY" | "NAPKINS" | "ISSUE";
export type ServiceRequestStatus = "OPEN" | "ACKNOWLEDGED" | "DONE";

export interface ServiceRequest {
  id: string;
  sessionId: string;
  tableId: string;
  tableLabel: string;
  type: ServiceRequestType;
  note?: string;
  raisedBy: string;
  status: ServiceRequestStatus;
  createdAt: string;
  acknowledgedBy?: ActorRef;
  acknowledgedAt?: string;
  doneBy?: ActorRef;
  doneAt?: string;
}

// ---------- Staff ----------

export type StaffRole = "KITCHEN" | "WAITER" | "MANAGER";

export interface StaffMember {
  id: string;
  code: string; // login id, e.g. "K-101"
  name: string;
  role: StaffRole;
}

export interface ActivityEvent {
  id: string;
  at: string;
  kind: "ORDER" | "KITCHEN" | "SERVICE" | "BILL" | "PAYMENT" | "SESSION";
  text: string;
  tableLabel?: string;
}

// ---------- API view models ----------

export interface GuestSessionView {
  table: DiningTable;
  session: Omit<TableSession, "feedback">;
  me: Participant;
  orders: Order[];
  bill: Bill | null;
  payments: Payment[];
  serviceRequests: ServiceRequest[];
  canOrder: boolean;
  canRequestBill: { ok: boolean; reason?: string };
  sandboxPayments: boolean;
}

export interface TableOverview {
  table: DiningTable;
  session: (Omit<TableSession, "sharedCart" | "feedback"> & { guestCount: number }) | null;
  state: "AVAILABLE" | "ACTIVE" | "ATTENTION" | "BILL_REQUESTED" | "PAYMENT_PENDING" | "SETTLED";
  orders: Order[];
  openRequests: number;
  readyToServe: number;
  bill: Pick<Bill, "total" | "paid" | "outstanding"> | null;
}

export interface StaffBoard {
  serverTime: string;
  brand: Pick<BrandProfile, "name" | "logoUrl" | "address" | "colors">;
  me: StaffMember;
  orders: Order[]; // active + today
  tables: TableOverview[];
  serviceRequests: ServiceRequest[];
  staff: StaffMember[];
  activity: ActivityEvent[];
  stats: {
    activeTables: number;
    totalTables: number;
    ordersToday: number;
    placed: number;
    inKitchen: number;
    ready: number;
    served: number;
    rejected: number;
    openRequests: number;
    avgPrepMins: number | null;
    salesToday: Paise;
    guestsSeated: number;
  };
}
