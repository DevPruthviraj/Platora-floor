import "server-only";
import { randomBytes, scryptSync, timingSafeEqual, createHash } from "node:crypto";
import { DEMO_TENANT } from "@/config/tenant";
import type {
  ActivityEvent,
  Bill,
  BrandProfile,
  DiningTable,
  MenuPayload,
  Order,
  Payment,
  ServiceRequest,
  StaffMember,
  TableSession,
} from "@/lib/types";
import { SEED_CATEGORIES, SEED_MENU, SEED_QR_TOKENS, SEED_STAFF, SEED_TABLES } from "./seed";

/**
 * In-memory data store used until the real backend exists.
 * Kept on globalThis so it survives hot reloads in development.
 * Everything here maps 1:1 to tables in the blueprint's data model.
 */
export interface Db {
  brand: BrandProfile;
  tables: DiningTable[];
  qrTokens: Map<string, string>; // token -> tableId
  menu: MenuPayload;
  staff: (StaffMember & { pinSalt: string; pinHash: string })[];
  sessions: Map<string, TableSession>;
  activeSessionByTable: Map<string, string>;
  guestTokens: Map<string, { participantId: string; sessionId: string }>; // sha256(token) -> participant
  orders: Order[];
  orderSeq: number;
  bills: Map<string, Bill>; // sessionId -> bill
  billSeq: number;
  payments: Payment[];
  serviceRequests: ServiceRequest[];
  activity: ActivityEvent[];
  idempotency: Map<string, string>;
  sessionSecret: Buffer;
  loginAttempts: Map<string, { count: number; until: number }>;
  seeded: boolean;
}

export function hashPin(pin: string, salt: string) {
  return scryptSync(pin, salt, 32).toString("hex");
}

export function verifyPin(pin: string, salt: string, hash: string) {
  const a = Buffer.from(hashPin(pin, salt), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export function newId(prefix: string) {
  return `${prefix}_${randomBytes(8).toString("hex")}`;
}

export function newToken(bytes = 24) {
  return randomBytes(bytes).toString("base64url");
}

function createDb(): Db {
  const secretFromEnv = process.env.PLATORA_SESSION_SECRET;
  return {
    brand: DEMO_TENANT,
    tables: SEED_TABLES,
    qrTokens: new Map(Object.entries(SEED_QR_TOKENS).map(([tableId, token]) => [token, tableId])),
    menu: { categories: SEED_CATEGORIES, items: SEED_MENU },
    staff: SEED_STAFF.map(({ pin, ...s }) => {
      const pinSalt = randomBytes(16).toString("hex");
      return { ...s, pinSalt, pinHash: hashPin(pin, pinSalt) };
    }),
    sessions: new Map(),
    activeSessionByTable: new Map(),
    guestTokens: new Map(),
    orders: [],
    orderSeq: 1000,
    bills: new Map(),
    billSeq: 100,
    payments: [],
    serviceRequests: [],
    activity: [],
    idempotency: new Map(),
    sessionSecret: secretFromEnv ? Buffer.from(secretFromEnv) : randomBytes(32),
    loginAttempts: new Map(),
    seeded: false,
  };
}

const g = globalThis as unknown as { __platoraDb?: Db };

export function db(): Db {
  if (!g.__platoraDb) g.__platoraDb = createDb();
  return g.__platoraDb;
}

export const isSandboxPayments = () => process.env.PLATORA_SANDBOX_PAYMENTS !== "off";
export const isDemoMode = () => process.env.PLATORA_DEMO !== "off";
