#!/usr/bin/env python3
"""Bake interior (left-page) layers i1/i2/i3 with the cover pipeline:
alpha recovery by border flood-fill, alpha-bevel normal maps, soft shadows.
Same functions as bake.py (imported), only the source set differs."""
import numpy as np
from PIL import Image
import os

HERE = os.path.dirname(os.path.abspath(__file__))

_src = open(os.path.join(HERE, "bake.py")).read().split("for name, fn in")[0]
exec(_src)

SRC = {
    "i1": "media-generation-card-i1-wall-0-ada42a5c-b925-4a4b-a76f-97e17a262a83.webp",
    "i2": "media-generation-card-i2-fireplace-0-0d30509e-1bbb-4e30-be47-58412fac5c7b.webp",
    "i3": "media-generation-card-i3-front-0-3a2d7b73-fde0-4927-a6e9-e36f9504b33a.webp",
}

for name, fn in SRC.items():
    rgb_img = Image.open(os.path.join(HERE, fn)).convert("RGB")
    rgb = np.asarray(rgb_img).astype(np.float32)
    alpha, hard = extract_alpha(rgb)
    rgba = np.dstack([np.asarray(rgb_img), (alpha * 255).astype(np.uint8)])
    Image.fromarray(rgba, "RGBA").save(os.path.join(HERE, f"{name}-rgba.png"))
    Image.fromarray(bake_normal(hard), "RGB").save(os.path.join(HERE, f"{name}-normal.png"))
    Image.fromarray(bake_shadow(alpha), "RGBA").save(os.path.join(HERE, f"{name}-shadow.png"))
    ys, xs = np.where(alpha > 0.5)
    print(name, rgb_img.size,
          "opaque frac %.3f" % (alpha > 0.5).mean(),
          "content x %.3f-%.3f y %.3f-%.3f" % (
              xs.min() / rgb_img.size[0], xs.max() / rgb_img.size[0],
              ys.min() / rgb_img.size[1], ys.max() / rgb_img.size[1]))
print("interior bake done")
