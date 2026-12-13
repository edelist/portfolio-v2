# assets/thumbs

Project thumbnails for the **logs** section. Each one fills the content pane
of its card — the card is built to read as a screenshot of the thing, so the
image is the first thing under the title bar, not a decoration beside it.

Filenames are referenced directly in `index.html`, so they must match:

| file                        | card               | have it? |
| --------------------------- | ------------------ | -------- |
| `roomform.webp`             | `roomform.ai`      | yes      |
| `dodgeball.webp`            | `tke.dodgeball`    | yes      |
| `ansible-wrangler.webp`     | `ansible.wrangler` | yes      |
| `vslam.webp`                | `vslam.3d`         | yes      |
| `audio-style-transfer.webp` | `melstyle.ai`      | yes      |
| `filesystem.webp`           | `fs.impl`          | yes      |
| `threads.webp`              | `threads.lib`      | yes      |
| `unix-shell.webp`           | `unix.shell`       | yes      |
| `alu.webp`                  | `alu.v`            | yes      |
| `sevenseg.webp`             | `sevenseg.drv`     | yes      |
| `bike-light.webp`           | `bike.light`       | yes      |
| `fpga-clock.webp`           | `fpga.clock`       | yes      |
| `gopher.webp`               | `gopher.app`       | yes      |
| `tellura.webp`              | `tellura.pub`      | yes      |
| `pokemon.webp`              | `pokemon.sim`      | yes      |

All fifteen are in. **A missing file would not be a broken layout** anyway:
`<photo-slot>` renders a dashed placeholder captioned with the path it wants,
at the correct size, so a replacement can land whenever.

**They load lazily** (`lazy` on each `<photo-slot>`): the browser fetches a
thumbnail only as the logs section nears the screen, so the first visit
doesn't spend ~320KB on images far below the fold. Keep `lazy` on new
thumbnails — and never put it on a logo (see `js/photo-slot.js`).

## How these were normalised

The supplied files ranged from 200×200 to 2777×1857, aspect ratios from 0.92
to 3.50, and seven of them were PNGs carrying a `.jpg` extension. They were
cut to 16:10 under two different treatments, because they are two different
kinds of picture (and are now WebP — see "If you replace one"):

- **Crop** (`bike-light`, `tellura`, `unix-shell`) — photos, and anything
  already near 16:10. Centre-cropped to fill the pane.
- **Fit** (everything else) — diagrams, plots, logos and icons, letterboxed
  onto a matched background rather than cropped. **This is the important
  one.** `audio-style-transfer` is a 3.14:1 spectrogram and `ansible-wrangler`
  is 3.50:1; a centre crop to 16:10 throws away half the width, which for a
  plot or a schematic is the half carrying the information.

The letterbox colour is sampled from each source's own corners, so it's
invisible where the source already had a flat margin — white behind the
diagrams, black behind the Roomform logo, the BASH card's own charcoal.

**Transparent sources are flattened onto white, never onto the panel.** Five
of them (`alu`, `filesystem`, `threads`, `sevenseg`, `audio-style-transfer`)
are black line art on transparency. Flattened onto the card's dark panel they
would have disappeared entirely.

Nothing was upscaled beyond 2.2×, so the two 200×200 icons land at 512×320
rather than being stretched to mush.

## If you replace one

Cut it to 16:10 by the crop/fit rule above (that is what keeps the wide ones
legible), then

```
python3 tools/photos.py --thumb ~/Desktop/vslam-16x10.png vslam
```

writes `assets/thumbs/vslam.webp`: at most 1000px wide, WebP quality 85,
colour profile kept. **It must survive being desaturated** — the pane sits at
`grayscale(.55)` / 82% opacity until you hover the card, so an image that
reads only through its colour will look dead at rest.

## Two things worth knowing

**`unix-shell.webp` is 267×167** — smaller than the 379px box it renders in,
so it is visibly soft, and worse on a hidpi screen. It's the only one below
1×. A larger source would fix it.

**Six are stock logos rather than artefacts of the work**: `ansible-wrangler`
(the Ansible mark), `filesystem` and `threads` (generic icons), `unix-shell`
(the BASH logo), `gopher` (a cartoon gopher), `dodgeball` (the St. Jude
mark). They're clean and they read, but the eight that *are* real output —
the ALU schematic, the FPGA board, the spectrogram, the SLAM point cloud, the
clock block diagram, the pickup wiring, the bike light on the bench, the
Roomform mark — are noticeably stronger in the grid. Screenshots of your own
work beat category icons here, because the card is already shaped like a
window.
