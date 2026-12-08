/* ================================================================
   (scallop-halo trial) lookdev-only experiments B + C, from the
   cconsta1/christmas-scene study (~/workspace/design-resources/
   christmas-scene-study/STUDY.md sections 6 #1/#5/#8, trial B/C).
   index.html is untouched; this file is loaded only by lookdev.html.

   B (?pineab=1, default OFF): every registered pine is swapped for
      a scallop-tier variant — buildPine's frill formula (wave only
      at the tier's bottom edge + tip droop) grafted onto OUR pine's
      colour language (v2, 2026-12-08, Miller: "combine the scallop
      with ours"): 7 tighter tiers, vertex colours lifted verbatim
      from the incumbent drawn pine (deep teal -> blue-green -> pale
      grey-green), baked AO in the tier seams / undersides / crown
      interior for real layered depth, and soft snow as a wide
      gradient on each tier's up-facing rim surface instead of v1's
      hard white wavy line. The variant material is our own
      MeshStandardMaterial (PCFSoft shadows intact) with ONLY the
      rim + hemisphere terms from cozyShade injected via
      onBeforeCompile, weakened in v2 (rim 0.34 -> 0.12, band start
      0.55 -> 0.72, hemi 0.85 -> 0.50) so the rim reads only as a
      faint backlit edge, never an outline — cozyMaterial itself is
      NOT ported.
      Shadow contract kept: castShadow=false + __ldPineProxy,
      receiveShadow=true, and the original's contactShadow blob
      (a separate scene object) stays in place.
   C (?halosync=0 to disable, default ON): an additive halo Points
      layer over the main tree's 150 strand bulbs. Its vertex
      shader carries the SAME flash term as the tree pool's VERT
      (uWaveT band, copied verbatim) and literally shares the
      page's uWaveT uniform object via window.__LD_SHARED_U, so
      when the light wave climbs, the halo at the wavefront's
      height brightens in the same frame — the cconsta1 trick of
      bulb core and halo sharing one flash term. Scope is the main
      tree's bulbs ONLY: the roof string lights are a separate
      merged geometry-bulb mesh and are never touched.
   Hooks used (all tagged "scallop-halo trial hook" in
   lookdev.html): window.__LD_SHARED_U, window.__LD_TREE_BULBS,
   window.__LD_NOW. Everything else rides the page's existing
   public handles (__scene, __LD2, __LD_PINES, __ldPineProxy).
   ================================================================ */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var PINEAB = Q.get('pineab') === '1';
  var HALOSYNC = Q.get('halosync') !== '0';
  window.__SH_TRIAL = { pineab: PINEAB, halosync: HALOSYNC, ready: false };
  if (!PINEAB && !HALOSYNC) return;

  var tries = 0;
  (function wait() {
    var ok = window.__scene && window.__LD2 && window.__LD_SHARED_U &&
      typeof window.__LD_NOW === 'number' &&
      (!PINEAB || (window.__LD_PINES && window.__LD_PINES.length)) &&
      (!HALOSYNC || window.__LD_TREE_BULBS);
    if (ok) { init(); return; }
    if (++tries > 900) { window.__SH_TRIAL.error = 'deps never ready'; return; }
    setTimeout(wait, 100);
  })();

  function smoothstep(a, b, x) {
    var t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  /* ---------------- B: scallop pine ---------------- */

  // merge duplicate-position vertices (their weld()), then smooth normals
  function weld(geo) {
    var pos = geo.attributes.position;
    var map = {}, remap = new Uint32Array(pos.count), verts = [];
    for (var i = 0; i < pos.count; i++) {
      var key = Math.round(pos.getX(i) * 1e4) + '_' + Math.round(pos.getY(i) * 1e4) + '_' + Math.round(pos.getZ(i) * 1e4);
      if (map[key] === undefined) { map[key] = verts.length / 3; verts.push(pos.getX(i), pos.getY(i), pos.getZ(i)); }
      remap[i] = map[key];
    }
    var idx = geo.index, newIdx = [];
    if (idx) { for (var j = 0; j < idx.count; j++) newIdx.push(remap[idx.getX(j)]); }
    else { for (var k = 0; k < pos.count; k++) newIdx.push(remap[k]); }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
    g.setIndex(newIdx);
    g.computeVertexNormals();
    return g;
  }

  function mix3(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  // (v2) the incumbent drawn pine's palette, verbatim (ldPineDrawnAssets
  // in lookdev.html): C_BASE deep teal at the bough root -> C_MID
  // blue-green -> C_TIP pale grey-green at the drooping tip; snow
  // S_LOW -> S_TOP. Raw linear floats, written into the color
  // attribute exactly as the incumbent writes them.
  var PINE_C_BASE = [0.030, 0.090, 0.115];
  var PINE_C_MID = [0.085, 0.255, 0.265];
  var PINE_C_TIP = [0.40, 0.60, 0.53];
  var PINE_S_TOP = [0.96, 0.98, 1.0];
  var PINE_S_LOW = [0.78, 0.85, 0.93];

  function paintTier(g, tier, tierF) {
    var pos = g.attributes.position, nor = g.attributes.normal;
    var col = new Float32Array(pos.count * 3);
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), ly = pos.getY(i), z = pos.getZ(i);
      var t = (ly + tier.height / 2) / tier.height;   // 0 tier bottom rim -> 1 apex
      var tc = Math.max(0, Math.min(1, t));
      var u = 1 - tc;                                // along-bough: 0 attach -> 1 drooping tip
      var rgb = u < 0.5 ? mix3(PINE_C_BASE, PINE_C_MID, u * 2)
                       : mix3(PINE_C_MID, PINE_C_TIP, (u - 0.5) * 2);
      // baked AO (v2): layered depth instead of v1's flat toon fill.
      // Strongest in the seam tucked under the tier above, on the
      // down-facing drooped undersides and deep inside the crown; the
      // whole crown also darkens toward its base (tierF 0 -> 1).
      var ny = nor ? nor.getY(i) : 1;
      var ringR = tier.radius * Math.max(0.02, 1 - tc);
      var rr = Math.min(1, Math.hypot(x, z) / ringR);   // 0 axis -> 1 cone surface
      var ao = 1.0;
      ao *= 1 - 0.38 * smoothstep(0.55, 1.0, tc);       // seam under the tier above
      ao *= 1 - 0.30 * smoothstep(0.0, 0.6, -ny);       // drooped undersides
      ao *= 1 - 0.25 * (1 - rr);                        // crown interior
      ao *= 0.82 + 0.18 * tierF;                        // bottom tiers darkest
      rgb = [rgb[0] * ao, rgb[1] * ao, rgb[2] * ao];
      // soft snow (v2): a gradient resting on the tier's up-facing
      // surface near the rim, thicker on scallop crests — the drawn
      // pine's "thin snow riding the bough" read, replacing v1's hard
      // white wavy line. Strength kept deliberately low (max mix
      // 0.50, band t<0.34): the tier above hides everything above
      // t~0.44, so a wider/stronger band whites the whole visible
      // skirt out — the first v2 capture read as a snow cone, not a
      // pine with snow on it. Second narrowing (same capture round):
      // even t<0.34 still covered most of the visible skirt, so the
      // band is now t<0.20 at max mix 0.45 — snow hugs the rim line
      // the way the incumbent's snow strips hug the petal tops, and
      // the green gradient owns the rest of the surface.
      var a = Math.atan2(z, x);
      var crest = 0.65 + 0.35 * Math.sin(a * tier.scallops + tier.phase);
      var snowAmt = smoothstep(0.20, 0.04, tc) * smoothstep(0.05, 0.45, ny) *
        smoothstep(0.45, 0.85, rr) * crest * 0.45;
      if (snowAmt > 0.001) {
        var sc = mix3(PINE_S_LOW, PINE_S_TOP, 1 - Math.min(1, tc / 0.20));
        rgb = [rgb[0] + (sc[0] - rgb[0]) * snowAmt,
               rgb[1] + (sc[1] - rgb[1]) * snowAmt,
               rgb[2] + (sc[2] - rgb[2]) * snowAmt];
      }
      col[i * 3] = rgb[0]; col[i * 3 + 1] = rgb[1]; col[i * 3 + 2] = rgb[2];
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  }

  function buildScallopPineGeo() {
    // unit height 1.0 (the pine root's inner group scales by h, exactly
    // like the incumbent pine). (v2) 7 tighter tiers instead of
    // cconsta1's 5: shorter tier heights pull the silhouette from
    // "skirt" toward the incumbent pine's stacked-bough crown; crown
    // still spans 0.10..0.99 and the radius/height ratio stays ~0.45.
    var TIERS = [
      { y: 0.100, radius: 0.440, height: 0.260, scallops: 12, phase: 0.0 },
      { y: 0.215, radius: 0.398, height: 0.250, scallops: 11, phase: 1.1 },
      { y: 0.330, radius: 0.352, height: 0.245, scallops: 10, phase: 2.3 },
      { y: 0.440, radius: 0.303, height: 0.235, scallops: 9, phase: 0.7 },
      { y: 0.545, radius: 0.252, height: 0.225, scallops: 8, phase: 1.9 },
      { y: 0.645, radius: 0.198, height: 0.215, scallops: 7, phase: 3.1 },
      { y: 0.740, radius: 0.135, height: 0.250, scallops: 6, phase: 4.2 }
    ];
    var posAll = [], colAll = [], idxAll = [], off = 0;
    function pushPart(g) {
      var p = g.attributes.position, c = g.attributes.color, ix = g.index;
      for (var i = 0; i < p.count; i++) {
        posAll.push(p.getX(i), p.getY(i), p.getZ(i));
        colAll.push(c.getX(i), c.getY(i), c.getZ(i));
      }
      for (var j = 0; j < ix.count; j++) idxAll.push(ix.getX(j) + off);
      off += p.count;
    }
    TIERS.forEach(function (tier, tierIdx) {
      var g = new THREE.ConeGeometry(tier.radius, tier.height, 52, 6);
      var p = g.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i), ly = p.getY(i), z = p.getZ(i);
        var t = (ly + tier.height / 2) / tier.height;
        var a = Math.atan2(z, x);
        var edge = 1 - smoothstep(0.0, 0.35, t);
        var r = Math.hypot(x, z);
        var wave = Math.sin(a * tier.scallops + tier.phase);
        var k = 1 + 0.07 * wave * edge;
        // droop rescaled to our tier heights (his 0.09 was ~5% of a 1.9 tier)
        p.setXYZ(i, x * k, ly - 0.05 * tier.height * (1 + wave) * edge * (r / tier.radius), z * k);
      }
      g = weld(g);
      paintTier(g, tier, TIERS.length > 1 ? tierIdx / (TIERS.length - 1) : 1);
      g.translate(0, tier.y + tier.height / 2, 0);
      pushPart(g);
    });
    // trunk (mostly hidden, as on the incumbent)
    var tg = new THREE.CylinderGeometry(0.016, 0.027, 0.16, 8);
    tg.translate(0, 0.08, 0);
    var tc = new THREE.Color(0x4a3623);
    var tcol = new Float32Array(tg.attributes.position.count * 3);
    for (var ti = 0; ti < tg.attributes.position.count; ti++) { tcol[ti * 3] = tc.r; tcol[ti * 3 + 1] = tc.g; tcol[ti * 3 + 2] = tc.b; }
    tg.setAttribute('color', new THREE.BufferAttribute(tcol, 3));
    pushPart(tg);   // cylinder is indexed; pushPart reads its index
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posAll), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(colAll), 3));
    geo.setIndex(idxAll);
    geo.computeVertexNormals();
    return geo;
  }

  function scallopPineMaterial() {
    // base params matched to the incumbent drawn pine's foliage
    // material (roughness 0.95, emissive 0x0a1a12 at 0.7).
    var mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, emissive: 0x0a1a12, emissiveIntensity: 0.7 });
    // ONLY rim + hemisphere from cozyShade (materials.js:66-82), injected
    // into our StandardMaterial — the lighting model and PCFSoft shadow
    // pipeline stay ours. `normal` and `vViewPosition` are both live at
    // the emissivemap_fragment point of the standard shader.
    mat.onBeforeCompile = function (shader) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        [
          '#include <emissivemap_fragment>',
          '{',
          '  vec3 shViewDir = normalize( vViewPosition );',
          // (v2) weakened: rim coefficient 0.34 -> 0.12 and the band
          // narrowed (0.55 -> 0.72) so it only whispers at grazing
          // backlit angles; hemi lift 0.85 -> 0.50 now that the
          // baked vertex AO carries the depth.
          '  float shRim = smoothstep( 0.72, 1.0, 1.0 - saturate( dot( normal, shViewDir ) ) );',
          '  float shHemi = normal.y * 0.5 + 0.5;',
          '  vec3 shHemiCol = mix( vec3( 0.10, 0.08, 0.17 ), vec3( 0.19, 0.20, 0.38 ), shHemi );',
          '  totalEmissiveRadiance += diffuseColor.rgb * shHemiCol * 0.50;',
          '  totalEmissiveRadiance += vec3( 0.40, 0.42, 0.60 ) * ( shRim * shRim ) * 0.12;',
          '}'
        ].join('\n')
      );
    };
    return mat;
  }

  function installPineAB(scene) {
    var geo = buildScallopPineGeo();
    var mat = scallopPineMaterial();
    var swapped = 0, tris = 0;
    (window.__LD_PINES || []).forEach(function (p) {
      if (!p || !p.children || !p.children.length) return;
      var h = p.children[0].scale.x || 1;
      var v = new THREE.Group();
      var inner = new THREE.Group();
      inner.scale.setScalar(h);
      inner.rotation.y = p.children[0].rotation.y || 0;
      var mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false;             // casting rides the proxy, as on the incumbent
      mesh.receiveShadow = true;
      inner.add(mesh);
      if (window.__ldPineProxy) window.__ldPineProxy(inner, 0.8);
      v.add(inner);
      v.position.copy(p.position);
      v.rotation.y = p.rotation.y;
      scene.add(v);
      p.visible = false;
      swapped++;
    });
    tris = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    window.__SH_TRIAL.pineVariants = swapped;
    window.__SH_TRIAL.pineVariantTris = Math.round(tris);
  }

  /* ---------------- C: bulb halo synced to the wave ---------------- */

  function installHalo(scene) {
    var B = window.__LD_TREE_BULBS;
    var n = (B.pos.length / 3) | 0;
    var pos = new Float32Array(B.pos);
    var col = new Float32Array(n * 3);
    var phase = new Float32Array(n);
    var size = new Float32Array(n);
    var c = new THREE.Color();
    for (var i = 0; i < n; i++) {
      c.setHex(B.cols[i % B.cols.length]);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      phase[i] = (i * 2.39996) % (Math.PI * 2);   // deterministic, no Math.random in a shared build
      size[i] = 2.6;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWaveT: window.__LD_SHARED_U.uWaveT,   // the SAME uniform object the tree pool reads
        uPR: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uOpacity: { value: 0.5 }
      },
      vertexShader: [
        'attribute vec3 aColor;',
        'attribute float aPhase;',
        'attribute float aSize;',
        'uniform float uTime;',
        'uniform float uWaveT;',
        'uniform float uPR;',
        'varying vec3 vColor;',
        'varying float vTw;',
        'void main(){',
        '  vec3 p = position;',
        '  float tw = 0.85 + 0.15 * sin(uTime * 1.3 + aPhase);',
        // the flash term, verbatim from the tree pool's VERT (uWaveAmp = 1 there):
        '  if (uWaveT > -50.0) {',
        '    float wAge = uTime - uWaveT;',
        '    float wFront = wAge * 5.0 - 1.2;',
        '    float wBand = exp(-pow((p.y - wFront) * 0.8, 2.0));',
        '    tw += wBand * 1.35 * exp(-wAge * 0.5) * step(wAge, 3.4);',
        '  }',
        '  vColor = aColor;',
        '  vTw = tw;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  gl_PointSize = aSize * uPR * (150.0 / max(1.0, -mv.z));',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uOpacity;',
        'varying vec3 vColor;',
        'varying float vTw;',
        'void main(){',
        '  vec2 uv = gl_PointCoord - 0.5;',
        '  float d = length(uv);',
        '  float core = smoothstep(0.32, 0.05, d);',          // the page FRAG's soft (string-light) profile
        '  float halo = pow(smoothstep(0.5, 0.0, d), 3.4);',
        '  float a = clamp(core + halo * 0.55, 0.0, 1.0);',
        '  float lum = 0.50 + 0.20 * core;',                  // base peak stays under the bloom threshold; the wave term may lift it, briefly, on the tree only
        '  vec3 col = vColor * vTw * lum;',
        '  gl_FragColor = vec4(col, a * uOpacity);',
        '}'
      ].join('\n'),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true
    });
    var pts = new THREE.Points(g, mat);
    pts.frustumCulled = false;
    pts.renderOrder = 6;
    scene.add(pts);
    window.__SH_TRIAL.haloPoints = n;
    (function loop() {
      mat.uniforms.uTime.value = window.__LD_NOW || 0;
      requestAnimationFrame(loop);
    })();
  }

  function init() {
    var scene = window.__scene;
    if (PINEAB) installPineAB(scene);
    if (HALOSYNC) installHalo(scene);
    window.__SH_TRIAL.ready = true;
    // verification handle: fires the wave exactly the way tickInteractives does on a tree tap
    window.__SH_TRIAL.triggerWave = function () {
      window.__LD_SHARED_U.uWaveT.value = window.__LD_NOW;
    };
  }
})();
