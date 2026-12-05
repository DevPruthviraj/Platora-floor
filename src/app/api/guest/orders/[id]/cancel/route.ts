import { cancelOrder } from "@/lib/server/domain";
import { guestFrom, handle, ok } from "@/lib/server/http";

export async function POST(req: Request, ctx: RouteContext<"/api/guest/orders/[id]/cancel">) {
  return handle(async () => {
    const { id } = await ctx.params;
    return ok(cancelOrder(guestFrom(req), id));
  });
}
