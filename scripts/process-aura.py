"""
Projects-wheel artwork pipeline — splits the supplied image into depth layers.

Input : source-assets/references/aura-figure-source.webp  (the image supplied for this section)
        source-assets/aura-mask-birefnet.png               (python scripts/segment.py birefnet-portrait ...)
Output: public/assets/aura-figure.webp    the figure, cut out and cropped (front layer)
        public/assets/aura-plate.webp     the artwork with the figure removed (back layer)
        src/sections/work/auraGeometry.json   ring ellipse + crop box, in image pixels

Splitting figure and backdrop lets them sit at different depths in the 3D
scene, so the figure parallaxes against its own energy field.

Usage: python scripts/process-aura.py [--debug out.png]
"""
from pathlib import Path
import json
import sys

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "source-assets" / "references" / "aura-figure-source.webp"
MASK = ROOT / "source-assets" / "aura-mask-birefnet.png"
OUT = ROOT / "public" / "assets"
GEOMETRY = ROOT / "src" / "sections" / "work" / "auraGeometry.json"


def clean_matte(alpha: np.ndarray) -> np.ndarray:
    solid = alpha > 0.5
    labels, n = ndimage.label(solid)
    if n > 1:
        sizes = ndimage.sum(solid, labels, range(1, n + 1))
        keep = ndimage.binary_dilation(labels == (1 + int(np.argmax(sizes))), iterations=4)
        alpha = alpha * keep
    return np.clip(ndimage.gaussian_filter(alpha, 0.5), 0, 1)


def cutout(img: np.ndarray, alpha: np.ndarray):
    core = (alpha > 0.97).astype(np.float32)
    w = ndimage.gaussian_filter(core, 4)
    bled = np.stack([ndimage.gaussian_filter(img[..., c] * core, 4) for c in range(3)], -1) / np.maximum(w[..., None], 1e-4)
    mix = np.clip((0.97 - alpha) / 0.6, 0, 1)[..., None] * (w[..., None] > 0.02)
    rgb = img * (1 - mix) + bled * mix
    ys, xs = np.nonzero(alpha > 0.05)
    pad = int(0.05 * (ys.max() - ys.min()))
    y0, y1 = max(0, ys.min() - pad), min(alpha.shape[0], ys.max() + pad)
    x0, x1 = max(0, xs.min() - pad), min(alpha.shape[1], xs.max() + pad)
    rgba = np.dstack([rgb[y0:y1, x0:x1] * 255, alpha[y0:y1, x0:x1] * 255]).round().astype(np.uint8)
    Image.fromarray(rgba, "RGBA").save(OUT / "aura-figure.webp", "WEBP", quality=90, alpha_quality=95, method=6)
    return {"x0": int(x0), "y0": int(y0), "x1": int(x1), "y1": int(y1)}


def clean_plate(img: np.ndarray, alpha: np.ndarray) -> None:
    """Remove the figure from the backdrop (it is drawn separately in front)."""
    hole = ndimage.binary_dilation(alpha > 0.04, iterations=14).astype(np.uint8) * 255
    bgr = cv2.cvtColor((img * 255).astype(np.uint8), cv2.COLOR_RGB2BGR)
    filled = cv2.inpaint(bgr, hole, 15, cv2.INPAINT_TELEA)
    # soften the filled area so the inpainting never reads as texture
    soft = cv2.GaussianBlur(filled, (0, 0), 6)
    m = cv2.GaussianBlur(hole.astype(np.float32) / 255, (0, 0), 5)[..., None]
    plate = (filled * (1 - m) + soft * m).astype(np.uint8)
    Image.fromarray(cv2.cvtColor(plate, cv2.COLOR_BGR2RGB)).save(OUT / "aura-plate.webp", "WEBP", quality=84, method=6)


