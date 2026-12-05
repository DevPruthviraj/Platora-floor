import { guestView } from "@/lib/server/domain";
import { guestFrom, handle, ok } from "@/lib/server/http";

export async function GET(req: Request) {
  return handle(() => ok(guestView(guestFrom(req))));
}
