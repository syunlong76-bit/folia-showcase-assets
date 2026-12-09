// 《晴天》纸艺歌词适配场景 · 首版样板（立体书舞台）
// 规格本体：~/workspace/design-resources/papercraft-qingtian-world-bible.md（世界圣经 v1）
// 做法复用：papercraft-models/scene.js（评审页）的纸卡建造件（教学楼/纸树/校门/秋千/教室的窗/
// 小黄花/车棚/远山/太阳/虹/路灯）与 harness 引擎（popup 铰链卡、printGround、PaperPost 假移轴、
// mood 混合、setCameraController），印刷色板与评审页同一套 C，不另起风格。
// 时间轴为近似时间轴（approximate，按通行版本结构标注）；页面不带原唱音频，静音驱动。
import { createHarness } from './papercraft-models/harness.js';
import { boxFold, prismFold, layeredCard, makeCard, imageCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';

const Q = new URLSearchParams(location.search);

// ================= 色板（与评审页 scene.js 同一套） =================
const C = {
  ground: '#ddd4bf', wash: '#e7dec9', mat: '#efe7d2',
  lawn: '#93b264', lawnDeep: '#6d8f4c', leaf: '#7fa653', leafDeep: '#5d8140',
  flower: '#f2b53a', flowerDeep: '#d98e22', cream: '#f6ead2',
  brick: '#c08552', brickDeep: '#a06a3e', roof: '#b45a38', roofDeep: '#96482c',
  wood: '#8a5a34', woodDeep: '#6e4525', ink: '#3a2c1c',
  cloud: '#aebfca', cloudDeep: '#8fa3b0', rain: '#7fb3c8',
  mtnFar: '#8fae9d', mtnMid: '#74987f', mtnNear: '#5d8140',
  sun: '#f6c64a', sunDeep: '#e09f26', moon: '#dfe7f5', moonDeep: '#b9c6e2',
  pane: '#b9cdd6', paneDeep: '#8fa9b5', navy: '#2e4059', navyDeep: '#22334a',
  petal: '#e5a3b4', petalDeep: '#d98a94', soil: '#6e4f30', stone: '#b9ac93',
};
const RAINBOW = ['#d96a4e', '#eda83e', '#f2d06b', '#7fa653', '#5e8f86'];

// ================= 天气 mood（圣经 §2 色板：怀念暖黄 × 雨青） =================
// sunny 晴·暖黄 / cloudy 多云·暖灰 / rain 雨·雨青压暗 / clearing 放晴·暖光渐强
const MOODS = {
  sunny:    { key: '#ffdcb2', ki: 3.1, dir: [-0.62, 0.66, 0.48], fill: '#f2dcc2', fi: 0.85, sky: '#ffe9b8', skyG: '#d9b98a', si: 0.35, leak: '#a0602c', glow: 0.35, lamp: 0,
              post: { exposure: 0.92, tint: [1.03, 1.0, 0.96], saturation: 1.02, haze: '#e8c88f', hazeStart: 30, hazeEnd: 95, hazeAmount: 0.30, vignette: 0.10, vignetteColor: '#2a1c08', shadowTint: '#4a3418' } },
  cloudy:   { key: '#e9dfc6', ki: 2.3, dir: [-0.58, 0.60, 0.50], fill: '#ccd2c8', fi: 0.95, sky: '#e6dfc6', skyG: '#a9a58f', si: 0.50, leak: '#7a6a4a', glow: 0.55, lamp: 0.6,
              post: { exposure: 0.94, tint: [1.0, 0.99, 0.96], saturation: 0.92, haze: '#cfc4a4', hazeStart: 26, hazeEnd: 85, hazeAmount: 0.38, vignette: 0.11, vignetteColor: '#241c10', shadowTint: '#3d3423' } },
  rain:     { key: '#9db8c4', ki: 1.9, dir: [-0.50, 0.55, 0.46], fill: '#7fa0ae', fi: 1.05, sky: '#7fa8b8', skyG: '#4a6b7a', si: 0.85, leak: '#33505e', glow: 1.15, lamp: 3.2,
              post: { exposure: 0.90, tint: [0.96, 0.99, 1.04], saturation: 0.88, haze: '#5d7d8c', hazeStart: 18, hazeEnd: 65, hazeAmount: 0.55, vignette: 0.13, vignetteColor: '#0e1c26', shadowTint: '#1d3038' } },
  clearing: { key: '#ffd9a0', ki: 2.9, dir: [-0.64, 0.62, 0.48], fill: '#eed9b8', fi: 0.85, sky: '#ffe2ae', skyG: '#cdb183', si: 0.40, leak: '#96602e', glow: 0.60, lamp: 0.4,
              post: { exposure: 0.95, tint: [1.03, 1.0, 0.97], saturation: 1.0, haze: '#eac98f', hazeStart: 28, hazeEnd: 90, hazeAmount: 0.32, vignette: 0.10, vignetteColor: '#2a1c08', shadowTint: '#463214' } },
};
const GLOWV = { sunny: 0.35, cloudy: 0.55, rain: 1.15, clearing: 0.60 };

const H = createHarness({
  ground: '#e9dfc6', stock: '#f7efdc',
  view: { pitch: 44, dist: 58, target: [0, 1.6, -4], closer: 1.30 },
  bounds: { x0: -50, x1: 50, z0: -44, z1: 34 },
  roam: true, autoOpen: true,
  moods: MOODS, mood: 'sunny',
  focus: [0, 1.5, -4],
});
const { P2 } = H;
const T = H.THREE;
const rnd = P2.rng(20251206);
const popup = (pts, paint, o = {}) => { if (o.yaw === undefined && !o.node) o.yaw = o.cross ? -0.42 : 0; return H.popup(pts, paint, o); };
if (H.renderer) H.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); // 圣经 §7：DPR 上限 1.5

const stashGlow = (obj) => { const fns = []; obj.traverse((o) => { if (o.userData && o.userData.setGlow) { fns.push(o.userData.setGlow); o.userData.setGlow = undefined; } }); return fns; };
const mound = (w, h, lobes = 7, depth = 0.18) => P2.shape.mound(rnd, { w, h, lobes, depth });
const peak = (w, h, lean = 0.12) => { const p = [[w / 2, 0]]; for (let i = 1; i < 26; i++) { const t = i / 26, x = w / 2 - t * w, k = Math.min(1, Math.abs(x / (w / 2) - lean)); p.push([x, h * (1 - Math.pow(k, 1.65)) * (0.96 + 0.04 * Math.sin(t * 9))]); } p.push([-w / 2, 0]); return p; };
const circlePts = (r, n = 26) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };
const tuftPaint = (base) => (P) => {
  const { box, g } = P;
  P.gradient(P2.shade(base, 0.10), P2.shade(base, -0.12), 0.5); P.felt(0.8);
  P.draw(() => { g.strokeStyle = P2.shade(base, -0.35); g.lineWidth = box.w * 0.008; g.lineCap = 'round';
    for (let i = 0; i < 46; i++) { const x = box.x0 + box.w * (0.06 + rnd() * 0.88), y0 = box.y0 + box.h * (0.25 + rnd() * 0.6); g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + box.w * 0.02, y0 - box.h * 0.22, x + (rnd() - 0.5) * box.w * 0.05, y0 - box.h * (0.3 + rnd() * 0.25)); g.stroke(); } });
  P.innerShade(P2.shade(base, -0.5), { alpha: 0.25, blurPx: 5 });
};
const treePaint = (leaf, accent) => (P) => {
  const { box, g } = P, cx = (box.x0 + box.x1) / 2;
  P.gradient(P2.shade(leaf, 0.05), P2.shade(leaf, -0.16), 0.45); P.felt(0.85);
  P.layer((gg) => { gg.fillStyle = C.woodDeep; const tw = box.w * 0.19; gg.fillRect(cx - tw / 2, box.y0, tw, box.h * 0.36);
    gg.save(); gg.translate(cx, box.y0 + box.h * 0.33); for (const a of [-0.7, -0.35, 0.3, 0.65]) { gg.save(); gg.rotate(a); gg.fillRect(-tw * 0.16, 0, tw * 0.32, -box.h * 0.30); gg.restore(); } gg.restore(); }, C.woodDeep, { lip: 0.5 });
  const leafAt = (x, y, s, col) => { g.save(); g.translate(x, y); g.rotate((rnd() - 0.5) * 1.2); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, s, s * 0.62, 0, 0, 7); g.fill(); g.strokeStyle = P2.rgba(P2.shade(col, 0.35), 0.5); g.lineWidth = box.w * 0.004; g.beginPath(); g.moveTo(-s * 0.8, 0); g.lineTo(s * 0.8, 0); g.stroke(); g.restore(); };
  P.draw(() => { for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.30, x = cx + Math.cos(a) * box.w * r, y = box.y0 + box.h * (0.68 + Math.sin(a) * r * 0.5); leafAt(x, y, box.w * 0.17, P2.shade(leaf, -0.24)); } });
  P.draw(() => { for (let i = 0; i < 21; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.40, x = cx + Math.cos(a) * box.w * r, y = box.y0 + box.h * (0.68 + Math.sin(a) * r * 0.55); leafAt(x, y, box.w * 0.10, [leaf, P2.shade(leaf, 0.20), P2.shade(leaf, -0.22)][i % 3]); } });
  P.draw(() => { for (let i = 0; i < 7; i++) { const x = cx + (rnd() - 0.5) * box.w * 0.66, y = box.y0 + box.h * (0.55 + rnd() * 0.38); g.fillStyle = accent; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * box.w * 0.016, y + Math.sin(t) * box.w * 0.016, box.w * 0.013, 0, 7); g.fill(); } g.fillStyle = C.flowerDeep; g.beginPath(); g.arc(x, y, box.w * 0.010, 0, 7); g.fill(); } });
  P.innerShade(P2.shade(leaf, -0.5), { alpha: 0.26, blurPx: 7 });
};
const bushPaint = (base, withFlowers, flowerCol = C.flower) => (P) => {
  const { box, g } = P;
  P.gradient(P2.shade(base, 0.06), P2.shade(base, -0.12), 0.5); P.felt(0.85);
  P.layer((gg) => { gg.fillStyle = P2.shade(base, 0.16); gg.beginPath(); gg.ellipse((box.x0 + box.x1) / 2, box.y0 + box.h * 0.52, box.w * 0.36, box.h * 0.36, 0, 0, 7); gg.fill(); }, P2.shade(base, 0.16), { lip: 0.8 });
  P.draw(() => { g.fillStyle = P2.rgba(P2.shade(base, -0.3), 0.5); for (let i = 0; i < 26; i++) { const x = box.x0 + rnd() * box.w, y = box.y0 + rnd() * box.h; g.beginPath(); g.arc(x, y, box.w * 0.012, 0, 7); g.fill(); } });
  if (withFlowers) P.draw(() => { for (let i = 0; i < 12; i++) { const x = box.x0 + box.w * (0.14 + rnd() * 0.72), y = box.y0 + box.h * (0.3 + rnd() * 0.55), s = box.w * 0.02; g.fillStyle = i % 3 ? flowerCol : C.cream; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * s, y + Math.sin(t) * s, s * 0.75, 0, 7); g.fill(); } g.fillStyle = C.flowerDeep; g.beginPath(); g.arc(x, y, s * 0.5, 0, 7); g.fill(); } });
  P.innerShade(P2.shade(base, -0.5), { alpha: 0.25, blurPx: 6 });
};
const cloudPaint = (base) => (P) => { const { box } = P; P.gradient(P2.shade(base, 0.10), P2.shade(base, -0.14), 0.5); P.felt(0.85); P.layer((gg) => { gg.fillStyle = P2.shade(base, 0.17); gg.beginPath(); gg.ellipse(box.x0 + box.w * 0.38, box.y0 + box.h * 0.60, box.w * 0.26, box.h * 0.30, 0, 0, 7); gg.fill(); }, P2.shade(base, 0.17), { lip: 0.8 }); P.innerShade(P2.shade(base, -0.5), { alpha: 0.34, blurPx: 8 }); };
const buildCloud = (w, base) => layeredCard([
  { pts: P2.roughen(mound(w, w * 0.34, 8, 0.16), rnd), paint: cloudPaint(base) },
  { pts: P2.roughen(mound(w * 0.72, w * 0.26, 7, 0.14), rnd), paint: cloudPaint(P2.shade(base, 0.10)), z: 0.34 },
], H.cardOpts(0, 0));

// ================= 书页地面（立体书基底：奶油书页 + 书脊 + 草坪 + 小路 + 跑道弧） =================
H.printGround(({ washes, torn, ribbon, line }) => {
  washes(['#efe6cf', '#eadfc2', '#f2e9d2', '#e6dab9']);
  // 左右两页（书脊在 x=0，两页微差色）
  torn([[-46, -40], [-0.4, -40], [-0.4, 30], [-46, 30]], '#f4ecd4');
  torn([[0.4, -40], [46, -40], [46, 30], [0.4, 30]], '#f7efdb');
  line([[0, -40], [0, 30]], 0.55, 'rgba(160,132,84,0.35)');       // 书脊压痕
  line([[0, -40], [0, 30]], 0.10, 'rgba(120,94,52,0.35)');
  // 校园草坪（中后场）
  torn([[-30, -30], [30, -30], [31, 6], [-31, 6]], '#a9c47c');
  torn([[-29, -29], [29, -29], [30, 5], [-30, 5]], '#9dbd6e');
  // 操场跑道弧（前景下缘，窄带陶土色）
  torn([[-24, 15], [24, 15], [27, 27], [-27, 27]], '#c08552');
  torn([[-23, 16.2], [23, 16.2], [25.8, 26], [-25.8, 26]], '#bd7a4a');
  // 小路：校门 → 中央 → 教室窗
  ribbon((z) => 11.5 - (z + 6) * 0.28, 1.15, '#e3d0a2', -8, 10, 0.4);
  ribbon((z) => -4 - (z + 2) * 0.22, 0.95, '#e8d5a8', -4, 12, 0.4);
  // 花圃土 patch（秋千/花圃锚点）
  torn([[1.2, -5.4], [8.6, -5.4], [8.8, 0.6], [1.0, 0.6]], '#7d5c36');
  torn([[1.6, -5.0], [8.2, -5.0], [8.4, 0.2], [1.4, 0.2]], '#6e4f30');
});

// 横屏/远距 LOD 收集（圣经 §8 降级链：微件组在横屏宽视野时隐藏，保 draw call）
const lodFar = [];

