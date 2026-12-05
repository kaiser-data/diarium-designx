#!/usr/bin/env python3
"""Cut a generated sticker sheet (stickers on solid green) into separate transparent PNGs.
usage: python3 -I cut_stickers.py <sheet.jpg> <out-dir> <prefix> [max-px]
Writes <prefix>-1.png ... ordered left to right, top to bottom, plus <prefix>-sheet.png (a labelled preview)."""
import sys, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

src, out, prefix = sys.argv[1], pathlib.Path(sys.argv[2]), sys.argv[3]
maxpx = int(sys.argv[4]) if len(sys.argv) > 4 else 360
im = Image.open(src).convert("RGB"); a = np.asarray(im).astype(int)
r, g, b = a[..., 0], a[..., 1], a[..., 2]
green = (g > 90) & (g > r + 40) & (g > b + 40)          # the background
mask = ndimage.binary_opening(~green, iterations=2)
mask = ndimage.binary_fill_holes(mask)
lab, n = ndimage.label(mask)
sizes = ndimage.sum(mask, lab, range(1, n + 1))
keep = [i + 1 for i, s in enumerate(sizes) if s > mask.size * 0.004]
boxes = []
for k in keep:
    ys, xs = np.where(lab == k); boxes.append((ys.min(), xs.min(), ys.max(), xs.max(), k))
H = im.height; boxes.sort(key=lambda t: (round(t[0] / (H / 4)), t[1]))   # rows, then left to right
out.mkdir(parents=True, exist_ok=True); prev = im.copy(); d = ImageDraw.Draw(prev)
for i, (y0, x0, y1, x1, k) in enumerate(boxes, 1):
    alpha = Image.fromarray(((lab == k) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    rgba = im.copy(); rgba.putalpha(alpha); rgba = rgba.crop((x0, y0, x1 + 1, y1 + 1))
    # remove green fringe on the edge
    px = np.asarray(rgba).copy(); edge = (px[..., 1] > px[..., 0] + 25) & (px[..., 1] > px[..., 2] + 25)
    px[edge, 1] = ((px[edge, 0].astype(int) + px[edge, 2]) // 2).astype(np.uint8); rgba = Image.fromarray(px)
    rgba.thumbnail((maxpx, maxpx)); rgba.save(out / f"{prefix}-{i}.png", optimize=True)
    d.rectangle((x0, y0, x1, y1), outline="red", width=3); d.text((x0 + 6, y0 + 6), str(i), fill="red")
prev.thumbnail((700, 700)); prev.save(out / f"{prefix}-sheet.png")
print(f"{len(boxes)} stickers from {src}")
