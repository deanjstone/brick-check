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