// ================= 教学楼（复用评审页 buildSchool：boxFold 三层 + 透光窗组 + 钟塔） =================
const roofPaint = (P) => {
  const { box } = P;
  P.gradient(P2.shade(C.roof, 0.08), P2.shade(C.roof, -0.12), 0.4); P.felt(0.8);
  P.marks('stripe', { color: P2.shade(C.roofDeep, -0.1), alpha: 0.45, size: 0.075 });
  P.draw((gg) => { gg.fillStyle = P2.rgba(C.cream, 0.20); gg.fillRect(box.x0, box.y1 - box.h * 0.10, box.w, box.h * 0.10); });
  P.innerShade(P2.shade(C.roof, -0.5), { alpha: 0.28, blurPx: 6 });
};
const paneDraw = (P, x, y, w, h, lit) => {
  P.layer((gg) => gg.fillRect(x - w * 0.07, y - w * 0.07, w * 1.14, h + w * 0.14), C.cream, { lip: 0.7 });
  if (lit) {
    P.glow((gc) => gc.fillRect(x, y, w, h));
    P.draw((gg) => { gg.fillStyle = 'rgba(255,196,90,0.92)'; gg.fillRect(x, y, w, h); });
  } else {
    P.draw((gg) => { const gr = gg.createLinearGradient(0, y + h, 0, y); gr.addColorStop(0, C.paneDeep); gr.addColorStop(1, P2.shade(C.pane, 0.12)); gg.fillStyle = gr; gg.fillRect(x, y, w, h); });
  }
  P.draw((gg) => { gg.fillStyle = C.cream; gg.fillRect(x + w * 0.485, y, w * 0.03, h); gg.fillRect(x, y + h * 0.485, w, h * 0.03); });
};
const schoolFront = () => (P) => {
  const { box } = P;
  P.gradient(P2.shade(C.brick, 0.06), P2.shade(C.brick, -0.10), 0.5); P.felt(0.9);
  P.marks('brick', { color: P2.shade(C.brickDeep, -0.2), alpha: 0.42, size: 0.055 });
  P.layer((gg) => gg.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.07 + 1), P2.shade(C.brick, -0.24), { lip: 0.8 });
  for (const fy of [0.375, 0.695]) P.layer((gg) => gg.fillRect(box.x0 - 1, box.y0 + box.h * fy, box.w + 2, box.h * 0.032), P2.shade(C.brick, 0.22), { lip: 0.6 });
  const ww = box.w * 0.105, wh = box.h * 0.185;
  const litSeed = P2.rng(777);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    if (r === 0 && c === 2) continue;
    const x = box.x0 + box.w * (0.115 + c * 0.185), y = box.y0 + box.h * (0.135 + r * 0.315);
    paneDraw(P, x, y, ww, wh, litSeed() < 0.36);
  }
  const cx = (box.x0 + box.x1) / 2, dw = box.w * 0.115, dh = box.h * 0.27;
  P.layer((gg) => gg.fillRect(cx - dw * 0.85, box.y0, dw * 1.7, box.h * 0.028), C.stone, { lip: 0.6 });
  P.layer((gg) => gg.fillRect(cx - dw / 2, box.y0 + box.h * 0.028, dw, dh), C.woodDeep, { lip: 0.8 });
  P.draw((gg) => { gg.fillStyle = P2.shade(C.woodDeep, -0.25); gg.fillRect(cx - box.w * 0.004, box.y0 + box.h * 0.028, box.w * 0.008, dh); gg.fillStyle = C.cream; for (const sx of [-1, 1]) { gg.beginPath(); gg.arc(cx + sx * dw * 0.26, box.y0 + box.h * 0.16, box.w * 0.007, 0, 7); gg.fill(); } });
  P.layer((gg) => gg.fillRect(cx - dw * 0.75, box.y0 + dh + box.h * 0.045, dw * 1.5, box.h * 0.035), C.roof, { lip: 0.6 });
  P.layer((gg) => { gg.fillStyle = C.cream; gg.fillRect(cx - box.w * 0.11, box.y0 + box.h * 0.315, box.w * 0.22, box.h * 0.05); gg.strokeStyle = C.roof; gg.lineWidth = box.w * 0.006; gg.strokeRect(cx - box.w * 0.11, box.y0 + box.h * 0.315, box.w * 0.22, box.h * 0.05); }, C.cream, { lip: 0.6 });
  P.innerShade(P2.shade(C.brick, -0.55), { alpha: 0.3, blurPx: 8 });
};
const schoolGable = (P) => {
  const { box } = P;
  P.gradient(P2.shade(C.brick, 0.04), P2.shade(C.brick, -0.12), 0.5); P.felt(0.9);
  P.marks('brick', { color: P2.shade(C.brickDeep, -0.2), alpha: 0.4, size: 0.06 });
  P.layer((gg) => gg.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.07 + 1), P2.shade(C.brick, -0.24), { lip: 0.8 });
  const ww = box.w * 0.2, wh = box.h * 0.185;
  for (let r = 0; r < 3; r++) { const x = box.x0 + box.w * 0.4, y = box.y0 + box.h * (0.135 + r * 0.315); paneDraw(P, x, y, ww, wh, false); }
  P.innerShade(P2.shade(C.brick, -0.55), { alpha: 0.3, blurPx: 6 });
};
const litPanePaint = (P) => { const { box } = P;
  P.layer((gg) => gg.fillRect(box.x0 - box.w * 0.07, box.y0 - box.w * 0.07, box.w * 1.14, box.h + box.w * 0.14), C.cream, { lip: 0.7 });
  P.glow((gc) => gc.fillRect(box.x0, box.y0, box.w, box.h));
  P.draw((gg) => { const gr = gg.createLinearGradient(0, box.y0, 0, box.y1); gr.addColorStop(0, P2.shade('#8a97a3', 0.06)); gr.addColorStop(0.55, '#8a97a3'); gr.addColorStop(1, P2.shade('#8a97a3', -0.14)); gg.fillStyle = gr; gg.fillRect(box.x0, box.y0, box.w, box.h); gg.fillStyle = 'rgba(255,255,255,0.16)'; gg.fillRect(box.x0, box.y0, box.w, box.h * 0.45); });
  P.draw((gg) => { gg.fillStyle = C.cream; gg.fillRect(box.x0 + box.w * 0.485, box.y0, box.w * 0.03, box.h); gg.fillRect(box.x0, box.y0 + box.h * 0.485, box.w, box.h * 0.03); });
  P.felt(0.5); };
const spillPaint = (P) => { const { box } = P;
  P.glow((gc) => { const gr = gc.createLinearGradient(0, box.y0, 0, box.y1); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0.9)'); gc.fillStyle = gr; gc.fillRect(box.x0, box.y0, box.w, box.h); });
  P.draw((gg) => { const gr = gg.createLinearGradient(0, box.y0, 0, box.y1); gr.addColorStop(0, P2.shade(C.brick, -0.03)); gr.addColorStop(1, P2.shade(C.brick, 0.10)); gg.fillStyle = gr; gg.fillRect(box.x0, box.y0, box.w, box.h); });
  P.felt(0.85); };
function buildSchool(x, z, seed) {
  const node = boxFold({ w: 11, d: 6.5, wallH: 6.4, roofH: 1.5, paper: H.paper, seed, print: H.cardOpts(x, z),
    paints: { front: schoolFront(), gable: schoolGable, roof: roofPaint } });
  const paneFns = [], spillFns = [];
  const PW = 11 * 0.105, PH = 6.4 * 0.185;
  // 窗格改共享贴图平面并按行合并（3 张行贴图 = 3 call；发光走自有 emissive 闭包、按行亮，接口不变）
  const paneGlowTex = (() => { const gcv = document.createElement('canvas'); gcv.width = 512; gcv.height = 128;
    const gg = gcv.getContext('2d'); gg.fillStyle = '#000'; gg.fillRect(0, 0, 512, 128); gg.fillStyle = '#ffc45a';
    for (let c = 0; c < 5; c++) gg.fillRect(14 + c * 100, 14, 72, 100); const tx = new T.CanvasTexture(gcv); tx.colorSpace = T.SRGBColorSpace; return tx; })();
  for (let r = 0; r < 3; r++) {
    const pcv = document.createElement('canvas'); pcv.width = 512; pcv.height = 128;
    const gg = pcv.getContext('2d'); gg.clearRect(0, 0, 512, 128);
    for (let c = 0; c < 5; c++) { if (r === 0 && c === 2) continue; const ox = 4 + c * 100;
      gg.fillStyle = '#f3ead9'; gg.fillRect(ox, 4, 92, 120);
      const gr = gg.createLinearGradient(0, 14, 0, 114); gr.addColorStop(0, '#939fab'); gr.addColorStop(0.55, '#8a97a3'); gr.addColorStop(1, '#75828d');
      gg.fillStyle = gr; gg.fillRect(ox + 10, 14, 72, 100);
      gg.fillStyle = 'rgba(255,255,255,0.16)'; gg.fillRect(ox + 10, 14, 72, 45);
      gg.fillStyle = '#f3ead9'; gg.fillRect(ox + 44, 14, 4, 100); gg.fillRect(ox + 10, 62, 72, 4); }
    const tex = new T.CanvasTexture(pcv); tex.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshStandardMaterial({ map: tex, transparent: true, emissive: 0xffffff, emissiveMap: paneGlowTex, emissiveIntensity: 0, roughness: 0.9, metalness: 0 });
    const row = new T.Mesh(new T.PlaneGeometry(9.3, PH), mat);
    row.position.set(0.41, 6.4 * (0.135 + r * 0.315) + PH / 2, 0.14); row.castShadow = false; node.add(row);
    paneFns.push(((m) => (v) => { m.emissiveIntensity = v * 1.6; })(mat));
    // 窗下漏光卡：首版样板为压 draw call 已撤（圣经 §8 降级链：背景件先降），透光窗本体保留
  }
  popup(null, null, { node, height: 7.9, x, z, yaw: 0.0 });
  H.lamp(x, 2.0, z + 2.6, 1.0, 12);
  const towerFront = (P) => { const { box, g } = P; P.gradient(P2.shade(C.brick, 0.07), P2.shade(C.brick, -0.09), 0.5); P.felt(0.9); P.marks('brick', { color: P2.shade(C.brickDeep, -0.2), alpha: 0.42, size: 0.06 });
    const cx = (box.x0 + box.x1) / 2, cy = box.y0 + box.h * 0.58, r = box.w * 0.30;
    P.layer((gg) => { gg.fillStyle = C.cream; gg.beginPath(); gg.arc(cx, cy, r, 0, 7); gg.fill(); }, C.cream, { lip: 0.7 });
    P.glow((gc) => { gc.beginPath(); gc.arc(cx, cy, r * 0.86, 0, 7); gc.fill(); });
    P.draw((gg) => { gg.fillStyle = 'rgba(255,214,120,0.95)'; gg.beginPath(); gg.arc(cx, cy, r * 0.86, 0, 7); gg.fill(); gg.strokeStyle = C.ink; gg.lineWidth = box.w * 0.018; gg.lineCap = 'round';
      gg.beginPath(); gg.moveTo(cx, cy); gg.lineTo(cx, cy + r * 0.58); gg.stroke(); gg.beginPath(); gg.moveTo(cx, cy); gg.lineTo(cx + r * 0.44, cy - r * 0.2); gg.stroke();
      gg.fillStyle = C.ink; for (let q = 0; q < 12; q++) { const t = q / 12 * 6.283; gg.beginPath(); gg.arc(cx + Math.cos(t) * r * 0.72, cy + Math.sin(t) * r * 0.72, box.w * 0.008, 0, 7); gg.fill(); } });
    P.innerShade(P2.shade(C.brick, -0.55), { alpha: 0.3, blurPx: 6 }); };
  const tower = boxFold({ w: 2.4, d: 2.4, wallH: 2.3, roofH: 1.3, paper: H.paper, seed: seed + 5, print: H.cardOpts(x, z), paints: { front: towerFront, gable: schoolGable, roof: roofPaint } });
  const th = popup(null, null, { node: tower, height: 3.6, x, z: z - 0.4 });
  th.group.position.y = 7.55;
  const clockFns = stashGlow(th.group);
  const litOrder = paneFns.map((_, i) => i).sort((a, b) => ((a * 2654435761 + seed * 40503) % 997) - ((b * 2654435761 + seed * 40503) % 997));
  const litSet = new Set(litOrder.slice(0, Math.round(0.36 * paneFns.length)));
  return { paneFns, spillFns, clockFns, litSet };
}
const schoolCtl = buildSchool(-12.5, -17, 71);

// ================= 纸树（full cross，复用评审页 buildTree） =================
function buildTree(x, z, s = 1) {
  const outline = [[-0.5, 0], [0.5, 0], [0.5, 2.6]];
  for (let i = 0; i <= 30; i++) { const a = -0.32 + i / 30 * (Math.PI + 0.64), r = 2.55 * (1 + 0.07 * Math.sin(a * 7 + 1)); outline.push([Math.cos(a) * r, 5.0 + Math.sin(a) * r * 0.92]); }
  outline.push([-0.5, 2.6]);
  const h = popup(P2.roughen(outline, rnd), treePaint(C.leaf, C.flower), { x, z, cross: true, sway: 0.5, scale: s });
  lodFar.push(popup(mound(3.2, 1.6, 6, 0.3), tuftPaint(C.lawnDeep), { x: x + 1.8 * s, z: z + 1.2, sway: 0.4 }).group);
  return h;
}
buildTree(7.5, -13, 1.0);
buildTree(-22, -10, 0.85);
buildTree(17.5, -15, 0.9);

// ================= 校门（主元素 4 锚点：棱柱立柱 + 横梁 + 门牌，复用评审页做法） =================
const GATE = { x: 11.5, z: -6 };
{
  const { x, z } = GATE;
  const postPaint = (P) => { P.gradient(P2.shade(C.stone, 0.06), P2.shade(C.stone, -0.12), 0.5); P.felt(0.9); P.marks('brick', { color: '#8a7a5c', alpha: 0.5, size: 0.07 }); P.innerShade('#5d4f38', { alpha: 0.3, blurPx: 6 }); };
  window.__gatePosts = [];
  for (const dx of [-3.4, 3.4]) {
    const post = prismFold(P2.shape.ngon(4, 0.62), { h: 3.6, roof: 'pyramid', roofH: 0.8, center: true, paper: H.paper, seed: dx < 0 ? 31 : 37, print: H.cardOpts(x + dx, z), paints: { wall: postPaint, roof: roofPaint } });
    const h = popup(null, null, { node: post, height: 4.4, x: x + dx, z });
    window.__gatePosts.push(h.group);
  }
  const beamPaint = (P) => { const { box } = P; P.fill(C.wood); P.marks('stripe', { color: P2.shade(C.wood, -0.35), alpha: 0.45, size: 0.1 }); P.draw((gg) => { gg.fillStyle = P2.shade(C.wood, 0.25); gg.fillRect(box.x0, box.y1 - box.h * 0.16, box.w, box.h * 0.16); }); P.innerShade(P2.shade(C.wood, -0.5), { alpha: 0.3, blurPx: 5 }); };
  const beam = makeCard(P2.shape.rect(7.6, 0.55), { paint: beamPaint, paper: H.paper, seed: 41, pxPerUnit: 40 });
  beam.position.set(x, 3.62, z); H.scene.add(beam);
  const boardPaint = (P) => { const { box, g } = P; P.fill(C.cream); P.draw((gg) => { gg.strokeStyle = C.roof; gg.lineWidth = box.w * 0.022; gg.strokeRect(box.x0 + box.w * 0.05, box.y0 + box.h * 0.08, box.w * 0.9, box.h * 0.84); gg.fillStyle = C.flower; for (const sx of [-1, 1]) { const bx = (box.x0 + box.x1) / 2 + sx * box.w * 0.32, by = (box.y0 + box.y1) / 2; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; gg.beginPath(); gg.arc(bx + Math.cos(t) * box.w * 0.021, by + Math.sin(t) * box.w * 0.021, box.w * 0.017, 0, 7); gg.fill(); } } }); P.innerShade('#c9b890', { alpha: 0.2, blurPx: 5 }); };
  const board = makeCard(P2.shape.rect(2.6, 1.0), { paint: boardPaint, paper: H.paper, seed: 43, pxPerUnit: 40 });
  board.position.set(x, 2.35, z + 0.1); H.scene.add(board);
}
// 雨帘卡（挂在门柱内侧，雨段落放下、晴段收起）：雨青纸条印刷
const rainCurtains = [];
{
  const { x, z } = GATE;
  const curtainPaint = (P) => { const { box, g } = P;
    P.draw((gg) => { const gr = gg.createLinearGradient(0, box.y0, 0, box.y1); gr.addColorStop(0, '#8fb2c1'); gr.addColorStop(1, '#6d93a5'); gg.fillStyle = gr; gg.fillRect(box.x0, box.y0, box.w, box.h); });
    P.draw((gg) => { gg.strokeStyle = 'rgba(238,248,252,0.95)'; gg.lineCap = 'round';
      for (let i = 0; i < 44; i++) { const sx = box.x0 + (i / 43) * box.w + (rnd() - 0.5) * 2, sy = box.y0 + rnd() * box.h * 0.25, ln = box.h * (0.4 + rnd() * 0.55); gg.lineWidth = 1 + rnd() * 1.7; gg.beginPath(); gg.moveTo(sx, sy); gg.lineTo(sx - 1.5, sy + ln); gg.stroke(); }
      gg.fillStyle = 'rgba(238,248,252,0.75)'; for (let i = 0; i < 16; i++) { gg.beginPath(); gg.arc(box.x0 + rnd() * box.w, box.y0 + rnd() * box.h, 1 + rnd() * 1.5, 0, 7); gg.fill(); } });
  };
  for (const dx of [-2.6, 2.6]) {
    const card = makeCard(P2.shape.rect(1.5, 3.1), { paint: curtainPaint, paper: H.paper, seed: dx < 0 ? 47 : 49, pxPerUnit: 28 });
    card.position.set(x + dx, 1.85, z + 0.55); H.scene.add(card);
    rainCurtains.push(card);
  }
}

