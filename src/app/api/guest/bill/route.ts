import { reopenForOrdering, requestBill } from "@/lib/server/domain";
import { badRequest } from "@/lib/server/errors";
import { guestFrom, handle, ok, readJson } from "@/lib/server/http";

export async function POST(req: Request) {
  return handle(async () => {
    const ctx = guestFrom(req);
    const { action } = await readJson<{ action?: "request" | "reopen" }>(req);
    if (action === "request") return ok(requestBill(ctx));
    if (action === "reopen") {
      reopenForOrdering(ctx);
      return ok({ ok: true });
    }
    throw badRequest("Unknown bill action.");
  });
}
