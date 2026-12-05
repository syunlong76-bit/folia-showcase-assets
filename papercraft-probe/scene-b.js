// papercraft probe B — same 纸山水 scene as A, built to the DeepSeek-E1 mobile tier:
// static cards atlas-merged, repeated shared-print cards instanced, fake blob shadows for
// everything except the hero pieces (bridge + two foreground trees keep real shadow casting),
// DOF 8 taps at HALF resolution, DPR pinned to 1.5 by the page. Batched pieces lose their sway.
// ?probe uses the same shared instrument as A. Headless numbers are reference only.
import { batchWorld } from './batch.js';
const HEROES = [], INSTANCED = [], MERGED = [], SWAY = [], BLOB = [];
// paper trees and flowers. NO buildings, NO streets. Built on xikhar/papercraft's harness + kit (MIT),
// with the recipe cut to a mobile tier for an iPhone WebView performance probe:
//   - shadow map 4096 -> 1024, shadowMap.autoUpdate off (refresh: every frame while the world rises,
//     then ~2 Hz), shadow extent 50 -> 46
//   - DOF post: 40 taps / maxBlur 14 -> 8 taps / maxBlur 5 (grade pass kept)
//   - batching: repeated kinds share ONE print via H.printed() (trees / flowers / tufts); the flower
//     fields are mostly printed INTO the ground sheet (zero draw calls), standing cards only in the
//     sharp band
//   - DPR tiers pinned from outside with ?dpr=1|1.5|2 (the page pins devicePixelRatio before load)
// ?probe adds a frame ledger: fps + renderer.info draw calls / triangles over a 12 s tour window,
// written as JSON into #probe-result. Headless numbers are reference only; the verdict is a real device.
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import * as EX from 'papercraft/examples/countryside.js';
import { bridge } from 'papercraft/examples/built-ground.js';
import { polarCameraPos } from 'papercraft/lib/paper-motion.js';
import { createHarness } from './harness.js';
window.__stage && window.__stage('scene-b 模块已求值');

// ---- palette: spring paper landscape (misty greens, blue-green ranges, sakura accents) -------------------
const C = {
  ground: '#c2cdaE', wash: '#a9ba8d', washWarm: '#cfd2ab', river: '#4fae9d', riverDeep: '#2f7f74', foam: '#f6ecd4',
  far: '#8fae9c', mid: '#6d9577', near: '#527a58', hill: '#74976b', hillB: '#8cab7c',
  sakura: '#f0b3c2', sakuraB: '#e58ca4', leaf: '#6f9a52', pine: '#4c7350', trunk: '#6f4630',
  stone: '#a99e88', wood: '#9a6a3c', ink: '#2e2416', flowerA: '#f2f0e2', flowerB: '#e58ca4', flowerC: '#e8c85a',
};
const riverX = (z) => -6 - z * 0.35 + Math.sin(z * 0.14) * 4 + Math.sin(z * 0.23 + 1.7) * 2.4;   // the leading line
const H = createHarness({ ground: C.ground, view: { pitch: 47, dist: 62, target: [0, 1.5, -10] },
  bounds: { x0: -56, x1: 56, z0: -52, z1: 32 },
  light: { mapSize: 1024, shadowExtent: 46 },              // cut 1: shadow map size (harness default 4096)
  lens: { taps: 8, maxBlur: 5 },                           // cut 2: DOF gather (kit default 40 taps / 14 px)
  autoOpen: true, roam: true });
window.__stage && window.__stage('harness 已建');
let RES = 1;
const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: RES, ...o });

