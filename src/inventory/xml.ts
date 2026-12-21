import { mergeLines } from "./key.ts";
import { parseQuantity } from "./quantity.ts";
import { InventoryParseError, type InventoryLine, type Section } from "./types.ts";

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
};

const decodeEntities = (text: string): string =>
  text.replace(/&(?:amp|lt|gt|quot|apos);/g, (entity) => ENTITIES[entity] ?? entity);

const readTag = (block: string, tag: string): string | undefined => {
  const match = new RegExp(`<${tag}>([^<]*)</${tag}>`).exec(block);
  return match?.[1] === undefined ? undefined : decodeEntities(match[1]).trim();
};

const isYes = (value: string | undefined): boolean => value?.toUpperCase() === "Y";

const sectionOf = (block: string): Section => {
  if (isYes(readTag(block, "EXTRA"))) return "extra";
  if (isYes(readTag(block, "COUNTERPART"))) return "counterpart";
  if (isYes(readTag(block, "ALTERNATE"))) return "alternate";
  return "regular";
};

/** Parse a BrickLink inventory XML export (`<INVENTORY><ITEM>...`). */
export function parseInventoryXml(xml: string): InventoryLine[] {
  if (!/<INVENTORY[\s>]/.test(xml)) {
    throw new InventoryParseError("Not a BrickLink inventory: no INVENTORY element found.");
  }

  const lines: InventoryLine[] = [];
  for (const [, block = ""] of xml.matchAll(/<ITEM>([\s\S]*?)<\/ITEM>/g)) {
    const partId = readTag(block, "ITEMID");
    if (!partId) throw new InventoryParseError("An ITEM has no ITEMID.");
    const colour = readTag(block, "COLOR");
    if (colour === undefined) throw new InventoryParseError(`Item ${partId}: no COLOR.`);
    const rawQuantity = readTag(block, "QTY") ?? readTag(block, "MINQTY");
    if (rawQuantity === undefined) {
      throw new InventoryParseError(`Item ${partId}: no QTY or MINQTY.`);
    }
    lines.push({
      itemType: readTag(block, "ITEMTYPE") ?? "P",
      partId,
      colour,
      quantity: parseQuantity(rawQuantity, `Item ${partId}`),
      section: sectionOf(block),
    });
  }
  return mergeLines(lines);
}
