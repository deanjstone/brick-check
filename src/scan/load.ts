// Adapted from https://github.com/NazarLysyi/brickscope (MIT), `loadImage` and `detectionImage` in src/core/scan/load.ts at 3411dbb: no HEIC, and only the downscaled detection copy is kept. See THIRD_PARTY_NOTICES.md.
import { readFile } from "node:fs/promises";
import sharp, { type Sharp } from "sharp";
import { invalidInput } from "./errors.ts";
import type { RgbImage, Size } from "./types.ts";

/** Detection runs on a copy with its longest side at most this many pixels. */
const DETECTION_MAX_SIDE = 1024;

export interface LoadedPhoto {
  /** Size of the original image after EXIF orientation. */
  size: Size;
  /** Oriented, alpha-flattened, downscaled copy for detection. */
  detection: RgbImage;
}

/**
 * Decode a photo once: apply EXIF orientation, flatten alpha onto white, convert to sRGB,
 * keep only the first frame, and downscale for detection.
 */
export async function loadPhoto(path: string): Promise<LoadedPhoto> {
  let input: Buffer;
  try {
    input = await readFile(path);
  } catch (error) {
    throw invalidInput(`Could not read image ${path}: ${error instanceof Error ? error.message : String(error)}`);
  }

  const source = (): Sharp => sharp(input, { autoOrient: true, failOn: "none", pages: 1 });
  try {
    const { autoOrient } = await source().metadata();
    const { data, info } = await source()
      .resize({ width: DETECTION_MAX_SIDE, height: DETECTION_MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .toColourspace("srgb")
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    if (info.channels !== 3) throw new Error(`expected 3 color channels, got ${info.channels}`);
    return {
      size: { width: autoOrient.width, height: autoOrient.height },
      detection: { data, width: info.width, height: info.height },
    };
  } catch (error) {
    throw invalidInput(`Could not decode image ${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
