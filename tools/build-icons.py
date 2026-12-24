"""Draw Papertale's app icons: Kit, the folded-paper fox, a headband round the brow, carrying the lantern spark before a red sun.

    python3 tools/build-icons.py        (needs Pillow and NumPy: bash tools/setup-asset-tools.sh)

Writes public/icon-512.png, icon-192.png, icon-maskable-512.png (the fox kept inside the 80 % safe circle),
apple-touch-icon.png (180 px) and favicon-48.png. Everything is drawn here from flat origami facets, so the icons
need no source art.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
S = 1024  # drawing size; every icon is downsampled from it

# origami fox head facets on a 1024 grid: (colour, points)
FOX = [
    ("#c9541f", [(286, 214), (430, 404), (318, 478)]),  # left ear, outer
    ("#f3dcb8", [(318, 290), (404, 404), (338, 446)]),  # left ear, inner
    ("#b84a1a", [(738, 214), (594, 404), (706, 478)]),  # right ear, outer
    ("#ead0a8", [(706, 290), (620, 404), (686, 446)]),  # right ear, inner
    ("#f07a32", [(318, 478), (430, 404), (512, 430), (512, 560)]),  # brow, left
    ("#de6a28", [(706, 478), (594, 404), (512, 430), (512, 560)]),  # brow, right
    ("#e86e2a", [(318, 478), (512, 560), (512, 640), (372, 610)]),  # cheek, left
    ("#cf5d22", [(706, 478), (512, 560), (512, 640), (652, 610)]),  # cheek, right
    ("#fbf1de", [(372, 610), (512, 640), (512, 818)]),  # muzzle, left
    ("#ecdcc0", [(652, 610), (512, 640), (512, 818)]),  # muzzle, right
    ("#fff8ea", [(270, 540), (318, 478), (372, 610)]),  # ruff, left
    ("#efe2c8", [(754, 540), (706, 478), (652, 610)]),  # ruff, right
    ("#2c1f2e", [(484, 784), (540, 784), (512, 826)]),  # nose
]
# the headband, over the brow, with its red sun and the knot's two ends
BAND = [
    ("#d9ccb4", [(704, 452), (842, 392), (826, 452), (712, 486)]),  # ends
    ("#efe4cc", [(704, 460), (850, 486), (812, 532), (708, 494)]),
    ("#fbf3e2", [(322, 440), (512, 408), (512, 474), (314, 502)]),  # band, left
    ("#e6d9bf", [(702, 440), (512, 408), (512, 474), (710, 502)]),  # band, right
]
SUN = (512, 441, 25)
EYES = [(440, 552), (584, 552)]  # round, friendly eyes with a glint
SPARK = (744, 744)  # the lantern spark, held at the fox's chin


def hexrgb(h):
    return tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))


def background():
    """A dusk page: violet to rose, with a warm pool of light and a red sun behind the fox."""
    y, x = np.mgrid[0:S, 0:S].astype(np.float32) / S
    top, bottom = np.array(hexrgb("#3c2f5e"), np.float32), np.array(hexrgb("#b9768e"), np.float32)
    img = top * (1 - y[..., None]) + bottom * y[..., None]
    d = np.hypot(x - 0.5, y - 0.55)
    img += np.clip(1 - d / 0.5, 0, 1)[..., None] ** 2 * np.array([70, 48, 22], np.float32)
    page = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), "RGB")
    ImageDraw.Draw(page).ellipse((152, 132, 872, 852), fill="#c8402f")
    return page


def draw_fox(img, scale=1.0):
    """Draw the fox (scaled about the page centre) with a soft drop shadow, then the glowing spark."""
    c = S / 2
    tf = lambda p: (c + (p[0] - c) * scale, c + (p[1] - c) * scale)
    shadow = Image.new("L", (S, S), 0)
    sd = ImageDraw.Draw(shadow)
    for _, pts in FOX[:12]:
        sd.polygon([(x + 14 * scale, y + 22 * scale) for x, y in map(tf, pts)], fill=150)
    shadow = shadow.filter(ImageFilter.GaussianBlur(18 * scale))
    img.paste(Image.new("RGB", (S, S), "#1c1222"), (0, 0), shadow)
    d = ImageDraw.Draw(img)
    for col, pts in FOX:
        d.polygon([tf(p) for p in pts], fill=col)
    for col, pts in BAND:
        d.polygon([tf(p) for p in pts], fill=col)
    (x, y), r = tf(SUN[:2]), SUN[2] * scale
    d.ellipse((x - r, y - r, x + r, y + r), fill="#c8402f")
    for ex, ey in EYES:
        (x, y), r = tf((ex, ey)), 22 * scale
        d.ellipse((x - r, y - r * 0.9, x + r, y + r * 0.9), fill="#2c1f2e")
        d.ellipse((x - r * 0.15, y - r * 0.6, x + r * 0.35, y - r * 0.1), fill="#fff8ea")
    # the spark: a warm glow, then a small folded-paper lantern bead
    sx, sy = tf(SPARK)
    glow = Image.new("L", (S, S), 0)
    ImageDraw.Draw(glow).ellipse((sx - 120 * scale, sy - 120 * scale, sx + 120 * scale, sy + 120 * scale), fill=210)
    glow = glow.filter(ImageFilter.GaussianBlur(46 * scale))
    img.paste(Image.new("RGB", (S, S), "#ffcf6b"), (0, 0), glow)
    r = 46 * scale
    d.polygon([(sx, sy - r), (sx + r * 0.8, sy), (sx, sy + r), (sx - r * 0.8, sy)], fill="#ffe7a8")
    d.polygon([(sx, sy - r), (sx + r * 0.8, sy), (sx, sy)], fill="#fff6dc")
    d.polygon([(sx, sy + r), (sx - r * 0.8, sy), (sx, sy)], fill="#ffc45a")
    return img


def rounded(img, radius):
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, *img.size), radius=radius, fill=255)
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def main():
    full = draw_fox(background(), 1.0)
    icon = rounded(full, 180)
    for size, name in ((512, "icon-512.png"), (192, "icon-192.png"), (48, "favicon-48.png")):
        icon.resize((size, size), Image.LANCZOS).save(ROOT / "public" / name, optimize=True)
    # maskable and Apple icons are square and full-bleed; the maskable fox fits the 80 % safe circle
    draw_fox(background(), 0.78).resize((512, 512), Image.LANCZOS).save(ROOT / "public/icon-maskable-512.png", optimize=True)
    full.resize((180, 180), Image.LANCZOS).save(ROOT / "public/apple-touch-icon.png", optimize=True)
    print("built icon-512, icon-192, icon-maskable-512, apple-touch-icon and favicon-48")


if __name__ == "__main__":
    main()
