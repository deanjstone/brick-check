/**
 * BrickLink lists regular items, extras, counterparts and alternates separately. Only regular
 * items are required for a set to be complete.
 */
export type Section = "regular" | "extra" | "counterpart" | "alternate";

export const SECTIONS: readonly Section[] = ["regular", "extra", "counterpart", "alternate"];

/** One inventory row. Identity is item type, part, colour and section. */
export interface InventoryLine {
  itemType: string;
  partId: string;
  colour: string;
  quantity: number;
  section: Section;
}

export class InventoryParseError extends Error {
  override name = "InventoryParseError";
}