// ================= 秋千（主元素 2：A 架 + 钟摆座板，复用评审页做法） =================
let swingPivot = null;
const SWING = { x: -2.5, z: -3.5 };
{
  const { x, z } = SWING;
  const framePaint = (P) => { P.fill(C.wood); P.marks('stripe', { color: P2.shade(C.wood, -0.35), alpha: 0.4, size: 0.09 }); P.innerShade(P2.shade(C.wood, -0.5), { alpha: 0.3, blurPx: 5 }); };
  const aOutline = [[-1.5, 0], [1.5, 0], [0, 3.0]];
  const aHole = [[-0.52, 0.18], [0.52, 0.18], [0, 2.15]];
  window.__swingFrames = [];
  for (const dx of [-1.9, 1.9]) { const h = popup(aOutline, framePaint, { x: x + dx, z, holes: [aHole], order: 30 }); window.__swingFrames.push(h.group); }
  const beamTop = makeCard(P2.shape.rect(4.4, 0.55), { paint: framePaint, paper: H.paper, seed: 55, pxPerUnit: 40 });
  beamTop.rotation.x = -Math.PI / 2 + 0.06; beamTop.position.set(x, 3.02, z); H.scene.add(beamTop);
  swingPivot = new T.Group(); swingPivot.position.set(x, 3.0, z); H.scene.add(swingPivot);
  const chainPaint = (P) => { const { box, g } = P; P.fill('#5d5148'); P.draw((gg) => { gg.fillStyle = '#8d8175'; for (let y = box.y0 + box.h * 0.04; y < box.y1 - box.h * 0.05; y += box.h / 7) gg.fillRect(box.x0 + box.w * 0.12, y, box.w * 0.76, box.h * 0.045); }); };
  for (const dx of [-0.8, 0.8]) { const ch = makeCard(P2.shape.rect(0.09, 2.05), { paint: chainPaint, paper: H.paper, seed: 57, pxPerUnit: 40 }); ch.position.set(dx, -2.05, 0); swingPivot.add(ch); }
  const seatPaint = (P) => { P.fill(P2.shade(C.wood, 0.12)); P.marks('stripe', { color: P2.shade(C.wood, -0.3), alpha: 0.45, size: 0.12 }); P.innerShade(P2.shade(C.wood, -0.5), { alpha: 0.3, blurPx: 4 }); };
  const seat = makeCard(P2.shape.rect(1.9, 0.55), { paint: seatPaint, paper: H.paper, seed: 59, pxPerUnit: 40 });
  seat.rotation.x = Math.PI / 2; seat.position.set(0, -2.12, -0.28); swingPivot.add(seat);
  lodFar.push(popup(mound(2.6, 1.1, 6, 0.3), tuftPaint(C.lawn), { x: x - 2.6, z: z + 0.9, sway: 0.4 }).group);
  lodFar.push(popup(mound(2.2, 0.9, 6, 0.3), tuftPaint(C.lawn), { x: x + 2.7, z: z + 0.9, sway: 0.4 }).group);
}

// ================= 教室的窗（主元素 3：layered 窗 + 雨痕卡，复用评审页做法） =================
const WIN = { x: -11, z: -1 };
let winRainCard = null, winGroup = null;
{
  const { x, z } = WIN;
  const wallPaint = (P) => { const { box } = P; P.gradient(P2.shade(C.brick, 0.07), P2.shade(C.brick, -0.09), 0.5); P.felt(0.9); P.marks('brick', { color: P2.shade(C.brickDeep, -0.2), alpha: 0.5, size: 0.055 }); P.layer((gg) => gg.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.09 + 1), P2.shade(C.brick, -0.22), { lip: 0.8 }); P.innerShade(P2.shade(C.brick, -0.55), { alpha: 0.3, blurPx: 9 }); };
  const wallH = popup(P2.shape.rect(6.2, 4.8), wallPaint, { x, z, order: 20 });
  winGroup = wallH.group; window.__winWall = wallH.group;
  const framePaint = (P) => { const { box } = P; P.fill(C.cream); P.draw((gg) => { gg.fillStyle = '#7d6248'; gg.fillRect(box.x0 + box.w * 0.07, box.y0 + box.h * 0.07, box.w * 0.86, box.h * 0.86); }); P.glow((gc) => { gc.fillRect(box.x0 + box.w * 0.10, box.y0 + box.h * 0.10, box.w * 0.80, box.h * 0.80); }); P.draw((gg) => { gg.fillStyle = 'rgba(255,196,90,0.9)'; gg.fillRect(box.x0 + box.w * 0.10, box.y0 + box.h * 0.10, box.w * 0.80, box.h * 0.80); gg.fillStyle = C.cream; gg.fillRect(box.x0 + box.w * 0.485, box.y0 + box.h * 0.07, box.w * 0.03, box.h * 0.86); gg.fillRect(box.x0 + box.w * 0.07, box.y0 + box.h * 0.485, box.w * 0.86, box.h * 0.03); }); P.innerShade('#8a6a44', { alpha: 0.3, blurPx: 6 }); };
  const win = popup(P2.shape.rect(3.6, 3.0), framePaint, { x, z: z + 0.30, order: 26 });
  win.group.position.y = 1.15;
  H.glowing(win.group);
  const curtainPaint = (col) => (P) => { P.gradient(P2.shade(col, 0.10), P2.shade(col, -0.14), 0.3); P.felt(0.7); P.marks('scallop', { color: P2.shade(col, -0.3), alpha: 0.45, size: 0.09 }); P.innerShade(P2.shade(col, -0.5), { alpha: 0.3, blurPx: 5 }); };
  const hem = []; for (let i = 0; i <= 12; i++) hem.push([-0.58 + i / 12 * 1.16, 0.05 + 0.09 * (0.5 + 0.5 * Math.sin(i / 12 * Math.PI * 3))]);
  const panel = [...hem, [0.58, 1.9], [-0.58, 1.9]];
  for (const sx of [-1, 1]) popup(panel, curtainPaint('#d98a94'), { x: x + sx * 1.24, z: z + 0.48, order: 28 }).group.position.y = 2.28;
  const sillPaint = (P) => { const { box, g } = P; P.fill(C.roof); P.draw((gg) => { gg.fillStyle = C.flower; for (let i = 0; i < 6; i++) { const fx = box.x0 + box.w * (0.16 + i * 0.13), fy = box.y0 + box.h * 0.62; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; gg.beginPath(); gg.arc(fx + Math.cos(t) * box.w * 0.013, fy + Math.sin(t) * box.w * 0.013, box.w * 0.011, 0, 7); gg.fill(); } } }); P.innerShade(P2.shade(C.roof, -0.5), { alpha: 0.3, blurPx: 4 }); };
  popup(P2.shape.rect(3.7, 0.42), sillPaint, { x, z: z + 0.52, order: 29 }).group.position.y = 1.02;
  // 雨痕卡：整幅窗玻璃复刻印刷（深玻璃青 + 竖向雨痕 + 水滴），雨段滑到窗格前、晴段收回墙后
  const tracePaint = (P) => { const { box, g } = P;
    P.draw((gg) => { const gr = gg.createLinearGradient(0, box.y0, 0, box.y1); gr.addColorStop(0, '#3a5261'); gr.addColorStop(1, '#2c414e'); gg.fillStyle = gr; gg.fillRect(box.x0, box.y0, box.w, box.h);
      gg.fillStyle = 'rgba(255,255,255,0.08)'; gg.fillRect(box.x0, box.y0, box.w, box.h * 0.35);
      gg.fillStyle = 'rgba(255,196,90,0.22)'; gg.fillRect(box.x0, box.y1 - box.h * 0.22, box.w, box.h * 0.22); });
    P.draw((gg) => { gg.fillStyle = C.cream; gg.fillRect(box.x0 + box.w * 0.485, box.y0, box.w * 0.03, box.h); gg.fillRect(box.x0, box.y0 + box.h * 0.485, box.w, box.h * 0.03); });
    P.draw((gg) => { gg.strokeStyle = 'rgba(235,246,250,0.9)'; gg.lineCap = 'round';
      for (let i = 0; i < 34; i++) { const sx = box.x0 + rnd() * box.w, sy = box.y0 + rnd() * box.h * 0.5, ln = box.h * (0.18 + rnd() * 0.4); gg.lineWidth = 3 + rnd() * 2.4; gg.beginPath(); gg.moveTo(sx, sy); gg.lineTo(sx + (rnd() - 0.5) * 2, sy + ln); gg.stroke(); }
      gg.fillStyle = 'rgba(235,246,250,0.8)'; for (let i = 0; i < 22; i++) { gg.beginPath(); gg.arc(box.x0 + rnd() * box.w, box.y0 + rnd() * box.h, 1 + rnd() * 1.6, 0, 7); gg.fill(); } });
  };
  winRainCard = makeCard(P2.shape.rect(3.0, 2.5), { paint: tracePaint, paper: H.paper, seed: 61, pxPerUnit: 28 });
  winRainCard.position.set(x, 1.40, z - 0.6); winRainCard.castShadow = false; H.scene.add(winRainCard);
  winRainCard.userData.wetZ = z + 0.62; winRainCard.userData.dryZ = z - 0.6;
}

// ================= 小黄花（主元素 1：放大花卡 + 同族小花实例化铺底） =================
let bigFlowerGroup = null;
{
  const x = 5.0, z = -2.2;
  const flowerPaint = (P) => {
    const { box, g } = P, cx = (box.x0 + box.x1) / 2;
    P.draw((gg) => { gg.strokeStyle = C.leafDeep; gg.lineWidth = box.w * 0.055; gg.lineCap = 'round'; gg.beginPath(); gg.moveTo(cx, box.y0); gg.quadraticCurveTo(cx - box.w * 0.06, box.y0 + box.h * 0.3, cx, box.y0 + box.h * 0.52); gg.stroke();
      gg.fillStyle = C.leaf; for (const s of [-1, 1]) { gg.save(); gg.translate(cx, box.y0 + box.h * 0.26); gg.rotate(s * 0.7); gg.beginPath(); gg.ellipse(s * box.w * 0.13, 0, box.w * 0.15, box.w * 0.06, 0, 0, 7); gg.fill(); gg.restore(); } });
    P.layer((gg) => { const hy = box.y0 + box.h * 0.74, hr = box.w * 0.30; for (let q = 0; q < 6; q++) { const t = q / 6 * 6.283; gg.save(); gg.translate(cx + Math.cos(t) * hr * 0.62, hy + Math.sin(t) * hr * 0.62); gg.rotate(t); gg.fillStyle = C.flower; gg.beginPath(); gg.ellipse(0, 0, hr * 0.52, hr * 0.30, 0, 0, 7); gg.fill(); gg.restore(); } }, C.flower, { lip: 0.9 });
    P.layer((gg) => { gg.fillStyle = C.flowerDeep; gg.beginPath(); gg.arc(cx, box.y0 + box.h * 0.74, box.w * 0.115, 0, 7); gg.fill(); gg.fillStyle = P2.shade(C.flowerDeep, -0.3); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = rnd() * box.w * 0.08; gg.beginPath(); gg.arc(cx + Math.cos(a) * r, box.y0 + box.h * 0.74 + Math.sin(a) * r, box.w * 0.016, 0, 7); gg.fill(); } }, C.flowerDeep, { lip: 0.7 });
    P.innerShade(P2.shade(C.leaf, -0.5), { alpha: 0.22, blurPx: 6 });
  };
  const outline = [[-0.16, 0], [0.16, 0], [0.10, 1.5], [0.95, 1.86], [0.98, 2.5], [0.55, 2.86], [0.30, 3.3], [-0.30, 3.3], [-0.55, 2.86], [-0.98, 2.5], [-0.95, 1.86], [-0.10, 1.5]];
  const fh = popup(outline, flowerPaint, { x, z, sway: 0.8, scale: 1.5 });
  bigFlowerGroup = fh.group;
  popup(mound(2.2, 0.9, 6, 0.3), tuftPaint(C.lawn), { x: x + 1.6, z: z + 0.9, sway: 0.5 });
  popup(mound(1.7, 0.7, 5, 0.3), bushPaint(C.lawnDeep, true), { x: x - 1.9, z: z + 1.1, sway: 0.5 });
}
// 同族小花 + 草簇：InstancedMesh 铺底（圣经 §4/§7 重复件实例化）
function crossTexture(drawFn, s = 128) {
  const cv = document.createElement('canvas'); cv.width = cv.height = s;
  drawFn(cv.getContext('2d'), s);
  const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; return tx;
}
function instancedCrosses(tex, positions, size) {
  const g1 = new T.PlaneGeometry(size, size); g1.translate(0, size / 2, 0);
  const g2 = g1.clone(); g2.rotateY(Math.PI / 2);
  const mat = new T.MeshLambertMaterial({ map: tex, alphaTest: 0.45, side: T.DoubleSide });
  const grp = new T.Group();
  for (const g of [g1, g2]) {
    const im = new T.InstancedMesh(g, mat, positions.length);
    const m4 = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler(), sc = new T.Vector3(), pv = new T.Vector3();
    positions.forEach(([px, pz, s, ry], i) => { eu.set(0, ry, 0); qt.setFromEuler(eu); sc.set(s, s, s); pv.set(px, 0, pz); m4.compose(pv, qt, sc); im.setMatrixAt(i, m4); });
    im.instanceMatrix.needsUpdate = true; im.castShadow = false; im.receiveShadow = false; grp.add(im);
  }
  H.scene.add(grp); return grp;
}
{
  const flowerTex = crossTexture((g, s) => { g.clearRect(0, 0, s, s); const cx = s / 2;
    g.strokeStyle = '#5d8140'; g.lineWidth = s * 0.045; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, s); g.quadraticCurveTo(cx - s * 0.03, s * 0.72, cx, s * 0.46); g.stroke();
    g.fillStyle = '#7fa653'; g.beginPath(); g.ellipse(cx - s * 0.13, s * 0.78, s * 0.13, s * 0.05, -0.6, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx + s * 0.13, s * 0.68, s * 0.13, s * 0.05, 0.6, 0, 7); g.fill();
    g.fillStyle = '#f2b53a'; for (let q = 0; q < 6; q++) { const t = q / 6 * 6.283; g.beginPath(); g.ellipse(cx + Math.cos(t) * s * 0.13, s * 0.30 + Math.sin(t) * s * 0.13, s * 0.105, s * 0.062, t, 0, 7); g.fill(); }
    g.fillStyle = '#d98e22'; g.beginPath(); g.arc(cx, s * 0.30, s * 0.075, 0, 7); g.fill(); });
  const tuftTex = crossTexture((g, s) => { g.clearRect(0, 0, s, s); g.lineCap = 'round';
    for (let i = 0; i < 15; i++) { const x0 = s * (0.14 + (i / 14) * 0.72), bend = (rnd() - 0.5) * s * 0.16, h = s * (0.45 + rnd() * 0.45); g.strokeStyle = i % 3 ? '#6d8f4c' : '#87a95c'; g.lineWidth = s * 0.035; g.beginPath(); g.moveTo(x0, s); g.quadraticCurveTo(x0 + bend * 0.4, s - h * 0.6, x0 + bend, s - h); g.stroke(); } });
  const fr = P2.rng(4242);
  const fpos = [], tpos = [];
  for (let i = 0; i < 120; i++) { const inBed = i < 70; const px = inBed ? 1.6 + fr() * 6.6 : -26 + fr() * 52; const pz = inBed ? -4.8 + fr() * 5.0 : -26 + fr() * 30; fpos.push([px, pz, 0.7 + fr() * 0.7, fr() * 3.14]); }
  for (let i = 0; i < 150; i++) { tpos.push([-28 + fr() * 56, -28 + fr() * 33, 0.7 + fr() * 0.8, fr() * 3.14]); }
  instancedCrosses(flowerTex, fpos, 0.55);
  instancedCrosses(tuftTex, tpos, 0.8);
}

