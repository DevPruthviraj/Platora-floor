import { logout } from "@/lib/server/auth";
import { handle, ok } from "@/lib/server/http";

export async function POST() {
  return handle(async () => {
    await logout();
    return ok({ ok: true });
  });
}
