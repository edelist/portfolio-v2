"""Prepare a photo for the hero wall.

    python3 tools/photos.py SOURCE NAME      e.g.  python3 tools/photos.py ~/Pictures/IMG_4410.jpg hero-26

Writes assets/photos/NAME.webp: EXIF rotation applied, short edge 720px (never
enlarged), WebP quality 90, and the source's colour profile kept (an RGB
source keeps its own profile; a CMYK or greyscale one is converted to sRGB
through it). NAME is lowercase letters, digits and dashes. Then add
'NAME.webp' to the list in js/photos.js.

Why these numbers: a wall tile is at most ~720 device px on its short side (a
5K screen at 2x); 720 covers every screen without enlarging a photo, and the
wall shows photos at 14% (dark) / 9% (light) opacity until the cursor lifts one.
The colour profile matters: phone photos are often Display P3, and without the
profile they lose 6-12% of their saturation.

Needs Pillow (pip install Pillow).
"""
import io
import os
import re
import sys

from PIL import Image, ImageCms, ImageOps

SHORT_EDGE = 720
QUALITY = 90
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'photos')


def prepare(src, name):
    if not re.fullmatch(r'[a-z0-9-]+', name):
        raise SystemExit(f'NAME must be lowercase letters, digits and dashes: {name!r}')
    im = ImageOps.exif_transpose(Image.open(src))
    icc = im.info.get('icc_profile')
    if im.mode in ('RGB', 'RGBA'):
        im = im.convert('RGB')                       # keeps its own profile (often Display P3)
    elif icc:
        # CMYK / greyscale: the profile describes the source's channels, not RGB, so convert
        # through it to sRGB rather than tagging RGB pixels with it
        im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)),
                                       ImageCms.createProfile('sRGB'), outputMode='RGB')
        icc = None
    else:
        im = im.convert('RGB')
    scale = min(1, SHORT_EDGE / min(im.size))
    if scale < 1:
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    out = os.path.normpath(os.path.join(OUT, name + '.webp'))
    extra = {'icc_profile': icc} if icc else {}
    im.save(out, 'webp', quality=QUALITY, method=6, **extra)
    return out, im.size, os.path.getsize(out)


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    path, size, nbytes = prepare(sys.argv[1], sys.argv[2])
    print(f'{path}  {size[0]}x{size[1]}  {nbytes // 1024}KB')