// ================= 车棚 + 自行车（环境剪影，复用评审页做法） =================
{
  const x = 18.5, z = -13;
  const bikePaint = (P) => { const { box } = P; P.draw((gg) => { gg.strokeStyle = '#a83c2e'; gg.lineWidth = box.w * 0.013; gg.lineCap = 'round';
    const wy = box.y0 + box.h * 0.30, r = box.h * 0.28, x1 = box.x0 + box.w * 0.24, x2 = box.x0 + box.w * 0.76, xm = box.x0 + box.w * 0.47, ym = box.y0 + box.h * 0.52;
    gg.beginPath(); gg.arc(x1, wy, r, 0, 7); gg.stroke(); gg.beginPath(); gg.arc(x2, wy, r, 0, 7); gg.stroke();
    gg.beginPath(); gg.moveTo(x1, wy); gg.lineTo(xm, ym); gg.lineTo(x2, wy); gg.moveTo(xm, ym); gg.lineTo(box.x0 + box.w * 0.66, box.y0 + box.h * 0.60); gg.lineTo(x2, wy); gg.moveTo(box.x0 + box.w * 0.66, box.y0 + box.h * 0.60); gg.lineTo(box.x0 + box.w * 0.70, box.y0 + box.h * 0.68); gg.moveTo(xm, ym); gg.lineTo(box.x0 + box.w * 0.42, box.y0 + box.h * 0.66); gg.stroke();
    gg.fillStyle = C.ink; gg.fillRect(box.x0 + box.w * 0.36, box.y0 + box.h * 0.66, box.w * 0.12, box.h * 0.035); }); P.innerShade('#5d5148', { alpha: 0.2, blurPx: 4 }); };
  const postPaint = (P) => { P.fill('#6d7a72'); P.marks('stripe', { color: '#4c574f', alpha: 0.4, size: 0.14 }); P.innerShade('#39423c', { alpha: 0.3, blurPx: 4 }); };
  for (const dx of [-3.1, 3.1]) popup(P2.shape.rect(0.22, 2.6), postPaint, { x: x + dx, z: z + 1.3, yaw: 0.2, order: 22 });
  const roofP = (P) => { P.gradient(P2.shade('#7d8b84', 0.10), P2.shade('#7d8b84', -0.14), 0.4); P.felt(0.7); P.marks('stripe', { color: '#5a6860', alpha: 0.5, size: 0.055 }); P.innerShade('#46524b', { alpha: 0.3, blurPx: 6 }); };
  const roofCard = makeCard(P2.shape.rect(7.6, 3.6), { paint: roofP, paper: H.paper, seed: 67, pxPerUnit: 40 });
  roofCard.rotation.x = -Math.PI / 2 + 0.20; roofCard.position.set(x, 2.78, z); H.scene.add(roofCard);
  lodFar.push(popup(P2.shape.rect(3.4, 2.0), bikePaint, { x: x - 0.6, z: z + 0.2, order: 24 }).group);
}

// ================= 远山层（layered stack，复用评审页做法） =================
{
  const x = 0, z = -27;
  const cols = [C.mtnFar, C.mtnMid, C.mtnNear];
  const layers = cols.map((col, k) => ({ pts: P2.roughen(peak(46 - k * 3, 10.5 - k * 1.2, 0.10 + k * 0.05), rnd), paint: (P) => {
    P.gradient(P2.shade(col, 0.09), P2.shade(col, -0.10), 0.45); P.felt(0.8);
    P.layer((gg) => { const { box } = P; gg.fillStyle = P2.rgba(C.cream, 0.85); gg.beginPath(); gg.moveTo(box.x0 + box.w * 0.44, box.y1); gg.lineTo(box.x0 + box.w * 0.485, box.y1 - box.h * 0.16); gg.lineTo(box.x0 + box.w * 0.52, box.y1 - box.h * 0.05); gg.lineTo(box.x0 + box.w * 0.565, box.y1 - box.h * 0.15); gg.lineTo(box.x0 + box.w * 0.60, box.y1); gg.closePath(); gg.fill(); }, C.cream, { lip: 0.5 });
    P.marks('tick', { color: P2.shade(col, -0.4), alpha: 0.35, size: 0.045, angle: 0.5 });
    P.innerShade(P2.shade(col, -0.5), { alpha: 0.28, blurPx: 8 });
  }, d: k * 0.85 }));
  H.stack(x, z, layers, {});
}

// ================= 栅栏 / 花坛 / 课桌（校园库件） =================
{
  const fencePaint = (P) => { P.fill(P2.shade(C.wood, 0.10)); P.marks('stripe', { color: P2.shade(C.wood, -0.3), alpha: 0.4, size: 0.08 }); P.innerShade(P2.shade(C.wood, -0.5), { alpha: 0.28, blurPx: 4 }); };
  for (const [fx, fz, ry] of [[-15, 3.8, 0.06]]) {
    const g = new T.Group(); g.position.set(fx, 0, fz); g.rotation.y = ry; H.scene.add(g);
    for (const dx of [-2.7, -0.9, 0.9, 2.7]) { const post = makeCard(P2.shape.rect(0.24, 1.5), { paint: fencePaint, paper: H.paper, seed: 71, pxPerUnit: 28 }); post.position.set(dx, 0, 0); g.add(post); }
    for (const hy of [0.45, 1.05]) { const rail = makeCard(P2.shape.rect(6.0, 0.20), { paint: fencePaint, paper: H.paper, seed: 73, pxPerUnit: 28 }); rail.position.set(0, hy, -0.05); g.add(rail); }
    lodFar.push(g);
  }
  // 花坛（窗下与门侧）
  const bedPaint = (P) => { const { box, g } = P; P.fill(C.soil); P.draw(() => { for (let i = 0; i < 16; i++) { const fx = box.x0 + box.w * (0.08 + (i % 8) * 0.115), fy = box.y0 + box.h * (0.35 + Math.floor(i / 8) * 0.3); g.fillStyle = C.flower; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(fx + Math.cos(t) * box.w * 0.012, fy + Math.sin(t) * box.w * 0.012, box.w * 0.010, 0, 7); g.fill(); } g.fillStyle = C.leaf; g.beginPath(); g.ellipse(fx, fy + box.h * 0.10, box.w * 0.016, box.h * 0.05, 0, 0, 7); g.fill(); } }); P.innerShade('#3d2a14', { alpha: 0.3, blurPx: 5 }); };
  const bedSide = (P) => { P.fill(P2.shade(C.brick, -0.05)); P.marks('brick', { color: P2.shade(C.brickDeep, -0.2), alpha: 0.5, size: 0.09 }); P.innerShade(P2.shade(C.brick, -0.5), { alpha: 0.3, blurPx: 4 }); };
  for (const [bx, bz, bw] of [[-11, 1.6, 6.4], [13, -1.6, 5.2]]) {
    // 花坛改平铺印刷卡（原 prismFold 每坛约 5 个网格，压 draw call；花纹已印在床面里）
    const bed = makeCard(P2.shape.rect(bw, 1.6), { paint: bedPaint, paper: H.paper, seed: 79, pxPerUnit: 26 });
    bed.rotation.x = -Math.PI / 2; bed.position.set(bx, 0.07, bz); bed.castShadow = false; H.scene.add(bed);
  }
  // 课桌（窗前：桌面 + 侧板 + 书摞，复用评审页做法精简）
  const dx0 = -7.2, dz0 = 1.8;
  const woodPaint = (P) => { P.fill(P2.shade(C.wood, 0.16)); P.marks('stripe', { color: P2.shade(C.wood, -0.3), alpha: 0.4, size: 0.07 }); P.innerShade(P2.shade(C.wood, -0.5), { alpha: 0.28, blurPx: 5 }); };
  for (const ddx of [-1.55, 1.55]) lodFar.push(popup(P2.shape.rect(1.9, 1.5), woodPaint, { x: dx0 + ddx, z: dz0, yaw: Math.PI / 2, order: 22 }).group);
  lodFar.push(popup(P2.shape.rect(3.3, 1.5), woodPaint, { x: dx0, z: dz0 - 0.95, order: 21 }).group);
  const top = makeCard(P2.shape.rect(3.9, 2.3), { paint: woodPaint, paper: H.paper, seed: 139, pxPerUnit: 40 });
  top.rotation.x = -Math.PI / 2; top.position.set(dx0, 1.52, dz0); H.scene.add(top);
  const bookPaint = (col) => (P) => { const { box } = P; P.fill(col); P.draw((gg) => { gg.fillStyle = C.cream; gg.fillRect(box.x0 + box.w * 0.06, box.y0 + box.h * 0.12, box.w * 0.88, box.h * 0.76); gg.fillStyle = P2.shade(col, -0.25); gg.fillRect(box.x0, box.y0, box.w * 0.10, box.h); }); P.innerShade(P2.shade(col, -0.5), { alpha: 0.3, blurPx: 3 }); };
  const b1 = makeCard(P2.shape.rect(1.05, 0.75), { paint: bookPaint(C.roof), paper: H.paper, seed: 141, pxPerUnit: 40 });
  b1.rotation.x = -Math.PI / 2; b1.rotation.z = 0.15; b1.position.set(dx0 - 0.9, 1.56, dz0 - 0.3); H.scene.add(b1); lodFar.push(b1);
}

// ================= 路灯（本体光源：灯头 + 光晕 + 光池，复用评审页 buildLamp 精简） =================
function buildLamp(x, z) {
  const g = new T.Group(); g.position.set(x, 0, z); H.scene.add(g);
  const iron = (P) => { P.fill('#4c574f'); P.marks('stripe', { color: '#333d37', alpha: 0.4, size: 0.16 }); P.innerShade('#232a26', { alpha: 0.3, blurPx: 3 }); };
  const pole = makeCard(P2.shape.rect(0.16, 3.1), { paint: iron, paper: H.paper, seed: 129, pxPerUnit: 28 }); pole.position.set(0, 0, 0); g.add(pole);
  const halo = makeCard(circlePts(0.60), { paint: (P) => { const { box, g: gg } = P; const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
    P.glow((gc) => { const gr = gc.createRadialGradient(cx, cy, 0, cx, cy, box.w * 0.5); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.62, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gc.fillStyle = gr; gc.fillRect(box.x0, box.y0, box.w, box.h); });
    const gr = gg.createRadialGradient(cx, cy, 0, cx, cy, box.w * 0.5); gr.addColorStop(0, 'rgba(255,186,92,0.95)'); gr.addColorStop(0.62, 'rgba(255,196,110,0.55)'); gr.addColorStop(1, 'rgba(255,205,130,0.18)'); gg.fillStyle = gr; gg.fillRect(box.x0, box.y0, box.w, box.h); }, paper: H.paper, seed: 131, pxPerUnit: 28 });
  halo.position.set(-0.95, 3.05, -0.10); g.add(halo);
  const head = makeCard(P2.shape.rect(0.62, 0.78), { paint: (P) => { const { box } = P; P.fill('#3d4741'); P.layer((gg) => gg.fillRect(box.x0 + box.w * 0.16, box.y0 + box.h * 0.14, box.w * 0.68, box.h * 0.6), '#ffc45a', { lip: 0.5 }); P.glow((gc) => gc.fillRect(box.x0 + box.w * 0.16, box.y0 + box.h * 0.14, box.w * 0.68, box.h * 0.6)); P.draw((gg) => { gg.fillStyle = '#2c332e'; gg.fillRect(box.x0, box.y1 - box.h * 0.12, box.w, box.h * 0.12); }); P.innerShade('#14181a', { alpha: 0.3, blurPx: 4 }); }, paper: H.paper, seed: 133, pxPerUnit: 28 });
  head.position.set(-0.95, 2.72, 0.02); g.add(head);
  H.glowing(g);
  H.lamp(x - 0.95, 2.9, z, 0.66, 10);
  return g;
}
buildLamp(8.6, 2.2);

// ================= 放晴（主元素 5：纸太阳升降 + 淡虹卡；不加第二主光，靠 mood 主光渐强） =================
const sunGroup = new T.Group(); sunGroup.position.set(-19, 2.2, -25); H.scene.add(sunGroup);
{
  const sunPaint = (deep) => (P) => { const { box } = P; P.gradient(P2.shade(C.sun, 0.10), P2.shade(C.sun, -0.10), 0.5); P.felt(0.7); P.marks('dot', { color: P2.shade(C.sun, deep ? -0.3 : 0.3), alpha: 0.3, size: 0.03, density: 0.5 }); P.innerShade(P2.shade(C.sun, -0.4), { alpha: 0.22, blurPx: 6 }); };
  const R = 1.55;
  const star = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? R * 0.86 : R * 1.30; star.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const rays = makeCard(star, { paint: sunPaint(false), paper: H.paper, seed: 103, pxPerUnit: 28 }); rays.position.set(0, 0, -0.15); sunGroup.add(rays);
  const core = makeCard(circlePts(R * 0.52), { paint: (P) => { P.glow((gc) => { const { box } = P; gc.beginPath(); gc.arc((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, box.w * 0.5, 0, 7); gc.fill(); }); P.fill(C.sun); P.felt(0.5); }, paper: H.paper, seed: 107, pxPerUnit: 28 });
  core.position.set(0, 0, 0.13); sunGroup.add(core);
  H.glowing(sunGroup);
}
const bowGroup = new T.Group(); bowGroup.position.set(6, -6.5, -24); H.scene.add(bowGroup);
{
  const pts = [];
  const R1 = 4.7, R2 = 3.35;
  for (let i = 0; i <= 24; i++) { const a = Math.PI - i / 24 * Math.PI; pts.push([Math.cos(a) * R1, Math.sin(a) * R1]); }
  pts.push([R2, 0]);
  for (let i = 24; i >= 0; i--) { const a = Math.PI - i / 24 * Math.PI; pts.push([Math.cos(a) * R2, Math.sin(a) * R2]); }
  pts.push([-R1, 0]);
  const bowPaint = (P) => {
    const { box, g } = P;
    P.draw((gg) => { const ccx = box.x0 + box.w / 2, base = box.y0 + box.h * 0.02; const rr = [0.485, 0.456, 0.428, 0.399, 0.370]; RAINBOW.forEach((col, i) => { gg.strokeStyle = P2.rgba(col, 0.92); gg.lineWidth = box.w * 0.030; gg.beginPath(); gg.arc(ccx, base, box.w * rr[i], Math.PI, 0, true); gg.stroke(); }); });
    P.felt(0.7);
    P.innerShade('#8a6a44', { alpha: 0.16, blurPx: 7 });
  };
  const bow = makeCard(P2.roughen(pts, rnd), { paint: bowPaint, paper: H.paper, seed: 109, pxPerUnit: 28 });
  bowGroup.add(bow);
  const footCloud = (P) => { P.gradient('#f8efdb', '#e8dcc2', 0.5); P.felt(0.85); P.innerShade('#c9b890', { alpha: 0.25, blurPx: 6 }); };
  for (const sx of [4.1]) { const fc = makeCard(P2.roughen(mound(2.6, 1.1, 7, 0.3), rnd), { paint: footCloud, paper: H.paper, seed: 111, pxPerUnit: 28 }); fc.position.set(sx, 0, 0.4); bowGroup.add(fc); }
}
// 云（远景 3 朵 + 校门雨云 1 朵，雨云随雨段滑入）
const cloudGroups = [];
for (const [cx, cy, cz, w] of [[-16, 10.5, -26, 7]]) {
  const node = buildCloud(w, C.cloud);
  const h = popup(null, null, { node, height: w * 0.34, x: cx, z: cz });
  h.group.position.y = cy; cloudGroups.push(h.group);
}
const rainCloud = new T.Group(); rainCloud.position.set(GATE.x + 14, 8.6, GATE.z - 1); H.scene.add(rainCloud);
{
  const node = buildCloud(8.5, P2.shade(C.cloud, -0.16));
  node.position.set(0, 0, 0); rainCloud.add(node);
  rainCloud.userData.homeX = GATE.x; rainCloud.userData.awayX = GATE.x + 14;
}

// ================= 雨幕（主元素 4：paper-life 纸雨丝，两档密度） + 花瓣 =================
function makeRain(count, seed, w, d, h) {
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed, wind: [0.25, 0.05], box: { w, d, h } });
  life.fallers({ count, cut: 'streak', streak: true, colors: [C.rain, '#a8c8d8', '#8fb8cc'], size: [0.10, 0.16], fall: [2.6, 3.6], land: 0.5 });
  life.reset(new T.Vector3(GATE.x, 0, GATE.z));
  return life;
}
const rainLight = makeRain(150, 97, 11, 5, 4.6);
const rainHeavy = makeRain(300, 131, 12, 5.5, 4.8);
let petalLife = null;
{
  petalLife = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 149, wind: [0.55, 0.14], box: { w: 10, d: 5, h: 4.4 } });
  petalLife.fallers({ count: 60, cut: 'petal', colors: [C.petal, C.petalDeep, '#f0bcc8'], size: [0.09, 0.14], fall: [0.5, 0.9], sway: 0.9, land: 7 });
  petalLife.reset(new T.Vector3(GATE.x - 2, 0, GATE.z + 1));
}

