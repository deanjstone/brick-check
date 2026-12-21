# Third-party notices

## brickscope

Files under `src/scan/` marked with a `Copied from` or `Adapted from` comment come from
[NazarLysyi/brickscope](https://github.com/NazarLysyi/brickscope) at commit
`3411dbb59e094bd4d73067b8aa87d2fb8fed4122`, licence MIT (checked with
`gh api repos/NazarLysyi/brickscope --jq .license.spdx_id`).

- `src/scan/segment.ts`, `segment.test.ts`: copied from `src/core/scan/`, imports adapted.
- `src/scan/geometry.ts`, `geometry.test.ts`: copied from `src/core/scan/`, imports adapted.
- `src/scan/color.ts`: copied from `src/core/scan/`.
- `src/scan/options.ts`, `src/scan/types.ts`: trimmed adaptations of the same-named files.
- `src/scan/load.ts`, `src/scan/index.ts`: new code adapted from `load.ts` and `detectRegions` in `index.ts`.

Not taken: HEIC decoding, the Brickognize client and the Rebrickable clients.

The original licence text follows.

---

MIT License

Copyright (c) 2026 Brickognize MCP

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
