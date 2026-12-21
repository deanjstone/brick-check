# brick-check

Check that a LEGO set is complete before it is sold, without counting or sorting every piece.

## How it works

1. Pull the set's parts list (part, colour, quantity) from BrickLink.
2. Spread the loose parts in a single layer and photograph them.
3. Compare what the photos show against the parts list and report:
   - parts seen
   - parts that look missing
   - a confidence level per line, with "can't tell" for overlapping or tiny parts

A photo screen finds missing distinctive parts. It cannot prove a set is complete.

## Layout

- `src/inventory/`: parse a BrickLink inventory XML export, or a `part,colour,quantity` CSV, into lines keyed on part, colour and section.
- `src/compare/`: compare inventory lines with photo observations and print a completeness report.
- `src/scan/`: offline detection of part regions in a photo (copied from brickscope, see `THIRD_PARTY_NOTICES.md`).
- `src/cli.ts`: the `brick-check` command.
- `inventories/`: BrickLink parts lists per set (gitignored).
- `photos/`: your photos (gitignored, never committed).
- `docs/`: method notes and `references.md`, the log of reference repos and their licences.
- `scripts/check.sh`: the local check CI also runs.

Everything runs offline. Nothing calls Brickognize or any other hosted API, and nothing scrapes BrickLink.

## Setup

Needs Node 24 or later and pnpm (the version is pinned in `package.json`).

```bash
pnpm install
```

Copy `.env.example` to `.env` if you add anything that needs a secret. Secrets live in Bitwarden Secrets Manager as `BRICK_CHECK_<KEY>`. The core needs none.

## Usage

Report: compare a parts list with what the photos showed.

```bash
pnpm brick-check report --inventory inventories/<set>.xml --observations observations.json
```

- `--inventory`: a BrickLink XML export (`<INVENTORY><ITEM>`), or a CSV of `part,colour,quantity` with an optional `section` column. Text starting with `<` is read as XML.
- `--observations`: a JSON array. Use the same colour id or name as the inventory.
- `--unsure-below <0-1>`: confidence under which a full count is called unsure (default 0.7).
- `--json`: print the report as JSON instead of text.

```json
[
  { "part": "3001", "colour": "5", "count": 4, "confidence": 0.9 },
  { "unclear": "overlapping", "description": "pile, top left", "part": "3002", "colour": "5" }
]
```

`unclear` is one of `overlapping`, `tiny`, `touching`, `border`, `other`. `count`, `part` and `colour` are optional hints on an unclear region.

Each regular inventory line comes out `ok`, `missing` or `unsure`. A part seen in one colour never covers the same part in another colour. Extras, counterparts and alternates are listed but never required. The report prints validated pieces, the unsure pieces with descriptions, and a "can't tell" list of regions that may hide missing parts.

Scan: list the part regions found in one photo, as JSON.

```bash
pnpm brick-check scan photos/<photo>.jpg [--max-regions 30]
```

It prints the region count, each box in percent of the image, size flags (`touchesBorder`, `large`, `tiny`) and warnings. It proposes regions only; it does not name parts.

## Check

```bash
bash scripts/check.sh
```

This runs the file checks, then `pnpm install --frozen-lockfile`, `pnpm typecheck` and `pnpm test`. CI runs the same script.

Status: core only (inventory, compare, scan, CLI). Part identification from a photo is not built yet.

## Licence

GPL-3.0. See `LICENSE`.
