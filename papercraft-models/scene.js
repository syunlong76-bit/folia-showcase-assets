// papercraft 模型样板评审页 — 《晴天》纸艺模型样板包 v2（按 xikhar/papercraft skill 方法施工）
// ============================================================================
// 纸艺规格卡（paper spec，本页所有件的统一依据）
// BRIEF      《晴天》校园 · 雨后初晴 · 怀念暖黄 × 雨青；评审页：每件独立立于中性地面，近距离机位逐件看工艺
// SUBJECT    42 件模型样板（主元素 12 + 光源组 4 + 光演示 1 + 校园 19 + 天气 6），不组装整场
// STOCK      丝绒纸（植绒）：细密植绒噪点表面（无粗纤维）+ 材质 sheen 掠射绒光 + 全线印刷加深提饱和
//            —— Miller 2026-12-05 定版覆盖 skill 默认「never plush」（SKILL.md：brief 优先于默认）
// PALETTE    地面(中性) #ddd4bf / 草坪 #93b264 / 深绿 #5d8140 / 叶 #7fa653 / 小黄花 #f2b53a / 砖 #c08552
//            瓦 #b45a38 / 木 #8a5a34 / 雨云 #aebfca / 雨丝·天青 #7fb3c8 / 山远 #74987f / 奶油 #f6ead2 / 墨 #3a2c1c
//            月白 #dfe7f5 / 灯暖 #ffb070 / 玻璃青 #b9cdd6 / 校服蓝 #2e4059 / 花瓣粉 #e5a3b4 / 土壤 #6e4f30
// LIGHT      模板日光：key #ffdcb2 3.0（45–55° 高、偏轴 45–65°）、正面 fill #f2dcc2 0.8、leak #a0602c（暖琥珀影）
//            光必有源：纸面亮点只来自太阳/月亮/路灯/窗光（glow 件已登记，灯光池 H.lamp 随 mood 点亮）
// MOODS      光演示簇三态 = harness 实测集：昼 day / 黄昏 dusk（key #ffb38a 3.2 低角、glow 1.1、lamp 6）/
//            夜 night（月光 key #c8d6ff 1.6、glow 1.4、lamp 4.5、leak #26368a 藏青）——印刷不变，只换光
// LENS       长焦 fov≈28、俯角 47°、锐带 ~36–45% 帧高、最大模糊 18px@1080（模板 PaperPost 定版值）
// PIECES     卡厚 0.08u（≈2.2% 主体高）；每件印刷 = 3–5 墨色、3+ 明度阶、P.layer 唇边+短影、P.rim 切边
//            （深棕线 + 仅受光侧 pale 高光，折边无切边）；结构按 structures.md 选型（见每件注释）
// MOTION     铰链升起（过冲 8–15%）；秋千摆锤、纸太阳升降、旗帜飘、蝴蝶振翅、纸飞机浮、雨丝/花瓣 paper-life
// BANNED     AI 生图、几何凑形、镜面/高光、灰黑阴影、贴纸白边、文字印刷、无源发光、书本/桌面入画
// ============================================================================
import { createHarness } from './harness.js';
import { boxFold, prismFold, layeredCard, makeCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';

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

const H = createHarness({
  ground: C.ground, stock: '#f7efdd',
  view: { pitch: 47, dist: 66, target: [0, 1.5, 6], closer: 1.9 },
  bounds: { x0: -34, x1: 34, z0: -54, z1: 74 },
  roam: true, autoOpen: true,
});
const { P2 } = H;
const rnd = P2.rng(20251205);
const popup = (pts, paint, o = {}) => { if (o.yaw === undefined && !o.node) o.yaw = o.cross ? -0.42 : 0; return H.popup(pts, paint, o); }; // 评审页：卡面一律正对评审相机（harness 默认 autoYaw 按建场相机算，远排件会侧对镜头）
const T = H.THREE;

// ---- 样板位（x, z, 相机距, 焦点高） ----
const SPOTS = {
  sun: [-26, -48, 15, 4.2], moon: [-13, -48, 13, 3.4], stars: [0, -48, 14, 3.2], lamp: [13, -48, 13, 2.4], notes: [26, -48, 21, 2.8],
  school: [-8, -36, 40, 4.2], tree: [10, -36, 17, 3.2], gate: [23, -36, 30, 2.0],
  swing: [-26, -24, 22, 1.9], window: [-13, -24, 17.5, 2.6], flower: [0, -24, 10.5, 1.7], shed: [13, -24, 21, 2.2], mountains: [26, -24, 27, 2.8],
  bush: [-26, -12, 14, 1.5], sunbow: [-13, -12, 24, 2.6], ground: [0, -12, 22, 0.8], desk: [13, -12, 19, 1.1], couple: [26, -12, 15, 2.3],
  flag: [-26, 0, 20, 3.4], hoop: [-13, 0, 15, 2.7], bars: [0, 0, 14, 1.7], bench: [13, 0, 13, 1.5], fence: [26, 0, 20, 1.7],
  board: [-26, 12, 16, 2.1], bike: [-13, 12, 13, 1.5], flowerbed: [0, 12, 15, 1.1], shrubR: [13, 12, 12, 1.7], shrubS: [26, 12, 12, 1.7],
  grass2: [-26, 24, 11, 1.3], grass3: [-13, 24, 11, 1.3], leafpile: [0, 24, 13, 0.9], plane: [13, 24, 13, 2.4], birds: [26, 24, 17, 4.0],
  butterfly: [-26, 36, 11, 1.7], cloud: [-13, 36, 20, 4.0], rain: [0, 36, 20, 2.6], puddle: [13, 36, 13, 0.6], umbrella: [26, 36, 15, 2.1],
  petals: [-26, 48, 18, 3.0], student1: [-13, 48, 11, 1.7], student2: [0, 48, 13, 2.3],
  lightdemo: [0, 66, 68, 3.2],
};
for (const k in SPOTS) H.spots[k] = [SPOTS[k][0], SPOTS[k][1]];
H.printGround(({ washes, torn }) => {
  washes(['#e4dfd0', '#e0dac9', '#e6e0cf', '#ddd6c2']);
  for (const k in SPOTS) { const [x, z] = SPOTS[k]; const hw = k === 'lightdemo' ? 11.5 : k === 'mountains' || k === 'school' ? 7.2 : 5.4; const hh = k === 'lightdemo' ? 6.4 : 3.6; torn([[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([u, v]) => [x + u, z + v]), C.mat); }
});

// ---- 通用印刷件 ----
const mound = (w, h, lobes = 7, depth = 0.18) => P2.shape.mound(rnd, { w, h, lobes, depth });
const peak = (w, h, lean = 0.12) => { const p = [[w / 2, 0]]; for (let i = 1; i < 26; i++) { const t = i / 26, x = w / 2 - t * w, k = Math.min(1, Math.abs(x / (w / 2) - lean)); p.push([x, h * (1 - Math.pow(k, 1.65)) * (0.96 + 0.04 * Math.sin(t * 9))]); } p.push([-w / 2, 0]); return p; };
const circlePts = (r, n = 26) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };
const tuftPaint = (base) => (P) => {
  P.gradient(P2.shade(base, 0.10), P2.shade(base, -0.14), 0.45); P.felt(0.7);
  P.marks('tick', { color: P2.shade(base, -0.4), alpha: 0.4, size: 0.05, angle: 0.35 });
  P.marks('dot', { color: P2.shade(base, 0.35), alpha: 0.35, size: 0.03, density: 0.5 });
  P.innerShade(P2.shade(base, -0.55), { alpha: 0.35, blurPx: 7 });
};
// 阔叶树印刷（procedural-art 配方：冠面 2 色调 → 枝干层 → 大叶层（冠宽 1/7、15–25 片）→ 点缀 → 内阴影）
const treePaint = (leaf, accent) => (P) => {
  const { box, g } = P, cx = (box.x0 + box.x1) / 2;
  P.gradient(P2.shade(leaf, 0.10), P2.shade(leaf, -0.12), 0.4); P.felt(0.8);
  P.layer((gg) => { gg.fillStyle = C.woodDeep; const tw = box.w * 0.19; gg.fillRect(cx - tw / 2, box.y0, tw, box.h * 0.36);
    gg.save(); gg.translate(cx, box.y0 + box.h * 0.33); for (const a of [-0.7, -0.35, 0.3, 0.65]) { gg.save(); gg.rotate(a); gg.fillRect(-tw * 0.16, 0, tw * 0.32, -box.h * 0.30); gg.restore(); } gg.restore(); }, C.woodDeep, { lip: 0.5 });
  const leafAt = (x, y, s, col) => { g.save(); g.translate(x, y); g.rotate((rnd() - 0.5) * 1.2); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, s, s * 0.62, 0, 0, 7); g.fill(); g.strokeStyle = P2.rgba(P2.shade(col, 0.35), 0.5); g.lineWidth = box.w * 0.004; g.beginPath(); g.moveTo(-s * 0.8, 0); g.lineTo(s * 0.8, 0); g.stroke(); g.restore(); };
  P.draw(() => { for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.30, x = cx + Math.cos(a) * box.w * r, y = box.y0 + box.h * (0.68 + Math.sin(a) * r * 0.5); leafAt(x, y, box.w * 0.17, P2.shade(leaf, -0.24)); } });
  P.draw(() => { for (let i = 0; i < 21; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.40, x = cx + Math.cos(a) * box.w * r, y = box.y0 + box.h * (0.68 + Math.sin(a) * r * 0.55); leafAt(x, y, box.w * 0.10, [leaf, P2.shade(leaf, 0.20), P2.shade(leaf, -0.22)][i % 3]); } });
  P.draw(() => { for (let i = 0; i < 7; i++) { const x = cx + (rnd() - 0.5) * box.w * 0.66, y = box.y0 + box.h * (0.55 + rnd() * 0.38); g.fillStyle = accent; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * box.w * 0.016, y + Math.sin(t) * box.w * 0.016, box.w * 0.013, 0, 7); g.fill(); } g.fillStyle = C.flowerDeep; g.beginPath(); g.arc(x, y, box.w * 0.010, 0, 7); g.fill(); } });
  P.innerShade(P2.shade(leaf, -0.55), { alpha: 0.32, blurPx: 9 });
};
const bushPaint = (base, withFlowers, flowerCol = C.flower) => (P) => {
  const { box, g } = P;
  P.gradient(P2.shade(base, 0.08), P2.shade(base, -0.14), 0.5); P.felt(0.8);
  P.layer((gg) => { gg.fillStyle = P2.shade(base, 0.16); gg.beginPath(); gg.ellipse((box.x0 + box.x1) / 2, box.y0 + box.h * 0.52, box.w * 0.36, box.h * 0.36, 0, 0, 7); gg.fill(); }, P2.shade(base, 0.16), { lip: 0.8 });
  P.marks('tick', { color: P2.shade(base, -0.42), alpha: 0.4, size: 0.05, angle: 0.4 });
  if (withFlowers) P.draw(() => { for (let i = 0; i < 12; i++) { const x = box.x0 + box.w * (0.14 + rnd() * 0.72), y = box.y0 + box.h * (0.3 + rnd() * 0.55), s = box.w * 0.02; g.fillStyle = i % 3 ? flowerCol : C.cream; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * s, y + Math.sin(t) * s, s * 0.75, 0, 7); g.fill(); } g.fillStyle = C.flowerDeep; g.beginPath(); g.arc(x, y, s * 0.5, 0, 7); g.fill(); } });
  P.innerShade(P2.shade(base, -0.55), { alpha: 0.35, blurPx: 7 });
};
const cloudPaint = (base) => (P) => { const { box } = P; P.gradient(P2.shade(base, 0.10), P2.shade(base, -0.14), 0.5); P.felt(0.85); P.layer((gg) => { gg.fillStyle = P2.shade(base, 0.17); gg.beginPath(); gg.ellipse(box.x0 + box.w * 0.38, box.y0 + box.h * 0.60, box.w * 0.26, box.h * 0.30, 0, 0, 7); gg.fill(); }, P2.shade(base, 0.17), { lip: 0.8 }); P.innerShade(P2.shade(base, -0.5), { alpha: 0.34, blurPx: 8 }); };
const buildCloud = (w, base) => layeredCard([
  { pts: P2.roughen(mound(w, w * 0.39, 8, 0.30), rnd), paint: cloudPaint(P2.shade(base, -0.08)) },
  { pts: P2.roughen(mound(w * 0.79, w * 0.30, 7, 0.26), rnd), paint: cloudPaint(base), z: 0.36 },
], H.cardOpts(0, 0));
// 杆件（天空件/样品件的细立杆，静态卡）
const poleCard = (x, z, h, w = 0.13, col = '#7a6a55') => { const p = makeCard(P2.shape.rect(w, h), { paint: (P) => { P.fill(col); P.innerShade('#4c4132', { alpha: 0.3, blurPx: 3 }); }, paper: H.paper, seed: 71, pxPerUnit: 40 }); p.position.set(x, 0, z); H.scene.add(p); return p; };
// 手工卡组（天空件：无铰链、整组可动）
const skyGroup = (x, z, y) => { const g = new T.Group(); g.position.set(x, y, z); H.scene.add(g); return g; };
const cardIn = (group, pts, paint, { dx = 0, dy = 0, dz = 0, seed = 97, rx = 0, ry = 0, rz = 0 } = {}) => { const m = makeCard(pts, { paint, paper: H.paper, seed, pxPerUnit: 40 }); m.position.set(dx, dy, dz); m.rotation.set(rx, ry, rz); group.add(m); return m; };

