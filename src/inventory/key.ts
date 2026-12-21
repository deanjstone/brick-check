import type { InventoryLine } from "./types.ts";

/** The key for a line: item type, part AND colour AND section. Never part alone. */
export const lineKey = (line: InventoryLine): string =>
  `${line.itemType}:${line.partId}:${line.colour}:${line.section}`;

/** Merge rows that share a key by adding their quantities, keeping first-seen order. */
export function mergeLines(lines: readonly InventoryLine[]): InventoryLine[] {
  const merged = new Map<string, InventoryLine>();
  for (const line of lines) {
    const key = lineKey(line);
    const existing = merged.get(key);
    merged.set(
      key,
      existing ? { ...existing, quantity: existing.quantity + line.quantity } : { ...line },
    );
  }
  return [...merged.values()];
}
