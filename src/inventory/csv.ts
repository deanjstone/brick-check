import { mergeLines } from "./key.ts";
import { parseQuantity } from "./quantity.ts";
import { InventoryParseError, SECTIONS, type InventoryLine, type Section } from "./types.ts";

/** Split one CSV row, honouring double quotes (a quoted field may contain commas). */
function splitRow(row: string): string[] {
  const fields: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < row.length; index++) {
    const char = row[index];
    if (char === '"') {
      if (quoted && row[index + 1] === '"') {
        current += '"';
        index++;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      fields.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  fields.push(current.trim());
  return fields;
}

const isSection = (value: string): value is Section => (SECTIONS as readonly string[]).includes(value);

/**
 * Parse `part,colour,quantity[,section]` rows. A header row is skipped; section defaults to
 * regular. Rows are numbered from 1 in error messages.
 */
export function parseInventoryCsv(text: string): InventoryLine[] {
  const lines: InventoryLine[] = [];
  const rows = text.split(/\r?\n/);
  rows.forEach((row, index) => {
    if (row.trim() === "") return;
    const [partId, colour, rawQuantity, rawSection] = splitRow(row);
    const context = `CSV row ${index + 1}`;
    if (!partId || colour === undefined || rawQuantity === undefined) {
      throw new InventoryParseError(`${context}: expected part,colour,quantity.`);
    }
    if (index === 0 && !/\d/.test(rawQuantity)) return;
    const section = (rawSection ?? "regular").toLowerCase() || "regular";
    if (!isSection(section)) {
      throw new InventoryParseError(`${context}: unknown section "${rawSection}".`);
    }
    lines.push({
      itemType: "P",
      partId,
      colour,
      quantity: parseQuantity(rawQuantity, context),
      section,
    });
  });
  return mergeLines(lines);
}