// ---- the printed ground: washes, the torn-paper river, flower drifts printed in (zero draw calls) -------
H.printGround(({ g, ppu, X, Z, rnd, washes, torn, band, ribbon, drifts }) => {
  washes([C.wash, C.wash, C.washWarm, C.washWarm]);
  torn(band(riverX, (z) => 3.4 + Math.sin(z * 0.4) * 0.15), '#efe6c8');                       // pale torn bank
  torn(band(riverX, (z) => 2.8 + Math.sin(z * 0.3 + 1) * 0.2), C.river, 'rgba(250,240,220,0.35)');
  ribbon(riverX, 2.5, P2.rgba(C.riverDeep, 0.55), undefined, undefined, 0.4);
  for (let k = 0, n = Math.round(2.6 * (H.bounds.z1 - H.bounds.z0)); k < n; k++) {            // ripples
    const z = H.bounds.z0 + rnd() * (H.bounds.z1 - H.bounds.z0), x = riverX(z) + (rnd() - 0.5) * 4.0, l = (0.6 + rnd() * 1.1) * ppu, pale = k % 3 !== 0;
    g.strokeStyle = pale ? P2.rgba(C.foam, 0.85) : P2.rgba(C.riverDeep, 0.7); g.lineWidth = (pale ? 0.12 : 0.09) * ppu;
    g.beginPath(); g.moveTo(X(x) - l / 2, Z(z)); g.quadraticCurveTo(X(x), Z(z) - 0.12 * ppu, X(x) + l / 2, Z(z)); g.stroke();
  }
  drifts((x, y) => {                                                                          // grass + printed flowers
    if (rnd() < 0.62) { g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#67784a' : '#87995c', 0.75); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 5 - rnd() * 5); g.stroke(); }
    else { g.fillStyle = [C.flowerA, C.flowerB, C.flowerC][Math.floor(rnd() * 3)]; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * 2.2, y + Math.sin(t) * 2.2, 1.7, 0, 7); g.fill(); } }
  }, { n: 8000 });
});

// ---- shapes --------------------------------------------------------------------------------------------
let rnd = P2.rng(77);
const between = (a, b) => a + rnd() * (b - a);
const mound = (w, h, lobes = 7, depth = 0.18) => P2.shape.mound(rnd, { w, h, lobes, depth });
const peak = (w, h, lean = 0.15) => { const p = [[w / 2, 0]]; for (let i = 1; i < 28; i++) { const t = i / 28, x = w / 2 - t * w, k = Math.min(1, Math.abs(x / (w / 2) - lean)); p.push([x, h * (1 - Math.pow(k, 1.7)) * (0.95 + 0.05 * Math.sin(t * 11))]); } p.push([-w / 2, 0]); return p; };
const riverDist = (x, z) => { let d = 1e9; for (let s = -7; s <= 7; s += 0.25) d = Math.min(d, Math.hypot(x - riverX(z + s), s)); return d; };
const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
const free = (x, z, m = 0) => riverDist(x, z) > 3.6 + m && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m);

// ---- the ranges: nested parallel peak cards (stack), stepped lighter toward the viewer -----------------
function range(x, z, { w = 34, h = 15, n = 4, col = C.far, lean = 0.18 } = {}) {
  const layers = [];
  for (let k = 0; k < n; k++) layers.push({ pts: P2.roughen(peak(w * (1 - k * 0.07), h * (1 - k * 0.13), lean + (k % 2 ? 0.07 : -0.03)), rnd),
    paint: EX.paintHill({ ground: P2.shade(col, -0.14 + k * 0.11), accent: '#f3e6c8', ink: C.ink }), d: k * 1.15 });
  return H.stack(x, z, layers, { yaw: 0, res: 0.8 });
}
const _range = range;
range = (x, z, o) => { const hs = _range(x, z, o); MERGED.push(...hs); return hs; };
range(-26, -42, { w: 40, h: 17, n: 5, col: C.far });
range(24, -45, { w: 44, h: 18, n: 5, col: P2.shade(C.far, 0.05), lean: 0.05 });
range(-30, -29, { w: 30, h: 12, n: 4, col: C.mid, lean: 0.24 });
range(28, -27, { w: 32, h: 13, n: 4, col: P2.shade(C.mid, -0.04), lean: 0.1 });
range(-13, -21, { w: 20, h: 9, n: 3, col: C.near, lean: 0.28 });       // a near shoulder over the river bend
mark(-26, -40, 15); mark(24, -43, 16); mark(-30, -27, 11); mark(28, -25, 12); mark(-13, -19, 8);

// ---- the bridge: a built paper bridge over the river at z = -12 -----------------------------------------
{
  const bz = -12, rp = (riverX(bz + 0.5) - riverX(bz - 0.5));           // river slope dx per dz here
  const yawB = Math.atan2(1, -rp);                                      // deck across the flow
  const br = popup(null, null, { node: bridge({ span: 12.5, width: 3.4, paper: H.paper, colors: { stone: C.stone, wood: C.wood }, seed: 91,
    paints: { deck: EX.paintWood({ wood: C.wood }, { planks: 5 }), side: (deckH, arch) => EX.paintBridgeSide({ stone: C.stone, wood: C.wood }, { deckH, arch }) } }),
    height: 4, x: riverX(bz), z: bz, yaw: yawB, self: true });
  br.pivot.children[0].name = 'bridge';
  HEROES.push(br);
  mark(riverX(bz), bz, 6.5);
}

