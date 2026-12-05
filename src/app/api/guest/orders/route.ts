import { placeIndividualOrder } from "@/lib/server/domain";
import { guestFrom, handle, ok, readJson } from "@/lib/server/http";
import type { CartLineInput } from "@/lib/types";

export async function POST(req: Request) {
  return handle(async () => {
    const ctx = guestFrom(req);
    const body = await readJson<{ lines?: CartLineInput[] }>(req);
    const order = placeIndividualOrder(ctx, body.lines ?? [], req.headers.get("idempotency-key") ?? undefined);
    return ok(order, { status: 201 });
  });
}
