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
    gltf.scene.traverse(function (o) {
      if (!o.isMesh) return;
      var mat = o.material, name = mat && mat.name ? mat.name : '';
      if (SKIP_MATS[name]) { skipped++; return; }
      var key = name.indexOf('StarGold.') === 0 ? 'SparkStar' : (name || 'unnamed');
      var g = o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      if (g.index) g = g.toNonIndexed();
      if (!groups[key]) groups[key] = { mat: mat, geos: [] };
      groups[key].geos.push(g);
    });

    // build the unit tree: one merged mesh per material group
    var treeGroup = new THREE.Group();
    var emissiveOriginals = {};
    var unitTris = 0;
    Object.keys(groups).forEach(function (key) {
      var grp = groups[key];
      var merged = mergeGeos(grp.geos);
      unitTris += merged.attributes.position.count / 3;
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

    // swap every registered pine, scallop-style
    var swapped = 0;
    (window.__LD_PINES || []).forEach(function (p) {
      if (!p || !p.children || !p.children.length) return;
      var h = p.children[0].scale.x || 1;
      var v = new THREE.Group();
      var inner = new THREE.Group();
      inner.scale.setScalar(h);
      inner.rotation.y = p.children[0].rotation.y || 0;
      inner.add(norm.clone(true));       // clones share geometry + materials
      if (window.__ldPineProxy) window.__ldPineProxy(inner, PROXY_R);
      v.add(inner);
      v.position.copy(p.position);
      v.rotation.y = p.rotation.y;
      scene.add(v);
      p.visible = false;
      swapped++;
    });

    window.__PASTEL_PINE.ready = true;
    window.__PASTEL_PINE.swapped = swapped;
    window.__PASTEL_PINE.unitTris = Math.round(unitTris);
    window.__PASTEL_PINE.totalTris = Math.round(unitTris * swapped);
    window.__PASTEL_PINE.skippedSceneMeshes = skipped;
    window.__PASTEL_PINE.emissiveOriginals = emissiveOriginals;
    window.__PASTEL_PINE.glbHeight = +hgt.toFixed(3);
  }
})();
