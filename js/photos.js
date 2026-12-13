/**
 * photos.js — THE ONLY FILE YOU EDIT TO CHANGE PHOTOS.
 *
 * Everything visual on the site reads from here or from a plain `src`
 * attribute in index.html. Nothing on the deployed site accepts an upload
 * from a visitor: images are files in this repo, served like any other
 * asset. See README → "Photos".
 *
 * To add a hero-mosaic photo:
 *   1. python3 tools/photos.py <your photo> hero-NN
 *      (writes assets/photos/hero-NN.webp, 720px on the short side, and
 *      hero-NN-480.webp, 480px — WebP, colour profile kept; see that script)
 *   2. add 'hero-NN.webp' to the `mosaic` list below (the wall uses the
 *      -480 file on screens that don't need more — js/mosaic.js)
 * Missing files are skipped silently, so a half-filled list still renders.
 * The whole pool loads on first visit, so keep it to photos prepared that
 * way rather than camera originals.
 */
(function () {
  window.JACK_PHOTOS = {
    // Prefix applied to every bare filename in `mosaic`.
    base: './assets/photos/',

    // Hero mosaic pool. Tiles slowly cycle through this list, so the pool
    // can be much smaller than the 28 tiles on screen — 10–16 is a good
    // number. Order barely matters; tiles are offset from each other.
    //
    // Names are hero-NN.webp, zero-padded, one lowercase extension. That is a
    // convention, not a requirement — but it sidesteps a real trap: GitHub
    // Pages serves from a case-sensitive filesystem, so a stray 'IMG_1.WEBP'
    // listed here as '.webp' 404s in production while working fine in local
    // preview on macOS, which is not case-sensitive.
    mosaic: [
      'hero-01.webp',
      'hero-02.webp',
      'hero-03.webp',
      'hero-04.webp',
      'hero-05.webp',
      'hero-06.webp',
      'hero-07.webp',
      'hero-08.webp',
      'hero-09.webp',
      'hero-10.webp',
      'hero-11.webp',
      'hero-12.webp',
      'hero-13.webp',
      'hero-14.webp',
      'hero-15.webp',
      'hero-16.webp',
      'hero-17.webp',
      'hero-18.webp',
      'hero-19.webp',
      'hero-20.webp',
      'hero-21.webp',
      'hero-22.webp',
      'hero-23.webp',
      'hero-24.webp',
      'hero-25.webp',
    ],
  };
})();