def fit_ring(img: np.ndarray, alpha: np.ndarray) -> dict:
    """Find the luminous ring: the axis-aligned ellipse whose perimeter is,
    on average, the brightest. Coarse-to-fine search; swirls only cross the
    ring briefly, so they cannot win over the whole perimeter."""
    lum = img @ np.array([0.2126, 0.7152, 0.0722])
    lum = ndimage.gaussian_filter(np.where(alpha > 0.1, 0, lum), 1.5)
    h, w = lum.shape
    t = np.linspace(0, 2 * np.pi, 540, endpoint=False)
    # skip the vertical beam (top) and the flare (bottom), which are not ring
    t = t[(np.abs(np.sin(t)) < 0.97)]
    ct, st = np.cos(t), np.sin(t)

    def score(cx, cy, rx, ry):
        xs = np.clip((cx + ct * rx).astype(int), 0, w - 1)
        ys = np.clip((cy + st * ry).astype(int), 0, h - 1)
        inside = (cx + ct * rx >= 0) & (cx + ct * rx < w) & (cy + st * ry >= 0) & (cy + st * ry < h)
        v = lum[ys, xs] * inside
        # reward a bright AND consistent perimeter
        return np.percentile(v, 35)

    best = (0.0, None)
    for cx in np.arange(w * 0.44, w * 0.56, 6):
        for cy in np.arange(h * 0.42, h * 0.56, 6):
            for rx in np.arange(w * 0.26, w * 0.40, 6):
                for ry in np.arange(h * 0.38, h * 0.56, 6):
                    s = score(cx, cy, rx, ry)
                    if s > best[0]:
                        best = (s, (cx, cy, rx, ry))
    for step in (2, 1):
        cx0, cy0, rx0, ry0 = best[1]
        rng = np.arange(-6, 6.01, step)
        for dx in rng:
            for dy in rng:
                for drx in rng:
                    for dry in rng:
                        s = score(cx0 + dx, cy0 + dy, rx0 + drx, ry0 + dry)
                        if s > best[0]:
                            best = (s, (cx0 + dx, cy0 + dy, rx0 + drx, ry0 + dry))
    cx, cy, rx, ry = best[1]
    print(f"  ring: centre ({cx:.1f}, {cy:.1f})  radii ({rx:.1f}, {ry:.1f})  score {best[0]:.3f}")
    return {"cx": round(float(cx), 1), "cy": round(float(cy), 1), "rx": round(float(rx), 1), "ry": round(float(ry), 1)}


def main():
    img = np.asarray(Image.open(SRC).convert("RGB"), dtype=np.float32) / 255.0
    alpha = clean_matte(np.asarray(Image.open(MASK).convert("L").resize((img.shape[1], img.shape[0])), dtype=np.float32) / 255.0)

    crop = cutout(img, alpha)
    clean_plate(img, alpha)
    ring = fit_ring(img, alpha)

    geometry = {"image": {"w": img.shape[1], "h": img.shape[0]}, "ring": ring, "crop": crop}
    GEOMETRY.write_text(json.dumps(geometry, indent=2) + "\n")
    for name in ("aura-figure.webp", "aura-plate.webp"):
        print(f"  {name}: {(OUT / name).stat().st_size // 1024} KB")
    print(f"  geometry -> {GEOMETRY.relative_to(ROOT)}")

    if "--debug" in sys.argv:
        dbg = cv2.cvtColor(np.asarray(Image.open(OUT / "aura-plate.webp").convert("RGB")), cv2.COLOR_RGB2BGR)
        cv2.ellipse(dbg, (int(ring["cx"]), int(ring["cy"])), (int(ring["rx"]), int(ring["ry"])), 0, 0, 360, (255, 80, 0), 2)
        cv2.rectangle(dbg, (crop["x0"], crop["y0"]), (crop["x1"], crop["y1"]), (0, 255, 0), 1)
        cv2.imwrite(sys.argv[sys.argv.index("--debug") + 1], cv2.resize(dbg, None, fx=0.6, fy=0.6))


if __name__ == "__main__":
    main()
