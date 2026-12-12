"""Draws Test Tick's icons and Chrome Web Store promo tile with Pillow.

    python tools/make-icons.py

Writes extension/icons/icon{16,32,48,128}.png and store/promo-tile-440x280.png.
Shapes are drawn at 8x and scaled down, which gives smooth edges without an SVG renderer.

The mark is a white tick on a green rounded square. From 48 px up, a lab flask outline is
added round the tick. icon128 follows the store's guidance: 96x96 artwork in a 128x128 canvas
with 16 px of transparent margin.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ICONS = ROOT / "extension" / "icons"
STORE = ROOT / "store"

GREEN = (21, 128, 61, 255)        # #15803d
WHITE = (255, 255, 255, 255)
SS = 8                            # supersampling factor


def mark(size, margin, flask):
    """The icon at `size` px, artwork inset by `margin` px on each side."""
    big = size * SS
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    m = margin * SS
    art = big - 2 * m

    def pt(x, y):                 # unit coordinates inside the artwork box -> pixels
        return (m + x * art, m + y * art)

    d.rounded_rectangle([m, m, big - m - 1, big - m - 1], radius=art * 0.22, fill=GREEN)

    if flask:
        w = art * 0.055
        rim_l, rim_r, top = 0.36, 0.64, 0.17
        neck_l, neck_r, shoulder = 0.41, 0.59, 0.40
        base_l, base_r, base = 0.19, 0.81, 0.83
        outline = [pt(neck_l, top), pt(neck_l, shoulder), pt(base_l, base),
                   pt(base_r, base), pt(neck_r, shoulder), pt(neck_r, top)]
        d.line(outline, fill=WHITE, width=round(w), joint="curve")
        d.line([pt(rim_l, top), pt(rim_r, top)], fill=WHITE, width=round(w))
        for x, y in (outline[2], outline[3], pt(rim_l, top), pt(rim_r, top)):
            r = w / 2                 # round the open ends and the base corners
            d.ellipse([x - r, y - r, x + r, y + r], fill=WHITE)
        tick, tw = [pt(0.37, 0.655), pt(0.45, 0.735), pt(0.60, 0.585)], art * 0.065
    else:
        tick, tw = [pt(0.22, 0.53), pt(0.42, 0.72), pt(0.79, 0.32)], art * 0.15

    d.line(tick, fill=WHITE, width=round(tw), joint="curve")
    for x, y in (tick[0], tick[-1]):
        r = tw / 2
        d.ellipse([x - r, y - r, x + r, y + r], fill=WHITE)

    return img.resize((size, size), Image.LANCZOS)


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
    icon = mark(120, 0, flask=True)
    tile.paste(icon, (40, (h - 120) // 2), icon)

    bold = font(["segoeuib.ttf", "Helvetica.ttc", "DejaVuSans-Bold.ttf"], 40)
    regular = font(["segoeui.ttf", "Helvetica.ttc", "DejaVuSans.ttf"], 17)
    d.text((184, 92), "Test Tick", font=bold, fill=(240, 246, 252))
    d.text((186, 148), "Review the code.", font=regular, fill=(201, 209, 217))
    d.text((186, 172), "Tick off the tests.", font=regular, fill=(63, 185, 80))
    return tile


def main():
    ICONS.mkdir(parents=True, exist_ok=True)
    STORE.mkdir(parents=True, exist_ok=True)
    mark(16, 0, flask=False).save(ICONS / "icon16.png")
    mark(32, 1, flask=False).save(ICONS / "icon32.png")
    mark(48, 2, flask=True).save(ICONS / "icon48.png")
    mark(128, 16, flask=True).save(ICONS / "icon128.png")
    promo_tile().save(STORE / "promo-tile-440x280.png")
    print("Wrote", ", ".join(str(p.relative_to(ROOT)) for p in sorted(ICONS.glob("*.png"))),
          "and store/promo-tile-440x280.png")


if __name__ == "__main__":
    main()
