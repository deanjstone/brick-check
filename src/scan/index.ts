// Adapted from https://github.com/NazarLysyi/brickscope (MIT), src/core/scan/index.ts at 3411dbb: detection only, no Brickognize. See THIRD_PARTY_NOTICES.md.
import { loadPhoto } from "./load.ts";
import { resolveScanOptions, type ScanOptions } from "./options.ts";
import { describeScan, type ScanResult } from "./regions.ts";
import { segmentParts } from "./segment.ts";

export type { ScanOptions } from "./options.ts";
export type { ScanRegion, ScanResult, ScanWarning, ScanWarningCode } from "./regions.ts";
export { describeScan } from "./regions.ts";

/**
 * Find part regions in one photo, offline. It only proposes regions and flags the ones it
 * cannot trust; it does not identify parts.
 */
export async function scanPhoto(path: string, options: ScanOptions = {}): Promise<ScanResult> {
  const resolved = resolveScanOptions(options);
  const { size, detection } = await loadPhoto(path);
  return describeScan(segmentParts(detection, resolved.detection), size, resolved.maxRegions);
}
