"""Image helpers for the Cinematic Hero Storybook CLI (scripts/hero-storybook.mjs).

Needs Python 3 with Pillow. Commands:
  prep-photo <in> <out.jpg>      fix rotation, fit 1024 px, JPEG q90 (reference photo)
  hd <in> <out.jpg> [scale]      print master: Lanczos upscale (default 2x) + gentle
                                 unsharp mask, JPEG q94, 4:4:4 chroma, 300 dpi tag
"""
import sys
from PIL import Image, ImageFilter, ImageOps


def prep_photo(src, dst):
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    im.thumbnail((1024, 1024), Image.LANCZOS)
    im.save(dst, "JPEG", quality=90, optimize=True)


def hd(src, dst, scale=2.0):
    im = Image.open(src).convert("RGB")
    w, h = im.size
    big = im.resize((int(w * scale), int(h * scale)), Image.LANCZOS)
    big = big.filter(ImageFilter.UnsharpMask(radius=1.6, percent=55, threshold=2))
    big.save(dst, "JPEG", quality=94, subsampling=0, optimize=True, dpi=(300, 300))


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "prep-photo":
        prep_photo(sys.argv[2], sys.argv[3])
    elif cmd == "hd":
        hd(sys.argv[2], sys.argv[3], float(sys.argv[4]) if len(sys.argv) > 4 else 2.0)
    else:
        raise SystemExit("unknown command " + cmd)
