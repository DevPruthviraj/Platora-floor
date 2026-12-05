import "server-only";
import { unstable_rethrow } from "next/navigation";
import { connection, NextResponse } from "next/server";
import { ApiError, badRequest, tooMany } from "./errors";
import { authGuest } from "./domain";

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, {
    ...init,
    headers: { "Cache-Control": "no-store", ...(init?.headers ?? {}) },
  });
}

/**
 * Wraps a handler so domain errors become clean JSON responses (never stack traces).
 * API routes always run per request (`connection()`), and Next.js control-flow
 * errors are rethrown instead of being swallowed.
 */
export async function handle(fn: () => Promise<Response> | Response) {
  await connection();
  try {
    return await fn();
  } catch (err) {
    unstable_rethrow(err);
    if (err instanceof ApiError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    console.error("[platora] unhandled API error", err);
    return NextResponse.json(
      { error: { code: "INTERNAL", message: "Something went wrong on our side. Please try again." } },
      { status: 500 },
    );
  }
}

export async function readJson<T>(req: Request): Promise<T> {
  try {
    const body = await req.json();
    if (!body || typeof body !== "object") throw new Error();
    return body as T;
  } catch {
    throw badRequest("Invalid request body.");
  }
}

export function guestFrom(req: Request) {
  return authGuest(req.headers.get("x-qr-token"), req.headers.get("x-guest-token"));
}

// Simple fixed-window rate limiter for public endpoints (per IP + bucket).
const g = globalThis as unknown as { __platoraRate?: Map<string, { n: number; reset: number }> };
const buckets = (g.__platoraRate ??= new Map());

export function rateLimit(req: Request, bucket: string, limit: number, windowMs = 60_000) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const cur = buckets.get(key);
  if (!cur || cur.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs });
    return;
  }
  if (++cur.n > limit) throw tooMany();
}
