// 《晴天》秋千段 MVP —— 路线 ③+：有限关节纸偶＋2.5D 表情头卡（blockout 证伪版）
// 定案：~/workspace/folia-deploy/ds-review-2026-12-07-qingtian-puppet-reconcile.md
// 方法：papercraft 技能（折盒/插片结构、死哑光、单侧低位主光＋弱正面填充、切口=深褐线+受光侧 pale lip、
//       长焦俯拍＋移轴焦带、铰链弹簧弹起）；世界圣经秋千段（主歌一：秋千＋花圃，暖黄×雨青，纸面奶油白）。
// 脸：从锚图 n03/n04 脸部裁切同源派生（嵌在下方 FACE_DATA），表情只做嘴/眉/腮红的局部像素编辑，不重绘整脸。
// ?probe=1 跑全程量测并把 JSON 写进 #probe-out；?still=1&t=秒 以固定步进渲染单帧（截图用）。
import * as THREE from 'three';

const Q = new URLSearchParams(location.search);
const PROBE = Q.has('probe');
const STILL = Q.has('still');
const STILL_T = parseFloat(Q.get('t') || '0');
const TOTAL_T = 19.5;

// ---------- 确定性随机 ----------
function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rnd = mulberry(20261207);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);

// ---------- 渲染器 / 场景 / 灯光（papercraft 法则 2/3：死哑光、单侧低位主光、填充≈1/3、阴影带世界色） ----------
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); // 圣经 §7：DPR 上限 1.5
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.14;
renderer.info.autoReset = false;
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#e9dfc6');
const camera = new THREE.PerspectiveCamera(27, innerWidth / innerHeight, 0.1, 200); // 长焦：短边定焦（skill 法则 6 的竖屏换算）
function fitFov() {
  const a = innerWidth / innerHeight;
  camera.aspect = a;
  camera.fov = a >= 1 ? 27 : Math.min(78, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(15)) / a)));
  camera.updateProjectionMatrix();
}
fitFov();

const hemi = new THREE.HemisphereLight('#fff3da', '#8a7a5a', 0.75);
scene.add(hemi);
const key = new THREE.DirectionalLight('#ffdcb2', 2.4); // 主光：左前侧、低位
key.position.set(-7, 8.5, 5);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = -9; key.shadow.camera.right = 9;
key.shadow.camera.top = 9; key.shadow.camera.bottom = -6;
key.shadow.camera.near = 1; key.shadow.camera.far = 30;
key.shadow.bias = -0.0008; key.shadow.radius = 4;
scene.add(key);
const fill = new THREE.DirectionalLight('#f2dcc2', 1.0); // 正面填充 ≈ 主光 1/3
fill.position.set(2, 4, 9);
scene.add(fill);