// ================= 光源组 =================
// ---- 纸太阳：光芒环 + 日轮分层，可升降（它就是场景里那盏灯） ----
const sunPaint = (deep) => (P) => { const { box } = P; P.gradient(P2.shade(C.sun, 0.10), P2.shade(C.sun, -0.10), 0.5); P.felt(0.7); P.marks('dot', { color: P2.shade(C.sun, deep ? -0.3 : 0.3), alpha: 0.3, size: 0.03, density: 0.5 }); P.innerShade(P2.shade(C.sun, -0.4), { alpha: 0.22, blurPx: 6 }); };
function buildSun(x, z, R = 1.55) {
  const g = skyGroup(x, z, 4.3);
  const star = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r = i % 2 ? R * 0.86 : R * 1.30; star.push([Math.cos(a) * r, Math.sin(a) * r]); }
  cardIn(g, star, sunPaint(false), { seed: 101 });
  cardIn(g, circlePts(R * 0.88), sunPaint(true), { dz: 0.14, seed: 103 });
  const core = cardIn(g, circlePts(R * 0.52), (P) => { P.glow((gc) => { const { box } = P; gc.beginPath(); gc.arc((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, box.w * 0.5, 0, 7); gc.fill(); }); P.fill(C.sun); P.felt(0.5); }, { dz: 0.28, seed: 107 });
  H.glowing(core);
  return g;
}
let sunSolo;
{
  const [x, z] = SPOTS.sun;
  poleCard(x, z - 0.2, 5.6, 0.13, '#8a7355');
  sunSolo = buildSun(x, z, 1.55);
}
// ---- 月亮件：月牙轮廓（双弧）+ 微光面 ----
{
  const [x, z] = SPOTS.moon;
  poleCard(x, z - 0.2, 4.6, 0.13, '#5d6a86');
  const g = skyGroup(x, z, 3.6);
  const pts = [];
  for (let i = 0; i <= 22; i++) { const a = Math.PI * 0.36 + i / 22 * Math.PI * 1.28; pts.push([Math.cos(a) * 1.55, Math.sin(a) * 1.55]); }
  for (let i = 22; i >= 0; i--) { const a = Math.PI * 0.36 + i / 22 * Math.PI * 1.28; pts.push([Math.cos(a) * 1.55 + 0.62, Math.sin(a) * 1.24]); }
  const moonPaint = (P) => { const { box } = P; P.gradient(P2.shade(C.moon, 0.06), P2.shade(C.moon, -0.14), 0.4); P.felt(0.7); P.marks('dot', { color: C.moonDeep, alpha: 0.35, size: 0.045, density: 0.4 }); P.glow((gc) => { gc.beginPath(); gc.ellipse(box.x0 + box.w * 0.34, box.y0 + box.h * 0.62, box.w * 0.10, box.h * 0.07, 0, 0, 7); gc.fill(); }); P.innerShade(P2.shade(C.moonDeep, -0.3), { alpha: 0.25, blurPx: 6 }); };
  const m = cardIn(g, P2.roughen(pts, rnd), moonPaint, { seed: 109 });
  H.glowing(m);
  popup(mound(2.4, 1.0, 6, 0.3), tuftPaint(C.lawnDeep), { x: x + 1.4, z: z + 1.1, sway: 0.4 });
}
// ---- 星星件：三颗星卡（高低错落）+ 光点 ----
{
  const [x, z] = SPOTS.stars;
  const starPts = (R) => { const p = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i / 10 * Math.PI * 2, r = i % 2 ? R * 0.45 : R; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };
  const starPaint = (P) => { P.gradient('#f8efdb', '#e8d9ae', 0.5); P.felt(0.6); P.glow((gc) => { const { box } = P; gc.beginPath(); gc.arc((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, box.w * 0.16, 0, 7); gc.fill(); }); P.innerShade('#c9a86a', { alpha: 0.25, blurPx: 4 }); };
  [[-1.7, 3.1, 0.62], [0.1, 4.3, 0.85], [1.8, 3.5, 0.55]].forEach(([dx, h, R], i) => {
    poleCard(x + dx, z - 0.15, h, 0.09, '#5d6a86');
    const g = skyGroup(x + dx, z, h + R * 0.8);
    const s = cardIn(g, starPts(R), starPaint, { seed: 113 + i * 2 });
    H.glowing(s);
  });
}
// ---- 路灯件：杆 + 灯臂 + 灯头（暖光晕纸层 + 发光灯芯），登记真实灯光池 ----
function buildLamp(x, z, k = 0.66) {
  const g = new T.Group(); g.position.set(x, 0, z); H.scene.add(g);
  const iron = (P) => { P.fill('#4c574f'); P.marks('stripe', { color: '#333d37', alpha: 0.4, size: 0.16 }); P.innerShade('#232a26', { alpha: 0.3, blurPx: 3 }); };
  cardIn(g, P2.shape.rect(0.16, 3.4), iron, { seed: 127 });
  cardIn(g, P2.shape.rect(1.15, 0.15), iron, { dx: -0.45, dy: 3.32, seed: 129 });
  // 暖光晕：灯头后一层暖色圆片（纸层，不是屏幕光斑；小而暖，避免大白盘）
  cardIn(g, circlePts(0.60), (P) => { const { box, g: gg } = P; const gr = gg.createRadialGradient((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, 0, (box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, box.w * 0.5); gr.addColorStop(0, 'rgba(255,186,92,0.95)'); gr.addColorStop(0.62, 'rgba(255,196,110,0.55)'); gr.addColorStop(1, 'rgba(255,205,130,0.18)'); gg.fillStyle = gr; gg.fillRect(box.x0, box.y0, box.w, box.h); }, { dx: -0.95, dy: 3.05, dz: -0.10, seed: 131 });
  const head = cardIn(g, P2.shape.rect(0.62, 0.78), (P) => { const { box } = P; P.fill('#3d4741'); P.layer((gg) => gg.fillRect(box.x0 + box.w * 0.16, box.y0 + box.h * 0.14, box.w * 0.68, box.h * 0.6), '#ffc45a', { lip: 0.5 }); P.glow((gc) => gc.fillRect(box.x0 + box.w * 0.16, box.y0 + box.h * 0.14, box.w * 0.68, box.h * 0.6)); P.draw((gg) => { gg.fillStyle = '#2c332e'; gg.fillRect(box.x0, box.y1 - box.h * 0.12, box.w, box.h * 0.12); }); P.innerShade('#14181a', { alpha: 0.3, blurPx: 4 }); }, { dx: -0.95, dy: 2.72, dz: 0.02, seed: 133 });
  H.glowing(head);
  H.lamp(x - 0.95, 3.05, z + 0.3, k, 9);
  return g;
}
{
  const [x, z] = SPOTS.lamp;
  buildLamp(x, z, 0.66);
  popup(mound(2.2, 0.9, 6, 0.3), tuftPaint(C.lawn), { x: x - 1.6, z: z + 1.0, sway: 0.4 });
}
// ---- 飘浮音符件（歌词音阶哼唱段：五枚音符拾级而上） ----
{
  const [x, z] = SPOTS.notes;
  const noteOutline = P2.shape.fromDrawing((g) => {
    g.beginPath(); g.ellipse(0, 0.26, 0.34, 0.25, -0.35, 0, 7); g.fill();
    g.fillRect(0.24, 0.26, 0.11, 1.15);
    g.beginPath(); g.moveTo(0.24, 1.41); g.quadraticCurveTo(0.85, 1.28, 0.78, 0.82); g.quadraticCurveTo(0.55, 1.02, 0.35, 1.02); g.lineTo(0.35, 1.41); g.closePath(); g.fill();
  }, { w: 1.9, h: 1.9, name: 'note' });
  const notePaint = (P) => { P.gradient(P2.shade(C.ink, 0.14), P2.shade(C.ink, -0.1), 0.4); P.felt(0.6); P.innerShade('#14100c', { alpha: 0.3, blurPx: 4 }); };
  [[-2.2, 2.2, 0.85], [-1.1, 2.9, 0.95], [0, 3.6, 1.05], [1.1, 3.3, 0.95], [2.2, 4.2, 1.1]].forEach(([dx, h, s], i) => {
    poleCard(x + dx, z - 0.15, h, 0.07, '#8a7a5c');
    const g = skyGroup(x + dx, z, h);
    const n = cardIn(g, noteOutline, notePaint, { seed: 137 + i * 2 });
    n.scale.setScalar(s);
  });
  popup(mound(2.6, 1.1, 6, 0.3), tuftPaint(C.lawn), { x: x - 1.8, z: z + 1.2, sway: 0.4 });
}

// ================= 教学楼（真学校：3 层成排教室窗 + 楼层分层 + 楼顶钟塔） =================
const roofPaint = (P) => {
  const { box } = P;
  P.gradient(P2.shade(C.roof, 0.08), P2.shade(C.roof, -0.10), 0.5); P.felt(0.8);
  P.marks('scallop', { color: P2.shade(C.roofDeep, -0.15), alpha: 0.6, size: 0.085 });
  P.marks('dot', { color: P2.shade(C.roof, 0.3), alpha: 0.3, size: 0.03, density: 0.4 });
  P.innerShade(P2.shade(C.roof, -0.55), { alpha: 0.3, blurPx: 8 });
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
const schoolFront = (seedLit) => (P) => {
  const { box } = P;
  P.gradient(P2.shade(C.brick, 0.07), P2.shade(C.brick, -0.09), 0.5); P.felt(0.9);
  P.marks('brick', { color: P2.shade(C.brickDeep, -0.2), alpha: 0.42, size: 0.05 });
  P.layer((gg) => gg.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.07 + 1), P2.shade(C.brick, -0.24), { lip: 0.8 });
  for (const fy of [0.375, 0.695]) P.layer((gg) => gg.fillRect(box.x0 - 1, box.y0 + box.h * fy, box.w + 2, box.h * 0.032), P2.shade(C.brick, 0.22), { lip: 0.6 });
  const ww = box.w * 0.105, wh = box.h * 0.185;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    if (r === 0 && c === 2) continue;
    const x = box.x0 + box.w * (0.115 + c * 0.185), y = box.y0 + box.h * (0.135 + r * 0.315);
    paneDraw(P, x, y, ww, wh, (r * 5 + c + seedLit) % 6 === 2);
  }
  const cx = (box.x0 + box.x1) / 2, dw = box.w * 0.115, dh = box.h * 0.27;
  P.layer((gg) => gg.fillRect(cx - dw * 0.85, box.y0, dw * 1.7, box.h * 0.028), C.stone, { lip: 0.6 });
  P.layer((gg) => gg.fillRect(cx - dw / 2, box.y0 + box.h * 0.028, dw, dh), C.woodDeep, { lip: 0.8 });
  P.draw((gg) => { gg.fillStyle = P2.shade(C.woodDeep, -0.25); gg.fillRect(cx - box.w * 0.004, box.y0 + box.h * 0.028, box.w * 0.008, dh); gg.fillStyle = C.cream; for (const sx of [-1, 1]) { gg.beginPath(); gg.arc(cx + sx * dw * 0.26, box.y0 + box.h * 0.16, box.w * 0.007, 0, 7); gg.fill(); } });
  P.layer((gg) => gg.fillRect(cx - dw * 0.75, box.y0 + dh + box.h * 0.045, dw * 1.5, box.h * 0.035), C.roof, { lip: 0.6 });
  P.layer((gg) => { gg.fillStyle = C.cream; gg.fillRect(cx - box.w * 0.11, box.y0 + box.h * 0.315, box.w * 0.22, box.h * 0.05); gg.strokeStyle = C.roof; gg.lineWidth = box.w * 0.006; gg.strokeRect(cx - box.w * 0.11, box.y0 + box.h * 0.315, box.w * 0.22, box.h * 0.05); }, C.cream, { lip: 0.6 });
  P.innerShade(P2.shade(C.brick, -0.55), { alpha: 0.3, blurPx: 9 });
};
const schoolGable = (P) => {
  const { box } = P;
  P.gradient(P2.shade(C.brick, 0.05), P2.shade(C.brick, -0.10), 0.5); P.felt(0.9);
  P.marks('brick', { color: P2.shade(C.brickDeep, -0.2), alpha: 0.42, size: 0.05 });
  P.layer((gg) => gg.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.07 + 1), P2.shade(C.brick, -0.24), { lip: 0.8 });
  const ww = box.w * 0.2, wh = box.h * 0.185;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) paneDraw(P, box.x0 + box.w * (0.18 + c * 0.42), box.y0 + box.h * (0.135 + r * 0.315), ww, wh, r === 1 && c === 0);
  P.innerShade(P2.shade(C.brick, -0.55), { alpha: 0.3, blurPx: 9 });
};
function buildSchool(x, z, seed) {
  const node = boxFold({ w: 11, d: 6.5, wallH: 6.4, roofH: 1.5, paper: H.paper, seed, print: H.cardOpts(x, z),
    paints: { front: schoolFront(seed % 3), gable: schoolGable, roof: roofPaint } });
  const h = popup(null, null, { node, height: 7.9, x, z, yaw: 0.0 });
  H.glowing(h.group);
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
  H.glowing(th.group);
  return h;
}
{ const [x, z] = SPOTS.school; buildSchool(x, z, 71); }

