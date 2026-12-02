#!/usr/bin/env python3
"""Bake the four new covers (c2..c5) with the cover-1 pipeline:
alpha recovery by border flood-fill, alpha-bevel normal maps, soft
shadows. Functions imported from bake.py exactly as bake2.py does;
only the source set / directories differ.

Layout per cover dir cover-assets/cN/:
  src-l1.png .. src-l4.png      white-background layer art (1120x2240)
  l1-rgba.png / l1-normal.png / l1-shadow.png  (same for l2, l3, l4)
"""
import numpy as np
from PIL import Image
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
COVERS = sys.argv[1:] or ["c2", "c3", "c4", "c5"]
sys.argv = [sys.argv[0]]  # bake.py's head reads argv[1] as normal strength
_src = open(os.path.join(HERE, "bake.py")).read().split("for name, fn in")[0]
exec(_src)
for cover in COVERS:
    d = os.path.join(HERE, cover)
    for name in ("l1", "l2", "l3", "l4"):
        rgb_img = Image.open(os.path.join(d, f"src-{name}.png")).convert("RGB")
        rgb = np.asarray(rgb_img).astype(np.float32)
        alpha, hard = extract_alpha(rgb)
        rgba = np.dstack([np.asarray(rgb_img), (alpha * 255).astype(np.uint8)])
        Image.fromarray(rgba, "RGBA").save(os.path.join(d, f"{name}-rgba.png"))
        Image.fromarray(bake_normal(hard), "RGB").save(os.path.join(d, f"{name}-normal.png"))
        Image.fromarray(bake_shadow(alpha), "RGBA").save(os.path.join(d, f"{name}-shadow.png"))
        ys, xs = np.where(alpha > 0.5)
        print(cover, name, rgb_img.size,
              "opaque frac %.3f" % (alpha > 0.5).mean(),
              "content x %.3f-%.3f y %.3f-%.3f" % (
                  xs.min() / rgb_img.size[0], xs.max() / rgb_img.size[0],
                  ys.min() / rgb_img.size[1], ys.max() / rgb_img.size[1]))
print("new covers bake done")