// ---------- reveal（线稿→上色）：同一几何，线稿贴图由彩色贴图 Sobel 派生，世界空间径向遮罩 ----------
// L1 线稿（奶油纸＋深褐墨线）→ L2 上色，reveal 前沿以双人主体为中心扩散；线稿态兼作加载遮罩（draw call +0）。
const revealU = {
  uLineMap: { value: null },
  uRevealFront: { value: -10 },
  uRevealOrigin: { value: new THREE.Vector3(0, 1, 0.6) },
};
function lineVersion(src) {
  const w = src.width, h = src.height;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(src, 0, 0);
  const img = x.getImageData(0, 0, w, h), d = img.data;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  const out = x.createImageData(w, h), o = out.data;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const p = j * w + i;
    const gx = (i < w - 1 && j < h - 1) ? Math.abs(lum[p + 1] - lum[p]) + Math.abs(lum[p + w] - lum[p]) : 0;
    let r = 247, g = 239, b = 220; // 奶油白纸面
    const wash = clamp((lum[p] - 40) / 200, 0, 1); // 极淡的明度提示，避免读成空壳
    r = lerp(232, r, wash); g = lerp(222, g, wash); b = lerp(198, b, wash);
    if (gx > 26) { const s = clamp((gx - 26) / 60, 0, 1); r = lerp(r, 74, s); g = lerp(g, 56, s); b = lerp(b, 38, s); } // 深褐墨线
    o[p * 4] = r; o[p * 4 + 1] = g; o[p * 4 + 2] = b; o[p * 4 + 3] = 255;
  }
  x.putImageData(out, 0, 0);
  return c;
}
const lineTexCache = new WeakMap();
const PRELOAD_TEX = []; // 需在预热帧前完成上传的贴图（表情卡）
function patchReveal(mat, colorCanvas) {
  let lt = lineTexCache.get(colorCanvas);
  if (!lt) {
    lt = new THREE.CanvasTexture(lineVersion(colorCanvas));
    lt.colorSpace = THREE.SRGBColorSpace;
    lineTexCache.set(colorCanvas, lt);
  }
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uLineMap = { value: lt };
    sh.uniforms.uRevealFront = revealU.uRevealFront;
    sh.uniforms.uRevealOrigin = revealU.uRevealOrigin;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWp = (modelMatrix * vec4(transformed,1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWp;\nuniform sampler2D uLineMap;\nuniform float uRevealFront;\nuniform vec3 uRevealOrigin;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float rvD = distance(vWp, uRevealOrigin);
        float rvM = smoothstep(uRevealFront, uRevealFront - 2.2, rvD);
        vec4 lineCol = texture2D(uLineMap, vMapUv);
        diffuseColor = mix(lineCol, diffuseColor, rvM);`);
  };
  return mat;
}

// ---------- 印刷（法则 4/5：3–5 墨色分层拼贴＋切口深褐线＋受光侧 pale lip＋安静纤维） ----------
function cnv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function fibre(x, w, h, n, alpha) {
  x.save(); x.globalAlpha = alpha; x.strokeStyle = '#8a7355'; x.lineWidth = 1;
  for (let i = 0; i < n; i++) { const px = rnd() * w, py = rnd() * h, l = 3 + rnd() * 7; x.beginPath(); x.moveTo(px, py); x.lineTo(px + l, py + (rnd() - 0.5) * 2); x.stroke(); }
  x.restore();
}
// 在画布上按归一化轮廓（0..1 坐标点列）画一条路径
function pathOf(x, pts, W, H) { x.beginPath(); pts.forEach(([px, py], i) => i ? x.lineTo(px * W, py * H) : x.moveTo(px * W, py * H)); x.closePath(); }
// 标准纸面印刷：底墨→结构层→纹样→切口线（深褐）→受光侧（左上）pale lip→纤维。draw(x,W,H) 画内部层。
function printCard(W, H, pts, draw) {
  const c = cnv(W, H), x = c.getContext('2d');
  draw(x, W, H, false);
  pathOf(x, pts, W, H); x.save(); x.clip();
  fibre(x, W, H, Math.round(W * H / 900), 0.05);
  x.restore();
  // 切口：深褐线压轮廓
  pathOf(x, pts, W, H); x.strokeStyle = '#4a3421'; x.lineWidth = Math.max(2, W * 0.008); x.stroke();
  // pale lip：只在受光侧（上、左）轮廓内侧
  x.save(); pathOf(x, pts, W, H); x.clip();
  x.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dy = by - ay;
    if (dy < 0.12 && dx <= 0.05) { // 朝上或朝左的边
      x.moveTo(ax * W, ay * H); x.lineTo(bx * W, by * H);
    }
  }
  x.strokeStyle = 'rgba(255,246,224,0.85)'; x.lineWidth = Math.max(2, W * 0.012); x.stroke();
  x.restore();
  return c;
}
function texOf(canvas, srgb = true) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const EDGE_MAT = new THREE.MeshLambertMaterial({ color: '#4a3421' }); // 纸边（卡纸厚度色）

// 由归一化轮廓做带厚度的纸卡：正面印刷 + 纸边。轮廓坐标 0..1（y 向下），映射到 w×h 世界尺寸。
function paperCard(pts, w, h, print, thickness = 0.045, opts = {}) {
  const shape = new THREE.Shape();
  pts.forEach(([px, py], i) => { const X = (px - 0.5) * w, Y = (0.5 - py) * h; i ? shape.lineTo(X, Y) : shape.moveTo(X, Y); });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 6 });
  geo.translate(0, 0, -thickness / 2);
  // UV 按包围盒归一化（帽面与印刷对齐）
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) / w) + 0.5, (pos.getY(i) / h) + 0.5);
  const capMat = patchReveal(new THREE.MeshLambertMaterial({ map: texOf(print) }), print);
  if (opts.doubleSide !== false) capMat.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(geo, [capMat, EDGE_MAT]);
  mesh.castShadow = !!opts.cast; mesh.receiveShadow = !!opts.receive;
  return mesh;
}
// 圆角矩形轮廓
function rrPts(w, h, r, seg = 4) {
  const pts = [], cs = [[w - r, r], [w - r, h - r], [r, h - r], [r, r]];
  const angs = [[-90, 0], [0, 90], [90, 180], [180, 270]];
  // 以像素坐标生成再归一化（y 向下）
  const P = [];
  const corners = [[w - r, r, -90], [r, r, 180], [r, h - r, 90], [w - r, h - r, 0]];
  // 简单做法：四角弧
  const arcs = [
    [w - r, r, -Math.PI / 2, 0], [w - r, h - r, 0, Math.PI / 2],
    [r, h - r, Math.PI / 2, Math.PI], [r, r, Math.PI, Math.PI * 1.5],
  ];
  const order = [3, 0, 1, 2]; // 左上→右上→右下→左下
  for (const k of order) { const [cx, cy, a0, a1] = arcs[k]; for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg; P.push([(cx + Math.cos(a) * r) / w, (cy + Math.sin(a) * r) / h]); } }
  return P;
}
// 圆角矩形印刷（纯色系＋层）
function solidPrint(W, H, pts, layers) {
  return printCard(W, H, pts, (x) => { for (const [color, fn] of layers) { x.fillStyle = color; fn(x); } });
}

// ---------- 弹簧（半隐式积分、固定 dt；法则 10：铰链弹簧、过冲收敛） ----------
class Spring {
  constructor(x0 = 0, k = 90, c = 11) { this.x = x0; this.v = 0; this.target = x0; this.k = k; this.c = c; }
  step(dt) { const f = -this.k * (this.x - this.target) - this.c * this.v; this.v += f * dt; this.x += this.v * dt; return this.x; }
}
const heroSprings = []; // 本段 hero spring 计数（≤15 纪律）
function heroSpring(s) { heroSprings.push(s); return s; }

// ---------- 脸：锚图同源裁切（数据由构建脚本注入，源图 papercraft-cast20/anchors/n03.png、n04.png 脸部裁切） ----------
const FACE_DATA = {"n03": {"w": 250, "h": 230, "data": "data:image/jpeg;base64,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"}, "n04": {"w": 300, "h": 255, "data": "data:image/jpeg;base64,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"}};
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }

// 表情 = 同一张脸的局部像素编辑：只动嘴形/眉位/腮红，眼睛鼻子逐像素不动（landmark 不变性的构造保证，探针另作模板匹配实测）
const FACE_CFG = {
  n03: { trimL: 0.07, mouth: [0.592, 0.717], mouthW: 0.17, browL: [0.415, 0.345], browR: [0.735, 0.35], browW: 0.24, cheekL: [0.335, 0.60], cheekR: [0.795, 0.60], cheekR_: 0.13, ink: '#4a2c20' },
  n04: { trimL: 0.03, mouth: [0.517, 0.70], mouthW: 0.26, browL: [0.35, 0.375], browR: [0.675, 0.365], browW: 0.23, cheekL: [0.30, 0.615], cheekR: [0.715, 0.615], cheekR_: 0.125, ink: '#4a2c20' },
};
function makeFacePlates(img, kind) {
  const cfg = FACE_CFG[kind], W = img.width, H = img.height;
  const base = cnv(W, H); base.getContext('2d').drawImage(img, 0, 0);
  const work = () => { const c = cnv(W, H); c.getContext('2d').drawImage(base, 0, 0); return c; };
  // 颊侧肤色条拉伸填充（取材点与目标同高，避开口周阴影）：带径向羽化
  const featherize = (ox, w, h, edge = 0.35) => { // 双向线性羽化：横竖边缘都渐隐
    ox.globalCompositeOperation = 'destination-in';
    let g = ox.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(edge, 'rgba(0,0,0,1)'); g.addColorStop(1 - edge, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ox.fillStyle = g; ox.fillRect(0, 0, w, h);
    g = ox.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.25, 'rgba(0,0,0,1)'); g.addColorStop(0.75, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ox.fillStyle = g; ox.fillRect(0, 0, w, h);
    ox.globalCompositeOperation = 'source-over';
  };
  const sliceFill = (x, dx, dy, dw, dh, srcX, srcY, edge = 0.35) => {
    const off = cnv(Math.max(4, Math.round(dw)), Math.max(4, Math.round(dh))), ox = off.getContext('2d');
    ox.drawImage(base, clamp(srcX, 0, W - 4), clamp(srcY, 0, H - 3), Math.min(dw, W - srcX), 3, 0, 0, off.width, off.height);
    featherize(ox, off.width, off.height, edge);
    x.drawImage(off, dx, dy);
  };
  const blush = (x, a) => {
    for (const [cx, cy] of [cfg.cheekL, cfg.cheekR]) {
      const g = x.createRadialGradient(cx * W, cy * H, 1, cx * W, cy * H, cfg.cheekR_ * W);
      g.addColorStop(0, `rgba(233,116,94,${a})`); g.addColorStop(1, 'rgba(233,116,94,0)');
      x.fillStyle = g; x.beginPath(); x.ellipse(cx * W, cy * H, cfg.cheekR_ * W, cfg.cheekR_ * H * 0.8, 0, 0, 7); x.fill();
    }
  };
  // 嘴部矩形垂直翻转：她自己的噘嘴翻成微笑（像素同源，零外来色）
  const flipMouth = (x, hwF, hhF) => {
    const [mx, my] = cfg.mouth, hw = hwF * W, hh = hhF * H;
    const off = cnv(Math.round(hw * 2), Math.round(hh * 2)), ox = off.getContext('2d');
    ox.translate(hw, hh); ox.scale(1, -1); ox.translate(-hw, -hh);
    ox.drawImage(base, -(mx * W - hw), -(my * H - hh));
    featherize(ox, off.width, off.height, 0.16);
    x.drawImage(off, mx * W - hw, my * H - hh);
  };
  const plates = {};
  if (kind === 'n03') {
    plates.neutral = work(); // 原样：侧目微噘——她的中性脸
    { const c = work(), x = c.getContext('2d'); flipMouth(x, 0.092, 0.040); blush(x, 0.10); plates.smile = c; }
    { const c = work(), x = c.getContext('2d'); flipMouth(x, 0.085, 0.036); blush(x, 0.24); plates.shy = c; }
  } else {
    plates.smile = work(); // 原样：大笑脸
    { const c = work(), x = c.getContext('2d'); // 纵向压扁嘴弧→平静（仍是他自己的像素）
      const [mx, my] = cfg.mouth, hw = 0.155 * W, hh = 0.055 * H;
      x.drawImage(base, mx * W - hw, my * H - hh, hw * 2, hh * 2, mx * W - hw, my * H - hh * 0.45, hw * 2, hh * 0.9);
      sliceFill(x, mx * W - hw, my * H - hh * 1.02, hw * 2, hh * 0.55, (mx - 0.21) * W, my * H - hh * 1.3);
      sliceFill(x, mx * W - hw, my * H + hh * 0.48, hw * 2, hh * 0.55, (mx - 0.21) * W, my * H + hh * 1.1);
      plates.neutral = c; }
    { const c = work(), x = c.getContext('2d'); // 惊讶：颊侧肤色盖嘴后画小圆口（眉不动）
      const [mx, my] = cfg.mouth, hw = 0.135 * W, hh = 0.058 * H;
      sliceFill(x, mx * W - hw, my * H - hh, hw * 2, hh * 2, (mx - 0.135) * W, my * H - hh - 5, 0.12);
      sliceFill(x, mx * W - hw, my * H - hh, hw * 2, hh * 2, (mx - 0.135) * W, my * H - hh - 5, 0.12);
      x.fillStyle = '#5a3226'; x.beginPath(); x.ellipse(mx * W, my * H + 2, W * 0.026, H * 0.033, 0, 0, 7); x.fill();
      x.strokeStyle = cfg.ink; x.lineWidth = 2; x.stroke();
      plates.surprise = c; }
  }
  return plates;
}

// ---------- 头卡印刷：头发轮廓（分层拼贴）＋脸板（锚图同源）＋刘海压层 ----------
// 头部轮廓（归一化，y 向下）：n03 蓬松长发圆头；n04 卷发头＋双耳
const HEAD_PTS = {
  n03: [[0.50, 0.015], [0.66, 0.03], [0.80, 0.09], [0.90, 0.20], [0.955, 0.36], [0.95, 0.52], [0.90, 0.66], [0.86, 0.78], [0.76, 0.90], [0.63, 0.975], [0.50, 0.99], [0.37, 0.975], [0.24, 0.90], [0.14, 0.78], [0.10, 0.66], [0.05, 0.52], [0.045, 0.36], [0.10, 0.20], [0.20, 0.09], [0.34, 0.03]],
  n04: [[0.50, 0.01], [0.65, 0.02], [0.79, 0.07], [0.90, 0.16], [0.96, 0.28], [0.965, 0.38], [0.995, 0.47], [0.99, 0.56], [0.94, 0.62], [0.90, 0.72], [0.83, 0.85], [0.70, 0.95], [0.56, 0.99], [0.44, 0.99], [0.30, 0.95], [0.17, 0.85], [0.10, 0.72], [0.06, 0.62], [0.005, 0.56], [0.01, 0.47], [0.035, 0.38], [0.04, 0.28], [0.10, 0.16], [0.21, 0.07], [0.35, 0.02]],
};
function headPrint(kind, plate) {
  const W = 512, H = 560, pts = HEAD_PTS[kind];
  return printCard(W, H, pts, (x) => {
    pathOf(x, pts, W, H);
    const hairBase = kind === 'n03' ? '#4f3a30' : '#6e4a2e';
    const hairDeep = kind === 'n03' ? '#38271f' : '#54371f';
    const hairLite = kind === 'n03' ? '#6b4e3e' : '#8a5f36';
    x.fillStyle = hairBase; x.fill();
    x.save(); pathOf(x, pts, W, H); x.clip();
    // 结构层：大块明暗
    x.fillStyle = hairDeep; x.beginPath(); x.ellipse(W * 0.5, H * 1.02, W * 0.52, H * 0.42, 0, 0, 7); x.fill();
    x.fillStyle = hairLite; x.beginPath(); x.ellipse(W * 0.36, H * 0.16, W * 0.30, H * 0.20, -0.4, 0, 7); x.fill();
    // 纹样层：n03 发丝（波浪线）／n04 卷（圆弧簇）——大而可数
    x.strokeStyle = hairDeep; x.lineWidth = 5; x.lineCap = 'round';
    if (kind === 'n03') {
      for (let i = 0; i < 9; i++) { const sx = W * (0.10 + i * 0.10); x.beginPath(); x.moveTo(sx, H * 0.06);
        x.bezierCurveTo(sx + 14, H * 0.3, sx - 14, H * 0.55, sx + 6, H * 0.86); x.stroke(); }
      x.strokeStyle = hairLite; x.lineWidth = 3;
      for (let i = 0; i < 7; i++) { const sx = W * (0.15 + i * 0.11); x.beginPath(); x.moveTo(sx, H * 0.05);
        x.bezierCurveTo(sx + 10, H * 0.28, sx - 10, H * 0.5, sx + 4, H * 0.8); x.stroke(); }
    } else {
      for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, rr = Math.sqrt(rnd()); const cx = W * 0.5 + Math.cos(a) * rr * W * 0.42, cy = H * 0.20 + Math.sin(a) * rr * H * 0.17;
        x.beginPath(); x.arc(cx, cy, 12 + rnd() * 15, rnd() * 3, rnd() * 3 + 3.6); x.stroke(); }
      x.strokeStyle = hairLite;
      for (let i = 0; i < 16; i++) { const a = rnd() * 6.28, rr = Math.sqrt(rnd()); const cx = W * 0.5 + Math.cos(a) * rr * W * 0.40, cy = H * 0.19 + Math.sin(a) * rr * H * 0.15;
        x.beginPath(); x.arc(cx, cy, 8 + rnd() * 10, rnd() * 3, rnd() * 3 + 3.2); x.stroke(); }
    }
    // 脸板：锚图裁切贴入椭圆面域（源图左缘微裁，避开耳机残片）
    const cfg = FACE_CFG[kind], iw = plate.width, ih = plate.height;
    const fx = W * 0.175, fw = W * 0.65, fh = fw * ih / iw, fy = H * 0.335;
    x.save();
    x.beginPath(); x.ellipse(W * 0.5, fy + fh * 0.52, fw * (kind === 'n04' ? 0.50 : 0.52), fh * 0.54, 0, 0, 7); x.clip();
    x.drawImage(plate, iw * cfg.trimL, 0, iw * (1 - cfg.trimL), ih, fx, fy, fw, fh);
    x.restore();
    if (kind === 'n04') { // 耳朵（画在轮廓凸起处，肤色＋内耳线）
      for (const ex of [0.045, 0.955]) {
        x.fillStyle = '#f3c39a'; x.beginPath(); x.ellipse(W * ex, H * 0.515, W * 0.034, H * 0.052, 0, 0, 7); x.fill();
        x.strokeStyle = '#d89a6a'; x.lineWidth = 3; x.beginPath(); x.ellipse(W * ex, H * 0.515, W * 0.018, H * 0.028, 0, 0, 7); x.stroke();
      }
    }
    // 刘海压层（画回发梢，压住脸板上缘）
    x.fillStyle = hairBase;
    x.beginPath(); x.moveTo(W * 0.14, H * 0.30);
    if (kind === 'n03') { for (let i = 0; i <= 6; i++) { const px = W * (0.14 + i * 0.12); x.lineTo(px, H * (0.30 + (i % 2) * 0.055)); x.lineTo(px + W * 0.06, H * 0.295); } }
    else { for (let i = 0; i <= 7; i++) { const px = W * (0.13 + i * 0.105); x.arc(px, H * 0.315, W * 0.052, Math.PI, 0, false); } }
    x.lineTo(W * 0.86, H * 0.30); x.lineTo(W * 0.86, H * 0.20); x.lineTo(W * 0.14, H * 0.20); x.closePath(); x.fill();
    x.strokeStyle = hairDeep; x.lineWidth = 3;
    if (kind === 'n03') for (let i = 0; i < 5; i++) { const px = W * (0.22 + i * 0.13); x.beginPath(); x.moveTo(px, H * 0.21); x.lineTo(px + 4, H * 0.33); x.stroke(); }
    x.restore();
  });
}

// ---------- 纸偶建造（③+：躯干 boxFold 折盒、四肢折片棱柱、6–8 纸铰链、头 2.5D 卡） ----------
const LIMB_PTS = [[0.28, 0], [0.72, 0], [0.80, 1], [0.20, 1]]; // 梯形折片（归一化）
function limbPrint(W, H, base, deep, seam) {
  return printCard(W, H, LIMB_PTS, (x) => {
    pathOf(x, LIMB_PTS, W, H); x.fillStyle = base; x.fill();
    x.save(); pathOf(x, LIMB_PTS, W, H); x.clip();
    x.fillStyle = deep; x.fillRect(0, H * 0.86, W, H * 0.14);
    if (seam) { x.strokeStyle = deep; x.lineWidth = 3; x.beginPath(); x.moveTo(W * 0.5, 4); x.lineTo(W * 0.5, H - 4); x.stroke(); } // 折痕（非法则切口，只是印刷折线）
    x.restore();
  });
}
function rivet(r = 0.035) { // 铆钉枢轴（纸艺签名件）
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.10, 12), new THREE.MeshLambertMaterial({ color: '#c8a24a' }));
  m.rotation.x = Math.PI / 2; return m;
}
function boxPrint(W, H, draw) { const c = cnv(W, H), x = c.getContext('2d'); draw(x, W, H); fibre(x, W, H, 60, 0.05); return c; }

function buildPuppet(kind, plates) {
  const g = new THREE.Group();
  const isG = kind === 'n03';
  const skin = '#f3c39a';
  const J = {}; // 关节
  const H0 = { hipY: 0.70, torsoH: 0.62, torsoW: 0.74, torsoD: 0.40 };
  // —— 腿（髋铰链→大腿折片→膝铰链→小腿折片→鞋盒）——
  const pants = isG ? '#333c46' : '#3c4656', pantsDeep = isG ? '#252c34' : '#2c3442';
  const shoeC = isG ? '#e8b93b' : '#e6dbc4';
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * 0.17, H0.hipY, 0); g.add(hip);
    const thighM = paperCard(LIMB_PTS, 0.21, 0.32, limbPrint(96, 148, pants, pantsDeep, false), 0.09, { cast: true });
    thighM.position.y = -0.16; hip.add(thighM); hip.add(rivet(0.045));
    const knee = new THREE.Group(); knee.position.y = -0.32; hip.add(knee);
    const shinM = paperCard(LIMB_PTS, 0.18, 0.30, limbPrint(84, 138, pants, pantsDeep, false), 0.08, { cast: true });
    shinM.position.y = -0.15; knee.add(shinM); knee.add(rivet(0.038));
    const shoeCnv = boxPrint(64, 64, (x) => { x.fillStyle = shoeC; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(0, 44, 64, 20); });
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.09, 0.32),
      patchReveal(new THREE.MeshLambertMaterial({ map: texOf(shoeCnv) }), shoeCnv));
    shoe.position.set(0, -0.325, 0.05); shoe.castShadow = true; knee.add(shoe);
    const footAnchor = new THREE.Object3D(); footAnchor.position.set(0, -0.36, 0.02); knee.add(footAnchor);
    J[s < 0 ? 'hipL' : 'hipR'] = hip; J[s < 0 ? 'kneeL' : 'kneeR'] = knee;
    J[s < 0 ? 'footL' : 'footR'] = footAnchor;
  }
  // —— 躯干 boxFold 折盒 ——
  const torso = new THREE.Group(); torso.position.y = H0.hipY; g.add(torso);
  const frontC = boxPrint(256, 214, (x, W, H) => {
    if (isG) { // 条纹衫＋背带裤胸挡
      x.fillStyle = '#e8e2d2'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#c46a5e'; for (let i = 0; i < 5; i++) x.fillRect(0, 12 + i * 26, W, 11);
      x.fillStyle = '#333c46'; x.fillRect(W * 0.16, H * 0.34, W * 0.68, H * 0.66); // 背带裤身
      x.fillStyle = '#2a323c'; x.fillRect(W * 0.30, H * 0.34, W * 0.40, H * 0.30); // 胸挡
      x.strokeStyle = '#c8a24a'; x.lineWidth = 3; x.strokeRect(W * 0.36, H * 0.42, W * 0.28, H * 0.15); // 口袋缝线
      x.fillStyle = '#333c46'; x.fillRect(W * 0.20, 0, W * 0.10, H * 0.36); x.fillRect(W * 0.70, 0, W * 0.10, H * 0.36); // 背带
      x.fillStyle = '#c8a24a'; x.beginPath(); x.arc(W * 0.25, H * 0.35, 6, 0, 7); x.arc(W * 0.75, H * 0.35, 6, 0, 7); x.fill();
    } else { // 绿卫衣＋兜兜
      x.fillStyle = '#67784c'; x.fillRect(0, 0, W, H);
      x.fillStyle = '#596a40'; x.fillRect(0, 0, W, H * 0.16);
      x.fillStyle = '#5d7045'; x.beginPath(); x.moveTo(W * 0.22, H * 0.58); x.lineTo(W * 0.78, H * 0.58); x.lineTo(W * 0.70, H * 0.94); x.lineTo(W * 0.30, H * 0.94); x.closePath(); x.fill(); // 育儿袋兜
      x.strokeStyle = '#48573a'; x.lineWidth = 4; x.stroke();
      x.fillStyle = '#e8e2d2'; x.beginPath(); x.arc(W * 0.66, H * 0.34, 13, 0, 7); x.fill(); // 小徽章
      x.fillStyle = '#a06844'; x.beginPath(); x.arc(W * 0.66, H * 0.34, 6, 0, 7); x.fill();
      x.fillStyle = '#48573a'; x.fillRect(W * 0.40, 0, W * 0.20, H * 0.10); // 领口阴影
    }
  });
  const backC = boxPrint(256, 214, (x, W, H) => {
    x.fillStyle = isG ? '#333c46' : '#5d7045'; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(0,0,0,0.14)'; x.fillRect(0, H * 0.5, W, 4);
    if (!isG) { x.fillStyle = '#48573a'; x.beginPath(); x.ellipse(W / 2, H * 0.10, W * 0.20, H * 0.13, 0, 0, 7); x.fill(); } // 帽兜
  });
  const sideC = boxPrint(128, 214, (x, W, H) => { x.fillStyle = isG ? '#2c343e' : '#596a40'; x.fillRect(0, 0, W, H); });
  const topC = boxPrint(128, 128, (x, W, H) => { x.fillStyle = isG ? '#e8e2d2' : '#596a40'; x.fillRect(0, 0, W, H); });
  const torsoMats = [sideC, sideC, topC, sideC, frontC, backC].map(c => patchReveal(new THREE.MeshLambertMaterial({ map: texOf(c) }), c));
  const torsoMesh = new THREE.Mesh(new THREE.BoxGeometry(H0.torsoW, H0.torsoH, H0.torsoD), torsoMats);
  torsoMesh.position.y = H0.torsoH / 2; torsoMesh.castShadow = true; torso.add(torsoMesh);
  // 衣摆 flap（弹簧从动）
  const hemPivot = new THREE.Group(); hemPivot.position.set(0, 0.10, H0.torsoD / 2 + 0.01); torso.add(hemPivot);
  const hem = paperCard(rrPts(1, 1, 0.18), 0.56, 0.15, printCard(200, 54, rrPts(1, 1, 0.18), (x, W, H) => { pathOf(x, rrPts(1, 1, 0.18), W, H); x.fillStyle = isG ? '#333c46' : '#596a40'; x.fill(); }), 0.03);
  hem.position.y = -0.075; hemPivot.add(hem);
  const hemSpring = heroSpring(new Spring(0, 70, 9));
  // —— 手臂（肩铰链→上臂→肘铰链→前臂→手）——
  const sleeve = isG ? '#d9cfc0' : '#67784c', sleeveDeep = isG ? '#b8ab98' : '#596a40';
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * (H0.torsoW / 2 + 0.03), H0.torsoH - 0.06, 0); torso.add(sh);
    const upM = paperCard(LIMB_PTS, 0.17, 0.30, limbPrint(80, 140, sleeve, sleeveDeep, true), 0.075, { cast: true });
    upM.position.y = -0.15; sh.add(upM); sh.add(rivet(0.042));
    const el = new THREE.Group(); el.position.y = -0.30; sh.add(el);
    const foM = paperCard(LIMB_PTS, 0.14, 0.27, limbPrint(68, 128, skin, '#dfa878', false), 0.06, { cast: true });
    foM.position.y = -0.135; el.add(foM); el.add(rivet(0.034));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshLambertMaterial({ color: skin }));
    hand.position.y = -0.29; hand.castShadow = true; el.add(hand);
    const handAnchor = new THREE.Object3D(); handAnchor.position.y = -0.29; el.add(handAnchor);
    J[s < 0 ? 'shL' : 'shR'] = sh; J[s < 0 ? 'elL' : 'elR'] = el; J[s < 0 ? 'handL' : 'handR'] = handAnchor;
  }
  // —— 头（颈铰链→2.5D 头卡＋附件）——
  const neck = new THREE.Group(); neck.position.y = H0.torsoH + 0.02; torso.add(neck); neck.add(rivet(0.05));
  const tilt = new THREE.Group(); tilt.position.y = 0.10; neck.add(tilt);
  const headW = 1.16, headH = 1.28;
  const backHairPrint = printCard(512, 560, HEAD_PTS[kind], (x, W, H) => { pathOf(x, HEAD_PTS[kind], W, H); x.fillStyle = isG ? '#43302a' : '#54371f'; x.fill(); });
  const backHair = paperCard(HEAD_PTS[kind], headW * 1.02, headH * 1.02, backHairPrint, 0.03);
  backHair.position.set(0, headH / 2, -0.05); tilt.add(backHair);
  const exprNames = Object.keys(plates);
  const headPrints = {}; for (const n of exprNames) headPrints[n] = headPrint(kind, plates[n]);
  const headTex = {}; for (const n of exprNames) { headTex[n] = texOf(headPrints[n]); PRELOAD_TEX.push(headTex[n]); }
  const mkCard = (print) => { const m = paperCard(HEAD_PTS[kind], headW, headH, print, 0.045, { cast: true }); m.position.y = headH / 2; return m; };
  const cardA = mkCard(headPrints[exprNames[0]]), cardB = mkCard(headPrints[exprNames[0]]);
  cardB.position.z = 0.004; cardB.material[0].transparent = true; cardB.material[0].opacity = 0; cardB.visible = false;
  tilt.add(cardA, cardB);
  const expr = { cur: exprNames[0], fade: 1, turn: heroSpring(new Spring(0, 120, 10)) };
  const headAPI = {
    cardBRef: () => cardB,
    set(name) {
      if (name === expr.cur || !headPrints[name]) return;
      cardB.material[0].map = headTex[name]; cardB.material[0].needsUpdate = true;
      expr.cur = name; expr.fade = 0; expr.turn.v += 4.2; // 转头冲量：切换伴随转头＋回弹，不硬切
    },
    update(dt) {
      if (expr.fade < 1) { cardB.visible = true; expr.fade = Math.min(1, expr.fade + dt / 0.32); cardB.material[0].opacity = expr.fade; cardA.material[0].opacity = 1; }
      else if (cardB.material[0].opacity > 0) { // 交接完成：把新表情落到 A 卡，B 退场
        cardA.material[0].map = cardB.material[0].map; cardA.material[0].needsUpdate = true; cardB.material[0].opacity = 0; cardB.visible = false;
      }
      expr.turn.step(dt); tilt.rotation.y = expr.turn.x * 0.10;
    },
  };
  // 附件
  const attach = new THREE.Group(); tilt.add(attach);
  if (isG) { // 黄耳机：带＋双杯（独立件，压在发侧）
    const yel = new THREE.MeshLambertMaterial({ color: '#e8b93b' });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.026, 8, 24, Math.PI), new THREE.MeshLambertMaterial({ color: '#d9a92e' }));
    band.position.y = headH * 0.56; band.rotation.z = 0; attach.add(band);
    for (const s of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.075, 20), yel);
      cup.rotation.z = Math.PI / 2; cup.position.set(s * headW * 0.52, headH * 0.56, 0); cup.castShadow = true; attach.add(cup);
      const ringM = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.02, 20), EDGE_MAT);
      ringM.rotation.z = Math.PI / 2; ringM.position.set(s * headW * 0.50, headH * 0.56, 0); attach.add(ringM);
    }
    // 两侧长发绺（flap 弹簧）
    for (const s of [-1, 1]) {
      const lockP = new THREE.Group(); lockP.position.set(s * headW * 0.46, headH * 0.52, -0.02); tilt.add(lockP);
      const lockPts = [[0.2, 0], [0.8, 0], [0.95, 0.7], [0.6, 1], [0.3, 0.92], [0.05, 0.6]];
      const lock = paperCard(lockPts, 0.30, 0.78, printCard(128, 330, lockPts, (x, W, H) => { pathOf(x, lockPts, W, H); x.fillStyle = '#43302a'; x.fill(); x.strokeStyle = '#2e201b'; x.lineWidth = 4; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(W * (0.3 + i * 0.2), 8); x.lineTo(W * (0.35 + i * 0.18), H - 10); x.stroke(); } }), 0.03);
      lock.position.y = -0.39; lockP.add(lock);
      J[s < 0 ? 'lockL' : 'lockR'] = { pivot: lockP, spring: heroSpring(new Spring(0, 55, 7)) };
    }
    // 背后长发（垂到腰，弹簧微摆）
    const bhP = new THREE.Group(); bhP.position.set(0, H0.torsoH - 0.02, -H0.torsoD / 2 - 0.03); torso.add(bhP);
    const bhPts = [[0.06, 0], [0.94, 0], [0.88, 0.75], [0.7, 1], [0.5, 0.9], [0.3, 1], [0.12, 0.75]];
    const bh = paperCard(bhPts, 0.86, 0.78, printCard(300, 270, bhPts, (x, W, H) => { pathOf(x, bhPts, W, H); x.fillStyle = '#3a2a24'; x.fill(); x.strokeStyle = '#2e201b'; x.lineWidth = 4; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(W * (0.15 + i * 0.14), 6); x.lineTo(W * (0.2 + i * 0.13), H - 8); x.stroke(); } }), 0.03);
    bh.position.y = -0.39; bhP.add(bh);
    J.backHair = { pivot: bhP, spring: heroSpring(new Spring(0, 48, 8)) };
  } else { // n04：头顶卷毛簇卡（弹簧）＋帽兜已在背印
    const tuftP = new THREE.Group(); tuftP.position.set(0.05, headH * 0.97, 0); tilt.add(tuftP);
    const tPts = [[0.1, 0.55], [0.05, 0.25], [0.3, 0.02], [0.5, 0.22], [0.68, 0.0], [0.92, 0.2], [0.95, 0.55], [0.7, 0.8], [0.45, 0.68], [0.25, 0.85]];
    const tuft = paperCard(tPts, 0.52, 0.30, printCard(220, 128, tPts, (x, W, H) => { pathOf(x, tPts, W, H); x.fillStyle = '#6e4a2e'; x.fill(); x.strokeStyle = '#54371f'; x.lineWidth = 5; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(W * (0.2 + i * 0.15), H * 0.45, 13, 0.5, 4.2); x.stroke(); } }), 0.03);
    tuft.position.y = 0.10; tuftP.add(tuft);
    J.tuft = { pivot: tuftP, spring: heroSpring(new Spring(0, 60, 7)) };
  }
  J.neck = neck; J.tilt = tilt; J.torso = torso; J.hemPivot = hemPivot; J.hemSpring = hemSpring;
  return { group: g, J, head: headAPI, kind, H0 };
}

// ---------- 场景：秋千块（静态壳合批＋动态折片≤10） ----------
const world = new THREE.Group(); scene.add(world);
const risers = []; // reveal 铰链弹起件 {group, delay, spring, axis}
function riser(group, delay) { const s = new Spring(-1.5, 60, 9); s.target = 0; risers.push({ group, delay, spring: s }); group.rotation.x = -1.5; return group; }

// 地面（整页印刷：奶油纸基底＋草坪＋小路＋花圃土＋静态件贴地假影）
const groundC = (() => {
  const W = 1024, H = 768, c = cnv(W, H), x = c.getContext('2d');
  x.fillStyle = '#f7efdc'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#e9dfc6'; for (let i = 0; i < 26; i++) { x.beginPath(); x.ellipse(rnd() * W, rnd() * H, 30 + rnd() * 70, 18 + rnd() * 40, rnd() * 3, 0, 7); x.fill(); }
  // 草坪（哑光纸绿，嵌套色阶）
  const lawn = (cx, cy, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill(); };
  lawn(W * 0.30, H * 0.62, W * 0.34, H * 0.30, '#a8bf7d'); lawn(W * 0.28, H * 0.60, W * 0.28, H * 0.24, '#93b264'); lawn(W * 0.30, H * 0.63, W * 0.20, H * 0.16, '#86a657');
  lawn(W * 0.78, H * 0.40, W * 0.26, H * 0.22, '#a8bf7d'); lawn(W * 0.80, H * 0.42, W * 0.19, H * 0.15, '#93b264');
  // 小路（弯两次的引导线）
  x.strokeStyle = '#ddd0ae'; x.lineWidth = 44; x.lineCap = 'round';
  x.beginPath(); x.moveTo(W * 0.06, H * 0.98); x.bezierCurveTo(W * 0.30, H * 0.80, W * 0.40, H * 0.72, W * 0.52, H * 0.58); x.bezierCurveTo(W * 0.62, H * 0.46, W * 0.60, H * 0.40, W * 0.66, H * 0.30); x.stroke();
  x.strokeStyle = '#d3c49c'; x.lineWidth = 3; x.setLineDash([16, 12]); x.beginPath(); x.moveTo(W * 0.06, H * 0.98); x.bezierCurveTo(W * 0.30, H * 0.80, W * 0.40, H * 0.72, W * 0.52, H * 0.58); x.stroke(); x.setLineDash([]);
  // 花圃土（秋千右前）
  x.fillStyle = '#6e4f30'; x.beginPath(); x.ellipse(W * 0.665, H * 0.635, W * 0.115, H * 0.052, 0, 0, 7); x.fill();
  x.fillStyle = '#7d5a38'; x.beginPath(); x.ellipse(W * 0.665, H * 0.63, W * 0.10, H * 0.042, 0, 0, 7); x.fill();
  // 静态件贴地假影（秋千架脚/树/楼）
  x.fillStyle = 'rgba(74,52,24,0.20)';
  for (const [fx, fy, rx, ry] of [[0.395, 0.545, 0.035, 0.012], [0.605, 0.545, 0.035, 0.012], [0.20, 0.47, 0.05, 0.014], [0.86, 0.44, 0.05, 0.014], [0.13, 0.30, 0.10, 0.02]]) { x.beginPath(); x.ellipse(W * fx, H * fy, W * rx, H * ry, 0, 0, 7); x.fill(); }
  fibre(x, W, H, 2600, 0.045);
  return c;
})();
const groundMat = patchReveal(new THREE.MeshLambertMaterial({ map: texOf(groundC) }), groundC);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(34, 25.5), groundMat);
ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -2); ground.receiveShadow = true; world.add(ground);
const farGround = new THREE.Mesh(new THREE.PlaneGeometry(160, 120), new THREE.MeshLambertMaterial({ color: '#ece0c2' }));
farGround.rotation.x = -Math.PI / 2; farGround.position.set(0, -0.03, -18); world.add(farGround);

// —— 秋千架（prismFold 立柱＋横梁，静态壳） ——
const swing = new THREE.Group(); world.add(swing);
const woodC = boxPrint(128, 128, (x, W, H) => { x.fillStyle = '#8a5a34'; x.fillRect(0, 0, W, H); x.strokeStyle = '#6e4525'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(0, 20 + i * 30); x.bezierCurveTo(W * 0.3, 14 + i * 30, W * 0.7, 26 + i * 30, W, 18 + i * 30); x.stroke(); } });
const woodMat = patchReveal(new THREE.MeshLambertMaterial({ map: texOf(woodC) }), woodC);
function prismPost(len, w) { const m = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.62, w, len, 4, 1), woodMat); m.rotation.y = Math.PI / 4; m.castShadow = true; return m; }
const BAR_Y = 3.05, POST_X = 1.5;
for (const s of [-1, 1]) {
  const legA = prismPost(3.3, 0.13); legA.position.set(s * POST_X, BAR_Y / 2, 0.52); legA.rotation.x = 0.17; swing.add(legA);
  const legB = prismPost(3.3, 0.13); legB.position.set(s * POST_X, BAR_Y / 2, -0.52); legB.rotation.x = -0.17; swing.add(legB);
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 1.15), woodMat); brace.position.set(s * POST_X, 1.15, 0); swing.add(brace);
}
const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, POST_X * 2 + 0.5, 10), woodMat);
bar.rotation.z = Math.PI / 2; bar.position.y = BAR_Y; bar.castShadow = true; swing.add(bar);
// 秋千摆组（绕横梁摆动）：绳（纸条）＋座板＋靠背
const pendulum = new THREE.Group(); pendulum.position.set(0, BAR_Y, 0); swing.add(pendulum);
const ROPE_L = 1.92, SEAT_Y = -ROPE_L;
const seatGroup = new THREE.Group(); seatGroup.position.y = SEAT_Y; pendulum.add(seatGroup);
let seatBackAnchor, seatBackAnchorR, ropeGripL, ropeGripR;
{
  const ropeC = boxPrint(32, 256, (x, W, H) => { x.fillStyle = '#c9b489'; x.fillRect(0, 0, W, H); x.strokeStyle = '#a68d5c'; x.lineWidth = 2; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(0, i * 22); x.lineTo(W, i * 22 + 10); x.stroke(); } });
  const rMat = patchReveal(new THREE.MeshLambertMaterial({ map: texOf(ropeC) }), ropeC);
  for (const s of [-1, 1]) {
    const rope = new THREE.Mesh(new THREE.BoxGeometry(0.035, ROPE_L, 0.012), rMat);
    rope.position.set(s * 0.52, -ROPE_L / 2, 0); pendulum.add(rope);
  }
  const seatC = boxPrint(256, 64, (x, W, H) => { x.fillStyle = '#a06a3e'; x.fillRect(0, 0, W, H); x.strokeStyle = '#8a5a34'; x.lineWidth = 3; for (let i = 0; i < 5; i++) x.strokeRect(8 + i * 50, 8, 42, H - 16); });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.055, 0.46), patchReveal(new THREE.MeshLambertMaterial({ map: texOf(seatC) }), seatC));
  seat.castShadow = true; seatGroup.add(seat);
  const backC2 = boxPrint(256, 48, (x, W, H) => { x.fillStyle = '#a06a3e'; x.fillRect(0, 0, W, H); x.fillStyle = '#8a5a34'; x.fillRect(0, H * 0.4, W, H * 0.2); });
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.16, 0.045), patchReveal(new THREE.MeshLambertMaterial({ map: texOf(backC2) }), backC2));
  back.position.set(0, 0.10, -0.21); back.castShadow = true; seatGroup.add(back);
  seatBackAnchor = new THREE.Object3D(); seatBackAnchor.position.set(-0.30, -0.05, -0.26); seatGroup.add(seatBackAnchor); // 左手接触点（靠背上沿后表面）
  seatBackAnchorR = new THREE.Object3D(); seatBackAnchorR.position.set(0.30, -0.05, -0.26); seatGroup.add(seatBackAnchorR); // 右手接触点
  ropeGripL = new THREE.Object3D(); ropeGripL.position.set(-0.52, 0.62, 0); seatGroup.add(ropeGripL); // 坐在座板上时双手握绳点（座板局部）
  ropeGripR = new THREE.Object3D(); ropeGripR.position.set(0.52, 0.62, 0); seatGroup.add(ropeGripR);
}
// —— 花圃：主黄花（分层卡，真投影）＋同族小花实例化 ——
const flowerSprings = [];
function flowerCard(scale, hero) {
  const grp = new THREE.Group();
  const stemC = boxPrint(16, 128, (x, W, H) => { x.fillStyle = '#5d8140'; x.fillRect(0, 0, W, H); });
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.5, 0.012), patchReveal(new THREE.MeshLambertMaterial({ map: texOf(stemC) }), stemC));
  stem.position.y = 0.25; grp.add(stem);
  const petalPts = [[0.5, 0], [0.62, 0.3], [0.98, 0.28], [0.78, 0.5], [0.95, 0.78], [0.64, 0.72], [0.5, 1], [0.36, 0.72], [0.05, 0.78], [0.22, 0.5], [0.02, 0.28], [0.38, 0.3]];
  const head = paperCard(petalPts, 0.34, 0.34, printCard(128, 128, petalPts, (x, W, H) => {
    pathOf(x, petalPts, W, H); x.fillStyle = '#f2b53a'; x.fill();
    x.fillStyle = '#f6c64a'; x.beginPath(); x.ellipse(W / 2, H / 2, W * 0.30, H * 0.30, 0, 0, 7); x.fill();
    x.fillStyle = '#d98e22'; x.beginPath(); x.ellipse(W / 2, H / 2, W * 0.15, H * 0.15, 0, 0, 7); x.fill();
  }), 0.025, { cast: hero });
  head.position.y = 0.56; grp.add(head);
  grp.scale.setScalar(scale);
  return grp;
}
const heroFlower = flowerCard(1.9, true); heroFlower.position.set(3.1, 0, 1.15); world.add(riser(heroFlower, 0.15));
flowerSprings.push({ obj: heroFlower, spring: heroSpring(new Spring(0, 42, 6)), amp: 0.05 });
// 小花＋草丛：InstancedMesh（静态壳合批的实例化部分）
{
  const stemGeo = new THREE.BoxGeometry(0.025, 0.3, 0.01);
  const stemMat = new THREE.MeshLambertMaterial({ color: '#5d8140' });
  const headGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const headMat = new THREE.MeshLambertMaterial({ color: '#f2b53a' });
  const tuftGeo = new THREE.ConeGeometry(0.09, 0.26, 5);
  const tuftMat = new THREE.MeshLambertMaterial({ color: '#7fa653' });
  const NF = 42, NT = 60;
  const stems = new THREE.InstancedMesh(stemGeo, stemMat, NF), heads = new THREE.InstancedMesh(headGeo, headMat, NF), tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, NT);
  const M = new THREE.Matrix4(), Qt = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), Pv = new THREE.Vector3();
  for (let i = 0; i < NF; i++) {
    const a = rnd() * 6.28, rr = Math.sqrt(rnd());
    const fx = 3.05 + Math.cos(a) * rr * 1.55, fz = 1.1 + Math.sin(a) * rr * 0.72;
    Pv.set(fx, 0.15, fz); M.compose(Pv, Qt, S); stems.setMatrixAt(i, M);
    Pv.set(fx, 0.33, fz); M.compose(Pv, Qt, S); heads.setMatrixAt(i, M);
  }
  for (let i = 0; i < NT; i++) {
    const fx = (rnd() - 0.5) * 15, fz = (rnd() - 0.5) * 11 + 0.5;
    if (Math.abs(fx) < 2.2 && Math.abs(fz) < 1.6) { i--; continue; }
    Pv.set(fx, 0.12, fz); S.setScalar(0.8 + rnd() * 0.7); M.compose(Pv, Qt, S); tufts.setMatrixAt(i, M); S.set(1, 1, 1);
  }
  world.add(stems, heads, tufts);
}
// —— 校园点缀：圆冠树（十字插片）×2、教学楼剪影、围栏卡、灌木分层卡 ——
function treeCross(x, z, s, delay) {
  const grp = new THREE.Group(); grp.position.set(x, 0, z); grp.scale.setScalar(s);
  const trunk = prismPost(1.5, 0.16); trunk.position.y = 0.7; grp.add(trunk);
  const crownPts = [[0.5, 0.0], [0.60, 0.05], [0.70, 0.02], [0.78, 0.10], [0.90, 0.12], [0.92, 0.24], [1.0, 0.34], [0.94, 0.46], [0.99, 0.58], [0.88, 0.68], [0.86, 0.82], [0.72, 0.86], [0.62, 0.97], [0.48, 0.92], [0.36, 1.0], [0.26, 0.88], [0.12, 0.86], [0.14, 0.72], [0.02, 0.62], [0.08, 0.48], [0.0, 0.36], [0.10, 0.26], [0.10, 0.13], [0.24, 0.12], [0.30, 0.03], [0.42, 0.07]];
  const crownPrint = printCard(300, 300, crownPts, (x2, W, H) => {
    pathOf(x2, crownPts, W, H); x2.fillStyle = '#7fa653'; x2.fill();
    x2.save(); pathOf(x2, crownPts, W, H); x2.clip();
    x2.fillStyle = '#5d8140'; x2.beginPath(); x2.ellipse(W * 0.62, H * 0.78, W * 0.45, H * 0.35, 0, 0, 7); x2.fill();
    x2.fillStyle = '#93b264'; x2.beginPath(); x2.ellipse(W * 0.34, H * 0.28, W * 0.30, H * 0.24, 0, 0, 7); x2.fill();
    x2.fillStyle = '#86a657'; for (let i = 0; i < 16; i++) { x2.beginPath(); x2.ellipse(rnd() * W, rnd() * H, 15 + rnd() * 12, 10 + rnd() * 8, rnd() * 3, 0, 7); x2.fill(); }
    x2.restore();
  });
  for (const ry of [0, Math.PI / 2]) {
    const c = paperCard(crownPts, 2.0, 2.0, crownPrint, 0.04);
    c.position.y = 2.35; c.rotation.y = ry; c.castShadow = true; grp.add(c);
  }
  world.add(riser(grp, delay));
  flowerSprings.push({ obj: grp, spring: heroSpring(new Spring(0, 30, 6)), amp: 0.012 });
  return grp;
}
treeCross(-4.6, -1.8, 1.15, 0.35); treeCross(5.4, -2.6, 0.95, 0.5);
{ // 教学楼剪影（远景分层卡）
  const bPts = [[0.02, 0.98], [0.02, 0.30], [0.10, 0.30], [0.10, 0.16], [0.90, 0.16], [0.90, 0.30], [0.98, 0.30], [0.98, 0.98]];
  const bPrint = printCard(640, 300, bPts, (x, W, H) => {
    pathOf(x, bPts, W, H); x.fillStyle = '#c08552'; x.fill();
    x.save(); pathOf(x, bPts, W, H); x.clip();
    x.fillStyle = '#b45a38'; x.fillRect(0, 0, W, H * 0.17);
    x.fillStyle = '#ffe9b8'; for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) x.fillRect(W * (0.08 + i * 0.125), H * (0.38 + r * 0.26), W * 0.07, H * 0.16);
    x.fillStyle = 'rgba(0,0,0,0.10)'; x.fillRect(0, H * 0.86, W, H * 0.14);
    x.restore();
  });
  const b = paperCard(bPts, 9.5, 4.4, bPrint, 0.05);
  b.position.y = 2.2;
  const bBase = new THREE.Group(); bBase.position.set(-3.4, 0, -8.6); bBase.rotation.y = 0.10; bBase.add(b); world.add(riser(bBase, 0.7));
}
{ // 围栏（一段长卡，尖桩轮廓）
  const fPts = [[0, 1], [0, 0.22]];
  for (let i = 0; i < 12; i++) { const x0 = i / 12; fPts.push([x0 + 0.012, 0.22], [x0 + 0.041, 0.02], [x0 + 0.070, 0.22]); }
  fPts.push([1, 0.22], [1, 1]);
  const fPrint = printCard(720, 90, fPts, (x, W, H) => { pathOf(x, fPts, W, H); x.fillStyle = '#a8895e'; x.fill(); x.fillStyle = '#8a6c44'; x.fillRect(0, H * 0.42, W, H * 0.10); x.fillRect(0, H * 0.72, W, H * 0.10); });
  const f = paperCard(fPts, 7.2, 0.85, fPrint, 0.04);
  f.position.y = 0.425;
  const fBase = new THREE.Group(); fBase.position.set(-4.4, 0, -3.4); fBase.rotation.y = 0.06; fBase.add(f); world.add(riser(fBase, 0.55));
}
for (const [bx, bz, bs] of [[-2.9, -3.2, 1], [4.3, -4.4, 1.3], [-6.3, -0.6, 0.8]]) { // 灌木分层卡
  const bPts = [[0.5, 0.02], [0.78, 0.10], [0.95, 0.35], [0.92, 0.68], [0.72, 0.92], [0.5, 1], [0.28, 0.92], [0.08, 0.68], [0.05, 0.35], [0.22, 0.10]];
  const bush = paperCard(bPts, 1.15 * bs, 0.8 * bs, printCard(220, 160, bPts, (x, W, H) => {
    pathOf(x, bPts, W, H); x.fillStyle = '#7fa653'; x.fill();
    x.save(); pathOf(x, bPts, W, H); x.clip();
    x.fillStyle = '#5d8140'; x.beginPath(); x.ellipse(W * 0.6, H * 0.8, W * 0.42, H * 0.3, 0, 0, 7); x.fill();
    x.fillStyle = '#93b264'; for (let i = 0; i < 8; i++) { x.beginPath(); x.ellipse(rnd() * W, rnd() * H * 0.7, 16, 10, rnd() * 3, 0, 7); x.fill(); }
    x.restore();
  }), 0.04);
  bush.position.y = 0.4 * bs;
  const bushBase = new THREE.Group(); bushBase.position.set(bx, 0, bz); bushBase.rotation.y = rnd() * 0.8 - 0.4; bushBase.add(bush); world.add(riser(bushBase, 0.4 + rnd() * 0.3));
}
// —— 歌词纸条卡（占位行，立在秋千右前锚点；逐字成形靠印刷遮罩，不是底部字幕条） ——
const LYRIC_LINES = ['故事的小黄花', '从出生那年就飘着'];
const lyricState = { chars: 0 };
let lyricMesh, lyricCtx, lyricCanvas;
{
  lyricCanvas = cnv(640, 200); lyricCtx = lyricCanvas.getContext('2d');
  const stake = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.9, 0.045), woodMat);
  stake.position.set(2.35, 0.45, 1.75); world.add(stake);
  const cardPts = rrPts(1, 1, 0.10);
  lyricMesh = paperCard(cardPts, 1.9, 0.60, lyricCanvas, 0.035, { cast: true });
  lyricMesh.position.y = 0.30;
  const lyricBase = new THREE.Group(); lyricBase.position.set(2.35, 0.88, 1.75); lyricBase.rotation.y = -0.38;
  lyricBase.add(lyricMesh); world.add(riser(lyricBase, 0.9));
}
function drawLyric(chars) { // 逐字成形：已成形字亮、未成形不画（纸面留空）
  const x = lyricCtx, W = 640, H = 200;
  x.clearRect(0, 0, W, H);
  x.fillStyle = '#f6ead2'; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#4a3421'; x.lineWidth = 5; x.strokeRect(3, 3, W - 6, H - 6);
  x.fillStyle = '#43302a'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let budget = chars;
  LYRIC_LINES.forEach((line, li) => {
    x.font = `${li ? 40 : 46}px "PingFang SC","Hiragino Sans GB","Noto Serif CJK SC",serif`;
    const y = li ? 138 : 62;
    const n = Math.max(0, Math.min(line.length, budget)); budget -= n;
    if (n > 0) x.fillText(line.slice(0, n), W / 2, y);
  });
  lyricMesh.material[0].map.needsUpdate = true;
}

// ---------- 移轴后期（单 pass 近似：半分辨率模糊＋屏幕带混合；法则 6 的焦带） ----------
const rtScene = new THREE.WebGLRenderTarget(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio());
const rtBlur = new THREE.WebGLRenderTarget(Math.ceil(innerWidth / 2), Math.ceil(innerHeight / 2));
const postScene = new THREE.Scene();
const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const blurMat = new THREE.ShaderMaterial({
  uniforms: { tD: { value: rtScene.texture }, uPx: { value: new THREE.Vector2(1 / rtScene.width, 1 / rtScene.height) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform sampler2D tD; uniform vec2 uPx;
    void main(){ vec2 px = uPx;
      vec3 s = texture2D(tD, vUv).rgb * 0.20;
      s += texture2D(tD, vUv + px * vec2( 6.0, 0.0)).rgb * 0.10; s += texture2D(tD, vUv + px * vec2(-6.0, 0.0)).rgb * 0.10;
      s += texture2D(tD, vUv + px * vec2(0.0,  6.0)).rgb * 0.10; s += texture2D(tD, vUv + px * vec2(0.0, -6.0)).rgb * 0.10;
      s += texture2D(tD, vUv + px * vec2( 4.2, 4.2)).rgb * 0.10; s += texture2D(tD, vUv + px * vec2(-4.2, 4.2)).rgb * 0.10;
      s += texture2D(tD, vUv + px * vec2( 4.2,-4.2)).rgb * 0.10; s += texture2D(tD, vUv + px * vec2(-4.2,-4.2)).rgb * 0.10;
      gl_FragColor = vec4(s, 1.0); }`,
});
const compMat = new THREE.ShaderMaterial({
  uniforms: { tS: { value: rtScene.texture }, tB: { value: rtBlur.texture }, uFocus: { value: 0.46 }, uBand: { value: 0.21 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `varying vec2 vUv; uniform sampler2D tS; uniform sampler2D tB; uniform float uFocus; uniform float uBand;
    void main(){ vec3 sharp = texture2D(tS, vUv).rgb; vec3 blur = texture2D(tB, vUv).rgb;
      float d = abs(vUv.y - uFocus); float m = smoothstep(uBand, uBand + 0.30, d);
      vec3 col = mix(sharp, blur, m);
      float vig = smoothstep(1.25, 0.45, length(vUv - 0.5) * 1.4); col *= mix(0.88, 1.0, vig);
      gl_FragColor = vec4(col, 1.0); }`,
});
const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurMat);
postScene.add(postQuad);
function renderFrame() {
  renderer.info.reset();
  renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
  postQuad.material = blurMat; renderer.setRenderTarget(rtBlur); renderer.render(postScene, postCam);
  postQuad.material = compMat; renderer.setRenderTarget(null); renderer.render(postScene, postCam);
}

// ---------- 主角纸偶 ----------
const faceImgs = {}, plates = {};
let girl, boy;
async function initFaces() {
  for (const k of ['n03', 'n04']) { faceImgs[k] = await loadImg(FACE_DATA[k].data); plates[k] = makeFacePlates(faceImgs[k], k); }
}

// ---------- 导演：19.5 秒一镜到底（跟随→侧移→近景→拉远） ----------
const camKeys = [ // [t, pos, target]
  [0.0, [6.6, 4.7, 9.3], [0, 1.15, 0]],
  [2.2, [5.6, 4.0, 8.0], [-0.3, 1.05, 0.3]],
  [4.4, [4.6, 3.4, 7.0], [-0.4, 1.0, 0.4]],
  [6.0, [3.8, 2.8, 6.0], [0, 1.25, 0]],
  [8.6, [4.4, 2.7, 5.2], [0, 1.45, -0.1]],
  [10.4, [1.45, 2.35, 3.35], [0, 1.85, -0.35]], // 近景 3/4：女主脸 + 男主在后
  [12.4, [1.75, 2.45, 3.80], [0, 1.80, -0.30]],
  [14.6, [3.4, 2.9, 5.4], [0, 1.65, -0.25]],
  [16.6, [5.3, 4.0, 7.6], [0, 1.35, 0]],
  [19.5, [7.2, 5.2, 10.1], [0, 1.2, 0]],
];
const seatFollow = new THREE.Vector3();
function camAt(t) {
  let i = 0; while (i < camKeys.length - 2 && t > camKeys[i + 1][0]) i++;
  const [t0, p0, g0] = camKeys[i], [t1, p1, g1] = camKeys[i + 1];
  const u = smoother(clamp((t - t0) / (t1 - t0), 0, 1));
  const fw = sstep(8.8, 9.6, t) * (1 - sstep(12.6, 13.4, t)); // 近景段跟随权重
  camera.position.set(lerp(p0[0], p1[0], u) + seatFollow.x * 0.6 * fw, lerp(p0[1], p1[1], u), lerp(p0[2], p1[2], u) + seatFollow.z * 0.6 * fw);
  camera.lookAt(lerp(g0[0], g1[0], u) + seatFollow.x * 0.85 * fw, lerp(g0[1], g1[1], u), lerp(g0[2], g1[2], u) + seatFollow.z * 0.85 * fw);
}
// 距离驱动步态：相位由根部位移推进；支撑半周脚掌相对根部线性回带（世界速度≈0），摆动半周正弦抬脚
function walkCycle(P, x0, z0, x1, z1, t0, t1, t, dt, uKnown) {
  const u = uKnown !== undefined ? uKnown : sstep(t0, t1, t);
  const px = lerp(x0, x1, u), pz = lerp(z0, z1, u);
  if (!P.group.userData._wk) P.group.userData._wk = { phase: 0, px, pz };
  const wk = P.group.userData._wk;
  const dist = Math.hypot(px - wk.px, pz - wk.pz); wk.px = px; wk.pz = pz;
  const A = 0.30; // 脚掌前后偏移幅（单位）
  wk.phase += dist / (2 * A) * Math.PI; // 每前进 2A 相位推进 π（半周一支撑）
  const leg = (ph) => {
    const cyc = ((ph % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    let off, lift;
    if (cyc < Math.PI) { const uu = cyc / Math.PI; off = A * (1 - 2 * uu); lift = 0; } // 支撑：线性回带
    else { const uu = (cyc - Math.PI) / Math.PI; off = A * (-1 + 2 * uu); lift = Math.sin(Math.min(uu * 1.15, 1) * Math.PI); } // 摆动
    return { hip: -off / 0.68, knee: lift * 0.75 + (cyc < Math.PI ? 0.03 : 0), lift };
  };
  const lL = leg(wk.phase), lR = leg(wk.phase + Math.PI);
  const fade = Math.sin(Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) * Math.PI); // 首尾步幅收放
  return { hipL: lL.hip * Math.max(0.25, fade), hipR: lR.hip * Math.max(0.25, fade), kneeL: lL.knee, kneeR: lR.knee,
    armL: -lL.hip * 0.55, armR: -lR.hip * 0.55, bob: Math.abs(Math.sin(wk.phase)) * 0.03 * fade };
}
// 姿态混合工具
function poseMix(a, b, u) { const o = {}; for (const k in b) { if (a && a[k]) o[k] = [lerp(a[k][0], b[k][0], u), lerp(a[k][1], b[k][1], u), lerp(a[k][2], b[k][2], u)]; else o[k] = b[k]; } for (const k in a) if (!o[k]) o[k] = a[k]; return o; }
function applyPose(P, pose) {
  for (const k in pose) { const j = P.J[k]; if (j && j.rotation) j.rotation.set(pose[k][0], pose[k][1], pose[k][2]); }
}
const IDLE = { neck: [0.03, 0, 0], shL: [0.06, 0, 0.10], shR: [0.06, 0, -0.10], elL: [-0.18, 0, 0], elR: [-0.18, 0, 0], hipL: [0, 0, 0.03], hipR: [0, 0, -0.03], kneeL: [0.04, 0, 0], kneeR: [0.04, 0, 0] };

// 秋千物理（钟摆＋推力冲量）
const swingPhys = { th: 0.0, om: 0.0, lastPush: -9, amp: 0 };
const probe = { frames: [], contacts: [], slips: [], slipTrace: [], lyricUploads: 0, programs: null, textures: null, done: false };
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _vp = new THREE.Vector3();
function toPx(v3) { _vp.copy(v3).project(camera); return [(_vp.x * 0.5 + 0.5) * innerWidth, (-_vp.y * 0.5 + 0.5) * innerHeight, _vp.z]; }

let seated = false, sitDone = false;
function director(t, dt) {
  // reveal：0–1.3s 前沿扩散＋铰链弹起
  revealU.uRevealFront.value = t < 0.15 ? -10 : (t < 1.35 ? -1 + (t - 0.15) / 1.2 * 12 : 11 + sstep(1.35, 2.4, t) * 24);
  for (const r of risers) { if (t > 0.15 + r.delay) { r.spring.step(dt); r.group.rotation.x = r.spring.x; } }
  // 歌词逐字成形 2.2–8.5s
  const totalChars = LYRIC_LINES.join('').length;
  const lc = Math.floor(lerp(0, totalChars, sstep(2.2, 8.5, t)));
  if (lc !== lyricState.chars) { lyricState.chars = lc; drawLyric(lc); probe.lyricUploads++; }
  // —— 秋千物理 ——
  const g = 9.8, L = ROPE_L;
  let acc = -(g / L) * Math.sin(swingPhys.th) - 0.055 * swingPhys.om;
  // 推力时刻：摆到后极值（th 最大且 om 由正转负前）附近给冲量——以计划时刻近似（相位由物理决定，探针记录实际接触误差）
  swingPhys.om += acc * dt; swingPhys.th += swingPhys.om * dt;
  pendulum.rotation.x = swingPhys.th;
  swingPhys.amp = Math.max(swingPhys.amp * (1 - dt * 0.02), Math.abs(swingPhys.th));

  // —— 女主 n03 ——
  const G = girl, B = boy;
  if (t < 4.2) { // 站立等待（花圃旁，微晃）
    G.group.position.set(-1.60, 0, 1.80); G.group.rotation.y = 0.5 + Math.sin(t * 0.5) * 0.05;
    applyPose(G, poseMix(IDLE, { neck: [0.10, 0.35, 0] }, 0.5 + 0.5 * Math.sin(t * 0.4)));
  } else if (t < 5.8) { // 走到秋千前、转身、坐下
    const u = sstep(4.2, 5.0, t);
    G.group.position.set(lerp(-1.60, 0, u), 0, lerp(1.80, 0.62, u));
    G.group.rotation.y = t < 4.7 ? lerp(0.5, 2.0, sstep(4.2, 4.7, t)) : lerp(2.0, 0, sstep(4.7, 5.35, t));
    const wG = walkCycle(G, -1.60, 1.80, 0, 0.62, 4.2, 5.05, t, dt);
    const walkPose = { hipL: [wG.hipL, 0, 0.03], hipR: [wG.hipR, 0, -0.03], kneeL: [wG.kneeL, 0, 0], kneeR: [wG.kneeR, 0, 0], shL: [wG.armL, 0, 0.10], shR: [wG.armR, 0, -0.10], elL: [-0.25, 0, 0], elR: [-0.25, 0, 0], neck: [0.04, 0, 0] };
    G.group.position.y = wG.bob;
    if (t < 5.05) applyPose(G, walkPose);
    else { // 坐下过渡：根部落到座板局部系
      const su = sstep(5.05, 5.8, t);
      if (!seated && su > 0) { seated = true; }
      if (seated && !sitDone) {
        seatGroup.updateWorldMatrix(true, false);
        if (su >= 0.999) { // 挂接：保持世界姿态切到座板局部
          seatGroup.attach(G.group); sitDone = true;
          if (Math.abs(swingPhys.th) < 0.01) swingPhys.th = 0.30; // 坐稳即带起一个摆幅（须越过接触阈值），男主再逐次推大
        }
      }
      const sitPose = { hipL: [-1.45, 0, 0.05], hipR: [-1.45, 0, -0.05], kneeL: [1.25, 0, 0], kneeR: [1.25, 0, 0], shL: [-0.15, 0, -0.38], shR: [-0.15, 0, 0.38], elL: [-0.15, 0, -2.60], elR: [-0.15, 0, 2.60], neck: [0.06, 0, 0] };
      applyPose(G, poseMix(walkPose, sitPose, su));
      if (!sitDone) { // 未挂接前手动跟随座板高度（摆幅≈0 时座板静止，直接对位）
        G.group.position.set(0, 0.47 * su, 0.30 * (1 - su) + 0.02);
      }
    }
  } else { // 已坐稳：握绳坐姿（座板局部系，握点恒定）
    if (!sitDone) { seatGroup.attach(G.group); sitDone = true; if (Math.abs(swingPhys.th) < 0.01) swingPhys.th = 0.30; }
    const sitPose = { hipL: [-1.45, 0, 0.05], hipR: [-1.45, 0, -0.05], kneeL: [1.25, 0, 0], kneeR: [1.25, 0, 0], shL: [-0.15, 0, -0.38], shR: [-0.15, 0, 0.38], elL: [-0.15, 0, -2.60], elR: [-0.15, 0, 2.60], neck: [0.06, 0, 0] };
    if (t > 13.6 && t < 16.2) sitPose.neck = [0.05, 1.22, 0.08]; // 越肩回望他（平卡物理上限内取 3/4 回头）
    else if (t >= 16.2) sitPose.neck = [0.05, 0.15, 0];
    applyPose(G, sitPose);
    if (t > 9.6 && t < 13.6) G.head.set('smile');
    if (t >= 13.6 && t < 16.4) G.head.set('shy');
    if (t >= 16.4) G.head.set('smile');
  }
  // —— 男主 n04 ——
  if (t < 1.3) { B.group.position.set(-2.80, 0, 2.15); B.group.rotation.y = 1.15; applyPose(B, IDLE); }
  else if (t < 4.4) { // 走近：弧线到秋千后
    const u = sstep(1.3, 4.4, t);
    const px = lerp(-2.80, 0.0, u), pz = lerp(2.15, -1.32, u) - Math.sin(u * Math.PI) * 0.5;
    const prevX = lerp(-2.80, 0.0, Math.max(0, u - 0.01)), prevZ = lerp(2.15, -1.32, Math.max(0, u - 0.01)) - Math.sin(Math.max(0, u - 0.01) * Math.PI) * 0.5;
    const wB = walkCycle(B, -2.80, 2.15, 0.0, -1.32, 1.3, 4.4, t, dt, u);
    B.group.position.set(px, wB.bob, pz);
    B.group.rotation.y = Math.atan2(px - prevX, pz - prevZ);
    applyPose(B, { hipL: [wB.hipL, 0, 0.03], hipR: [wB.hipR, 0, -0.03], kneeL: [wB.kneeL, 0, 0], kneeR: [wB.kneeR, 0, 0], shL: [wB.armL, 0, 0.10], shR: [wB.armR, 0, -0.10], elL: [-0.30, 0, 0], elR: [-0.30, 0, 0], neck: [0.03, 0, 0] });
    // 脚滑探针：支撑脚（双脚中较低者且 y<0.05）的水平速度，逐脚维护上一帧位置
    if (PROBE && t > 1.7 && t < 4.25) {
      const pos = {};
      for (const s of ['L', 'R']) { B.J['foot' + s].getWorldPosition(_v1); pos[s] = [_v1.x, _v1.y, _v1.z]; }
      const sup = pos.L[1] <= pos.R[1] ? 'L' : 'R';
      if (probe._supFoot === sup) probe._supCount++; else { probe._supFoot = sup; probe._supCount = 0; }
      for (const s of ['L', 'R']) {
        const key = '_pf' + s, prev = probe[key];
        if (s === sup && pos[s][1] < 0.08 && prev && probe._supCount >= 4) { const v = Math.hypot(pos[s][0] - prev[0], pos[s][2] - prev[1]) / dt; probe.slips.push({ t: +t.toFixed(2), v }); if (probe.slipTrace.length < 400) probe.slipTrace.push({ t: +t.toFixed(2), s, x: +pos[s][0].toFixed(3), z: +pos[s][2].toFixed(3), rx: +B.group.position.x.toFixed(3), rz: +B.group.position.z.toFixed(3), v: +v.toFixed(2) }); }
        probe[key] = [pos[s][0], pos[s][2]];
      }
    }
  } else { // 推秋千位
    const pushPose = { hipL: [0.14, 0, 0.04], hipR: [-0.10, 0, -0.04], kneeL: [0.22, 0, 0], kneeR: [0.16, 0, 0], neck: [0.10, 0, 0] };
    B.group.rotation.y = 0; // 面朝 +z（秋千与镜头）
    // 接触窗：摆接近后极值且将向前（th>0.16 且 om<0.25）时双手前伸贴靠背；吸附修正根部 z
    const contact = swingPhys.th > 0.20 && t > 5.8;
    let arms;
    if (contact) {
      const shX = -(1.30 + swingPhys.th * 0.55); // 臂俯仰跟随摆高：手高与靠背锚点高同步
      arms = { shL: [shX, 0, 0.10], shR: [shX, 0, -0.10], elL: [-0.18, 0, 0], elR: [-0.18, 0, 0] };
      applyPose(B, poseMix(pushPose, arms, 1));
      // 吸附：先按当前姿态算手与接触点误差，再以根部位移＋肩角微调锁定（不用 IK）
      B.group.position.set(0, 0, -1.32);
      B.group.updateWorldMatrix(true, true);
      B.J.handL.getWorldPosition(_v1); seatBackAnchor.getWorldPosition(_v2);
      const errZ = _v2.z - _v1.z, errX = _v2.x - _v1.x;
      B.group.position.z += clamp(errZ, -0.30, 0.30);
      B.group.position.x += clamp(errX * 0.5, -0.16, 0.16);
      B.group.updateWorldMatrix(true, true);
      if (swingPhys.om < 0 && swingPhys.th > 0.26 && t - swingPhys.lastPush > 2.0) {
        swingPhys.om -= 0.55; swingPhys.lastPush = t; // 推力冲量（在后极值、开始前摆时）
      }
      if (PROBE) { // 接触误差（390×844 逻辑像素投影；锚点在屏内才计，避免离屏投影爆值）
        for (const [hand, anch] of [['handL', seatBackAnchor], ['handR', seatBackAnchorR]]) {
          B.J[hand].getWorldPosition(_v1); anch.getWorldPosition(_v4);
          const w = _v1.distanceTo(_v4);
          const p1 = toPx(_v1), p2 = toPx(_v4);
          if (p1[2] > 1 || p2[2] > 1) continue; // 相机后方不计
          if (p2[0] < 0 || p2[0] > innerWidth || p2[1] < 0 || p2[1] > innerHeight) continue; // 锚点离屏不计
          probe.contacts.push({ t: +t.toFixed(2), px: +Math.hypot(p1[0] - p2[0], p1[1] - p2[1]).toFixed(2), w: +w.toFixed(3) });
        }
      }
    } else {
      arms = { shL: [-0.35, 0, 0.14], shR: [-0.35, 0, -0.14], elL: [-0.5, 0, 0], elR: [-0.5, 0, 0] };
      B.group.position.set(0, 0, -1.32);
      applyPose(B, poseMix(pushPose, arms, 1));
      if (t > 14.4 && t < 16.0) { // 挥手
        applyPose(B, { shR: [-2.6, 0, -0.4], elR: [-0.4 + Math.sin(t * 9) * 0.35, 0, 0] });
      }
    }
    if (t > 5.8 && t < 9.6) B.head.set('neutral');
    if (t >= 9.6) B.head.set('smile');
  }
  // —— 从动弹簧：衣摆/发绺/后发/卷簇/花/树 ——
  for (const P of [G, B]) {
    P.J.hemSpring.target = Math.sin(t * 2.1 + (P === G ? 0 : 2)) * 0.05 - swingPhys.om * 0.10;
    P.J.hemSpring.step(dt); P.J.hemPivot.rotation.x = P.J.hemSpring.x;
    P.head.update(dt);
  }
  if (G.J.lockL) for (const s of ['lockL', 'lockR']) { const o = G.J[s]; o.spring.target = Math.sin(t * 1.7 + (s === 'lockL' ? 0 : 1.3)) * 0.06 - swingPhys.om * 0.16; o.spring.step(dt); o.pivot.rotation.x = o.spring.x; }
  if (G.J.backHair) { const o = G.J.backHair; o.spring.target = -swingPhys.om * 0.13; o.spring.step(dt); o.pivot.rotation.x = o.spring.x; }
  if (B.J.tuft) { const o = B.J.tuft; o.spring.target = Math.sin(t * 2.6) * 0.05; o.spring.step(dt); o.pivot.rotation.z = o.spring.x; }
  for (const f of flowerSprings) { f.spring.target = Math.sin(t * 1.3 + f.obj.position.x) * f.amp; f.spring.step(dt); f.obj.rotation.z = f.spring.x; }
  seatGroup.getWorldPosition(seatFollow); seatFollow.y = 0; // 座板水平位移（近景跟随用；静止位为原点附近）
  camAt(t);
}

// ---------- 主循环 / 固定步进 ----------
let simT = 0; const FIXED = 1 / 60;
function stepOnce(dt) { simT += dt; director(simT, dt); }
function collectProbe(dtReal) {
  if (!PROBE) return;
  const info = renderer.info;
  probe.frames.push({ t: +simT.toFixed(2), dt: probe._rawDt || dtReal, calls: info.render.calls, tris: info.render.triangles });
  if (simT > 1.6 && !probe.programs) { probe.programs = info.programs.length; probe.textures = info.memory.textures; }
}
async function main() {
  await initFaces();
  girl = buildPuppet('n03', plates.n03); girl.group.position.set(-1.60, 0, 1.80); scene.add(girl.group);
  boy = buildPuppet('n04', plates.n04); boy.group.position.set(-2.80, 0, 2.15); scene.add(boy.group);
  drawLyric(0);
  if (renderer.initTexture) for (const t2 of PRELOAD_TEX) renderer.initTexture(t2);
  // 预热：先跑 2 帧让全部纹理/程序完成上传与编译，之后计数才有意义
  girl.head.cardBRef().visible = true; boy.head.cardBRef().visible = true; // B 卡材质在预热帧完成编译，动画期不再编译
  director(0.01, FIXED); renderFrame(); director(0.02, FIXED); renderFrame();
  girl.head.cardBRef().visible = false; boy.head.cardBRef().visible = false;
  if (STILL) {
    simT = 0; while (simT < STILL_T - 1e-9) stepOnce(FIXED);
    renderFrame();
    window.__dbg = { boy, girl, swingPhys, probe, THREE, seatBackAnchor, seatBackAnchorR, pendulum };
    document.title = 'READY t=' + STILL_T;
    if (PROBE) finishProbe();
    return;
  }
  let last = performance.now(), acc = 0;
  renderer.setAnimationLoop(() => {
    const now = performance.now(); let dtReal = (now - last) / 1000; last = now; probe._rawDt = dtReal;
    dtReal = clamp(dtReal, 0.0005, 0.05);
    acc += dtReal;
    while (acc >= FIXED) { stepOnce(FIXED); acc -= FIXED; if (simT > TOTAL_T) { simT = 0; seated = false; sitDone = false; swingPhys.lastPush = -9; swingPhys.th = 0; swingPhys.om = 0; scene.attach(girl.group); } }
    renderFrame();
    collectProbe(dtReal);
    if (PROBE && simT > TOTAL_T - 0.1 && !probe.done) finishProbe();
  });
}
function finishProbe() {
  probe.done = true;
  const info = renderer.info;
  const dts = probe.frames.map(f => f.dt * 1000).sort((a, b) => a - b);
  const calls = probe.frames.length ? probe.frames.map(f => f.calls) : [0];
  const out = {
    viewport: [innerWidth, innerHeight], dpr: renderer.getPixelRatio(),
    drawCallsMax: Math.max(...calls), drawCallsMean: +(calls.reduce((a, b) => a + b, 0) / calls.length).toFixed(1),
    frameMsP95: dts.length ? +dts[Math.floor(dts.length * 0.95)].toFixed(2) : null, frameMsMean: dts.length ? +(dts.reduce((a, b) => a + b, 0) / dts.length).toFixed(2) : null,
    programsStart: probe.programs, programsEnd: info.programs.length,
    texturesStart: probe.textures, texturesEnd: info.memory.textures,
    lyricCanvasUploads: probe.lyricUploads,
    heroSpringCount: heroSprings.length + flowerSprings.length,
    contactPxMax: probe.contacts.length ? Math.max(...probe.contacts.map(c => c.px)) : null,
    contactPxP50: probe.contacts.length ? +probe.contacts.map(c => c.px).sort((a, b) => a - b)[probe.contacts.length >> 1].toFixed(2) : null,
    contactWorldMax: probe.contacts.length ? Math.max(...probe.contacts.map(c => c.w)) : null,
    contactWorldMean: probe.contacts.length ? +(probe.contacts.reduce((a, c) => a + c.w, 0) / probe.contacts.length).toFixed(3) : null,
    contactPxMean: probe.contacts.length ? +(probe.contacts.reduce((a, c) => a + c.px, 0) / probe.contacts.length).toFixed(2) : null,
    contactSamples: probe.contacts.length,
    footSlipMaxCms: probe.slips.length ? +(Math.max(...probe.slips.map(x => x.v)) * 100).toFixed(1) : null,
    footSlipMedianCms: probe.slips.length ? +(probe.slips.map(x => x.v).sort((a, b) => a - b)[probe.slips.length >> 1] * 100).toFixed(1) : null,
    slipsTop: probe.slips.slice().sort((a, b) => b.v - a.v).slice(0, 8).map(x => ({ t: x.t, cms: +(x.v * 100).toFixed(0) })),
    slipTrace: probe.slipTrace.filter((_, i) => i % 6 === 0),
    swingAmpMaxRad: +swingPhys.amp.toFixed(3),
    faces: {},
  };
  for (const k of ['n03', 'n04']) for (const n in plates[k]) out.faces[k + ':' + n] = plates[k][n].toDataURL('image/png');
  const el = document.getElementById('probe-out');
  el.style.display = 'block'; el.textContent = JSON.stringify(out);
  document.title = 'PROBE_DONE';
}
main().catch(e => { document.title = 'ERROR ' + e.message; console.error(e); });