// ================= 纸树（slotted full cross，主平面偏相机 ~24°） =================
function buildTree(x, z) {
  const outline = [[-0.5, 0], [0.5, 0], [0.5, 2.6]];
  for (let i = 0; i <= 30; i++) { const a = -0.32 + i / 30 * (Math.PI + 0.64), r = 2.55 * (1 + 0.07 * Math.sin(a * 7 + 1)); outline.push([Math.cos(a) * r, 5.0 + Math.sin(a) * r * 0.92]); }
  outline.push([-0.5, 2.6]);
  const h = popup(P2.roughen(outline, rnd), treePaint(C.leaf, C.flower), { x, z, cross: true, sway: 0.5 });
  popup(mound(3.2, 1.6, 6, 0.3), tuftPaint(C.lawnDeep), { x: x + 1.8, z: z + 1.2, sway: 0.4 });
  return h;
}
{ const [x, z] = SPOTS.tree; buildTree(x, z); }

// ================= 校门（组合型：prism 立柱 ×2 + 横梁卡 + 门牌卡） =================
{
  const [x, z] = SPOTS.gate;
  const postPaint = (P) => { P.gradient(P2.shade(C.stone, 0.06), P2.shade(C.stone, -0.12), 0.5); P.felt(0.9); P.marks('brick', { color: '#8a7a5c', alpha: 0.5, size: 0.07 }); P.innerShade('#5d4f38', { alpha: 0.3, blurPx: 6 }); };
  for (const dx of [-3.4, 3.4]) {
    const post = prismFold(P2.shape.ngon(4, 0.62), { h: 3.6, roof: 'pyramid', roofH: 0.8, center: true, paper: H.paper, seed: dx < 0 ? 31 : 37, print: H.cardOpts(x + dx, z), paints: { wall: postPaint, roof: roofPaint } });
    popup(null, null, { node: post, height: 4.4, x: x + dx, z });
  }
  const beamPaint = (P) => { const { box } = P; P.fill(C.wood); P.marks('stripe', { color: P2.shade(C.wood, -0.35), alpha: 0.45, size: 0.1 }); P.draw((gg) => { gg.fillStyle = P2.shade(C.wood, 0.25); gg.fillRect(box.x0, box.y1 - box.h * 0.16, box.w, box.h * 0.16); }); P.innerShade(P2.shade(C.wood, -0.5), { alpha: 0.3, blurPx: 5 }); };
  const beam = makeCard(P2.shape.rect(7.6, 0.55), { paint: beamPaint, paper: H.paper, seed: 41, pxPerUnit: 40 });
  beam.position.set(x, 3.62, z); H.scene.add(beam);
  const boardPaint = (P) => { const { box, g } = P; P.fill(C.cream); P.draw((gg) => { gg.strokeStyle = C.roof; gg.lineWidth = box.w * 0.022; gg.strokeRect(box.x0 + box.w * 0.05, box.y0 + box.h * 0.08, box.w * 0.9, box.h * 0.84); gg.fillStyle = C.flower; for (const sx of [-1, 1]) { const bx = (box.x0 + box.x1) / 2 + sx * box.w * 0.32, by = (box.y0 + box.y1) / 2; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; gg.beginPath(); gg.arc(bx + Math.cos(t) * box.w * 0.021, by + Math.sin(t) * box.w * 0.021, box.w * 0.017, 0, 7); gg.fill(); } } }); P.innerShade('#c9b890', { alpha: 0.2, blurPx: 5 }); };
  const board = makeCard(P2.shape.rect(2.6, 1.0), { paint: boardPaint, paper: H.paper, seed: 43, pxPerUnit: 40 });
  board.position.set(x, 2.35, z + 0.1); H.scene.add(board);
}

// ================= 秋千（修正版：A 架沿 x 展开、正向机位、座板朝镜头摆动） =================
let swingPivot = null;
{
  const [x, z] = SPOTS.swing;
  const framePaint = (P) => { P.fill(C.wood); P.marks('stripe', { color: P2.shade(C.wood, -0.35), alpha: 0.4, size: 0.09 }); P.innerShade(P2.shade(C.wood, -0.5), { alpha: 0.3, blurPx: 5 }); };
  const aOutline = [[-1.5, 0], [1.5, 0], [0, 3.0]];
  const aHole = [[-0.52, 0.18], [0.52, 0.18], [0, 2.15]];
  for (const dx of [-1.9, 1.9]) popup(aOutline, framePaint, { x: x + dx, z, holes: [aHole], order: 30 });
  const beamTop = makeCard(P2.shape.rect(4.4, 0.55), { paint: framePaint, paper: H.paper, seed: 55, pxPerUnit: 40 });
  beamTop.rotation.x = -Math.PI / 2 + 0.06; beamTop.position.set(x, 3.02, z); H.scene.add(beamTop);
  swingPivot = new T.Group(); swingPivot.position.set(x, 3.0, z); H.scene.add(swingPivot);
  const chainPaint = (P) => { const { box, g } = P; P.fill('#5d5148'); P.draw((gg) => { gg.fillStyle = '#8d8175'; for (let y = box.y0 + box.h * 0.04; y < box.y1 - box.h * 0.05; y += box.h / 7) gg.fillRect(box.x0 + box.w * 0.12, y, box.w * 0.76, box.h * 0.045); }); };
  for (const dx of [-0.8, 0.8]) { const ch = makeCard(P2.shape.rect(0.09, 2.05), { paint: chainPaint, paper: H.paper, seed: 57, pxPerUnit: 40 }); ch.position.set(dx, -2.05, 0); swingPivot.add(ch); }
  const seatPaint = (P) => { P.fill(P2.shade(C.wood, 0.12)); P.marks('stripe', { color: P2.shade(C.wood, -0.3), alpha: 0.45, size: 0.12 }); P.innerShade(P2.shade(C.wood, -0.5), { alpha: 0.3, blurPx: 4 }); };
  const seat = makeCard(P2.shape.rect(1.9, 0.55), { paint: seatPaint, paper: H.paper, seed: 59, pxPerUnit: 40 });
  seat.rotation.x = Math.PI / 2; seat.position.set(0, -2.12, -0.28); swingPivot.add(seat);
  popup(mound(2.6, 1.1, 6, 0.3), tuftPaint(C.lawn), { x: x - 2.6, z: z + 0.9, sway: 0.4 });
  popup(mound(2.2, 0.9, 6, 0.3), tuftPaint(C.lawn), { x: x + 2.7, z: z + 0.9, sway: 0.4 });
}

// ================= 教室的窗（layered：墙卡 + 窗框层 + 发光窗格 + 窗帘层 + 窗台花） =================
{
  const [x, z] = SPOTS.window;
  const wallPaint = (P) => { const { box } = P; P.gradient(P2.shade(C.brick, 0.07), P2.shade(C.brick, -0.09), 0.5); P.felt(0.9); P.marks('brick', { color: P2.shade(C.brickDeep, -0.2), alpha: 0.5, size: 0.055 }); P.layer((gg) => gg.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.09 + 1), P2.shade(C.brick, -0.22), { lip: 0.8 }); P.innerShade(P2.shade(C.brick, -0.55), { alpha: 0.3, blurPx: 9 }); };
  popup(P2.shape.rect(6.2, 4.8), wallPaint, { x, z, order: 20 });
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
}

// ================= 小黄花（facing card） =================
{
  const [x, z] = SPOTS.flower;
  const flowerPaint = (P) => {
    const { box, g } = P, cx = (box.x0 + box.x1) / 2;
    P.draw((gg) => { gg.strokeStyle = C.leafDeep; gg.lineWidth = box.w * 0.055; gg.lineCap = 'round'; gg.beginPath(); gg.moveTo(cx, box.y0); gg.quadraticCurveTo(cx - box.w * 0.06, box.y0 + box.h * 0.3, cx, box.y0 + box.h * 0.52); gg.stroke();
      gg.fillStyle = C.leaf; for (const s of [-1, 1]) { gg.save(); gg.translate(cx, box.y0 + box.h * 0.26); gg.rotate(s * 0.7); gg.beginPath(); gg.ellipse(s * box.w * 0.13, 0, box.w * 0.15, box.w * 0.06, 0, 0, 7); gg.fill(); gg.restore(); } });
    P.layer((gg) => { const hy = box.y0 + box.h * 0.74, hr = box.w * 0.30; for (let q = 0; q < 6; q++) { const t = q / 6 * 6.283; gg.save(); gg.translate(cx + Math.cos(t) * hr * 0.62, hy + Math.sin(t) * hr * 0.62); gg.rotate(t); gg.fillStyle = C.flower; gg.beginPath(); gg.ellipse(0, 0, hr * 0.52, hr * 0.30, 0, 0, 7); gg.fill(); gg.restore(); } }, C.flower, { lip: 0.9 });
    P.layer((gg) => { gg.fillStyle = C.flowerDeep; gg.beginPath(); gg.arc(cx, box.y0 + box.h * 0.74, box.w * 0.115, 0, 7); gg.fill(); gg.fillStyle = P2.shade(C.flowerDeep, -0.3); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = rnd() * box.w * 0.08; gg.beginPath(); gg.arc(cx + Math.cos(a) * r, box.y0 + box.h * 0.74 + Math.sin(a) * r, box.w * 0.016, 0, 7); gg.fill(); } }, C.flowerDeep, { lip: 0.7 });
    P.innerShade(P2.shade(C.leaf, -0.5), { alpha: 0.22, blurPx: 6 });
  };
  const outline = [[-0.16, 0], [0.16, 0], [0.10, 1.5], [0.95, 1.86], [0.98, 2.5], [0.55, 2.86], [0.30, 3.3], [-0.30, 3.3], [-0.55, 2.86], [-0.98, 2.5], [-0.95, 1.86], [-0.10, 1.5]];
  popup(outline, flowerPaint, { x, z, sway: 0.8 });
  popup(mound(2.2, 0.9, 6, 0.3), tuftPaint(C.lawn), { x: x + 1.2, z: z + 0.7, sway: 0.5 });
  popup(mound(1.7, 0.7, 5, 0.3), bushPaint(C.lawnDeep, true), { x: x - 1.5, z: z + 0.9, sway: 0.5 });
}

