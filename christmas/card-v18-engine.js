(function(){
  "use strict";
  /* CARD v18 — v17 architecture, ONE change of substance: the
     cover slab is card stock now, not a board. Miller's v17
     device verdict: at rest the slab's 1.79-deep side read as a
     blank white wall and hid the inside-left. The slab is 0.26
     deep (the right board's own gauge), the front art stack is
     z-compressed into it (coverFrontGroup below), and the hinge
     lands at -170deg so the inside-left sits near-coplanar with
     the letter. Everything else — fixed base, single hinge,
     diorama on the slab's back, features — is v17 verbatim. */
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
    if (renderer.compile){
      var pvR = rightPage.visible, pvS = spine.visible;
      rightPage.visible = true; spine.visible = true;
      try { renderer.compile(scene, camera); } catch (e) {}
      rightPage.visible = pvR; spine.visible = pvS;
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
  // bleed covers the diagonal with headroom; the frame face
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

  // ---- world structure (v17): tiltGroup > shiftGroup >
  // [hinge > coverInner (the ONE moving part), rightPage (the
  // fixed base)]. There is no left page: the inside-left is the
  // cover slab's own back (coverBackGroup below).
  var tiltGroup = new THREE.Group();
  scene.add(tiltGroup);
  var shiftGroup = new THREE.Group();
  tiltGroup.add(shiftGroup);
  var hinge = new THREE.Group();          // spine axis at x=0, z=0
  shiftGroup.add(hinge);
  // OPEN_ANG: the hinge travel, 0 -> -170deg (the reference
  // project opens to ~169deg; a full -180 is never used, so the
  // cover never needs a "tuck behind" trick). V18: -160 -> -170
  // — at -160 the inside-left leaned 20deg back from the letter
  // plane and, behind the old 1.79-deep side wall, read as a
  // blank board on device; -170 leaves a 10deg lean, inside the
  // documented back-tilt allowance, with the page near-coplanar.
  var OPEN_ANG = -Math.PI * (170 / 180);
  // COVER_Z: the cover slab's CONSTANT stand-off from the spine
  // plane. The inside-left diorama rides the slab's back; its
  // deepest authored layer (i3, diorama z 1.18) lands at hinge
  // z = 1.15 - 0.14 - 1.18*0.6 = 0.30, and the deepest glow
  // planes (z 1.28) at 0.24 -- both clear of the letter board's
  // top (0.19) and the spine strip's top (0.17) at the closed
  // pose. Nothing in the frame loop ever writes
  // coverInner.position again: the offset is a build constant.
  var COVER_Z = 1.15;
  var coverInner = new THREE.Group();     // the cover slab assembly
  coverInner.position.set(3.75, 0, COVER_Z);
  hinge.add(coverInner);
  // V18: the front art stack (sky plate excluded — it stays a
  // coverInner child at fixed z) rides in this group, whose
  // z scale compresses the authored stack depth [0 .. 1.67]
  // into the thin slab's interior [-0.06 .. +0.14]:
  // z' = -0.06 + 0.12 * z. The map is affine, so every authored
  // ordering (layers, their shadow sheets at z-0.20, star
  // points, snow bands, tree glows) is preserved exactly; only
  // the parallax spacing shrinks, from board depth to card
  // stock. All front-stack mounts (coverLayersGroup, starPts,
  // snowBack, snowFront, treeGlow) target this group.
  var FRONT_ZK = 0.12, FRONT_Z0 = -0.06;
  var coverFrontGroup = new THREE.Group();
  coverFrontGroup.position.z = FRONT_Z0;
  coverFrontGroup.scale.z = FRONT_ZK;
  coverInner.add(coverFrontGroup);
  // The inside-left, riding the slab's back: rotated PI so its
  // authored faces point out of the back; z-scale 0.6 keeps the
  // closed sandwich thin (the diorama's parallax survives,
  // compressed). Children keep their authored diorama coords.
  var coverBackGroup = new THREE.Group();
  coverBackGroup.position.set(0, 0, -0.14);
  coverBackGroup.rotation.y = Math.PI;
  coverBackGroup.scale.z = 0.6;
  coverInner.add(coverBackGroup);
  var rightPage = new THREE.Group();
  rightPage.position.set(3.75, 0, 0);
  shiftGroup.add(rightPage);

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
  back.position.z = -0.10;   // v18: just inside the thin slab's back face
                             // (-0.12), clear of the compressed l1 (-0.06)
  back.scale.set(0.97, 0.97, 1); // v18: inset ~0.11 a side -- on the
                             // thick v17 slab the corner notches of the
                             // front face's alpha showed wall; on the thin
                             // slab the sight line lands on this plate, so
                             // its corners tuck inside the slab silhouette.
                             // Still underlaps the arch border (~0.38)
                             // everywhere, so no gap ring appears.
  coverInner.add(back);
  function roundedRect(p, w, h, r){
    var x=-w/2, y=-h/2;
    p.moveTo(x+r, y);
    p.lineTo(x+w-r, y); p.quadraticCurveTo(x+w, y, x+w, y+r);
    p.lineTo(x+w, y+h-r); p.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
    p.lineTo(x+r, y+h); p.quadraticCurveTo(x, y+h, x, y+h-r);
    p.lineTo(x, y+r); p.quadraticCurveTo(x, y, x+r, y);
    return p;
  }
  // V17: there is NO depth mask. In the old construction the
  // frame was a flat plane and a depth-only mask (10 x 13.4 --
  // larger than the card) had to contain the art; in the rigid
  // slab the box's own front face is the occluder and its arch
  // hole is the only opening, so containment is geometric. The
  // oversized mask also did active harm here: rigid, its 1.25
  // overhang past the free edge swung in front of the letter
  // mid-flip and depth-ate a band of it (probe-verified,
  // card-v17-study). Deleted with the rest of the v12 stack.


  // ================= V17: the board is ONE slab ==================
  // The v15 S construction (front/back cap planes + wall band +
  // arch tunnel band, held together by the stack lock) retires
  // with the rest of the curl stack. What the slab needs from
  // this section is only the arch alpha texture below: the
  // slab's front face wears it (arch = real hole, alphaTest
  // cutout), and the box itself supplies the edges and the back.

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
  // The cover board is ONE slab -- a single box whose front
  // face carries the baked frame (boardFrontMat, arch alpha and
  // all), whose edges are the paper edge, and whose back face is
  // plain page paper (the inside-left diorama rides on it via
  // coverBackGroup). This is the reference project's cover
  // construction: one box, a material array, the back face IS
  // the inside-left.
  // V18: the slab is 0.26 deep -- the right board's own gauge
  // (0.16 extrude + 2x0.03 bevel = 0.22) — front face at
  // z = +0.14, back face at z = -0.12 (the back plane is where
  // v17 had it, so coverBackGroup and every closed-pose
  // clearance behind the slab are untouched). The front art
  // stack rides compressed in coverFrontGroup (above); at the
  // -170deg rest the slab's side presents as a 0.26 edge line,
  // never as a wall.
  var slabEdgeMat = new THREE.MeshStandardMaterial({
    map: boardPaper, bumpMap: boardPaper, bumpScale: 0.35,
    roughness: 0.94, metalness: 0 });
  var slabBackMat = new THREE.MeshStandardMaterial({
    map: boardPaperPlaneTex(), bumpMap: boardPaperPlaneTex(), bumpScale: 0.2,
    roughness: 0.96, metalness: 0 });
  var coverSlab = new THREE.Mesh(
    new THREE.BoxGeometry(7.5, 12.9, 0.26),
    [slabEdgeMat, slabEdgeMat, slabEdgeMat, slabEdgeMat,
     boardFrontMat, slabBackMat]);
  coverSlab.position.z = 0.01;
  coverInner.add(coverSlab);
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
    // V17: the baked face lands on the slab's front face.
    // bt() stamps the extrude's shape-coordinate transform
    // (repeat 1/7.5, 1/12.9, offset 0.5); a box face's uv spans
    // the face 0..1 and the canvases above are drawn in face
    // space, so the transform is reset to identity.
    var bMap = bt(c, true), bRough = bt(scalarCanvas(240, 140), false),
        bMetal = bt(scalarCanvas(0, 158), false);
    [bMap, bRough, bMetal].forEach(function(t){
      t.repeat.set(1, 1); t.offset.set(0, 0);
    });
    [boardFrontMat].forEach(function(m){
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
  // the slab's front face (a texture-space arch clip cannot
  // survive parallax -- at full tilt the sight-line offset across
  // the layer stack is ~20x any workable inset, and the clip only
  // ate holes into the window). The box occludes everything
  // outside the arch: nothing of a layer can show below the
  // arch line or past the silhouette.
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
      coverFrontGroup.remove(coverLayersGroup);
      disposeGroup(coverLayersGroup);
    }
    coverLayersGroup = st.group;
    coverLayersGroup.__cv = st.myCv;
    artMats = st.artMats || [];
    // V18: same corner inset as the back plate -- one layer's
    // corner coincides with the card corner, and on the thin
    // slab it peeks through the front face's rounded-corner
    // alpha cut (the thick slab's parallax used to hide it).
    coverLayersGroup.scale.set(0.97, 0.97, 1);
    coverFrontGroup.add(coverLayersGroup);
    readyFlag = true;
    if (typeof starPts !== 'undefined' && starPts){
      var fx = !!COVERS[st.myCv].fx;
      starPts.visible = fx;
      snowBack.visible = fx;
      snowFront.visible = fx;
    }
    buildGlows();
    if (typeof eggAttachBurst === 'function') eggAttachBurst();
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
  coverFrontGroup.add(starPts);
  var snowBack = fxPoints(85,
    fxPointsMaterial(1, 0xffffff, 0xdfe9ff, 0.42, THREE.NormalBlending),
    function(){
      return [-3.15 + fxRnd() * 6.3, -5.7 + fxRnd() * 11.4,
              0.05 + fxRnd() * 0.045, fxRnd() * 6.283,
              0.20 + fxRnd() * 0.14, fxRnd() * 0.6, 0.05 + fxRnd() * 0.08];
    });
  snowBack.position.z = 0.62;
  snowBack.renderOrder = 6;
  coverFrontGroup.add(snowBack);
  var snowFront = fxPoints(55,
    fxPointsMaterial(1, 0xffffff, 0xeef3ff, 0.75, THREE.NormalBlending),
    function(){
      return [-3.15 + fxRnd() * 6.3, -5.7 + fxRnd() * 11.4,
              0.09 + fxRnd() * 0.07, fxRnd() * 6.283,
              0.28 + fxRnd() * 0.16, fxRnd() * 0.6, 0.07 + fxRnd() * 0.07];
    });
  snowFront.position.z = 1.12;
  snowFront.renderOrder = 11;
  coverFrontGroup.add(snowFront);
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
      coverFrontGroup.remove(treeGlow);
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
    coverFrontGroup.add(treeGlow);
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
    coverBackGroup.localToWorld(_eggV);
    return eggToScreen();
  }
  function eggFlameTextScreen(){
    _eggV.set(INT.flame[0], INT.flame[1] + 1.23, 1.2);
    coverBackGroup.localToWorld(_eggV);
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
  coverBackGroup.add(shL);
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
  coverBackGroup.add(iRule);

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
      coverBackGroup.remove(interiorGroup);
      disposeGroup(interiorGroup);
    }
    interiorGroup = st.group;
    interiorGroup.__cv = st.myCv;
    coverBackGroup.add(interiorGroup);
    winSnowMat = st.winSnowMat;
    preheatPass();   // SAMPLE (round 10): upload + compile the new interior before first open
    if (buildInteriorFx) buildInteriorFx();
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
  coverBackGroup.add(fireLight);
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
    ang.t = o ? OPEN_ANG : 0;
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
      if (a < OPEN_ANG) return Math.max(OPEN_ANG - 0.35, OPEN_ANG + (a - OPEN_ANG) * 0.35);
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
      // free edge, hinge-local (7.5, 0, COVER_Z) swung by angle a
      var c = Math.cos(a), s = Math.sin(a);
      return projX(7.5 * c + COVER_Z * s, 0, -7.5 * s + COVER_Z * c);
    }
    function angleForEdgeX(tx, cur){
      var hx = hingeScreenX();
      var wpx = edgeScreenX(0) - hx;   // projected card width, px
      if (!(wpx > 30)) return cur;     // degenerate view: hold
      var cv = (tx - hx) / wpx;        // cos(angle) the finger asks for
      if (cv >= 1) return gRubber((cv - 1) * Math.PI);
      if (cv <= -1) return gRubber(OPEN_ANG - (-1 - cv) * Math.PI);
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
        setOpen(ang.v + rv * G_PROJ < OPEN_ANG / 2, rv);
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
  // V18 acceptance hook: proves the architecture's two claims in
  // numbers -- (1) the fixed base never moves: the right board's
  // corners, expressed in shiftGroup space, are constants of the
  // drag; (2) the cover's only motion is the hinge rotation:
  // coverInner keeps its build-time position and the slab keeps
  // its local transform at every phase.
  var _v18a = new THREE.Vector3();
  function _v18Local(obj, x, y, z){
    _v18a.set(x, y, z);
    obj.localToWorld(_v18a);
    return shiftGroup.worldToLocal(_v18a).clone();
  }
  function _v18Screen(obj, x, y, z){
    _v18a.set(x, y, z);
    obj.localToWorld(_v18a);
    _v18a.project(camera);
    return { x: Math.round((_v18a.x * 0.5 + 0.5) * W * 100) / 100,
             y: Math.round((-_v18a.y * 0.5 + 0.5) * H * 100) / 100 };
  }
  window.__v18Debug = function(){
    return {
      ang: ang.v, hingeRotY: hinge.rotation.y,
      coverPos: [coverInner.position.x, coverInner.position.y,
                 coverInner.position.z],
      slabPos: [coverSlab.position.x, coverSlab.position.y,
                coverSlab.position.z],
      baseLocal: {
        c1: _v18Local(rightBoard, -3.75, -6.45, 0.19),
        c2: _v18Local(rightBoard, 3.75, -6.45, 0.19),
        c3: _v18Local(rightBoard, 3.75, 6.45, 0.19),
        c4: _v18Local(rightBoard, -3.75, 6.45, 0.19) },
      baseScreen: {
        c1: _v18Screen(rightBoard, -3.75, -6.45, 0.19),
        c2: _v18Screen(rightBoard, 3.75, -6.45, 0.19),
        c3: _v18Screen(rightBoard, 3.75, 6.45, 0.19),
        c4: _v18Screen(rightBoard, -3.75, 6.45, 0.19) },
      spineScreen: _v18Screen(spine, 0, 0, 0.17)
    };
  };
  function tick(){
    requestAnimationFrame(tick);
    var dt = Math.min(clock.getDelta(), 0.05);
    fxT += dt;
    fxTime.value = fxT;
    for (var bi = 0; bi < breathers.length; bi++){
      var b = breathers[bi];
      b.mat.opacity = b.base * (1 + b.amp * Math.sin(fxT * b.sp + b.ph));
    }
    if (ang.v < -0.03){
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
      var fp = THREE.MathUtils.clamp(ang.v / OPEN_ANG, 0, 1);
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
    ang.v = THREE.MathUtils.clamp(ang.v, OPEN_ANG - 0.36, 0.36);
    // Perf pass: while the card is shut the two page spreads are
    // fully hidden behind/inside the cover -- skip rasterising
    // them (and the fire light, which hangs off the left page)
    // until the hinge has actually cracked open.
    var pv = ang.v < -0.03;
    if (rightPage.visible !== pv){ rightPage.visible = pv;
      spine.visible = pv; fireLight.visible = pv; }
    // spine strip belongs to the open spread too: left visible
    // while shut, at full tilt it leaks through the arch window
    // past the layer stack's edge as a blank beige bar. The fire
    // light rides the cover's back now; it sleeps while shut so
    // the closed card throws no warm pool onto the floor.
    // V17: the hinge rotation is the cover's ONLY per-frame
    // transform write in the whole engine. coverInner.position
    // is a build constant; the base is never written at all.
    var ofrac = THREE.MathUtils.clamp(ang.v / OPEN_ANG, 0, 1);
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
    renderer.render(scene, camera);
    if (!window.__ready && readyFlag){
      window.__ready = true;
      setTimeout(preheatTextures, 700);
      postReadyInit();
    }
  }
  tick();
  setTimeout(function(){ window.__ready = true; postReadyInit(); }, 6000);
})();
