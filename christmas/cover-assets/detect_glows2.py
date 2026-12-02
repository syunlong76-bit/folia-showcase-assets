#!/usr/bin/env python3
"""Multi-layer glow detection for the re-composed covers c3/c4/c5.

The re-composed covers spread their light points over several layers
(cabin eaves + fence + side tree for c3, stall garlands + background
tree for c4, sleigh harness + edge pine + distant cabin for c5), so
unlike detect_glows.py (tree layer only) this scans every layer with
the same calibrated warm-core bulb detector (R-B>=34 warm constraint
included), runs the disc/star detector only on each cover's ornament
(tree) layer, converts every point into the l3 layer's local plane
space (the space glows.js has always used — the gallery parents glow
sprites to the l3 group), and rewrites glows.js preserving the c1/c2
entries byte-for-value.

Layer transforms mirror cover-gallery.html COVERS (x, y, s per layer).
Also writes per-cover overlay check images to /tmp/glowcheck/.
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
import json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))

# gallery layer configs: name -> (x, y, s)   [z fixed by layer index]
CFG = {
    "c3": {"l1": (0.00, -0.50, 1.00), "l2": (-0.30, 1.45, 0.95),
           "l3": (1.35, -0.40, 0.50),  "l4": (0.00, -0.30, 1.00)},
    "c4": {"l1": (0.00, -0.50, 1.00), "l2": (0.00, 1.30, 1.00),
           "l3": (0.00, -1.10, 0.90),  "l4": (0.00, -0.35, 1.00)},
    "c5": {"l1": (0.00, -0.50, 1.00), "l2": (-0.20, -0.42, 1.00),
           "l3": (1.70, -0.80, 0.50),  "l4": (0.00, -0.45, 1.00)},
}
# layers scanned for bulbs, and the one layer scanned for discs/star
BULB_LAYERS = {"c3": ["l2", "l3", "l4"], "c4": ["l2", "l3"],
               "c5": ["l2", "l3", "l4"]}
DISC_LAYER = {"c3": "l3", "c4": "l2", "c5": "l3"}

# No drop boxes: an early suspect cluster on c5 (diagonal trail over the
# slope) turned out to be REAL bulbs on the pine layer's spiral string,
# occluded by the sleigh/deer in composite view — verified against the
# c5 l3 source crop. The contrast filter above is the only rejector.
DROP_BOXES = {}


def comp_list(mask):
    lab, n = ndimage.label(mask)
    out = []
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        m = lab[sl] == i
        ys, xs = np.nonzero(m)
        out.append({"cx": float(xs.mean() + sl[1].start),
                    "cy": float(ys.mean() + sl[0].start),
                    "area": int(m.sum()), "w": sl[1].stop - sl[1].start,
                    "h": sl[0].stop - sl[0].start, "slice": sl, "idx": i})
    return lab, out


def merge_close(pts, min_dist):
    pts = [list(p) for p in pts]
    changed = True
    while changed:
        changed = False
        for i in range(len(pts)):
            for j in range(i + 1, len(pts)):
                dx, dy = pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]
                if dx * dx + dy * dy < min_dist * min_dist:
                    a, b = pts[i][2], pts[j][2]
                    pts[i][0] = (pts[i][0] * a + pts[j][0] * b) / (a + b)
                    pts[i][1] = (pts[i][1] * a + pts[j][1] * b) / (a + b)
                    pts[i][2] = a + b
                    del pts[j]
                    changed = True
                    break
            if changed:
                break
    return pts


def detect_layer(path, want_discs):
    """Return (bulbs, discs, stars) in layer pixel coords.
    Identical thresholds to detect_glows.py (calibrated on c1)."""
    im = Image.open(path).convert("RGBA")
    a = np.asarray(im).astype(np.float32)
    H, W = a.shape[:2]
    R, G, B, A = a[..., 0], a[..., 1], a[..., 2], a[..., 3] / 255.0
    on = A > 0.5

    core = on & (R >= 245) & (G >= 215) & (B >= 155) & ((R - B) >= 34) & ((G - B) >= 10)
    core = ndimage.binary_opening(core, np.ones((2, 2)))

    discs, stars, keep = [], [], np.zeros_like(on)
    if want_discs:
        red_m = on & (R > 105) & ((R - G) > 55) & ((R - B) > 40) & (G < 158)
        gold_m = on & (R > 165) & (G > 112) & (B < 155) & ((R - B) > 62)
        disc_m = red_m | gold_m
        disc_m = ndimage.binary_fill_holes(ndimage.binary_closing(disc_m, np.ones((13, 13))))
        disc_m = ndimage.binary_opening(disc_m, np.ones((5, 5)))
        lab, comps = comp_list(disc_m)
        for c in comps:
            ar, asp = c["area"], c["w"] / max(c["h"], 1)
            fill = ar / max(c["w"] * c["h"], 1)
            if (ar > 20000 or (ar > 9000 and fill < 0.68)) and c["cy"] < 0.32 * H:
                stars.append(c)
                keep[lab == c["idx"]] = True
            elif (3500 <= ar <= 17000 and 0.65 < asp < 1.5 and fill >= 0.66
                  and c["cy"] < 0.72 * H):
                sl = c["slice"]
                sub = (lab[sl] == c["idx"])
                rgb = a[sl][sub][:, :3]
                mr, mg = rgb[:, 0].mean(), rgb[:, 1].mean()
                kind = "red" if (mr - mg > 68 and mg < 128) else "gold"
                discs.append((kind, c))
                keep[lab == c["idx"]] = True
        if stars:
            stars = [min(stars, key=lambda c: c["cy"])]
            sc = stars[0]
            sl = sc["slice"]
            y0, y1 = max(0, sl[0].start - 14), min(H, sl[0].stop + 14)
            x0, x1 = max(0, sl[1].start - 34), min(W, sl[1].stop + 34)
            keep[y0:y1, x0:x1] = True
        keep = ndimage.binary_dilation(keep, np.ones((5, 5)))

    bulb_mask = core & ~keep & (np.indices(core.shape)[0] < 0.80 * H)
    _, bcomps = comp_list(bulb_mask)

    def contrast_ok(cx, cy):
        """A real bulb core is a bright warm spike against a darker or
        cooler surround. Paper-grain speckles (cream paper, window glass,
        kraft ribbon) sit in a surround nearly as bright/warm — reject."""
        x0, x1 = max(0, int(cx) - 32), min(W, int(cx) + 33)
        y0, y1 = max(0, int(cy) - 32), min(H, int(cy) + 33)
        yy, xx = np.mgrid[y0:y1, x0:x1]
        r2 = (xx - cx) ** 2 + (yy - cy) ** 2
        patch = a[y0:y1, x0:x1]
        op = patch[..., 3] > 128
        disk = op & (r2 <= 81)
        ann = op & (r2 >= 256) & (r2 <= 900)
        if disk.sum() < 5 or ann.sum() < 20:
            return True
        cR = patch[..., 0][disk].mean()
        aR = patch[..., 0][ann].mean()
        cRB = (patch[..., 0] - patch[..., 2])[disk].mean()
        aRB = (patch[..., 0] - patch[..., 2])[ann].mean()
        return (cR - aR >= 28) or (cRB - aRB >= 40)

    bulbs = merge_close([(c["cx"], c["cy"], c["area"]) for c in bcomps
                         if 25 <= c["area"] <= 1600
                         and contrast_ok(c["cx"], c["cy"])], 46)
    return bulbs, discs, stars


def to_l3_local(cover, layer, cx, cy, W=1120, H=2240):
    """pixel coords in `layer` -> glows.js coords (l3 local plane space)."""
    lx = (cx / W - 0.5) * 6.5
    ly = (0.5 - cy / H) * 13
    x, y, s = CFG[cover][layer]
    X, Y = x + lx * s, y + ly * s
    tx, ty, ts = CFG[cover]["l3"]
    return [round((X - tx) / ts, 3), round((Y - ty) / ts, 3)]


def detect_cover(cover):
    d = os.path.join(HERE, cover)
    per_src = {}
    bulbs, red, gold, star = [], [], [], []
    for layer in BULB_LAYERS[cover]:
        b, discs, stars = detect_layer(os.path.join(d, f"{layer}-rgba.png"),
                                       layer == DISC_LAYER[cover])
        for (x0, y0, x1, y1) in DROP_BOXES.get((cover, layer), []):
            b = [p for p in b if not (x0 <= p[0] <= x1 and y0 <= p[1] <= y1)]
        per_src[layer] = len(b) + len(discs) + len(stars)
        bulbs += [to_l3_local(cover, layer, x, y) for x, y, _ in b]
        for kind, c in discs:
            (red if kind == "red" else gold).append(
                to_l3_local(cover, layer, c["cx"], c["cy"]))
        star += [to_l3_local(cover, layer, c["cx"], c["cy"]) for c in stars]
    # cross-layer dedupe in l3-local space (bulb sprite ~0.62 wide there)
    merged = merge_close([(x, y, 1) for x, y in bulbs], 0.30)
    bulbs = [[round(x, 3), round(y, 3)] for x, y, _ in merged]
    pts = {"bulb": sorted(bulbs, key=lambda p: -p[1]),
           "red": red, "gold": gold, "star": star}
    pts["total"] = sum(len(pts[k]) for k in ("bulb", "red", "gold", "star"))
    return pts, per_src


def overlay(cover, pts):
    """Composite the cover (gallery transforms) and mark glow points."""
    S = 172.307  # px per plane unit at 1120x2240
    canvas = Image.new("RGBA", (1120, 2240), (24, 28, 48, 255))
    d = os.path.join(HERE, cover)
    for layer in ("l1", "l2", "l3", "l4"):
        x, y, s = CFG[cover][layer]
        im = Image.open(os.path.join(d, f"{layer}-rgba.png"))
        if s != 1.0:
            im = im.resize((round(1120 * s), round(2240 * s)), Image.LANCZOS)
        px = round(560 + x * S - im.width / 2)
        py = round(1120 - y * S - im.height / 2)
        canvas.alpha_composite(im, (px, py))
    dr = ImageDraw.Draw(canvas)
    tx, ty, ts = CFG[cover]["l3"]
    for kind, col, r in (("bulb", (255, 80, 80), 16), ("red", (255, 0, 255), 26),
                         ("gold", (255, 200, 0), 26), ("star", (0, 255, 255), 40)):
        for gx, gy in pts[kind]:
            X, Y = tx + gx * ts, ty + gy * ts
            cx, cy = 560 + X * S, 1120 - Y * S
            dr.ellipse([cx - r, cy - r, cx + r, cy + r], outline=col, width=5)
    out = f"/tmp/glowcheck/{cover}.png"
    os.makedirs("/tmp/glowcheck", exist_ok=True)
    canvas.convert("RGB").save(out)
    return out


if __name__ == "__main__":
    old = open(os.path.join(HERE, "glows.js")).read()
    data = json.loads(old[old.index("{"):old.rindex("}") + 1])
    for cover in ("c3", "c4", "c5"):
        pts, per_src = detect_cover(cover)
        data[cover] = pts
        print(cover, {k: len(pts[k]) for k in ("bulb", "red", "gold", "star")},
              "TOTAL", pts["total"], "per-layer", per_src,
              "overlay", overlay(cover, pts))
    with open(os.path.join(HERE, "glows.js"), "w") as f:
        f.write("// generated by detect_glows.py / detect_glows2.py - pixel-detected light points per cover\n")
        f.write("window.COVER_GLOWS = ")
        json.dump(data, f, indent=1)
        f.write(";\n")
    print("wrote glows.js; c1", data["c1"]["total"], "c2", data["c2"]["total"])
