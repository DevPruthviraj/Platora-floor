import { getMenu, resolveQr } from "@/lib/server/domain";
import { badRequest } from "@/lib/server/errors";
import { handle, ok, rateLimit } from "@/lib/server/http";

export async function GET(req: Request) {
  return handle(async () => {
    rateLimit(req, "menu", 120);
    const token = new URL(req.url).searchParams.get("token");
    if (!token) throw badRequest("Missing table token.");
    resolveQr(token); // tenant + table must be valid before we expose the menu
    return ok(getMenu());
  });
}