// ---- trees: slotted crosses; two shared prints stamped for the repeats (batching) ------------------------
const sakuraPts = () => P2.roughen(EX.shape.tree(rnd, { w: between(6.4, 7.6), h: between(7.5, 8.8), lobes: 8, canopy: 0.76, trunk: 0.26 }), rnd);
const sakuraPaint = (leaf) => EX.paintTree({ leaf, trunk: C.trunk, ink: C.ink }, { trunkTop: 0.24 });
const sakuraPrints = [0, 1].map((i) => { const pts = sakuraPts(); return { pts, mat: H.printed(pts, sakuraPaint(i ? C.sakuraB : C.sakura), { cross: true }) }; });
const pinePts = () => P2.roughen(EX.shape.pine(rnd, { w: between(4.4, 5.4), h: between(8, 10) }), rnd);
const greenPts = () => P2.roughen(EX.shape.tree(rnd, { w: between(6, 7.4), h: between(7, 8.6), lobes: 7, canopy: 0.74, trunk: 0.27 }), rnd);
function tree(x, z, kind, s = 1) {
  if (!free(x, z, 0.6)) return;
  if (kind === 'sakura') { const p = sakuraPrints[Math.floor(rnd() * 2)]; const h = popup(p.pts, null, { materials: p.mat, cross: true, x, z, scale: s * between(0.9, 1.12), sway: 0.7 }); INSTANCED.push(h); BLOB.push(h); }
  else if (kind === 'pine') { const h = popup(pinePts(), EX.paintPine({ leaf: C.pine, trunk: C.trunk, ink: C.ink }), { x, z, cross: true, scale: s, sway: 0.5 }); SWAY.push(h); BLOB.push(h); }
  else { const h = popup(greenPts(), EX.paintTree({ leaf: C.leaf, trunk: C.trunk, ink: C.ink }, { trunkTop: 0.24 }), { x, z, cross: true, scale: s, sway: 0.7 }); SWAY.push(h); BLOB.push(h); }
  mark(x, z, 1.6);
}
// hand-placed: sakura along the banks, greens in the meadows, pines climbing the mid range
for (const [x, z, k, s] of [
  [riverX(-19) - 6.5, -19, 'sakura', 1.1], [riverX(-6) + 6.8, -6, 'sakura', 1.0], [riverX(3) - 6.2, 3, 'sakura', 1.05],
  [riverX(-25) + 7.5, -25, 'sakura', 0.95], [riverX(9) + 6.4, 9, 'sakura', 1.0], [-20, -8, 'green', 1.1], [16, -16, 'green', 1.0],
  [20, 4, 'green', 1.15], [-24, 8, 'green', 1.0], [8, 14, 'green', 0.95], [-16, 16, 'green', 1.05],
  [-36, -24, 'pine', 1.0], [36, -22, 'pine', 1.05], [-22, -33, 'pine', 0.9], [18, -35, 'pine', 0.95], [40, -12, 'pine', 0.9], [-40, -10, 'pine', 1.0],
]) tree(x, z, k, s);

// ---- rocks: slanted spire cards in two outcrops by the water ---------------------------------------------
const paintSpire = (col) => (P) => { const { box } = P;
  P.gradient(P2.shade(col, 0.16), P2.shade(col, -0.08), 0.5); P.felt(0.5);
  P.layer((g) => { g.fillStyle = P2.shade(col, -0.24); g.beginPath(); g.moveTo(box.x0 + box.w * 0.52, box.y1); g.lineTo(box.x1 + 0.1, box.y0 - 0.1); g.lineTo(box.x0 + box.w * 0.42, box.y0 - 0.1); g.closePath(); g.fill(); }, P2.shade(col, -0.24), { lip: 0.7 });
  P.marks('tick', { color: P2.shade(col, -0.4), alpha: 0.35, size: 0.05, angle: 0.9 }); };
function outcrop(x, z, n = 4) { for (let k = 0; k < n; k++) { const h = 2.6 + rnd() * 2.0, w = h * (0.42 + rnd() * 0.12);
  const hh = popup(peak(w, h, 0.32 + rnd() * 0.2), paintSpire(P2.shade(C.stone, (rnd() - 0.5) * 0.12)), { x: x + (k - (n - 1) / 2) * w * 0.55, z: z + (k % 2) * 0.6 - k * 0.15, yaw: (rnd() - 0.5) * 0.5 }); MERGED.push(hh); BLOB.push(hh); } mark(x, z, 3); }
