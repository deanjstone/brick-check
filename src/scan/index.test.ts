import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { scanPhoto } from "./index.ts";

let directory = "";

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "brick-check-scan-"));
});

afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});

async function writePhoto(name: string, width: number, height: number): Promise<string> {
  const path = join(directory, name);
  await sharp({ create: { width, height, channels: 3, background: { r: 245, g: 245, b: 240 } } })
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
      {
        input: await sharp({
          create: { width: 40, height: 40, channels: 3, background: { r: 0, g: 85, b: 191 } },
        })
          .png()
          .toBuffer(),
        left: 200,
        top: 100,
      },
    ])
    .png()
    .toFile(path);
  return path;
}

describe("scanPhoto", () => {
  it("finds the parts in a photo file and reports the image size", async () => {
    const result = await scanPhoto(await writePhoto("two-parts.png", 400, 200));

    expect(result.image).toEqual({ width: 400, height: 200 });
    expect(result.count).toBe(2);
    expect(result.regions.map((region) => region.box)).toEqual([
      [10, 10, 30, 30],
      [50, 50, 60, 70],
    ]);
  });

  it("rejects a file that is not an image, naming the file", async () => {
    await expect(scanPhoto(join(directory, "missing.png"))).rejects.toThrow(/missing\.png/);
  });

  it("rejects out-of-range detection settings before touching the file", async () => {
    await expect(scanPhoto("unused.png", { minContrast: 1 })).rejects.toThrow(/minContrast/);
  });
});
