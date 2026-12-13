"""Prepare images for the site.

    python3 tools/photos.py SOURCE NAME            a hero-wall photo   e.g.  ... ~/Pictures/IMG_4410.jpg hero-26
    python3 tools/photos.py --thumb SOURCE NAME    a project thumbnail e.g.  ... ~/Desktop/vslam-16x10.png vslam

Hero photo: writes assets/photos/NAME.webp (720px on the short side) and
NAME-480.webp (480px), both never enlarged; then add 'NAME.webp' to the list
in js/photos.js. The wall picks the size each screen needs (js/mosaic.js):
480 covers phones and laptops up to ~1440px wide, 720 covers every screen up
to a 5K display at 2x.

Thumbnail: writes assets/thumbs/NAME.webp, at most 1000px wide, from a source
already cut to 16:10 (see assets/thumbs/README.md for the crop/fit rule); then
point the card's <photo-slot> at it.

Both: EXIF rotation applied; WebP at quality 80 (photos) / 85 (thumbnails,
which carry type and diagrams); the colour profile kept — an RGB source keeps
its own (phone photos are often Display P3, and without it they lose 6-12% of
their saturation), a CMYK or greyscale one is converted to sRGB through it.
NAME is lowercase letters, digits and dashes.

Needs Pillow (pip install Pillow).
"""
import io
import os
import re
import sys

from PIL import Image, ImageCms, ImageOps

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
PHOTO_EDGES = {'': 720, '-480': 480}   # file suffix -> short edge
PHOTO_QUALITY = 80
THUMB_WIDTH = 1000
THUMB_QUALITY = 85


def load(src):
    """Open, rotate upright, and return (RGB image, ICC profile to embed or None)."""
    im = ImageOps.exif_transpose(Image.open(src))
    icc = im.info.get('icc_profile')
    if im.mode in ('RGB', 'RGBA'):
        return im.convert('RGB'), icc                    # keeps its own profile (often Display P3)
    if icc:
        # CMYK / greyscale: the profile describes the source's channels, not RGB, so convert
        # through it to sRGB rather than tagging RGB pixels with it
        return ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)),
                                         ImageCms.createProfile('sRGB'), outputMode='RGB'), None
    return im.convert('RGB'), None


def save(im, icc, path, quality):
    extra = {'icc_profile': icc} if icc else {}
    im.save(path, 'webp', quality=quality, method=6, **extra)
    return path, im.size, os.path.getsize(path)


def scaled(im, factor):
    if factor >= 1:
        return im
    return im.resize((round(im.width * factor), round(im.height * factor)), Image.LANCZOS)


def check(name):
    if not re.fullmatch(r'[a-z0-9-]+', name):
        raise SystemExit(f'NAME must be lowercase letters, digits and dashes: {name!r}')


def photo(src, name):
    check(name)
    im, icc = load(src)
    return [save(scaled(im, edge / min(im.size)), icc,
                 os.path.normpath(os.path.join(ROOT, 'photos', name + suffix + '.webp')), PHOTO_QUALITY)
            for suffix, edge in PHOTO_EDGES.items()]


def thumb(src, name):
    check(name)
    im, icc = load(src)
    return [save(scaled(im, THUMB_WIDTH / im.width), icc,
                 os.path.normpath(os.path.join(ROOT, 'thumbs', name + '.webp')), THUMB_QUALITY)]


if __name__ == '__main__':
    args = sys.argv[1:]
    fn = photo
    if args[:1] == ['--thumb']:
        fn, args = thumb, args[1:]
    if len(args) != 2:
        sys.exit(__doc__)
    for path, size, nbytes in fn(*args):
        print(f'{path}  {size[0]}x{size[1]}  {nbytes // 1024}KB')