// ================= v4 道具：纸石子（主歌一踢石子）+ 前景转场纸片（段落因果衔接，禁硬切） =================
const pebble = (() => {
  const paint = (P) => { P.fill('#9a8d76'); P.draw((gg) => { const { box } = P; gg.fillStyle = 'rgba(70,58,40,0.35)'; gg.beginPath(); gg.ellipse(box.x0 + box.w * 0.38, box.y0 + box.h * 0.40, box.w * 0.16, box.h * 0.13, 0.4, 0, 7); gg.fill(); }); P.innerShade('#5d5148', { alpha: 0.3, blurPx: 3 }); };
  const m = makeCard(circlePts(0.17, 18), { paint, paper: H.paper, seed: 151, pxPerUnit: 40 });
  m.position.set(-4.55, 0.10, -0.55); m.castShadow = false; H.scene.add(m);
  return m;
})();
function drivePebble(t) {
  if (t < 38.55 || t > 42) { if (t < 38.55) { pebble.position.set(-4.55, 0.10, -0.55); pebble.rotation.z = 0; } return; }
  const k = clampN((t - 38.55) / 0.95, 0, 1), e = 1 - Math.pow(1 - k, 2);
  pebble.position.set(-4.55 - e * 1.85, 0.10 + Math.abs(Math.sin(k * Math.PI * 2.2)) * 0.09 * (1 - k), -0.55 + e * 0.38);
  pebble.rotation.z = -e * 5.2;
}
const gust = { cards: [], active: false, t0: 0, ax: 0, az: 0 };
{
  const cols = [C.petal, C.petalDeep, '#f0bcc8', C.leaf, C.flower];
  for (let i = 0; i < 12; i++) {
    const m = makeCard(P2.shape.rect(0.34, 0.24), { paint: (P) => { P.fill(cols[i % cols.length]); P.innerShade('rgba(90,60,30,0.35)', { alpha: 0.25, blurPx: 2 }); }, paper: H.paper, seed: 160 + i, pxPerUnit: 28 });
    m.visible = false; m.castShadow = false;
    m.userData = { ph: i * 1.37, dy: (i % 4) * 0.55, dz: (i % 3 - 1) * 0.8, spin: 1.5 + (i % 5) * 0.7 };
    H.scene.add(m); gust.cards.push(m);
  }
}
let gustSeg = -1, gustPrevT = 0;
function driveGust(ht, dt) {
  if (gustPrevT < 226 && songT >= 226 && (!Q.has('cap') || Q.has('gust'))) { gust.active = true; gust.t0 = ht; gust.ax = 6.5; gust.az = 0.5; for (const m of gust.cards) m.visible = true; }
  gustPrevT = songT;
  const si = Math.max(0, segAt(songT));
  if (gustSeg !== si) { // 段落切换：前景纸片掠过作因果衔接（含 226 雨转晴点单独触发）
    if (gustSeg !== -1 && (!Q.has('cap') || Q.has('gust'))) { gust.active = true; gust.t0 = ht; const an = LYRIC_ANCHORS[si] || [0, -2]; gust.ax = an[0] - 4.5; gust.az = an[1] + 1; for (const m of gust.cards) m.visible = true; }
    gustSeg = si;
  }
  if (!gust.active) return;
  const k = (ht - gust.t0) / 1.15;
  if (k >= 1) { gust.active = false; for (const m of gust.cards) m.visible = false; return; }
  for (const m of gust.cards) {
    const u = m.userData;
    m.position.set(gust.ax + k * 8.5 + Math.sin(u.ph) * 0.7, 0.7 + u.dy + Math.sin(k * Math.PI) * (1.0 + (u.ph % 1) * 0.5), gust.az + u.dz);
    m.rotation.z += dt * u.spin; m.rotation.x += dt * u.spin * 0.6;
    const sc = Math.sin(Math.min(1, k) * Math.PI); m.scale.setScalar(0.4 + 0.6 * sc);
  }
}

// ================= 配角 standee（原 stage 机制不动：n07 窗边 / n12 车棚，常驻点缀） =================
const actors = {};   // key -> { card }
function loadActor(key, file, hx, hz) {
  const img = new Image();
  img.onload = () => { const card = imageCard(img, { height: 3.2, paper: H.paper, thickness: 0.08, rim: 0 }); card.position.set(hx, -12, hz); H.scene.add(card); actors[key].card = card; };
  img.onerror = () => { throw new Error('立片贴图加载失败：' + file); };
  img.src = './papercraft-models/standees/' + file;
  actors[key] = { card: null };
}
loadActor('n07', 'standee-n07.png', -8.6, 0.4);    // 配角：抱书眼镜男孩（窗边课桌旁，常驻）
loadActor('n12', 'standee-n12.png', 16.2, -10.4);  // 配角：渔夫帽探险女孩（车棚旁，常驻）

