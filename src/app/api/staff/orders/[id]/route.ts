import { requireStaff } from "@/lib/server/auth";
import { staffOrderAction, type KitchenAction } from "@/lib/server/domain";
import { handle, ok, readJson } from "@/lib/server/http";

export async function POST(req: Request, ctx: RouteContext<"/api/staff/orders/[id]">) {
  return handle(async () => {
    const staff = await requireStaff();
    const { id } = await ctx.params;
    const body = await readJson<KitchenAction>(req);
    return ok(staffOrderAction(staff, id, body));
  });
}