outcrop(riverX(-16) - 5.6, -15); outcrop(riverX(6) + 5.8, 7, 3);

// ---- standing flowers & tufts in the sharp band: shared prints, stamped (batching) -----------------------
const flowerPts = () => P2.roughen(mound(6, 2.0, 11, 0.25), rnd);
const flowerPrints = [0, 1].map(() => { const pts = flowerPts(); return { pts, mat: H.printed(pts, EX.paintBush({ leaf: '#7d9a58' }, { bands: 0, flowers: true, motifs: false })) }; });
const tuftPts = () => P2.shape.mound(rnd, { w: 3.4, h: 2.4, lobes: 7, depth: 0.42 });
const tuftPrints = [0, 1].map(() => { const pts = tuftPts(); return { pts, mat: H.printed(pts, EX.paintBush({ leaf: '#8f9c5c' }, { bands: 2, flowers: false, motifs: false })) }; });
const bushPaint = (leaf) => EX.paintBush({ leaf }, { bands: 2 });
rnd = P2.rng(303);
for (let i = 0; i < 46; i++) {
  const x = between(-42, 42), z = between(-24, 20);
  if (!free(x, z, 0.3) || !H.inFrame(x, z, 0.1, 1)) continue;
  const r = rnd();
  if (r < 0.34) { const p = flowerPrints[i % 2]; const h = popup(p.pts, null, { materials: p.mat, x, z, yaw: (rnd() - 0.5) * 0.7, scale: between(0.8, 1.15), sway: 0.6 }); INSTANCED.push(h); BLOB.push(h); }
  else if (r < 0.62) { const p = tuftPrints[i % 2]; const h = popup(p.pts, null, { materials: p.mat, x, z, yaw: (rnd() - 0.5) * 0.7, scale: between(0.8, 1.2), sway: 0.6 }); INSTANCED.push(h); BLOB.push(h); }
  else if (r < 0.86) { const h = popup(P2.roughen(mound(between(4, 5.4), between(2.4, 3.2), 9, 0.12), rnd), bushPaint(rnd() < 0.5 ? C.hill : C.hillB), { x, z, yaw: (rnd() - 0.5) * 0.7, scale: between(0.85, 1.1), sway: 0.5 }); MERGED.push(h); BLOB.push(h); }
  else { const h = popup(P2.roughen(mound(between(3.4, 4.6), between(1.8, 2.6), 4, 0.1), rnd), EX.paintRock({ stone: C.stone, ink: C.ink }), { x, z, yaw: (rnd() - 0.5) * 0.7 }); MERGED.push(h); BLOB.push(h); }
  mark(x, z, 1.1);
}
// big blurred pieces overlapping the bottom edge (miniature scale), as the kit's worlds do
for (const [sx, dz, s, kind] of [[-1.02, 5.4, 1.9, 'sakura'], [1.04, 6.8, 2.0, 'green']]) {
  const p = H.groundAt(sx, -1); if (!p) continue;
  if (kind === 'sakura') { const pr = sakuraPrints[0]; HEROES.push(popup(pr.pts, null, { materials: pr.mat, cross: true, x: p.x, z: p.z + dz, scale: s, sway: 0.6 })); }
  else HEROES.push(popup(greenPts(), EX.paintTree({ leaf: C.leaf, trunk: C.trunk, ink: C.ink }, { trunkTop: 0.24 }), { x: p.x, z: p.z + dz, cross: true, scale: s, sway: 0.6 }));
}

