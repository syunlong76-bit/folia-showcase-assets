#!/usr/bin/env python3
"""Bake RGBA layers + normal maps + soft shadow maps from white-background
paper-craft layer art. Alpha is recovered by border flood-fill over a
near-white mask (the generator cannot emit true alpha)."""
import numpy as np
from PIL import Image
from scipy import ndimage
import os, sys

SRC = {
    "l1": "media-generation-cover-l1-sky-0-8022ed95-7cd3-4c21-8a24-96131e85920c.png",
    "l2": "media-generation-cover-l2-village-0-ecec69f0-3d4d-40cf-8f6f-cb3975a8acbf.png",
    "l3": "media-generation-cover-l3-tree-0-08311d34-b55a-48bf-91ee-d88a9cd00e34.png",
    "l4": "media-generation-cover-l4-front-0-75083371-3c63-42a2-818a-92af9b90b371.png",
}
HERE = os.path.dirname(os.path.abspath(__file__))
BEVEL_PX = 30.0        # bevel width of the height field
NORMAL_STRENGTH = float(sys.argv[1]) if len(sys.argv) > 1 else 2.6
SHADOW_DX, SHADOW_DY = -16, 22   # light from upper-right -> shadow lower-left
SHADOW_SIGMA = 11.0
SHADOW_OPACITY = 0.42


def extract_alpha(rgb):
    """rgb: HxWx3 float 0..255. Returns (alpha 0..1 float, hard mask bool)."""
    mx = rgb.max(axis=2); mn = rgb.min(axis=2)
    near_white = (mn > 228) & ((mx - mn) < 22)
    lab, n = ndimage.label(near_white)
    border = set(np.unique(np.concatenate(
        [lab[0, :], lab[-1, :], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border)) if border else np.zeros_like(near_white)
    obj = ~bg
    # fringe: cast-shadow residue clinging to the silhouette (grey, low sat,
    # close to background) -> keep as faint alpha instead of solid paper
    lum = rgb.mean(axis=2)
    dist_to_bg = ndimage.distance_transform_edt(obj)
    fringe = obj & (dist_to_bg < 26) & ((mx - mn) < 26) & (lum > 168)
    alpha = obj.astype(np.float32)
    alpha[fringe] = np.clip((252.0 - lum[fringe]) / 110.0, 0.10, 0.45)
    alpha = ndimage.gaussian_filter(alpha, 0.7)
    hard = ndimage.binary_erosion(obj & ~fringe, iterations=1)
    return np.clip(alpha, 0, 1), hard


def bake_normal(mask):
    """Height = bevelled distance field + gentle interior dome + paper tooth."""
    dist = ndimage.distance_transform_edt(mask)
    h = np.minimum(dist, BEVEL_PX) / BEVEL_PX            # 0..1 bevel ramp
    dome = np.clip(dist / (dist.max() + 1e-6), 0, 1)     # slow interior rise
    rng = np.random.default_rng(7)
    tooth = ndimage.gaussian_filter(rng.random(mask.shape).astype(np.float32), 1.2)
    height = h * 0.82 + dome * 0.13 + (tooth - 0.5) * 0.05 * (dist > 2)
    gy, gx = np.gradient(height)
    nx = -gx * NORMAL_STRENGTH
    ny = gy * NORMAL_STRENGTH          # image y-down -> tangent-space green up
    nz = np.ones_like(nx)
    norm = np.sqrt(nx * nx + ny * ny + nz * nz)
    n = np.stack([nx / norm, ny / norm, nz / norm], axis=2)
    n[~mask] = np.array([0.5, 0.5, 1.0])
    return ((n * 0.5 + 0.5) * 255).astype(np.uint8)


def bake_shadow(alpha):
    shifted = np.zeros_like(alpha)
    h, w = alpha.shape
    xs = slice(max(0, SHADOW_DX), min(w, w + SHADOW_DX))
    xt = slice(max(0, -SHADOW_DX), min(w, w - SHADOW_DX))
    ys = slice(max(0, SHADOW_DY), min(h, h + SHADOW_DY))
    yt = slice(max(0, -SHADOW_DY), min(h, h - SHADOW_DY))
    shifted[ys, xs] = alpha[yt, xt]
    soft = ndimage.gaussian_filter(shifted, SHADOW_SIGMA)
    out = np.zeros((h, w, 4), dtype=np.uint8)
    out[..., 3] = np.clip(soft * SHADOW_OPACITY * 255, 0, 255).astype(np.uint8)
    return out


for name, fn in SRC.items():
    rgb_img = Image.open(os.path.join(HERE, fn)).convert("RGB")
    rgb = np.asarray(rgb_img).astype(np.float32)
    alpha, hard = extract_alpha(rgb)
    rgba = np.dstack([np.asarray(rgb_img), (alpha * 255).astype(np.uint8)])
    Image.fromarray(rgba, "RGBA").save(os.path.join(HERE, f"{name}-rgba.png"))
    Image.fromarray(bake_normal(hard), "RGB").save(os.path.join(HERE, f"{name}-normal.png"))
    Image.fromarray(bake_shadow(alpha), "RGBA").save(os.path.join(HERE, f"{name}-shadow.png"))
    print(name, "opaque frac %.3f" % (alpha > 0.5).mean(),
          "mean alpha %.3f" % alpha.mean())
print("done, normal strength", NORMAL_STRENGTH)
