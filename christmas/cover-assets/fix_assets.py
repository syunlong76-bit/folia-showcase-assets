#!/usr/bin/env python3
"""Fix-round assets for cover v4:
1) skybg.png      - full-height night-sky backdrop (grain + sparse stars)
2) board-paper.png- richer cream paper texture for the card board
3) gold-foil.png  - mottled gold foil texture for the rule
4) frame-aging.png- transparent aging/deboss overlay for the board frame
5) l2b-*          - village layer recomposed: houses flank the tree,
                    floating chimney eliminated; baked with bake.py pipeline
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
import os

HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(42)

# reuse bake pipeline (alpha recovery / normal / shadow) from bake.py
_src = open(os.path.join(HERE, "bake.py")).read().split("for name, fn in")[0]
exec(_src)

# ---------------------------------------------------------------- skybg
W, H = 1120, 1960
top = np.array([13, 33, 63], float)
mid = np.array([20, 42, 74], float)
bot = np.array([27, 48, 83], float)
yy = np.linspace(0, 1, H)[:, None, None]
img = np.where(yy < 0.45,
               top + (mid - top) * (yy / 0.45),
               mid + (bot - mid) * ((yy - 0.45) / 0.55))
img = np.repeat(img, W, axis=1).astype(np.float32)
# watercolor blotches
bl = Image.new("L", (W // 4, H // 4), 0)
bd = ImageDraw.Draw(bl)
for _ in range(300):
    cx, cy = rng.uniform(0, W // 4), rng.uniform(0, H // 4)
    r = rng.uniform(8, 70)
    bd.ellipse([cx - r, cy - r, cx + r, cy + r],
               fill=int(rng.uniform(-26, 30)))
bl = bl.resize((W, H)).filter(ImageFilter.GaussianBlur(28))
img += np.asarray(bl).astype(np.float32)[..., None] * 0.55
# fine grain + fibres
img += rng.normal(0, 5.5, (H, W, 1)).astype(np.float32)
im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), "RGB")
d = ImageDraw.Draw(im, "RGBA")
for _ in range(1100):
    x, y = rng.uniform(0, W), rng.uniform(0, H)
    l = rng.uniform(1, 4)
    d.line([x, y, x + l, y + rng.uniform(-0.6, 0.6)],
           fill=(190, 205, 235, int(rng.uniform(14, 40))))
# sparse stars, denser toward the top
for _ in range(150):
    y = H * (rng.uniform(0, 1) ** 1.7)
    x = rng.uniform(0, W)
    r = rng.uniform(0.8, 2.4)
    col = (232, 222, 190) if rng.uniform() < 0.6 else (214, 178, 108)
    a = int(rng.uniform(70, 175))
    d.ellipse([x - r, y - r, x + r, y + r], fill=col + (a,))
    if r > 1.9:
        d.line([x - r * 2.4, y, x + r * 2.4, y], fill=col + (a // 2,))
        d.line([x, y - r * 2.4, x, y + r * 2.4], fill=col + (a // 2,))
im.save(os.path.join(HERE, "skybg.png"))
print("skybg ok")

# ---------------------------------------------------------------- board paper
S = 1024
base = np.full((S, S, 3), (244, 236, 218), float)
mottle = rng.normal(0, 1, (S // 16, S // 16)).astype(np.float32)
mottle = np.asarray(Image.fromarray(
    ((mottle - mottle.min()) / (mottle.ptp()) * 255).astype(np.uint8)
    ).resize((S, S)).filter(ImageFilter.GaussianBlur(6))).astype(np.float32)
base += (mottle - 128)[..., None] * 0.10
base += rng.normal(0, 3.2, (S, S, 1)).astype(np.float32)
im = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGB")
d = ImageDraw.Draw(im, "RGBA")
for _ in range(3200):  # paper fibres
    x, y = rng.uniform(0, S), rng.uniform(0, S)
    ang = rng.uniform(0, np.pi)
    l = rng.uniform(2, 8)
    col = (214, 199, 164) if rng.uniform() < 0.5 else (255, 253, 244)
    d.line([x, y, x + l * np.cos(ang), y + l * np.sin(ang)],
           fill=col + (int(rng.uniform(30, 85)),))
for _ in range(1700):  # speckle
    x, y = rng.uniform(0, S), rng.uniform(0, S)
    col = (198, 182, 142) if rng.uniform() < 0.5 else (255, 255, 250)
    d.point((x, y), fill=col + (int(rng.uniform(30, 80)),))
im.save(os.path.join(HERE, "board-paper.png"))
print("board-paper ok")

# ---------------------------------------------------------------- gold foil
S = 512
base = np.full((S, S, 3), (201, 162, 77), float)
base += rng.normal(0, 6, (S, S, 1)).astype(np.float32)
im = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8), "RGB")
d = ImageDraw.Draw(im, "RGBA")
patch_cols = [(226, 190, 104), (176, 136, 56), (234, 208, 132), (188, 148, 66)]
for _ in range(520):
    cx, cy = rng.uniform(0, S), rng.uniform(0, S)
    r = rng.uniform(6, 46)
    c = patch_cols[int(rng.integers(0, len(patch_cols)))]
    d.ellipse([cx - r, cy - r * rng.uniform(0.4, 1), cx + r, cy + r],
              fill=c + (int(rng.uniform(16, 52)),))
im = im.filter(ImageFilter.GaussianBlur(3))
d = ImageDraw.Draw(im, "RGBA")
for _ in range(380):
    x, y = rng.uniform(0, S), rng.uniform(0, S)
    d.point((x, y), fill=(120, 92, 34, int(rng.uniform(30, 80))))
for _ in range(500):
    x, y = rng.uniform(0, S), rng.uniform(0, S)
    l = rng.uniform(1, 3.5)
    d.line([x, y, x + l, y], fill=(246, 224, 158, int(rng.uniform(30, 80))))
im.save(os.path.join(HERE, "gold-foil.png"))
print("gold-foil ok")

# ---------------------------------------------------------------- frame aging
FW, FH = 1500, 2580          # board 7.5 x 12.9 at 200 px/unit
ov = Image.new("RGBA", (FW, FH), (0, 0, 0, 0))
d = ImageDraw.Draw(ov, "RGBA")

def rr(draw, box, r, **kw):
    draw.rounded_rectangle(box, radius=r, **kw)

def arch_path_pts():
    # arch in image coords: centre x 750, spring line y 800, r 650,
    # bottom y 2430
    pts = [(100, 2430), (1400, 2430), (1400, 800)]
    for i in range(1, 33):
        t = np.pi * i / 32
        pts.append((750 + 650 * np.cos(t), 800 - 650 * np.sin(t)))
    pts.append((100, 800))
    return pts

# frame mask = rounded rect minus arch
mask = Image.new("L", (FW, FH), 0)
md = ImageDraw.Draw(mask)
md.rounded_rectangle([4, 4, FW - 4, FH - 4], radius=110, fill=255)
md.polygon(arch_path_pts(), fill=0)
mask_np = np.asarray(mask) > 0
# base warm tint
tint = np.zeros((FH, FW, 4), np.uint8)
tint[mask_np] = (122, 102, 70, 13)
ov = Image.fromarray(tint, "RGBA")
d = ImageDraw.Draw(ov, "RGBA")
# blotches inside frame
for _ in range(46):
    for _try in range(12):
        cx, cy = rng.uniform(0, FW), rng.uniform(0, FH)
        if mask_np[int(cy), int(cx)]:
            break
    r = rng.uniform(30, 150)
    c = (110, 92, 58) if rng.uniform() < 0.6 else (255, 250, 235)
    d.ellipse([cx - r, cy - r, cx + r, cy + r],
              fill=c + (int(rng.uniform(7, 18)),))
ov = ov.filter(ImageFilter.GaussianBlur(5))
d = ImageDraw.Draw(ov, "RGBA")
# darker outer + arch edges (worn, hand-made)
rr(d, [7, 7, FW - 7, FH - 7], 108, outline=(104, 85, 53, 62), width=30)
rr(d, [26, 26, FW - 26, FH - 26], 92, outline=(104, 85, 53, 34), width=10)
ap = arch_path_pts()
d.line(ap + [ap[0]], fill=(104, 85, 53, 56), width=24, joint="curve")
# deboss groove: dark line + light companion, just inside outer edge
rr(d, [52, 52, FW - 52, FH - 52], 82, outline=(108, 88, 56, 52), width=6)
rr(d, [63, 63, FW - 63, FH - 63], 76, outline=(255, 252, 240, 44), width=5)
# speckle over frame only
sp = np.zeros((FH, FW, 4), np.uint8)
idx = np.argwhere(mask_np)
sel = idx[rng.integers(0, len(idx), 2600)]
for y, x in sel:
    sp[y, x] = (96, 78, 46, int(rng.uniform(24, 66)))
ov = Image.alpha_composite(ov, Image.fromarray(sp, "RGBA"))
ov.save(os.path.join(HERE, "frame-aging.png"))
print("frame-aging ok")

# ---------------------------------------------------------------- l2b village
src = Image.open(os.path.join(
    HERE, "media-generation-cover-l2-village-0-ecec69f0-3d4d-40cf-8f6f-cb3975a8acbf.png")
    ).convert("RGB")
CW, CH = 1120, 2240
canvas = Image.new("RGB", (CW, CH), (255, 255, 255))
# shadowed-snow ground strip: torn top edge just below the windows,
# tinted blue-grey so alpha recovery keeps it (pure white would flood-fill
# away as background). Grounds the houses when the layer is raised.
gd = ImageDraw.Draw(canvas, "RGBA")
pts = []
for gx in range(0, CW + 40, 40):
    pts.append((gx, int(0.878 * CH + rng.uniform(-14, 14))))
gd.polygon(pts + [(CW, CH), (0, CH)], fill=(224, 231, 241, 255))
for _ in range(26):
    cx, cy = rng.uniform(0, CW), rng.uniform(0.90 * CH, CH)
    r = rng.uniform(30, 120)
    gd.ellipse([cx - r, cy - r * 0.4, cx + r, cy + r * 0.4],
               fill=(205, 216, 233, 60))
canvas = canvas.filter(ImageFilter.GaussianBlur(0.7))
GS = 0.95                    # one global scale for all units -> seams align
BOT = int(0.893 * CH)        # shared canvas bottom row for every unit

def paste_unit(box):
    """Paste src box under the global transform x'=x*GS, bottom aligned,
    so source regions shared by two units land on identical pixels."""
    unit = src.crop(box)
    w = int(round(unit.width * GS))
    h = int(round(unit.height * GS))
    unit = unit.resize((w, h), Image.LANCZOS)
    arr = np.asarray(unit).astype(int)
    near_white = (arr.min(axis=2) > 226) & ((arr.max(axis=2) - arr.min(axis=2)) < 26)
    m = Image.fromarray(((~near_white) * 255).astype(np.uint8), "L")
    m = m.filter(ImageFilter.GaussianBlur(0.8))
    canvas.paste(unit, (int(round(box[0] * GS)), BOT - h), m)

# all boxes share y1=2130 (source bottom) -> vertical mapping is consistent
paste_unit((0, 1120, 450, 2130))      # left: pine + house + pine2 left half
paste_unit((395, 1120, 740, 2130))    # church + pine2 right half
paste_unit((660, 1120, 1120, 2130))   # right: pine + house with chimney
canvas.save(os.path.join(HERE, "l2b-source.png"))

rgb = np.asarray(canvas).astype(np.float32)
alpha, hard = extract_alpha(rgb)
rgba = np.dstack([np.asarray(canvas), (alpha * 255).astype(np.uint8)])
Image.fromarray(rgba, "RGBA").save(os.path.join(HERE, "l2b-rgba.png"))
Image.fromarray(bake_normal(hard), "RGB").save(os.path.join(HERE, "l2b-normal.png"))
Image.fromarray(bake_shadow(alpha), "RGBA").save(os.path.join(HERE, "l2b-shadow.png"))
ys, xs = np.where(alpha > 0.5)
print("l2b ok, content rows %.3f-%.3f cols %.3f-%.3f"
      % (ys.min() / CH, ys.max() / CH, xs.min() / CW, xs.max() / CW))
print("all done")
