import { joinSession } from "@/lib/server/domain";
import { handle, ok, rateLimit, readJson } from "@/lib/server/http";

export async function POST(req: Request) {
  return handle(async () => {
    rateLimit(req, "join", 30);
    const body = await readJson<{ qrToken?: string; name?: string }>(req);
    const result = joinSession(
      String(body.qrToken ?? ""),
      String(body.name ?? ""),
      req.headers.get("x-guest-token") ?? undefined,
    );
    return ok(result);
  });
}
