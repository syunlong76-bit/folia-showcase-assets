(function(){
  "use strict";
  var CFG = window.CARD_CONFIG || {};
  var pose = CFG.pose !== undefined ? CFG.pose
    : (new URLSearchParams(location.search).get('pose') || '');
  var DATA = {
    to: '小雪',
    msg: '圣诞快乐。\n愿你这一冬，炉火常暖，窗外常有雪；愿所有的好运，都像今晚的星光，不声不响，落在你肩上。\n\n新的一年，愿你平安、明亮，想做的事，都有回音。',
    from: '云龙',
    dateOpt: 'xmas',
    cv: 1
  };
  if (CFG.data) for (var dk in CFG.data) DATA[dk] = CFG.data[dk];
  var holder = document.getElementById('gl');
  var W = holder.clientWidth, H = holder.clientHeight;

  var renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 2));
  renderer.setSize(W, H);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  holder.appendChild(renderer.domElement);

  // ================= TEXTURE SYSTEM (perf pass) =================
  // One cache for every image texture in the card. Textures are
  // downscaled at decode time to what this canvas can actually show
  // (soft shadow plates and the faint aging overlay go much lower),
  // shared by URL across rebuilds instead of being disposed on every
  // cover switch, and evicted by set: only the current + previous
  // cover/interior sets stay resident.
  var TEXW = Math.max(640, Math.min(1120,
    Math.ceil(W * renderer.getPixelRatio() * 1.2)));
  var texCache = {};
  function loadTex(url, srgb, setKey, kind, onReady, variant){
    // PERF (2026-12-05): every cover-assets texture ships with a
    // WebP twin (same pixels, ~1/5 the bytes -- the PNG set put
    // 25.8MB in front of the first paint). All texture traffic
    // funnels through here, so the extension swap lives here too;
    // TRIM lookups keep using the callers' .png keys untouched.
    if (url.indexOf('cover-assets/') === 0 && url.slice(-4) === '.png')
      url = url.slice(0, -4) + '.webp';
    var key = variant ? url + '#' + variant : url;
    var ent = texCache[key];
    if (ent){
      if (setKey) ent.set = setKey;
      if (onReady){ if (ent.ready) onReady(); else ent.cbs.push(onReady); }
      return ent.tex;
    }
    var tex = new THREE.Texture();
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    // Mirrored wrap: the layer bleed (trimmedPlaneGeo) samples
    // past the art edge at tilt; folding the art back on itself
    // reads as continued scenery, where clamp-to-edge smeared
    // the edge column into hard horizontal stripes.
    tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping;
    tex.userData.cached = true;
    ent = { tex: tex, ready: false, cbs: onReady ? [onReady] : [], set: setKey || 'base' };
    texCache[key] = ent;
    var img = new Image();
    function done(){
      ent.ready = true;
      var cbs = ent.cbs; ent.cbs = [];
      for (var i = 0; i < cbs.length; i++) cbs[i]();
    }
    img.onload = function(){
      var cap = kind === 'shadow' ? 288 : kind === 'flat' ? 704 : Math.max(TEXW, 1344);
      if (img.width > cap){
        var sc = cap / img.width;
        var cv = document.createElement('canvas');
        cv.width = cap; cv.height = Math.round(img.height * sc);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
        tex.image = cv;
      } else {
        tex.image = img;
      }
      tex.needsUpdate = true;
      done();
    };
    img.onerror = done;
    img.src = url;
    return tex;
  }
  function tex(url, srgb, onLoad, kind, setKey){
    return loadTex(url, srgb, setKey, kind, onLoad);
  }
  var prevCovSet = '', prevIntSet = '';
  function evictTex(){
    var keep = { base: 1 };
    keep['cov' + CUR_CV] = 1; keep['int' + CUR_CV] = 1;
    if (prevCovSet) keep[prevCovSet] = 1;
    if (prevIntSet) keep[prevIntSet] = 1;
    for (var url in texCache){
      var ent = texCache[url];
      if (!keep[ent.set]){ ent.tex.dispose(); delete texCache[url]; }
    }
  }
  // Force-upload every resident texture to the GPU by rendering it
  // once into an off-screen target, so the first open never stalls
  // mid-swing on texture uploads.
  var preheated = false;
  function preheatTextures(){
    if (preheated) return;
    preheated = true;
    preheatPass();
  }
  function preheatPass(){
    var sc = new THREE.Scene();
    var cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    cam2.position.z = 5;
    var geos = [], mats = [], n = 0;
    for (var url in texCache){
      var ent = texCache[url];
      if (!ent.ready || !ent.tex.image) continue;
      var g = new THREE.PlaneGeometry(0.2, 0.2);
      var mt = new THREE.MeshBasicMaterial({ map: ent.tex });
      var ms = new THREE.Mesh(g, mt);
      ms.position.set(-0.9 + (n % 9) * 0.22, -0.9 + Math.floor(n / 9) * 0.22, 0);
      n++;
      sc.add(ms); geos.push(g); mats.push(mt);
    }
    if (n){
      var rt = new THREE.WebGLRenderTarget(256, 256);
      renderer.setRenderTarget(rt);
      renderer.render(sc, cam2);
      renderer.setRenderTarget(null);
      rt.dispose();
    }
    geos.forEach(function(g){ g.dispose(); });
    mats.forEach(function(m){ m.dispose(); });
    // SAMPLE FIX (round 10): also pre-compile the open spread's
    // shader variants while the card is still closed. The fire
    // point light joins the scene's light set the moment the
    // pages first become visible; without this pass every
    // standard material recompiles on that first airborne frame
    // (and any late interior textures upload in the same frame)
    // -- a long frame that can present as a black flash on
    // device, in both directions (the close swing re-renders the
    // same variants under motion). Compiling draws nothing, and
    // visibility is restored before returning, so the closed card
    // on screen is untouched. Runs again whenever a new interior
    // finishes building (see finishInteriorBuild).
    if (renderer.compile && typeof leftPage !== 'undefined' && leftPage){
      var pvL = leftPage.visible, pvR = rightPage.visible, pvS = spine.visible;
      leftPage.visible = true; rightPage.visible = true; spine.visible = true;
      try { renderer.compile(scene, camera); } catch (e) {}
      leftPage.visible = pvL; rightPage.visible = pvR; spine.visible = pvS;
    }
  }

  // Alpha bounding boxes (measured from the art, alpha > 4/255):
  // layer planes are trimmed to the box (UV sub-rect, art untouched)
  // so transparent margins stop rasterising every frame.
  var TRIM = {
    'cover-assets/c2/l1-rgba.png': [0.0,0.0156,1.0,1.0],
    'cover-assets/c2/l1-shadow.png': [0.0,0.0219,1.0,0.5906],
    'cover-assets/c2/l2-rgba.png': [0.0,0.0629,0.8964,1.0],
    'cover-assets/c2/l2-shadow.png': [0.0857,0.0692,0.8929,0.9397],
    'cover-assets/c2/l3-rgba.png': [0.0,0.0679,1.0,0.9246],
    'cover-assets/c2/l3-shadow.png': [0.0,0.0737,1.0,0.9415],
    'cover-assets/c2/l4-rgba.png': [0.0,0.533,1.0,0.996],
    'cover-assets/c2/l4-shadow.png': [0.0,0.5701,1.0,1.0],
    'cover-assets/c3/l1-rgba.png': [0.0,0.0116,1.0,0.9286],
    'cover-assets/c3/l1-shadow.png': [0.0,0.1237,1.0,0.7545],
    'cover-assets/c3/l2-rgba.png': [0.0,0.1045,1.0,1.0],
    'cover-assets/c3/l2-shadow.png': [0.0,0.1094,0.9812,0.8679],
    'cover-assets/c3/l3-rgba.png': [0.0964,0.0446,0.9054,0.9188],
    'cover-assets/c3/l3-shadow.png': [0.0759,0.083,0.8964,0.9353],
    'cover-assets/c3/l4-rgba.png': [0.0,0.5929,1.0,1.0],
    'cover-assets/c3/l4-shadow.png': [0.0,0.5969,1.0,1.0],
    'cover-assets/c4/l1-rgba.png': [0.0,0.0,0.8333,0.5688],
    'cover-assets/c4/l1-shadow.png': [0.0,0.017,0.8282,0.5808],
    'cover-assets/c4/l2-rgba.png': [0.2652,0.3344,0.742,0.6732],
    'cover-assets/c4/l2-shadow.png': [0.2429,0.3397,0.7348,0.6893],
    'cover-assets/c4/l3-rgba.png': [0.0,0.2629,1.0,0.7853],
    'cover-assets/c4/l3-shadow.png': [0.0,0.2661,1.0,0.7826],
    'cover-assets/c4/l4-rgba.png': [0.0,0.4911,1.0,1.0],
    'cover-assets/c4/l4-shadow.png': [0.0,0.4946,1.0,1.0],
    'cover-assets/c5/l1-rgba.png': [0.1667,0.1893,1.0,0.6518],
    'cover-assets/c5/l1-shadow.png': [0.1667,0.1929,1.0,0.6661],
    'cover-assets/c5/l2-rgba.png': [0.0,0.2304,0.8333,1.0],
    'cover-assets/c5/l2-shadow.png': [0.0,0.2366,0.8333,0.892],
    'cover-assets/c5/l3-rgba.png': [0.1536,0.0839,0.8455,0.9214],
    'cover-assets/c5/l3-shadow.png': [0.1286,0.0893,0.8393,0.9353],
    'cover-assets/c5/l4-rgba.png': [0.0,0.0741,0.8333,0.9304],
    'cover-assets/c5/l4-shadow.png': [0.0,0.0781,0.8333,0.9438],
    'cover-assets/i1-rgba.png': [0.0938,0.1201,0.883,0.9085],
    'cover-assets/i1-shadow.png': [0.0714,0.1246,0.875,0.9214],
    'cover-assets/i2-rgba.png': [0.0,0.4946,1.0,0.9991],
    'cover-assets/i2-shadow.png': [0.0,0.5013,0.9875,0.942],
    'cover-assets/i3-rgba.png': [0.0,0.0,1.0,1.0],
    'cover-assets/i3-shadow.png': [0.0,0.0004,1.0,1.0],
    'cover-assets/ic1/i1-rgba.png': [0.0812,0.1049,0.9054,0.9031],
    'cover-assets/ic1/i1-shadow.png': [0.0562,0.1085,0.8991,0.9183],
    'cover-assets/ic1/i2-rgba.png': [0.0,0.4411,1.0,1.0],
    'cover-assets/ic1/i2-shadow.png': [0.0,0.4478,0.9946,1.0],
    'cover-assets/ic1/i3-rgba.png': [0.0,0.0,1.0,1.0],
    'cover-assets/ic1/i3-shadow.png': [0.0,0.0004,1.0,1.0],
    'cover-assets/ic3/i1-rgba.png': [0.075,0.1071,0.9062,0.9107],
    'cover-assets/ic3/i1-shadow.png': [0.0491,0.1134,0.9027,0.925],
    'cover-assets/ic3/i2-rgba.png': [0.0438,0.2254,0.9964,0.9134],
    'cover-assets/ic3/i2-shadow.png': [0.0545,0.229,0.9696,0.9281],
    'cover-assets/ic3/i3-rgba.png': [0.0,0.0,1.0,1.0],
    'cover-assets/ic3/i3-shadow.png': [0.0,0.0004,1.0,1.0],
    'cover-assets/ic4/i1-rgba.png': [0.0589,0.1045,0.908,0.9121],
    'cover-assets/ic4/i1-shadow.png': [0.0366,0.1098,0.9045,0.9272],
    'cover-assets/ic4/i2-rgba.png': [0.0438,0.529,0.9714,0.8946],
    'cover-assets/ic4/i2-shadow.png': [0.017,0.5326,0.9705,0.9045],
    'cover-assets/ic4/i3-rgba.png': [0.0,0.0,1.0,0.9982],
    'cover-assets/ic4/i3-shadow.png': [0.0,0.0031,1.0,1.0],
    'cover-assets/ic5/i1-rgba.png': [0.042,0.1107,0.9455,0.9],
    'cover-assets/ic5/i1-shadow.png': [0.0179,0.1143,0.9446,0.9143],
    'cover-assets/ic5/i2-rgba.png': [0.0,0.4902,1.0,1.0],
    'cover-assets/ic5/i2-shadow.png': [0.0,0.4955,1.0,1.0],
    'cover-assets/ic5/i3-rgba.png': [0.0,0.0,1.0,1.0],
    'cover-assets/ic5/i3-shadow.png': [0.0,0.0018,1.0,1.0],
    'cover-assets/l1-rgba.png': [0.0,0.0,0.8333,1.0],
    'cover-assets/l1-shadow.png': [0.0,0.0004,0.8333,1.0],
    'cover-assets/l2-rgba.png': [0.0,0.5129,1.0,0.946],
    'cover-assets/l2-shadow.png': [0.0,0.5179,1.0,0.9603],
    'cover-assets/l2b-rgba.png': [0.0,0.4768,1.0,1.0],
    'cover-assets/l2b-shadow.png': [0.0,0.4817,1.0,1.0],
    'cover-assets/l3-rgba.png': [0.0,0.0683,1.0,0.9286],
    'cover-assets/l3-shadow.png': [0.0,0.0741,1.0,0.946],
    'cover-assets/l4-rgba.png': [0.0,0.6491,1.0,0.9777],
    'cover-assets/l4-shadow.png': [0.0,0.654,1.0,0.9942]
  };
  // bleed (world units): the plane is grown past the art's alpha
  // box and the UVs run off the texture edge (clamp-to-edge smears
  // the border pixels outward). At full tilt the sight line through
  // the arch window travels tan(tilt) x (mask z - layer z) sideways
  // before it reaches a layer -- 0.89 for l1 at ry=0.55, 1.19 on the
  // combined ry+rx diagonal -- so a layer trimmed exactly to its
  // art leaves a bare strip of back plate inside the window. 1.3 of
  // bleed covers the diagonal with headroom; the depth mask still
  // hides the smear at rest, so nothing about the flat view changes.
  function trimmedPlaneGeo(w, h, url, bleed){
    var b = TRIM[url];
    bleed = bleed || 0;
    if (!b && !bleed) return { geo: new THREE.PlaneGeometry(w, h, 30, 1), dx: 0, dy: 0 };
    var pad = 0.02;
    var bx = bleed / w, by = bleed / h;
    var x0 = (b ? b[0] - pad : 0) - bx, y0 = (b ? b[1] - pad : 0) - by;
    var x1 = (b ? b[2] + pad : 1) + bx, y1 = (b ? b[3] + pad : 1) + by;
    if (!bleed){
      x0 = Math.max(0, x0); y0 = Math.max(0, y0);
      x1 = Math.min(1, x1); y1 = Math.min(1, y1);
    }
    var bw = x1 - x0, bh = y1 - y0;
    if (bw > 0.985 && bh > 0.985 && !bleed)
      return { geo: new THREE.PlaneGeometry(w, h, 30, 1), dx: 0, dy: 0 };
    var geo = new THREE.PlaneGeometry(w * bw, h * bh, 30, bleed ? 8 : 1);
    var uv = geo.attributes.uv;
    // Bleed sampling (fix6): past the art's alpha box the sight line
    // at tilt runs off the texture edge, and mirrored wrap folds the
    // edge art back into the window as a visible symmetric strip --
    // the bands the walkthroughs kept finding on cv5's right edge
    // (l1's pine, folded at u=1) and c4's arch top. Extending the
    // canvases (round 3) only moved the fold to the extension's own
    // edge. So compress the out-of-box UV range by BLEED_K: the bleed
    // zone now reads the box's outer art stretched (~3.3x) instead of
    // a mirror fold, and the sampled range stays within ~0.06 of the
    // box on every layer whatever its canvas margins are.
    var BK = bleed ? 0.30 : 1;
    var ax0 = b ? b[0] : 0, ax1 = b ? b[2] : 1;
    var ay0 = b ? (1 - b[3]) : 0, ay1 = b ? (1 - b[1]) : 1;
    function compUV(u, lo, hi){
      if (u < lo) return lo + (u - lo) * BK;
      if (u > hi) return hi + (u - hi) * BK;
      return u;
    }
    for (var i = 0; i < uv.count; i++)
      uv.setXY(i, compUV(x0 + uv.getX(i) * bw, ax0, ax1),
                  compUV((1 - y1) + uv.getY(i) * bh, ay0, ay1));
    return { geo: geo,
             dx: ((x0 + x1) / 2 - 0.5) * w,
             dy: (0.5 - (y0 + y1) / 2) * h };
  }

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(38, W/H, 0.1, 100);

  scene.add(new THREE.AmbientLight(0xdfe8ff, 0.72));
  var key = new THREE.DirectionalLight(0xfff1d6, 1.55);
  key.position.set(6, 4.5, 7);
  scene.add(key);
  var fill = new THREE.DirectionalLight(0xbcd0ff, 0.3);
  fill.position.set(-6, -2, 6);
  scene.add(fill);

  // ================= SAMPLE: the room =================
  // The live card floats in an empty dark void; a real card is
  // seen against a warm room, resting on a surface. Backdrop =
  // warm wall with a soft light pool behind the card; floor =
  // dark warm surface with its own pool under the card; a soft
  // contact shadow grounds the card's bottom edge and stretches
  // as the spread opens. All unlit baked gradients -- cheap and
  // predictable. Scene-level (not in tiltGroup): the card moves
  // in the room, the room does not move with the card.
  function radialTex(w, h, stops, cx, cy, r){
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(w * cx, h * cy, 10, w * cx, h * cy, Math.max(w, h) * r);
    stops.forEach(function(s){ gr.addColorStop(s[0], s[1]); });
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  var backdrop = new THREE.Mesh(new THREE.PlaneGeometry(110, 62),
    new THREE.MeshBasicMaterial({ map: radialTex(1024, 1024, [
      [0, '#5a4128'], [0.38, '#33241a'], [0.72, '#17100b'], [1, '#0a0705'] ], 0.5, 0.42, 0.75) }));
  backdrop.position.set(0, 3, -16);
  scene.add(backdrop);
  var floor = new THREE.Mesh(new THREE.PlaneGeometry(110, 48),
    new THREE.MeshBasicMaterial({ map: radialTex(1024, 512, [
      [0, '#6b4c2c'], [0.35, '#3d2b1a'], [0.7, '#1d130c'], [1, '#120c08'] ], 0.5, 0.5, 0.62) }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -7.2, 0.5);
  scene.add(floor);
  // SAMPLE FIX (round 7): the shadow gradient is an ellipse
  // INSCRIBED in the plane. The old radial gradient (radius =
  // half the canvas WIDTH on a 256x128 canvas) still carried
  // alpha ~0.3 along the plane's long edges, so the patch showed
  // two hard straight edges -- the long streak under the card in
  // Miller's mid-flip screenshot. Now alpha reaches 0 at every
  // edge of the patch.
  var shadowTex = (function(){
    var c = document.createElement('canvas'); c.width = 512; c.height = 160;
    var g = c.getContext('2d');
    g.save();
    g.translate(256, 80); g.scale(1, 160 / 512);
    var gr = g.createRadialGradient(0, 0, 0, 0, 0, 250);
    gr.addColorStop(0, 'rgba(0,0,0,0.62)');
    gr.addColorStop(0.55, 'rgba(0,0,0,0.34)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(-256, -256, 512, 512);
    g.restore();
    return new THREE.CanvasTexture(c);
  })();
  var contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 3.1),
    new THREE.MeshBasicMaterial({ map: shadowTex,
      transparent: true, depthWrite: false }));
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, -7.17, 1.15);
  contactShadow.renderOrder = 1;
  scene.add(contactShadow);

  // ---- world structure: tiltGroup > shiftGroup > [hinge>cover, leftPage, rightPage]
  var tiltGroup = new THREE.Group();
  scene.add(tiltGroup);
  var shiftGroup = new THREE.Group();
  tiltGroup.add(shiftGroup);
  var hinge = new THREE.Group();          // spine axis at x=0, z=0
  shiftGroup.add(hinge);
  var coverInner = new THREE.Group();     // the approved cover, verbatim layout
  coverInner.position.set(3.75, 0, 0.72);
  hinge.add(coverInner);
  var leftPage = new THREE.Group();
  leftPage.position.set(-3.75, 0, 0);
  shiftGroup.add(leftPage);
  var rightPage = new THREE.Group();
  rightPage.position.set(3.75, 0, 0);
  shiftGroup.add(rightPage);

  // ================= V11-A: GPU bend + squash =================
  // (DS code-level review, reconciled in
  // ds-review-2026-12-05-card-codelevel-reconcile.md.) The round-10
  // CPU trio -- applyBend rewriting every cover vertex per frame,
  // applyCoverSquash forcing scene.updateMatrixWorld(true) plus
  // ~86 projections and a non-uniform group scale, with the metal
  // rule catching both -- is replaced by:
  //   * ONE shared pair of uniforms (uBendA / uSquashY), written
  //     once per frame from the same state (ang.v) the CPU code
  //     read; every card-face material gets the same vertex patch
  //     via onBeforeCompile. No geometry is touched at runtime:
  //     zero buffer uploads, zero computeVertexNormals.
  //   * the squash SCALAR survives (the source's own measurement:
  //     21k px overshoot at p=0.08 -- a static clamp cannot hold
  //     it), computed with the identical closed-loop projection,
  //     but the matrix refresh is scoped to tiltGroup instead of
  //     the whole scene, and the factor rides the vertex shader
  //     instead of coverInner.scale.y -- which now stays 1
  //     forever, so no material's normals are ever skewed by a
  //     non-uniform group scale again.
  //   * the gold rule + aging overlay stop being meshes: they are
  //     baked into a boardFront texture set on the board itself
  //     (see bakeBoardFront below).
  // Bend coordinates follow the CPU code exactly: u comes from
  // the mesh-local x plus the mesh's own position.x, and the
  // displacement lands in mesh-local space. Squash is applied in
  // coverInner space (per-mesh offset / Y-scale captured at bind
  // time from the relative matrix), which is what the group
  // scale used to do to every vertex.
  // ================= V14: GPU arc-length curl =================
  // (DS adversarial review + reconcile, 2026-12-06:
  // ds-review-2026-12-06-card-curl-integration-reconcile.md; the
  // p=0.5 real-stack falsification gate passed all six checks --
  // card-curl-gate/REPORT.md.) The v13 sine bend field is replaced
  // by the proof's arc-length curl: a flat run, a circular roll of
  // radius R through Phi radians, then a straight tail along the
  // roll's exit tangent. Every cover sheet is mapped in
  // coverInner space: per vertex, (s, h) come from the matrix path
  // (the object -> coverInner affine captured at bind; its z
  // translation is split into a static ancestor part plus the
  // mesh's LIVE position.z, because applyStackLock rewrites
  // position.z per frame and a bind-time capture would go stale
  // the same frame -- the reconcile's mandatory matrix path).
  // Layers offset along the analytic normal P + h*n -- never a
  // shared-(a,R,Phi) z-shift, whose inter-layer arc slip is
  // dh*phi (6.44 at the full stack). Order: stack lock (z) ->
  // curl (x-z) -> squash (y); the squash scalar's cand() is
  // recomputed on the curl mapping. Zero buffer uploads: the
  // whole field is shared uniforms + per-material constants.
  // Degradation ladder (DS 4.3), URL params, all defaulting to
  // the full treatment:
  //   ?curlseg=30   liner segments 120 -> 30 (geometry, at build)
  //   ?curlband=0   sheen / shadow band off (fragment cost)
  //   ?curlnm=0     art normalMaps parked (scale 0) while curled
  //   ?curllow=1    RETIRED in v15 (no solution in the edge-curl family)
  //   ?curl=0       whole-curl fallback: v13 sine bend, verbatim
  var QP = new URLSearchParams(location.search);
  var CURL_ON = QP.get('curl') !== '0';
  var CURL_BAND = QP.get('curlband') !== '0';
  var CURL_SEG = QP.get('curlseg') === '30' ? 30 : 120;
  var CURL_NM_OFF = QP.get('curlnm') === '0';
  var CURL_LOW = QP.get('curllow') === '1';
  var CURL_ZREF = 0.05;   // neutral surface: stack-lock mid-plane
  var cardU = { uBendA: { value: 0 }, uSquashY: { value: 1 },
    uCurlEnv: { value: 0 }, uCurlA: { value: 7.15 },
    uCurlR: { value: 2.4 }, uCurlPhi: { value: 0 },
    uCurlArc: { value: 0 }, uCurlOn: { value: CURL_ON ? 1 : 0 },
    uCurlBand: { value: CURL_BAND ? 1 : 0 } };
  var bendACur = 0;
  var bendBindCount = 0;
  // Per-material live-z uniforms: applyStackLock writes
  // mesh.position.z every frame; each patched material carries a
  // uniform OBJECT whose value updateCardUniforms refreshes from
  // its mesh, so the shader always reads the current stack-locked
  // height. Entries for disposed materials are harmless (a float
  // write to an orphaned object).
  var liveZRegistry = [];
  // The arc-length map, shared by every patched vertex shader.
  // Takes a coverInner-space point, returns vec4(mapped, psi).
  var CURL_GLSL_FN =
    'vec4 curlMap(vec3 cpos){\n' +
    '  float cs = cpos.x + 3.75;\n' +
    '  float ch = cpos.z - 0.05;\n' +
    '  float cx; float cz; float psi;\n' +
    '  if (cs <= uCurlA){ cx = cs; cz = 0.0; psi = 0.0; }\n' +
    '  else if (cs <= uCurlA + uCurlArc){\n' +
    '    float ph = (cs - uCurlA) / uCurlR;\n' +
    '    cx = uCurlA + uCurlR * sin(ph);\n' +
    '    cz = -uCurlR * (1.0 - cos(ph)); psi = ph;\n' +
    '  } else {\n' +
    '    float t = cs - uCurlA - uCurlArc;\n' +
    '    cx = uCurlA + uCurlR * sin(uCurlPhi) + t * cos(uCurlPhi);\n' +
    '    cz = -uCurlR * (1.0 - cos(uCurlPhi)) - t * sin(uCurlPhi);\n' +
    '    psi = uCurlPhi;\n' +
    '  }\n' +
    '  return vec4(cx - 3.75 + ch * sin(psi), cpos.y,\n' +
    '              0.05 + cz + ch * cos(psi), psi);\n' +
    '}\n';
  function cardPatchMaterial(mat, mesh, squashOnly){
    if (!mat || mat.userData.__v14a) return;
    mat.userData.__v14a = 1;
    bendBindCount++;
    coverInner.updateMatrixWorld(true);
    var rel = new THREE.Matrix4().multiplyMatrices(
      new THREE.Matrix4().copy(coverInner.matrixWorld).invert(),
      mesh.matrixWorld);
    var e = rel.elements;
    var scaleY = Math.sqrt(e[1] * e[1] + e[5] * e[5] + e[9] * e[9]) || 1;
    var offY = e[13];
    var offX = mesh.position.x;
    // coverInner-space affine, decomposed: the cover chain is
    // axis-aligned by construction (the gate's rotDev check), so
    // the map is scale + translate. The z translation splits into
    // the static ancestor part (ciT.z) and the mesh's own
    // position.z, which rides uLiveZ live; the bind-time
    // subtraction cancels whatever stack compression the bind
    // happened to land in.
    var ciS = new THREE.Vector3(e[0], e[5], e[10]);
    var ciT = new THREE.Vector3(e[12], e[13], e[14] - mesh.position.z);
    var liveZ = { value: mesh.position.z };
    liveZRegistry.push({ u: liveZ, o: mesh });
    // Same renorm rule the CPU bend used: only segmented planes
    // with a standard material got fresh normals; everything else
    // (extrude / shape / basic) kept its authored normals. The GPU
    // version substitutes the analytic field normal (derivative of
    // the same field), per DS section 3.5.
    // V13: a material may force the analytic normal via
    // userData.forceRenorm -- the board's cap material does. The
    // board is an extrude (excluded by the type rule above), but
    // its caps are flat +z faces whose correct field normal IS the
    // field derivative, and its contour is now densified so the
    // caps carry real curl vertices (see roundedRectDense).
    // V14: the substituted normal is the curl normal
    // (sin psi, 0, cos psi), un-scaled back into object space.
    var renorm = !squashOnly && !!mat.isMeshStandardMaterial
      && (!!mesh.geometry && mesh.geometry.type === 'PlaneGeometry'
        || !!mat.userData.forceRenorm);
    // Sheen / shadow band (proof口径, DS 3.2): only art layers +
    // the board front carry it, and its vCurlS is the SHARED
    // coverInner base s -- never a layer's own uv.x (trimmedPlaneGeo
    // crops/bleed-compresses uv per layer, so uv.x is not s).
    var band = !squashOnly && !!mat.userData.curlBand;
    var key = 'v14' + (squashOnly ? 'S' : 'B') + (renorm ? 'N' : '')
      + (band ? 'D' : '');
    mat.onBeforeCompile = function(shader){
      shader.uniforms.uBendA = cardU.uBendA;
      shader.uniforms.uSquashY = cardU.uSquashY;
      shader.uniforms.uCurlEnv = cardU.uCurlEnv;
      shader.uniforms.uCurlA = cardU.uCurlA;
      shader.uniforms.uCurlR = cardU.uCurlR;
      shader.uniforms.uCurlPhi = cardU.uCurlPhi;
      shader.uniforms.uCurlArc = cardU.uCurlArc;
      shader.uniforms.uCurlOn = cardU.uCurlOn;
      shader.uniforms.uCurlBand = cardU.uCurlBand;
      shader.uniforms.uBendOffX = { value: offX };
      shader.uniforms.uCoverOffY = { value: offY };
      shader.uniforms.uCoverScaleY = { value: scaleY };
      shader.uniforms.uCiS = { value: ciS };
      shader.uniforms.uCiT = { value: ciT };
      shader.uniforms.uLiveZ = liveZ;
      var vert = 'uniform float uBendA;\nuniform float uSquashY;\n' +
        'uniform float uCurlEnv;\nuniform float uCurlA;\n' +
        'uniform float uCurlR;\nuniform float uCurlPhi;\n' +
        'uniform float uCurlArc;\nuniform float uCurlOn;\n' +
        'uniform float uCurlBand;\n' +
        'uniform float uBendOffX;\nuniform float uCoverOffY;\n' +
        'uniform float uCoverScaleY;\n' +
        'uniform vec3 uCiS;\nuniform vec3 uCiT;\nuniform float uLiveZ;\n' +
        (band ? 'varying float vCurlS;\n' : '') +
        CURL_GLSL_FN + shader.vertexShader;
      if (renorm){
        vert = vert.replace('#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\n' +
          '{\n' +
          '  if (uCurlOn > 0.5){\n' +
          '    vec3 ncp = position * uCiS + vec3(uCiT.x, uCiT.y, uCiT.z + uLiveZ);\n' +
          '    float npsi = curlMap(ncp).w;\n' +
          '    objectNormal = normalize(vec3(sin(npsi), 0.0, cos(npsi)) / uCiS);\n' +
          '  } else {\n' +
          '    float nbu = clamp((position.x + uBendOffX + 3.75) / 7.5, 0.0, 1.0);\n' +
          '    float nbd = uBendA * cos(3.14159265 * pow(nbu, 1.12)) * 3.14159265 * 1.12 * pow(max(nbu, 0.0001), 0.12) / 7.5;\n' +
          '    objectNormal = normalize(vec3(-nbd, 0.0, 1.0));\n' +
          '  }\n' +
          '}\n');
      }
      var moveCode = '';
      if (!squashOnly){
        moveCode =
          '  if (uCurlOn > 0.5){\n' +
          '    vec3 cpos = transformed * uCiS + vec3(uCiT.x, uCiT.y, uCiT.z + uLiveZ);\n' +
          '    vec3 cc = curlMap(cpos).xyz;\n' +
          (band ? '    vCurlS = cpos.x + 3.75;\n' : '') +
          '    transformed = (cc - vec3(uCiT.x, uCiT.y, uCiT.z + uLiveZ)) / uCiS;\n' +
          '  } else {\n' +
          '    float cbu = clamp((transformed.x + uBendOffX + 3.75) / 7.5, 0.0, 1.0);\n' +
          '    float cbs = sin(3.14159265 * pow(cbu, 1.12));\n' +
          (band ? '    vCurlS = transformed.x + uBendOffX + 3.75;\n' : '') +
          '    transformed.x -= uBendA * 0.10 * cbs * cbu;\n' +
          '    transformed.z += uBendA * cbs;\n' +
          '  }\n';
      }
      vert = vert.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n' +
        '{\n' + moveCode +
        '  float ccy = transformed.y * uCoverScaleY + uCoverOffY;\n' +
        '  transformed.y = (ccy * uSquashY - uCoverOffY) / uCoverScaleY;\n' +
        '}\n');
      shader.vertexShader = vert;
      if (band){
        // Proof's band, production口径: a gaussian shadow just
        // ahead of the curl front (s = a - 0.42, width 0.34) and a
        // sin^2 sheen across the roll, both scaled by the envelope
        // so both rest poses are bit-identical. Strength 1.0 (the
        // proof's front-face value) for art and board alike.
        var frag = 'varying float vCurlS;\n' +
          'uniform float uCurlA;\nuniform float uCurlArc;\n' +
          'uniform float uCurlEnv;\nuniform float uCurlBand;\n' +
          'uniform float uCurlOn;\n' + shader.fragmentShader;
        frag = frag.replace('#include <map_fragment>',
          '#include <map_fragment>\n' +
          '{\n' +
          '  float cbD = (vCurlS - (uCurlA - 0.42)) / 0.34;\n' +
          '  float cbShadow = exp(-cbD * cbD);\n' +
          '  float cbT = clamp((vCurlS - uCurlA) / max(uCurlArc, 0.001), 0.0, 1.0);\n' +
          '  float cbSheen = sin(3.14159 * cbT);\n' +
          '  float cbK = uCurlOn * uCurlBand * uCurlEnv;\n' +
          '  diffuseColor.rgb *= (1.0 - 0.20 * cbK * cbShadow);\n' +
          '  diffuseColor.rgb *= (1.0 + 0.10 * cbK * cbSheen * cbSheen);\n' +
          '}\n');
        shader.fragmentShader = frag;
      }
    };
    mat.customProgramCacheKey = function(){ return key; };
  }
  function bindBendMaterials(){
    coverInner.updateMatrixWorld(true);
    coverInner.traverse(function(o){
      if (o.isMesh && o.material){
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(function(m){
          cardPatchMaterial(m, o, false);
        });
      } else if (o.isPoints && o.material && o.material.isPointsMaterial){
        // the star-burst points were never bent by the CPU code
        // (Points are not meshes), but the group scale squashed
        // them -- squash only.
        cardPatchMaterial(o.material, o, true);
      }
    });
    window.__bendCount = bendBindCount;
  }

  // ---- baked paper / foil textures (shared with cover) ----
  var boardPaper = loadTex('cover-assets/board-paper.png', true, 'base', 'std', null, 'board');
  boardPaper.wrapS = boardPaper.wrapT = THREE.RepeatWrapping;
  boardPaper.repeat.set(0.30, 0.30);
  var skyTex = loadTex('cover-assets/skybg.png', true, 'base');
  skyTex.repeat.set(1/6.5, 1/11.4);
  skyTex.offset.set(0.5, 0.5);

  // ================= COVER (approved scene, unchanged) =================
  function archPath(p){
    p.moveTo(-3.25, -5.7);
    p.lineTo(3.25, -5.7);
    p.lineTo(3.25, 2.45);
    p.absarc(0, 2.45, 3.25, 0, Math.PI, false);
    p.lineTo(-3.25, -5.7);
    return p;
  }
  // V13: densified outline variant, used ONLY for the board
  // shape's OUTER contour (the arch hole keeps the plain
  // archPath -- its walls are part of the approved still and
  // the cap fan draws its bend vertices from the outer
  // contour). The extrude's caps are earcut fans over the
  // contour: with the plain outline the straight runs
  // contribute only their endpoints, so mid-flip the board's
  // caps had almost no vertices for the bend field to curve
  // -- the frame swung as a rigid slab while the art planes
  // inside it curled (the "thick board" in Miller's
  // captures). Inserting collinear points every ~0.34 units
  // along every straight run leaves the silhouette, UVs and
  // authored normals bit-identical at rest (collinear points
  // sample the same texture line and carry the same normals),
  // but gives the caps and walls a vertex every third of a
  // unit along the bend's travel. Measured: front-cap
  // vertices 3540 -> 5568, bottom-band mid-span vertices
  // 0 -> 92 (both-dense test geometry; the shipped
  // outer-only variant keeps the same outer-run density).
  function segLine(p, x0, y0, x1, y1, step){
    var n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (var i = 1; i <= n; i++)
      p.lineTo(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n);
  }
  function roundedRectDense(p, w, h, r){
    var x = -w / 2, y = -h / 2;
    p.moveTo(x + r, y);
    segLine(p, x + r, y, x + w - r, y, 0.34);
    p.quadraticCurveTo(x + w, y, x + w, y + r);
    segLine(p, x + w, y + r, x + w, y + h - r, 0.34);
    p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    segLine(p, x + w - r, y + h, x + r, y + h, 0.34);
    p.quadraticCurveTo(x, y + h, x, y + h - r);
    segLine(p, x, y + h - r, x, y + r, 0.34);
    p.quadraticCurveTo(x, y, x + r, y);
    return p;
  }
  // Back plate: the board's own silhouette (rounded rect
  // 7.5x12.9). The oversized rectangle this replaces showed
  // around the board as a hard dark frame; window coverage
  // at tilt is carried by the layers' mirrored bleed, and
  // the window area sits well inside this silhouette.
  // SAMPLE FIX (round 7): the back plate is a SEGMENTED plane with
  // an alpha silhouette, not a ShapeGeometry. Earcut fans have
  // almost no interior vertices, so the bend field could not curve
  // the plate: mid-flip it stayed a near-flat slab while the layer
  // stack curved away from it -- the detached board floating right
  // in Miller's screenshot. As a 30x44 plane it takes the exact
  // bend field of the layers. The clone's UV transform reproduces
  // the shape-geometry sampling of skyTex (u = x/6.5 + 0.5,
  // v = y/11.4 + 0.5).
  var backSkyTex = skyTex.clone();
  backSkyTex.repeat.set(7.5 / 6.5, 12.9 / 11.4);
  backSkyTex.offset.set(0.5 - 3.75 / 6.5, 0.5 - 6.45 / 11.4);
  backSkyTex.needsUpdate = true;
  var backAlphaTex = (function(){
    var c = document.createElement('canvas'); c.width = 300; c.height = 516;
    var g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 300, 516);
    g.fillStyle = '#fff';
    var r = 22; // 0.55 units at 40 px/unit, inset 2px against bleed
    g.beginPath();
    g.moveTo(r, 2); g.lineTo(300 - r, 2); g.arcTo(300, 2, 300, 2 + r, r);
    g.lineTo(300, 514 - r); g.arcTo(300, 514, 300 - r, 514, r);
    g.lineTo(r, 514); g.arcTo(0, 514, 0, 514 - r, r);
    g.lineTo(0, 2 + r); g.arcTo(0, 2, r, 2, r);
    g.closePath(); g.fill();
    return new THREE.CanvasTexture(c);
  })();
  var back = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 12.9, 30, 44),
    new THREE.MeshStandardMaterial({
    map: backSkyTex, bumpMap: backSkyTex, bumpScale: 0.15, roughness: 1.0, metalness: 0,
    alphaMap: backAlphaTex, alphaTest: 0.5 }));
  back.position.z = -0.12;   // SAMPLE: board stack thinned (was -0.35)
  coverInner.add(back);
  // V13: warm paper rim for the back plate, as a SEPARATE
  // overlay sheet whose opacity is driven by hinge progress
  // (see updateCardUniforms). The plate is the rearmost sheet
  // of the cover stack; mid-flip, perspective parallax lets
  // its silhouette spill a few tenths of a unit past the
  // board's on the far side, and what spills is the night-sky
  // texture -- the near-black blue band along the slab's edge
  // and under its bottom in Miller's captures. A real sheet's
  // spill would be its paper edge. The obvious fix -- paint
  // the warm rim into the plate's own texture -- is NOT
  // still-safe: rest-state sight lines through the arch reach
  // plate insets of ~0.15-0.28 (measured: the window-edge
  // band changes colour the moment any rim is baked in), so
  // the approved closed still would grow a warm frame inside
  // the window. Hence the overlay: a twin of the plate 0.01
  // in front of it, textured (in plate space, same sky
  // sampling the clone's repeat/offset produced:
  // u = x/6.5 + 0.5, v = y/11.4 + 0.5) with the sky in an
  // outer ring only -- warm paper bands over it, alpha 1 in
  // the ring, 0 inside inset 0.30 -- and transparent as a
  // material, opacity 0 at both rest poses and 1 mid-swing.
  // The base plate keeps its v12 texture untouched.
  var rimPlateMat = new THREE.MeshStandardMaterial({
    map: (function(){
      var pc = document.createElement('canvas'); pc.width = pc.height = 1;
      var pt = new THREE.CanvasTexture(pc); return pt;
    })(),
    transparent: true, opacity: 0, roughness: 1.0, metalness: 0,
    alphaMap: backAlphaTex, alphaTest: 0.5, depthWrite: false });
  var rimPlate = new THREE.Mesh(back.geometry, rimPlateMat);
  rimPlate.position.z = -0.11;
  rimPlate.renderOrder = 1;
  coverInner.add(rimPlate);
  // The spill is visible from BOTH faces of the plate across
  // the swing (front-face sliver in the first half, back face
  // once the cover passes vertical), so the rim flies on both
  // sides: a BackSide twin 0.01 behind the plate, sharing the
  // texture and the opacity drive. Each is occluded by the
  // opaque plate from the other side.
  var rimPlateBackMat = rimPlateMat.clone();
  rimPlateBackMat.side = THREE.BackSide;
  var rimPlateBack = new THREE.Mesh(back.geometry, rimPlateBackMat);
  rimPlateBack.position.z = -0.13;
  rimPlateBack.renderOrder = 1;
  coverInner.add(rimPlateBack);
  (function(){
    var rimDone = false;
    function buildBackRim(){
      if (rimDone) return;
      var img = skyTex.image;
      if (!img || !img.width || !img.height) return;
      rimDone = true;
      var W2 = 750, H2 = 1290, PXU = 100;   // 100 px per plate unit
      var c = document.createElement('canvas'); c.width = W2; c.height = H2;
      var g = c.getContext('2d');
      function rimRect(d){
        // appends one rounded-rect subpath (inset d units) to
        // the current path; caller owns beginPath
        var x0 = d * PXU, y0 = d * PXU, x1 = W2 - d * PXU, y1 = H2 - d * PXU;
        var r = Math.max(2, (0.55 - d) * PXU);
        g.moveTo(x0 + r, y0);
        g.lineTo(x1 - r, y0); g.arcTo(x1, y0, x1, y0 + r, r);
        g.lineTo(x1, y1 - r); g.arcTo(x1, y1, x1 - r, y1, r);
        g.lineTo(x0 + r, y1); g.arcTo(x0, y1, x0, y1 - r, r);
        g.lineTo(x0, y0 + r); g.arcTo(x0, y0, x0 + r, y0, r);
        g.closePath();
      }
      // sky, clipped to the rim ring (outside inset 0.30)
      g.save();
      g.beginPath();
      g.rect(0, 0, W2, H2);
      rimRect(0.30);
      g.clip('evenodd');
      g.drawImage(img, 0.5 / 7.5 * W2, 0.75 / 12.9 * H2,
        6.5 / 7.5 * W2, 11.4 / 12.9 * H2);
      // warm paper bands over the sky, strongest at the edge
      var bands = [[0.00, 0.08, 0.97], [0.08, 0.15, 0.55],
                   [0.15, 0.22, 0.22], [0.22, 0.30, 0.08]];
      for (var bi = 0; bi < bands.length; bi++){
        g.beginPath();
        rimRect(bands[bi][0]);
        rimRect(bands[bi][1]);
        g.fillStyle = 'rgb(216,199,164)';
        g.globalAlpha = bands[bi][2];
        g.fill('evenodd');
      }
      g.restore();
      g.globalAlpha = 1;
      var t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      rimPlateMat.map = t;
      rimPlateMat.needsUpdate = true;
      rimPlateBackMat.map = t;
      rimPlateBackMat.needsUpdate = true;
    }
    loadTex('cover-assets/skybg.png', true, 'base', 'std', buildBackRim);
  })();
  function roundedRect(p, w, h, r){
    var x=-w/2, y=-h/2;
    p.moveTo(x+r, y);
    p.lineTo(x+w-r, y); p.quadraticCurveTo(x+w, y, x+w, y+r);
    p.lineTo(x+w, y+h-r); p.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
    p.lineTo(x+r, y+h); p.quadraticCurveTo(x, y+h, x, y+h-r);
    p.lineTo(x, y+r); p.quadraticCurveTo(x, y, x+r, y);
    return p;
  }
  // Depth mask in front of every cover layer (z=1.45, just ahead
  // of l4 at 1.35): its hole is the ARCH, so containment lives in
  // the cover's own rigid group -- tilt and hinge move mask,
  // layers and frame together, and no viewing angle can parallax
  // art past the window (the failure of texture-space clipping).
  // SAMPLE FIX (round 7): the mask is a SEGMENTED plane with the
  // arch cut by an alpha texture, for the same reason as the back
  // plate: the ShapeGeometry version had almost no vertices near
  // the arch, so mid-flip its surface chorded behind the bending
  // layers and art leaked past the window. Depth-only behaviour:
  // fragments inside the arch are discarded, depth is written
  // everywhere else.
  // SAMPLE FIX (round 8): the plane was 30x30 units -- four times
  // the card. Mid-flip that invisible depth board swept across the
  // whole frame and depth-occluded strips of the letter and left
  // pages (Miller's 2026-12-04 recording: letter text clipped by
  // an invisible vertical bar; background gaps opening between
  // the pages). Everything the mask exists to contain lives
  // the mask only needs to cover what the layers can spill past
  // the board silhouette -- and they do spill: l1 is a full
  // rectangular painting and l2b rides +2.05 high, so their edges
  // reach a few tenths of a unit past the card on every side
  // (round-8's first attempt at exactly 7.5x12.9 let that spill
  // show around the closed card; old-vs-new closed-still diff
  // 10.4% of pixels against a 0.55% same-engine baseline). The
  // mask is now 10x15 -- card plus ~1.1 units of margin, still
  // one third the old span in each dimension, so the board it
  // sweeps through the frame mid-flip is a fraction of the old
  // one and no longer reaches the letter page. Inside the card
  // rectangle its alpha pattern is unchanged. The arch is
  // rasterised on a 512x768 canvas (51.2 px per unit, up from
  // the old ~34), and 40x56 segments keep the bend-field
  // sampling denser than the old 48x48 spread over 30 units.
  var maskAlphaTex = (function(){
    var c = document.createElement('canvas'); c.width = 512; c.height = 768;
    var g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 768);
    g.fillStyle = '#000';
    var MSX = 512 / 10, MSY = 768 / 13.4;
    function MX(u){ return 256 + u * MSX; }
    function MY(u){ return 384 - u * MSY; }
    g.beginPath();
    g.moveTo(MX(-3.25), MY(-5.7));
    g.lineTo(MX(3.25), MY(-5.7));
    g.lineTo(MX(3.25), MY(2.45));
    g.arc(MX(0), MY(2.45), 3.25 * MSX, 0, Math.PI, true);
    g.lineTo(MX(-3.25), MY(-5.7));
    g.closePath(); g.fill();
    return new THREE.CanvasTexture(c);
  })();
  // SAMPLE FIX (round 10): the mask plane is 10x13.4, not 10x15.
  // The round-9 clamp pulled every art layer inside the card
  // silhouette (+-6.44), so the mask's guard margin no longer
  // needs the old +-1.05 in Y -- and the oversized plane had
  // become a defect of its own: its depth-only footprint extends
  // +-7.5 in Y, so mid-flip it depth-eats a strip of floor /
  // backdrop past the card's top and bottom edges (measured this
  // round: the entire residual band overshoot after the squash).
  // At 13.4 its edge sits 0.22 past the board silhouette, inside
  // the squash loop's candidate set; the arch is rasterised in
  // the same unit space (MSY above), so the window is unchanged.
  var mask = new THREE.Mesh(new THREE.PlaneGeometry(10, 13.4, 40, 50),
    new THREE.MeshBasicMaterial({ colorWrite:false, depthWrite:true, side: THREE.DoubleSide,
      alphaMap: maskAlphaTex, alphaTest: 0.5 }));
  mask.position.z = 1.45;
  coverInner.add(mask);

  // ================= V15: the board, S construction =================
  // The extruded board retires (diagnosis D2). Its earcut cap
  // fans triangulate the arch hole from the plain archPath, so
  // cap chords run 2-3 units across the opening; at the roll
  // radius a 2-unit chord sags L^2/(8R) = 0.40 off the curl
  // field -- ~60x the art planes' 0.006 -- and mid-flip the cap
  // cut across the roll and stood beside the page as the
  // free-standing brown slab in Miller's recording. The stack
  // lock cannot fix a face-internal chord error. The S
  // construction rebuilds the board from parts that all share
  // the art planes' field density, so the worst inter-layer
  // chord error drops to <= 0.013:
  //   * front / back planes (7.5x12.9, 30x44 segments) at the
  //     retired extrude's cap heights z = 1.67 / 1.49, with an
  //     alpha silhouette (rounded rect minus the arch -- the
  //     arch is a real hole through BOTH planes), alphaTest
  //     cutout, opaque, depth-writing;
  //   * an outer side-wall band along the densified outline
  //     (step 0.34; sagitta 0.023 at R = 0.62) joining the caps;
  //   * an arch tunnel band along the arch outline
  //     (curveSegments 48), normals facing into the opening.
  // The baked front-face texture set (bakeBoardFront) lands on
  // both planes, as the single-material extrude fed both caps;
  // the bands wear the board paper grain. The parts ride as
  // one rigid body under the stack lock -- see COVER_LIFTS.
  var boardAlphaTex = (function(){
    var c = document.createElement('canvas'); c.width = 512; c.height = 880;
    var g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 880);
    g.fillStyle = '#fff';
    var r = 37; // 0.55 units at ~68 px/unit, inset 2px against bleed
    g.beginPath();
    g.moveTo(r, 2); g.lineTo(512 - r, 2); g.arcTo(512, 2, 512, 2 + r, r);
    g.lineTo(512, 878 - r); g.arcTo(512, 878, 512 - r, 878, r);
    g.lineTo(r, 878); g.arcTo(0, 878, 0, 878 - r, r);
    g.lineTo(0, 2 + r); g.arcTo(0, 2, r, 2, r);
    g.closePath(); g.fill();
    // the arch window cut black, in the depth mask's unit mapping
    var MSX = 512 / 7.5, MSY = 880 / 12.9;
    function MX(u){ return 256 + u * MSX; }
    function MY(u){ return 440 - u * MSY; }
    g.fillStyle = '#000';
    g.beginPath();
    g.moveTo(MX(-3.25), MY(-5.7));
    g.lineTo(MX(3.25), MY(-5.7));
    g.lineTo(MX(3.25), MY(2.45));
    g.arc(MX(0), MY(2.45), 3.25 * MSX, 0, Math.PI, true);
    g.lineTo(MX(-3.25), MY(-5.7));
    g.closePath(); g.fill();
    return new THREE.CanvasTexture(c);
  })();
  function boardPaperPlaneTex(){
    // boardPaper is sampled in shape coordinates (repeat
    // 0.30); a plane's uv already spans 0..1 across the sheet,
    // so the clone re-expresses the identical sampling in
    // plane space (the backSkyTex trick, with the plane
    // transform). bakeBoardFront replaces these on load.
    var t = boardPaper.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(7.5 * 0.30, 12.9 * 0.30);
    t.offset.set(-3.75 * 0.30, -6.45 * 0.30);
    t.needsUpdate = true;
    return t;
  }
  var boardFrontMat = new THREE.MeshStandardMaterial({
    map: boardPaperPlaneTex(), bumpMap: boardPaperPlaneTex(), bumpScale: 0.35,
    roughness: 0.94, metalness: 0,
    alphaMap: boardAlphaTex, alphaTest: 0.5,
    transparent: false, depthWrite: true });
  boardFrontMat.userData.forceRenorm = true;
  boardFrontMat.userData.curlBand = true;   // board front carries the sheen/shadow band (DS 3.2)
  var boardFront = new THREE.Mesh(
    new THREE.PlaneGeometry(7.5, 12.9, 30, 44), boardFrontMat);
  boardFront.position.z = 1.67;   // the retired extrude's front cap height
  coverInner.add(boardFront);
  var boardBackMat = boardFrontMat.clone();
  boardBackMat.side = THREE.BackSide;
  boardBackMat.needsUpdate = true;
  var boardBack = new THREE.Mesh(boardFront.geometry, boardBackMat);
  boardBack.position.z = 1.49;   // the retired extrude's back cap height
  coverInner.add(boardBack);
  function contourPoints(path, divisions){
    var pts = path.getPoints(divisions).map(function(v){ return [v.x, v.y]; });
    if (pts.length > 1){
      var f = pts[0], l = pts[pts.length - 1];
      if (Math.hypot(l[0] - f[0], l[1] - f[1]) < 1e-6) pts.pop();
    }
    return pts;
  }
  // Ribbon spanning z = -half..+half around a closed contour;
  // the mesh rides at z = 1.58 so its faces land exactly on
  // the two cap planes. flip = false: normals face away from
  // the contour's interior (the outer wall). flip = true:
  // normals face into the opening (the arch tunnel).
  function bandGeometry(points, half, flip){
    var n = points.length, pos = [], uvA = [], idx = [], cum = [0];
    for (var i = 1; i <= n; i++){
      var p0 = points[i - 1], p1 = points[i % n];
      cum.push(cum[i - 1] + Math.hypot(p1[0] - p0[0], p1[1] - p0[1]));
    }
    for (var j = 0; j < n; j++){
      pos.push(points[j][0], points[j][1], -half,
               points[j][0], points[j][1], half);
      uvA.push(cum[j], 0, cum[j], 0.18);
    }
    for (var k = 0; k < n; k++){
      var k2 = (k + 1) % n, A = 2 * k, B = 2 * k + 1, A2 = 2 * k2, B2 = 2 * k2 + 1;
      if (!flip) idx.push(A, A2, B, A2, B2, B);
      else idx.push(A, B, A2, A2, B, B2);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvA, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  var boardWallMat = new THREE.MeshStandardMaterial({
    map: boardPaper, bumpMap: boardPaper, bumpScale: 0.35,
    roughness: 0.94, metalness: 0 });
  var boardWall = new THREE.Mesh(
    bandGeometry(contourPoints(
      roundedRectDense(new THREE.Shape(), 7.5, 12.9, 0.55), 12), 0.09, false),
    boardWallMat);
  boardWall.position.z = 1.58;
  coverInner.add(boardWall);
  var boardTunnelMat = boardWallMat.clone();
  boardTunnelMat.side = THREE.DoubleSide;   // the extrude's tunnel was watertight; no see-through slit at the rim
  boardTunnelMat.needsUpdate = true;
  var boardTunnel = new THREE.Mesh(
    bandGeometry(contourPoints(archPath(new THREE.Path()), 48), 0.09, true),
    boardTunnelMat);
  boardTunnel.position.z = 1.58;
  coverInner.add(boardTunnel);
  function roundedRectPoints(w, h, r, seed){
    var hw = w/2, hh = h/2;
    var arcs = [
      [ hw-r,  hh-r, 0], [-(hw-r),  hh-r, Math.PI/2],
      [-(hw-r), -(hh-r), Math.PI], [ hw-r, -(hh-r), Math.PI*1.5]
    ];
    var raw = [];
    for (var k = 0; k < 4; k++){
      var a = arcs[k], steps = 14, i, j;
      for (i = 0; i <= steps; i++){
        var t = a[2] + (i/steps) * Math.PI/2;
        raw.push([a[0] + r*Math.cos(t), a[1] + r*Math.sin(t)]);
      }
      var na = arcs[(k+1)%4];
      var ex = na[0] + r*Math.cos(na[2]), ey = na[1] + r*Math.sin(na[2]);
      var sx = raw[raw.length-1][0], sy = raw[raw.length-1][1], es = 22;
      for (j = 1; j < es; j++) raw.push([sx + (ex-sx)*j/es, sy + (ey-sy)*j/es]);
    }
    var p1 = seed*1.7, p2 = seed*3.1+1.3, p3 = seed*5.3+2.1, pts = [];
    for (var m = 0; m < raw.length; m++){
      var ph = m/raw.length * Math.PI*2;
      var nse = 0.013*Math.sin(3*ph+p1) + 0.009*Math.sin(7*ph+p2) + 0.005*Math.sin(13*ph+p3);
      var px = raw[m][0], py = raw[m][1], len = Math.hypot(px, py) || 1;
      pts.push(new THREE.Vector2(px + px/len*nse, py + py/len*nse));
    }
    return pts;
  }
  var foilTex = loadTex('cover-assets/gold-foil.png', true, 'base');
  foilTex.wrapS = foilTex.wrapT = THREE.RepeatWrapping;
  foilTex.repeat.set(0.45, 0.45);
  foilTex.offset.set(0.5, 0.5);
  var agingTex = loadTex('cover-assets/frame-aging.png', true, 'base', 'flat');
  // V11-A: the gold rule and the aging overlay are no longer
  // meshes. The rule was a metal ShapeGeometry ring whose normals
  // the CPU bend never recomputed (renorm was plane-only), so at
  // tilt its highlights slid off -- H1, one of the two surviving
  // explanations for Miller's vanishing gold line; as a separate
  // surface it also rode the squash's non-uniform group scale.
  // Both are baked into the board's own front texture set: the
  // ring is drawn into the board's map at its exact authored
  // outline, with matching roughness / metalness maps (paper
  // 0.94 / 0, ring 0.55 / 0.62 -- the old rule's own values) so
  // it still reads as foil under the lights, on the same
  // geometry, under the same GPU bend/squash as everything else.
  // The 4 art layers are NOT baked (V11-A correction B): their
  // z-stepped parallax is the approved paper-cut depth.
  var boardFrontDone = false;
  function bakeBoardFront(){
    if (boardFrontDone) return;
    if (!boardPaper.image || !foilTex.image || !agingTex.image) return;
    boardFrontDone = true;
    var BW = 1000, BH = 1720, SX = BW / 7.5, SY = BH / 12.9;
    function px(x){ return (x + 3.75) * SX; }
    function py(y){ return (6.45 - y) * SY; }
    function ringPath(g){
      var outer = roundedRectPoints(7.06, 12.46, 0.45, 1);
      var inner = roundedRectPoints(6.90, 12.30, 0.40, 2);
      g.beginPath();
      outer.forEach(function(p, i){
        if (i) g.lineTo(px(p.x), py(p.y)); else g.moveTo(px(p.x), py(p.y)); });
      g.closePath();
      inner.forEach(function(p, i){
        if (i) g.lineTo(px(p.x), py(p.y)); else g.moveTo(px(p.x), py(p.y)); });
      g.closePath();
    }
    function tilePattern(img, tile){
      var tc = document.createElement('canvas');
      tc.width = tc.height = Math.max(2, Math.round(tile));
      tc.getContext('2d').drawImage(img, 0, 0, tc.width, tc.height);
      return tc;
    }
    // colour: paper tiles (repeat 0.30, as the board sampled
    // them), the foil ring (repeat 0.45, as the rule sampled it),
    // then the aging wash over the whole face.
    var c = document.createElement('canvas'); c.width = BW; c.height = BH;
    var g = c.getContext('2d');
    g.fillStyle = g.createPattern(tilePattern(boardPaper.image, SX / 0.30), 'repeat');
    g.fillRect(0, 0, BW, BH);
    g.fillStyle = g.createPattern(tilePattern(foilTex.image, SX / 0.45), 'repeat');
    ringPath(g);
    g.fill('evenodd');
    g.drawImage(agingTex.image, 0, 0, BW, BH);
    // scalar maps: paper values everywhere, foil values in ring
    function scalarCanvas(paperV, ringV){
      var sc = document.createElement('canvas'); sc.width = BW; sc.height = BH;
      var sg = sc.getContext('2d');
      sg.fillStyle = 'rgb(' + paperV + ',' + paperV + ',' + paperV + ')';
      sg.fillRect(0, 0, BW, BH);
      ringPath(sg);
      sg.fillStyle = 'rgb(' + ringV + ',' + ringV + ',' + ringV + ')';
      sg.fill('evenodd');
      return sc;
    }
    function bt(cv, srgb){
      var t = new THREE.CanvasTexture(cv);
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.repeat.set(1 / 7.5, 1 / 12.9);
      t.offset.set(0.5, 0.5);
      t.anisotropy = 8;
      return t;
    }
    // V15: the baked face lands on the S board's two cap
    // planes. bt() stamps the extrude's shape-coordinate
    // transform (repeat 1/7.5, 1/12.9, offset 0.5); a plane's
    // uv spans the face 0..1 and the canvases above are drawn
    // in face space, so the transform is reset to identity.
    // Both planes share the set, as the single-material
    // extrude fed both caps from one material.
    var bMap = bt(c, true), bRough = bt(scalarCanvas(240, 140), false),
        bMetal = bt(scalarCanvas(0, 158), false);
    [bMap, bRough, bMetal].forEach(function(t){
      t.repeat.set(1, 1); t.offset.set(0, 0);
    });
    [boardFrontMat, boardBackMat].forEach(function(m){
      m.map = bMap; m.roughnessMap = bRough; m.metalnessMap = bMetal;
      m.roughness = 1.0; m.metalness = 1.0;
      m.needsUpdate = true;
    });
    preheatPass();   // compile the board's new program off-screen
  }
  loadTex('cover-assets/board-paper.png', true, 'base', 'std', bakeBoardFront, 'board');
  loadTex('cover-assets/gold-foil.png', true, 'base', 'std', bakeBoardFront);
  loadTex('cover-assets/frame-aging.png', true, 'base', 'flat', bakeBoardFront);

  // ---- cover layers: 5 selectable covers (cv 1-5, default 1) ----
  // Layer layout per cover mirrors cover-gallery.html; light points come
  // from cover-assets/glows.js (window.COVER_GLOWS), grouped on the l3
  // layer transform exactly as in the gallery.
  var COVERS = {
    1: { label: '村庄雪夜', dir: 'cover-assets/', fx: true, layers: [
      { n:'l1', x: 0.00, y:-0.50, z:0.00, s:1.00, shadow:false },
      { n:'l2b', x: 0.00, y: 2.05, z:0.38, s:1.00, shadow:true  },
      { n:'l3', x:-1.20, y:-0.45, z:0.85, s:0.52, shadow:true  },
      { n:'l4', x: 0.00, y:-0.35, z:1.35, s:1.00, shadow:true  } ] },
    2: { label: '壁炉边的猫', dir: 'cover-assets/c2/', fx: false, layers: [
      { n:'l1', x: 0.00, y:-0.55, z:0.00, s:1.00, shadow:false },
      { n:'l2', x: 0.00, y: 0.54, z:0.38, s:0.72, shadow:true  },
      { n:'l3', x: 1.30, y:-0.35, z:0.85, s:0.50, shadow:true  },
      { n:'l4', x: 0.00, y:-0.35, z:1.35, s:1.00, shadow:true  } ] },
    3: { label: '雪山木屋', dir: 'cover-assets/c3/', fx: true, layers: [
      { n:'l1', x: 0.00, y:-0.50, z:0.00, s:1.00, shadow:false },
      { n:'l2', x:-0.30, y: 1.45, z:0.38, s:0.95, shadow:true  },
      { n:'l3', x: 1.35, y:-0.40, z:0.85, s:0.50, shadow:true  },
      { n:'l4', x: 0.00, y:-0.30, z:1.35, s:1.00, shadow:true  } ] },
    4: { label: '圣诞集市', dir: 'cover-assets/c4/', fx: true, layers: [
      { n:'l1', x: 0.00, y:-0.50, z:0.00, s:1.00, shadow:false },
      { n:'l2', x: 0.00, y: 1.30, z:0.38, s:1.00, shadow:true  },
      { n:'l3', x: 0.00, y:-1.10, z:0.85, s:0.90, shadow:true  },
      { n:'l4', x: 0.00, y:-0.35, z:1.35, s:1.00, shadow:true  } ] },
    5: { label: '驯鹿雪橇', dir: 'cover-assets/c5/', fx: true, layers: [
      { n:'l1', x: 0.00, y:-0.50, z:0.00, s:1.00, shadow:false },
      { n:'l2', x:-0.20, y:-0.42, z:0.38, s:1.00, shadow:true  },
      { n:'l3', x: 1.70, y:-0.80, z:0.85, s:0.50, shadow:true  },
      { n:'l4', x:-0.08, y:-1.00, z:1.35, s:0.94, shadow:true  } ] }
  };
  function normCv(v){ v = parseInt(v, 10); return (v >= 1 && v <= 5) ? v : 1; }
  function cvFromParams(names){
    var q = new URLSearchParams(location.search);
    for (var i = 0; i < names.length; i++){
      var raw = q.get(names[i]);
      if (!raw) continue;
      try {
        var s = raw.replace(/-/g, '+').replace(/_/g, '/');
        while (s.length % 4) s += '=';
        var o = JSON.parse(decodeURIComponent(escape(atob(s))));
        if (o && o.cv) return o.cv;
      } catch (e) { /* not a JSON param */ }
    }
    return q.get('cv');
  }
  var CUR_CV = normCv((CFG.cv || (CFG.data && CFG.data.cv)) || cvFromParams(['g']));
  window.__cover = CUR_CV;
  // Layer textures load un-clipped: containment is handled by
  // the arch depth mask above (a texture-space arch clip cannot
  // survive parallax -- at full tilt the sight-line offset across
  // the layer stack is ~20x any workable inset, and the clip only
  // ate holes into the window). The mask also covers the layer
  // planes' bottom edges (plane bottom ~-7.0 vs arch bottom
  // -5.7): nothing of a layer can show below the arch line.
  //
  // Perf pass: a cover switch now builds the new layer group OFF
  // stage and swaps it in atomically once every texture is ready.
  // The old cover stays fully drawn while the new one loads (no
  // layer-by-layer pop-in), and textures come from the shared
  // cache -- only geometries/materials are disposed, so switching
  // back to a recent cover is instant.
  // SAMPLE FIX (round 9): layer planes extend past the board
  // silhouette -- with bleed, cv1's l1 reaches +1.11 above and
  // -2.11 below the card, l4 -1.67 below, and every bleed layer
  // 0.93 out the sides (measured from TRIM + layout, see
  // card-load-perf-2026-12-05.md). Containment was the front
  // depth mask's job, but near the edge-on pose the mask
  // rasterises to a sliver and the overhang prints on the
  // backdrop -- Miller's 2026-12-05 slow-drag verdict (tips
  // poking past the card's top and bottom edges). The spill is
  // never legitimate card face -- the silhouette bounds the
  // physical card and the arch window sits well inside it -- so
  // clamp each layer geometry to the silhouette, a hair inside.
  // The bend field never writes y, and x-clamping only moves
  // bleed-margin vertices, so the swing's body is unchanged.
  var CARD_HX = 3.74, CARD_HY = 6.44;
  function clampToCard(geo, cx, cy){
    var pos = geo.attributes.position;
    var xLo = -CARD_HX - cx, xHi = CARD_HX - cx;
    var yLo = -CARD_HY - cy, yHi = CARD_HY - cy;
    for (var i = 0; i < pos.count; i++){
      var x = pos.getX(i), y = pos.getY(i);
      if (x < xLo) pos.setX(i, xLo); else if (x > xHi) pos.setX(i, xHi);
      if (y < yLo) pos.setY(i, yLo); else if (y > yHi) pos.setY(i, yHi);
    }
    pos.needsUpdate = true;
  }
  var coverLayersGroup = null;
  var artMats = [];   // V14: current build's art materials (curlnm degrade switch writes these)
  var readyFlag = false;
  var onCoverChanged = null;
  var coverToken = 0;
  function buildCoverLayers(){
    var myCv = CUR_CV;
    var cfg = COVERS[myCv];
    var token = ++coverToken;
    readyFlag = false;
    var grp = new THREE.Group();
    var st = { token: token, group: grp, pending: 0, building: true, myCv: myCv, artMats: [] };
    function dec(){
      st.pending--;
      if (st.token !== coverToken){
        if (st.pending === 0) disposeGroup(grp);
        return;
      }
      if (st.pending === 0 && !st.building) finishCoverBuild(st);
    }
    cfg.layers.forEach(function(L){
      if (L.shadow){
        st.pending++;
        var shUrl = cfg.dir + L.n + '-shadow.png';
        var shMat = new THREE.MeshBasicMaterial({
          map: tex(shUrl, false, dec, 'shadow', 'cov' + myCv),
          transparent:true, depthWrite:false });
        var shp = trimmedPlaneGeo(6.5*L.s, 13*L.s, shUrl, L.s >= 0.9 ? 1.3 : 0);
        var sh = new THREE.Mesh(shp.geo, shMat);
        sh.position.set(L.x + shp.dx, L.y + shp.dy, L.z - 0.20);
        clampToCard(shp.geo, sh.position.x, sh.position.y);
        sh.renderOrder = L.z*10 - 1;
        grp.add(sh);
      }
      st.pending++;
      var rgbaUrl = cfg.dir + L.n + '-rgba.png';
      // V15 (diagnosis D3): the art layers go OPAQUE cutout --
      // alphaTest 0.5, depth written, no blending. As
      // transparent no-depth sheets they printed through the
      // roll: the far side's art showed through the near side,
      // and with the detached cap the same painting imaged
      // twice. With Phi <= 65.9 deg the field's x is monotonic
      // (the sheet never self-intersects), so depth testing
      // alone guarantees each layer images exactly once. The
      // shadow sheets stay transparent / no-depth-write below:
      // they now render in the transparent pass, after the
      // opaque art, and depth puts them in their place.
      var mat = new THREE.MeshStandardMaterial({
        map: tex(rgbaUrl, true, dec, 'std', 'cov' + myCv),
        normalMap: tex(cfg.dir + L.n + '-normal.png', false, null, 'std', 'cov' + myCv),
        normalScale: new THREE.Vector2(1.0, 1.0),
        transparent:false, depthWrite:true, alphaTest:0.5,
        roughness:0.94, metalness:0.0 });
      mat.userData.curlBand = true;   // V14: art layers carry the sheen/shadow band (DS 3.2)
      st.artMats.push(mat);
      var cp = trimmedPlaneGeo(6.5*L.s, 13*L.s, rgbaUrl, L.s >= 0.9 ? 1.3 : 0);
      var m = new THREE.Mesh(cp.geo, mat);
      m.position.set(L.x + cp.dx, L.y + cp.dy, L.z);
      clampToCard(cp.geo, m.position.x, m.position.y);
      m.renderOrder = L.z*10;
      grp.add(m);
    });
    st.building = false;
    if (st.pending === 0) finishCoverBuild(st);
  }
  function finishCoverBuild(st){
    if (st.token !== coverToken){ disposeGroup(st.group); return; }
    if (coverLayersGroup){
      prevCovSet = 'cov' + (coverLayersGroup.__cv || CUR_CV);
      coverInner.remove(coverLayersGroup);
      disposeGroup(coverLayersGroup);
    }
    coverLayersGroup = st.group;
    coverLayersGroup.__cv = st.myCv;
    artMats = st.artMats || [];
    coverInner.add(coverLayersGroup);
    readyFlag = true;
    if (typeof starPts !== 'undefined' && starPts){
      var fx = !!COVERS[st.myCv].fx;
      starPts.visible = fx;
      snowBack.visible = fx;
      snowFront.visible = fx;
    }
    buildGlows();
    if (typeof eggAttachBurst === 'function') eggAttachBurst();
    bindBendMaterials();
    stackDrop('covLayers');
    stackWalk(coverLayersGroup, 'covLayers', function(){ return 0; }, null, null);
    stackRegisterCoverStatic();
    evictTex();
    if (typeof onCoverChanged === 'function') onCoverChanged();
  }
  function setCover(cv){
    CUR_CV = normCv(cv);
    window.__cover = CUR_CV;
    buildCoverLayers();
    buildInterior();
  }

  // ---- cover fx: twinkling stars / falling snow / tree glows (unchanged) ----
  var fxTime = { value: 0 };
  var fxSeed = 1234567;
  function fxRnd(){ fxSeed = (fxSeed * 16807) % 2147483647; return (fxSeed - 1) / 2147483646; }
  function discTexture(){
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(64,64,0, 64,64,64);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0.5)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0,0,128,128);
    return new THREE.CanvasTexture(c);
  }
  function starGlowTexture(){
    var c = document.createElement('canvas'); c.width = c.height = 256;
    var g = c.getContext('2d');
    g.globalCompositeOperation = 'lighter';
    var gr = g.createRadialGradient(128,128,0, 128,128,128);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)');
    gr.addColorStop(0.25, 'rgba(255,255,255,0.30)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0,0,256,256);
    g.translate(128,128);
    for (var i = 0; i < 2; i++){
      var lg = g.createLinearGradient(-128,0,128,0);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.5, 'rgba(255,255,255,0.5)');
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lg;
      g.fillRect(-128,-6,256,12);
      g.rotate(Math.PI/2);
    }
    return new THREE.CanvasTexture(c);
  }
  var fxPx = (H * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(19)));
  function fxPointsMaterial(mode, colA, colB, base, blending){
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: fxTime, uPx: { value: fxPx }, uMode: { value: mode },
        uSpan: { value: 11.4 }, uBottom: { value: -5.7 },
        uColA: { value: new THREE.Color(colA) }, uColB: { value: new THREE.Color(colB) },
        uBase: { value: base }
      },
      vertexShader: [
        'attribute float aScale;',
        'attribute float aPhase;',
        'attribute float aSpeed;',
        'attribute float aTint;',
        'attribute float aSway;',
        'uniform float uTime;',
        'uniform float uPx;',
        'uniform float uMode;',
        'uniform float uSpan;',
        'uniform float uBottom;',
        'varying float vA;',
        'varying float vTint;',
        'void main(){',
        '  vec3 p = position;',
        '  float tw = 0.60 + 0.40 * sin(uTime * aSpeed + aPhase);',
        '  if (uMode > 0.5) {',
        '    p.y = uBottom + mod(p.y - uBottom - uTime * aSpeed, uSpan);',
        '    p.x += sin(uTime * 0.7 + aPhase) * aSway;',
        '    tw = 0.85 + 0.15 * sin(uTime * 0.9 + aPhase * 1.7);',
        '  }',
        '  vA = tw;',
        '  vTint = aTint;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  gl_PointSize = aScale * uPx / -mv.z;',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uColA;',
        'uniform vec3 uColB;',
        'uniform float uBase;',
        'varying float vA;',
        'varying float vTint;',
        'void main(){',
        '  float d = length(gl_PointCoord - 0.5);',
        '  float a = smoothstep(0.5, 0.06, d) * uBase * vA;',
        '  if (a < 0.004) discard;',
        '  gl_FragColor = vec4(mix(uColA, uColB, vTint), a);',
        '}'
      ].join('\n'),
      transparent: true, depthWrite: false, blending: blending
    });
  }
  function fxPoints(count, mat, gen){
    var pos = new Float32Array(count * 3), sc = new Float32Array(count),
        ph = new Float32Array(count), sp = new Float32Array(count),
        ti = new Float32Array(count), sw = new Float32Array(count);
    for (var i = 0; i < count; i++){
      var d = gen(i);
      pos[i*3] = d[0]; pos[i*3+1] = d[1]; pos[i*3+2] = 0;
      sc[i] = d[2]; ph[i] = d[3]; sp[i] = d[4]; ti[i] = d[5]; sw[i] = d[6];
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(sc, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(sp, 1));
    geo.setAttribute('aTint', new THREE.BufferAttribute(ti, 1));
    geo.setAttribute('aSway', new THREE.BufferAttribute(sw, 1));
    var pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    return pts;
  }
  function inArch(x, y){
    if (Math.abs(x) > 3.08) return false;
    if (y <= 2.45) return true;
    var dx = x / 3.08, dy = (y - 2.45) / 3.08;
    return dx * dx + dy * dy <= 1.0;
  }
  function onMoon(x, y){
    var dx = (x - 1.55) / 1.0, dy = (y - 3.35) / 1.5;
    return dx * dx + dy * dy < 1.0;
  }
  var starPts = fxPoints(110,
    fxPointsMaterial(0, 0xfff6e0, 0xffd98c, 0.85, THREE.AdditiveBlending),
    function(){
      var x = 0, y = 0, ok = false, guard = 0;
      while (!ok && guard++ < 40){
        x = -3.08 + fxRnd() * 6.16;
        y = -0.6 + fxRnd() * 6.1;
        ok = inArch(x, y) && !onMoon(x, y);
      }
      return [x, y, 0.045 + fxRnd() * 0.07, fxRnd() * 6.283,
              0.5 + fxRnd() * 1.1, fxRnd() < 0.45 ? 1 : 0, 0];
    });
  starPts.position.z = 0.12;
  starPts.renderOrder = 1;
  coverInner.add(starPts);
  var snowBack = fxPoints(85,
    fxPointsMaterial(1, 0xffffff, 0xdfe9ff, 0.42, THREE.NormalBlending),
    function(){
      return [-3.15 + fxRnd() * 6.3, -5.7 + fxRnd() * 11.4,
              0.05 + fxRnd() * 0.045, fxRnd() * 6.283,
              0.20 + fxRnd() * 0.14, fxRnd() * 0.6, 0.05 + fxRnd() * 0.08];
    });
  snowBack.position.z = 0.62;
  snowBack.renderOrder = 6;
  coverInner.add(snowBack);
  var snowFront = fxPoints(55,
    fxPointsMaterial(1, 0xffffff, 0xeef3ff, 0.75, THREE.NormalBlending),
    function(){
      return [-3.15 + fxRnd() * 6.3, -5.7 + fxRnd() * 11.4,
              0.09 + fxRnd() * 0.07, fxRnd() * 6.283,
              0.28 + fxRnd() * 0.16, fxRnd() * 0.6, 0.07 + fxRnd() * 0.07];
    });
  snowFront.position.z = 1.12;
  snowFront.renderOrder = 11;
  coverInner.add(snowFront);
  // V11-A: the fx points were never bent (Points are not meshes),
  // but the old group scale DID squash them with the sheet. Their
  // shader takes the shared uSquashY so they ride the same scalar.
  // V14: the points FOLLOW THE CURL (DS 3(f) offered follow-or-
  // fade; follow is chosen -- their heights are small and known
  // (0.12 / 0.62 / 1.12, compressed by the same stack lock, read
  // live via uLiveZ), the mapping is the gate-verified one, and
  // the liner-sweep fade in updateCardUniforms already dims them
  // in the crossing zone, so a second fade would double-dim the
  // cover's signature twinkle mid-flip). Their geometry positions
  // are already coverInner coords apart from the object's own z,
  // so the map runs on (p + uLiveZ) and the result is shifted
  // back by the same offset.
  [starPts, snowBack, snowFront].forEach(function(p){
    var m = p.material;
    m.uniforms.uSquashY = cardU.uSquashY;
    m.uniforms.uCurlEnv = cardU.uCurlEnv;
    m.uniforms.uCurlA = cardU.uCurlA;
    m.uniforms.uCurlR = cardU.uCurlR;
    m.uniforms.uCurlPhi = cardU.uCurlPhi;
    m.uniforms.uCurlArc = cardU.uCurlArc;
    m.uniforms.uCurlOn = cardU.uCurlOn;
    m.uniforms.uLiveZ = { value: p.position.z };
    liveZRegistry.push({ u: m.uniforms.uLiveZ, o: p });
    m.vertexShader = ('uniform float uSquashY;\n' +
      'uniform float uCurlEnv;\nuniform float uCurlA;\n' +
      'uniform float uCurlR;\nuniform float uCurlPhi;\n' +
      'uniform float uCurlArc;\nuniform float uCurlOn;\n' +
      'uniform float uLiveZ;\n') + m.vertexShader.replace(
      '  vA = tw;',
      '  if (uCurlOn > 0.5) {\n' +
      '    float pcs = p.x + 3.75;\n' +
      '    float pch = p.z + uLiveZ - 0.05;\n' +
      '    float pcx; float pcz; float ppsi;\n' +
      '    if (pcs <= uCurlA) { pcx = pcs; pcz = 0.0; ppsi = 0.0; }\n' +
      '    else if (pcs <= uCurlA + uCurlArc) {\n' +
      '      float pph = (pcs - uCurlA) / uCurlR;\n' +
      '      pcx = uCurlA + uCurlR * sin(pph);\n' +
      '      pcz = -uCurlR * (1.0 - cos(pph)); ppsi = pph;\n' +
      '    } else {\n' +
      '      float ptq = pcs - uCurlA - uCurlArc;\n' +
      '      pcx = uCurlA + uCurlR * sin(uCurlPhi) + ptq * cos(uCurlPhi);\n' +
      '      pcz = -uCurlR * (1.0 - cos(uCurlPhi)) - ptq * sin(uCurlPhi);\n' +
      '      ppsi = uCurlPhi;\n' +
      '    }\n' +
      '    p.x = pcx - 3.75 + pch * sin(ppsi);\n' +
      '    p.z = 0.05 + pcz + pch * cos(ppsi) - uLiveZ;\n' +
      '  }\n' +
      '  p.y *= uSquashY;\n  vA = tw;');
  });
  var breathers = [];
  var glowMeshes = [];
  var glowTex = discTexture();
  var glowStarTex = starGlowTexture();
  var treeGlow = null;
  var lampKinds = [];
  var glowAnchor = [0.052, 4.625];
  var eggAnchorIdx = -1;   // star glow index (top bulb when no star)
  function addGlow(x, y, size, color, base, tex){
    var m = new THREE.Mesh(new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: tex || glowTex, color: color,
        transparent: true, opacity: base,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(x, y, 0);
    m.renderOrder = 9;
    treeGlow.add(m);
    glowMeshes.push(m);
    breathers.push({ mat: m.material, base: base,
      ph: fxRnd() * 6.283, sp: 1.1 + fxRnd() * 0.7, amp: 0.30 });
  }
  function buildGlows(){
    if (treeGlow){
      coverInner.remove(treeGlow);
      treeGlow.traverse(function(o){
        if (o.geometry) o.geometry.dispose();
        if (o.material){ if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
      });
    }
    breathers.length = 0;
    glowMeshes.length = 0;
    lampKinds.length = 0;
    var cfg = COVERS[CUR_CV];
    var l3 = null;
    cfg.layers.forEach(function(L){ if (L.n === 'l3') l3 = L; });
    treeGlow = new THREE.Group();
    treeGlow.position.set(l3.x, l3.y, l3.z + 0.06);
    treeGlow.scale.set(l3.s, l3.s, 1);
    coverInner.add(treeGlow);
    var G = (window.COVER_GLOWS || {})['c' + CUR_CV] || null;
    var list = [];
    if (G){
      (G.bulb || []).forEach(function(p){ list.push({ x: p[0], y: p[1], kind: 'bulb' }); });
      (G.red || []).forEach(function(p){ list.push({ x: p[0], y: p[1], kind: 'red' }); });
      (G.gold || []).forEach(function(p){ list.push({ x: p[0], y: p[1], kind: 'gold' }); });
      (G.star || []).forEach(function(p){ list.push({ x: p[0], y: p[1], kind: 'star' }); });
    }
    var topBulb = null, starPt = null, topBulbGi = -1, starGi = -1;
    list.forEach(function(gp, gi){
      lampKinds.push(gp.kind);
      if (gp.kind === 'bulb' && (!topBulb || gp.y > topBulb[1])){ topBulb = [gp.x, gp.y]; topBulbGi = gi; }
      if (gp.kind === 'star'){ starPt = [gp.x, gp.y]; starGi = gi; }
      if (gp.kind === 'bulb') addGlow(gp.x, gp.y, 0.62, 0xffd2a0, 0.50);
      else if (gp.kind === 'red') addGlow(gp.x, gp.y, 1.0, 0xff6a55, 0.34);
      else if (gp.kind === 'gold') addGlow(gp.x, gp.y, 1.0, 0xffcf7d, 0.36);
      else addGlow(gp.x, gp.y, 2.9, 0xffd98c, 0.60, glowStarTex);
    });
    glowAnchor = starPt || topBulb || [0.052, 4.625];
    eggAnchorIdx = starGi >= 0 ? starGi : topBulbGi;
  }
  buildCoverLayers();
  buildGlows();

  // ================= EASTER EGGS （封版彩蛋：星顶 + 长按火苗） =================
  // Star-top egg: on the closed cover, tap the tree-top star (the top
  // bulb stands in on covers without a star) -> the star spins once and
  // throws a ring of stardust, ~1.9s, then everything settles back.
  // Pure ornament: writes no params, touches no other state. The tap is
  // swallowed so the card does not open.
  // Flame egg: with the card open, long-press the fireplace ~1.2s (the
  // fire stirs while you hold) -> the flames flare and the blessing's
  // first sentence floats up in handwriting above the fire for ~4s.
  var eggSpinT = -1;
  var eggBurstT = -1;
  var eggBurstN = 30, eggDirs = [], eggArr = new Float32Array(eggBurstN * 3);
  for (var eq = 0; eq < eggBurstN; eq++){
    var ea = (eq / eggBurstN) * Math.PI * 2 + fxRnd() * 0.5;
    var er = 0.75 + fxRnd() * 0.5;
    eggDirs.push([Math.cos(ea) * er, Math.sin(ea) * er, (fxRnd() - 0.5) * 0.3]);
  }
  var eggBurstGeo = new THREE.BufferGeometry();
  eggBurstGeo.setAttribute('position', new THREE.BufferAttribute(eggArr, 3));
  var eggBurstMat = new THREE.PointsMaterial({ map: glowTex, color: 0xffe9b0, size: 0.42,
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
    depthWrite: false, sizeAttenuation: true });
  var eggBurstPts = new THREE.Points(eggBurstGeo, eggBurstMat);
  eggBurstPts.renderOrder = 11;
  eggBurstPts.frustumCulled = false;
  function eggAttachBurst(){
    eggBurstPts.position.set(glowAnchor[0], glowAnchor[1], 0.08);
    if (eggBurstPts.parent !== treeGlow) treeGlow.add(eggBurstPts);
  }
  eggAttachBurst();
  function eggFireStar(){
    if (eggSpinT >= 0 || eggBurstT >= 0) return;
    eggSpinT = 0;
    eggBurstT = 0;
    window.__eggStarAt = performance.now();
  }
  var _eggV = new THREE.Vector3();
  function eggToScreen(){
    _eggV.project(camera);
    var r = renderer.domElement.getBoundingClientRect();
    return { x: r.left + (_eggV.x * 0.5 + 0.5) * r.width,
             y: r.top + (-_eggV.y * 0.5 + 0.5) * r.height };
  }
  function eggStarScreen(){
    var m = glowMeshes[eggAnchorIdx];
    if (!m) return null;
    m.getWorldPosition(_eggV);
    return eggToScreen();
  }
  function eggFlameScreen(){
    _eggV.set(INT.flame[0], INT.flame[1] + 0.08, 1.0);
    leftPage.localToWorld(_eggV);
    return eggToScreen();
  }
  function eggFlameTextScreen(){
    _eggV.set(INT.flame[0], INT.flame[1] + 1.23, 1.2);
    leftPage.localToWorld(_eggV);
    return eggToScreen();
  }
  function eggFirstSentence(msg){
    if (!msg) return '';
    var parts = String(msg).split(/[。！？\n]/);
    for (var i = 0; i < parts.length; i++){
      var s = parts[i].replace(/^\s+|\s+$/g, '');
      if (s){
        if (s.length > 14) s = s.slice(0, 14) + '…';
        return s;
      }
    }
    return '';
  }
  var eggStyle = document.createElement('style');
  eggStyle.textContent =
    '#eggFlameText{ position:absolute; z-index:6; pointer-events:none; white-space:nowrap;' +
    ' font-family:"MaShanZheng","Xingkai SC","Kaiti SC","STKaiti",cursive;' +
    ' color:#ffe9bb; letter-spacing:.06em;' +
    ' text-shadow:0 0 14px rgba(255,170,70,.75), 0 0 34px rgba(255,130,40,.4), 0 2px 8px rgba(0,0,0,.55);' +
    ' opacity:0; transform:translate(-50%,-100%) translateY(7px);' +
    ' transition:opacity .8s ease, transform .8s ease; }' +
    '#eggFlameText.show{ opacity:1; transform:translate(-50%,-100%) translateY(0); }';
  document.head.appendChild(eggStyle);
  var eggTextEl = document.createElement('div');
  eggTextEl.id = 'eggFlameText';
  holder.parentElement.appendChild(eggTextEl);
  var eggTextTimer = null;
  function eggFlameShow(){
    var s = eggFirstSentence(DATA.msg);
    if (!s) return false;
    var p = eggFlameTextScreen();
    var sr = holder.parentElement.getBoundingClientRect();
    eggTextEl.textContent = s;
    eggTextEl.style.left = (p.x - sr.left) + 'px';
    eggTextEl.style.top = (p.y - sr.top) + 'px';
    eggTextEl.style.fontSize = Math.max(15, sr.width * 0.060) + 'px';
    eggTextEl.classList.add('show');
    window.__eggFlameText = s;
    clearTimeout(eggTextTimer);
    eggTextTimer = setTimeout(function(){
      eggTextEl.classList.remove('show');
      window.__eggFlameText = '';
    }, 4000);
    return true;
  }
  var eggHold = null, eggFlameBoost = 0, eggFlareT = -1;
  function eggTick(dt){
    if (eggSpinT >= 0){
      eggSpinT += dt / 1.8;
      var sm = glowMeshes[eggAnchorIdx];
      if (sm){
        var pr = Math.min(1, eggSpinT);
        sm.rotation.z = -Math.PI * 2 * (1 - Math.pow(1 - pr, 3));
      }
      if (eggSpinT >= 1){ if (sm) sm.rotation.z = 0; eggSpinT = -1; }
    }
    if (eggBurstT >= 0){
      eggBurstT += dt / 1.9;
      if (eggBurstT >= 1){
        eggBurstT = -1; eggBurstMat.opacity = 0;
      } else {
        var reach = 0.15 + (1 - Math.pow(1 - eggBurstT, 2)) * 2.4;
        for (var j = 0; j < eggBurstN; j++){
          eggArr[j * 3] = eggDirs[j][0] * reach;
          eggArr[j * 3 + 1] = eggDirs[j][1] * reach;
          eggArr[j * 3 + 2] = eggDirs[j][2] * reach;
        }
        eggBurstGeo.attributes.position.needsUpdate = true;
        eggBurstMat.opacity = 0.95 * (1 - eggBurstT) * Math.min(1, eggBurstT * 6);
      }
    }
    var target = 0;
    if (eggHold){
      var el = (performance.now() - eggHold.t0) / 1000;
      target = Math.min(1, el / 1.2) * 0.45;
      if (el >= 1.2){
        eggHold = null;
        if (eggFlameShow()) eggFlareT = 0;
      }
    }
    if (eggFlareT >= 0){
      eggFlareT += dt;
      target = Math.max(target, Math.max(0, 1 - eggFlareT / 1.4));
      if (eggFlareT > 1.4) eggFlareT = -1;
    }
    eggFlameBoost += (target - eggFlameBoost) * Math.min(1, dt * 10);
    if (eggFlameBoost > 0.003){
      for (var ei = 0; ei < 2 && ei < flickers.length; ei++){
        var ef = flickers[ei];
        ef.mat.opacity = Math.min(1.2, ef.mat.opacity * (1 + 0.85 * eggFlameBoost));
        ef.mesh.scale.set(1 + 0.10 * eggFlameBoost, 1 + 0.34 * eggFlameBoost, 1);
      }
      fireLight.intensity += eggFlameBoost * 7;
    } else if (flickers.length >= 2){
      flickers[0].mesh.scale.set(1, 1, 1);
      flickers[1].mesh.scale.set(1, 1, 1);
    }
  }
  if (!pose){
    var eggTap = null;
    window.addEventListener('pointerdown', function(e){
      eggTap = null;
      if (e.target !== renderer.domElement) return;
      if (isOpen || ang.v < -0.3) return;
      var sp = eggStarScreen();
      if (sp && Math.hypot(e.clientX - sp.x, e.clientY - sp.y) < 58)
        eggTap = { x: e.clientX, y: e.clientY, t0: performance.now() };
    }, true);
    window.addEventListener('pointerup', function(e){
      if (!eggTap) return;
      var t = eggTap;
      eggTap = null;
      if (Math.hypot(e.clientX - t.x, e.clientY - t.y) < 12
          && performance.now() - t.t0 < 600){
        e.stopPropagation();
        e.preventDefault();
        eggFireStar();
      }
    }, true);
    window.addEventListener('pointerdown', function(e){
      if (e.target !== renderer.domElement) return;
      if (!isOpen || ang.v > -2.5) return;
      var fp = eggFlameScreen();
      if (fp && Math.hypot(e.clientX - fp.x, e.clientY - fp.y) < 78)
        eggHold = { x: e.clientX, y: e.clientY, t0: performance.now() };
    }, true);
    window.addEventListener('pointermove', function(e){
      if (eggHold && Math.hypot(e.clientX - eggHold.x, e.clientY - eggHold.y) > 16)
        eggHold = null;
    }, true);
    window.addEventListener('pointerup', function(){
      if (eggHold && performance.now() - eggHold.t0 >= 1200){
        eggHold = null;
        if (eggFlameShow()) eggFlareT = 0;
      } else eggHold = null;
    }, true);
    window.addEventListener('pointercancel', function(){ eggHold = null; }, true);
  }
  window.__eggDebug = function(){
    return { anchor: eggAnchorIdx, star: eggStarScreen(), flame: eggFlameScreen(),
      spin: eggSpinT >= 0, burst: eggBurstT >= 0,
      burstOpacity: Math.round(eggBurstMat.opacity * 100) / 100,
      text: window.__eggFlameText || '',
      boost: Math.round(eggFlameBoost * 100) / 100 };
  };

  // cover back liner: cream paper seen when the cover is folded back
  var linerTex = loadTex('cover-assets/board-paper.png', true, 'base', 'std', null, 'liner');
  linerTex.wrapS = linerTex.wrapT = THREE.RepeatWrapping;
  linerTex.repeat.set(1.6, 2.8);
  // V14: the liner follows the curl (DS 2: it must, or a flat
  // sheet spears the roll and the tube interior shows a pale
  // plane instead of the back plate's night sky). At 30x1 the
  // 206-degree roll got ~18 segments across the arc (11 deg per
  // chord, sagitta 0.0064 -- the gate's liner30 control frame
  // shows a visibly polygonal tube mouth); 120x1 brings the
  // sagitta to 0.0004. y stays 1 segment: the curl runs along x.
  var liner = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 12.9, CURL_SEG, 1),
    new THREE.MeshStandardMaterial({ map: linerTex, roughness: 1.0,
      metalness: 0, side: THREE.BackSide, transparent: true }));
  liner.position.z = 1.50;
  coverInner.add(liner);
  // V16: the liner gets a BAKED face, in the same build-time
  // pattern as bakeBoardFront. Through v15 the liner was a bare
  // repeating paper texture, so from the back of the swing the
  // board's arch window showed an unprinted cream sheet for the
  // whole landing phase (lp 0.965..1, where the V13 sweep fade
  // has already returned the liner to full opacity) -- Miller's
  // recording reads it as flipping a blank page (v14's D4, same
  // construction, never actually treated). The baked face:
  // paper base tiled exactly as the board faces tile it, the
  // scene's own night sky printed INSIDE the arch (sampled with
  // the back plate's mapping, u = x/6.5 + 0.5, v = y/11.4 +
  // 0.5, so the print continues the diorama's sky), a soft
  // recessed shade stroked along the arch rim so the window
  // reads as a set-in panel, and the frame-aging wash over the
  // whole face for cohesion with the board. The liner is
  // BackSide: the closed and open rest poses and every
  // front-side phase are bit-untouched; only the back view
  // changes, from blank sheet to a designed inside cover.
  var linerBakeDone = false;
  function bakeLinerFace(){
    if (linerBakeDone) return;
    if (!boardPaper.image || !skyTex.image || !agingTex.image) return;
    linerBakeDone = true;
    var BW = 1000, BH = 1720, SX = BW / 7.5, SY = BH / 12.9;
    function px(x){ return (x + 3.75) * SX; }
    function py(y){ return (6.45 - y) * SY; }
    function tilePattern(img, tile){
      var tc = document.createElement('canvas');
      tc.width = tc.height = Math.max(2, Math.round(tile));
      tc.getContext('2d').drawImage(img, 0, 0, tc.width, tc.height);
      return tc;
    }
    function archPathC(g){
      g.beginPath();
      g.moveTo(px(-3.25), py(-5.7));
      g.lineTo(px(3.25), py(-5.7));
      g.lineTo(px(3.25), py(2.45));
      g.arc(px(0), py(2.45), 3.25 * SX, 0, Math.PI, true);
      g.lineTo(px(-3.25), py(-5.7));
      g.closePath();
    }
    var c = document.createElement('canvas'); c.width = BW; c.height = BH;
    var g = c.getContext('2d');
    g.fillStyle = g.createPattern(tilePattern(boardPaper.image, SX / 0.30), 'repeat');
    g.fillRect(0, 0, BW, BH);
    // the sky print, clipped to the arch: the back plate's
    // sampling maps the sky image onto x -3.25..3.25 /
    // y -5.7..5.7 of plate space; the arch bbox is exactly
    // that rect, so the image lands unscaled in face space.
    g.save();
    archPathC(g);
    g.clip();
    g.drawImage(skyTex.image, px(-3.25), py(5.7), 6.5 * SX, 11.4 * SY);
    // deepening pass: the liner is a standard material and the
    // scene's key light washes it toward cream at glancing
    // angles (headless密帧 f0113-115: print present but pale);
    // a baked navy multiply keeps the panel reading as a
    // printed night sky at every swing angle.
    g.fillStyle = 'rgba(13,20,54,0.22)';
    g.fillRect(px(-3.25), py(5.7), 6.5 * SX, 11.4 * SY);
    // recessed rim: two soft dark strokes just inside the rim
    g.strokeStyle = 'rgba(58,38,18,0.50)';
    g.lineWidth = 7;
    archPathC(g); g.stroke();
    g.strokeStyle = 'rgba(58,38,18,0.22)';
    g.lineWidth = 20;
    archPathC(g); g.stroke();
    // a breath of light at the foot of the window, so the
    // panel sits IN the sheet instead of on it
    var lg = g.createLinearGradient(0, py(-5.7), 0, py(-4.4));
    lg.addColorStop(0, 'rgba(255,244,214,0.20)');
    lg.addColorStop(1, 'rgba(255,244,214,0)');
    g.fillStyle = lg;
    g.fillRect(px(-3.25), py(-4.4), 6.5 * SX, 1.3 * SY);
    g.restore();
    g.drawImage(agingTex.image, 0, 0, BW, BH);
    var t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    liner.material.map = t;
    liner.material.needsUpdate = true;
  }
  // Registered on the textures' OWN cache entries (board-paper
  // under its 'board' variant, like bakeBoardFront): whichever
  // of the three finishes last re-fires the bake with all three
  // images present. A registration under a fresh variant would
  // create a parallel entry whose completion can fire while
  // boardPaper itself is still in flight -- and nothing would
  // ever call the bake again (caught in headless probing: the
  // liner stayed blank whenever that ordering won the race).
  loadTex('cover-assets/board-paper.png', true, 'base', 'std', bakeLinerFace, 'board');
  loadTex('cover-assets/skybg.png', true, 'base', 'std', bakeLinerFace);
  loadTex('cover-assets/frame-aging.png', true, 'base', 'flat', bakeLinerFace);

  // ================= PAGES =================
  var pagePaperTex = loadTex('cover-assets/board-paper.png', true, 'base', 'std', null, 'page');
  pagePaperTex.wrapS = pagePaperTex.wrapT = THREE.RepeatWrapping;
  pagePaperTex.repeat.set(1/7.5, 1/12.9);
  pagePaperTex.offset.set(0.5, 0.5);
  var pageGeo = new THREE.ExtrudeGeometry(roundedRect(new THREE.Shape(), 7.5, 12.9, 0.55), {
    depth:0.16, bevelEnabled:true, bevelThickness:0.03, bevelSize:0.03, bevelSegments:2, curveSegments:32 });
  var pageMat = new THREE.MeshStandardMaterial({
    map: pagePaperTex, bumpMap: pagePaperTex, bumpScale: 0.2,
    roughness: 0.96, metalness: 0 });
  var leftBoard = new THREE.Mesh(pageGeo, pageMat);
  leftPage.add(leftBoard);
  var rightBoard = new THREE.Mesh(pageGeo, pageMat);
  rightPage.add(rightBoard);
  // spine strip between the pages
  var spine = new THREE.Mesh(new THREE.BoxGeometry(0.5, 12.9, 0.3),
    new THREE.MeshStandardMaterial({ map: boardPaper, color: 0xcfc0a4,
      roughness: 1.0, metalness: 0 }));
  spine.position.set(0, 0, 0.02);
  shiftGroup.add(spine);
  // soft fold shadow hugging the spine on both pages
  function spineShadowTex(flip){
    var c = document.createElement('canvas'); c.width = 128; c.height = 16;
    var g = c.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 128, 0);
    if (!flip){
      gr.addColorStop(0, 'rgba(74,52,26,0)');
      gr.addColorStop(1, 'rgba(74,52,26,0.30)');
    } else {
      gr.addColorStop(0, 'rgba(74,52,26,0.30)');
      gr.addColorStop(1, 'rgba(74,52,26,0)');
    }
    g.fillStyle = gr; g.fillRect(0, 0, 128, 16);
    return new THREE.CanvasTexture(c);
  }
  var shL = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 12.9),
    new THREE.MeshBasicMaterial({ map: spineShadowTex(false),
      transparent: true, depthWrite: false }));
  shL.position.set(2.85, 0, 0.26);
  shL.renderOrder = 2;
  leftPage.add(shL);
  var shR = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 12.9),
    new THREE.MeshBasicMaterial({ map: spineShadowTex(true),
      transparent: true, depthWrite: false }));
  shR.position.set(-2.85, 0, 0.26);
  shR.renderOrder = 2;
  rightPage.add(shR);

  // ================= LEFT PAGE: warm interior diorama =================
  // gold rule frame around the scene (echoes the cover)
  var iRuleShape = new THREE.Shape(roundedRectPoints(6.34, 12.04, 0.40, 3));
  iRuleShape.holes.push(new THREE.Path(roundedRectPoints(6.18, 11.88, 0.34, 4).reverse()));
  var iRule = new THREE.Mesh(new THREE.ShapeGeometry(iRuleShape, 4),
    new THREE.MeshStandardMaterial({ map: foilTex, roughnessMap: foilTex,
      roughness: 0.55, metalness: 0.62 }));
  iRule.position.set(-0.10, 0.15, 0.24);
  leftPage.add(iRule);

  var iPending = 0;
  var ILAYERS = [
    { n:'i1', x:-0.10, z:0.32, shadow:false },
    { n:'i2', x:-0.45, z:0.72, shadow:true  },
    { n:'i3', x:-0.10, z:1.18, shadow:true  }
  ];
  // ---- interiors: one diorama per cover (cv). c2 keeps the original
  // fireplace interior at the assets root; the others live in icN/.
  // flame / candle / extra anchors are MEASURED from each interior's
  // own art (warm-blob centroids in the source layers, converted to
  // page-local coords); win = window-glass rect (page-local) confining
  // the indoor snow; frost = glass-glint rect + optional moon cut-out;
  // breath = garland / mantel micro-glow points [x, y, size, color,
  // base]. The flame egg, the weather reply's fire control and the
  // fire light all follow INT, so they work on every interior.
  var INTERIORS = {
    1: { dir: 'cover-assets/ic1/', flame: [-0.46, -2.77], candle: [-2.30, -1.56],
         extra: [[-1.67, 0.46], [0.75, 0.25]],
         win: { x0: 0.07, w: 1.73, bottom: -1.71, span: 5.02 },
         frost: { x0: 0.15, w: 1.57, y0: -1.50, h: 4.59, moon: [0.94, 3.32, 0.26, 0.32] },
         breath: [[-0.65, 2.93, 0.34, 0xffd9a0, 0.30], [-1.48, 3.32, 0.34, 0xffd9a0, 0.30],
                  [1.10, 3.28, 0.34, 0xffd9a0, 0.30]] },
    2: { dir: 'cover-assets/', flame: [-0.82, -3.21], candle: [-2.07, -2.47],
         extra: [],
         win: { x0: -0.06, w: 1.46, bottom: -1.56, span: 5.13 },
         frost: { x0: 0.02, w: 1.30, y0: -1.35, h: 4.70, moon: [1.08, 2.75, 0.40, 0.48] },
         breath: [[-1.70, -0.59, 0.40, 0xffc98a, 0.24], [-0.45, -0.64, 0.40, 0xffc98a, 0.24],
                  [0.69, -0.59, 0.40, 0xffc98a, 0.24],
                  [-2.76, 5.05, 0.34, 0xffd9a0, 0.30], [-1.90, 3.88, 0.34, 0xffd9a0, 0.30],
                  [-0.40, 3.68, 0.34, 0xffd9a0, 0.30], [1.07, 3.80, 0.34, 0xffd9a0, 0.30],
                  [2.11, 5.05, 0.34, 0xffd9a0, 0.30], [1.93, 2.89, 0.34, 0xffd9a0, 0.30],
                  [-1.95, 4.73, 0.26, 0xff7a5e, 0.20], [-0.98, 4.14, 0.26, 0xff7a5e, 0.20],
                  [1.04, 4.22, 0.26, 0xff7a5e, 0.20], [2.14, 3.89, 0.26, 0xff7a5e, 0.20]] },
    3: { dir: 'cover-assets/ic3/', flame: [-1.54, -2.44], candle: [-1.91, -3.07],
         extra: [],
         win: { x0: -0.30, w: 2.03, bottom: -1.15, span: 4.35 },
         frost: { x0: -0.22, w: 1.87, y0: -0.94, h: 3.92, moon: [1.13, 2.62, 0.40, 0.46] },
         breath: [[1.19, 3.47, 0.34, 0xffd9a0, 0.30], [0.28, 3.66, 0.34, 0xffd9a0, 0.30],
                  [-2.43, 3.50, 0.34, 0xffd9a0, 0.30], [-1.88, 3.98, 0.34, 0xffd9a0, 0.30],
                  [2.48, 4.50, 0.34, 0xffd9a0, 0.30], [1.70, 3.84, 0.34, 0xffd9a0, 0.30]] },
    4: { dir: 'cover-assets/ic4/', flame: [-1.89, -2.74], candle: [-1.94, -1.60],
         extra: [[-1.15, -1.05]],
         win: { x0: -0.02, w: 1.88, bottom: -1.62, span: 5.47 },
         frost: { x0: 0.06, w: 1.72, y0: -1.41, h: 5.04, moon: null },
         breath: [[1.00, 3.05, 0.34, 0xffd9a0, 0.30], [0.30, 3.91, 0.34, 0xffd9a0, 0.30],
                  [2.52, 5.18, 0.34, 0xffd9a0, 0.30]] },
    5: { dir: 'cover-assets/ic5/', flame: [-0.89, -2.47], candle: [-1.96, -3.22],
         extra: [[-2.44, -1.34]],
         win: { x0: -0.32, w: 2.22, bottom: -1.90, span: 5.49 },
         frost: { x0: -0.24, w: 2.06, y0: -1.69, h: 5.06, moon: [0.61, 3.00, 0.66, 0.66] },
         breath: [[0.22, 3.14, 0.34, 0xffd9a0, 0.30], [-2.35, 2.98, 0.34, 0xffd9a0, 0.30],
                  [-1.32, 3.27, 0.34, 0xffd9a0, 0.30], [1.43, 3.53, 0.34, 0xffd9a0, 0.30]] }
  };
  var INT = INTERIORS[2];
  var interiorGroup = null;
  var winSnowMat = null;
  var buildInteriorFx = null;
  function disposeGroup(gr){
    gr.traverse(function(o){
      if (o.geometry) o.geometry.dispose();
      if (o.material){
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(function(m){
          for (var k in m){
            if (m[k] && m[k].isTexture && m[k] !== glowTex
                && !(m[k].userData && m[k].userData.cached)) m[k].dispose();
          }
          m.dispose();
        });
      }
    });
  }
  // Perf pass: interiors stage off-page and swap atomically too,
  // so a first open (or a cover switch) never reveals a half-loaded
  // diorama; textures ride the shared cache like the cover's.
  var interiorToken = 0;
  function buildInterior(){
    INT = INTERIORS[CUR_CV] || INTERIORS[2];
    var myCv = CUR_CV;
    var myInt = INT;
    var token = ++interiorToken;
    var grp = new THREE.Group();
    var st = { token: token, group: grp, pending: 0, building: true, myCv: myCv };
    function dec(){
      st.pending--;
      if (st.token !== interiorToken){
        if (st.pending === 0) disposeGroup(grp);
        return;
      }
      iPending = st.pending;
      if (st.pending === 0 && !st.building) finishInteriorBuild(st);
    }
    var dir = myInt.dir;
    ILAYERS.forEach(function(L){
      if (L.shadow){
        st.pending++;
        var shUrl2 = dir + L.n + '-shadow.png';
        var shMat2 = new THREE.MeshBasicMaterial({
          map: tex(shUrl2, false, dec, 'shadow', 'int' + myCv),
          transparent:true, depthWrite:false });
        var shp2 = trimmedPlaneGeo(5.7, 11.4, shUrl2);
        var sh2 = new THREE.Mesh(shp2.geo, shMat2);
        sh2.position.set(L.x + shp2.dx, 0.15 + shp2.dy, L.z - 0.20);
        sh2.renderOrder = L.z*10 - 1;
        grp.add(sh2);
      }
      st.pending++;
      var rgbaUrl2 = dir + L.n + '-rgba.png';
      var mat2 = new THREE.MeshStandardMaterial({
        map: tex(rgbaUrl2, true, dec, 'std', 'int' + myCv),
        normalMap: tex(dir + L.n + '-normal.png', false, null, 'std', 'int' + myCv),
        normalScale: new THREE.Vector2(1.0, 1.0),
        transparent:true, depthWrite:false, alphaTest:0.015,
        roughness:0.94, metalness:0.0 });
      var cp2 = trimmedPlaneGeo(5.7, 11.4, rgbaUrl2);
      var m2 = new THREE.Mesh(cp2.geo, mat2);
      m2.position.set(L.x + cp2.dx, 0.15 + cp2.dy, L.z);
      m2.renderOrder = L.z*10;
      grp.add(m2);
    });
    // snow outside the window, confined to THIS interior's glass rect
    var W = myInt.win;
    st.winSnowMat = fxPointsMaterial(1, 0xffffff, 0xdfe9ff, 0.8, THREE.NormalBlending);
    st.winSnowMat.uniforms.uSpan.value = W.span;
    st.winSnowMat.uniforms.uBottom.value = W.bottom;
    winSnowMat = st.winSnowMat;
    var winSnow = fxPoints(46, st.winSnowMat,
      function(){
        return [W.x0 + fxRnd() * W.w, W.bottom + fxRnd() * W.span,
                0.045 + fxRnd() * 0.04, fxRnd() * 6.283,
                0.16 + fxRnd() * 0.12, fxRnd() * 0.6, 0.02 + fxRnd() * 0.02];
      });
    winSnow.position.z = 0.50;
    winSnow.renderOrder = 5;
    grp.add(winSnow);
    st.building = false;
    iPending = st.pending;
    if (st.pending === 0) finishInteriorBuild(st);
  }
  function finishInteriorBuild(st){
    if (st.token !== interiorToken){ disposeGroup(st.group); return; }
    if (interiorGroup){
      prevIntSet = 'int' + (interiorGroup.__cv || CUR_CV);
      leftPage.remove(interiorGroup);
      disposeGroup(interiorGroup);
    }
    interiorGroup = st.group;
    interiorGroup.__cv = st.myCv;
    leftPage.add(interiorGroup);
    winSnowMat = st.winSnowMat;
    preheatPass();   // SAMPLE (round 10): upload + compile the new interior before first open
    if (buildInteriorFx) buildInteriorFx();
    stackDrop('interior');
    stackWalk(interiorGroup, 'interior',
      function(d){ return d <= 1 ? 0.30 : 0; }, null, null);
    evictTex();
  }

  // fire + candle glows (flickering breathers)
  var flickers = [];
  function addFlicker(parent, x, y, z, size, color, base, sp, amp){
    var m = new THREE.Mesh(new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: glowTex, color: color,
        transparent: true, opacity: base,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(x, y, z);
    m.renderOrder = 12;
    parent.add(m);
    flickers.push({ mesh: m, mat: m.material, base: base,
      ph: fxRnd() * 6.283, sp: sp, amp: amp });
  }
  // fireplace flame anchor: i2 canvas fraction (0.435, 0.795)
  // warm light thrown by the interior's fire source
  var fireLight = new THREE.PointLight(0xff9550, 10, 10, 1.8);
  leftPage.add(fireLight);
  // Flickers + fire light follow the CURRENT interior (INT): core and
  // wide flame glows on the measured flame anchor, a candle glow on
  // the measured candle anchor, extra candle glows where the art has
  // a second flame (mantel candles, lanterns).
  buildInteriorFx = function(){
    flickers.length = 0;
    var F = INT.flame;
    addFlicker(interiorGroup, F[0], F[1], 0.82, 1.05, 0xffa050, 0.55, 2.6, 0.34);
    addFlicker(interiorGroup, F[0], F[1] + 0.16, 0.84, 2.3, 0xff7a30, 0.26, 1.7, 0.30);
    if (INT.candle)
      addFlicker(interiorGroup, INT.candle[0], INT.candle[1], 1.28, 0.55, 0xffc37a, 0.50, 3.1, 0.28);
    (INT.extra || []).forEach(function(p){
      addFlicker(interiorGroup, p[0], p[1], 1.28, 0.55, 0xffc37a, 0.50, 3.1, 0.28);
    });
    fireLight.position.set(F[0], F[1] + 0.31, 1.7);
  };
  // PERF (2026-12-05): the interior diorama and the letter paper
  // used to build during init -- the interior's 10.6MB of textures
  // both competed with the cover for bandwidth AND gated the
  // stage fade-in (the __ready check waited for iPending === 0),
  // and the letter's draw starts the 5.9MB calligraphy font.
  // Neither is visible until the first open, so both now build
  // immediately AFTER the cover is ready (postReadyInit, fired
  // from the tick's ready transition): the first paint waits for
  // the cover alone, and the atomic-swap builds are in place
  // long before a first open can reveal them.
  var postReadyDone = false;
  function postReadyInit(){
    if (postReadyDone) return;
    postReadyDone = true;
    buildInterior();
    paperImg.src = 'cover-assets/board-paper.webp';
  }

  // ================= RIGHT PAGE: letter paper =================
  var letterCanvas = document.createElement('canvas');
  letterCanvas.width = 1000; letterCanvas.height = 1720;
  var letterTex = new THREE.CanvasTexture(letterCanvas);
  letterTex.colorSpace = THREE.SRGBColorSpace;
  letterTex.anisotropy = 8;
  // V16: the letter texture now feeds the right board's cap
  // (see the mesh note below), whose UVs are shape coordinates
  // -- the transform bakeBoardFront's bt() stamps for the
  // extrude: repeat 1/7.5, 1/12.9, offset 0.5/0.5.
  letterTex.repeat.set(1 / 7.5, 1 / 12.9);
  letterTex.offset.set(0.5, 0.5);
  var paperImg = new Image();
  // src is assigned by postReadyInit (see above): the paper fetch
  // and the font it triggers stay out of the cover's first paint.
  // V16: asset arrivals no longer redraw on the spot. Through
  // v15 the paper image and the calligraphy font each triggered
  // an immediate full-canvas redraw + texture re-upload whenever
  // they landed -- on a phone those arrivals fall inside the
  // first flips, and the presented frames around a swap carry
  // the old and new glyph versions superimposed (the doubled
  // letter text in Miller's v15 recording: every line with a
  // fainter, slightly offset copy). Arrivals now only arm the
  // final draw; tick commits it at a rest pose, so the texture
  // version can never change mid-swing.
  var letterPaperReady = false, letterFontsReady = false;
  var letterFinalPending = false, letterFinalDone = false;
  function letterMaybeFinal(){
    if (letterPaperReady && letterFontsReady && !letterFinalDone)
      letterFinalPending = true;
  }
  paperImg.onload = function(){ letterPaperReady = true; letterMaybeFinal(); };

  function drawStamp(g, x, y){
    var w = 140, h = 176;
    g.save();
    g.translate(x + w/2, y + h/2);
    g.rotate(-0.045);
    g.translate(-w/2, -h/2);
    g.fillStyle = '#fdfaf0';
    g.fillRect(0, 0, w, h);
    g.setLineDash([7, 6]);
    g.lineWidth = 3;
    g.strokeStyle = '#c0ab84';
    g.strokeRect(7, 7, w - 14, h - 14);
    g.setLineDash([]);
    g.save();
    g.beginPath(); g.rect(17, 17, w - 34, h - 68); g.clip();
    g.fillStyle = '#22355e'; g.fillRect(17, 17, w - 34, h - 68);
    g.fillStyle = '#e8cf8e';
    [[34,40],[58,30],[92,48],[110,32],[70,66],[104,78]].forEach(function(s){
      g.beginPath(); g.arc(s[0], s[1], 2.4, 0, 7); g.fill();
    });
    g.beginPath(); g.arc(102, 44, 13, 0, 7); g.fill();
    g.fillStyle = '#22355e';
    g.beginPath(); g.arc(108, 40, 11, 0, 7); g.fill();
    g.fillStyle = '#2e4a34';
    g.beginPath();
    g.moveTo(52, 108); g.lineTo(70, 66); g.lineTo(88, 108); g.closePath(); g.fill();
    g.fillRect(67, 106, 6, 10);
    g.fillStyle = '#f4f1e6';
    g.beginPath(); g.ellipse(70, 122, 56, 12, 0, Math.PI, 0); g.fill();
    g.restore();
    g.font = '25px Georgia, serif';
    g.fillStyle = '#6d5732';
    g.textAlign = 'center';
    g.fillText('25 DEC', w/2, h - 22);
    g.textAlign = 'left';
    g.restore();
  }
  function drawSeal(g, cx, cy){
    g.save();
    g.beginPath();
    for (var a = 0; a <= Math.PI * 2 + 0.01; a += 0.25){
      var r = 62 * (1 + 0.045 * Math.sin(3 * a + 1.0) + 0.035 * Math.sin(7 * a + 2.0));
      var px = cx + r * Math.cos(a), py = cy + r * Math.sin(a);
      if (a === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.closePath();
    g.fillStyle = '#8e2432';
    g.fill();
    g.strokeStyle = 'rgba(96,12,24,0.45)';
    g.lineWidth = 3;
    g.stroke();
    [[2.4, 66], [4.4, 64], [5.9, 67]].forEach(function(d){
      g.beginPath();
      g.arc(cx + d[1] * Math.cos(d[0]), cy + d[1] * Math.sin(d[0]), 9, 0, 7);
      g.fillStyle = '#8e2432'; g.fill();
    });
    g.beginPath(); g.arc(cx, cy, 43, 0, 7);
    g.strokeStyle = 'rgba(255,214,170,0.55)';
    g.lineWidth = 3;
    g.stroke();
    g.beginPath();
    for (var i = 0; i < 5; i++){
      var ao = -Math.PI/2 + i * (Math.PI * 4/5);
      var sx = cx + 24 * Math.cos(ao), sy = cy + 24 * Math.sin(ao);
      if (i === 0) g.moveTo(sx, sy); else g.lineTo(sx, sy);
    }
    g.closePath();
    g.fillStyle = 'rgba(255,208,150,0.9)';
    g.fill();
    g.beginPath(); g.arc(cx, cy, 55, Math.PI * 1.05, Math.PI * 1.45);
    g.strokeStyle = 'rgba(255,255,255,0.20)';
    g.lineWidth = 5;
    g.stroke();
    g.restore();
  }
  function wrapHandLines(g, text, maxW){
    var out = [];
    String(text == null ? '' : text).split('\n').forEach(function(para){
      if (!para){ out.push(''); return; }
      var line = '';
      for (var ci = 0; ci < para.length; ci++){
        var ch = para[ci];
        if (line && g.measureText(line + ch).width > maxW){ out.push(line); line = ch; }
        else line += ch;
      }
      if (line) out.push(line);
    });
    return out;
  }
  function cardDateStr(){
    var now = new Date();
    if (DATA.dateOpt === 'today')
      return now.getFullYear() + '.' + (now.getMonth() + 1) + '.' + now.getDate();
    return now.getFullYear() + '.12.25';
  }
  function drawLetter(){
    var g = letterCanvas.getContext('2d');
    g.fillStyle = '#f7efdc';
    g.fillRect(0, 0, 1000, 1720);
    if (paperImg.complete && paperImg.naturalWidth){
      g.globalAlpha = 0.5;
      g.drawImage(paperImg, 0, 0, 1000, 1720);
      g.globalAlpha = 1;
    }
    var rg = g.createRadialGradient(500, 860, 320, 500, 860, 1180);
    rg.addColorStop(0, 'rgba(0,0,0,0)');
    rg.addColorStop(1, 'rgba(122,92,44,0.12)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 1000, 1720);
    var seed = 99;
    function rnd(){ seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    g.fillStyle = 'rgba(140,110,60,0.10)';
    for (var i = 0; i < 600; i++) g.fillRect(rnd() * 1000, rnd() * 1720, 1.6, 1.6);
    drawStamp(g, 786, 76);
    var hand = '"MaShanZheng","Xingkai SC","Kaiti SC","STKaiti",cursive';
    var toName = String(DATA.to || '').trim() || '朋友';
    var fromName = String(DATA.from || '').trim() || '朋友';
    g.fillStyle = '#463a2a';
    g.font = '63px ' + hand;
    // SAMPLE: the layout follows the content. Sizes step down
    // until the body fits 8 lines; the seal + signature block is
    // anchored a fixed gap below the LAST body line instead of
    // at fixed page coordinates (the live letter pins From at
    // y=1308 whatever the body length, leaving a ~23%-of-page
    // blank band under a short letter). A short letter (<=4
    // lines) also starts lower with looser leading, so the page
    // is used rather than huddled at the top.
    var sizes = [56, 52, 48, 44, 40, 36], lines = null, size = 56;
    for (var si = 0; si < sizes.length; si++){
      g.font = sizes[si] + 'px ' + hand;
      lines = wrapHandLines(g, DATA.msg, 816);
      size = sizes[si];
      if (lines.length <= 8) break;
    }
    if (lines.length > 8){
      lines = lines.slice(0, 8);
      lines[7] = lines[7].replace(/.$/, '…');
    }
    var airy = lines.length <= 4;
    var greetY = airy ? 272 : 224;
    var bodyY = airy ? 456 : 384;
    var step = Math.round(size * (airy ? 2.0 : 1.86));
    g.fillStyle = '#463a2a';
    g.font = '63px ' + hand;
    g.fillText('亲爱的' + toName + '：', 92, greetY);
    g.font = size + 'px ' + hand;
    for (var li = 0; li < lines.length; li++){
      if (lines[li]) g.fillText(lines[li], 92, bodyY + li * step);
    }
    var bodyBottom = bodyY + Math.max(0, lines.length - 1) * step + Math.round(size * 0.45);
    drawSeal(g, 700, bodyBottom + 168);
    // Signature block: From + date only, ink graded as one set
    // with the body (see fix6b note in git history); only the
    // ANCHOR moved -- it now rides 302/414 below the body end.
    g.fillStyle = '#3d2c10';
    var fromLabel = 'From ' + fromName;
    var fromSize = 84;
    g.font = fromSize + 'px ' + hand;
    var fromW = g.measureText(fromLabel).width;
    if (fromW > 880){
      fromSize = Math.floor(fromSize * 880 / fromW);
      g.font = fromSize + 'px ' + hand;
      fromW = g.measureText(fromLabel).width;
    }
    g.fillText(fromLabel, 950 - fromW, bodyBottom + 302);
    g.font = '74px ' + hand;
    g.fillStyle = '#5d4520';
    var dateLabel = cardDateStr();
    g.fillText(dateLabel, 950 - g.measureText(dateLabel).width, bodyBottom + 414);
    letterTex.needsUpdate = true;
  }
  drawLetter();
  // Perf pass: typing in the maker fires setData per keystroke, and
  // each redraw re-uploads the whole 1000x1720 letter texture.
  // Coalesce: dirty-check + 120ms trailing redraw; flushLetter()
  // forces a pending redraw out before the letter can be seen.
  var letterTimer = null, letterDirty = false;
  function flushLetter(){
    if (letterTimer){ clearTimeout(letterTimer); letterTimer = null; }
    if (letterDirty){ letterDirty = false; drawLetter(); }
  }
  function scheduleLetter(){
    letterDirty = true;
    if (letterTimer) clearTimeout(letterTimer);
    letterTimer = setTimeout(function(){
      letterTimer = null;
      if (letterDirty){ letterDirty = false; drawLetter(); }
    }, 120);
  }
  if (document.fonts && document.fonts.load){
    // V16: font arrival arms the final draw (see letterMaybeFinal
    // above); it no longer redraws mid-flight.
    Promise.all([
      document.fonts.load('63px "MaShanZheng"'),
      document.fonts.load('54px "MaShanZheng"')
    ]).then(function(){ letterFontsReady = true; letterMaybeFinal(); },
            function(){ letterFontsReady = true; letterMaybeFinal(); });
  } else {
    letterFontsReady = true;
    letterMaybeFinal();
  }
  // V16: the letter is no longer a separate sheet floating
  // 0.045 above the right board (z 0.235 over a cap at ~0.19 --
  // two independently sampled surfaces for one page). The
  // letter canvas becomes the right board's own cap material:
  // text and page are one surface, one texture, one draw, so
  // no second sampling layer exists at any phase. The extrude
  // carries two groups (0 = caps, 1 = walls); the walls keep
  // the shared paper material. The back cap takes the letter
  // material too -- it faces the spine/cover at every pose and
  // is never a presented face. The spine shadow (z 0.26) still
  // overlays the page's left edge exactly as before.
  var rightCapMat = pageMat.clone();
  rightCapMat.map = letterTex;
  rightCapMat.needsUpdate = true;
  rightBoard.material = [rightCapMat, pageMat];

  // ================= paper bend (V11-A: GPU) =================
  // Card stock turns in a WIDE arc: curvature spread over the
  // whole width, amplitude a pure function of hinge progress,
  // zero at both rest poses -- so every approved still (closed /
  // open / arch containment) is identical to the rigid version,
  // and only the swing itself gains a body. The field itself
  // (z = A * sin(pi * u^1.12), x eased by -A * 0.10 * s * u) is
  // now evaluated per-vertex in the shader patch
  // (cardPatchMaterial); all that remains on the CPU is the
  // amplitude scalar, from the identical formula -- peak 0.62
  // (round 8: ~8% of the page width, the wide arc without the
  // thick edge-on blade the 1.05 bulge produced).
  // V13: peak raised 0.62 -> 0.95. The 0.62 cap was set in
  // round 8 against the 1.05 bulge's edge-on blade, when the
  // back plate was still a rigid shape-geometry slab and the
  // board's caps had no bend vertices at all -- the swing read
  // as a stiff board precisely because the two stiffest sheets
  // could not follow the field. Both are segmented/densified
  // now and every sheet takes the same field (so the stack
  // stays parallel and the layer lock is unaffected), and the
  // envelope is unchanged -- sin(pi*p)^0.9, zero at both rest
  // poses, peak at mid-swing -- so the approved stills remain
  // bit-identical and only the swing gains a readable curl:
  // at p=0.5 the sheet's belly stands ~0.95 units off the
  // hinge plane, ~13% of the page width, with the analytic
  // normals rolling the light across it continuously.
  function bendAmplitude(){
    var p = THREE.MathUtils.clamp(-ang.v / Math.PI, 0, 1);
    return 0.95 * Math.pow(Math.sin(Math.PI * p), 0.9);
  }

  // ================= V15: curl parameters (edge curl) =================
  // V14's family rolled the whole sheet into a tube: at p=0.5
  // Phi hit 3.6 rad (206 deg) over 60% of the page width, the
  // roll circumference (2*pi*R = 7.85) exceeded the page width
  // and the tail wrapped onto the roll's back -- Miller's
  // recording shows the cover as a cylinder with the art imaged
  // twice. The falsification gate had listed "tube at 50%
  // phase" as a PASS: the acceptance target itself was wrong
  // (diagnosis: folia-deploy/card-v15-diagnosis/REPORT.md).
  // V15 keeps the same curlMap field and the -z roll direction
  // but swaps the parameter family for an EDGE curl: the sheet
  // body stays flat and only the free-edge segment bends --
  // env = sin^2(pi*p) (C1 at both rest poses), Phi peaks at
  // 1.15 rad (65.9 deg), the arc peaks at 0.803 (10.7% of the
  // page width, at e = 0.809) and the flat run never drops
  // below 6.54 (87.2%). Phi < 90 deg everywhere, so the field's
  // x stays monotonic: the sheet can never self-intersect or
  // form a tube. Both rest poses are the identity map
  // (env = 0, Phi = 0, arc = 0, a = 7.15), bit-identical to
  // v14's, so the approved stills are untouched.
  // The ?curllow=1 downgrade is RETIRED: its clamps have no
  // solution inside this family (proven in the diagnosis).
  var curlCur = { env: 0, R: 2.4, Phi: 0, arc: 0, a: 7.15, tail: 0.35 };
  function curlParamsFor(p){
    p = THREE.MathUtils.clamp(p, 0, 1);
    var q = Math.sin(Math.PI * p);
    var e = q * q;                        // C1 at both rest poses
    var R   = 2.4 - 1.78 * e;             // 2.4 -> 0.62 at peak
    var Phi = 1.15 * Math.pow(e, 1.5);    // peak 1.15 rad = 65.9 deg
    var arc = R * Phi;                    // peak 0.803 = 10.7% of width
    var tail = 0.15 + 0.20 * (1 - e) * (1 - e);  // 0.35 at rest, 0.15 at peak
    var a = 7.5 - arc - tail;             // flat run >= 6.54 = 87.2%
    return { env: e, R: R, Phi: Phi, arc: arc, a: a, tail: tail };
  }
  // JS mirror of the shader's curlMap (midline only): returns
  // [X, Z, psi] for arc position s under the CURRENT curlCur.
  // Used by computeSquashY's cand() -- the gate's prescription,
  // identical in form to gateCurlPoint/gateSquashY.
  function curlPointJS(s){
    var a = curlCur.a, R = curlCur.R, Phi = curlCur.Phi, arc = curlCur.arc;
    if (s <= a) return [s, 0, 0];
    if (s <= a + arc){
      var ph = (s - a) / R;
      return [a + R * Math.sin(ph), -R * (1 - Math.cos(ph)), ph];
    }
    var t = s - a - arc;
    return [a + R * Math.sin(Phi) + t * Math.cos(Phi),
            -R * (1 - Math.cos(Phi)) - t * Math.sin(Phi), Phi];
  }

  // ================= SAMPLE FIX (round 10): airborne page containment =================
  // Miller's slow-drag verdict, third round on the same symptom:
  // mid-flip the turning page stands TALLER than the book -- its
  // silhouette pokes past the static body's top and bottom edges
  // (dark slabs in his captures at ~36 / ~86 / ~99 degrees). The
  // round-9 clamp only trimmed the art planes' bleed, and the
  // round-8 z-ease only removed the 0.72 tunnel offset; neither
  // touches the real mechanism, measured this round by rendering
  // the frozen pose three ways (full / cover hidden / book
  // hidden) and counting cover pixels outside the static band:
  // the page is a rigid sheet swinging on a vertical spine, so
  // mid-swing its free edge rides up to ~7.5 units closer to the
  // camera than the spine plane and PERSPECTIVE MAGNIFIES the
  // whole sheet (baseline: 21k pixels outside the band at
  // p=0.08, 16k at p=0.2, 2.1k at edge-on; every sheet of the
  // stack contributes -- back plate, board, art layers, liner --
  // plus the depth mask eats a strip below the band). No single
  // mesh is rogue, so no mesh gets trimmed: instead the sheet's
  // Y is scaled by the exact factor that puts its projected
  // silhouette back inside the static band, computed closed-loop
  // from the live camera each frame (project the stack's top /
  // bottom edge candidates and the page boards' band, take the
  // ratio). The factor is 1 whenever the sheet is not magnified,
  // and a window keeps it exactly 1 at the closed rest pose, so
  // the approved closed still is bit-identical; only the airborne
  // phase is compensated. Gesture and spring parameters are not
  // touched (k=130, d=19.5 stand).
  var squashVec = new THREE.Vector3();
  function squashProjY(obj, x, y, z){
    squashVec.set(x, y, z);
    obj.localToWorld(squashVec);
    squashVec.project(camera);
    return squashVec.y;
  }
  var SQUASH_XS = [-3.78, -2.5, -1.25, 0, 1.25, 2.5, 3.78];
  // V11-A: the closed-loop scalar is computed exactly as the
  // round-10 CPU squash computed it (same window, same candidate
  // sets, same 0.985 headroom -- the aging candidates are gone
  // with the aging mesh; its silhouette was coplanar with the
  // board front, which is still sampled). Two changes only: the
  // matrix refresh is scoped to tiltGroup (it contains every
  // object projected here; the renderer refreshes the full scene
  // once per frame anyway), and the result is RETURNED for the
  // uSquashY vertex uniform instead of being written to
  // coverInner.scale.y. The static arch boundary (depth mask,
  // clampToCard) is untouched and still guards the layers; this
  // scalar guards the whole sheet's silhouette, the second
  // containment the source measurements demand.
  function computeSquashY(){
    var p = THREE.MathUtils.clamp(-ang.v / Math.PI, 0, 1);
    // Window: exactly 1 at the closed rest pose (approved still
    // untouched), fully engaged by p=0.055.
    var wIn = THREE.MathUtils.smoothstep(p, 0.008, 0.055);
    if (wIn <= 0 || !readyFlag) return 1;
    tiltGroup.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    var bandTop = -Infinity, bandBot = Infinity, v;
    [leftBoard, rightBoard].forEach(function(bd){
      [-3.78, 3.78].forEach(function(x){
        v = squashProjY(bd, x, 6.48, 0.19); if (v > bandTop) bandTop = v;
        v = squashProjY(bd, x, -6.48, 0.19); if (v < bandBot) bandBot = v;
        v = squashProjY(bd, x, 6.48, -0.03); if (v > bandTop) bandTop = v;
        v = squashProjY(bd, x, -6.48, -0.03); if (v < bandBot) bandBot = v;
      });
    });
    v = squashProjY(spine, 0, 6.45, 0.17); if (v > bandTop) bandTop = v;
    v = squashProjY(spine, 0, -6.45, 0.17); if (v < bandBot) bandBot = v;
    var covTop = -Infinity, covBot = Infinity, A = bendACur;
    function cand(x, y, z){
      var bx, bz;
      if (CURL_ON){
        // V14: candidates ride the curl mapping (the gate's
        // cand, verbatim in form): (s, h) from the coverInner
        // point, mapped point back in coverInner coords. The
        // sine-field cand must not survive -- it would size the
        // squash for a sheet that is no longer there.
        var cs = x + 3.75, ch = z - CURL_ZREF;
        var cp = curlPointJS(cs);
        bx = cp[0] - 3.75 + ch * Math.sin(cp[2]);
        bz = CURL_ZREF + cp[1] + ch * Math.cos(cp[2]);
      } else {
        var u = (x + 3.75) / 7.5; u = u < 0 ? 0 : u > 1 ? 1 : u;
        var s = Math.sin(Math.PI * Math.pow(u, 1.12));
        bx = x - A * 0.10 * s * u; bz = z + A * s;
      }
      var pr = squashProjY(coverInner, bx, y, bz);
      if (y > 0){ if (pr > covTop) covTop = pr; } else if (pr < covBot) covBot = pr;
    }
    SQUASH_XS.forEach(function(x){
      cand(x, 6.48, boardFront.position.z); cand(x, -6.48, boardFront.position.z);
      cand(x, 6.48, boardBack.position.z); cand(x, -6.48, boardBack.position.z);
    });
    [-3.75, 0, 3.75].forEach(function(x){
      cand(x, 6.45, back.position.z); cand(x, -6.45, back.position.z);
      cand(x, 6.45, liner.position.z); cand(x, -6.45, liner.position.z);
    });
    [-3.74, 0, 3.74].forEach(function(x){
      cand(x, 6.44, 1.40); cand(x, -6.44, 1.40);
    });
    // the depth mask is invisible but its depth footprint counts:
    // keep its edge inside the band too
    [-5, -2.5, 0, 2.5, 5].forEach(function(x){
      cand(x, 6.70, mask.position.z); cand(x, -6.70, mask.position.z);
    });
    if (!(covTop > 0) || !(covBot < 0) || !(bandTop > 0) || !(bandBot < 0))
      return 1;
    var sNeed = Math.min(1, bandTop / covTop, bandBot / covBot);
    var s = 1 - (1 - sNeed * 0.985) * wIn;
    return THREE.MathUtils.clamp(s, 0.6, 1);
  }
  // The ONLY per-frame CPU work left in the flip path (DS 3.4):
  // springs and gestures are untouched -- ang.v remains the
  // single state source, and this writes its consequences into
  // the two shared uniforms the card materials read. Grabbing the
  // cover mid-flight (gst.cover writes ang.v directly) is
  // reflected next frame with no extra synchronisation.
  function updateCardUniforms(){
    // V14 order: curl params first (computeSquashY's cand reads
    // curlCur), shared uniforms, the live-z registry (the stack
    // lock wrote position.z earlier this tick), the normalMap
    // degrade switch, then the squash scalar.
    var lp0 = THREE.MathUtils.clamp(-ang.v / Math.PI, 0, 1);
    var cp = curlParamsFor(lp0);
    curlCur = cp;
    cardU.uCurlEnv.value = CURL_ON ? cp.env : 0;
    cardU.uCurlA.value = cp.a;
    cardU.uCurlR.value = cp.R;
    cardU.uCurlPhi.value = cp.Phi;
    cardU.uCurlArc.value = cp.arc;
    window.__curl = { env: Math.round(cp.env * 1000) / 1000,
      R: Math.round(cp.R * 1000) / 1000,
      Phi: Math.round(cp.Phi * 1000) / 1000,
      a: Math.round(cp.a * 1000) / 1000,
      arc: Math.round(cp.arc * 1000) / 1000 };
    var A = CURL_ON ? 0 : bendAmplitude();
    bendACur = A;
    cardU.uBendA.value = A;
    window.__bendA = Math.round(A * 1000) / 1000;
    for (var lzi = 0; lzi < liveZRegistry.length; lzi++)
      liveZRegistry[lzi].u.value = liveZRegistry[lzi].o.position.z;
    if (CURL_NM_OFF){
      var nmv = cp.env > 0.001 ? 0 : 1;
      if (nmv !== updateCardUniforms._nmv){
        updateCardUniforms._nmv = nmv;
        for (var nmi = 0; nmi < artMats.length; nmi++)
          artMats[nmi].normalScale.set(nmv, nmv);
      }
    }
    var s = computeSquashY();
    cardU.uSquashY.value = s;
    window.__squash = Math.round(s * 1000) / 1000;
    // V13: liner sweep fade. Late in the opening swing (and,
    // symmetrically, early in the closing one) the folded-back
    // cover crosses IN FRONT of the left page before its tunnel
    // offset tucks it behind: for ~a tenth of the swing the
    // cream liner sweeps across the fireplace illustration at
    // full key light -- the white flash in Miller's captures.
    // The liner (and the cover's star/snow points, which ride
    // in front of it from this side) fade down while the cover
    // is in that crossing zone and return as it tucks behind
    // the page. A pure function of hinge progress like the
    // squash and the tunnel ease, so drags, reversals and both
    // directions behave identically, and both rest poses sit at
    // exactly 1 (the open rest hides the liner behind the page
    // anyway; the closed rest never shows it).
    var lp = THREE.MathUtils.clamp(-ang.v / Math.PI, 0, 1);
    // fade-back ends at 0.995, not 0.985: the cover is still
    // visibly in front of the page until ~0.97 of the swing
    // (the tunnel dive completes at 1.0 but the sheet clears
    // the page's face earlier only in z, not in screen space),
    // and a half-faded liner at 0.95 still creams the page.
    var sweep = THREE.MathUtils.smoothstep(lp, 0.60, 0.74)
      * (1 - THREE.MathUtils.smoothstep(lp, 0.965, 0.995));
    var lVis = 1 - 0.88 * sweep;
    liner.material.opacity = lVis;
    window.__linerOp = Math.round(lVis * 1000) / 1000;
    var fxF = 0.25 + 0.75 * lVis;
    [starPts, snowBack, snowFront].forEach(function(pt){
      var u = pt.material.uniforms.uBase;
      if (u){
        if (u.__v13base === undefined) u.__v13base = u.value;
        u.value = u.__v13base * fxF;
      }
    });
    // V13: back-plate rim overlay (see the rimPlate block):
    // fully on through the spill-prone middle of the swing,
    // exactly 0 at both rest poses so the approved stills are
    // untouched. Same progress-pure shape as the fades above.
    rimPlateMat.opacity = THREE.MathUtils.smoothstep(lp, 0.04, 0.16)
      * (1 - THREE.MathUtils.smoothstep(lp, 0.92, 0.985));
    rimPlateBackMat.opacity = rimPlateMat.opacity;
    window.__rimOp = Math.round(rimPlateMat.opacity * 1000) / 1000;
  }

  // ================= SAMPLE FIX (round 7): layer lock =================
  // Miller's mid-flip verdict: inside one page the illustration
  // layers slid against each other and their hard alpha-cut edges
  // showed -- "stickers pasted on top of each other". The slide
  // is parallax: cover layers span z 0..1.35 and the interior
  // diorama z 0.32..1.18, and during the swing the camera dollies
  // ~18 units, the spread shifts and the whole book tilts, so
  // every z-step becomes a screen-space offset. Fix: while ANY
  // page motion is in progress (hinge away from a rest pose,
  // hinge / tilt velocity, a finger down), each stack's depth
  // compresses toward its base plane (factor -> 0.06) so a page
  // moves as ONE rigid sheet; when everything settles the factor
  // returns to exactly 1 and the authored depth is restored
  // bit-for-bit. Pure presentation function of the existing
  // state -- no gesture or spring parameter is touched. Board,
  // mask, rule, aging and liner get a small lift while compressed
  // so the frame rides just above the flattened art (their
  // extruded / shape surfaces follow the bend only coarsely; the
  // lift keeps a coarse surface from dipping into the sheet).
  var stackItems = [];
  var stackS = 1;
  var lastStackS = -1, stackForce = true;
  function stackLiftOf(pairs, o){
    if (!pairs) return 0;
    for (var i = 0; i < pairs.length; i++) if (pairs[i][0] === o) return pairs[i][1];
    return 0;
  }
  function stackWalk(rootObj, grp, refFn, liftPairs, prune){
    stackForce = true;   // new items must get one write pass
    (function walk(o, depth){
      for (var k = 0; k < o.children.length; k++){
        var ch = o.children[k];
        if (prune && prune(ch)) continue;
        // V14 (gate finding, card-curl-gate/REPORT.md): baseZ is
        // captured ONCE per object, ever. Re-registration used to
        // recapture from the LIVE position.z -- finishCoverBuild
        // re-runs stackRegisterCoverStatic on every cover switch,
        // and if that rebuild completed mid-flip (stackS < 1) the
        // already-compressed z was captured as the authored value
        // and the static stack never returned to its true z at
        // rest (the gate's first runs measured an effective
        // ~0.013 in place of 0.06, mask and liner crushed onto
        // the same plane). First captures are always authored:
        // freshly built objects have never been written by
        // applyStackLock (it only writes registered items), and
        // the static stack's first registration runs at stackS=1.
        if (ch.userData.__sbz === undefined) ch.userData.__sbz = ch.position.z;
        stackItems.push({ obj: ch, baseZ: ch.userData.__sbz, grp: grp,
          ref: refFn(depth + 1), lift: stackLiftOf(liftPairs, ch) });
        walk(ch, depth + 1);
      }
    })(rootObj, 0);
  }
  function stackDrop(grp){
    for (var i = stackItems.length - 1; i >= 0; i--)
      if (stackItems[i].grp === grp) stackItems.splice(i, 1);
  }
  var COVER_LIFTS = null;
  function stackRegisterCoverStatic(){
    stackDrop('covStatic');
    stackWalk(coverInner, 'covStatic', function(){ return 0; }, COVER_LIFTS,
      function(ch){ return ch === coverLayersGroup; });
  }
  function applyStackLock(dt){
    var p = THREE.MathUtils.clamp(-ang.v / Math.PI, 0, 1);
    var motion = Math.sin(Math.PI * p);
    var hv = Math.min(1, Math.abs(ang.vel) * 0.30);
    if (hv > motion) motion = hv;
    var tv = Math.min(1, (Math.abs(tiltV.rx) + Math.abs(tiltV.ry)) * 1.5);
    if (tv > motion) motion = tv;
    if (typeof gst !== 'undefined' && gst){
      var gm = gst.cover ? 0.85 : 0.45;
      if (gm > motion) motion = gm;
    }
    // V14 (DS 1.3 + reconcile): the lock is also driven by the
    // curl envelope. Hinge motion alone leaves windows (slow
    // release tails, velocity decay) where the roll is already
    // wound but the stack is still thick -- at stackS 0.7 the
    // stack measures 1.27 thick against R ~2, a ~64% radius
    // spread across layers. Union form: whichever driver is
    // stronger wins. At both rest poses env = 0 and motion = 0,
    // so the approved stills keep target = 1 exactly.
    var envDrive = CURL_ON
      ? THREE.MathUtils.smoothstep(Math.pow(Math.sin(Math.PI * p), 0.85), 0.02, 0.10)
      : 0;
    var target = 1 - 0.94 * Math.max(motion, envDrive);
    stackS += (target - stackS) * Math.min(1, dt * 9);
    if (Math.abs(target - stackS) < 0.002) stackS = target;
    window.__stackS = Math.round(stackS * 1000) / 1000;
    // V11-A (DS 3.3): at rest stackS sits on target indefinitely;
    // the old code still rewrote every item's z each frame,
    // dirtying every matrix in both stacks for nothing. Skip the
    // write pass when the factor has not moved; stackWalk /
    // stackDrop force one pass after a rebuild so fresh items
    // still receive their compressed z.
    if (!stackForce && Math.abs(stackS - lastStackS) < 1e-4) return;
    lastStackS = stackS;
    stackForce = false;
    for (var i = 0; i < stackItems.length; i++){
      var it = stackItems[i];
      it.obj.position.z = it.ref + (it.baseZ - it.ref) * stackS + it.lift * (1 - stackS);
    }
  }

  // SAMPLE FIX (round 8c): lifts are ZERO. The round-7 lift was
  // insurance against the board/rule dipping into the flattened
  // art mid-swing, but the round-8 bisect proved it is itself an
  // artifact source: with lift and bend both active, the board's
  // top frame strip floats off the sheet past vertical -- the
  // detached flap in the held-drag captures
  // (shots/round8/bisect/) and the white flare at the top of
  // Miller's recording. The board and rule are contour-
  // triangulated rings whose bend error at the current
  // amplitude is ~0.002, so the insurance buys nothing: with
  // lifts at zero the mid pose, an injected -0.9 rad pose and
  // the held drag all show the frame riding on the art with no
  // dip, no poke-through and no flap. The lift mechanism stays
  // in place (values are data), zeroed.
  // V15: the S board's parts must ride as ONE rigid body
  // under the lock. The lock scales every position.z toward
  // 0 by stackS; the extrude carried its cap separation
  // (1.49..1.67) inside its geometry for free, but the S
  // parts are separate meshes -- uncompensated, their
  // separation would shrink to 0.18*stackS while the wall
  // bands keep their 0.18 span and poke out of both faces
  // mid-flip. The lift term lift*(1-stackS) closes exactly
  // that gap: front lift 0.18, back lift 0, bands (mid-plane
  // 1.58) lift 0.09 hold the separation at 0.18 and the
  // bands centred at every stackS. This is NOT the retired
  // round-7 board lift (that raised the whole board off the
  // art -- an artifact source); this only holds one board
  // together, and the stack's own compression is untouched.
  COVER_LIFTS = [[back, 0], [mask, 0], [boardFront, 0.18],
    [boardBack, 0], [boardWall, 0.09], [boardTunnel, 0.09],
    [liner, 0]];

  // ================= STATE: tilt + open/close springs =================
  var tan19 = Math.tan(THREE.MathUtils.degToRad(19));
  var distClosed = 0, distOpen = 0;
  // V12.1 FRAMING ANCHOR (Miller's recording, 2026-12-06): the
  // fit distances are derived from the aspect captured at load,
  // refreshed only when the WIDTH changes (rotation, split
  // view). A pure height change is browser / webview chrome
  // showing or hiding, and the old live-(W/H) fit recomposed the
  // card from it: H 844 -> 663 moved distClosed 27.10 -> 21.41,
  // so after one open/close the shut card sat ~1.27x larger,
  // cropped on all four sides, and never returned. onResize
  // still resizes the renderer and updates camera.aspect on any
  // size change; only the fit distances anchor.
  var fitAspect = W / H;
  function fitDists(){
    // SAMPLE: tighter fits -- the live +1.5 margin on a 16.6 fit
    // width left the open spread at ~37% of a portrait phone's
    // height, floating in void. 15.85 fit / +0.55 margin puts the
    // open spread at ~94% of screen width on 390x844.
    distClosed = Math.max(13.6/(2*tan19), 8.45/(2*tan19*fitAspect)) + 0.55;
    distOpen = Math.max(13.6/(2*tan19), 15.85/(2*tan19*fitAspect)) + 0.55;
  }
  fitDists();
  function spring(v, t){ return { v: v, t: t, vel: 0 }; }
  // V12: springs are parameterised the UIKit way -- response
  // (seconds) and dampingRatio -- and integrated in closed form
  // (see springAxis below), so the same release state produces
  // the same trajectory at 120Hz, 60Hz or 30Hz. Values keep the
  // old tuning's character: the old hinge spring (k=130, c=19.5)
  // was omega=11.4 rad/s, zeta=0.855; the framing springs
  // (k=60, c=15) omega=7.7, zeta=0.97; tilt (k=90, c=14)
  // omega=9.5, zeta=0.74.
  var ANG_RESP = 0.5, ANG_ZETA = 0.85;    // hinge: near-critical, a breath of overshoot
  var CAM_RESP = 0.8, CAM_ZETA = 0.95;    // camera / shift framing
  var TILT_RESP = 0.66, TILT_ZETA = 0.75; // tilt keeps its livelier old feel
  var tiltT = { rx: -0.05, ry: 0.10 }, tiltC = { rx: -0.05, ry: 0.10 }, tiltV = { rx: 0, ry: 0 };
  var ang = spring(0, 0);              // hinge angle: 0 closed -> -PI open
  var cam = spring(distClosed, distClosed);
  var shX = spring(-3.75, -3.75);      // framing shift: cover centred when closed
  var shY = spring(0, 0);               // SAMPLE: open spread settles down onto the surface
  var isOpen = false;
  function setOpen(o, vel){
    if (o) flushLetter();
    isOpen = o;
    // Canonical end pose: every open/close settles to the same
    // tilt, so a reopen never inherits the last drag's lean
    // (two opens used to frame differently, wide vs narrow).
    tiltT.rx = o ? 0 : -0.05;
    tiltT.ry = o ? 0 : 0.10;
    ang.t = o ? -Math.PI : 0;
    if (typeof vel === 'number') ang.vel = THREE.MathUtils.clamp(vel, -9, 9);
    cam.t = o ? distOpen : distClosed;
    shX.t = o ? 0 : -3.75;
    shY.t = o ? -0.45 : 0;
  }
  function snapAll(){
    ang.v = ang.t; ang.vel = 0;
    cam.v = cam.t; cam.vel = 0;
    shX.v = shX.t; shX.vel = 0;
    shY.v = shY.t; shY.vel = 0;
    tiltC.rx = tiltT.rx; tiltC.ry = tiltT.ry; tiltV.rx = 0; tiltV.ry = 0;
  }
  if (pose === 'flat' || pose === 'closed'){
    tiltT.rx = 0; tiltT.ry = 0; snapAll();
  } else if (pose === 'mid'){
    ang.t = -1.66;
    cam.t = distClosed + (distOpen - distClosed) * 0.45;
    shX.t = -3.75 + 3.75 * 0.45;
    tiltT.rx = -0.06; tiltT.ry = 0.18;
    snapAll();
  } else if (pose === 'open'){
    setOpen(true);
    tiltT.rx = 0; tiltT.ry = 0;
    snapAll();
  } else if (pose === 'tilt'){
    setOpen(true);
    tiltT.rx = -0.15; tiltT.ry = 0.40;
    snapAll();
  }
  if (!pose){
    // ---- gestures (V12: the iOS interaction model, replacing
    // the round-<=11 hand-rolled one). Three root causes fixed:
    // 1) NO DEAD ZONE. The old grab threshold was 90px: the first
    //    90px of horizontal travel only tilted, then the grab
    //    re-zeroed at grabX and threw that travel away, so the
    //    page started moving late and from the wrong place. Now
    //    ~8px of horizontally-dominant travel grabs the cover
    //    (8px only separates tap from drag, as in UIKit), and the
    //    mapping is anchored at the gesture's start point, so no
    //    travel is ever discarded.
    // 2) GEOMETRY-DERIVED GAIN. The old gain (PI per 230px) had
    //    nothing to do with the card: the cover's edge outran or
    //    lagged the finger. Now the hinge angle is SOLVED from
    //    the finger: the cover's free edge (hinge-local x=7.5) is
    //    projected to screen space through the live camera, and
    //    the angle is the one that puts the edge's screen x where
    //    the finger has carried it (edge x at grab + finger
    //    displacement). Dragging one projected card width turns
    //    the full half-circle, from either end. Past both ends
    //    the existing rubber band still applies.
    // 3) VELOCITY FROM A TIME WINDOW. The old per-event EMA with
    //    a 1ms dt floor spiked, and a >90ms pause before release
    //    was patched with a x0.25 fudge. Now velocity is
    //    displacement/time over the last ~100ms of (t, angle)
    //    samples -- the UIPanGestureRecognizer model. A held
    //    pause naturally reads ~0 because the release instant
    //    itself is sampled. Release projects angle + vel*G_PROJ,
    //    G_PROJ = ANG_RESP * 0.4 (the spring's own timescale).
    // A tap still toggles; grabbing mid-flight stays continuous
    // because the mapping anchors on the CURRENT angle's edge.
    var G_GRAB_PX = 8;          // tap/drag separation only
    var G_PROJ = ANG_RESP * 0.4; // release projection time, s
    var gst = null;             // active gesture (also read by tick)
    var lastRelVel = 0;         // last release velocity (debug)
    function gRubber(a){
      if (a < -Math.PI) return Math.max(-Math.PI - 0.35, -Math.PI + (a + Math.PI) * 0.35);
      if (a > 0) return Math.min(0.35, a * 0.35);
      return a;
    }
    // -- cover-edge projection (hinge-local -> CSS px) --
    var _pv = new THREE.Vector3();
    function projX(x, y, z){
      _pv.set(x, y, z).applyMatrix4(shiftGroup.matrixWorld).project(camera);
      return (_pv.x * 0.5 + 0.5) * W;
    }
    function hingeScreenX(){ return projX(0, 0, 0); }
    function edgeScreenX(a){
      // free edge, hinge-local (7.5, 0, 0.72) swung by angle a
      var c = Math.cos(a), s = Math.sin(a);
      return projX(7.5 * c + 0.72 * s, 0, -7.5 * s + 0.72 * c);
    }
    function angleForEdgeX(tx, cur){
      var hx = hingeScreenX();
      var wpx = edgeScreenX(0) - hx;   // projected card width, px
      if (!(wpx > 30)) return cur;     // degenerate view: hold
      var cv = (tx - hx) / wpx;        // cos(angle) the finger asks for
      if (cv >= 1) return gRubber((cv - 1) * Math.PI);
      if (cv <= -1) return gRubber(-Math.PI - (-1 - cv) * Math.PI);
      return -Math.acos(cv);
    }
    // velocity over the trailing ~100ms of samples, rad/s
    function windowVel(sm, now){
      if (sm.length < 2) return 0;
      var i0 = sm.length - 1;
      while (i0 > 0 && now - sm[i0 - 1].t <= 100) i0--;
      if (i0 === sm.length - 1){
        // nothing but the newest sample inside the window: the
        // finger paused. A short pause (<160ms) still resolves
        // against the previous sample (whose angle is unchanged,
        // so this reads ~0); a longer one means the pan stopped.
        if (now - sm[sm.length - 2].t > 160) return 0;
        i0 = sm.length - 2;
      }
      var a0 = sm[i0], a1 = sm[sm.length - 1];
      var dt = (a1.t - a0.t) / 1000;
      if (dt < 0.008) return 0;
      return (a1.a - a0.a) / dt;
    }
    holder.addEventListener('pointerdown', function(e){
      preheatTextures();
      if (gst) return;
      gst = { id: e.pointerId, ptype: e.pointerType,
              x0: e.clientX, y0: e.clientY, px: e.clientX, py: e.clientY,
              moved: 0, t0: performance.now(), cover: false,
              tilt0: { rx: tiltT.rx, ry: tiltT.ry },
              grabFingerX: 0, edge0: 0, samples: null, vel: ang.vel };
    });
    window.addEventListener('pointermove', function(e){
      if (!gst) return;
      if (e.pointerId !== gst.id) return;
      if (e.buttons === 0 && !gst.cover && gst.ptype === 'mouse'){ gst = null; return; }
      var dx = e.clientX - gst.px, dy = e.clientY - gst.py;
      gst.px = e.clientX; gst.py = e.clientY;
      gst.moved += Math.abs(dx) + Math.abs(dy);
      var tdx = e.clientX - gst.x0, tdy = e.clientY - gst.y0;
      if (!gst.cover && !(typeof window.__noCoverDrag === 'function' && window.__noCoverDrag()) && Math.abs(tdx) >= G_GRAB_PX && Math.abs(tdx) > 1.6 * Math.abs(tdy)){
        gst.cover = true;
        // Anchor on the gesture START (x0), not on this event:
        // the 8px already travelled counts toward the flip.
        gst.grabFingerX = gst.x0;
        gst.edge0 = edgeScreenX(ang.v);
        gst.samples = [{ t: performance.now(), a: ang.v }];
        tiltT.rx = gst.tilt0.rx; tiltT.ry = gst.tilt0.ry;
      }
      if (gst.cover){
        var now = performance.now();
        var na = angleForEdgeX(gst.edge0 + (e.clientX - gst.grabFingerX), ang.v);
        ang.v = na;
        gst.samples.push({ t: now, a: na });
        if (gst.samples.length > 32) gst.samples.shift();
        gst.vel = windowVel(gst.samples, now);
        ang.vel = gst.vel;   // live velocity: release is continuous
      } else {
        tiltT.ry = THREE.MathUtils.clamp(tiltT.ry + dx * 0.005, -0.55, 0.55);
        tiltT.rx = THREE.MathUtils.clamp(tiltT.rx + dy * 0.005, -0.5, 0.5);
      }
    });
    function gEnd(commit){
      if (!gst) return;
      var g = gst;
      gst = null;
      if (g.cover){
        // Sample the release instant itself: a finger that
        // paused before lifting reads ~0 velocity on its own.
        g.samples.push({ t: performance.now(), a: ang.v });
        var rv = THREE.MathUtils.clamp(windowVel(g.samples, performance.now()), -9, 9);
        lastRelVel = rv;
        setOpen(ang.v + rv * G_PROJ < -Math.PI / 2, rv);
      } else if (commit && Math.hypot(g.px - g.x0, g.py - g.y0) < 10 && performance.now() - g.t0 < 600){
        setOpen(!isOpen);
      }
    }
    window.addEventListener('pointerup', function(e){ if (gst && e.pointerId !== gst.id) return; gEnd(true); });
    window.addEventListener('pointercancel', function(e){ if (gst && e.pointerId !== gst.id) return; gEnd(false); });
    window.__openDebug = function(){
      return { ang: Math.round(ang.v * 1000) / 1000,
               vel: Math.round(ang.vel * 1000) / 1000,
               target: ang.t, isOpen: isOpen,
               cover: !!(gst && gst.cover),
               dragVel: gst ? Math.round(gst.vel * 1000) / 1000 : 0,
               hingeX: Math.round(hingeScreenX() * 10) / 10,
               edgeX: Math.round(edgeScreenX(ang.v) * 10) / 10,
               cardWpx: Math.round((edgeScreenX(0) - hingeScreenX()) * 10) / 10,
               relVel: Math.round(lastRelVel * 1000) / 1000 };
    };
  }

  window.CardAPI = {
    setData: function(d){
      if (!d) return;
      var changed = false;
      for (var k in d){ if (DATA[k] !== d[k]){ DATA[k] = d[k]; changed = true; } }
      if (changed || letterDirty) scheduleLetter();
    },
    getData: function(){
      return { to: DATA.to, msg: DATA.msg, from: DATA.from, dateOpt: DATA.dateOpt };
    },
    setCover: function(cv){ setCover(cv); DATA.cv = CUR_CV; },
    getCover: function(){ return CUR_CV; },
    coverReady: function(){ return readyFlag; },
    setOpen: setOpen,
    isOpen: function(){ return isOpen; },
    captureCover: function(){
      flushLetter();
      // V11-A (DS 3.4): the bend/squash now live in uniforms, so
      // refresh them for the current state before rendering, or
      // the capture shows a different pose than the screen.
      updateCardUniforms();
      var sRx = tiltC.rx, sRy = tiltC.ry;
      hinge.rotation.y = 0;
      camera.position.set(0, 0, distClosed);
      shiftGroup.position.x = -3.75;
      tiltGroup.rotation.set(0, 0, 0);
      renderer.render(scene, camera);
      var url = renderer.domElement.toDataURL('image/png');
      tiltC.rx = sRx; tiltC.ry = sRy;
      return url;
    }
  };

  // Fit follows the holder: rotation, browser chrome showing or
  // hiding, split view -- camera aspect and both framing distances
  // are recomputed by the same rule at every size, so the first
  // reveal, a reopen and a post-rotation view all frame the card
  // identically (before this, size was read once at init and any
  // later viewport change left the card cropped or shrunk).
  function onResize(){
    var nw = holder.clientWidth, nh = holder.clientHeight;
    if (!nw || !nh || (nw === W && nh === H)) return;
    // V12.1: only a width change re-anchors the fit (see
    // fitAspect above); a height-only change is chrome.
    if (nw !== W) fitAspect = nw / nh;
    W = nw; H = nh;
    renderer.setSize(W, H);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    fitDists();
    fxPx = (H * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(19)));
    [starPts, snowBack, snowFront].forEach(function(p){
      if (p) p.material.uniforms.uPx.value = fxPx; });
    if (winSnowMat) winSnowMat.uniforms.uPx.value = fxPx;
    if (!(typeof gst !== 'undefined' && gst && gst.cover)){
      cam.t = isOpen ? distOpen : distClosed;
      if (pose) snapAll();
    }
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', function(){ setTimeout(onResize, 60); });

  var clock = new THREE.Clock();
  var fxT = 0;
  // V12: exact step of a damped harmonic oscillator (closed
  // form), parameterised the UIKit way (response / dampingRatio).
  // The old stepSpring ran semi-implicit Euler on the raw frame
  // dt: at stiffness 130 the trajectory depended on frame rate
  // -- 60Hz and 120Hz ProMotion genuinely produced different
  // motion, and one dropped frame bent the curve -- which is
  // also why headless verification (a few fps under SwiftShader)
  // never exercised the spring Miller's phone runs. The closed
  // form is the same spring at any dt, so what is verified is
  // what ships.
  function springAxis(x, v, target, dt, resp, zeta){
    if (!(dt > 0)) return [x, v];
    var w0 = 2 * Math.PI / resp;
    var dx = x - target, x1, v1;
    if (zeta < 1){
      var wd = w0 * Math.sqrt(1 - zeta * zeta);
      var e = Math.exp(-zeta * w0 * dt);
      var c = Math.cos(wd * dt), s = Math.sin(wd * dt);
      var B = (v + zeta * w0 * dx) / wd;
      x1 = e * (dx * c + B * s);
      v1 = e * ((B * wd - zeta * w0 * dx) * c - (dx * wd + zeta * w0 * B) * s);
    } else if (zeta === 1){
      var e1 = Math.exp(-w0 * dt);
      var B1 = v + w0 * dx;
      x1 = e1 * (dx + B1 * dt);
      v1 = e1 * (v - w0 * B1 * dt);
    } else {
      var sq = Math.sqrt(zeta * zeta - 1);
      var r1 = -w0 * (zeta - sq), r2 = -w0 * (zeta + sq);
      var C1 = (v - r2 * dx) / (r1 - r2), C2 = dx - C1;
      var ea = Math.exp(r1 * dt), eb = Math.exp(r2 * dt);
      x1 = C1 * ea + C2 * eb;
      v1 = C1 * r1 * ea + C2 * r2 * eb;
    }
    // rest snap: the closed form asymptotes but never lands;
    // settle exactly so rest-state logic (stack lock, page
    // visibility) sees a truly still card.
    if (Math.abs(x1) < 1e-4 && Math.abs(v1) < 5e-3){ x1 = 0; v1 = 0; }
    return [target + x1, v1];
  }
  function stepSpringA(s, dt, resp, zeta){
    var r = springAxis(s.v, s.vel, s.t, dt, resp, zeta);
    s.v = r[0]; s.vel = r[1];
  }
  window.__springAxis = springAxis;   // acceptance harness hook
  function tick(){
    requestAnimationFrame(tick);
    var dt = Math.min(clock.getDelta(), 0.05);
    fxT += dt;
    fxTime.value = fxT;
    for (var bi = 0; bi < breathers.length; bi++){
      var b = breathers[bi];
      b.mat.opacity = b.base * (1 + b.amp * Math.sin(fxT * b.sp + b.ph));
    }
    if (leftPage.visible){
      for (var fi = 0; fi < flickers.length; fi++){
        var fl = flickers[fi];
        fl.mat.opacity = fl.base * (1 + fl.amp * (
          0.6 * Math.sin(fxT * fl.sp + fl.ph) +
          0.4 * Math.sin(fxT * fl.sp * 2.33 + fl.ph * 1.7)));
      }
    }
    fireLight.intensity = 10
      + 1.7 * Math.sin(fxT * 7.3) * Math.sin(fxT * 3.1 + 1.7)
      + 0.8 * Math.sin(fxT * 13.7);
    // tilt: same analytic spring family as the cover
    ['rx','ry'].forEach(function(k){
      var r = springAxis(tiltC[k], tiltV[k], tiltT[k], dt, TILT_RESP, TILT_ZETA);
      tiltC[k] = r[0]; tiltV[k] = r[1];
    });
    // open/close: iOS-weight springs -- stiff, near-critically
    // damped, a breath of overshoot; no linear tween anywhere. While
    // a finger holds the cover, the hinge is driven directly and the
    // framing (camera / shift) springs trail the finger's angle.
    if (gst && gst.cover){
      var fp = THREE.MathUtils.clamp(-ang.v / Math.PI, 0, 1);
      cam.t = distClosed + (distOpen - distClosed) * fp;
      shX.t = -3.75 + 3.75 * fp;
      shY.t = -0.45 * fp;
    } else {
      stepSpringA(ang, dt, ANG_RESP, ANG_ZETA);
    }
    stepSpringA(cam, dt, CAM_RESP, CAM_ZETA);
    stepSpringA(shX, dt, CAM_RESP, CAM_ZETA);
    stepSpringA(shY, dt, CAM_RESP, CAM_ZETA);
    // V16: commit the letter's final draw only at a rest pose
    // (no finger down, hinge spring settled) -- the texture
    // version never changes while anything is swinging (see
    // letterMaybeFinal). At the closed rest this fires before
    // the first open in the common case.
    if (letterFinalPending && !gst
        && Math.abs(ang.vel) < 0.05 && Math.abs(ang.v - ang.t) < 0.01){
      letterFinalPending = false;
      letterFinalDone = true;
      drawLetter();
    }
    ang.v = THREE.MathUtils.clamp(ang.v, -Math.PI - 0.36, 0.36);
    // Perf pass: while the card is shut the two page spreads are
    // fully hidden behind/inside the cover -- skip rasterising
    // them (and the fire light, which hangs off the left page)
    // until the hinge has actually cracked open.
    var pv = ang.v < -0.03;
    if (leftPage.visible !== pv){ leftPage.visible = pv; rightPage.visible = pv;
      spine.visible = pv; }  // spine strip belongs to the open spread too:
    // left visible while shut, at full tilt it leaks through the arch
    // window past the layer stack's edge as a blank beige bar
    // As the cover lands (last eighth of the swing) ease its
    // tunnel offset home: at rest open, an un-eased cover floats
    // ~2.5 units behind the left page and parallaxes out from
    // behind the page's edge as a grey sliver when the open book
    // is tilted. Settled, the liner rests 0.2 behind the page
    // board and the sliver is gone; closed framing is untouched
    // (the ease is a pure function of the hinge angle).
    var ofrac = THREE.MathUtils.clamp(-ang.v / Math.PI, 0, 1);
    // SAMPLE FIX (round 8): the swing no longer rides the full
    // 0.72 tunnel offset all the way around. The constant offset
    // held the flipping cover 0.72 in front of the spine plane
    // for the whole swing, so at the edge-on pose it loomed
    // toward the camera, projected larger than the spread and
    // poked past the card's outline top and bottom (Miller's
    // recording). The offset now eases 0.72 -> 0.40 across
    // p 0.12..0.55 -- 0.40 keeps the compressed back plate
    // (offset -0.06) 0.34 clear of the spine strip's corner
    // radius (0.302), so the sheet cannot slice the strip --
    // holds through the edge-on phase, then follows the original
    // landing ease into -1.32. Both rest values are unchanged
    // (0.72 closed, -1.32 open): the approved stills are
    // untouched, only the path between them changed.
    var gtt = THREE.MathUtils.clamp((ofrac - 0.88) / 0.12, 0, 1);
    var gmid = THREE.MathUtils.clamp((ofrac - 0.12) / 0.43, 0, 1);
    var zBase = 0.72 - 0.32 * (gmid * gmid * (3 - 2 * gmid));
    // V13: landing clamp on the tunnel offset's tail. In the
    // last quarter of the swing the v12 path has the offset
    // already back at ~0.72 while the sheet is still ~25-40
    // degrees off the page plane: riding the full offset that
    // close to home, perspective magnification swells the
    // sheet past the static silhouette -- the ~10px the cover
    // poked above the book's top edge in the frame before
    // landing (and the back plate's band below it). A bump
    // window over ofrac 0..0.25 (peak at 0.125, exactly 0 at
    // both ends, so the closed rest pose and everything past
    // the quarter are untouched) caps the offset at 0.46 near
    // ofrac 0.125: the sheet rides closer to the spine plane
    // through the landing and only floats out to its rest
    // offset once it is actually flat. Clearance only grows:
    // the round-8 note's binding case was offset 0.40 keeping
    // the back plate 0.34 clear of the spine corner; the cap
    // never lets the offset below 0.46 in this window.
    var landBump = Math.sin(Math.PI * THREE.MathUtils.clamp(ofrac / 0.25, 0, 1));
    landBump = Math.pow(landBump, 1.5);
    zBase = Math.min(zBase, 0.72 - 0.26 * landBump);
    coverInner.position.z = zBase - (zBase + 1.32) * (gtt * gtt * (3 - 2 * gtt));
    hinge.rotation.y = ang.v;
    contactShadow.scale.set(1 + 0.55 * ofrac, 1 + 0.30 * ofrac, 1);
    contactShadow.material.opacity = 0.95 - 0.20 * ofrac;
    contactShadow.position.x = shX.v;
    camera.position.set(0, 1.7, cam.v);
    camera.lookAt(0, -0.55, 0);
    shiftGroup.position.x = shX.v;
    shiftGroup.position.y = shY.v;
    tiltGroup.rotation.x = tiltC.rx;
    tiltGroup.rotation.y = tiltC.ry;
    eggTick(dt);
    applyStackLock(dt);
    updateCardUniforms();
    renderer.render(scene, camera);
    if (!window.__ready && readyFlag){
      window.__ready = true;
      setTimeout(preheatTextures, 700);
      postReadyInit();
    }
  }
  stackRegisterCoverStatic();
  bindBendMaterials();
  tick();
  setTimeout(function(){ window.__ready = true; postReadyInit(); }, 6000);
})();
