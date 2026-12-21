import type { InventoryLine } from "../inventory/index.ts";
import type {
  CompareOptions,
  NotRequiredLine,
  Observation,
  Report,
  ReportLine,
  SeenObservation,
  UnclearObservation,
  UnexpectedPart,
  UnsureItem,
} from "./types.ts";

const DEFAULT_UNSURE_BELOW = 0.7;

export const DISCLAIMER =
  "A photo screen finds missing distinctive parts. It cannot prove a set is complete: " +
  "small, overlapping, hidden or look-alike parts can be miscounted, so an ok line means " +
  "nothing looks missing, not that the pieces were checked.";

const normalise = (value: string): string => value.trim().toLowerCase();
const partColourKey = (part: string, colour: string): string =>
  `${normalise(part)}|${normalise(colour)}`;

interface Tally {
  count: number;
  weightedConfidence: number;
}

function tallySeen(observations: readonly Observation[]): Map<string, Tally> {
  const tallies = new Map<string, Tally>();
  for (const observation of observations) {
    if (observation.kind !== "seen") continue;
    const key = partColourKey(observation.part, observation.colour);
    const tally = tallies.get(key) ?? { count: 0, weightedConfidence: 0 };
    tally.count += observation.count;
    tally.weightedConfidence += observation.count * observation.confidence;
    tallies.set(key, tally);
  }
  return tallies;
}

interface Hint {
  part: string;
  colour: string | undefined;
}

function unclearHints(observations: readonly Observation[]): Hint[] {
  const hints: Hint[] = [];
  for (const observation of observations) {
    if (observation.kind === "unclear" && observation.part !== undefined) {
      hints.push({ part: normalise(observation.part), colour: observation.colour === undefined ? undefined : normalise(observation.colour) });
    }
  }
  return hints;
}

const isHinted = (hints: readonly Hint[], line: InventoryLine): boolean =>
  hints.some(
    (hint) =>
      hint.part === normalise(line.partId) &&
      (hint.colour === undefined || hint.colour === normalise(line.colour)),
  );

const label = (line: { partId: string; colour: string }): string =>
  `${line.partId} colour ${line.colour}`;

function buildLine(
  line: InventoryLine,
  tally: Tally | undefined,
  hinted: boolean,
  unsureBelow: number,
): ReportLine {
  const seen = tally?.count ?? 0;
  const confidence = tally ? tally.weightedConfidence / tally.count : null;
  const base = {
    itemType: line.itemType,
    partId: line.partId,
    colour: line.colour,
    section: "regular" as const,
    needed: line.quantity,
    seen,
    shortfall: Math.max(0, line.quantity - seen),
    surplus: Math.max(0, seen - line.quantity),
    confidence,
  };

  if (line.itemType !== "P") {
    return {
      ...base,
      status: "unsure",
      reason: `Item type ${line.itemType} is not a loose part: check it by hand.`,
    };
  }
  if (seen < line.quantity) {
    return hinted
      ? {
          ...base,
          status: "unsure",
          reason: `Short by ${base.shortfall}, and an unclear region may hold it.`,
        }
      : { ...base, status: "missing" };
  }
  if (confidence !== null && confidence < unsureBelow) {
    return {
      ...base,
      status: "unsure",
      reason: `Count is met but confidence ${confidence.toFixed(2)} is below ${unsureBelow}.`,
    };
  }
  return { ...base, status: "ok" };
}

const unsureItem = (line: ReportLine): UnsureItem => {
  const pieces = line.shortfall > 0 ? line.shortfall : line.needed;
  return {
    partId: line.partId,
    colour: line.colour,
    pieces,
    description: `${label(line)}: ${line.reason ?? "unsure"}`,
  };
};

/**
 * Compare inventory lines with what the photo showed. Part and colour are matched together,
 * so a part seen in one colour never covers the same part in another. Only regular items
 * are required; extras, counterparts and alternates are listed for information.
 */
export function compare(
  inventory: readonly InventoryLine[],
  observations: readonly Observation[],
  options: CompareOptions = {},
): Report {
  const unsureBelow = options.unsureBelow ?? DEFAULT_UNSURE_BELOW;
  const tallies = tallySeen(observations);
  const hints = unclearHints(observations);

  const lines: ReportLine[] = [];
  const regularNeed = new Map<string, number>();
  for (const line of inventory) {
    if (line.section !== "regular") continue;
    const key = partColourKey(line.partId, line.colour);
    lines.push(buildLine(line, line.itemType === "P" ? tallies.get(key) : undefined, isHinted(hints, line), unsureBelow));
    if (line.itemType === "P") regularNeed.set(key, (regularNeed.get(key) ?? 0) + line.quantity);
  }

  const leftover = new Map<string, number>();
  for (const [key, tally] of tallies) {
    leftover.set(key, Math.max(0, tally.count - (regularNeed.get(key) ?? 0)));
  }
  const notRequired: NotRequiredLine[] = [];
  for (const line of inventory) {
    if (line.section === "regular") continue;
    const key = partColourKey(line.partId, line.colour);
    const available = line.itemType === "P" ? (leftover.get(key) ?? 0) : 0;
    const seen = Math.min(available, line.quantity);
    leftover.set(key, available - seen);
    notRequired.push({
      itemType: line.itemType,
      partId: line.partId,
      colour: line.colour,
      section: line.section,
      quantity: line.quantity,
      seen,
    });
  }

  const known = new Set(inventory.map((line) => partColourKey(line.partId, line.colour)));
  const unexpected: UnexpectedPart[] = [];
  const firstSeen = new Map<string, SeenObservation>();
  for (const observation of observations) {
    if (observation.kind === "seen") {
      firstSeen.set(partColourKey(observation.part, observation.colour), observation);
    }
  }
  for (const [key, tally] of tallies) {
    const sample = firstSeen.get(key);
    if (!known.has(key) && sample) {
      unexpected.push({ partId: sample.part, colour: sample.colour, count: tally.count });
    }
  }

  const unsure = lines.filter((line) => line.status === "unsure").map(unsureItem);
  const cantTell = observations.filter(
    (observation): observation is UnclearObservation => observation.kind === "unclear",
  );
  const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);
  const withStatus = (status: ReportLine["status"]): ReportLine[] =>
    lines.filter((line) => line.status === status);

  return {
    lines,
    notRequired,
    unsure,
    cantTell,
    unexpected,
    totals: {
      requiredPieces: sum(lines.map((line) => line.needed)),
      validatedPieces: sum(withStatus("ok").map((line) => line.needed)),
      missingPieces: sum(withStatus("missing").map((line) => line.shortfall)),
      unsurePieces: sum(unsure.map((item) => item.pieces)),
      cantTellPieces: sum(cantTell.map((observation) => observation.count)),
      okLines: withStatus("ok").length,
      missingLines: withStatus("missing").length,
      unsureLines: withStatus("unsure").length,
    },
    disclaimer: DISCLAIMER,
  };
}
