import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { run } from "./cli.ts";

const execFileAsync = promisify(execFile);

let directory = "";
let inventoryPath = "";
let observationsPath = "";

const INVENTORY = `<INVENTORY>
<ITEM><ITEMTYPE>P</ITEMTYPE><ITEMID>3001</ITEMID><COLOR>5</COLOR><QTY>1,000</QTY></ITEM>
<ITEM><ITEMTYPE>P</ITEMTYPE><ITEMID>3001</ITEMID><COLOR>11</COLOR><QTY>2</QTY></ITEM>
<ITEM><ITEMTYPE>P</ITEMTYPE><ITEMID>3002</ITEMID><COLOR>5</COLOR><QTY>3</QTY></ITEM>
</INVENTORY>`;

const OBSERVATIONS = [
  { part: "3001", colour: "5", count: 1000, confidence: 0.95 },
  { part: "3002", colour: "5", count: 3, confidence: 0.3 },
  { unclear: "overlapping", description: "pile at the top left" },
];

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "brick-check-cli-"));
  inventoryPath = join(directory, "inventory.xml");
  observationsPath = join(directory, "observations.json");
  await writeFile(inventoryPath, INVENTORY);
  await writeFile(observationsPath, JSON.stringify(OBSERVATIONS));
});

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

async function invoke(args: string[]): Promise<{ code: number; out: string; err: string }> {
  let out = "";
  let err = "";
  const code = await run(args, {
    out: (text) => (out += text),
    err: (text) => (err += text),
  });
  return { code, out, err };
}

describe("brick-check report", () => {
  it("prints the report with validated pieces, unsure items and the disclaimer", async () => {
    const { code, out } = await invoke([
      "report",
      "--inventory",
      inventoryPath,
      "--observations",
      observationsPath,
    ]);

    expect(code).toBe(0);
    expect(out).toMatch(/cannot prove a set is complete/i);
    expect(out).toMatch(/Validated pieces: 1000 of 1005/);
    expect(out).toContain("3002 colour 5");
    expect(out).toContain("pile at the top left");
    expect(out).toMatch(/3001 colour 11: needed 2, seen 0/);
  });

  it("prints the report as JSON with --json", async () => {
    const { code, out } = await invoke([
      "report",
      "--inventory",
      inventoryPath,
      "--observations",
      observationsPath,
      "--json",
    ]);

    expect(code).toBe(0);
    expect(JSON.parse(out).totals).toMatchObject({ validatedPieces: 1000, missingPieces: 2 });
  });

  it("reads a CSV inventory", async () => {
    const csvPath = join(directory, "inventory.csv");
    await writeFile(csvPath, "part,colour,quantity\n3001,5,1000\n");

    const { code, out } = await invoke([
      "report",
      "--inventory",
      csvPath,
      "--observations",
      observationsPath,
    ]);

    expect(code).toBe(0);
    expect(out).toMatch(/Validated pieces: 1000 of 1000/);
  });

  it("fails with a message when a required flag is missing", async () => {
    const { code, out, err } = await invoke(["report", "--inventory", inventoryPath]);

    expect(code).toBe(2);
    expect(out).toBe("");
    expect(err).toMatch(/--observations/);
  });

  it("fails with a message when the observations are invalid", async () => {
    const badPath = join(directory, "bad.json");
    await writeFile(badPath, JSON.stringify([{ part: "3001", colour: "5", count: 1, confidence: 7 }]));

    const { code, err } = await invoke(["report", "--inventory", inventoryPath, "--observations", badPath]);

    expect(code).toBe(1);
    expect(err).toMatch(/confidence/);
  });
});

describe("brick-check scan", () => {
  it("prints the detected regions as JSON", async () => {
    const photo = join(directory, "photo.png");
    await sharp({ create: { width: 400, height: 200, channels: 3, background: { r: 245, g: 245, b: 240 } } })
      .composite([
        {
          input: await sharp({
            create: { width: 80, height: 40, channels: 3, background: { r: 201, g: 26, b: 9 } },
          })
            .png()
            .toBuffer(),
          left: 40,
          top: 20,
        },
      ])
      .png()
      .toFile(photo);

    const { code, out } = await invoke(["scan", photo]);

    expect(code).toBe(0);
    const result = JSON.parse(out);
    expect(result.count).toBe(1);
    expect(result.regions[0]).toMatchObject({ box: [10, 10, 30, 30], touchesBorder: false });
    expect(result.warnings).toEqual([]);
  });

  it("fails with a message when no photo is given", async () => {
    const { code, err } = await invoke(["scan"]);

    expect(code).toBe(2);
    expect(err).toMatch(/photo/);
  });
});

describe("brick-check usage", () => {
  it("prints usage and exits 2 for an unknown command", async () => {
    const { code, err } = await invoke(["frobnicate"]);

    expect(code).toBe(2);
    expect(err).toMatch(/usage/i);
  });

  it("runs as a process from the package script entry", async () => {
    const { stdout } = await execFileAsync("node", [
      "src/cli.ts",
      "report",
      "--inventory",
      inventoryPath,
      "--observations",
      observationsPath,
    ]);

    expect(stdout).toMatch(/Validated pieces/);
  });
});