// ================= v3 主演拆件纸偶（任务书 R2/R3/R8） =================
// 机制：v2 已验的拆件 PNG 逐件走 stage 同一 imageCard（印刷卡：纸纹/切边 rim/厚度/alpha 深度影）进同一
// scene、同一 harness 光照与 PaperPost 移轴——不再是 v2 的 DOM 叠层。关节沿 v2 隐藏式口径：支点内藏、
// 部件按层序 z 错层（backing 最里、head 最外），任一帧不许见独立关节盘。
// 轨迹/姿态数据整表移植 v2（papercraft-qingtian-2d.html，逐字抄录）：charTrack 0.05s 预烘焙、
// phase 按位移累积、poseTrack smoothstep。坐标换算 stageX = (v2 px − 750) / 40（已与 stage ACTOR_CUES 对过）。
const clampN = (v, a, b) => Math.min(b, Math.max(a, v));
const lerpN = (a, b, k) => a + (b - a) * k;
/* key: [t, x, face, feetY, scale, vis] */
function charTrackV3(keys) {
  const N = Math.ceil(269 / 0.05);
  const tab = new Float32Array(N * 4); // x, phase, vis, walking
  const aux = new Float32Array(N * 3); // face, feetY, scale
  let ki = 0, phase = 0, prevX = null;
  for (let i = 0; i < N; i++) {
    const t = i * 0.05;
    while (ki < keys.length - 2 && t > keys[ki + 1][0]) ki++;
    const a = keys[ki], b = keys[ki + 1];
    const span = Math.max(0.001, b[0] - a[0]);
    const raw = clampN((t - a[0]) / span, 0, 1);
    const e = raw * raw * (3 - 2 * raw);
    const x = lerpN(a[1], b[1], e), vis = lerpN(a[5], b[5], e);
    const face = t >= b[0] - 0.001 ? b[2] : a[2];
    const feetY = lerpN(a[3], b[3], e), scale = lerpN(a[4], b[4], e);
    // 步相位（v4 活化）：步幅与脚程对齐——每步 π、步长 = 2·腿长·sin(7°) ≈ 10.05px（n03 腿长 1.03u）；
    // 步频上限封顶（最短 0.28s/步），治旧版 phase/150 的 ×2–×12 脚下打滑。慢速漂移段按距离走（步慢但不滑）。
    if (prevX !== null && vis > 0.5) phase += Math.min(Math.abs(x - prevX) / 10.05 * Math.PI, Math.PI * 0.05 / 0.28);
    prevX = x;
    tab[i * 4] = x; tab[i * 4 + 1] = phase; tab[i * 4 + 2] = vis;
    tab[i * 4 + 3] = (Math.abs(b[1] - a[1]) > 6 && raw > 0.02 && raw < 0.98 && vis > 0.5) ? 1 : 0;
    aux[i * 3] = face; aux[i * 3 + 1] = feetY; aux[i * 3 + 2] = scale;
  }
  return { tab, aux, N };
}
function sampleTrackV3(tr, t) {
  const i = clampN(Math.round(t / 0.05), 0, tr.N - 1);
  return { x: tr.tab[i * 4], phase: tr.tab[i * 4 + 1], vis: tr.tab[i * 4 + 2], walking: tr.tab[i * 4 + 3],
           face: tr.aux[i * 3], feetY: tr.aux[i * 3 + 1], scale: tr.aux[i * 3 + 2] };
}
function poseTrackV3(keys) {
  return t => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) {
      const [t1, v1] = keys[i], [t0, v0] = keys[i - 1];
      const k = clampN((t - t0) / Math.max(0.001, t1 - t0), 0, 1);
      return lerpN(v0, v1, k * k * (3 - 2 * k));
    }
    return keys[keys.length - 1][1];
  };
}
const girlTrack = charTrackV3([
  [0, 722, 1, 690, 1, 0], [13.8, 722, 1, 690, 1, 0], [14.6, 722, 1, 690, 1, 1],
  [21.5, 722, 1, 690, 1, 1], [26, 762, 1, 692, 1, 1], [28.5, 762, -1, 692, 1, 1],
  [34, 700, -1, 692, 1, 1], [35, 700, -1, 692, 1, 1], [36, 700, -1, 692, 1, 1],
  [42, 472, -1, 694, 1, 1], [44, 472, -1, 694, 1, 1], [53.5, 472, 1, 694, 1, 1],
  [58, 646, 1, 692, 1, 1], [59, 646, 1, 692, 1, 1], [64, 224, -1, 705, 1, 1],
  [71.4, 224, -1, 705, 1, 1], [72.2, 224, -1, 705, 1, 0], [73, 1294, 1, 662, .92, 0],
  [73.8, 1294, -1, 662, .92, 1], [86, 1294, -1, 662, .92, 1], [90, 1268, -1, 662, .92, 1],
  [114, 1268, -1, 662, .92, 1], [118, 1246, -1, 662, .92, 1], [122, 1246, 1, 662, .92, 1],
  [129, 1310, 1, 662, .92, 1], [130, 1310, 1, 662, .92, 0], [155.4, 230, -1, 706, 1, 0],
  [156.2, 230, -1, 706, 1, 1], [160, 420, 1, 700, 1, 1], [173, 420, 1, 700, 1, 1],
  [177, 520, 1, 700, 1, 1], [188, 540, 1, 700, 1, 1], [188.8, 540, 1, 700, 1, 0],
  [189.6, 1274, -1, 662, .92, 0], [190.4, 1274, -1, 662, .92, 1], [209, 1274, -1, 662, .92, 1],
  [213, 1252, -1, 662, .92, 1], [230, 1252, -1, 662, .92, 1], [234, 1236, -1, 662, .92, 1],
  [246, 1236, -1, 662, .92, 1], [246.8, 1236, -1, 662, .92, 0], [269, 1236, -1, 662, .92, 0],
]);
const boyTrack = charTrackV3([
  [0, 1026, -1, 705, 1, 0], [13.8, 1026, -1, 705, 1, 0], [14.6, 1026, -1, 705, 1, 1],
  [36, 1026, -1, 705, 1, 1], [46, 950, -1, 705, 1, 1], [53.5, 950, -1, 705, 1, 1],
  [57, 1026, -1, 705, 1, 1], [59, 1026, -1, 705, 1, 1], [63, 414, -1, 707, 1, 1],
  [66, 414, -1, 707, 1, 1], [68.5, 362, -1, 707, 1, 1], [71.4, 362, -1, 707, 1, 1],
  [72.2, 362, -1, 707, 1, 0], [73, 1126, 1, 662, .92, 0], [73.8, 1126, 1, 662, .92, 1],
  [86, 1126, 1, 662, .92, 1], [90, 1180, 1, 662, .92, 1], [129, 1180, 1, 662, .92, 1],
  [130, 1180, 1, 662, .92, 0], [155.4, 614, -1, 678, .96, 0], [156.2, 614, -1, 678, .96, 1],
  [163, 600, -1, 678, .96, 1], [173, 614, -1, 678, .96, 1], [188, 614, -1, 678, .96, 1],
  [188.8, 614, -1, 678, .96, 0], [189.6, 1146, 1, 662, .92, 0], [190.4, 1146, 1, 662, .92, 1],
  [209, 1146, 1, 662, .92, 1], [213, 1168, 1, 662, .92, 1], [230, 1168, 1, 662, .92, 1],
  [234, 1196, 1, 662, .92, 1], [246, 1196, 1, 662, .92, 1], [246.8, 1196, 1, 662, .92, 0],
  [247.6, 770, -1, 703, 1, 0], [248.4, 770, -1, 703, 1, 1], [269, 770, -1, 703, 1, 1],
]);
const n08Track = charTrackV3([
  [0, 268, 1, 700, 1, 0], [14, 268, 1, 700, 1, 0], [14.8, 268, 1, 700, 1, 1],
  [44, 268, 1, 700, 1, 1], [48, 268, 1, 702, 1, 1], [59, 268, 1, 702, 1, 1],
  [63, 356, 1, 706, 1, 1], [71.4, 356, 1, 706, 1, 1], [72.2, 356, 1, 706, 1, 0],
  [73, 1330, -1, 664, .92, 0], [73.8, 1330, -1, 664, .92, 1], [129, 1330, -1, 664, .92, 1],
  [130, 1330, -1, 664, .92, 0], [155.4, 500, 1, 690, .97, 0], [156.2, 500, 1, 690, .97, 1],
  [188, 500, 1, 690, .97, 1], [188.8, 500, 1, 690, .97, 0], [189.6, 1352, -1, 664, .92, 0],
  [190.4, 1352, -1, 664, .92, 1], [246, 1352, -1, 664, .92, 1], [246.8, 1352, -1, 664, .92, 0],
  [247.6, 560, 1, 700, 1, 0], [248.4, 560, 1, 700, 1, 1], [269, 560, 1, 700, 1, 1],
]);
const n16Track = charTrackV3([
  [0, 1064, 1, 672, .9, 0], [72.2, 1064, 1, 672, .9, 0], [73.8, 1064, 1, 672, .9, 1],
  [90, 1052, 1, 672, .9, 1], [114, 1064, 1, 672, .9, 1], [129, 1064, 1, 672, .9, 1],
  [130, 1064, 1, 672, .9, 0], [188.8, 1064, 1, 672, .9, 0], [190.4, 1064, 1, 672, .9, 1],
  [213, 1052, 1, 672, .9, 1], [230, 1064, 1, 672, .9, 1], [246, 1064, 1, 672, .9, 1],
  [246.8, 1064, 1, 672, .9, 0], [269, 1064, 1, 672, .9, 0],
]);
const girlHead = poseTrackV3([[0, 0], [15, 0], [17, 3.5], [20, 3.5], [21.5, 0], [24, 2], [28.5, 0], [30, -5], [34, -5], [36, 0], [38, 3], [40, -3], [42, 3], [44, -4], [48, 0], [50, 3], [53.5, 0], [59, 0], [61, -4], [65.5, 0], [68, 4], [72, 0], [74, 4], [79, 5], [86, 0], [90, -4], [100, -4], [107, 0], [114, -3], [121, 3], [129, 0], [156, 0], [160, 2], [163, -3], [168, -4], [173, 0], [179, 3], [184, 0], [185.2, -4.5], [186.4, 3.5], [188, -1], [190, 0], [192, 4], [202, 0], [206, -4], [216, -4], [223, 0], [230, -3], [238, 2], [246, 0], [269, 0]]);
const girlCrouch = poseTrackV3([[0, 0], [73, 0], [75, .55], [79, .7], [86, .3], [93, 0], [190, 0], [193, .5], [202, .65], [209, .25], [216, 0], [269, 0]]);
const boyHead = poseTrackV3([[0, 0], [15, 0], [17, 6], [20, 6], [21.5, 0], [30, -5], [34, -5], [36, 0], [46, -3], [53.5, 0], [59, 0], [61, -3], [65.5, 0], [68, -4], [72, 0], [74, 4], [86, 0], [93, -4], [100, -4], [107, 0], [114, 3], [121, 0], [156, 0], [160, -2], [168, 3], [179, -3], [188, 0], [190, 0], [192, 4], [202, 0], [209, -4], [216, -4], [223, 0], [230, 3], [238, 0], [250, 0], [255, -5], [264, -5], [269, -2]]);
const boyCrouch = poseTrackV3([[0, 0], [15.5, 0], [17.5, 1], [20, 1], [21.5, 0], [73, 0], [75, .5], [79, .65], [86, .3], [93, 0], [190, 0], [193, .45], [202, .6], [209, .2], [216, 0], [269, 0]]);
const n08Head = poseTrackV3([[0, 0], [30, -4], [34, 0], [60, 0], [63, -3], [72, 0], [80, 3], [120, 3], [129, 0], [160, 0], [166, -3], [173, 0], [200, 3], [240, 3], [250, 0], [255, -4], [269, -2]]);
const n08Hop = poseTrackV3([[0, 0], [251.8, 0], [252.4, -13], [253.2, 0], [269, 0]]);
const n16Head = poseTrackV3([[0, 0], [74, 0], [80, 2.5], [90, 0], [95, -4], [100, -4], [107, 0], [129, 0], [190, 0], [196, 2.5], [209, 0], [211, -4], [216, -4], [223, 0], [269, 0]]);
// 人物画布几何（PIL 实测 alpha 并集 + v2 已验锚点）：H=画布世界高，anchorX/feetY 为画布分数
// 支点 pivot=[fx, fy] 为 v2 已验 transform-origin（画布分数，y 自上）
const RIG_DEFS = {
  girl: { H: 3.515, anchorX: 0.5014, feetY: 0.9238, track: girlTrack, head: girlHead, crouch: girlCrouch, idlePh: 0, hop: null,
    parts: [
      { f: 'n03-backing.png', z: -0.055 },
      { f: 'n03-legR.png', z: -0.028, pivot: [0.6386, 0.6311], part: 'legR' },
      { f: 'n03-legL.png', z: 0.014, pivot: [0.5078, 0.6311], part: 'legL' },
      { f: 'n03-torso.png', z: 0.042, pivot: [0.5014, 0.6311], part: 'torso', shadow: true },
      { f: 'n03-head.png', z: 0.07, pivot: [0.5016, 0.4550], part: 'head', shadow: true },
    ] },
  boy: { H: 3.311, anchorX: 0.5470, feetY: 0.9214, track: boyTrack, head: boyHead, crouch: boyCrouch, idlePh: 2.1, hop: null,
    parts: [
      { f: 'n04-body.png', z: 0, shadow: true },
      { f: 'n04-head.png', z: 0.05, pivot: [0.4984, 0.4458], part: 'head', shadow: true },
    ] },
  n08: { H: 2.982, anchorX: 0.5583, feetY: 0.9266, track: n08Track, head: n08Head, crouch: null, idlePh: 4.2, hop: n08Hop,
    parts: [
      { f: 'n08-body.png', z: 0, shadow: true },
      { f: 'n08-head.png', z: 0.05, pivot: [0.5000, 0.3507], part: 'head', shadow: true },
    ] },
  n16: { H: 3.324, anchorX: 0.5441, feetY: 0.9317, track: n16Track, head: n16Head, crouch: null, idlePh: 5.6, hop: null,
    parts: [
      { f: 'n16-body.png', z: 0, shadow: true },
      { f: 'n16-head.png', z: 0.05, pivot: [0.5260, 0.4027], part: 'head', shadow: true },
    ] },
};
// z 纵深调度（任务书 R9：雨段四人错开防重叠/防歌词卡压腿；键时点对齐 track 换段点）
const RIG_Z = {
  girl: poseTrackV3([[0, -0.8], [59, -0.8], [64, 0.7], [72, 0.7], [73.8, -3.9], [130, -3.9], [156, 0.8], [189, 0.8], [190.4, -3.9], [269, -3.9]]),
  boy: poseTrackV3([[0, 0.7], [59, 0.7], [64, 0.9], [72, 0.9], [73.8, -4.4], [130, -4.4], [156, -2.0], [189, -2.0], [190.4, -4.4], [247, -4.4], [248.4, 0.5], [269, 0.5]]),
  n08: poseTrackV3([[0, 0.6], [59, 0.6], [64, 0.9], [72, 0.9], [73.8, -5.0], [130, -5.0], [156, 0.2], [189, 0.2], [190.4, -5.0], [247, -5.0], [248.4, 0.6], [269, 0.6]]),
  n16: () => -2.0,
};
// ================= v4 活化层（DS/Gemini 评审定版，2026-12-09 晚） =================
// 总定调：人物姿态 12fps 纸偶定格（poseT 量化），世界与镜头保持顺滑；重量/停顿/惯性；
// 头领身随（头晚 2 帧）、步点踩拍（步幅=脚程、步频 0.28–0.6s/步窗口）、脸不变。
const POSE_FPS = 12;
const poseTOf = (t) => Math.floor(t * POSE_FPS) / POSE_FPS;
const bell01 = (t, a, b) => { const k = clampN((t - a) / Math.max(0.001, b - a), 0, 1); return k * k * (3 - 2 * k); };
const winEnv = (t, a, b, c, d) => bell01(t, a, b) * (1 - bell01(t, c, d)); // 升-保持-落 窗口包络
// 进出场四类（定版 §5：统一沉降+压扁翻面全废；翻面只保留作转身机制）
// 窗口 [t0,t1] 内人物从 (dx,dz) 偏移处就位：hinge=脚铰链立起（deg 为起始后仰角）、walk=迈步就位（强制步相位）
const ENTRIES = {
  girl: [
    { t0: 13.6, t1: 15.2, type: 'hinge', dx: 0, dz: 0 },
    { t0: 70.6, t1: 72.4, type: 'walkout', dx: -2.4, dz: -0.6 },
    { t0: 72.6, t1: 75.2, type: 'gate', dx: 1.35, dz: -3.0 },
    { t0: 128.4, t1: 130.2, type: 'walkout', dx: 2.2, dz: -0.6 },
    { t0: 154.6, t1: 157.6, type: 'walkin', dx: -2.8, dz: -1.2 },
    { t0: 187.6, t1: 189.2, type: 'walkout', dx: -2.2, dz: -0.4 },
    { t0: 189.4, t1: 192.0, type: 'gate', dx: 1.35, dz: -3.0 },
    { t0: 245.8, t1: 247.4, type: 'walkout', dx: 2.4, dz: -0.4 },
  ],
  boy: [
    { t0: 13.6, t1: 15.2, type: 'hinge', dx: 0, dz: 0 },
    { t0: 70.6, t1: 72.4, type: 'walkout', dx: 2.4, dz: -0.6 },
    { t0: 72.6, t1: 75.2, type: 'gate', dx: -1.35, dz: -3.0 },
    { t0: 128.4, t1: 130.2, type: 'walkout', dx: -2.2, dz: -0.6 },
    { t0: 154.6, t1: 157.6, type: 'walkin', dx: 2.8, dz: -0.8 },
    { t0: 187.6, t1: 189.2, type: 'walkout', dx: 2.2, dz: -0.4 },
    { t0: 189.4, t1: 192.0, type: 'gate', dx: -1.35, dz: -3.0 },
    { t0: 245.8, t1: 247.4, type: 'walkout', dx: -2.0, dz: -0.4 },
    { t0: 247.4, t1: 250.0, type: 'walkin', dx: -3.0, dz: -0.6 },
  ],
  n08: [
    { t0: 13.8, t1: 15.4, type: 'hinge', dx: 0, dz: 0 },
    { t0: 70.6, t1: 72.4, type: 'walkout', dx: -2.0, dz: -0.5 },
    { t0: 72.9, t1: 75.6, type: 'gate', dx: 1.9, dz: -3.2 },
    { t0: 128.4, t1: 130.2, type: 'walkout', dx: 2.0, dz: -0.5 },
    { t0: 154.6, t1: 157.6, type: 'walkin', dx: -2.4, dz: -0.6 },
    { t0: 187.6, t1: 189.2, type: 'walkout', dx: -2.0, dz: -0.4 },
    { t0: 189.7, t1: 192.4, type: 'gate', dx: 1.9, dz: -3.2 },
    { t0: 245.8, t1: 247.4, type: 'walkout', dx: 1.8, dz: -0.4 },
    { t0: 247.4, t1: 250.0, type: 'walkin', dx: 2.6, dz: -0.6 },
  ],
  n16: [
    { t0: 72.4, t1: 75.0, type: 'curtain', dx: 1.3, dz: -1.6 },
    { t0: 128.4, t1: 130.2, type: 'walkout', dx: 1.8, dz: -0.8 },
    { t0: 189.0, t1: 191.6, type: 'curtain', dx: 1.3, dz: -1.6 },
    { t0: 245.8, t1: 247.4, type: 'walkout', dx: 1.8, dz: -0.6 },
  ],
};
function entryAt(list, t) {
  for (const e of list) if (t >= e.t0 && t <= e.t1) {
    const raw = (t - e.t0) / (e.t1 - e.t0);
    const inout = e.type === 'walkout';
    const k = inout ? raw * raw * (3 - 2 * raw) : 1 - Math.pow(1 - raw, 3); // 入场快到慢（带落点），出场匀加速离场
    return { e, k: inout ? k : raw, settle: inout ? 0 : k };
  }
  return null;
}
// 附加表演层（不改既有 track 数据，在其上叠加段落记忆点动作）
// 秋千三推（主歌一，对齐歌词行 1–2 词眼）：推的时刻与女孩 pitch/lean + 秋千摆幅包络
const SWING_PUSHES = [21.3, 24.4, 27.2];
const pushEnvAt = (t) => { let v = 0; for (const tp of SWING_PUSHES) if (t >= tp && t < tp + 1.6) v = Math.max(v, Math.sin((t - tp) / 1.6 * Math.PI)); return v; };
const swingBoostAt = (t) => { let v = 0; for (const tp of SWING_PUSHES) if (t >= tp) v = Math.max(v, Math.exp(-(t - tp) * 0.55)); return v; };
// 头部附加朝向（对望/错身/对望 hold）：[key, t0, t1, t2, t3, deg]（winEnv 包络 × deg）
const ADD_HEAD = [
  ['girl', 65.8, 67.0, 70.5, 71.8, 4.5], ['boy', 65.8, 67.0, 70.5, 71.8, -3.5],   // 预副歌·窗边对望 hold
  ['girl', 99.5, 101, 105, 107, 3.0], ['boy', 99.5, 101, 105, 107, -3.0],          // 副歌·校门口错身前对望
  ['girl', 178.5, 180, 185, 187, 3.0], ['boy', 178.5, 180, 185, 187, -3.0],        // 主歌二·窗边同望
];
const addHeadAt = (key, t) => { let v = 0; for (const [k, a, b, c, d, deg] of ADD_HEAD) if (k === key) v += winEnv(t, a, b, c, d) * deg; return v; };
// 位置附加（错身：副歌 t100–114 两人向对方挪步再错开）
const ADD_POS = [
  ['girl', 99.5, 103, 110, 114, -0.85, 0], ['boy', 103, 107, 110, 114, 0.6, 0],
];
const addPosAt = (key, t) => { let dx = 0, dz = 0; for (const [k, a, b, c, d, ex, ez] of ADD_POS) if (k === key) { const w = winEnv(t, a, b, c, d); dx += w * ex; dz += w * ez; } return [dx, dz]; };
// 全员抬头（副歌再现·雨转晴 228–240 看太阳/虹）
const lookupAt = (t) => winEnv(t, 227, 230, 236, 240);
// 尾奏告别（男主回身鞠躬，对齐其 head track 255–264 的远望键）
const farewellAt = (t) => winEnv(t, 254.8, 256.2, 257.8, 259.2);

