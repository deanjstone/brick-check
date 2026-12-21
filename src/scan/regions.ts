// Adapted from https://github.com/NazarLysyi/brickscope (MIT), `detectRegions` in src/core/scan/index.ts at 3411dbb: warnings and the cap on regions, without Brickognize. See THIRD_PARTY_NOTICES.md.
import { findDuplicateBoxes, pixelsToPercent } from "./geometry.ts";
import { readingOrder, type Segmentation } from "./segment.ts";
import type { PercentBox, Size } from "./types.ts";

/** A region whose area is below this share of the image (percent) is too small to call. */
const TINY_AREA_PERCENT = 0.1;

export type ScanWarningCode =
  | "BACKGROUND_NOT_UNIFORM"
  | "REGION_TOUCHES_BORDER"
  | "LARGE_REGION"
  | "NO_REGIONS"
  | "TRUNCATED"
  | "DUPLICATE_REGION"
  | "TINY_REGION";

export interface ScanWarning {
  code: ScanWarningCode;
  message: string;
  regionIds?: number[];
}

export interface ScanRegion {
  /** 1-based, in reading order. */
  id: number;
  box: PercentBox;
  widthPercent: number;
  heightPercent: number;
  areaPercent: number;
  /** Cut off by the image edge, or background, a table or a shadow. */
  touchesBorder: boolean;
  /** Suspiciously large: may be several touching parts or background. */
  large: boolean;
  /** Too small to identify. */
  tiny: boolean;
}

export interface ScanResult {
  /** Size of the photo after EXIF orientation. */
  image: Size;
  count: number;
  backgroundUniform: boolean;
  /** Regions dropped because of the cap (the smallest ones). */
  omittedRegions: number;
  regions: ScanRegion[];
  warnings: ScanWarning[];
}

type Detected = Pick<Segmentation, "rects" | "backgroundUniform" | "width" | "height">;

const round2 = (value: number): number => Math.round(value * 100) / 100;

/** Turn a segmentation into the regions and warnings a person or a later step can act on. */
export function describeScan(segmentation: Detected, image: Size, maxRegions: number): ScanResult {
  const found = segmentation.rects;
  const kept =
    found.length > maxRegions
      ? readingOrder(
          [...found].sort((a, b) => b.width * b.height - a.width * a.height).slice(0, maxRegions),
        )
      : found;
  const omittedRegions = found.length - kept.length;
  const raster = { width: segmentation.width, height: segmentation.height };
  const rasterArea = raster.width * raster.height;

  const regions: ScanRegion[] = kept.map((rect, index) => {
    const box = pixelsToPercent(rect, raster);
    const areaPercent = round2((rect.width * rect.height * 100) / rasterArea);
    return {
      id: index + 1,
      box,
      widthPercent: round2((rect.width * 100) / raster.width),
      heightPercent: round2((rect.height * 100) / raster.height),
      areaPercent,
      touchesBorder: rect.touchesBorder,
      large: rect.large,
      tiny: areaPercent < TINY_AREA_PERCENT,
    };
  });

  const warnings: ScanWarning[] = [];
  const flagged = (flag: "touchesBorder" | "large" | "tiny"): number[] =>
    regions.filter((region) => region[flag]).map((region) => region.id);

  if (regions.length === 0) {
    warnings.push({
      code: "NO_REGIONS",
      message: "No parts were found. Reshoot on a plain background that contrasts with the parts.",
    });
  }
  if (!segmentation.backgroundUniform) {
    warnings.push({
      code: "BACKGROUND_NOT_UNIFORM",
      message:
        "The background is textured, noisy or mostly covered, so detection may have missed parts or boxed background.",
    });
  }

  const touching = flagged("touchesBorder");
  if (touching.length > 0) {
    warnings.push({
      code: "REGION_TOUCHES_BORDER",
      message: `Region(s) ${touching.join(", ")} touch the image edge: the part may be cut off, or the box may be background, a table around the sheet, or a shadow.`,
      regionIds: touching,
    });
  }
  const large = flagged("large");
  if (large.length > 0) {
    warnings.push({
      code: "LARGE_REGION",
      message: `Region(s) ${large.join(", ")} are unusually large: they may hold several touching parts or be background, a table around the sheet, or a shadow.`,
      regionIds: large,
    });
  }
  const tiny = flagged("tiny");
  if (tiny.length > 0) {
    warnings.push({
      code: "TINY_REGION",
      message: `Region(s) ${tiny.join(", ")} are too small to identify from the photo: treat them as can't tell.`,
      regionIds: tiny,
    });
  }
  for (const [first, second] of findDuplicateBoxes(regions.map((region) => region.box))) {
    warnings.push({
      code: "DUPLICATE_REGION",
      message: `Regions ${first} and ${second} overlap heavily and may be the same part counted twice.`,
      regionIds: [first, second],
    });
  }
  if (omittedRegions > 0) {
    warnings.push({
      code: "TRUNCATED",
      message: `Found ${found.length} regions but kept only the ${kept.length} largest. ${omittedRegions} smaller region(s) were not reported; raise maxRegions to see them.`,
    });
  }

  return {
    image,
    count: regions.length,
    backgroundUniform: segmentation.backgroundUniform,
    omittedRegions,
    regions,
    warnings,
  };
}
