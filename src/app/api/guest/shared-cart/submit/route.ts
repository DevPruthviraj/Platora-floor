import { submitSharedCart } from "@/lib/server/domain";
import { guestFrom, handle, ok, readJson } from "@/lib/server/http";

export async function POST(req: Request) {
  return handle(async () => {
    const ctx = guestFrom(req);
    const body = await readJson<{ version?: number }>(req);
    const order = submitSharedCart(ctx, Number(body.version), req.headers.get("idempotency-key") ?? undefined);
    return ok(order, { status: 201 });
  });
}