// ================= 车棚（built：立柱 + 斜顶 + 自行车卡） =================
const bikePaint = (P) => { const { box } = P; P.draw((gg) => { gg.strokeStyle = '#a83c2e'; gg.lineWidth = box.w * 0.013; gg.lineCap = 'round';
  const wy = box.y0 + box.h * 0.30, r = box.h * 0.28, x1 = box.x0 + box.w * 0.24, x2 = box.x0 + box.w * 0.76, xm = box.x0 + box.w * 0.47, ym = box.y0 + box.h * 0.52;
  gg.beginPath(); gg.arc(x1, wy, r, 0, 7); gg.stroke(); gg.beginPath(); gg.arc(x2, wy, r, 0, 7); gg.stroke();
  gg.beginPath(); gg.moveTo(x1, wy); gg.lineTo(xm, ym); gg.lineTo(x2, wy); gg.moveTo(xm, ym); gg.lineTo(box.x0 + box.w * 0.66, box.y0 + box.h * 0.60); gg.lineTo(x2, wy); gg.moveTo(box.x0 + box.w * 0.66, box.y0 + box.h * 0.60); gg.lineTo(box.x0 + box.w * 0.70, box.y0 + box.h * 0.68); gg.moveTo(xm, ym); gg.lineTo(box.x0 + box.w * 0.42, box.y0 + box.h * 0.66); gg.stroke();
  gg.fillStyle = C.ink; gg.fillRect(box.x0 + box.w * 0.36, box.y0 + box.h * 0.66, box.w * 0.12, box.h * 0.035); }); P.innerShade('#5d5148', { alpha: 0.2, blurPx: 4 }); };
{
  const [x, z] = SPOTS.shed;
  const postPaint = (P) => { P.fill('#6d7a72'); P.marks('stripe', { color: '#4c574f', alpha: 0.4, size: 0.14 }); P.innerShade('#39423c', { alpha: 0.3, blurPx: 4 }); };
  for (const dx of [-3.1, 3.1]) for (const dz of [-1.3, 1.3]) popup(P2.shape.rect(0.22, 2.6), postPaint, { x: x + dx, z: z + dz, yaw: 0.2, order: 22 });
  const roofP = (P) => { P.gradient(P2.shade('#7d8b84', 0.10), P2.shade('#7d8b84', -0.14), 0.4); P.felt(0.7); P.marks('stripe', { color: '#5a6860', alpha: 0.5, size: 0.055 }); P.innerShade('#46524b', { alpha: 0.3, blurPx: 6 }); };
  const roofCard = makeCard(P2.shape.rect(7.6, 3.6), { paint: roofP, paper: H.paper, seed: 67, pxPerUnit: 40 });
  roofCard.rotation.x = -Math.PI / 2 + 0.20; roofCard.position.set(x, 2.78, z); H.scene.add(roofCard);
  popup(P2.shape.rect(3.4, 2.0), bikePaint, { x: x - 0.6, z: z + 0.2, order: 24 });
  popup(mound(2.4, 1.0, 6, 0.3), tuftPaint(C.lawn), { x: x + 3.4, z: z + 1.6, sway: 0.4 });
}

// ================= 远山层（layered stack of sails） =================
{
  const [x, z] = SPOTS.mountains;
  const cols = [C.mtnFar, C.mtnMid, P2.shade(C.mtnNear, 0.06), C.mtnNear];
  const layers = cols.map((col, k) => ({ pts: P2.roughen(peak(13.5 - k * 1.1, 6.4 - k * 0.9, 0.10 + k * 0.05), rnd), paint: (P) => {
    P.gradient(P2.shade(col, 0.09), P2.shade(col, -0.10), 0.45); P.felt(0.8);
    P.layer((gg) => { const { box } = P; gg.fillStyle = P2.rgba(C.cream, 0.85); gg.beginPath(); gg.moveTo(box.x0 + box.w * 0.40, box.y1); gg.lineTo(box.x0 + box.w * 0.47, box.y1 - box.h * 0.16); gg.lineTo(box.x0 + box.w * 0.52, box.y1 - box.h * 0.05); gg.lineTo(box.x0 + box.w * 0.58, box.y1 - box.h * 0.15); gg.lineTo(box.x0 + box.w * 0.63, box.y1); gg.closePath(); gg.fill(); }, C.cream, { lip: 0.5 });
    P.marks('tick', { color: P2.shade(col, -0.4), alpha: 0.35, size: 0.045, angle: 0.5 });
    P.innerShade(P2.shade(col, -0.5), { alpha: 0.28, blurPx: 8 });
  }, d: k * 0.85 }));
  H.stack(x, z, layers, {});
  popup(mound(3.0, 1.3, 6, 0.3), tuftPaint(C.lawn), { x: x - 4.6, z: z + 2.2, sway: 0.4 });
}

// ================= 草丛花丛 =================
{
  const [x, z] = SPOTS.bush;
  const node = layeredCard([
    { pts: P2.roughen(mound(5.6, 2.3, 7, 0.2), rnd), paint: bushPaint(P2.shade(C.leaf, -0.08), false) },
    { pts: P2.roughen(mound(4.2, 1.7, 6, 0.16), rnd), paint: bushPaint(P2.shade(C.leaf, 0.08), true), z: 0.38 },
  ], H.cardOpts(x, z));
  popup(null, null, { node, height: 2.3, x, z, sway: 0.5 });
  popup(mound(2.6, 1.5, 7, 0.34), tuftPaint(C.lawn), { x: x - 2.6, z: z + 1.0, sway: 0.6 });
  popup(mound(2.2, 1.2, 6, 0.34), tuftPaint(P2.shade(C.lawn, -0.08)), { x: x + 2.7, z: z + 1.1, sway: 0.6 });
}

// ================= 放晴太阳/虹 =================
{
  const [x, z] = SPOTS.sunbow;
  const pts = [];
  const R1 = 4.7, R2 = 3.35;
  for (let i = 0; i <= 24; i++) { const a = Math.PI - i / 24 * Math.PI; pts.push([Math.cos(a) * R1, Math.sin(a) * R1]); }
  pts.push([R2, 0]);
  for (let i = 24; i >= 0; i--) { const a = Math.PI - i / 24 * Math.PI; pts.push([Math.cos(a) * R2, Math.sin(a) * R2]); }
  pts.push([-R1, 0]);
  const bowPaint = (P) => {
    const { box, g } = P;
    P.draw((gg) => { const ccx = box.x0 + box.w / 2, base = box.y0 + box.h * 0.02; const rr = [0.485, 0.456, 0.428, 0.399, 0.370]; RAINBOW.forEach((col, i) => { gg.strokeStyle = P2.rgba(col, 0.92); gg.lineWidth = box.w * 0.030; gg.beginPath(); gg.arc(ccx, base, box.w * rr[i], Math.PI, 0, true); gg.stroke(); });
      gg.fillStyle = C.sun; gg.beginPath(); gg.arc(box.x0 + box.w * 0.174, box.y0 + box.h * 0.547, box.w * 0.080, 0, 7); gg.fill();
      gg.strokeStyle = P2.shade(C.sun, -0.25); gg.lineWidth = box.w * 0.006; for (let q = 0; q < 8; q++) { const t = q / 8 * 6.283, sx = box.x0 + box.w * 0.174, sy = box.y0 + box.h * 0.547; gg.beginPath(); gg.moveTo(sx + Math.cos(t) * box.w * 0.10, sy + Math.sin(t) * box.w * 0.10); gg.lineTo(sx + Math.cos(t) * box.w * 0.125, sy + Math.sin(t) * box.w * 0.125); gg.stroke(); } });
    P.felt(0.7);
    P.innerShade('#8a6a44', { alpha: 0.16, blurPx: 7 });
  };
  popup(P2.roughen(pts, rnd), bowPaint, { x, z, sway: 0.25 });
  const footCloud = (P) => { P.gradient('#f8efdb', '#e8dcc2', 0.5); P.felt(0.85); P.innerShade('#c9b890', { alpha: 0.25, blurPx: 6 }); };
  popup(mound(2.6, 1.1, 7, 0.3), footCloud, { x: x - 4.1, z: z + 0.5, sway: 0.3 });
  popup(mound(2.6, 1.1, 7, 0.3), footCloud, { x: x + 4.1, z: z + 0.5, sway: 0.3 });
}

// ================= 地面片（prism 扁台 + 盖面印刷） =================
const groundLidPaint = (P) => {
  const { box, g } = P;
  P.gradient(P2.shade(C.lawn, 0.06), P2.shade(C.lawn, -0.10), 0.5); P.felt(0.85);
  P.draw((gg) => {
    gg.strokeStyle = C.roof; gg.lineWidth = box.h * 0.085; gg.beginPath(); gg.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.52, box.w * 0.36, 0, 7); gg.stroke();
    gg.strokeStyle = P2.rgba(C.cream, 0.9); gg.lineWidth = box.w * 0.006; gg.beginPath(); gg.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.52, box.w * 0.36 - box.h * 0.048, 0, 7); gg.stroke(); gg.beginPath(); gg.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.52, box.w * 0.36 + box.h * 0.048, 0, 7); gg.stroke();
    gg.strokeStyle = P2.rgba('#e8d9b0', 0.95); gg.lineWidth = box.h * 0.075; gg.beginPath(); gg.moveTo(box.x0 + box.w * 0.06, box.y0 + box.h * 0.94); gg.quadraticCurveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.70, box.x0 + box.w * 0.94, box.y0 + box.h * 0.90); gg.stroke();
    for (let i = 0; i < 26; i++) { const fx = box.x0 + rnd() * box.w, fy = box.y0 + rnd() * box.h; if (Math.hypot(fx - (box.x0 + box.w * 0.5), fy - (box.y0 + box.h * 0.52)) < box.w * 0.40 && Math.hypot(fx - (box.x0 + box.w * 0.5), fy - (box.y0 + box.h * 0.52)) > box.w * 0.20) continue; gg.fillStyle = i % 3 ? C.flower : C.cream; gg.beginPath(); gg.arc(fx, fy, box.w * 0.007, 0, 7); gg.fill(); }
    gg.strokeStyle = P2.rgba(P2.shade(C.lawn, -0.4), 0.5); gg.lineWidth = box.w * 0.005; for (let i = 0; i < 60; i++) { const fx = box.x0 + rnd() * box.w, fy = box.y0 + rnd() * box.h; gg.beginPath(); gg.moveTo(fx, fy); gg.lineTo(fx + box.w * 0.006, fy - box.h * 0.012); gg.stroke(); }
  });
  P.innerShade(P2.shade(C.lawn, -0.5), { alpha: 0.22, blurPx: 8 });
};
const groundSidePaint = (P) => { P.fill('#e9dfc6'); P.marks('dot', { color: '#cbbd9c', alpha: 0.4, size: 0.04, density: 0.5 }); P.innerShade('#b3a37f', { alpha: 0.25, blurPx: 5 }); };
function buildGroundSlab(x, z, w, d, seed) {
  const slab = prismFold(P2.shape.rect(w, d), { h: 0.3, roof: 'flat', center: true, paper: H.paper, seed, print: H.cardOpts(x, z), paints: { wall: groundSidePaint, roof: groundLidPaint } });
  return popup(null, null, { node: slab, height: 0.3, x, z });
}
{
  const [x, z] = SPOTS.ground;
  buildGroundSlab(x, z, 9.2, 6.4, 83);
  popup(mound(1.8, 0.9, 6, 0.32), tuftPaint(C.lawn), { x: x - 2.8, z: z + 1.4, sway: 0.5 });
  popup(mound(1.5, 0.7, 5, 0.32), bushPaint(C.lawnDeep, true), { x: x + 3.0, z: z + 1.2, sway: 0.5 });
}

