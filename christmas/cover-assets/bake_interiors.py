#!/usr/bin/env python3
"""Bake the four new per-cover interiors (ic1, ic3, ic4, ic5) with the
exact cover-1 pipeline (functions imported from bake.py): alpha
recovery by border flood-fill, alpha-bevel normal maps, soft shadows.
ic2 is the original interior at the cover-assets root (i1..i3).

Layout per interior dir cover-assets/icN/:
  src-i1.png .. src-i3.png      white-background layer art (1120x2240)
  i1-rgba.png / i1-normal.png / i1-shadow.png  (same for i2, i3)
"""
import numpy as np
from PIL import Image
import os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DIRS = sys.argv[1:] or ["ic1", "ic3", "ic4", "ic5"]
sys.argv = [sys.argv[0]]  # bake.py's head reads argv[1] as normal strength
_src = open(os.path.join(HERE, "bake.py")).read().split("for name, fn in")[0]
exec(_src)
for dname in DIRS:
    d = os.path.join(HERE, dname)
    for name in ("i1", "i2", "i3"):
        rgb_img = Image.open(os.path.join(d, f"src-{name}.png")).convert("RGB")
        rgb = np.asarray(rgb_img).astype(np.float32)
        alpha, hard = extract_alpha(rgb)
        rgba = np.dstack([np.asarray(rgb_img), (alpha * 255).astype(np.uint8)])
        Image.fromarray(rgba, "RGBA").save(os.path.join(d, f"{name}-rgba.png"))
        Image.fromarray(bake_normal(hard), "RGB").save(os.path.join(d, f"{name}-normal.png"))
        Image.fromarray(bake_shadow(alpha), "RGBA").save(os.path.join(d, f"{name}-shadow.png"))
        ys, xs = np.where(alpha > 0.5)
        print(dname, name, rgb_img.size,
              "opaque frac %.3f" % (alpha > 0.5).mean(),
              "content x %.3f-%.3f y %.3f-%.3f" % (
                  xs.min() / rgb_img.size[0], xs.max() / rgb_img.size[0],
                  ys.min() / rgb_img.size[1], ys.max() / rgb_img.size[1]))
print("interiors bake done")
