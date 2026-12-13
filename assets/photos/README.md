# assets/photos

Drop your photos in here as ordinary files and commit them. Nothing on the
site accepts an upload from a visitor — these files *are* the photos.

## Hero mosaic

**Dropping a file in this folder is not enough — it also has to be listed in
`js/photos.js`.** That list is the pool; the folder is just storage. A name in
the list with no file behind it leaves that tile empty, so you can fill the
wall a few photos at a time.

**Add a photo with the script, not by copying the original in:**

```
python3 tools/photos.py ~/Pictures/IMG_4410.jpg hero-26
```

writes `hero-26.webp` here — EXIF rotation applied, 720px on the short side
(never enlarged), WebP quality 90, **colour profile kept** — then add
`'hero-26.webp'` to the list in `js/photos.js`. Needs Pillow.

Why those settings:

- **the whole pool loads, eagerly, on first visit**, because this wall is the
  hero background and above the fold. Camera originals made it 12.9 MB; the
  same 25 photos prepared this way are 3.1 MB.
- 720px is the largest a tile ever gets on its short side (a 5K screen at 2×),
  so no screen enlarges a prepared photo. The four already smaller than that
  (`hero-14`, `-15`, `-17`, `-18`) are kept at their own size.
- phone photos are often **Display P3**. Dropping the profile, as most
  converters do by default, leaves them 6–12% less saturated.
- landscape or portrait both work; tiles crop to fill.

Names are `hero-NN.webp` — zero-padded, one lowercase extension. That's a
convention rather than a requirement, but it sidesteps a real trap: GitHub
Pages serves from a case-sensitive filesystem, so a file actually named
`IMG_1.WEBP` listed as `.webp` will 404 in production while working perfectly
in local preview on macOS, which is not case-sensitive. Keeping every name in
one shape means never hitting it.

## Timeline polaroids — removed

The three polaroids that sat beside the flight path (`hong-kong.jpg`,
`bu-rugby.jpg`, `fortune-dj.jpg`) were taken out. Nothing references those
filenames any more, so dropping the files back in does nothing on its own —
you'd re-add the `<photo-slot>` blocks in `index.html` too.

Worth knowing if you bring them back: the left-hand polaroid positions
overlapped the city labels on the route (`hong-kong.jpg` ran 52px into the
HONG KONG label). Either place them clear of the labels' 30px lane beside
each dot, or move the labels.
