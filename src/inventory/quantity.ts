import { InventoryParseError } from "./types.ts";

/** Parse a quantity such as "1,250": BrickLink exports put thousands commas in QTY. */
export function parseQuantity(raw: string, context: string): number {
  const cleaned = raw.replaceAll(",", "").trim();
  if (!/^\d+$/.test(cleaned)) {
    throw new InventoryParseError(`${context}: quantity "${raw}" is not a whole number.`);
  }
  return Number.parseInt(cleaned, 10);
}
