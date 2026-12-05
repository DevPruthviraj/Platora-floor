import { raiseServiceRequest } from "@/lib/server/domain";
import { guestFrom, handle, ok, rateLimit, readJson } from "@/lib/server/http";
import type { ServiceRequestType } from "@/lib/types";

export async function POST(req: Request) {
  return handle(async () => {
    rateLimit(req, "service", 20);
    const ctx = guestFrom(req);
    const body = await readJson<{ type?: ServiceRequestType; note?: string }>(req);
    return ok(raiseServiceRequest(ctx, body.type as ServiceRequestType, body.note), { status: 201 });
  });
}