// ---- camera tour: a closed loop along the valley on the kit's controller + cue timeline -------------------
const TOUR = [[riverX(-28) + 11, -28], [17, -19], [riverX(-12) + 13.5, -12], [7, 1], [-13, 7], [riverX(-22) - 12.5, -22]];
const PERIOD = 56;
const tourPoint = (t) => {   // closed Catmull-Rom through TOUR, pure function of time (seekable, lyric-clock ready)
  const u = ((t / PERIOD) % 1 + 1) % 1 * TOUR.length, i = Math.floor(u), f = u - i;
  const A = TOUR[(i + TOUR.length - 1) % TOUR.length], B = TOUR[i % TOUR.length], Cc = TOUR[(i + 1) % TOUR.length], D = TOUR[(i + 2) % TOUR.length];
  const cr = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (-a + 3 * b - 3 * c + d) * f * f * f);
  return [cr(A[0], B[0], Cc[0], D[0]), cr(A[1], B[1], Cc[1], D[1])];
};
const phases = [];
for (const [t, name] of [[0.5, 'valley-in'], [14, 'ranges'], [28, 'bridge'], [42, 'meadow-back']]) H.cue(t, () => phases.push([t, name]));
let postPatched = false;
H.setCameraController((time, dt, ctx) => {
  if (!postPatched && ctx.post) {           // B cut: DOF at half resolution (rtDof halved; grade upsamples)
    postPatched = true;
    const post = ctx.post, orig = post.setSize.bind(post);
    post.setSize = (w, h) => { orig(w, h); const pr = H.renderer.getPixelRatio();
      post.rtDof.setSize(Math.max(2, Math.round(w * pr / 2)), Math.max(2, Math.round(h * pr / 2))); };
    const sz = new H.THREE.Vector2(); H.renderer.getSize(sz); post.setSize(sz.x, sz.y);
  }
  const [tx, tz] = tourPoint(time);
  ctx.target.set(tx, 1.6, tz);
  const az = 0.45 * Math.sin(time * Math.PI * 2 / PERIOD * 2);
  const pos = polarCameraPos({ target: [tx, 1.6, tz], azim: az, pitchDeg: 46, dist: 55, time });
  ctx.camera.position.set(pos[0], pos[1], pos[2]);
  ctx.camera.lookAt(ctx.target);
  ctx.setFocus(tx, 1.6, tz);
  if (ctx.target.distanceTo(ctx.shadowAt) > 2) { ctx.shadowAt.copy(ctx.target); ctx.fitShadow(ctx.lights, ctx.shadowAt); shadowDirty = true; }
});

// ---- cut 1b: the shadow map stops re-rendering every frame ----------------------------------------------
let shadowDirty = true;
H.start();
H.renderer.shadowMap.autoUpdate = false;
let lastShadow = -1;
H.onStep((t) => { if (t < 3.2 || shadowDirty || t - lastShadow > 0.5) { H.renderer.shadowMap.needsUpdate = true; lastShadow = t; shadowDirty = false; } });

// ---- resilience: the PaperPost chain (HalfFloat + 4x MSAA + depth texture) takes an Apple-only path in
// three (WEBGL_multisampled_render_to_texture); if it errors on a device, degrade to a direct render so
// the scene still shows, and say so on the page's error surface instead of going silently blank.
{
  const gl = H.renderer.getContext();
  const post = window.__papercraft.post;
  const origPostRender = post.render.bind(post);
  let postDead = false, framesSeen = 0;
  H.renderer.debug.onShaderError = (id, code, msg) => { window.__err && window.__err('着色器错误: ' + String(msg).slice(0, 300)); };
  post.render = (t) => {
    if (postDead) { H.renderer.render(H.scene, H.camera); return; }
    try {
      origPostRender(t);
      const e = gl.getError();
      if (e !== gl.NO_ERROR) throw new Error('后期链 GL 错误 0x' + e.toString(16));
    } catch (err) {
      postDead = true;
      window.__err && window.__err('后期链失败，已降级为直渲: ' + ((err && err.message) || err));
      H.renderer.render(H.scene, H.camera);
    }
  };
  H.renderer.domElement.addEventListener('webglcontextlost', () => { window.__err && window.__err('WebGL 上下文丢失'); });
  H.onStep(() => { framesSeen++; if (framesSeen === 1) window.__stage && window.__stage('first-frame'); if (framesSeen % 240 === 0) window.__stage && window.__stage('渲染中 ' + framesSeen + ' 帧'); });
  window.__stage && window.__stage('已启动');
}

// ---- B cut: batch the world shortly after start (reset(1) inside batchWorld snaps the rise shut;
// 4 s wall time is before the probe sampling window opens, and long after the rise on a real device) --
let batched = false;
const doBatch = () => { if (batched) return; batched = true;
  batchWorld(H, { heroes: HEROES, instanced: INSTANCED, merged: MERGED, swayOnly: SWAY, blobFor: BLOB }); };
setTimeout(doBatch, 4000);
H.onStep((t) => { if (t > 6) doBatch(); });

// ---- probe ledger (?probe): shared A/B instrument (fps, call split, overdraw, memory) -------------------
if (new URLSearchParams(location.search).has('probe')) {
  const { instrument } = await import('./probe-instrument.js');
  instrument(H, 'B');
}
