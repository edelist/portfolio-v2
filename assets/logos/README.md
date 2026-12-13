# assets/logos

Company / school marks. On a card they sit in the header next to the
traffic-light dots; on a leaf they sit at the left of the row. Either way they
render at 15×15, greyscale, and colourize when you hover the block they're in
— leaves included, since they carry `.jos-card` for exactly that.

The page loads PNGs, rendered from the SVG sources in `src/` (see below).
Filenames are referenced directly in `index.html`, so they must match:

| source in `src/`          | where                          | have it? |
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

## How the PNGs are made

The sources in `src/` are auto-traced SVGs — 2.1 MB in all, thousands of path
nodes for detail invisible at 15px. The page doesn't load them. It loads
`NAME.png`, `NAME@2x.png`, `NAME@3x.png` and `NAME@4x.png` (55 KB for all
fourteen), and `<photo-slot hidpi="4">` picks the one for the screen's
density. To add or change a logo, put its SVG in `src/` and run

```
node tools/logos.mjs NAME
```

which screenshots the SVG exactly as the page draws it (a 15px box,
`object-fit: contain`) at each density, using the installed Chrome. Then
point the card's `<photo-slot hidpi="4" src="./assets/logos/NAME.png">` at
it.

Where a logo lands on whole pixels the PNG shows what the SVG showed. Where
a card lands on a fractional pixel — on phones, and between 1100 and 1260px
where the timeline is scaled — the browser resamples the PNG, so a fine mark
(the UCC crest, Camp Arowhon) reads a touch softer than the SVG did. That is
the cost of 55 KB instead of 575 KB; a clean vector source per mark (the
organisation's own SVG, not a trace) would remove it, and a small one could
then be served as SVG again.
