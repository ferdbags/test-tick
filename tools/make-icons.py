"""Draws Test Tick's Chrome Web Store promo tile with Pillow.

    python tools/make-icons.py

Writes store/promo-tile-440x280.png. The extension icons in extension/icons/ are
hand-made and are not drawn here: the tile reads extension/icons/icon128.png as its
logo, so rerun this after replacing that file.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ICONS = ROOT / "extension" / "icons"
STORE = ROOT / "store"


def font(names, size):
    for name in names:
        for folder in (Path("C:/Windows/Fonts"), Path("/Library/Fonts"),
                       Path("/System/Library/Fonts"), Path("/usr/share/fonts/truetype/dejavu")):
            f = folder / name
            if f.exists():
                return ImageFont.truetype(str(f), size)
    return ImageFont.load_default(size)


def promo_tile():
    """440x280, 24-bit (no alpha), as the store asks for."""
    w, h = 440, 280
    tile = Image.new("RGB", (w, h), (13, 17, 23))
    d = ImageDraw.Draw(tile)
    # a few faint "file rows" behind the text, ticked like a PR file list
    for i, y in enumerate(range(28, h, 34)):
        d.rounded_rectangle([196, y, w - 24, y + 22], radius=5, fill=(22, 27, 34))
        if i % 2 == 0:
            d.rounded_rectangle([w - 46, y + 4, w - 32, y + 18], radius=3, fill=(21, 128, 61))
    icon = Image.open(ICONS / "icon128.png").convert("RGBA")
    if icon.size != (128, 128):
        icon = icon.resize((128, 128), Image.LANCZOS)
    tile.paste(icon, (24, (h - 128) // 2), icon)

    bold = font(["segoeuib.ttf", "Helvetica.ttc", "DejaVuSans-Bold.ttf"], 40)
    regular = font(["segoeui.ttf", "Helvetica.ttc", "DejaVuSans.ttf"], 17)
    d.text((184, 92), "Test Tick", font=bold, fill=(240, 246, 252))
    d.text((186, 148), "Review the code.", font=regular, fill=(201, 209, 217))
    d.text((186, 172), "Tick off the tests.", font=regular, fill=(63, 185, 80))
    return tile


def main():
    STORE.mkdir(parents=True, exist_ok=True)
    promo_tile().save(STORE / "promo-tile-440x280.png")
    print("Wrote store/promo-tile-440x280.png")


if __name__ == "__main__":
    main()