// ================= 课桌件（教室段：桌面 + 侧板 + 书摞 + 铅笔） =================
{
  const [x, z] = SPOTS.desk;
  const woodPaint = (P) => { P.fill(P2.shade(C.wood, 0.16)); P.marks('stripe', { color: P2.shade(C.wood, -0.3), alpha: 0.4, size: 0.07 }); P.innerShade(P2.shade(C.wood, -0.5), { alpha: 0.28, blurPx: 5 }); };
  for (const dx of [-1.55, 1.55]) popup(P2.shape.rect(1.9, 1.5), woodPaint, { x: x + dx, z, yaw: Math.PI / 2, order: 22 });
  popup(P2.shape.rect(3.3, 1.5), woodPaint, { x, z: z - 0.95, order: 21 }).group.position.y = 0;
  const top = makeCard(P2.shape.rect(3.9, 2.3), { paint: woodPaint, paper: H.paper, seed: 139, pxPerUnit: 40 });
  top.rotation.x = -Math.PI / 2; top.position.set(x, 1.52, z); H.scene.add(top);
  const bookPaint = (col) => (P) => { const { box } = P; P.fill(col); P.draw((gg) => { gg.fillStyle = C.cream; gg.fillRect(box.x0 + box.w * 0.06, box.y0 + box.h * 0.12, box.w * 0.88, box.h * 0.76); gg.fillStyle = P2.shade(col, -0.25); gg.fillRect(box.x0, box.y0, box.w * 0.10, box.h); }); P.innerShade(P2.shade(col, -0.5), { alpha: 0.3, blurPx: 3 }); };
  const b1 = makeCard(P2.shape.rect(1.05, 0.75), { paint: bookPaint(C.roof), paper: H.paper, seed: 141, pxPerUnit: 40 });
  b1.rotation.x = -Math.PI / 2; b1.rotation.z = 0.15; b1.position.set(x - 0.9, 1.56, z - 0.3); H.scene.add(b1);
  const b2 = makeCard(P2.shape.rect(0.9, 0.62), { paint: bookPaint('#5e8f86'), paper: H.paper, seed: 143, pxPerUnit: 40 });
  b2.rotation.x = -Math.PI / 2; b2.rotation.z = -0.1; b2.position.set(x - 0.88, 1.72, z - 0.28); H.scene.add(b2);
  const pencil = makeCard(P2.shape.rect(1.1, 0.13), { paint: (P) => { P.fill(C.flower); P.innerShade(P2.shade(C.flower, -0.4), { alpha: 0.3, blurPx: 2 }); }, paper: H.paper, seed: 145, pxPerUnit: 40 });
  pencil.rotation.x = -Math.PI / 2; pencil.rotation.z = 0.35; pencil.position.set(x + 0.55, 1.56, z - 0.15); H.scene.add(pencil);
  popup(mound(2.0, 0.8, 6, 0.3), tuftPaint(C.lawn), { x: x + 2.6, z: z + 1.2, sway: 0.4 });
}

