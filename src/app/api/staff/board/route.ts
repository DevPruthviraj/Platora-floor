import { requireStaff } from "@/lib/server/auth";
import { staffBoard } from "@/lib/server/domain";
import { handle, ok } from "@/lib/server/http";

/** One live snapshot for kitchen, waiter and manager screens (filtered by role). */
export async function GET() {
  return handle(async () => ok(staffBoard(await requireStaff())));
}
