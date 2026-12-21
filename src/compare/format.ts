import type { Report, ReportLine } from "./types.ts";

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? "" : "s"}`;

const confidenceText = (line: ReportLine): string =>
  line.confidence === null ? "n/a" : line.confidence.toFixed(2);

const lineText = (line: ReportLine): string =>
  `  ${line.partId} colour ${line.colour}: needed ${line.needed}, seen ${line.seen}, ` +
  `confidence ${confidenceText(line)}${line.reason ? ` (${line.reason})` : ""}`;

/** Render a report as plain text. The disclaimer comes first and last on purpose. */
export function formatReport(report: Report): string {
  const { totals } = report;
  const out: string[] = [report.disclaimer, ""];

  out.push(
    `Validated pieces: ${totals.validatedPieces} of ${totals.requiredPieces}`,
    `Missing pieces: ${totals.missingPieces} (${plural(totals.missingLines, "line")})`,
    `Unsure pieces: ${totals.unsurePieces} (${plural(totals.unsureLines, "line")})`,
    `Can't tell: about ${plural(totals.cantTellPieces, "piece")} in ${plural(report.cantTell.length, "region")}`,
    "",
  );

  const section = (title: string, entries: string[]): void => {
    if (entries.length === 0) return;
    out.push(`${title}:`, ...entries, "");
  };

  section(
    "Missing",
    report.lines.filter((line) => line.status === "missing").map(lineText),
  );
  section(
    "Unsure",
    report.unsure.map((item) => `  ${item.description} (${item.pieces} pieces)`),
  );
  section(
    "Can't tell (overlapping, tiny, touching or at the border; these may hide missing parts)",
    report.cantTell.map(
      (entry) =>
        `  ${entry.reason}: ${entry.description}${entry.part ? ` [may be ${entry.part} colour ${entry.colour ?? "?"}]` : ""}`,
    ),
  );
  section(
    "Seen but not in the inventory",
    report.unexpected.map((entry) => `  ${entry.partId} colour ${entry.colour}: ${entry.count}`),
  );
  section(
    "Ok",
    report.lines.filter((line) => line.status === "ok").map(lineText),
  );
  section(
    "Not required (extra, counterpart, alternate)",
    report.notRequired.map(
      (entry) =>
        `  ${entry.section} ${entry.partId} colour ${entry.colour}: listed ${entry.quantity}, seen ${entry.seen}`,
    ),
  );

  out.push(report.disclaimer);
  return out.join("\n");
}
