import {
  UNCLEAR_REASONS,
  type Observation,
  type UnclearObservation,
  type UnclearReason,
} from "./types.ts";

export class ObservationError extends Error {
  override name = "ObservationError";
}

type Raw = Record<string, unknown>;

const isRecord = (value: unknown): value is Raw =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const text = (raw: Raw, field: string, where: string): string => {
  const value = raw[field];
  if (typeof value !== "string" || value.trim() === "") {
    throw new ObservationError(`${where}: ${field} must be a non-empty string.`);
  }
  return value.trim();
};

const optionalText = (raw: Raw, field: string, where: string): string | undefined =>
  raw[field] === undefined ? undefined : text(raw, field, where);

const positiveInteger = (value: unknown, where: string): number => {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
    throw new ObservationError(`${where}: count must be a positive whole number.`);
  }
  return value;
};

const isReason = (value: unknown): value is UnclearReason =>
  typeof value === "string" && (UNCLEAR_REASONS as readonly string[]).includes(value);

function parseUnclear(raw: Raw, where: string): UnclearObservation {
  if (!isReason(raw["unclear"])) {
    throw new ObservationError(
      `${where}: unclear reason must be one of ${UNCLEAR_REASONS.join(", ")}.`,
    );
  }
  const part = optionalText(raw, "part", where);
  const colour = optionalText(raw, "colour", where);
  return {
    kind: "unclear",
    reason: raw["unclear"],
    description: text(raw, "description", where),
    count: raw["count"] === undefined ? 1 : positiveInteger(raw["count"], where),
    ...(part === undefined ? {} : { part }),
    ...(colour === undefined ? {} : { colour }),
  };
}

/**
 * Validate observations, normally read from JSON. A seen entry is
 * `{ part, colour, count, confidence }`; an unclear one is
 * `{ unclear: <reason>, description, count?, part?, colour? }`.
 */
export function parseObservations(input: unknown): Observation[] {
  if (!Array.isArray(input)) {
    throw new ObservationError("Observations must be a JSON array.");
  }
  return input.map((entry: unknown, index): Observation => {
    const where = `Observation ${index + 1}`;
    if (!isRecord(entry)) throw new ObservationError(`${where}: must be an object.`);
    if (entry["unclear"] !== undefined) return parseUnclear(entry, where);

    const confidence = entry["confidence"];
    if (typeof confidence !== "number" || !(confidence >= 0 && confidence <= 1)) {
      throw new ObservationError(`${where}: confidence must be a number from 0 to 1.`);
    }
    return {
      kind: "seen",
      part: text(entry, "part", where),
      colour: text(entry, "colour", where),
      count: positiveInteger(entry["count"], where),
      confidence,
    };
  });
}