const rigs = {}; let rigsBuilt = 0;
function buildRig(key, def) {
  const root = new T.Group();   // 世界位（x/z/沉降）
  const flipG = new T.Group();  // 翻面 scaleX（v2 压扁过渡）+ track scale
  const bobG = new T.Group();   // 走路 bob / 待机呼吸 / hop
  const leanG = new T.Group();  // 倾身 + crouch（原点在脚底）
  const alignG = new T.Group(); // 画布锚点对齐（脚底 y=0、锚点 x=0）
  root.add(flipG); flipG.add(bobG); bobG.add(leanG); leanG.add(alignG);
  root.position.y = -12; root.visible = false;
  H.scene.add(root);
  const rig = { key, def, root, flipG, bobG, leanG, pivots: {}, W: 0, fx: 1, faceTgt: 1, flipFrom: 1, flipT0: -9, visSm: 0, legSm: 0, pending: def.parts.length };
  rigs[key] = rig;
  for (const p of def.parts) {
    const img = new Image();
    img.onload = () => {
      const slab = imageCard(img, { height: def.H, paper: H.paper, thickness: 0.07, rim: 0.03 });
      const W = slab.userData.card.width;
      if (!rig.W) { rig.W = W; alignG.position.set(-(def.anchorX - 0.5) * W, -(1 - def.feetY) * def.H, 0); }
      slab.traverse((o) => { if (o.isMesh) o.castShadow = !!p.shadow; });
      if (p.pivot) {
        const pv = new T.Group();
        const px = (p.pivot[0] - 0.5) * W, py = (1 - p.pivot[1]) * def.H;
        pv.position.set(px, py, p.z);
        slab.position.set(-px, -py, 0);
        pv.add(slab); alignG.add(pv);
        rig.pivots[p.part] = pv;
      } else { slab.position.z = p.z; alignG.add(slab); }
      if (--rig.pending === 0) rigsBuilt++;
    };
    img.onerror = () => { throw new Error('v3 部件贴图加载失败：' + p.f); };
    img.src = './papercraft-qingtian-2d/' + p.f;
  }
}
for (const k in RIG_DEFS) buildRig(k, RIG_DEFS[k]);
const DEG = Math.PI / 180;
// 步态曲线（定版 §4）：一步内 抬腿(swing)→踩实保持(plant hold)→蹬地(stance)，非正弦
function stepCurve(u) {
  if (u < 0.36) { const k = u / 0.36, e = 1 - Math.pow(1 - k, 3); return -1 + 2 * e; }
  if (u < 0.55) return 1;
  const k = (u - 0.55) / 0.45; return 1 - 2 * (k * k * (3 - 2 * k));
}
// 重心起伏：每步一次沉浮，落脚点附近有平台（踩实 hold），幅度 0.03（DS 0.02–0.04）
function bobCurve(u) {
  if (u < 0.14) return 0;
  if (u > 0.86) return 0;
  return Math.sin((u - 0.14) / 0.72 * Math.PI);
}
function driveRigs(ht, dt, capMode) {
  const poseT = poseTOf(songT);            // 人物姿态 12fps 定格时钟
  const lagT = poseTOf(songT - 1 / 6);     // 头晚 2 帧（12fps×2）
  for (const key in rigs) {
    const rig = rigs[key]; if (!rig.W || rig.pending > 0) continue; // 部件图异步加载，未齐时 pivots 不全，整只跳过
    const def = rig.def;
    const s = sampleTrackV3(def.track, poseT);
    const ent = entryAt(ENTRIES[key] || [], songT);
    rig.visSm = capMode ? s.vis : rig.visSm + (s.vis - rig.visSm) * Math.min(1, dt * 2.2);
    rig.root.visible = rig.visSm > 0.02 || !!ent;
    if (!rig.root.visible) continue;
    // ---- 位置：track 基准 + 进出场偏移 + 附加调度（错身） ----
    let ox = (s.x - 750) / 40, oz = RIG_Z[key](poseT), oy = -11 * (1 - rig.visSm), hingeDeg = 0, squash = 0;
    const inWin = !!ent;
    if (ent) {
      const { e } = ent;
      if (e.type === 'walkout') { ox += e.dx * ent.k; oz += e.dz * ent.k; oy = -0.55 * ent.k * ent.k; }
      else if (e.type === 'hinge') {
        const raw = clampN((songT - e.t0) / (e.t1 - e.t0), 0, 1), ec = 1 - Math.pow(1 - raw, 3);
        hingeDeg = -78 * (1 - ec); oy = 0;
        if (raw > 0.78) squash = Math.sin((raw - 0.78) / 0.22 * Math.PI) * 0.05; // 落地压扁一帧（纸的重量）
      } else { const off = 1 - ent.settle; ox += e.dx * off; oz += e.dz * off; oy = -0.55 * off * off; }
    }
    const [apx, apz] = addPosAt(key, poseT); ox += apx; oz += apz;
    rig.root.position.set(ox, oy, oz);
    // ---- 转身（压扁翻面只作转身机制保留，时钟走 poseT 定格） ----
    if (capMode) { rig.fx = s.face; rig.faceTgt = s.face; }
    else {
      if (s.face !== rig.faceTgt) { rig.flipFrom = rig.fx; rig.faceTgt = s.face; rig.flipT0 = poseT; }
      const fk = clampN((poseT - rig.flipT0) / 0.16, 0, 1);
      rig.fx = lerpN(rig.flipFrom, rig.faceTgt, fk * fk * (3 - 2 * fk));
    }
    // 尾奏告别：男主在 254.8–259.2 回身（借转身机制）+ 鞠躬
    let faceMul = rig.fx;
    if (key === 'boy') { const fw = farewellAt(songT); if (fw > 0) faceMul = lerpN(rig.fx, 1, Math.min(1, fw * 1.6)); }
    rig.flipG.scale.set(faceMul * s.scale, s.scale * (1 - squash), s.scale);
    // ---- 步态：强制步（进出场走位）与 track 步共用相位/曲线 ----
    const forced = ent && ent.e.type !== 'hinge';
    const walking = s.walking || forced;
    const phase = forced ? (songT - ent.e.t0) * Math.PI / 0.45 : s.phase;
    const uStep = ((phase / Math.PI) % 1 + 1) % 1;
    const sw = Math.sin(phase);
    const hopW = def.hop ? -def.hop(poseT) / 108 : 0;
    const bobAmp = key === 'n08' ? 0.036 : 0.03;
    rig.bobG.position.y = (walking ? bobCurve(uStep) * bobAmp : Math.sin(poseT * 1.7 + def.idlePh) * 0.0074) + hopW;
    rig.bobG.scale.y = 1 - (walking ? (1 - bobCurve(uStep)) * 0.012 : 0);
    // ---- 姿态通道：髋滚转（步）/ 肩髋反相（女孩 torso 支点）/ 头（晚 2 帧采样 + 附加朝向） ----
    const crouch = def.crouch ? def.crouch(poseT) : 0;
    let leanDeg = walking ? sw * 2.4 : Math.sin(poseT * 0.9 + def.idlePh) * 0.5;   // 髋滚转 2–3°
    let pitchDeg = (walking ? 2.6 : 0) + crouch * 5.0;                            // 前倾：步行/躲雨
    let headDeg = def.head(lagT) + addHeadAt(key, poseT) + (walking ? Math.sin(phase - 0.5) * 1.6 : Math.sin(poseT * 0.8 + def.idlePh) * 1.1);
    // 秋千三推：推窗内女孩前倾发力 + 头随；摆幅包络在 onStep 叠加
    if (key === 'girl') {
      const pe = pushEnvAt(songT);
      if (pe > 0) { pitchDeg += pe * 9; leanDeg += pe * 2.2; headDeg += pe * 3; }
      if (songT > 23 && songT < 28.5) { const swingDegNow = Math.sin(ht * 1.35) * 14.9 * swingAt(songT); headDeg += swingDegNow * 0.12; leanDeg += swingDegNow * 0.16; }
      // 踢石子（t≈38.6，正走过石子位）：右腿摆幅一帧放大
      if (songT > 38.2 && songT < 39.4) rig.kickEnv = Math.sin((songT - 38.2) / 1.2 * Math.PI); else rig.kickEnv = 0;
    }
    // 全员抬头（雨转晴）与男主告别鞠躬
    const lk = lookupAt(songT); if (lk > 0) { pitchDeg -= lk * 5.5; headDeg -= lk * 2.5; }
    if (key === 'boy') { const fw = farewellAt(songT); if (fw > 0) { pitchDeg += fw * 11; headDeg += fw * 4; } }
    rig.leanG.rotation.z = -leanDeg * DEG;
    rig.leanG.rotation.x = hingeDeg * DEG + pitchDeg * DEG;
    rig.leanG.scale.y = 1 - crouch * 0.055;
    rig.leanG.position.y = -crouch * 0.083;
    // ---- 腿（仅 n03）：±7° 上限、stepCurve 非正弦；无腿件角色靠 bob/滚转/前倾演步 ----
    rig.walkSm = capMode ? (walking ? 1 : 0) : clampN((rig.walkSm || 0) + ((walking ? 1 : 0) - (rig.walkSm || 0)) * Math.min(1, dt * 7), 0, 1);
    if (rig.pivots.legL) {
      const amp = 7 * (1 + (rig.kickEnv || 0) * 0.7) * rig.walkSm;
      rig.pivots.legL.rotation.z = -stepCurve(uStep) * amp * DEG;
      rig.pivots.legR.rotation.z = -stepCurve(((uStep + 0.5) % 1)) * amp * DEG;
    }
    // 肩髋反相：女孩 torso 支点反滚；其余角色用头反滚代偿
    if (rig.pivots.torso) rig.pivots.torso.rotation.z = (walking ? -sw * 1.8 : 0) * DEG;
    if (rig.pivots.head) rig.pivots.head.rotation.z = -(headDeg + (walking && !rig.pivots.torso ? -sw * 1.6 : 0)) * DEG;
  }
}

// ================= 阴影纪律（圣经 §7：真投影只给主元素 ≤8 件，其余贴地假影由纸卡自带轮廓影） =================
H.scene.traverse((o) => { if (o.isMesh) o.castShadow = false; });
for (const g of [bigFlowerGroup, winGroup, ...(window.__swingFrames || []), ...(window.__gatePosts || [])]) {
  if (g) g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
}
if (swingPivot) swingPivot.traverse((o) => { if (o.isMesh) o.castShadow = true; });

// ================= 时间轴（近似，approximate；圣经 §5 段落 cue 表） =================
const SEGS = [
  { t0: 0,   t1: 14,  name: '前奏 · 回忆框',   cam: { t: [0, 2.0, -5], d: 47, p: 44, az: 0 },      mood: 'sunny' },
  { t0: 14,  t1: 59,  name: '主歌一 · 秋千花圃', cam: { t: [0.2, 1.6, -2.2], d: 19.5, p: 40, az: -0.05 }, mood: 'sunny', moodLate: 'cloudy', moodLateAt: 50 },
  { t0: 59,  t1: 72,  name: '预副歌 · 教室窗',  cam: { t: [-11.3, 2.2, -0.5], d: 16, p: 42, az: 0.04 }, mood: 'cloudy', moodLate: 'rain', moodLateAt: 64 },
  { t0: 72,  t1: 129, name: '副歌 · 校门口雨幕', cam: { t: [12.2, 2.0, -4.5], d: 19.5, p: 43, az: 0, push: 3 }, mood: 'rain' },
  { t0: 129, t1: 156, name: '间奏 · 空窗',     cam: { t: [-10.8, 2.4, -0.5], d: 25, p: 47, az: -0.03 }, mood: 'rain', moodLate: 'cloudy', moodLateAt: 141 },
  { t0: 156, t1: 188, name: '主歌二 · 窗边操场', cam: { t: [-5.5, 1.8, -1.5], d: 19, p: 41, az: 0.03 }, mood: 'cloudy' },
  { t0: 188, t1: 246, name: '副歌再现 · 雨转晴', cam: { t: [12.2, 2.0, -4.5], d: 19.5, p: 43, az: 0, push: 3 }, mood: 'rain', moodLate: 'clearing', moodLateAt: 226 },
  { t0: 246, t1: 269, name: '尾奏 · 放晴',     cam: { t: [0, 2.0, -5], d: 47, p: 44, az: 0 },      mood: 'clearing', moodLate: 'sunny', moodLateAt: 252 },
];
const segAt = (t) => SEGS.findIndex((s) => t >= s.t0 && t < s.t1);
// 歌词行级近似时间（approximate）：[起, 止, 行, 所属段索引]
const LYRICS = [
  [15.0, 21.5, '故事的小黄花 从出生那年就飘着', 1], [21.5, 28.5, '童年的荡秋千 随记忆一直晃到现在', 1],
  [28.5, 36.0, '吹着前奏 望着天空 我想起花瓣试着掉落', 1], [36.0, 44.0, '为你翘课的那一天 花落的那一天', 1],
  [44.0, 48.5, '教室的那一间 我怎么看不见', 1], [48.5, 53.5, '消失的下雨天 我好想再淋一遍', 1],
  [53.5, 59.0, '没想到失去的勇气 我还留着', 1],
  [59.0, 65.5, '好想再问一遍', 2], [65.5, 72.0, '你会等待 还是离开', 2],
  [72.0, 79.0, '刮风这天 我试过握着你手', 3], [79.0, 86.0, '但偏偏 雨渐渐 大到我看你不见', 3],
  [86.0, 93.0, '还要多久 我才能在你身边', 3], [93.0, 100.0, '等到放晴的那天 也许我会比较好一点', 3],
  [100.0, 107.0, '从前从前 有个人爱你很久', 3], [107.0, 114.0, '但偏偏 风渐渐 把距离吹得好远', 3],
  [114.0, 121.0, '好不容易 又能再多爱一天', 3], [121.0, 129.0, '但故事的最后 你好像还是说了拜拜', 3],
  [156.0, 163.0, '为你翘课的那一天 花落的那一天', 5], [163.0, 168.0, '教室的那一间 我怎么看不见', 5],
  [168.0, 173.0, '消失的下雨天 我好想再淋一遍', 5], [173.0, 179.0, '没想到失去的勇气 我还留着', 5],
  [179.0, 188.0, '好想再问一遍 你会等待还是离开', 5],
  [188.0, 195.0, '刮风这天 我试过握着你手', 6], [195.0, 202.0, '但偏偏 雨渐渐 大到我看你不见', 6],
  [202.0, 209.0, '还要多久 我才能在你身边', 6], [209.0, 216.0, '等到放晴的那天 也许我会比较好一点', 6],
  [216.0, 223.0, '从前从前 有个人爱你很久', 6], [223.0, 230.0, '但偏偏 风渐渐 把距离吹得好远', 6],
  [230.0, 238.0, '好不容易 又能再多爱一天', 6], [238.0, 246.0, '但故事的最后 你好像还是说了拜拜', 6],
];
// 歌词锚点（圣经 §6：纸条卡立在当前段落锚点旁）
const LYRIC_ANCHORS = { 1: [3.6, -0.2], 2: [-10.2, 2.2], 3: [10.6, -2.0], 5: [-5.0, 2.8], 6: [10.6, -2.0] };
// 主演走位（圣经 §5/任务书：纸片滑移换位，不做走路动画）[x, z, ry, 可见]
const ACTOR_CUES = {
  girl: { 0: null, 1: [-0.7, -0.8, 0.15, 1], 2: [-13.1, 0.7, 0.1, 1], 3: [13.6, -3.6, -0.35, 1], 4: null, 5: [-13.0, 0.8, 0.1, 1], 6: [13.1, -3.6, -0.3, 1], 7: null },
  boy:  { 0: null, 1: [6.9, 0.7, -0.2, 1], 2: [-8.4, 0.9, -0.1, 1], 3: [9.4, -3.6, 0.35, 1], 4: null, 5: [-3.4, -2.0, 0, 1], 6: [9.9, -3.6, 0.3, 1], 7: [0.5, 0.5, 0, 1] },
};
// 雨量包络（0 无 / 1 微雨 / 2 满雨）：按时间插值
const RAIN_KEYS = [[0, 0], [62, 0], [68, 1], [74, 2], [126, 2], [138, 1], [148, 0], [186, 0], [192, 1], [198, 2], [222, 2], [232, 1], [240, 0], [269, 0]];
const rainAt = (t) => { for (let i = 1; i < RAIN_KEYS.length; i++) { if (t <= RAIN_KEYS[i][0]) { const [t1, v1] = RAIN_KEYS[i], [t0, v0] = RAIN_KEYS[i - 1]; return v0 + (v1 - v0) * ((t - t0) / Math.max(0.001, t1 - t0)); } } return 0; };
// 秋千摆幅包络：主歌动、间奏止
const SWING_KEYS = [[0, 0.25], [14, 1], [59, 0.9], [72, 0.35], [129, 0.3], [133, 0], [156, 0], [160, 0.7], [188, 0.6], [246, 0.35], [269, 0.3]];
const swingAt = (t) => { for (let i = 1; i < SWING_KEYS.length; i++) { if (t <= SWING_KEYS[i][0]) { const [t1, v1] = SWING_KEYS[i], [t0, v0] = SWING_KEYS[i - 1]; return v0 + (v1 - v0) * ((t - t0) / Math.max(0.001, t1 - t0)); } } return 0.3; };
const ss01 = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

