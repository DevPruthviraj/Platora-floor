"use client";

export class ApiClientError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export interface GuestAuth {
  qrToken: string;
  guestToken?: string | null;
}

interface Options {
  method?: "GET" | "POST";
  body?: unknown;
  guest?: GuestAuth;
  idempotencyKey?: string;
  signal?: AbortSignal;
}

/** Thin fetch wrapper: JSON in/out, typed errors, guest headers, idempotency keys. */
export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (opts.guest) {
    headers["x-qr-token"] = opts.guest.qrToken;
    if (opts.guest.guestToken) headers["x-guest-token"] = opts.guest.guestToken;
  }
  if (opts.idempotencyKey) headers["Idempotency-Key"] = opts.idempotencyKey;

  let res: Response;
  try {
    res = await fetch(path, {
      method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"),
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      credentials: "same-origin",
      cache: "no-store",
      signal: opts.signal,
    });
  } catch {
    throw new ApiClientError(0, "NETWORK", "You seem to be offline. Check your connection and try again.");
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const e = (data as { error?: { code: string; message: string } } | null)?.error;
    throw new ApiClientError(res.status, e?.code ?? "HTTP_ERROR", e?.message ?? "Something went wrong. Please try again.");
  }
  return data as T;
}

export function idempotencyKey() {
  return crypto.randomUUID();
}

export function errorMessage(err: unknown) {
  return err instanceof Error ? err.message : "Something went wrong.";
}
