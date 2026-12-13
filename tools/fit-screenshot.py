"""Fits a screenshot to the Chrome Web Store's 1280x800, 24-bit PNG (no alpha).

    python tools/fit-screenshot.py raw.png store/screenshots/1-toast.png

Scales the image down (never up) to fit, keeping its proportions, and centres it. Any
space left over is filled with the screenshot's top-left pixel colour, which is usually the
page background, so a dark-theme screenshot gets dark bands rather than light ones. Take screenshots at 1280x800 or larger for the sharpest result.
"""

import sys
from pathlib import Path

from PIL import Image

W, H = 1280, 800


def main(src, dst):
    img = Image.open(src).convert("RGB")
    background = img.getpixel((0, 0))
    scale = min(W / img.width, H / img.height, 1.0)
    if scale < 1.0:
        img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    canvas = Image.new("RGB", (W, H), background)
    canvas.paste(img, ((W - img.width) // 2, (H - img.height) // 2))
    Path(dst).parent.mkdir(parents=True, exist_ok=True)
    canvas.save(dst, "PNG")
    print(f"{src} -> {dst} ({W}x{H})")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