// ================= 校园件 =================
// ---- 旗杆＋旗（旗面飘动） ----
let flagGroup = null;
{
  const [x, z] = SPOTS.flag;
  poleCard(x, z, 7.2, 0.11, '#8d9299');
  const finial = makeCard(circlePts(0.16), { paint: (P) => { P.fill(C.sun); P.felt(0.5); }, paper: H.paper, seed: 147, pxPerUnit: 40 });
  finial.position.set(x, 7.28, z); H.scene.add(finial);
  flagGroup = skyGroup(x + 0.06, z, 5.9);
  const wave = []; for (let i = 0; i <= 8; i++) wave.push([i / 8 * 2.3, 1.25 + 0.07 * Math.sin(i / 8 * Math.PI * 1.6)]);
  for (let i = 8; i >= 0; i--) wave.push([i / 8 * 2.3, 0.10 + 0.06 * Math.sin(i / 8 * Math.PI * 1.6 + 0.5)]);
  const flagPaint = (P) => { const { box, g } = P; P.gradient(P2.shade(C.roof, 0.10), P2.shade(C.roof, -0.12), 0.5); P.felt(0.7);
    P.draw((gg) => { gg.fillStyle = C.cream; gg.beginPath(); gg.arc(box.x0 + box.w * 0.30, box.y0 + box.h * 0.55, box.w * 0.11, 0, 7); gg.fill(); gg.fillStyle = C.flower; const fx = box.x0 + box.w * 0.30, fy = box.y0 + box.h * 0.55; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; gg.beginPath(); gg.arc(fx + Math.cos(t) * box.w * 0.045, fy + Math.sin(t) * box.w * 0.045, box.w * 0.032, 0, 7); gg.fill(); } gg.fillStyle = C.flowerDeep; gg.beginPath(); gg.arc(fx, fy, box.w * 0.026, 0, 7); gg.fill(); });
    P.innerShade(P2.shade(C.roof, -0.5), { alpha: 0.28, blurPx: 5 }); };
  cardIn(flagGroup, wave, flagPaint, { seed: 149 });
  popup(mound(2.4, 1.0, 6, 0.3), tuftPaint(C.lawn), { x: x + 1.6, z: z + 1.1, sway: 0.4 });
}
// ---- 篮球架 ----
{
  const [x, z] = SPOTS.hoop;
  const iron = (P) => { P.fill('#5a6860'); P.marks('stripe', { color: '#42514a', alpha: 0.4, size: 0.15 }); P.innerShade('#2e3833', { alpha: 0.3, blurPx: 3 }); };
  poleCard(x, z - 0.5, 3.9, 0.18, '#5a6860');
  const arm = makeCard(P2.shape.rect(1.3, 0.16), { paint: iron, paper: H.paper, seed: 151, pxPerUnit: 40 });
  arm.rotation.x = -Math.PI / 2; arm.position.set(x, 3.82, z - 0.5); H.scene.add(arm);
  const boardPaint = (P) => { const { box } = P; P.fill(C.cream); P.felt(0.7); P.draw((gg) => { gg.strokeStyle = C.roof; gg.lineWidth = box.w * 0.035; gg.strokeRect(box.x0 + box.w * 0.05, box.y0 + box.h * 0.06, box.w * 0.9, box.h * 0.88); gg.lineWidth = box.w * 0.028; gg.strokeRect(box.x0 + box.w * 0.36, box.y0 + box.h * 0.16, box.w * 0.28, box.h * 0.34); }); P.innerShade('#c9b890', { alpha: 0.25, blurPx: 5 }); };
  popup(P2.shape.rect(2.3, 1.55), boardPaint, { x, z: z + 0.15, order: 24 }).group.position.y = 3.15;
  const rimPts = circlePts(0.44, 22), rimHole = circlePts(0.335, 22);
  const rim = makeCard(rimPts, { paint: (P) => { P.fill('#a83c2e'); P.felt(0.5); P.innerShade('#6e2318', { alpha: 0.3, blurPx: 3 }); }, paper: H.paper, seed: 153, pxPerUnit: 40 });
  // 带孔圆环需走 popup 的 holes 机制才有真孔；此处用 popup 重建
  H.scene.remove(rim);
  const rimH = popup(rimPts, (P) => { P.fill('#a83c2e'); P.felt(0.5); P.innerShade('#6e2318', { alpha: 0.3, blurPx: 3 }); }, { x, z: z + 0.62, holes: [rimHole], order: 26 });
  rimH.group.position.y = 3.02; rimH.group.rotation.x = Math.PI / 2 - 0.12;
  const netPaint = (P) => { const { box } = P; P.draw((gg) => { gg.strokeStyle = P2.rgba('#e8e2d2', 0.95); gg.lineWidth = box.w * 0.045; for (let i = 0; i < 5; i++) { gg.beginPath(); gg.moveTo(box.x0 + box.w * (0.08 + i * 0.21), box.y1); gg.lineTo(box.x0 + box.w * (0.2 + i * 0.15), box.y0); gg.stroke(); } for (let i = 0; i < 5; i++) { gg.beginPath(); gg.moveTo(box.x0 + box.w * (0.08 + i * 0.21), box.y1); gg.lineTo(box.x0 + box.w * (i * 0.15), box.y0); gg.stroke(); } }); P.innerShade('#8a8272', { alpha: 0.2, blurPx: 3 }); };
  popup([[-0.30, 0], [0.30, 0], [0.42, 0.62], [-0.42, 0.62]], netPaint, { x, z: z + 0.62, order: 25 }).group.position.y = 2.40;
  popup(mound(2.2, 0.9, 6, 0.3), tuftPaint(C.lawn), { x: x - 1.9, z: z + 1.2, sway: 0.4 });
}
// ---- 双杠 ----
{
  const [x, z] = SPOTS.bars;
  const iron = (P) => { P.fill('#7d8b84'); P.marks('stripe', { color: '#5a6860', alpha: 0.45, size: 0.13 }); P.innerShade('#46524b', { alpha: 0.3, blurPx: 3 }); };
  for (const dz of [-0.55, 0.55]) {
    const hgt = dz < 0 ? 1.65 : 1.95;
    for (const dx of [-1.5, 1.5]) popup(P2.shape.rect(0.13, hgt), iron, { x: x + dx, z: z + dz, order: 22 });
    const bar = makeCard(P2.shape.rect(3.6, 0.15), { paint: iron, paper: H.paper, seed: 155, pxPerUnit: 40 });
    bar.rotation.x = -Math.PI / 2; bar.position.set(x, hgt + 0.02, z + dz); H.scene.add(bar);
  }
  popup(mound(2.4, 0.9, 6, 0.3), tuftPaint(C.lawn), { x: x + 2.4, z: z + 1.3, sway: 0.4 });
}
// ---- 长椅 ----
{
  const [x, z] = SPOTS.bench;
  const slatPaint = (P) => { P.fill(P2.shade(C.wood, 0.08)); P.marks('stripe', { color: P2.shade(C.wood, -0.35), alpha: 0.45, size: 0.16 }); P.innerShade(P2.shade(C.wood, -0.5), { alpha: 0.3, blurPx: 4 }); };
  const legPaint = (P) => { P.fill('#4c574f'); P.innerShade('#232a26', { alpha: 0.3, blurPx: 3 }); };
  for (const dx of [-1.45, 1.45]) popup([[0, 0], [0.8, 0], [0.8, 0.5], [0.16, 0.5], [0.16, 1.05], [0, 1.05]], legPaint, { x: x + dx - 0.4, z, yaw: Math.PI / 2, order: 22 });
  const seatB = makeCard(P2.shape.rect(3.5, 0.95), { paint: slatPaint, paper: H.paper, seed: 157, pxPerUnit: 40 });
  seatB.rotation.x = -Math.PI / 2; seatB.position.set(x, 1.06, z + 0.1); H.scene.add(seatB);
  const backB = makeCard(P2.shape.rect(3.5, 0.85), { paint: slatPaint, paper: H.paper, seed: 159, pxPerUnit: 40 });
  backB.rotation.x = -0.28; backB.position.set(x, 1.45, z - 0.52); H.scene.add(backB);
  popup(mound(1.9, 0.8, 6, 0.3), tuftPaint(C.lawn), { x: x - 2.3, z: z + 1.1, sway: 0.4 });
}
// ---- 栅栏段 ----
{
  const [x, z] = SPOTS.fence;
  const fencePaint = (P) => { P.fill(P2.shade(C.wood, 0.14)); P.marks('stripe', { color: P2.shade(C.wood, -0.3), alpha: 0.4, size: 0.05 }); P.innerShade(P2.shade(C.wood, -0.5), { alpha: 0.28, blurPx: 4 }); };
  for (const dx of [-3.3, -1.1, 1.1, 3.3]) popup(P2.shape.rect(0.34, 1.75), fencePaint, { x: x + dx, z, order: 22 });
  for (const hy of [0.62, 1.28]) { const rail = makeCard(P2.shape.rect(7.3, 0.3), { paint: fencePaint, paper: H.paper, seed: 161, pxPerUnit: 40 }); rail.position.set(x, hy, z + 0.05); H.scene.add(rail); }
  popup(mound(2.3, 1.0, 6, 0.3), tuftPaint(C.lawnDeep), { x: x - 2.2, z: z + 0.9, sway: 0.5 });
  popup(mound(2.0, 0.85, 6, 0.3), tuftPaint(C.lawn), { x: x + 2.5, z: z + 1.0, sway: 0.5 });
}
// ---- 公告栏 ----
{
  const [x, z] = SPOTS.board;
  const postP = (P) => { P.fill(C.woodDeep); P.marks('stripe', { color: P2.shade(C.woodDeep, -0.3), alpha: 0.4, size: 0.12 }); P.innerShade('#3d2712', { alpha: 0.3, blurPx: 3 }); };
  for (const dx of [-1.6, 1.6]) popup(P2.shape.rect(0.2, 2.5), postP, { x: x + dx, z: z - 0.2, order: 21 });
  const panelPaint = (P) => { const { box, g } = P; P.fill(C.cream); P.felt(0.8);
    P.draw((gg) => { gg.strokeStyle = C.woodDeep; gg.lineWidth = box.w * 0.03; gg.strokeRect(box.x0 + box.w * 0.02, box.y0 + box.h * 0.03, box.w * 0.96, box.h * 0.94);
      const cols = [C.roof, C.flower, '#5e8f86', C.petal]; let seed = 3;
      for (let i = 0; i < 4; i++) { const px = box.x0 + box.w * (0.10 + (i % 2) * 0.44), py = box.y0 + box.h * (0.14 + Math.floor(i / 2) * 0.42), pw = box.w * 0.36, ph = box.h * 0.34; gg.fillStyle = '#fdf6e0'; gg.fillRect(px, py, pw, ph); gg.fillStyle = cols[i]; gg.fillRect(px, py + ph - box.h * 0.07, pw, box.h * 0.07); gg.fillStyle = P2.rgba(C.ink, 0.55); for (let ln = 0; ln < 3; ln++) gg.fillRect(px + pw * 0.1, py + ph * (0.24 + ln * 0.2), pw * (0.8 - ln * 0.14), box.h * 0.022); } });
    P.innerShade('#c9b890', { alpha: 0.25, blurPx: 5 }); };
  popup(P2.shape.rect(3.9, 2.3), panelPaint, { x, z, order: 23 }).group.position.y = 1.05;
  const capR = makeCard(P2.shape.rect(4.3, 0.9), { paint: roofPaint, paper: H.paper, seed: 163, pxPerUnit: 40 });
  capR.rotation.x = -Math.PI / 2 + 0.3; capR.position.set(x, 3.55, z - 0.1); H.scene.add(capR);
}
// ---- 自行车单件 ----
{
  const [x, z] = SPOTS.bike;
  popup(P2.shape.rect(3.4, 2.0), bikePaint, { x, z, order: 24 });
  popup(mound(2.2, 0.9, 6, 0.3), tuftPaint(C.lawn), { x: x + 2.2, z: z + 1.0, sway: 0.4 });
}
// ---- 花坛 ----
{
  const [x, z] = SPOTS.flowerbed;
  const bedSide = (P) => { P.gradient(P2.shade(C.brick, 0.05), P2.shade(C.brick, -0.12), 0.5); P.felt(0.85); P.marks('brick', { color: P2.shade(C.brickDeep, -0.2), alpha: 0.45, size: 0.09 }); P.innerShade(P2.shade(C.brick, -0.5), { alpha: 0.3, blurPx: 4 }); };
  const bedTop = (P) => { const { box, g } = P; P.fill(C.soil); P.felt(0.9); P.marks('dot', { color: P2.shade(C.soil, -0.4), alpha: 0.5, size: 0.035, density: 0.7 });
    P.draw((gg) => { for (let rI = 0; rI < 2; rI++) for (let i = 0; i < 7; i++) { const fx = box.x0 + box.w * (0.10 + i * 0.13), fy = box.y0 + box.h * (0.28 + rI * 0.4); gg.fillStyle = C.leaf; gg.beginPath(); gg.ellipse(fx, fy, box.w * 0.028, box.h * 0.09, 0, 0, 7); gg.fill(); gg.fillStyle = i % 2 ? C.flower : C.petal; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; gg.beginPath(); gg.arc(fx + Math.cos(t) * box.w * 0.014, fy + box.h * 0.10 + Math.sin(t) * box.w * 0.014, box.w * 0.011, 0, 7); gg.fill(); } } });
    P.innerShade(P2.shade(C.soil, -0.5), { alpha: 0.3, blurPx: 6 }); };
  const bed = prismFold(P2.shape.rect(5.8, 3.1), { h: 0.55, roof: 'flat', center: true, paper: H.paper, seed: 165, print: H.cardOpts(x, z), paints: { wall: bedSide, roof: bedTop } });
  popup(null, null, { node: bed, height: 0.55, x, z });
  popup(mound(1.7, 0.75, 6, 0.3), tuftPaint(C.lawn), { x: x - 3.4, z: z + 1.2, sway: 0.4 });
}
// ---- 修剪灌木（圆型 / 方型） ----
const trimPaint = (base) => (P) => { const { box } = P; P.gradient(P2.shade(base, 0.12), P2.shade(base, -0.10), 0.42); P.felt(0.85); P.marks('dot', { color: P2.shade(base, -0.35), alpha: 0.45, size: 0.028, density: 0.9 }); P.marks('dot', { color: P2.shade(base, 0.3), alpha: 0.35, size: 0.02, density: 0.6 }); P.innerShade(P2.shade(base, -0.55), { alpha: 0.3, blurPx: 6 }); };
{
  const [x, z] = SPOTS.shrubR;
  const domePts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI; domePts.push([Math.cos(a) * 1.9, Math.sin(a) * 1.75]); }
  popup(P2.roughen(domePts, rnd), trimPaint(C.leaf), { x, z, cross: true, sway: 0.3 });
  popup(P2.shape.rect(0.3, 0.5), (P) => { P.fill(C.woodDeep); P.innerShade('#3d2712', { alpha: 0.3, blurPx: 3 }); }, { x, z: z - 0.1, order: 20 });
}
{
  const [x, z] = SPOTS.shrubS;
  const cube = boxFold({ w: 2.3, d: 2.3, wallH: 1.85, roofH: 0.06, paper: H.paper, seed: 167, print: H.cardOpts(x, z), paints: { front: trimPaint(C.leaf), gable: trimPaint(P2.shade(C.leaf, -0.05)), roof: trimPaint(P2.shade(C.leaf, 0.08)) } });
  popup(null, null, { node: cube, height: 1.91, x, z });
  popup(mound(1.8, 0.7, 6, 0.3), tuftPaint(C.lawn), { x: x + 2.2, z: z + 1.1, sway: 0.4 });
}
// ---- 草丛型二（刃簇）/ 型三（穗簇，分层） ----
const bladePts = (w, h, n = 9) => { const p = [[-w / 2, 0]]; for (let i = 0; i < n; i++) { const bx = -w / 2 + (i + 0.5) / n * w, bh = h * (0.7 + 0.3 * Math.sin(i * 2.3)); p.push([bx - w / n * 0.30, h * 0.25], [bx, bh], [bx + w / n * 0.30, h * 0.25]); } p.push([w / 2, 0]); return p; };
{
  const [x, z] = SPOTS.grass2;
  popup(bladePts(3.4, 1.9), tuftPaint(C.lawn), { x, z, cross: true, sway: 0.7 });
}
{
  const [x, z] = SPOTS.grass3;
  const seedPaint = (P) => { const { box, g } = P; P.gradient(P2.shade(C.lawn, 0.10), P2.shade(C.lawn, -0.14), 0.45); P.felt(0.75); P.marks('tick', { color: P2.shade(C.lawn, -0.4), alpha: 0.4, size: 0.05, angle: 0.3 });
    P.draw((gg) => { gg.strokeStyle = P2.shade(C.lawn, -0.3); gg.lineWidth = box.w * 0.008; for (let i = 0; i < 7; i++) { const sx = box.x0 + box.w * (0.16 + i * 0.115); gg.beginPath(); gg.moveTo(sx, box.y0 + box.h * 0.4); gg.quadraticCurveTo(sx + box.w * 0.02, box.y0 + box.h * 0.75, sx + box.w * 0.03, box.y0 + box.h * 0.97); gg.stroke(); gg.fillStyle = '#d9c98f'; gg.beginPath(); gg.ellipse(sx + box.w * 0.03, box.y0 + box.h * 0.97, box.w * 0.016, box.h * 0.05, 0.3, 0, 7); gg.fill(); } });
    P.innerShade(P2.shade(C.lawn, -0.55), { alpha: 0.32, blurPx: 6 }); };
  const node = layeredCard([
    { pts: bladePts(3.6, 1.6), paint: tuftPaint(C.lawnDeep) },
    { pts: bladePts(3.0, 2.1), paint: seedPaint, z: 0.3 },
  ], H.cardOpts(x, z));
  popup(null, null, { node, height: 2.1, x, z, sway: 0.6 });
}
// ---- 落叶堆 ----
{
  const [x, z] = SPOTS.leafpile;
  const pilePaint = (P) => { const { box, g } = P; P.gradient('#c98a4a', '#a96f36', 0.5); P.felt(0.85);
    P.draw((gg) => { const cols = ['#b45a38', '#d9822b', '#e0aa4e', '#96482c']; for (let i = 0; i < 42; i++) { const lx = box.x0 + rnd() * box.w, ly = box.y0 + rnd() * box.h * 0.8; gg.save(); gg.translate(lx, ly); gg.rotate(rnd() * 3); gg.fillStyle = cols[i % 4]; gg.beginPath(); gg.ellipse(0, 0, box.w * 0.035, box.w * 0.018, 0, 0, 7); gg.fill(); gg.restore(); } });
    P.innerShade('#6e4520', { alpha: 0.32, blurPx: 7 }); };
  popup(P2.roughen(mound(5.0, 1.15, 8, 0.22), rnd), pilePaint, { x, z, sway: 0.25 });
  popup(P2.roughen(mound(3.4, 0.8, 7, 0.2), rnd), pilePaint, { x: x + 0.7, z: z + 0.55, sway: 0.25 });
}
// ---- 纸飞机（悬停浮动） ----
let planeGroup = null;
{
  const [x, z] = SPOTS.plane;
  poleCard(x - 1.2, z + 0.6, 1.4, 0.09, '#8a7a5c');
  planeGroup = skyGroup(x, z, 2.6);
  const dart = P2.shape.fromDrawing((g) => { g.beginPath(); g.moveTo(1.55, 0.52); g.lineTo(-0.95, 1.02); g.lineTo(-0.55, 0.42); g.lineTo(-1.0, 0.08); g.closePath(); g.fill(); }, { w: 3.3, h: 1.5, name: 'plane' });
  const dartPaint = (P) => { const { box, g } = P; P.gradient('#fdf6e3', '#eadfc6', 0.45); P.felt(0.6); P.draw((gg) => { gg.strokeStyle = P2.rgba(C.ink, 0.4); gg.lineWidth = box.w * 0.008; gg.beginPath(); gg.moveTo(box.x0 + box.w * 0.97, box.y0 + box.h * 0.42); gg.lineTo(box.x0 + box.w * 0.18, box.y0 + box.h * 0.72); gg.stroke(); gg.beginPath(); gg.moveTo(box.x0 + box.w * 0.97, box.y0 + box.h * 0.42); gg.lineTo(box.x0 + box.w * 0.30, box.y0 + box.h * 0.30); gg.stroke(); }); P.innerShade('#c9b890', { alpha: 0.22, blurPx: 5 }); };
  const pl = cardIn(planeGroup, dart, dartPaint, { seed: 169 });
  pl.rotation.y = -0.35; planeGroup.rotation.z = 0.10;
  popup(mound(2.2, 0.9, 6, 0.3), tuftPaint(C.lawn), { x: x + 1.4, z: z + 1.3, sway: 0.4 });
}
// ---- 飞鸟剪影卡（三只燕 + 一线） ----
{
  const [x, z] = SPOTS.birds;
  poleCard(x - 2.0, z - 0.15, 3.4, 0.08, '#5d5148');
  poleCard(x + 2.0, z - 0.15, 3.9, 0.08, '#5d5148');
  const birdDraw = (g) => {
    g.fillRect(-2.1, 0.55, 4.2, 0.045);   // 电线（连通三只鸟的栖线）
    for (const [bx, by, s] of [[-1.35, 0.58, 1.8], [0, 0.58, 2.2], [1.35, 0.58, 1.65]]) {
      g.save(); g.translate(bx, by); g.scale(s, s);
      g.fillRect(-0.06, -0.07, 0.045, 0.12); g.fillRect(0.07, -0.07, 0.045, 0.12); // 双足（踏线连通）
      g.beginPath(); g.ellipse(0, 0.20, 0.36, 0.15, 0, 0, 7); g.fill();             // 身体
      g.beginPath(); g.ellipse(-0.04, 0.22, 0.22, 0.095, 0, 0, 7); g.fill();        // 翅（同色合并）
      g.beginPath(); g.moveTo(-0.30, 0.24); g.lineTo(-0.78, 0.46); g.lineTo(-0.36, 0.08); g.closePath(); g.fill(); // 长尾（上翘）
      g.beginPath(); g.arc(0.33, 0.36, 0.155, 0, 7); g.fill();                      // 头（高出背线）
      g.beginPath(); g.moveTo(0.46, 0.37); g.lineTo(0.63, 0.32); g.lineTo(0.46, 0.29); g.closePath(); g.fill(); // 喙
      g.restore();
    }
  };
  const birds = P2.shape.fromDrawing(birdDraw, { w: 5.2, h: 2.4, name: 'birds' });
  const birdPaint = (P) => { P.fill(P2.shade(C.ink, 0.08)); P.felt(0.5); P.innerShade('#14100c', { alpha: 0.3, blurPx: 4 }); };
  const g2 = skyGroup(x, z, 3.15);
  cardIn(g2, birds, birdPaint, { seed: 171 });
}
// ---- 蝴蝶（双翅振翅，停在花丛上） ----
let wingL = null, wingR = null;
{
  const [x, z] = SPOTS.butterfly;
  popup(mound(2.6, 1.2, 6, 0.3), bushPaint(C.lawnDeep, true, C.petal), { x, z: z + 0.6, sway: 0.5 });
  const g = skyGroup(x, z, 1.75);
  const wingPts = P2.shape.fromDrawing((gg) => {
    gg.beginPath(); gg.ellipse(0.48, 0.74, 0.34, 0.28, 0, 0, 7); gg.fill();   // 上翅
    gg.beginPath(); gg.ellipse(0.34, 0.32, 0.25, 0.23, 0, 0, 7); gg.fill();   // 下翅
    gg.fillRect(0.0, 0.25, 0.16, 0.55);                                       // 翅根（贴身）
  }, { w: 1.9, h: 1.1, name: 'wing' });
  const wingPaint = (col) => (P) => { const { box, g: gg } = P; P.gradient(P2.shade(col, 0.14), P2.shade(col, -0.10), 0.5); P.felt(0.65); P.draw((ggg) => { ggg.fillStyle = P2.rgba(C.cream, 0.75); ggg.beginPath(); ggg.arc(box.x0 + box.w * 0.62, box.y0 + box.h * 0.58, box.w * 0.10, 0, 7); ggg.fill(); ggg.fillStyle = P2.rgba(C.ink, 0.5); ggg.beginPath(); ggg.arc(box.x0 + box.w * 0.70, box.y0 + box.h * 0.34, box.w * 0.055, 0, 7); ggg.fill(); }); P.innerShade(P2.shade(col, -0.45), { alpha: 0.28, blurPx: 4 }); };
  wingL = cardIn(g, wingPts, wingPaint(C.petal), { dy: -0.45, seed: 173 });
  wingR = cardIn(g, wingPts.map(([px, py]) => [-px, py]), wingPaint(C.petal), { dy: -0.45, seed: 175 });
  cardIn(g, P2.shape.rect(0.13, 0.62), (P) => { P.fill(C.ink); P.innerShade('#14100c', { alpha: 0.3, blurPx: 2 }); }, { dy: -0.28, dz: 0.03, seed: 177 });
}

