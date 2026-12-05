import { requireStaff } from "@/lib/server/auth";
import { handle, ok } from "@/lib/server/http";

export async function GET() {
  return handle(async () => ok({ staff: await requireStaff() }));
}
