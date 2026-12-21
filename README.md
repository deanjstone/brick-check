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

- `inventories/`: BrickLink parts lists per set (gitignored).
- `photos/`: your photos (gitignored, never committed).
- `docs/`: method notes.
- `scripts/check.sh`: the local check CI also runs.

## Setup

Copy the example env file to a local one and fill it in. Secrets live in Bitwarden Secrets Manager as `BRICK_CHECK_<KEY>`.

## Check

```bash
bash scripts/check.sh
```

Status: scaffold only, no tooling yet.

## Licence

GPL-3.0. See `LICENSE`.
