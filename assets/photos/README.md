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

writes `hero-26.webp` (720px on the short side) and `hero-26-480.webp`
(480px) here — EXIF rotation applied, never enlarged, WebP quality 80,
**colour profile kept** — then add `'hero-26.webp'` to the list in
`js/photos.js`. Needs Pillow. Both files are needed: the wall picks the size
each screen needs.

Why those settings:

- **the whole pool loads, eagerly, on first visit**, because this wall is the
  hero background and above the fold. Camera originals made it 12.9 MB;
  prepared this way the 25 are 1.0 MB at 480px and 1.9 MB at 720px, and a
  screen loads one set.
- a tile's larger side, in device pixels, is at most 480 on phones and on
  laptops up to ~1440px wide, so those get the 480 set (`js/mosaic.js` decides
  per tile); 720 is the most a tile ever needs (a 5K screen at 2×), so no
  screen enlarges a prepared photo. The four already smaller than 720
  (`hero-14`, `-15`, `-17`, `-18`) are kept at their own size there.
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
