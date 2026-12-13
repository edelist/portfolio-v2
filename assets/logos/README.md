# assets/logos

Company / school marks. On a card they sit in the header next to the
traffic-light dots; on a leaf they sit at the left of the row. Either way they
render at 15×15, greyscale, and colourize when you hover the block they're in
— leaves included, since they carry `.jos-card` for exactly that.

Filenames are referenced directly in `index.html`, so they must match:

| file                      | where                          | have it? |
| -------------------------| ------------------------------ | -------- |
| `bu-rugby.svg`           | `Men's Rugby` leaf             | yes      |
| `bu-pep-band.svg`        | `Pep Band` leaf                | yes      |
| `tke.svg`                | `Tau Kappa Epsilon` leaf       | yes      |
| `camp-arowhon.svg`       | `Camp Arowhon` leaf            | yes      |
| `upper-canada-college.svg`| `ucc.on.ca` card               | yes      |
| `boston-university.svg`  | `bu.edu` card                  | yes      |
| `fortune.svg`            | `4tune.vip` card               | yes      |
| `sonder-ground.svg`      | `sonder.ground` card           | yes      |
| `big-night.svg`          | `Big Night Entertainment` leaf | yes      |
| `red-bull.svg`           | `Red Bull USA` leaf            | yes      |
| `general-motors.svg`     | `gm.com` card                  | yes      |
| `red-hat.svg`            | `redhat.com` card              | yes      |
| `roomform.svg`           | `roomform.ai` card             | yes      |
| `kyrall.svg`             | `kyrall.com` card              | yes      |

No logo by choice: `manhattan.nyc`, `Hockey`, `hongkong.sar`, `Sports`, `Music`, `Boarding`, `sites.bu.edu/boas`, `tellura.pub`, `tke.dodgeball`.

## These files are too big — and the obvious fixes change how they look

They render at **15×15 px** but total 2.1 MB (575 KB as served, gzipped) —
`roomform.svg` alone is 702 KB, `boston-university.svg` 408 KB. They are
auto-traced: thousands of path nodes for detail invisible at 15px.

Both quick fixes were measured against the current rendering and rejected:

- **PNG rasters** (even at 1×–4×, made from the browser's own rendering) match
  only where a logo lands on a whole pixel. On phones, and between 1100 and
  1260px where the timeline is scaled, card heights put logos at fractional
  positions; the browser redraws an SVG crisply there but resamples a PNG, and
  the difference shows (up to 143 of 255 levels on the UCC crest).
- **Rounding path coordinates** to 1–2 decimals changes the rendering too (up
  to 108 levels), because these paths use relative coordinates and the
  rounding accumulates.

The real fix is a clean vector source per mark — the organisation's own SVG,
or a hand-simplified one — replacing the traced file, checked against the
current rendering before it lands.

Notes:

- **SVG preferred** — they're 15px on screen and need to stay crisp. A
  transparent PNG at 64×64 or larger works too; change the extension in
  `index.html` if you use one.
- **Square-ish marks only.** Use the logomark (the icon), not the full
  wordmark — a wide lockup squeezed into 15px is illegible. The slot uses
  `fit="contain"`, so it letterboxes rather than crops.
- **Transparent background**, or the mark will sit in a visible box.
- A missing file leaves a small dashed placeholder in the header rather
  than breaking the row, so you can add them one at a time.
- These are third-party trademarks. Using them to say where you worked is
  ordinary résumé practice; don't restyle or recolour them.

To add a logo to another card, copy the `<photo-slot class="jos-logo" …>`
line in that card's header in `index.html`.
