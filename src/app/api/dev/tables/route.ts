import { connection } from "next/server";
import { notFound } from "@/lib/server/errors";
import { handle, ok } from "@/lib/server/http";
import { db, isDemoMode } from "@/lib/server/store";

/** DEMO ONLY: lists table QR links for the launcher page. Disabled with PLATORA_DEMO=off. */
export async function GET() {
  return handle(async () => {
    await connection();
    if (!isDemoMode()) throw notFound();
    const d = db();
    const tokens = new Map([...d.qrTokens.entries()].map(([token, tableId]) => [tableId, token]));
    return ok({
      brand: { name: d.brand.name, logoUrl: d.brand.logoUrl },
      tables: d.tables.map((t) => ({ ...t, token: tokens.get(t.id)! })),
    });
  });
}
