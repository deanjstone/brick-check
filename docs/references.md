# References

Rule: any GitHub repo may be used as a reference, licence permitting. Check the licence with
`gh api repos/<owner>/<repo> --jq .license.spdx_id` before relying on a repo, and add it here.

This repo is Apache-2.0. Copyleft (GPL) code cannot be copied into it. A repo with no licence
grants no rights, so it cannot be copied either.

| Repo | What it is | Licence (checked 2026-12-21) | Use |
| --- | --- | --- | --- |
| [rgriebl/brickstore](https://github.com/rgriebl/brickstore) | Offline BrickLink inventory tool | GPL-3.0 | Ideas only. Never copy code. |
| [GenieTim/PieceAnalyzer](https://github.com/GenieTim/PieceAnalyzer) | Compares a set's pieces to piece types | GPL-3.0 | Ideas only. Never copy code. |
| [Angel-Karasu/lego-pieces](https://github.com/Angel-Karasu/lego-pieces) | Saves a set's piece list to CSV | GPL-3.0 | Ideas only. Never copy code. |
| [philippkueng/lego-inventory](https://github.com/philippkueng/lego-inventory) | Sorting loose parts back into sets | none | Do not copy. Read for ideas at most. |
| [marcins/lego-check](https://github.com/marcins/lego-check) | Checks the LEGO site for item status changes | none | Do not copy. Read for ideas at most. |

## Adding a repo

1. Run the `gh api` licence check above.
2. Add a row: repo, what it is, licence, and how it may be used.
3. Permissive licence (MIT, Apache-2.0, BSD): code may be reused with attribution and the licence notice kept.
4. GPL, AGPL or no licence: ideas only.
