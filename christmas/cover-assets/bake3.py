#!/usr/bin/env python3
"""Flip i3 (front layer) horizontally so the armchair faces the fireplace
instead of occluding it, then rebake i3 with the standard pipeline."""
import numpy as np
from PIL import Image
import os

HERE = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(HERE, "bake.py")).read().split("for name, fn in")[0]
exec(_src)

src = Image.open(os.path.join(
    HERE, "media-generation-card-i3-front-0-3a2d7b73-fde0-4927-a6e9-e36f9504b33a.webp")
    ).convert("RGB").transpose(Image.FLIP_LEFT_RIGHT)
src.save(os.path.join(HERE, "media-generation-card-i3-front-flip.webp"))

rgb = np.asarray(src).astype(np.float32)
alpha, hard = extract_alpha(rgb)
rgba = np.dstack([np.asarray(src), (alpha * 255).astype(np.uint8)])
Image.fromarray(rgba, "RGBA").save(os.path.join(HERE, "i3-rgba.png"))
Image.fromarray(bake_normal(hard), "RGB").save(os.path.join(HERE, "i3-normal.png"))
Image.fromarray(bake_shadow(alpha), "RGBA").save(os.path.join(HERE, "i3-shadow.png"))
print("i3 flipped + rebaked, opaque frac %.3f" % (alpha > 0.5).mean())
