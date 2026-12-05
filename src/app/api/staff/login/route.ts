import { login } from "@/lib/server/auth";
import { handle, ok, rateLimit, readJson } from "@/lib/server/http";

export async function POST(req: Request) {
  return handle(async () => {
    rateLimit(req, "login", 20);
    const body = await readJson<{ code?: string; pin?: string }>(req);
    const staff = await login(String(body.code ?? ""), String(body.pin ?? ""));
    return ok({ staff });
  });
}
