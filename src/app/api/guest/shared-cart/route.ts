import { mutateSharedCart, type SharedCartOp } from "@/lib/server/domain";
import { guestFrom, handle, ok, readJson } from "@/lib/server/http";

export async function POST(req: Request) {
  return handle(async () => {
    const ctx = guestFrom(req);
    const body = await readJson<SharedCartOp>(req);
    return ok(mutateSharedCart(ctx, body));
  });
}
