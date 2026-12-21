import { describe, expect, it } from "vitest";
import { describeScan } from "./regions.ts";
import { segmentParts, type DetectedRect } from "./segment.ts";
import type { RgbImage } from "./types.ts";

type Rgb = [number, number, number];

const WHITE: Rgb = [245, 245, 240];
const RED: Rgb = [201, 26, 9];
const BLUE: Rgb = [0, 85, 191];

function canvas(width: number, height: number, color: Rgb): RgbImage {
  const data = new Uint8Array(width * height * 3);
  for (let i = 0; i < width * height; i++) data.set(color, i * 3);
  return { data, width, height };
}

function fill(image: RgbImage, left: number, top: number, w: number, h: number, color: Rgb): void {
  for (let y = top; y < top + h; y++) {
    for (let x = left; x < left + w; x++) image.data.set(color, (y * image.width + x) * 3);
  }
}

const SIZE = { width: 400, height: 200 };

describe("describeScan", () => {
  it("reports each region's count and box in percent of the image", () => {
    const image = canvas(400, 200, WHITE);
    fill(image, 40, 20, 80, 40, RED);
    fill(image, 200, 100, 40, 40, BLUE);

    const result = describeScan(segmentParts(image), SIZE, 30);

    expect(result.count).toBe(2);
    expect(result.regions.map((region) => region.box)).toEqual([
      [10, 10, 30, 30],
      [50, 50, 60, 70],
    ]);
    expect(result.regions.map((region) => region.id)).toEqual([1, 2]);
    expect(result.regions[0]?.areaPercent).toBeCloseTo(4, 1);
    expect(result.warnings).toEqual([]);
  });

  it("flags a region that touches the image border", () => {
    const image = canvas(400, 200, WHITE);
    fill(image, 0, 80, 60, 40, RED);
    fill(image, 200, 100, 40, 40, BLUE);

    const result = describeScan(segmentParts(image), SIZE, 30);

    expect(result.regions[0]).toMatchObject({ touchesBorder: true });
    expect(result.regions[1]).toMatchObject({ touchesBorder: false });
    expect(result.warnings).toContainEqual(
      expect.objectContaining({ code: "REGION_TOUCHES_BORDER", regionIds: [1] }),
    );
  });

  it("flags a tiny region", () => {
    const image = canvas(400, 200, WHITE);
    fill(image, 40, 20, 80, 40, RED);
    fill(image, 300, 150, 6, 6, BLUE);

    const result = describeScan(segmentParts(image), SIZE, 30);

    expect(result.regions.map((region) => region.tiny)).toEqual([false, true]);
    expect(result.warnings).toContainEqual(
      expect.objectContaining({ code: "TINY_REGION", regionIds: [2] }),
    );
  });

  it("warns that nothing was found on an empty background", () => {
    const result = describeScan(segmentParts(canvas(400, 200, WHITE)), SIZE, 30);

    expect(result.count).toBe(0);
    expect(result.warnings.map((warning) => warning.code)).toContain("NO_REGIONS");
  });

  it("keeps the largest regions over the cap and says how many it dropped", () => {
    const image = canvas(400, 200, WHITE);
    fill(image, 20, 20, 80, 60, RED);
    fill(image, 200, 20, 50, 40, BLUE);
    fill(image, 300, 120, 20, 20, RED);

    const result = describeScan(segmentParts(image), SIZE, 2);

    expect(result.count).toBe(2);
    expect(result.omittedRegions).toBe(1);
    expect(result.warnings.map((warning) => warning.code)).toContain("TRUNCATED");
  });

  it("warns when two regions look like the same part twice", () => {
    const rect = (left: number): DetectedRect => ({
      left,
      top: 20,
      width: 80,
      height: 40,
      touchesBorder: false,
      large: false,
      color: [50, 0, 0],
    });
    const segmentation = {
      rects: [rect(40), rect(44)],
      backgroundUniform: true,
      width: 400,
      height: 200,
    };

    const result = describeScan(segmentation, SIZE, 30);

    expect(result.warnings).toContainEqual(
      expect.objectContaining({ code: "DUPLICATE_REGION", regionIds: [1, 2] }),
    );
  });

  it("warns when the background is not uniform", () => {
    const result = describeScan(
      { rects: [], backgroundUniform: false, width: 400, height: 200 },
      SIZE,
      30,
    );

    expect(result.backgroundUniform).toBe(false);
    expect(result.warnings.map((warning) => warning.code)).toContain("BACKGROUND_NOT_UNIFORM");
  });
});
