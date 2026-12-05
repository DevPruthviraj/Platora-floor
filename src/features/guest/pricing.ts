import type { CartLineInput, MenuItem } from "@/lib/types";

export function unitPrice(item: MenuItem, variantId?: string, addonIds: string[] = []) {
  let price = item.price;
  if (item.variants?.length) price = (item.variants.find((v) => v.id === variantId) ?? item.variants[0]!).price;
  for (const g of item.addonGroups ?? []) for (const o of g.options) if (addonIds.includes(o.id)) price += o.price;
  return price;
}

export function lineDetail(item: MenuItem, line: Pick<CartLineInput, "variantId" | "addonIds">) {
  const parts: string[] = [];
  if (item.variants?.length) parts.push((item.variants.find((v) => v.id === line.variantId) ?? item.variants[0]!).name);
  for (const g of item.addonGroups ?? []) for (const o of g.options) if (line.addonIds.includes(o.id)) parts.push(o.name);
  return parts.join(" · ");
}

export function lineKey(l: Pick<CartLineInput, "itemId" | "variantId" | "addonIds" | "note">) {
  return [l.itemId, l.variantId ?? "", [...l.addonIds].sort().join("+"), l.note ?? ""].join("|");
}

export const isCustomisable = (item: MenuItem) => !!(item.variants?.length || item.addonGroups?.length);
