export type UnclearReason = "overlapping" | "tiny" | "touching" | "border" | "other";

export const UNCLEAR_REASONS: readonly UnclearReason[] = [
  "overlapping",
  "tiny",
  "touching",
  "border",
  "other",
];

/** Parts identified in the photo: `count` pieces of one part in one colour. */
export interface SeenObservation {
  kind: "seen";
  part: string;
  colour: string;
  count: number;
  /** 0 to 1: how sure the identification is. */
  confidence: number;
}

/**
 * A region the identifier could not call: overlapping, tiny, touching or cut off at the
 * border. `part` and `colour` are optional hints when it might be one specific line.
 */
export interface UnclearObservation {
  kind: "unclear";
  reason: UnclearReason;
  description: string;
  /** Estimated pieces in the region. */
  count: number;
  part?: string;
  colour?: string;
}

export type Observation = SeenObservation | UnclearObservation;

export type LineStatus = "ok" | "missing" | "unsure";

export interface ReportLine {
  itemType: string;
  partId: string;
  colour: string;
  section: "regular";
  needed: number;
  seen: number;
  /** Pieces needed but not seen (0 when enough were seen). */
  shortfall: number;
  /** Pieces seen beyond what is needed. */
  surplus: number;
  status: LineStatus;
  /** Count-weighted mean confidence of what was seen, or null when nothing was seen. */
  confidence: number | null;
  /** Why the line is unsure, when it is. */
  reason?: string;
}

/** An extra, counterpart or alternate line: reported for information, never required. */
export interface NotRequiredLine {
  itemType: string;
  partId: string;
  colour: string;
  section: "extra" | "counterpart" | "alternate";
  quantity: number;
  seen: number;
}

export interface UnsureItem {
  partId: string;
  colour: string;
  pieces: number;
  description: string;
}

export interface UnexpectedPart {
  partId: string;
  colour: string;
  count: number;
}

export interface ReportTotals {
  requiredPieces: number;
  /** Pieces on lines that are ok: seen in the photo at adequate confidence. */
  validatedPieces: number;
  missingPieces: number;
  unsurePieces: number;
  /** Pieces estimated to sit in regions that could not be called. */
  cantTellPieces: number;
  okLines: number;
  missingLines: number;
  unsureLines: number;
}

export interface Report {
  lines: ReportLine[];
  notRequired: NotRequiredLine[];
  unsure: UnsureItem[];
  cantTell: UnclearObservation[];
  unexpected: UnexpectedPart[];
  totals: ReportTotals;
  disclaimer: string;
}

export interface CompareOptions {
  /** A line seen in full at a confidence below this is unsure (default 0.7). */
  unsureBelow?: number;
}
