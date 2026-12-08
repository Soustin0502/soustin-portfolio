"""
Portrait pipeline — turns the original photograph into web-ready layers.

Input : source-assets/portrait-original.webp   (authoritative reference, never altered)
Output: public/assets/portrait-cutout.webp      (graded cutout, full frame, alpha)
        public/assets/portrait-cutout-sm.webp   (mobile size)
        public/assets/portrait-rim.webp         (warm rim-light map, screen-blended in CSS)
        public/assets/portrait-about.webp       (graded original for the About section)
        public/assets/og-image.jpg              (1200x630 social card)

The cutout keeps the original frame size so the face position (used to align
the halo) stays at a fixed fraction of the image: FACE = (0.53, 0.45).

Usage: python scripts/process-portrait.py   (needs rembg[cpu], pillow, numpy, scipy)
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
# Prefer the lossless original; fall back to the WebP copy.
SRC = next(p for p in (ROOT / "source-assets" / "portrait-original.png", ROOT / "source-assets" / "portrait-original.webp") if p.exists())
OUT = ROOT / "public" / "assets"
OUT.mkdir(parents=True, exist_ok=True)
# Soft hair matte from `python scripts/segment.py birefnet-portrait ...` (preferred),
# otherwise a cached isnet matte generated below.
BIREFNET = ROOT / "source-assets" / "portrait-mask-birefnet.png"
CACHE = ROOT / "source-assets" / "portrait-mask.png"


def segment(img: Image.Image) -> np.ndarray:
    """Return a float alpha matte in [0,1]. Cached so re-grading is fast."""
    for mask in (BIREFNET, CACHE):
        if mask.exists():
            print(f"  matte: {mask.name}")
            return np.asarray(Image.open(mask).convert("L"), dtype=np.float32) / 255.0
    from rembg import new_session, remove

    session = new_session("isnet-general-use")
    cut = remove(
        img,
        session=session,
        alpha_matting=True,
        alpha_matting_foreground_threshold=235,
        alpha_matting_background_threshold=12,
        alpha_matting_erode_size=8,
        post_process_mask=False,
    )
    alpha = np.asarray(cut.split()[-1], dtype=np.float32) / 255.0
    Image.fromarray((alpha * 255).astype(np.uint8)).save(CACHE)
    return alpha


def decontaminate(rgb: np.ndarray, alpha: np.ndarray, radius: float = 6.0) -> np.ndarray:
    """Replace background spill on soft edges (sky/leaves through curly hair)
    with colour pulled inward from confidently-opaque foreground pixels."""
    solid = (alpha > 0.96).astype(np.float32)
    weight = ndimage.gaussian_filter(solid, radius)
    bled = np.stack(
        [ndimage.gaussian_filter(rgb[..., c] * solid, radius) for c in range(3)], axis=-1
    ) / np.maximum(weight[..., None], 1e-4)
    # Where no solid pixel is near, fall back to a wider bleed.
    far = weight < 0.02
    if far.any():
        weight2 = ndimage.gaussian_filter(solid, radius * 4)
        bled2 = np.stack(
            [ndimage.gaussian_filter(rgb[..., c] * solid, radius * 4) for c in range(3)], axis=-1
        ) / np.maximum(weight2[..., None], 1e-4)
        bled[far] = bled2[far]
    mix = np.clip((0.96 - alpha) / 0.5, 0, 1)[..., None]
    return rgb * (1 - mix) + bled * mix


def grade(rgb: np.ndarray) -> np.ndarray:
    """Cinematic warm grade: tame the cool daylight, deepen shadows, keep skin natural."""
    x = rgb.copy()
    lum = (x @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32))[..., None]
    x = lum + (x - lum) * 0.86                      # slight desaturation
    x = x * np.array([1.05, 0.985, 0.90], dtype=np.float32)  # warm white balance
    x = np.clip(x, 0, 1)
    # gentle S-curve with lowered black point for depth
    x = np.clip((x - 0.025) / 0.975, 0, 1)
    x = x * x * (3 - 2 * x) * 0.38 + x * 0.62
    # warm shadows / warm highlights split tone
    shadow = np.clip(1 - lum / 0.35, 0, 1)
    x = x + shadow * np.array([0.012, 0.004, -0.006], dtype=np.float32)
    return np.clip(x * 0.94, 0, 1)


def rim_map(alpha: np.ndarray) -> np.ndarray:
    """Backlight rim from the halo: strong on the top/sides of the silhouette,
    fading towards the bottom of the frame."""
    a = ndimage.gaussian_filter(alpha, 1.2)
    inner = ndimage.grey_erosion(a, size=(9, 9))
    edge = np.clip(a - inner, 0, 1)
    edge = ndimage.gaussian_filter(edge, 2.0) * 1.8
    # Direction: normal of the alpha field; light sits behind/above the head.
    gy, gx = np.gradient(ndimage.gaussian_filter(alpha, 6))
    mag = np.hypot(gx, gy) + 1e-6
    nx, ny = -gx / mag, -gy / mag                      # outward normal (image coords)
    light = np.array([0.35, -0.94])                    # up and slightly right
    facing = np.clip(nx * light[0] + ny * light[1], 0, 1) ** 0.8
    h, w = alpha.shape
    yy = np.linspace(0, 1, h)[:, None]
    vertical = np.clip(1.15 - yy * 1.25, 0, 1)
    rim = np.clip(edge * (0.35 + 0.65 * facing) * vertical, 0, 1)
    rim = rim * alpha                                   # keep the glow on the subject
    return np.clip(rim * 1.6, 0, 1)


def save_rgba(rgb: np.ndarray, alpha: np.ndarray, path: Path, height: int, quality: int):
    img = Image.fromarray(
        np.dstack([(rgb * 255).round(), (alpha * 255).round()]).astype(np.uint8), "RGBA"
    )
    if height != img.height:
        w = round(img.width * height / img.height)
        img = img.resize((w, height), Image.LANCZOS)
    img.save(path, "WEBP", quality=quality, method=6, alpha_quality=95)
    print(f"  {path.name}: {img.size} {path.stat().st_size // 1024} KB")


def og_image(cutout_rgb: np.ndarray, alpha: np.ndarray):
    W, H = 1200, 630
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    cx, cy, R = 800.0, 300.0, 215.0
    r = np.hypot(xx - cx, yy - cy)
    d = np.abs(r - R)
    base = np.array([11, 10, 9], np.float32) / 255
    img = np.ones((H, W, 3), np.float32) * base
    glow = np.exp(-r / 300.0)[..., None] * np.array([0.55, 0.28, 0.08]) * 0.35
    ring = (np.exp(-(d**2) / 3.0) * 1.1 + np.exp(-d / 8.0) * 0.5 + np.exp(-d / 45.0) * 0.25)
    ang = np.arctan2(-(yy - cy), xx - cx)
    ring *= 0.55 + 0.45 * np.clip(np.cos(ang - 0.9), 0, 1)
    ringcol = np.array([1.0, 0.62, 0.22])
    img = img + glow + ring[..., None] * ringcol * 0.9
    img = np.clip(img, 0, 1)
    canvas = Image.fromarray((img * 255).astype(np.uint8))
    # portrait
    port = Image.fromarray(
        np.dstack([(cutout_rgb * 255), (alpha * 255)]).astype(np.uint8), "RGBA"
    )
    ph = 700
    port = port.resize((round(port.width * ph / port.height), ph), Image.LANCZOS)
    # face at (0.53, 0.45) of portrait -> place at halo centre
    px = int(cx - 0.53 * port.width)
    py = int(cy + 20 - 0.45 * ph)
    canvas.paste(port, (px, py), port)
    draw = ImageDraw.Draw(canvas)
    font_path = Path("C:/Windows/Fonts/impact.ttf")
    big = ImageFont.truetype(str(font_path), 150) if font_path.exists() else ImageFont.load_default()
    small = ImageFont.truetype(str(font_path), 26) if font_path.exists() else ImageFont.load_default()
    draw.text((60, 150), "SOUSTIN", font=big, fill=(241, 233, 220))
    draw.text((60, 300), "ROY", font=big, fill=(197, 43, 29))
    draw.text((62, 110), "CREATIVE DEVELOPER  /  DESIGNER  /  BUILDER", font=small, fill=(166, 156, 141))
    draw.text((62, 520), "PORTFOLIO", font=small, fill=(255, 179, 71))
    canvas.save(OUT / "og-image.jpg", "JPEG", quality=88, optimize=True)
    print("  og-image.jpg written")


def main():
    img = Image.open(SRC).convert("RGB")
    print(f"source {img.size}")
    alpha = segment(img)
    rgb = np.asarray(img, dtype=np.float32) / 255.0
    # tidy matte: drop isolated specks, soften the very edge by a hair
    solid = alpha > 0.5
    labels, n = ndimage.label(solid)
    if n > 1:
        sizes = ndimage.sum(solid, labels, range(1, n + 1))
        keep = np.isin(labels, 1 + np.flatnonzero(sizes > sizes.max() * 0.02))
        alpha = alpha * ndimage.binary_dilation(keep, iterations=6)
    # Light hair-tip fringe: where the matte is soft AND the pixel is much
    # brighter than the hair around it (sky behind a curl), fade it a little
    # more so the silhouette reads as an even, natural edge.
    lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    yy = (np.arange(alpha.shape[0]) / alpha.shape[0])[:, None]
    soft = (alpha > 0.02) & (alpha < 0.85) & (yy < 0.36)
    local = ndimage.uniform_filter(lum * (alpha > 0.9), 15) / np.maximum(ndimage.uniform_filter((alpha > 0.9).astype(np.float32), 15), 1e-3)
    bright = np.clip((lum - local - 0.12) / 0.25, 0, 1)
    alpha = np.where(soft, alpha * (1 - 0.6 * bright), alpha)

    clean = decontaminate(rgb, alpha, radius=4.0)
    graded = grade(clean)

    save_rgba(graded, alpha, OUT / "portrait-cutout.webp", img.height, 90)
    save_rgba(graded, alpha, OUT / "portrait-cutout-sm.webp", 900, 86)

    rim = rim_map(alpha)
    gold = np.array([1.0, 0.70, 0.30], dtype=np.float32)
    rim_rgb = np.clip(gold[None, None, :] * (0.75 + 0.25 * rim[..., None]), 0, 1)
    save_rgba(rim_rgb, rim, OUT / "portrait-rim.webp", img.height, 88)

    about = grade(rgb)
    Image.fromarray((about * 255).astype(np.uint8)).save(
        OUT / "portrait-about.webp", "WEBP", quality=84, method=6
    )
    print(f"  portrait-about.webp {(OUT / 'portrait-about.webp').stat().st_size // 1024} KB")
    og_image(graded, alpha)


if __name__ == "__main__":
    main()
