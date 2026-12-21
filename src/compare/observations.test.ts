import { describe, expect, it } from "vitest";
import { parseObservations } from "./index.ts";

describe("parseObservations", () => {
  it("reads seen and unclear observations", () => {
    const observations = parseObservations([
      { part: "3001", colour: "5", count: 2, confidence: 0.9 },
      { unclear: "overlapping", description: "two bricks stacked, top left", part: "3002", colour: "5" },
      { unclear: "tiny", description: "speck near the edge", count: 3 },
    ]);

    expect(observations).toEqual([
      { kind: "seen", part: "3001", colour: "5", count: 2, confidence: 0.9 },
      {
        kind: "unclear",
        reason: "overlapping",
        description: "two bricks stacked, top left",
        part: "3002",
        colour: "5",
        count: 1,
      },
      { kind: "unclear", reason: "tiny", description: "speck near the edge", count: 3 },
    ]);
  });

  it("rejects a confidence outside 0 to 1", () => {
    expect(() => parseObservations([{ part: "3001", colour: "5", count: 1, confidence: 1.5 }])).toThrow(
      /confidence/,
    );
  });

  it("rejects a count that is not a positive whole number", () => {
    expect(() => parseObservations([{ part: "3001", colour: "5", count: 0, confidence: 0.5 }])).toThrow(
      /count/,
    );
  });

  it("rejects an unknown unclear reason", () => {
    expect(() => parseObservations([{ unclear: "blurry", description: "x" }])).toThrow(/reason/);
  });

  it("rejects input that is not an array", () => {
    expect(() => parseObservations({ part: "3001" })).toThrow(/array/);
  });
});