// ================= 天气件 =================
// ---- 云朵 3 型（大/中/小三朵，分层云卡） ----
{
  const [x, z] = SPOTS.cloud;
  [[5.6, 4.6, -1.2], [4.2, 3.7, 1.9], [3.0, 5.3, 0.6]].forEach(([w, y, dx], i) => {
    const node = buildCloud(w, i === 1 ? P2.shade(C.cloud, 0.05) : C.cloud);
    const h = popup(null, null, { node, height: w * 0.39, x: x + dx, z: z - i * 0.5, order: 28 });
    h.group.position.y = y;
    poleCard(x + dx, z - i * 0.5 - 0.2, y, 0.08, '#a89a7c');
  });
}
// ---- 雨幕件（layered 云卡 + paper-life streak 雨丝） ----
let rainLife = null;
{
  const [x, z] = SPOTS.rain;
  poleCard(x - 2.2, z - 0.3, 4.6, 0.14, '#7a6a55');
  const cloud = buildCloud(5.6, C.cloud);
  const ch = popup(null, null, { node: cloud, height: 2.2, x, z, order: 30 });
  ch.group.position.y = 4.35;
  rainLife = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 97, wind: [0.25, 0.05], box: { w: 5.2, d: 3.4, h: 4.1 } });
  rainLife.fallers({ count: 130, cut: 'streak', streak: true, colors: [C.rain, '#a8c8d8', '#8fb8cc'], size: [0.10, 0.16], fall: [2.6, 3.6], land: 0.5 });
  rainLife.reset(new T.Vector3(x, 0, z));
  H.onStep((t, dt) => rainLife.update(dt, new T.Vector3(x, 0, z)));
  H.onRestart(() => rainLife.reset(new T.Vector3(x, 0, z)));
}
// ---- 积水洼（雨后反光纸片：平铺椭圆卡） ----
{
  const [x, z] = SPOTS.puddle;
  const ell = []; for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; ell.push([Math.cos(a) * 2.3, Math.sin(a) * 1.35]); }
  const pudPaint = (P) => { const { box, g } = P; P.gradient(P2.shade(C.pane, 0.14), C.paneDeep, 0.5); P.felt(0.5);
    P.draw((gg) => { gg.strokeStyle = P2.rgba('#ffffff', 0.5); gg.lineWidth = box.w * 0.008; for (const rr of [0.30, 0.52, 0.74]) { gg.beginPath(); gg.ellipse(box.x0 + box.w * 0.5, box.y0 + box.h * 0.5, box.w * rr * 0.5, box.h * rr * 0.5, 0, 0, 7); gg.stroke(); }
      gg.fillStyle = P2.rgba('#ffffff', 0.55); gg.beginPath(); gg.ellipse(box.x0 + box.w * 0.36, box.y0 + box.h * 0.62, box.w * 0.13, box.h * 0.07, -0.4, 0, 7); gg.fill();
      gg.fillStyle = P2.rgba(C.roof, 0.35); gg.beginPath(); gg.ellipse(box.x0 + box.w * 0.66, box.y0 + box.h * 0.38, box.w * 0.09, box.h * 0.05, 0.3, 0, 7); gg.fill(); });
    P.innerShade(P2.shade(C.paneDeep, -0.3), { alpha: 0.25, blurPx: 6 }); };
  const pud = makeCard(ell, { paint: pudPaint, paper: H.paper, seed: 179, pxPerUnit: 40 });
  pud.rotation.x = -Math.PI / 2; pud.position.set(x, 0.06, z); H.scene.add(pud);
  popup(mound(1.9, 0.8, 6, 0.3), tuftPaint(C.lawn), { x: x + 2.6, z: z + 0.9, sway: 0.5 });
  popup(bladePts(1.6, 0.9), tuftPaint(C.lawnDeep), { x: x - 2.4, z: z + 0.7, sway: 0.6 });
}
// ---- 雨伞 ----
{
  const [x, z] = SPOTS.umbrella;
  const g = skyGroup(x, z, 0);
  const shaft = cardIn(g, P2.shape.rect(0.09, 2.9), (P) => { P.fill('#5d5148'); P.innerShade('#33291f', { alpha: 0.3, blurPx: 2 }); }, { dx: 0.3, seed: 181 });
  shaft.rotation.z = 0.16;
  const canPts = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI; canPts.push([Math.cos(a) * 1.85, 2.62 + Math.sin(a) * 1.05]); }
  const scallop = []; for (let i = 0; i <= 10; i++) scallop.push([-1.85 + i / 10 * 3.7, 2.62 - 0.10 * Math.sin(i / 10 * Math.PI * 10) - 0.02]);
  const canopy = [...canPts, ...scallop.reverse()];
  const canPaint = (P) => { const { box } = P; P.gradient(P2.shade(C.roof, 0.12), P2.shade(C.roof, -0.12), 0.45); P.felt(0.7); P.marks('dot', { color: C.cream, alpha: 0.5, size: 0.035, density: 0.5 }); P.marks('scallop', { color: P2.shade(C.roof, -0.3), alpha: 0.4, size: 0.09 }); P.innerShade(P2.shade(C.roof, -0.5), { alpha: 0.3, blurPx: 6 }); };
  const can = cardIn(g, canopy, canPaint, { dx: 0.3, seed: 183 });
  can.rotation.z = 0.16;
  popup(mound(2.0, 0.85, 6, 0.3), tuftPaint(C.lawn), { x: x - 2.2, z: z + 1.1, sway: 0.4 });
}
// ---- 飘落花瓣件（动态前景层：paper-life petal fallers，出自花树） ----
let petalLife = null;
{
  const [x, z] = SPOTS.petals;
  const blossomPaint = (P) => { const { box, g } = P, cx = (box.x0 + box.x1) / 2; P.gradient('#caa0a8', '#b98a94', 0.4); P.felt(0.8);
    P.layer((gg) => { gg.fillStyle = C.woodDeep; const tw = box.w * 0.17; gg.fillRect(cx - tw / 2, box.y0, tw, box.h * 0.4); gg.save(); gg.translate(cx, box.y0 + box.h * 0.36); for (const a of [-0.6, 0.15, 0.6]) { gg.save(); gg.rotate(a); gg.fillRect(-tw * 0.15, 0, tw * 0.3, -box.h * 0.3); gg.restore(); } gg.restore(); }, C.woodDeep, { lip: 0.5 });
    P.draw(() => { for (let i = 0; i < 30; i++) { const px = cx + (rnd() - 0.5) * box.w * 0.8, py = box.y0 + box.h * (0.52 + rnd() * 0.42), s = box.w * (0.016 + rnd() * 0.012); g.fillStyle = i % 3 ? C.petal : '#f0bcc8'; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(px + Math.cos(t) * s, py + Math.sin(t) * s, s * 0.8, 0, 7); g.fill(); } } });
    P.innerShade('#8a5a64', { alpha: 0.3, blurPx: 7 }); };
  const outline = [[-0.42, 0], [0.42, 0], [0.42, 2.3]];
  for (let i = 0; i <= 26; i++) { const a = -0.3 + i / 26 * (Math.PI + 0.6), r = 2.2 * (1 + 0.06 * Math.sin(a * 6)); outline.push([Math.cos(a) * r, 4.4 + Math.sin(a) * r * 0.9]); }
  outline.push([-0.42, 2.3]);
  popup(P2.roughen(outline, rnd), blossomPaint, { x, z, sway: 0.4 });
  petalLife = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 131, wind: [0.4, 0.12], box: { w: 5.6, d: 3.8, h: 4.3 } });
  petalLife.fallers({ count: 30, cut: 'petal', colors: [C.petal, C.petalDeep, '#f0bcc8'], size: [0.30, 0.46], fall: [0.45, 0.85], sway: 0.9, land: 7 });
  petalLife.reset(new T.Vector3(x, 0, z + 1.6));
  H.onStep((t, dt) => petalLife.update(dt, new T.Vector3(x, 0, z + 1.6)));
  H.onRestart(() => petalLife.reset(new T.Vector3(x, 0, z + 1.6)));
}

