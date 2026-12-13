# assets/logos

Company / school marks. On a card they sit in the header next to the
traffic-light dots; on a leaf they sit at the left of the row. Either way they
render at 15×15, greyscale, and colourize when you hover the block they're in
— leaves included, since they carry `.jos-card` for exactly that.

The page loads the SVGs in this folder, rebuilt from the traced sources in `src/` (see below).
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

## How the SVGs are made

The sources in `src/` are auto-traced: 2.1 MB in all, up to 17,000 tiny
curves in one 15px mark. The page loads the files in this folder instead —
the same shapes, flattened and simplified to within 1/1000 of each logo's
size, rounded, and with neighbouring paths of one colour merged: about
200 KB, 72 KB as served. They are still vectors, so they stay sharp at any
position and zoom (a PNG went soft wherever a card landed on a fractional
pixel). To add or change a logo, put its SVG in `src/` and run

```
python3 tools/logos.py NAME
```

then point the card's `<photo-slot src="./assets/logos/NAME.svg">` at it.
Checked against the traces in the page's 15px box at 1x–3x and at whole and
fractional offsets: the only differences are anti-aliasing, a few percent of
edge pixels on the most detailed marks (UCC, BU, the two BU badges, Camp
Arowhon) by 1–3 levels on average. A clean vector source per mark, the
organisation's own SVG rather than a trace, would be smaller still.
