import { describe, expect, it } from "vitest";
import { DETECTION_DEFAULTS, MAX_REGIONS_LIMIT, resolveScanOptions } from "./options.ts";

describe("resolveScanOptions", () => {
  it("uses the defaults when nothing is set", () => {
    expect(resolveScanOptions()).toEqual({ maxRegions: 30, detection: DETECTION_DEFAULTS });
  });

  it("applies detection overrides inside their range", () => {
    expect(resolveScanOptions({ minContrast: 20, joinGap: 1 }).detection).toEqual({
      ...DETECTION_DEFAULTS,
      minContrast: 20,
      joinGap: 1,
    });
  });

  it("rejects a detection setting outside its range", () => {
    expect(() => resolveScanOptions({ minContrast: 1 })).toThrow(/minContrast must be between 3 and 80/);
  });

  it("rejects a region cap that is not a whole number in range", () => {
    expect(() => resolveScanOptions({ maxRegions: 0 })).toThrow(/maxRegions/);
    expect(() => resolveScanOptions({ maxRegions: MAX_REGIONS_LIMIT + 1 })).toThrow(/maxRegions/);
    expect(() => resolveScanOptions({ maxRegions: 2.5 })).toThrow(/maxRegions/);
  });
});
