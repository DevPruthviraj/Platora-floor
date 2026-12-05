import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { StaffMember, StaffRole } from "@/lib/types";
import { forbidden, tooMany, unauthorized } from "./errors";
import { db, verifyPin } from "./store";

export const STAFF_COOKIE = "pf_staff";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // one shift
const MAX_ATTEMPTS = 5;
const LOCK_MS = 5 * 60 * 1000;

function sign(payload: string) {
  return createHmac("sha256", db().sessionSecret).update(payload).digest("base64url");
}

function encode(staffId: string) {
  const payload = Buffer.from(JSON.stringify({ sid: staffId, exp: Date.now() + SESSION_TTL_MS })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decode(value: string | undefined): string | null {
  if (!value) return null;
  const [payload, sig] = value.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const { sid, exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { sid: string; exp: number };
    return exp > Date.now() ? sid : null;
  } catch {
    return null;
  }
}

export async function login(code: string, pin: string) {
  const d = db();
  const key = code.trim().toUpperCase();
  const attempt = d.loginAttempts.get(key);
  if (attempt && attempt.until > Date.now()) throw tooMany("Too many wrong PINs. Try again in a few minutes.");

  const staff = d.staff.find((s) => s.code === key);
  const ok = !!staff && /^\d{4}$/.test(pin) && verifyPin(pin, staff.pinSalt, staff.pinHash);
  if (!ok || !staff) {
    const count = (attempt && attempt.until <= Date.now() ? 0 : (attempt?.count ?? 0)) + 1;
    d.loginAttempts.set(key, { count, until: count >= MAX_ATTEMPTS ? Date.now() + LOCK_MS : 0 });
    throw unauthorized("Staff ID or PIN is incorrect.");
  }
  d.loginAttempts.delete(key);

  const jar = await cookies();
  jar.set(STAFF_COOKIE, encode(staff.id), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  return publicStaff(staff);
}

export async function logout() {
  (await cookies()).delete(STAFF_COOKIE);
}

function publicStaff(s: StaffMember): StaffMember {
  return { id: s.id, code: s.code, name: s.name, role: s.role };
}

export async function currentStaff(): Promise<StaffMember | null> {
  const sid = decode((await cookies()).get(STAFF_COOKIE)?.value);
  if (!sid) return null;
  const staff = db().staff.find((s) => s.id === sid);
  return staff ? publicStaff(staff) : null;
}

/** Server-side RBAC gate for every staff endpoint. */
export async function requireStaff(...roles: StaffRole[]) {
  const staff = await currentStaff();
  if (!staff) throw unauthorized();
  if (roles.length && !roles.includes(staff.role)) throw forbidden();
  return staff;
}
