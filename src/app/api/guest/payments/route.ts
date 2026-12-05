import { createPayment, type CreatePaymentInput } from "@/lib/server/domain";
import { guestFrom, handle, ok, readJson } from "@/lib/server/http";

export async function POST(req: Request) {
  return handle(async () => {
    const ctx = guestFrom(req);
    const body = await readJson<CreatePaymentInput>(req);
    return ok(createPayment(ctx, body), { status: 201 });
  });
}