// ================= 人物试验件（剪影分层卡，不做脸） =================
const student1Outline = P2.shape.fromDrawing((g) => {
  g.fillRect(0.38, 1.52, 0.62, 1.16);                       // 书包（背后，与躯干宽叠连通）
  g.beginPath(); g.moveTo(0.84, 1.40); g.lineTo(1.32, 1.40); g.lineTo(1.38, 2.58); g.lineTo(0.88, 2.62); g.closePath(); g.fill(); // 躯干
  g.fillRect(1.14, 2.48, 0.22, 0.34);                       // 脖颈（连头与躯干）
  g.beginPath(); g.arc(1.28, 3.04, 0.34, 0, 7); g.fill();   // 头（前探出躯干前缘）
  g.fillRect(1.30, 3.16, 0.54, 0.10);                       // 帽檐（朝前）
  g.beginPath(); g.moveTo(1.26, 2.34); g.lineTo(1.54, 1.64); g.lineTo(1.39, 1.55); g.lineTo(1.13, 2.26); g.closePath(); g.fill(); // 前臂（下垂前摆）
  g.beginPath(); g.moveTo(1.00, 0); g.lineTo(1.30, 0); g.lineTo(1.22, 1.48); g.lineTo(0.98, 1.48); g.closePath(); g.fill(); // 前腿（迈步）
  g.beginPath(); g.moveTo(0.52, 0); g.lineTo(0.80, 0); g.lineTo(0.92, 1.48); g.lineTo(0.70, 1.48); g.closePath(); g.fill(); // 后腿
}, { w: 3.6, h: 3.5, name: 'student-side' }).map(([px, py]) => [px - 1.12, py]);
{
  const [x, z] = SPOTS.student1;
  const paint = (P) => { const { box, g } = P; P.fill(C.navy); P.felt(0.6);
    P.draw((gg) => { gg.fillStyle = C.roof; gg.fillRect(box.x0 + box.w * 0.03, box.y0 + box.h * 0.46, box.w * 0.33, box.h * 0.32); gg.fillStyle = P2.shade(C.roof, -0.25); gg.fillRect(box.x0 + box.w * 0.03, box.y0 + box.h * 0.46, box.w * 0.05, box.h * 0.32);
      gg.fillStyle = '#e9e2d0'; gg.fillRect(box.x0 + box.w * 0.62, box.y0 + box.h * 0.69, box.w * 0.10, box.h * 0.055);
      gg.fillStyle = C.ink; gg.fillRect(box.x0 + box.w * 0.16, box.y0 + box.h * 0.005, box.w * 0.64, box.h * 0.038); });
    P.innerShade(P2.shade(C.navy, -0.5), { alpha: 0.3, blurPx: 5 }); };
  popup(student1Outline, paint, { x, z, sway: 0.3 });
  popup(mound(2.0, 0.8, 6, 0.3), tuftPaint(C.lawn), { x: x + 2.0, z: z + 1.0, sway: 0.4 });
}
const student2Outline = P2.shape.fromDrawing((g) => {
  g.beginPath(); g.ellipse(0, 1.72, 0.66, 0.92, 0, 0, 7); g.fill();  // 身体（背）
  g.fillRect(-0.80, 1.15, 0.17, 1.30); g.fillRect(0.63, 1.15, 0.17, 1.30); // 双臂
  g.fillRect(-0.52, 0, 0.42, 1.0); g.fillRect(0.10, 0, 0.42, 1.0);   // 双腿
  g.beginPath(); g.arc(0, 2.98, 0.37, 0, 7); g.fill();               // 头
  g.fillRect(-0.54, 1.30, 1.08, 1.28);                                // 书包（覆背）
}, { w: 2.0, h: 3.5, name: 'student-back' });
{
  const [x, z] = SPOTS.student2;
  const paint = (P) => { const { box, g } = P; P.fill(C.navy); P.felt(0.6);
    P.draw((gg) => { gg.fillStyle = C.roof; gg.fillRect(box.x0 + box.w * 0.23, box.y0 + box.h * 0.36, box.w * 0.54, box.h * 0.375); gg.fillStyle = C.cream; gg.fillRect(box.x0 + box.w * 0.36, box.y0 + box.h * 0.44, box.w * 0.28, box.h * 0.14); gg.fillStyle = P2.shade(C.roof, -0.3); gg.fillRect(box.x0 + box.w * 0.23, box.y0 + box.h * 0.36, box.w * 0.54, box.h * 0.035);
      gg.fillStyle = C.ink; gg.beginPath(); gg.arc((box.x0 + box.x1) / 2, box.y0 + box.h * 0.852, box.w * 0.185, Math.PI, 0); gg.fill();
      gg.fillStyle = C.ink; gg.fillRect(box.x0 + box.w * 0.24, box.y0, box.w * 0.55, box.h * 0.03); });
    P.innerShade(P2.shade(C.navy, -0.5), { alpha: 0.3, blurPx: 5 }); };
  popup(student2Outline, paint, { x, z, sway: 0.3 });
  popup(mound(2.0, 0.8, 6, 0.3), tuftPaint(C.lawn), { x: x - 2.0, z: z + 1.0, sway: 0.4 });
}
// ---- 双人共伞剪影（试验件：并肩共伞、衣袖相牵） ----
const coupleOutline = P2.shape.fromDrawing((g) => {
  g.beginPath(); g.moveTo(-1.95, 3.02); for (let i = 1; i <= 16; i++) { const a = Math.PI - i / 16 * Math.PI; g.lineTo(Math.cos(a) * 1.95, 3.02 + Math.sin(a) * 1.95); } g.lineTo(1.95, 2.86); g.lineTo(-1.95, 2.86); g.closePath(); g.fill(); // 伞盖（采样弧：canvas arc 在 fromDrawing 的 y 翻转下会反向）
  g.fillRect(0.30, 1.62, 0.085, 1.30);                        // 伞杆（连伞盖与相牵衣袖）
  g.fillRect(-0.55, 1.62, 1.0, 0.18);                         // 相牵的衣袖（跨过两人之间的空隙，连通两人）
  g.beginPath(); g.arc(-0.78, 2.42, 0.31, 0, 7); g.fill();    // 左头（与伞盖留空隙）
  g.beginPath(); g.moveTo(-1.12, 0); g.lineTo(-0.44, 0); g.lineTo(-0.50, 2.20); g.lineTo(-1.06, 2.16); g.closePath(); g.fill(); // 左身
  g.beginPath(); g.arc(0.62, 2.48, 0.31, 0, 7); g.fill();     // 右头（略高）
  g.beginPath(); g.moveTo(0.28, 0); g.lineTo(0.96, 0); g.lineTo(0.92, 2.26); g.lineTo(0.32, 2.20); g.closePath(); g.fill(); // 右身
}, { w: 4.3, h: 5.2, name: 'couple' });
{
  const [x, z] = SPOTS.couple;
  const paint = (P) => { const { box, g } = P; P.fill(C.navyDeep); P.felt(0.6);
    P.draw((gg) => { gg.fillStyle = C.roof; gg.beginPath(); gg.moveTo(box.x0, box.y0 + box.h * 0.575); gg.lineTo(box.x1, box.y0 + box.h * 0.575); gg.lineTo(box.x1, box.y1); gg.lineTo(box.x0, box.y1); gg.closePath(); gg.fill();
      gg.fillStyle = P2.shade(C.roof, -0.28); for (let i = 0; i < 7; i++) { const sx = box.x0 + box.w * (0.10 + i * 0.135); gg.fillRect(sx, box.y0 + box.h * 0.60, box.w * 0.012, box.h * 0.36); }
      gg.fillStyle = '#3a4f6d'; gg.fillRect(box.x0 + box.w * 0.245, box.y0, box.w * 0.155, box.h * 0.42); });
    P.marks('dot', { color: C.cream, alpha: 0.4, size: 0.03, density: 0.35, region: { x0: box.x0, x1: box.x1, y0: box.y0 + box.h * 0.6, y1: box.y1 } });
    P.innerShade('#10161f', { alpha: 0.32, blurPx: 6 }); };
  popup(coupleOutline, paint, { x, z, sway: 0.25 });
  popup(mound(2.2, 0.85, 6, 0.3), tuftPaint(C.lawn), { x: x - 2.4, z: z + 1.1, sway: 0.4 });
}

// ================= 光演示簇（教学楼＋纸树＋地面片＋路灯＋日月：三态看光） =================
let demoSun = null, demoMoon = null;
{
  const [x, z] = SPOTS.lightdemo;
  buildGroundSlab(x, z, 17, 10.5, 191);
  buildSchool(x - 4.6, z - 1.2, 193);
  buildTree(x + 6.4, z - 1.6);
  buildLamp(x + 10.6, z + 1.8, 1.0);
  demoSun = buildSun(x - 10.0, z + 1.2, 1.35);
  const g = skyGroup(x + 9.6, z + 1.2, -3);
  const pts = [];
  for (let i = 0; i <= 22; i++) { const a = Math.PI * 0.36 + i / 22 * Math.PI * 1.28; pts.push([Math.cos(a) * 1.3, Math.sin(a) * 1.3]); }
  for (let i = 22; i >= 0; i--) { const a = Math.PI * 0.36 + i / 22 * Math.PI * 1.28; pts.push([Math.cos(a) * 1.3 + 0.52, Math.sin(a) * 1.04]); }
  const mm = cardIn(g, P2.roughen(pts, rnd), (P) => { P.gradient(P2.shade(C.moon, 0.06), P2.shade(C.moon, -0.14), 0.4); P.felt(0.7); P.glow((gc) => { const { box } = P; gc.beginPath(); gc.ellipse(box.x0 + box.w * 0.34, box.y0 + box.h * 0.62, box.w * 0.10, box.h * 0.07, 0, 0, 7); gc.fill(); }); P.innerShade(P2.shade(C.moonDeep, -0.3), { alpha: 0.25, blurPx: 6 }); }, { seed: 197 });
  H.glowing(mm);
  demoMoon = g;
}
// ---- 三态切换（mixMood 缓动混合；日月随态升降，灯光池随 mood 点亮） ----
let moodFrom = 'day', moodTo = 'day', moodK = 1;
const SKY = { day: { sun: 7.4, moon: -3.2 }, golden: { sun: 4.2, moon: -3.2 }, dusk: { sun: 2.4, moon: 1.2 }, night: { sun: -3.2, moon: 7.2 } };
window.__setMood = (m) => { if (!SKY[m] || m === moodTo) return; moodFrom = moodTo; moodTo = m; moodK = 0; };
function applySky(e) {
  const A = SKY[moodFrom], B = SKY[moodTo];
  if (demoSun) demoSun.position.y = A.sun + (B.sun - A.sun) * e;
  if (demoMoon) demoMoon.position.y = A.moon + (B.moon - A.moon) * e;
}
applySky(1);

// ---- 相机：总览 / 逐件近景 ----
const VIEWS = { overview: { t: [0, 1.5, 6], d: 168, p: 47, f: 1 } };
for (const k in SPOTS) { const [x, z, d, hy] = SPOTS[k]; VIEWS[k] = { t: [x, hy, z], d, p: 47, f: 0.55 }; }
VIEWS.ground.p = 52; VIEWS.puddle.p = 54; VIEWS.swing.p = 42; VIEWS.lightdemo.f = 0.85;
VIEWS.school.t[0] = -6.9; VIEWS.school.d = 48; // 楼体视觉中心略右于锚点，补正取景；竖屏需 48 才装得下 11 宽楼体
let goal = VIEWS.overview, cur = { t: new T.Vector3(0, 1.5, 6), d: 168, p: 47, f: 1, az: 0 };
window.__setView = (name) => { if (VIEWS[name]) goal = VIEWS[name]; if (name !== 'lightdemo' && moodTo !== 'day') window.__setMood('day'); };
H.setCameraController((t, dt, ctx) => {
  const k = 1 - Math.exp(-2.6 * dt);
  cur.t.x += (goal.t[0] - cur.t.x) * k; cur.t.y += (goal.t[1] - cur.t.y) * k; cur.t.z += (goal.t[2] - cur.t.z) * k;
  cur.d += (goal.d - cur.d) * k; cur.p += (goal.p - cur.p) * k; cur.f += (goal.f - cur.f) * k; cur.az += ((goal.az || 0) - cur.az) * k;
  const pr = cur.p * Math.PI / 180, az = cur.az + Math.sin(t * 0.05) * 0.02, dd = cur.d * (H.frame.mag || 1) * cur.f;
  ctx.target.copy(cur.t);
  ctx.camera.position.set(cur.t.x + Math.sin(az) * Math.cos(pr) * dd, cur.t.y + Math.sin(pr) * dd, cur.t.z + Math.cos(az) * Math.cos(pr) * dd);
  ctx.camera.lookAt(ctx.target);
  ctx.setFocus(cur.t.x, cur.t.y, cur.t.z);
  ctx.fitShadow(ctx.lights, ctx.target);
});
H.onStep((t, dt) => {
  if (swingPivot) swingPivot.rotation.x = Math.sin(t * 1.35) * 0.26;
  if (sunSolo) sunSolo.position.y = 4.3 + Math.sin(t * 0.45) * 1.05;         // 纸太阳升降
  if (flagGroup) { flagGroup.rotation.y = Math.sin(t * 2.1) * 0.16 + Math.sin(t * 3.7) * 0.05; flagGroup.rotation.z = Math.sin(t * 2.6) * 0.03; }
  if (wingL && wingR) { const f = Math.sin(t * 5.2) * 0.38; wingL.rotation.z = f; wingR.rotation.z = -f; }
  if (planeGroup) { planeGroup.position.y = 2.6 + Math.sin(t * 0.9) * 0.22; planeGroup.rotation.z = 0.10 + Math.sin(t * 0.7) * 0.05; }
  if (moodK < 1) { moodK = Math.min(1, moodK + dt / 1.4); const e = moodK * moodK * (3 - 2 * moodK); H.mixMood(moodFrom, moodTo, e); applySky(e); }
});

H.start();
