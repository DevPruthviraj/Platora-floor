import { cancelPayment } from "@/lib/server/domain";
import { guestFrom, handle, ok } from "@/lib/server/http";

export async function POST(req: Request, ctx: RouteContext<"/api/guest/payments/[id]/cancel">) {
  return handle(async () => {
    const { id } = await ctx.params;
    return ok(cancelPayment(guestFrom(req), id));
  });
}
