import { applyVerifiedPaymentResult } from "@/lib/server/domain";
import { forbidden, notFound } from "@/lib/server/errors";
import { guestFrom, handle, ok, readJson } from "@/lib/server/http";
import { isSandboxPayments } from "@/lib/server/store";

/**
 * SANDBOX ONLY. Stands in for the payment gateway's signed webhook so the full
 * bill → pay → settle flow can be demonstrated without a real gateway.
 * Disabled when PLATORA_SANDBOX_PAYMENTS=off.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/dev/payments/[id]/simulate">) {
  return handle(async () => {
    if (!isSandboxPayments()) throw notFound();
    const guest = guestFrom(req);
    const { id } = await ctx.params;
    const payment = guest.d.payments.find((p) => p.id === id);
    if (!payment || payment.sessionId !== guest.session.id) throw forbidden();
    const { result } = await readJson<{ result?: "SUCCESS" | "FAILED" }>(req);
    return ok(applyVerifiedPaymentResult(id, result === "FAILED" ? "FAILED" : "SUCCESS"));
  });
}