// ================= 歌词纸条卡（canvas 纸条：逐字成形、当前行亮、已唱行压暗保留至段末） =================
const lyricRig = new T.Group(); H.scene.add(lyricRig);
const lyricState = { seg: -1, lineIdx: -1, shown: -1 };
function makeLyricCard(w, h) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 144;
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new T.MeshLambertMaterial({ map: tex, transparent: true });
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  mesh.castShadow = false;
  const back = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ color: '#e8dcc0' }));
  back.position.z = -0.03; back.rotation.y = Math.PI; mesh.add(back);
  mesh.userData = { cv, tex };
  return mesh;
}
const lyricCards = []; // {mesh, role}
for (let i = 0; i < 4; i++) { const m = makeLyricCard(6.6, 0.93); m.visible = false; lyricRig.add(m); lyricCards.push(m); }
function drawLyricCard(mesh, text, reveal, dim) {
  const { cv, tex } = mesh.userData; const g = cv.getContext('2d');
  g.clearRect(0, 0, 1024, 144);
  g.fillStyle = dim ? 'rgba(243,234,214,0.92)' : 'rgba(250,244,224,0.97)';
  g.beginPath(); g.roundRect(6, 10, 1012, 124, 18); g.fill();
  g.strokeStyle = 'rgba(150,110,50,0.4)'; g.lineWidth = 3; g.stroke();
  // 纸条钉在世界里（定版 §1）：两端和纸胶带 + 中央图钉，不是悬浮字幕条
  g.save();
  for (const tx of [86, 938]) {
    g.translate(tx, 16); g.rotate((tx < 512 ? -1 : 1) * 0.06);
    g.fillStyle = 'rgba(233,201,130,0.75)'; g.fillRect(-52, -8, 104, 26);
    g.fillStyle = 'rgba(190,150,80,0.35)'; g.fillRect(-52, 12, 104, 3);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  g.beginPath(); g.arc(512, 24, 9, 0, 7); g.fillStyle = '#b45a38'; g.fill();
  g.beginPath(); g.arc(509, 21, 3.4, 0, 7); g.fillStyle = 'rgba(255,235,200,0.9)'; g.fill();
  g.restore();
  g.font = '600 54px "PingFang SC","Microsoft YaHei",sans-serif'; g.textBaseline = 'middle';
  const tw = g.measureText(text).width, x0 = (1024 - tw) / 2, y = 74;
  g.fillStyle = dim ? 'rgba(90,72,44,0.42)' : 'rgba(122,102,70,0.35)';
  g.fillText(text, x0, y);
  if (!dim && reveal > 0) {
    g.save(); g.beginPath(); g.rect(0, 0, x0 + tw * Math.min(1, reveal), 144); g.clip();
    g.fillStyle = '#43301a'; g.fillText(text, x0, y); g.restore();
    const cxp = x0 + tw * Math.min(1, reveal);
    g.fillStyle = '#d98e22'; g.beginPath(); g.arc(Math.min(1014, cxp), y, 7, 0, 7); g.fill();
  }
  tex.needsUpdate = true;
}
let lyricHistory = []; // 本段已唱行文本
function updateLyrics(t, segIdx) {
  const li = LYRICS.findIndex(([a, b]) => t >= a && t < b);
  if (segIdx !== lyricState.seg) {
    lyricState.seg = segIdx; lyricState.lineIdx = -1; lyricHistory = [];
    const an = LYRIC_ANCHORS[segIdx];
    if (an) { lyricRig.position.set(an[0], 0, an[1]); lyricRig.visible = true; } else lyricRig.visible = false;
    for (const m of lyricCards) m.visible = false;
  }
  if (!lyricRig.visible) return;
  if (li !== lyricState.lineIdx) {
    if (lyricState.lineIdx >= 0 && LYRICS[lyricState.lineIdx]) lyricHistory.push(LYRICS[lyricState.lineIdx][2]);
    lyricState.lineIdx = li; lyricState.shown = -1;
    // 重排：当前行在最下、历史行向上叠（压暗、小一号）
    lyricCards.forEach((m, i) => { m.visible = false; });
    const hist = lyricHistory.slice(-3);
    hist.forEach((txt, i) => { const m = lyricCards[1 + i]; drawLyricCard(m, txt, 1, true);
      m.position.set(0, 2.30 + (hist.length - 1 - i) * 0.82, -0.14 - i * 0.05); m.scale.setScalar(0.82); m.rotation.z = -0.011; m.visible = true; });
    if (li >= 0) { const m = lyricCards[0]; m.position.set(0, 1.42, 0); m.scale.setScalar(1); m.rotation.z = 0.013; m.visible = true; }
  }
  if (li >= 0) {
    const [a, b, text] = LYRICS[li];
    const reveal = Math.min(1, (t - a) / (b - a));
    const shownKey = Math.round(reveal * 60);
    if (shownKey !== lyricState.shown) { lyricState.shown = shownKey; drawLyricCard(lyricCards[0], text, reveal, false); }
  }
}

// ================= 播放时钟 / 段落 / mood 驱动 =================
let songT = Q.has('t') ? parseFloat(Q.get('t')) || 0 : 0;
let playing = !Q.has('cap') && !Q.has('t');
let moodFrom = 'sunny', moodTo = 'sunny', moodK = 1;
function moodTargetAt(t) {
  const si = Math.max(0, segAt(t)); const s = SEGS[si];
  if (s.moodLate && t >= s.moodLateAt) return s.moodLate;
  return s.mood;
}
function setMoodTarget(m) { if (m !== moodTo) { moodFrom = moodTo; moodTo = m; moodK = 0; } }
const glowBase = () => { const a = GLOWV[moodFrom] ?? 0.35, b = GLOWV[moodTo] ?? 0.35; const e = moodK * moodK * (3 - 2 * moodK); return a + (b - a) * e; };

// ================= 镜头 cue（段落级：目标平滑趋近 + 段内慢推/漂移） =================
const camCur = { t: new T.Vector3(0, 2.0, -5), d: 47, p: 44, az: 0, f: 1 };
let shadowInfo = null;
H.setCameraController((t, dt, ctx) => {
  const si = Math.max(0, segAt(songT)); const s = SEGS[si];
  // 横屏宽视野自动 LOD（§8）：微件组隐藏保 draw call；?lod=1 强制、?lod=0 关闭
  const lodHide = Q.get('lod') === '1' || (Q.get('lod') !== '0' && ctx.camera.aspect > 1.15);
  for (const g of lodFar) g.visible = !lodHide;
  const gt = s.cam.t, gd = s.cam.d - (s.cam.push ? s.cam.push * ss01(s.t0, s.t1, songT) : 0);
  const drift = Math.sin(t * 0.11) * 0.35;
  // 跟随＋前瞻（定版 §3）：有人行走时目标向行走者混合 38%，并按其速度前瞻 0.35s；人物停镜头停
  let fx = null, fv = 0;
  for (const tr of [girlTrack, boyTrack, n08Track]) {
    const sm = sampleTrackV3(tr, songT);
    if (sm.walking && sm.vis > 0.5) {
      const wx = (sm.x - 750) / 40;
      const sm2 = sampleTrackV3(tr, Math.min(269, songT + 0.4));
      fv = ((sm2.x - 750) / 40 - wx) / 0.4;
      fx = wx; break;
    }
  }
  const tx = fx !== null ? gt[0] * 0.62 + (fx + fv * 0.35) * 0.38 : gt[0];
  const k = 1 - Math.exp(-1.6 * dt);        // 目标：弹簧趋近（起势快、落点缓由距离通道补）
  const kd = 1 - Math.exp(-0.9 * dt);       // 距离：慢一拍，形成推拉的呼吸
  camCur.t.x += (tx + drift - camCur.t.x) * k;
  camCur.t.y += (gt[1] - camCur.t.y) * k;
  camCur.t.z += (gt[2] - camCur.t.z) * k;
  camCur.d += (gd - camCur.d) * kd;
  camCur.p += (s.cam.p - camCur.p) * k;
  camCur.az += ((s.cam.az || 0) - camCur.az) * k;
  const pr = camCur.p * Math.PI / 180, az = camCur.az;
  const dd = camCur.d * (H.frame.mag || 1) * camCur.f;
  ctx.target.copy(camCur.t);
  ctx.camera.position.set(camCur.t.x + Math.sin(az) * Math.cos(pr) * dd, camCur.t.y + Math.sin(pr) * dd, camCur.t.z + Math.cos(az) * Math.cos(pr) * dd);
  ctx.camera.lookAt(ctx.target);
  ctx.setFocus(camCur.t.x, camCur.t.y, camCur.t.z);
  ctx.fitShadow(ctx.lights, ctx.target);
  if (!shadowInfo && ctx.lights) { const key = (ctx.lights.key || ctx.lights.dir || Object.values(ctx.lights)[0]);
    if (key && key.shadow) { key.shadow.mapSize.set(1024, 1024); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } shadowInfo = 1024; } }
});

// ================= 逐帧驱动 =================
let rainLevelSmooth = 0;
H.renderer.info.autoReset = false; // probe 账本：整帧累计（含阴影通道 + 后期），每步开头手动清零
H.onStep((ht, dt) => {
  H.renderer.info.reset();
  if (reviewAudio) { if (playing) songT = reviewAudio.currentTime; }
  else if (playing) { songT += dt; if (songT >= 269) { songT = 269; playing = false; syncPlayBtn(); } }
  const si = Math.max(0, segAt(songT));
  // mood
  setMoodTarget(moodTargetAt(songT));
  if (moodK < 1) { moodK = Math.min(1, moodK + dt / 4.0); const e = moodK * moodK * (3 - 2 * moodK); H.mixMood(moodFrom, moodTo, e); }
  // 教学楼透光窗 glow（基准随 mood 混合）
  const gb = glowBase();
  schoolCtl.paneFns.forEach((fn, i) => fn(schoolCtl.litSet.has(i) ? gb : 0));
  schoolCtl.spillFns.forEach((fn, i) => fn(schoolCtl.litSet.has(i) ? gb * 0.85 : 0));
  for (const fn of schoolCtl.clockFns) fn(gb);
  // 秋千钟摆（主歌动、间奏止）
  if (swingPivot) swingPivot.rotation.x = Math.sin(ht * 1.35) * 0.26 * swingAt(songT) * (1 + 0.38 * swingBoostAt(songT));
  // 雨：两档 paper-life + 雨云 + 雨帘 + 窗雨痕
  const rl = rainAt(songT); rainLevelSmooth += (rl - rainLevelSmooth) * Math.min(1, dt * 1.6);
  const gateC = new T.Vector3(GATE.x, 0, GATE.z);
  if (rainLevelSmooth > 0.25) rainLight.update(dt, gateC);
  if (rainLevelSmooth > 1.25) rainHeavy.update(dt, gateC);
  if (rl > 0.9) petalLife.update(dt, new T.Vector3(GATE.x - 2, 0, GATE.z + 1));
  rainCloud.position.x += ((rainLevelSmooth > 0.15 ? rainCloud.userData.homeX : rainCloud.userData.awayX) - rainCloud.position.x) * Math.min(1, dt * 0.8);
  rainCloud.visible = rainLevelSmooth > 0.05; // 干段不提交雨云绘制（背景仍有晴云+远山）
  const curtY = 0.3 - (1 - Math.min(1, rainLevelSmooth)) * 3.6; // rect 底锚：满雨时帘体 0.3..3.4 垂到近地面，晴时整帘沉入地下
  for (const c of rainCurtains) { c.position.y = curtY; c.visible = curtY > -3.55; }
  if (winRainCard) { const wz = rainLevelSmooth > 0.15 ? winRainCard.userData.wetZ : winRainCard.userData.dryZ; winRainCard.position.z += (wz - winRainCard.position.z) * Math.min(1, dt * 2.0); winRainCard.visible = rainLevelSmooth > 0.15; }
  // 放晴：太阳升起（尾奏）+ 淡虹升起（副歌再现末→尾奏）
  const sunK = ss01(246, 264, songT);
  sunGroup.position.y = 2.2 + sunK * 6.4 + (si <= 5 ? Math.sin(ht * 0.3) * 0.15 : 0);
  if (si < 7) sunGroup.position.y = 2.2 + ss01(188, 246, songT) * 1.2;
  bowGroup.position.y = -6.5 + ss01(238, 256, songT) * 6.3;
  bowGroup.visible = bowGroup.position.y > -6.4;
  // 云漂移
  cloudGroups.forEach((g, i) => { g.position.x += Math.sin(ht * 0.05 + i * 2.1) * dt * 0.05; });
  // v3 人物：拆件纸偶驱动（轨迹/姿态整表移植 v2；见 RIG_DEFS 区）
  driveRigs(ht, dt, false);
  drivePebble(songT);
  driveGust(ht, dt);
  // 配角 standee 常驻升起（原 stage 机制）
  for (const key of ['n07', 'n12']) {
    const a = actors[key]; if (!a || !a.card) continue;
    a.card.position.y += (0 - a.card.position.y) * Math.min(1, dt * 1.4);
    a.card.visible = a.card.position.y > -11.5;
  }
  updateLyrics(songT, si);
  updateUI(si);
});

// ================= UI（播放/暂停、进度、段落跳转） =================
const playBtn = document.getElementById('playBtn'), seek = document.getElementById('seek'),
  secName = document.getElementById('secName'), clockEl = document.getElementById('clock'),
  segsEl = document.getElementById('segs'), chipSub = document.getElementById('chipSub');
const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function syncPlayBtn() { playBtn.textContent = playing ? '❚❚' : '▶'; }
playBtn.addEventListener('click', () => { if (songT >= 269) songT = 0; playing = !playing; if (reviewAudio) { if (playing) { reviewAudio.currentTime = songT; reviewAudio.play(); } else reviewAudio.pause(); } syncPlayBtn(); });
seek.addEventListener('input', () => { songT = parseFloat(seek.value); lyricState.seg = -1; if (reviewAudio) reviewAudio.currentTime = songT; });
SEGS.forEach((s, i) => { const b = document.createElement('button'); b.className = 'seg'; b.textContent = s.name.split(' · ')[0] + ' ' + fmt(s.t0); b.addEventListener('click', () => { songT = s.t0 + 0.05; lyricState.seg = -1; playing = true; syncPlayBtn(); }); segsEl.appendChild(b); });
let uiSeg = -1;
function updateUI(si) {
  seek.value = songT;
  clockEl.textContent = fmt(songT) + ' / 4:29';
  if (si !== uiSeg) { uiSeg = si; secName.textContent = SEGS[si].name;
    [...segsEl.children].forEach((b, i) => b.classList.toggle('on', i === si)); }
}
syncPlayBtn();
chipSub.textContent = '立体书 v3 样板 · 拆件人物进立体世界 · 静音近似时间轴（approximate）· 主演 n03 女孩 / n04 男孩';

// ================= 私下评审版（?review）：原曲绑定（逻辑继承 v2 review：Audio 元素驱动 songT） =================
// 公开版无此参数 → 静音近似时间轴；mp3 由 Miller 提供后以 ?review&mp3=<url> 或同目录 qingtian-review.mp3 注入
const reviewAudio = Q.has('review') ? new Audio(Q.get('mp3') || './qingtian-review.mp3') : null;
if (reviewAudio) { reviewAudio.preload = 'auto'; window.__AUDIO = reviewAudio; reviewAudio.addEventListener('ended', () => { playing = false; syncPlayBtn(); }); }

// ================= probe 账本（圣经 §7 自检：draw call / tris / 动态卡数） =================
const probeEl = document.getElementById('probe');
if (Q.has('probe')) {
  probeEl.style.display = 'block';
  let dynCards = 0; H.scene.traverse((o) => { if (o.isMesh) dynCards++; });
  window.__probe = {};
  setInterval(() => {
    const info = H.renderer.info;
    const si = Math.max(0, segAt(songT));
    window.__probe = { calls: info.render.calls, tris: info.render.triangles, meshes: dynCards, dpr: H.renderer.getPixelRatio(), shadowMap: shadowInfo, seg: si, t: Math.round(songT * 10) / 10, rain: Math.round(rainLevelSmooth * 100) / 100, rigs: rigsBuilt };
    probeEl.textContent = 'PROBE ?probe=1\n' + 'draw calls ' + info.render.calls + ' (含阴影通道)\n' + 'triangles ' + info.render.triangles + '\n' + 'meshes ' + dynCards + ' · dynamic groups ≈22 (≤40)\n' + 'rigs built ' + rigsBuilt + '/4\n' + 'girl ' + (rigs.girl && rigs.girl.W ? rigs.girl.root.position.toArray().map((v) => Math.round(v * 10) / 10).join(',') : '-') + ' boy ' + (rigs.boy && rigs.boy.W ? rigs.boy.root.position.toArray().map((v) => Math.round(v * 10) / 10).join(',') : '-') + '\n' + 'dpr ' + H.renderer.getPixelRatio() + '\n' + 'shadow map ' + (shadowInfo || '?') + '\n' + 'seg ' + si + ' ' + SEGS[si].name + '\n' + 't ' + fmt(songT) + ' rain ' + window.__probe.rain;
  }, 500);
}
// 截图模式：吸附到目标段落机位（确定性取帧）
if (Q.has('cap')) {
  let snapped = false;
  H.onStep((ht) => {
    const si = Math.max(0, segAt(songT)); const s = SEGS[si];
    if (!snapped) { snapped = true;
      camCur.t.set(s.cam.t[0], s.cam.t[1], s.cam.t[2]); camCur.d = s.cam.d; camCur.p = s.cam.p; camCur.az = s.cam.az || 0;
      moodFrom = moodTo = moodTargetAt(songT); moodK = 1; H.mixMood(moodTo, moodTo, 1);
      rainLevelSmooth = rainAt(songT);
      lyricState.seg = -1;
      updateLyrics(songT, si);
    }
    // 每帧落位：纸偶按 track 在 songT 处直接落位；配角 standee 升起
    driveRigs(ht, 0, true);
    for (const key of ['n07', 'n12']) { const a = actors[key]; if (a && a.card) a.card.position.y = 0; }
  });
}
window.__stage = { get t() { return songT; }, set t(v) { songT = v; lyricState.seg = -1; }, SEGS, segAt };
window.__stage3 = { rigs, get built() { return rigsBuilt; }, get t() { return songT; }, set t(v) { songT = v; lyricState.seg = -1; } };

H.start();
