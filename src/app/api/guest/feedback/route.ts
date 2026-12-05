import { leaveFeedback } from "@/lib/server/domain";
import { guestFrom, handle, ok, readJson } from "@/lib/server/http";

export async function POST(req: Request) {
  return handle(async () => {
    const ctx = guestFrom(req);
    const body = await readJson<{ rating?: number; comment?: string }>(req);
    leaveFeedback(ctx, Number(body.rating), body.comment);
    return ok({ ok: true });
  });
}
