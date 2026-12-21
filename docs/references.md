# References

Rule: any GitHub repo may be used as a reference, licence permitting. Check the licence with
`gh api repos/<owner>/<repo> --jq .license.spdx_id` before relying on a repo, and add it here.

This repo is GPL-3.0. Code from GPL-3.0 repos and permissive repos (MIT, Apache-2.0, BSD) may be
copied in, with attribution and the licence notice kept. A repo with no licence grants no rights,
so it cannot be copied. Other licences (AGPL, proprietary) are ideas only.

| Repo | What it is | Licence (checked 2026-12-21) | Use |
| --- | --- | --- | --- |
| [rgriebl/brickstore](https://github.com/rgriebl/brickstore) | Offline BrickLink inventory tool | GPL-3.0 | Copy allowed with attribution; note the source in the commit. |
| [GenieTim/PieceAnalyzer](https://github.com/GenieTim/PieceAnalyzer) | Compares a set's pieces to piece types | GPL-3.0 | Copy allowed with attribution; note the source in the commit. |
| [Angel-Karasu/lego-pieces](https://github.com/Angel-Karasu/lego-pieces) | Saves a set's piece list to CSV | GPL-3.0 | Copy allowed with attribution; note the source in the commit. |
| [philippkueng/lego-inventory](https://github.com/philippkueng/lego-inventory) | Sorting loose parts back into sets | none | Do not copy. Read for ideas at most. |
| [marcins/lego-check](https://github.com/marcins/lego-check) | Checks the LEGO site for item status changes | none | Do not copy. Read for ideas at most. |

## Adding a repo

1. Run the `gh api` licence check above.
2. Add a row: repo, what it is, licence, and how it may be used.
3. GPL-3.0 or permissive licence (MIT, Apache-2.0, BSD): code may be reused with attribution and the licence notice kept.
4. AGPL, proprietary or no licence: ideas only.

## Survey (2026-12-21)

Read the three GPL-3.0 repos for anything worth copying. Nothing copied.

| Repo | Finding | Copied? |
| --- | --- | --- |
| brickstore | Documents the BrickLink inventory XML shape: `<INVENTORY><ITEM>` with `ITEMTYPE`, `ITEMID`, `COLOR`, `QTY` (wanted lists use `MINQTY`). `QTY` can contain thousands commas, so strip them before parsing. A file format is a fact, not code. | No. A small parser of our own is simpler than lifting a Qt/C++ importer. |
| lego-pieces | 22-line scraper of the BrickLink catalog inventory page, sent with a browser user agent. It merges rows by part name, which drops the colour, so it would hide missing parts of the same shape in another colour. | No. Wrong grouping for our use. |
| PieceAnalyzer | Loads parts lists from Rebrickable CSV dumps (`inventories`, `inventory_parts`, `colors`) instead of scraping. A possible fallback source if BrickLink blocks the fetch. | No. PHP and Symfony. Check Rebrickable's terms before using its data. |

Conclusion: our inventory step is to read a BrickLink XML export (or the catalog page) into part, colour and quantity, keyed on both part and colour.

## Survey 2 (2026-12-21)

Licences checked with `gh api`. Only brickscope is worth copying from.

| Repo | Licence | Verdict | Note |
| --- | --- | --- | --- |
| [NazarLysyi/brickscope](https://github.com/NazarLysyi/brickscope) | MIT | Copy selected files, keep its MIT notice | TypeScript. `src/core/scan/segment.ts` finds parts on a plain background without a model. `scan/geometry.ts` and `scan/color.ts` are small helpers. `brickognize/client.ts` and `rebrickable/*` are API clients. It never compares photos to a parts list, so that step is ours. |
| [Kornhaas/Brick_Manager](https://github.com/Kornhaas/Brick_Manager) | MIT | Idea | Missing-parts data model keyed on part, colour and spare flag. BrickLink to Rebrickable ID mapping via `external_ids`. |
| [jncraton/bricki](https://github.com/jncraton/bricki) | MIT | Idea | Old-to-new part number replacements. Without a mapping, the same mould under another ID shows up as a false "missing" line. |
| [BrickBytes/bricklink_api](https://github.com/BrickBytes/bricklink_api) | MIT | Idea | BrickLink Store API `subsets` call returns a set's inventory. Needs a registered seller account. |
| [ryantheengineer/lego-sorting](https://github.com/ryantheengineer/lego-sorting) | GPL-3.0 | Idea | Webcam to Brickognize to CSV. Brickscope does it better. |
| [adner/LEGO_inventory](https://github.com/adner/LEGO_inventory) | none | Ignore | Names a set from a box photo. No parts list. |
| [thapaliyabishal/lego-detector](https://github.com/thapaliyabishal/lego-detector) | none | Ignore | One brick per image, hardcoded part dictionary. |

Not read: Spongeloaf/the-shape-sifter and FrogCosmonaut/bricklink_py (AGPL-3.0, ideas only), mreutegg/lego-sorter (Apache-2.0, dated 2018).

Service notes, from each service's own pages:

- Brickognize: no key. Terms grant the owner a licence to use uploaded images to train models. The `/predict/parts/` endpoints are marked legacy.
- Rebrickable: free key, about 1 request a second. Its terms page was not readable, so verify before relying on it. Prefer the daily CSV download.
- BrickLink API: registered sellers only, with caching limits.

## Copied code

| Repo | Licence | What was taken | Where |
| --- | --- | --- | --- |
| [NazarLysyi/brickscope](https://github.com/NazarLysyi/brickscope) at `3411dbb` | MIT | `segment.ts`, `geometry.ts`, `color.ts` and their tests, trimmed `options.ts` and `types.ts`, parts of `load.ts` and `index.ts`. HEIC, Brickognize and Rebrickable code left out. | `src/scan/`, notice in `THIRD_PARTY_NOTICES.md` |
