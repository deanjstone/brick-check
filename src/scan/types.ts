// Adapted from https://github.com/NazarLysyi/brickscope (MIT), src/core/scan/types.ts at 3411dbb: only the geometry types are kept. See THIRD_PARTY_NOTICES.md.

/**
 * A box as [x1, y1, x2, y2] in percent (0–100) of the image after EXIF orientation.
 * This is the only coordinate format exchanged with callers.
 */
export type PercentBox = [number, number, number, number];

/** Packed 8-bit sRGB pixels, 3 channels. */
export interface RgbImage {
  data: Uint8Array;
  width: number;
  height: number;
}

/** A pixel rectangle in some concrete raster (working or detection image). */
export interface PixelRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}
