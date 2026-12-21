import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { compare, formatReport, parseObservations } from "./compare/index.ts";
import { parseInventory } from "./inventory/index.ts";
import { scanPhoto } from "./scan/index.ts";

export interface Io {
  out: (text: string) => void;
  err: (text: string) => void;
}

const USAGE = `Usage:
  brick-check report --inventory <xml|csv> --observations <json> [--unsure-below <0-1>] [--json]
  brick-check scan <photo> [--max-regions <n>]

A photo screen finds missing distinctive parts. It cannot prove a set is complete.`;

class UsageError extends Error {
  override name = "UsageError";
}

async function report(args: string[], io: Io): Promise<void> {
  const { values } = parseArgs({
    args,
    options: {
      inventory: { type: "string" },
      observations: { type: "string" },
      "unsure-below": { type: "string" },
      json: { type: "boolean", default: false },
    },
    strict: true,
  });
  if (!values.inventory) throw new UsageError("report needs --inventory <xml|csv>.");
  if (!values.observations) throw new UsageError("report needs --observations <json>.");

  const unsureBelow = values["unsure-below"] === undefined ? undefined : Number(values["unsure-below"]);
  if (unsureBelow !== undefined && !(unsureBelow >= 0 && unsureBelow <= 1)) {
    throw new UsageError("--unsure-below must be a number from 0 to 1.");
  }

  const inventory = parseInventory(await readFile(values.inventory, "utf8"));
  const observations = parseObservations(JSON.parse(await readFile(values.observations, "utf8")));
  const result = compare(inventory, observations, unsureBelow === undefined ? {} : { unsureBelow });
  io.out(values.json ? `${JSON.stringify(result, null, 2)}\n` : `${formatReport(result)}\n`);
}

async function scan(args: string[], io: Io): Promise<void> {
  const { values, positionals } = parseArgs({
    args,
    options: { "max-regions": { type: "string" } },
    allowPositionals: true,
    strict: true,
  });
  const [photo] = positionals;
  if (!photo) throw new UsageError("scan needs a <photo> path.");

  const maxRegions = values["max-regions"] === undefined ? undefined : Number(values["max-regions"]);
  const result = await scanPhoto(photo, maxRegions === undefined ? {} : { maxRegions });
  io.out(`${JSON.stringify(result, null, 2)}\n`);
}

/** Run the CLI. Returns the exit code: 0 ok, 1 failure, 2 bad usage. */
export async function run(argv: string[], io: Io): Promise<number> {
  const [command, ...rest] = argv;
  try {
    if (command === "report") await report(rest, io);
    else if (command === "scan") await scan(rest, io);
    else throw new UsageError(`Unknown command${command ? ` "${command}"` : ""}.`);
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const isUsage =
      error instanceof UsageError ||
      (error instanceof TypeError && "code" in error && String(error.code).startsWith("ERR_PARSE_ARGS"));
    io.err(isUsage ? `${message}\n\n${USAGE}\n` : `${message}\n`);
    return isUsage ? 2 : 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await run(process.argv.slice(2), {
    out: (text) => process.stdout.write(text),
    err: (text) => process.stderr.write(text),
  });
}
