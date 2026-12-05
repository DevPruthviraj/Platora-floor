import { resolveQr } from "@/lib/server/domain";
import { handle, ok, rateLimit } from "@/lib/server/http";

/** Resolves an opaque table QR token to tenant branding + table. Rate limited. */
export async function GET(req: Request, ctx: RouteContext<"/api/public/qr/[token]">) {
  return handle(async () => {
    rateLimit(req, "qr", 60);
    const { token } = await ctx.params;
    return ok(resolveQr(token));
  });
}
