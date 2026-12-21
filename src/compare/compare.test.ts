import { describe, expect, it } from "vitest";
import type { InventoryLine, Section } from "../inventory/index.ts";
import { compare, formatReport, type Observation } from "./index.ts";

const line = (
  partId: string,
  colour: string,
  quantity: number,
  section: Section = "regular",
  itemType = "P",
): InventoryLine => ({ itemType, partId, colour, quantity, section });

const seen = (part: string, colour: string, count: number, confidence = 0.9): Observation => ({
  kind: "seen",
  part,
  colour,
  count,
  confidence,
});

const unclear = (
  reason: "overlapping" | "tiny" | "touching" | "border" | "other",
  description: string,
  extra: { part?: string; colour?: string; count?: number } = {},
): Observation => ({ kind: "unclear", reason, description, count: 1, ...extra });

describe("compare", () => {
  it("marks a line ok when enough pieces are seen with good confidence", () => {
    const report = compare([line("3001", "5", 4)], [seen("3001", "5", 4, 0.9)]);

    expect(report.lines).toEqual([
      expect.objectContaining({
        partId: "3001",
        colour: "5",
        needed: 4,
        seen: 4,
        status: "ok",
        confidence: 0.9,
      }),
    ]);
  });

  it("marks a line missing when fewer pieces are seen than needed", () => {
    const report = compare([line("3001", "5", 4)], [seen("3001", "5", 3)]);

    expect(report.lines[0]).toMatchObject({ needed: 4, seen: 3, shortfall: 1, status: "missing" });
  });

  it("marks a part that was never seen as missing with no confidence", () => {
    const report = compare([line("3001", "5", 2)], []);

    expect(report.lines[0]).toMatchObject({ seen: 0, status: "missing", confidence: null });
  });

  it("does not let one colour cover for the same part in another colour", () => {
    const report = compare(
      [line("3001", "5", 2), line("3001", "11", 2)],
      [seen("3001", "5", 4)],
    );

    expect(report.lines.map((entry) => [entry.colour, entry.seen, entry.status])).toEqual([
      ["5", 4, "ok"],
      ["11", 0, "missing"],
    ]);
  });

  it("matches part and colour ignoring case and spaces", () => {
    const report = compare([line("3626CPB0001", "Light Gray", 1)], [seen(" 3626cpb0001", "light gray ", 1)]);

    expect(report.lines[0]?.status).toBe("ok");
  });

  it("marks a line unsure when the count is met at low confidence", () => {
    const report = compare([line("3001", "5", 2)], [seen("3001", "5", 2, 0.4)]);

    expect(report.lines[0]).toMatchObject({ status: "unsure", confidence: 0.4 });
    expect(report.unsure).toEqual([
      expect.objectContaining({ pieces: 2, description: expect.stringContaining("3001") }),
    ]);
  });

  it("uses a count-weighted confidence across observations of the same line", () => {
    const report = compare(
      [line("3001", "5", 4)],
      [seen("3001", "5", 3, 0.9), seen("3001", "5", 1, 0.5)],
    );

    expect(report.lines[0]?.confidence).toBeCloseTo(0.8);
  });

  it("marks a short line unsure, not missing, when an unclear region names that part", () => {
    const report = compare(
      [line("3001", "5", 3)],
      [seen("3001", "5", 2), unclear("overlapping", "pile under the large plate", { part: "3001", colour: "5" })],
    );

    expect(report.lines[0]).toMatchObject({ status: "unsure", shortfall: 1 });
    expect(report.unsure.map((entry) => entry.pieces)).toContain(1);
  });

  it("treats an unclear hint with a part but no colour as matching that part in any colour", () => {
    const report = compare(
      [line("3001", "5", 3)],
      [seen("3001", "5", 2), unclear("tiny", "speck by the plate", { part: "3001" })],
    );

    expect(report.lines[0]?.status).toBe("unsure");
  });

  it("collects unclear regions in the can't-tell bucket and notes they may hide parts", () => {
    const report = compare(
      [line("3001", "5", 1)],
      [seen("3001", "5", 1), unclear("border", "cut off at the right edge")],
    );

    expect(report.cantTell).toEqual([
      expect.objectContaining({ reason: "border", description: "cut off at the right edge" }),
    ]);
    expect(report.lines[0]?.status).toBe("ok");
  });

  it("only requires regular items", () => {
    const report = compare(
      [
        line("3001", "5", 2),
        line("3001", "5", 1, "extra"),
        line("3002", "5", 1, "counterpart"),
        line("3003", "5", 1, "alternate"),
      ],
      [seen("3001", "5", 2)],
    );

    expect(report.lines).toHaveLength(1);
    expect(report.totals.requiredPieces).toBe(2);
    expect(report.totals.missingPieces).toBe(0);
    expect(report.notRequired.map((entry) => [entry.partId, entry.section, entry.seen])).toEqual([
      ["3001", "extra", 0],
      ["3002", "counterpart", 0],
      ["3003", "alternate", 0],
    ]);
  });

  it("counts pieces beyond the regular need towards the extra line of the same part", () => {
    const report = compare(
      [line("3001", "5", 2), line("3001", "5", 1, "extra")],
      [seen("3001", "5", 3)],
    );

    expect(report.lines[0]).toMatchObject({ needed: 2, seen: 3, surplus: 1, status: "ok" });
    expect(report.notRequired[0]).toMatchObject({ section: "extra", seen: 1 });
  });

  it("lists seen parts that match no inventory line", () => {
    const report = compare([line("3001", "5", 1)], [seen("3001", "5", 1), seen("9999", "1", 2)]);

    expect(report.unexpected).toEqual([{ partId: "9999", colour: "1", count: 2 }]);
  });

  it("does not claim a minifigure or set line is missing from a parts photo", () => {
    const report = compare([line("sw0001", "0", 1, "regular", "M")], []);

    expect(report.lines[0]).toMatchObject({ status: "unsure" });
    expect(report.lines[0]?.reason).toMatch(/not a loose part/i);
  });

  it("totals validated pieces and unsure pieces", () => {
    const report = compare(
      [line("3001", "5", 4), line("3002", "5", 2), line("3003", "5", 3), line("3004", "5", 5)],
      [seen("3001", "5", 4), seen("3002", "5", 2, 0.3), seen("3003", "5", 1)],
    );

    expect(report.totals).toMatchObject({
      requiredPieces: 14,
      validatedPieces: 4,
      missingPieces: 7,
      unsurePieces: 2,
      okLines: 1,
      unsureLines: 1,
      missingLines: 2,
    });
  });

  it("respects a custom unsure threshold", () => {
    const report = compare([line("3001", "5", 1)], [seen("3001", "5", 1, 0.8)], { unsureBelow: 0.9 });

    expect(report.lines[0]?.status).toBe("unsure");
  });
});

describe("formatReport", () => {
  const report = compare(
    [line("3001", "5", 4), line("3002", "5", 2), line("3003", "5", 3)],
    [
      seen("3001", "5", 4),
      seen("3002", "5", 2, 0.3),
      unclear("touching", "two parts touching, bottom right"),
    ],
  );
  const text = formatReport(report);

  it("states that a photo screen cannot prove completeness", () => {
    expect(text).toMatch(/finds missing distinctive parts/i);
    expect(text).toMatch(/cannot prove (that )?a set is complete/i);
  });

  it("prints the validated piece count", () => {
    expect(text).toMatch(/validated pieces:\s*4 of 9/i);
  });

  it("prints the unsure items with their descriptions", () => {
    expect(text).toMatch(/unsure/i);
    expect(text).toContain("3002");
    expect(text).toContain("two parts touching, bottom right");
  });

  it("prints missing lines", () => {
    expect(text).toMatch(/missing/i);
    expect(text).toContain("3003");
  });
});
