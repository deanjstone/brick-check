import { parseInventoryCsv } from "./csv.ts";
import { lineKey, mergeLines } from "./key.ts";
import { parseInventoryXml } from "./xml.ts";
import type { InventoryLine } from "./types.ts";

export { lineKey, mergeLines, parseInventoryCsv, parseInventoryXml };
export { InventoryParseError, SECTIONS, type InventoryLine, type Section } from "./types.ts";

/** Parse XML when the text starts with `<`, otherwise CSV. */
export function parseInventory(text: string): InventoryLine[] {
  const trimmed = text.replace(/^\uFEFF/, "").trimStart();
  return trimmed.startsWith("<") ? parseInventoryXml(trimmed) : parseInventoryCsv(trimmed);
}
