#!/usr/bin/env python3
"""Detect tree light points (glow anchors) for all five covers and write
cover-assets/glows.js (window.COVER_GLOWS). Pixel detection of real
bright cores / bauble discs in each cover's tree layer — the same method
the lamp sample used for cover 1. Calibrated on cover-1 l3 against its
hand-verified 43 points (33 warm bulbs + 5 red + 4 gold + 1 star):
this detector finds 40 (31 bulbs, 4 red, 4 gold, 1 star), positions on
real lights.

Points are in the tree layer plane's local space (6.5 x 13):
  x = (cx/W - .5) * 6.5 ; y = (.5 - cy/H) * 13
"""
import numpy as np
from PIL import Image
from scipy import ndimage
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))

def comp_list(mask):
    lab, n = ndimage.label(mask)
    out = []
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        m = lab[sl] == i
        ys, xs = np.nonzero(m)
        out.append({
            "cx": float(xs.mean() + sl[1].start), "cy": float(ys.mean() + sl[0].start),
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

def detect(path):
    im = Image.open(path).convert("RGBA")
    a = np.asarray(im).astype(np.float32)
    H, W = a.shape[:2]
    R, G, B, A = a[..., 0], a[..., 1], a[..., 2], a[..., 3] / 255.0
    on = A > 0.5

    # white-hot AND warm: snow highlights are neutral/cool and must not
    # count as bulbs (matters on the snow-heavy trees c3/c5)
    core = on & (R >= 245) & (G >= 215) & (B >= 155) & ((R - B) >= 34) & ((G - B) >= 10)
    core = ndimage.binary_opening(core, np.ones((2, 2)))

    red_m = on & (R > 105) & ((R - G) > 55) & ((R - B) > 40) & (G < 158)
    gold_m = on & (R > 165) & (G > 112) & (B < 155) & ((R - B) > 62)
    disc_m = red_m | gold_m
    disc_m = ndimage.binary_fill_holes(ndimage.binary_closing(disc_m, np.ones((13, 13))))
    disc_m = ndimage.binary_opening(disc_m, np.ones((5, 5)))
    lab, comps = comp_list(disc_m)

    discs, stars, keep = [], [], np.zeros_like(on)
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
    bulbs = merge_close([(c["cx"], c["cy"], c["area"]) for c in bcomps
                         if 8 <= c["area"] <= 1600], 46)

    def loc(cx, cy):
        return [round((cx / W - 0.5) * 6.5, 3), round((0.5 - cy / H) * 13, 3)]

    pts = {
        "bulb": [loc(x, y) for x, y, _ in sorted(bulbs, key=lambda t: t[1])],
        "red":  [loc(c["cx"], c["cy"]) for k, c in sorted(
            (d for d in discs if d[0] == "red"), key=lambda d: d[1]["cy"])],
        "gold": [loc(c["cx"], c["cy"]) for k, c in sorted(
            (d for d in discs if d[0] == "gold"), key=lambda d: d[1]["cy"])],
        "star": [loc(c["cx"], c["cy"]) for c in stars],
    }
    pts["total"] = sum(len(pts[k]) for k in ("bulb", "red", "gold", "star"))
    return pts

if __name__ == "__main__":
    targets = {
        "c1": os.path.join(HERE, "l3-rgba.png"),
        "c2": os.path.join(HERE, "c2", "l3-rgba.png"),
        "c3": os.path.join(HERE, "c3", "l3-rgba.png"),
        "c4": os.path.join(HERE, "c4", "l3-rgba.png"),
        "c5": os.path.join(HERE, "c5", "l3-rgba.png"),
    }
    all_pts = {}
    for name, path in targets.items():
        pts = detect(path)
        all_pts[name] = pts
        print(name, {k: len(pts[k]) for k in ("bulb", "red", "gold", "star")},
              "TOTAL", pts["total"])
    out = os.path.join(HERE, "glows.js")
    with open(out, "w") as f:
        f.write("// generated by detect_glows.py - pixel-detected tree light points per cover\n")
        f.write("window.COVER_GLOWS = ")
        json.dump(all_pts, f, indent=1)
        f.write(";\n")
    print("wrote", out)
