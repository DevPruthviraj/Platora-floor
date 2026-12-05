import { requireStaff } from "@/lib/server/auth";
import { staffServiceRequestAction } from "@/lib/server/domain";
import { badRequest } from "@/lib/server/errors";
import { handle, ok, readJson } from "@/lib/server/http";

export async function POST(req: Request, ctx: RouteContext<"/api/staff/service-requests/[id]">) {
  return handle(async () => {
    const staff = await requireStaff("WAITER", "MANAGER");
    const { id } = await ctx.params;
    const { action } = await readJson<{ action?: string }>(req);
    if (action !== "ack" && action !== "done") throw badRequest("Unknown action.");
    return ok(staffServiceRequestAction(staff, id, action));
  });
}
