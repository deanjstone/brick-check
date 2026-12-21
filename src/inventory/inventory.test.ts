import { describe, expect, it } from "vitest";
import { lineKey, parseInventory, parseInventoryCsv, parseInventoryXml } from "./index.ts";

const item = (fields: Record<string, string>): string =>
  `<ITEM>${Object.entries(fields)
    .map(([tag, value]) => `<${tag}>${value}</${tag}>`)
    .join("")}</ITEM>`;

const xml = (...items: string[]): string => `<INVENTORY>${items.join("\n")}</INVENTORY>`;

describe("parseInventoryXml", () => {
  it("reads part, colour and quantity from ITEM elements", () => {
    const lines = parseInventoryXml(
      xml(item({ ITEMTYPE: "P", ITEMID: "3001", COLOR: "5", QTY: "4" })),
    );

    expect(lines).toEqual([
      { itemType: "P", partId: "3001", colour: "5", quantity: 4, section: "regular" },
    ]);
  });

  it("strips thousands commas from QTY before parsing", () => {
    const lines = parseInventoryXml(
      xml(item({ ITEMTYPE: "P", ITEMID: "3023", COLOR: "11", QTY: "1,250" })),
    );

    expect(lines[0]?.quantity).toBe(1250);
  });

  it("falls back to MINQTY for wanted lists", () => {
    const lines = parseInventoryXml(
      xml(item({ ITEMTYPE: "P", ITEMID: "3005", COLOR: "1", MINQTY: "7" })),
    );

    expect(lines[0]?.quantity).toBe(7);
  });

  it("keeps the same part in two colours as two lines", () => {
    const lines = parseInventoryXml(
      xml(
        item({ ITEMTYPE: "P", ITEMID: "3001", COLOR: "5", QTY: "2" }),
        item({ ITEMTYPE: "P", ITEMID: "3001", COLOR: "11", QTY: "3" }),
      ),
    );

    expect(lines).toHaveLength(2);
    expect(lines.map(lineKey)).toEqual(["P:3001:5:regular", "P:3001:11:regular"]);
    expect(lines.map((line) => line.quantity)).toEqual([2, 3]);
  });

  it("merges repeated rows only when part, colour and section all match", () => {
    const lines = parseInventoryXml(
      xml(
        item({ ITEMTYPE: "P", ITEMID: "3001", COLOR: "5", QTY: "2" }),
        item({ ITEMTYPE: "P", ITEMID: "3001", COLOR: "5", QTY: "1" }),
        item({ ITEMTYPE: "P", ITEMID: "3001", COLOR: "5", QTY: "1", EXTRA: "Y" }),
      ),
    );

    expect(lines).toEqual([
      { itemType: "P", partId: "3001", colour: "5", quantity: 3, section: "regular" },
      { itemType: "P", partId: "3001", colour: "5", quantity: 1, section: "extra" },
    ]);
  });

  it("assigns the section from the EXTRA, COUNTERPART and ALTERNATE flags", () => {
    const base = { ITEMTYPE: "P", COLOR: "1", QTY: "1" };
    const lines = parseInventoryXml(
      xml(
        item({ ...base, ITEMID: "a", EXTRA: "N", COUNTERPART: "N", ALTERNATE: "N" }),
        item({ ...base, ITEMID: "b", EXTRA: "Y" }),
        item({ ...base, ITEMID: "c", COUNTERPART: "Y" }),
        item({ ...base, ITEMID: "d", ALTERNATE: "Y" }),
      ),
    );

    expect(lines.map((line) => [line.partId, line.section])).toEqual([
      ["a", "regular"],
      ["b", "extra"],
      ["c", "counterpart"],
      ["d", "alternate"],
    ]);
  });

  it("decodes XML entities in the part id", () => {
    const lines = parseInventoryXml(
      xml(item({ ITEMTYPE: "P", ITEMID: "x&amp;y", COLOR: "1", QTY: "1" })),
    );

    expect(lines[0]?.partId).toBe("x&y");
  });

  it("rejects an item with no quantity", () => {
    expect(() =>
      parseInventoryXml(xml(item({ ITEMTYPE: "P", ITEMID: "3001", COLOR: "5" }))),
    ).toThrow(/3001.*QTY/);
  });

  it("rejects a quantity that is not a whole number", () => {
    expect(() =>
      parseInventoryXml(xml(item({ ITEMTYPE: "P", ITEMID: "3001", COLOR: "5", QTY: "two" }))),
    ).toThrow(/quantity/i);
  });

  it("rejects a document with no INVENTORY element", () => {
    expect(() => parseInventoryXml("<html></html>")).toThrow(/INVENTORY/);
  });
});

describe("parseInventoryCsv", () => {
  it("reads part,colour,quantity rows and skips a header", () => {
    const lines = parseInventoryCsv("part,colour,quantity\n3001,5,4\n3001,11,3\n");

    expect(lines).toEqual([
      { itemType: "P", partId: "3001", colour: "5", quantity: 4, section: "regular" },
      { itemType: "P", partId: "3001", colour: "11", quantity: 3, section: "regular" },
    ]);
  });

  it("accepts quoted colour names, thousands commas and an optional section column", () => {
    const lines = parseInventoryCsv('3023,"Light Bluish Gray","1,200",extra\n');

    expect(lines).toEqual([
      {
        itemType: "P",
        partId: "3023",
        colour: "Light Bluish Gray",
        quantity: 1200,
        section: "extra",
      },
    ]);
  });

  it("reports the row number of a bad quantity", () => {
    expect(() => parseInventoryCsv("part,colour,quantity\n3001,5,four\n")).toThrow(/row 2/);
  });
});

describe("parseInventory", () => {
  it("detects XML by its leading angle bracket and CSV otherwise", () => {
    const fromXml = parseInventory(xml(item({ ITEMTYPE: "P", ITEMID: "3001", COLOR: "5", QTY: "1" })));
    const fromCsv = parseInventory("3001,5,1\n");

    expect(fromXml).toEqual(fromCsv);
  });
});
