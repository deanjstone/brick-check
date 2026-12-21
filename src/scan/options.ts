// Adapted from https://github.com/NazarLysyi/brickscope (MIT), src/core/scan/options.ts at 3411dbb: detection settings only; Brickognize options, box approval and the lazy scanner loader are dropped. See THIRD_PARTY_NOTICES.md.
import { invalidInput } from "./errors.ts";

export const MAX_REGIONS_LIMIT = 60;
export const SCAN_DEFAULTS = { maxRegions: 30 } as const;

/** Auto-detection tuning, for callers who look at the result and see what to change. */
export interface DetectionSettings {
  /** Minimum color difference (ΔE) from the surface for a pixel to count as part of a part. */
  minContrast: number;
  /** Smallest region kept, in percent of the image area. */
  minPartSize: number;
  /** Gaps up to this wide (percent of the image's shorter side) are bridged within a region. */
  joinGap: number;
}

export const DETECTION_DEFAULTS: DetectionSettings = {
  minContrast: 10,
  minPartSize: 0.03,
  joinGap: 0.5,
};

export const DETECTION_RANGES: Record<keyof DetectionSettings, [number, number]> = {
  minContrast: [3, 80],
  minPartSize: [0.001, 10],
  joinGap: [0, 5],
};

export interface ScanOptions {
  /** Cap on auto-detected regions (the largest are kept). */
  maxRegions?: number;
  /** Auto-detection tuning; unset values use DETECTION_DEFAULTS. */
  minContrast?: number;
  minPartSize?: number;
  joinGap?: number;
}

export interface ResolvedScanOptions {
  maxRegions: number;
  detection: DetectionSettings;
}

/** Validate scan options before any image work, so bad input fails fast. */
export function resolveScanOptions(options: ScanOptions = {}): ResolvedScanOptions {
  const maxRegions = options.maxRegions ?? SCAN_DEFAULTS.maxRegions;
  if (!Number.isInteger(maxRegions) || maxRegions < 1 || maxRegions > MAX_REGIONS_LIMIT) {
    throw invalidInput(`maxRegions must be an integer between 1 and ${MAX_REGIONS_LIMIT}.`);
  }

  const detection = { ...DETECTION_DEFAULTS };
  for (const key of Object.keys(DETECTION_RANGES) as (keyof DetectionSettings)[]) {
    const value = options[key];
    if (value === undefined) continue;
    const [min, max] = DETECTION_RANGES[key];
    if (!Number.isFinite(value) || value < min || value > max) {
      throw invalidInput(`${key} must be between ${min} and ${max}.`);
    }
    detection[key] = value;
  }

  return { maxRegions, detection };
}
