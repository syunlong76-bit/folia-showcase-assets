/* ================================================================
   (pastel-pine trial) lookdev-only experiment, Miller 2026-12-08:
   "our own little pine is the one on the right [the pastel tree] —
   put the right-hand pine into lookdev first." Every registered
   pine is swapped for OUR pastel tree (Blender pastel v2, the
   right-hand tree of the two-tree comparison board) behind the
   ?pastelpine=1 switch (default OFF), so Miller can judge it in
   the town before anything is promoted. index.html is untouched;
   this file is loaded only by lookdev.html.

   Asset: assets/pine-pastel-v2.glb — a verbatim copy of
   town-trees-blender/pastel-v2/tree-pastel-v2.glb. The GLB carries
   the whole Blender still-life scene (600 root nodes); only the
   tree itself is taken: 209 nodes / ~128k tris. Excluded by
   material name: Snow (ground), Flake (382 falling-snow cards),
   Bokeh (7 background discs). The tree's own parts are kept
   exactly as modelled — 5 pastel tiers + puffs + feathers + top
   tuft (vertex-coloured), trunk + root flare, the gold top star,
   3 gold spiral strands + 34 spiral bulbs, 9 glow orbs, 18 gold
   drips, 24 sparkles + 5 spark stars. Nothing is recoloured and
   the star stays on.

   Build: the 209 tree meshes are merged per material into 8
   meshes (Bark / PastelFoliage / StarGold / SparkStar / LightGold
   / OrbGlow / DripGold / Sparkle) so 13 instances cost 104 draw
   calls, not ~2700. The merged unit is normalised to height 1.0
   with its base at y=0 (GLB tree bbox: y -0.03..5.20), then placed
   exactly the way the scallop variant is: wrapper at the pine
   root's position/rotation, inner group at the pine's registered
   scale h and hash rotation, clones share geometry + materials.

   Shadow contract kept, same as the incumbent and the scallop
   variant: merged meshes castShadow=false + __ldPineProxy
   (rScale 0.95 — the pastel crown's unit half-width is ~0.50 vs
   the proxy profile's 0.52), receiveShadow=true, and the pine's
   contactShadow blob (a separate scene object) stays in place.

   Emissive: the GLB's glow materials arrive with Blender emission
   strengths far above the town's bloom threshold (~0.9-1.15; the
   town's own string lights are kept <= 1.0, only the main tree's
   white-hot cores reach 3.0). Originals are recorded on
   window.__PASTEL_PINE.emissiveOriginals and each is capped to a
   town-level ceiling at build time (see EMISSIVE_CAPS); the caps
   were set from in-town frames, see
   ~/workspace/folia-deploy/pastel-pine-lookdev/REPORT.md.
   Switch independence: this module reads only ?pastelpine and
   touches only __LD_PINES visibility + its own additions; it does
   not interact with ?pineab / ?giftbounce / ?halosync / ?textree.

   (v2fix, Miller 2026-12-08, after his phone pass: "the proportions
   are wrong / do the compensation and the proportions together /
   some are huge and block other things"):
   PROPORTIONS — the old build scaled the unit tree by the pine's
   registered h alone. Measured (runtime Box3, see the v2fix
   report): the incumbent pine's body spans 1.305 in unit space
   (top 1.081 above ground, ~0.224 of drooping tuft buried) with a
   1.24-1.48 axis-aligned crown width — but it is an AIRY branch
   skeleton, most of that box is empty air. The pastel tree is a
   SOLID bell (foliage unit width ~0.99, height 1.0), so at equal
   box size its filled mass reads far bigger and occludes
   neighbours. The swap now uses a dual constraint per pine,
   measured live from the incumbent's own merged body mesh:
     s = FIX_GLOBAL * min(incumbentTop, incumbentWidth / unitFoliageW)
   so the pastel top never passes the pine top it replaces and its
   solid crown never exceeds the incumbent's crown box, with
   FIX_GLOBAL as the mass-correction factor tuned by frames.
   COLOUR — the real root cause of the "washed to cream" read was
   found in v2fix round 3, and it was NOT the town light: this
   GLB carries TWO colour layers. COLOR_0 (VEC4 ubyte) is solid
   white on every foliage vertex; the authored pastels live in
   COLOR_1 (VEC3 float — median L 0.55, median saturation 0.54,
   hues clustered at 240/270/300/330 degrees). three's GLTFLoader
   binds only COLOR_0 to the shader's colour attribute, so the
   trees rendered with white albedo and the "washout" was blamed
   on warm light + ACES, which were only minor accomplices. The
   fix promotes COLOR_1 to the colour attribute for foliage
   geometries at install time (promoteColor1). On top of the true
   colours, two mild compensations remain, foliage only (the
   capped glow materials are untouched): (a) an HSL remap at
   merge time (saturation x1.05, no lightness change — the
   earlier deepening doses were treating the wrong-layer symptom
   and are retired); (b) the foliage fragment shader mixes a
   slice (0.28) of the UNLIT vertex colour (cool self-light
   tint) into outgoingLight, so the hue keeps some of the
   Blender still's cool-ambient read under the town's warm key
   light. NOTE: with
   COLOR_0 in play the foliage program was built with
   USE_COLOR_ALPHA and vColor was a vec4 — the patch must use
   vColor.rgb (a vec4 x vec3 mix fails shader compilation and
   the foliage silently stops drawing; that bug cost round 0).
   All doses are constants below, tuned by frame rounds; see the
   v2fix REPORT.
   ================================================================ */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var ON = Q.get('pastelpine') === '1';
  window.__PASTEL_PINE = { on: ON, ready: false, swapped: 0 };
  if (!ON) return;

  var GLB_URL = 'assets/pine-pastel-v2.glb';
  var SKIP_MATS = { Snow: true, Flake: true, Bokeh: true };
  var PROXY_R = 0.95;
  // ceilings for material.emissiveIntensity in town light (originals
  // in parentheses): sparkles/orbs stay the brightest accents but
  // well under the Blender still-life values.
  var EMISSIVE_CAPS = [
    { test: function (n) { return n === 'LightGold'; }, cap: 1.3 },   // orig 3.4
    { test: function (n) { return n === 'OrbGlow'; }, cap: 1.8 },     // orig 9
    { test: function (n) { return n === 'DripGold'; }, cap: 1.3 },    // orig 4.2
    { test: function (n) { return n === 'Sparkle'; }, cap: 2.0 },     // orig 13
    { test: function (n) { return n.indexOf('StarGold.') === 0; }, cap: 1.6 } // orig 5 (spark stars)
    // 'StarGold' itself (the top star) keeps its loaded intensity (1).
  ];

  // ---- v2fix tuning constants (frame-tuned; see v2fix REPORT) ----
  // Round 1 (G 0.92, linear sat x1.35 on COLOR_0, mix 0.35): size
  // barely moved (the height constraint binds at ~0.995 x h) and
  // the trees stayed white — the saturation was being applied to
  // an all-white layer. Round 2 (G 0.80, HSL deepen on COLOR_0):
  // smaller, still white, same reason. Round 3 promoted COLOR_1
  // but under the wrong attribute name ('color_1' is what this
  // loader produces) and stayed white. Round 4 (promotion fixed,
  // sat x1.2, mix 0.35): the bands finally read — pink / lavender
  // / ice-blue, marbled like the still — but at mid distance they
  // run a touch hot and glowy next to the still's softer pastel.
  // Round 5 pulls the two doses back toward the authored colours
  // (sat x1.05, mix 0.28); G stays 0.80 (statue and benches are
  // clear of the crowns at that size).
  var FIX_GLOBAL = 0.80;      // mass-correction factor on the dual constraint
  var FIX_SAT = 1.05;         // foliage HSL saturation multiplier
  var FIX_DEEP_HI = 1.0;      // lightness multiplier for L > 0.5 (1.0 = off)
  var FIX_DEEP_LO = 1.0;      // lightness multiplier for L <= 0.5 (1.0 = off)
  var FIX_UNLIT_MIX = 0.28;   // fragment mix toward unlit vertex colour
  var FIX_UNLIT_TINT = [0.80, 0.87, 1.02]; // cool self-light tint (linear)

  // ---- v3audit per-pine caps (2026-12-08 full-town neighbour audit) ----
  // The v2fix dual constraint only compared the pastel tree against
  // the pine it replaces. The incumbent is a narrow open cone; this
  // tree is a wide solid bell, so equal box dims still touched the
  // neighbours (Miller's street-level frames: crowns on walls, tops
  // at second-floor eaves). The audit measured every pine against
  // its actual neighbours (16-direction surface raycasts per height
  // band + eave scans of the nearest true building; method and the
  // full per-pine table live in pastel-pine-v3audit/REPORT.md).
  // Per pine, the applied scale is min(dual, cap) where cap is the
  // smallest of:
  //   clearance: largest s with s * Ru(y/s) <= wallDist(y) - 0.5 at
  //     every measured building/cluster surface sample (Ru = the
  //     unit crown-radius profile; band heights scale with the
  //     tree, hence the fixed-point form);
  //   height: 0.85 x eave height of the nearest true building
  //     (wall within 4.0), pines with no adjacent building exempt.
  // null = no audit cap (dual constraint governs).
  //   #0  1.103 clearance (market-cluster face 1.09 away) — small, flagged
  //   #1  2.735 clearance (house wall/protrusion, beats height 3.74)
  //   #3  1.272 clearance (church wall 0.89 / house corner) — small, flagged
  //   #4  1.328 clearance (market-cluster face 1.21) — small, flagged
  //   #7  0.872 SPECIAL: the house wall passes 0.42 from the axis,
  //       inside the 0.5 margin itself, so the clearance rule has
  //       no solution at any scale; 0.872 is the largest scale that
  //       merely avoids interpenetration (zero margin). Flagged for
  //       a relocation decision — scaling alone cannot fix #7.
  //   #8  3.030 clearance (market-cluster face 2.12 at skirt band)
  //   #11 2.890 height (eave 3.4 x 0.85; clearance allowed 4.04)
  //   #12 1.067 clearance (house wall 1.06) — small, flagged
  var AUDIT_CAP = [1.103, 2.735, null, 1.272, 1.328, null, null, 0.872, 3.030, null, null, 2.890, 1.067];

  var tries = 0;
  (function wait() {
    var ok = window.__scene && window.__LD_PINES && window.__LD_PINES.length &&
      typeof window.__ldPineProxy === 'function' && window.THREE && THREE.GLTFLoader;
    if (ok) { load(); return; }
    if (++tries > 900) { window.__PASTEL_PINE.error = 'deps never ready'; return; }
    setTimeout(wait, 100);
  })();

  function capFor(name) {
    for (var i = 0; i < EMISSIVE_CAPS.length; i++) if (EMISSIVE_CAPS[i].test(name)) return EMISSIVE_CAPS[i].cap;
    return null;
  }

  // merge a list of world-baked geometries into one, keeping only
  // position/normal (+color when the group uses it; missing colour
  // is filled white so the concat stays uniform).
  function mergeGeos(geos) {
    var hasColor = geos.some(function (g) { return !!g.attributes.color; });
    var total = 0, i, j;
    for (i = 0; i < geos.length; i++) total += geos[i].attributes.position.count;
    var pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
    var col = hasColor ? new Float32Array(total * 3) : null;
    var off = 0;
    geos.forEach(function (g) {
      // per-vertex copies via getX/getY/getZ: COLOR_0 may arrive as
      // a 4-component (RGBA) attribute, which a raw .set() of the
      // backing array into a 3-component target overflows.
      var p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
      for (j = 0; j < p.count; j++) {
        pos[(off + j) * 3] = p.getX(j); pos[(off + j) * 3 + 1] = p.getY(j); pos[(off + j) * 3 + 2] = p.getZ(j);
        if (n) { nor[(off + j) * 3] = n.getX(j); nor[(off + j) * 3 + 1] = n.getY(j); nor[(off + j) * 3 + 2] = n.getZ(j); }
        if (col) {
          if (c) { col[(off + j) * 3] = c.getX(j); col[(off + j) * 3 + 1] = c.getY(j); col[(off + j) * 3 + 2] = c.getZ(j); }
          else { col[(off + j) * 3] = 1; col[(off + j) * 3 + 1] = 1; col[(off + j) * 3 + 2] = 1; }
        }
      }
      off += p.count;
    });
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return out;
  }

  // (v2fix) the authored pastels live in the GLB's second colour
  // layer (COLOR_1, VEC3 float); COLOR_0 is solid white and is
  // the only layer GLTFLoader binds to the shader. Promote
  // COLOR_1 into the colour attribute so the hues actually reach
  // the material. Returns true when a COLOR_1 layer was found.
  function promoteColor1(g) {
    // this three build's GLTFLoader lowercases unmapped attribute
    // names, so COLOR_1 arrives as 'color_1' (checked in the
    // bundled loader's attribute map, which has no COLOR_1 entry)
    var c1 = g.attributes.color_1 || g.attributes.color1 || g.attributes.COLOR_1;
    if (!c1) return false;
    var arr = new Float32Array(c1.count * 3);
    for (var j = 0; j < c1.count; j++) {
      arr[j * 3] = c1.getX(j);
      arr[j * 3 + 1] = c1.getY(j);
      arr[j * 3 + 2] = c1.getZ(j);
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return true;
  }

  // (v2fix) remap the merged foliage vertex colours in HSL:
  // saturation is multiplied up and lightness is pulled DOWN —
  // the authored pastels sit at L 0.8-0.95, where the town's warm
  // key light + ACES clips them to white before any hue can read.
  // Deepening them at the source moves the tonemapper's landing
  // zone back into the pastel bands (pink / lavender / ice-blue),
  // the way they sit in the Blender still. Only the PastelFoliage
  // geometry is passed here.
  function remapFoliageColors(geo) {
    var c = geo.attributes.color;
    if (!c) return;
    for (var j = 0; j < c.count; j++) {
      var r = c.getX(j), g = c.getY(j), b = c.getZ(j);
      var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      var l = (mx + mn) / 2, h = 0, s = 0;
      if (mx !== mn) {
        var d = mx - mn;
        s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
        if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (mx === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h /= 6;
      }
      s = Math.min(1, s * FIX_SAT);
      l = l > 0.5 ? l * FIX_DEEP_HI : l * FIX_DEEP_LO;
      // hsl -> rgb
      if (s === 0) { r = g = b = l; }
      else {
        var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        var p2 = 2 * l - q;
        r = hue2rgb(p2, q, h + 1 / 3);
        g = hue2rgb(p2, q, h);
        b = hue2rgb(p2, q, h - 1 / 3);
      }
      c.setXYZ(j,
        r < 0 ? 0 : (r > 1 ? 1 : r),
        g < 0 ? 0 : (g > 1 ? 1 : g),
        b < 0 ? 0 : (b > 1 ? 1 : b));
    }
    c.needsUpdate = true;
  }
  function hue2rgb(p, q, t) {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  }

  // (v2fix) foliage fragment patch: mix a slice of the UNLIT vertex
  // colour (cool-tinted) into outgoingLight just before the opaque
  // pass, so the authored pastel hue survives the town's warm key
  // light. Glow materials are never patched.
  function patchFoliageMaterial(mat) {
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uPastelMix = { value: FIX_UNLIT_MIX };
      shader.uniforms.uPastelTint = { value: new THREE.Vector3(FIX_UNLIT_TINT[0], FIX_UNLIT_TINT[1], FIX_UNLIT_TINT[2]) };
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'uniform float uPastelMix;\nuniform vec3 uPastelTint;\nvoid main() {')
        .replace('#include <opaque_fragment>',
          'outgoingLight = mix(outgoingLight, vColor.rgb * uPastelTint, uPastelMix);\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = function () { return 'pastel-foliage-v2fix'; };
  }

  // (v2fix) the incumbent pine's real occupied size: Box3 of its
  // merged body mesh only (proxy lathe + hidden snow anchors are
  // not body mass). Returns { top, w } in world units.
  function pineBodyMetrics(p) {
    var inner = p.children[0];
    var best = null, bestN = -1;
    for (var k = 0; k < inner.children.length; k++) {
      var c = inner.children[k];
      if (c.isMesh && c.geometry && c.geometry.attributes.position) {
        var n = c.geometry.attributes.position.count;
        if (n > bestN) { bestN = n; best = c; }
      }
    }
    if (!best) return null;
    var b = new THREE.Box3().setFromObject(best);
    var s = b.getSize(new THREE.Vector3());
    return { top: b.max.y, w: Math.max(s.x, s.z) };
  }

  function load() {
    new THREE.GLTFLoader().loadAsync(GLB_URL).then(function (gltf) {
      try { install(gltf); }
      catch (e) { window.__PASTEL_PINE.error = 'install failed: ' + (e && e.message); }
    }, function (e) {
      window.__PASTEL_PINE.error = 'glb load failed: ' + (e && e.message);
    });
  }

  function install(gltf) {
    var scene = window.__scene;
    gltf.scene.updateMatrixWorld(true);

    // group the tree's meshes by material (scene dressing skipped)
    var groups = {};   // key -> { mat, geos: [] }
    var skipped = 0;
    var color1Promoted = 0;
    gltf.scene.traverse(function (o) {
      if (!o.isMesh) return;
      var mat = o.material, name = mat && mat.name ? mat.name : '';
      if (SKIP_MATS[name]) { skipped++; return; }
      var key = name.indexOf('StarGold.') === 0 ? 'SparkStar' : (name || 'unnamed');
      var g = o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      if (g.index) g = g.toNonIndexed();
      if (key === 'PastelFoliage' && promoteColor1(g)) color1Promoted++;
      if (!groups[key]) groups[key] = { mat: mat, geos: [] };
      groups[key].geos.push(g);
    });

    // build the unit tree: one merged mesh per material group
    var treeGroup = new THREE.Group();
    var emissiveOriginals = {};
    var unitTris = 0;
    var foliageGeo = null;
    Object.keys(groups).forEach(function (key) {
      var grp = groups[key];
      var merged = mergeGeos(grp.geos);
      unitTris += merged.attributes.position.count / 3;
      if (key === 'PastelFoliage') {
        foliageGeo = merged;
        remapFoliageColors(merged);       // (v2fix) saturation boost
        patchFoliageMaterial(grp.mat);    // (v2fix) unlit-hue fragment mix
      }
      var mesh = new THREE.Mesh(merged, grp.mat);
      mesh.castShadow = false;          // casting rides the proxy, as on the incumbent
      mesh.receiveShadow = true;
      treeGroup.add(mesh);
      var m = grp.mat;
      if (m && m.emissive && (m.emissiveIntensity !== 1 || m.userData.gltfExtensions)) {
        emissiveOriginals[m.name] = m.emissiveIntensity;
      } else if (m && m.emissive && m.emissive.getHex() !== 0) {
        emissiveOriginals[m.name] = m.emissiveIntensity;
      }
      var cap = capFor(m.name || '');
      if (cap !== null && m.emissiveIntensity > cap) m.emissiveIntensity = cap;
      grp.geos.forEach(function (g) { g.dispose(); });
    });

    // normalise to unit height, base at y=0
    var box = new THREE.Box3().setFromObject(treeGroup);
    var hgt = box.max.y - box.min.y;
    var norm = new THREE.Group();
    var s = 1 / hgt;
    treeGroup.scale.setScalar(s);
    treeGroup.position.y = -box.min.y * s;
    norm.add(treeGroup);

    // (v2fix) the solid body's unit width from the foliage geometry
    // (GLB-baked coords x the normalisation scale). Floating glow
    // points (sparkles / spark stars) are excluded on purpose: they
    // emit light but occlude nothing.
    var unitFoliageW = 0;
    if (foliageGeo) {
      foliageGeo.computeBoundingBox();
      var fb = foliageGeo.boundingBox;
      unitFoliageW = Math.max(fb.max.x - fb.min.x, fb.max.z - fb.min.z) * s;
    }

    // swap every registered pine, scallop-style — but (v2fix) the
    // inner scale is no longer the pine's registered h: it is the
    // dual constraint against the incumbent's own measured body,
    // times the global mass-correction factor — and (v3audit) it is
    // additionally capped per pine by the neighbour audit above.
    var swapped = 0;
    var fixTable = [];
    (window.__LD_PINES || []).forEach(function (p, idx) {
      if (!p || !p.children || !p.children.length) return;
      var m = pineBodyMetrics(p);
      var sFix, sDual = null, cap = null, binding = 'fallback';
      if (m && unitFoliageW > 0) {
        sDual = FIX_GLOBAL * Math.min(m.top, m.w / unitFoliageW);
        cap = (idx < AUDIT_CAP.length) ? AUDIT_CAP[idx] : null;
        if (cap !== null && cap !== undefined && cap < sDual) { sFix = cap; binding = 'audit'; }
        else { sFix = sDual; binding = 'dual'; }
      } else {
        sFix = p.children[0].scale.x || 1;   // fallback: old behaviour
      }
      var v = new THREE.Group();
      var inner = new THREE.Group();
      inner.scale.setScalar(sFix);
      inner.rotation.y = p.children[0].rotation.y || 0;
      inner.add(norm.clone(true));       // clones share geometry + materials
      if (window.__ldPineProxy) window.__ldPineProxy(inner, PROXY_R);
      v.add(inner);
      v.position.copy(p.position);
      v.rotation.y = p.rotation.y;
      scene.add(v);
      p.visible = false;
      swapped++;
      fixTable.push({
        i: idx,
        origTop: m ? +m.top.toFixed(3) : null,
        origW: m ? +m.w.toFixed(3) : null,
        s: +sFix.toFixed(3),
        sDual: sDual !== null ? +sDual.toFixed(3) : null,
        auditCap: (cap === null || cap === undefined) ? null : cap,
        binding: binding,
        newH: +sFix.toFixed(3),                    // unit height is 1.0
        newFoliageW: +(unitFoliageW * sFix).toFixed(3)
      });
    });

    window.__PASTEL_PINE.ready = true;
    window.__PASTEL_PINE.swapped = swapped;
    window.__PASTEL_PINE.unitTris = Math.round(unitTris);
    window.__PASTEL_PINE.totalTris = Math.round(unitTris * swapped);
    window.__PASTEL_PINE.skippedSceneMeshes = skipped;
    window.__PASTEL_PINE.emissiveOriginals = emissiveOriginals;
    window.__PASTEL_PINE.glbHeight = +hgt.toFixed(3);
    window.__PASTEL_PINE.fixGlobal = FIX_GLOBAL;
    window.__PASTEL_PINE.unitFoliageW = +unitFoliageW.toFixed(4);
    window.__PASTEL_PINE.fixTable = fixTable;
    window.__PASTEL_PINE.auditCaps = AUDIT_CAP;
    window.__PASTEL_PINE.colorFix = { sat: FIX_SAT, deepHi: FIX_DEEP_HI, deepLo: FIX_DEEP_LO, unlitMix: FIX_UNLIT_MIX, unlitTint: FIX_UNLIT_TINT };
    window.__PASTEL_PINE.color1Promoted = color1Promoted;
  }
})();
