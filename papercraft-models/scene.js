// papercraft 模型样板评审页 — 《晴天》纸艺模型样板包（按 xikhar/papercraft skill 方法施工）
// ============================================================================
// 纸艺规格卡（paper spec，本页所有件的统一依据）
// BRIEF      《晴天》校园 · 雨后初晴 · 怀念暖黄 × 雨青；评审页：每件独立立于中性地面，近距离机位逐件看工艺
// SUBJECT    12 件模型样板（主元素 5 + 环境关键件 7），不组装整场
// STOCK      奶油卡纸 #f7efdd（createHarness stock），单一 quiet 纤维（纸纹由 paperkit 统一施加）
// PALETTE    地面(中性) #ddd4bf / 草坪 #93b264 / 深绿 #5d8140 / 叶 #7fa653 / 小黄花 #f2b53a / 砖 #c08552
//            瓦 #b45a38 / 木 #8a5a34 / 雨云 #8fa3b0 / 雨丝·天青 #7fb3c8 / 山远 #7d9b8e / 奶油 #f6ead2 / 墨 #3a2c1c
// LIGHT      模板日光：key #ffdcb2 3.0（45–55° 高、偏轴 45–65°）、正面 fill #f2dcc2 0.8、leak #a0602c（暖琥珀影）
// LENS       长焦 fov≈28、俯角 47°、锐带 ~36–45% 帧高、最大模糊 18px@1080（模板 PaperPost 定版值）
// PIECES     卡厚 0.08u（≈2.2% 主体高）；每件印刷 = 3–5 墨色、3+ 明度阶、P.layer 唇边+短影、P.rim 切边
//            （深棕线 + 仅受光侧 pale 高光，折边无切边）；结构按 structures.md 选型（见每件注释）
// MOTION     铰链升起（过冲 8–15%，~1s 静止）；秋千座 = 摆锤（mover，绕横梁轴）；雨丝 = paper-life streak fallers
// BANNED     AI 生图、几何凑形、镜面/高光、灰黑阴影、贴纸白边、文字印刷、书本/桌面入画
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
  sun: '#f6c64a',
};
const RAINBOW = ['#d96a4e', '#eda83e', '#f2d06b', '#7fa653', '#5e8f86'];

const H = createHarness({
  ground: C.ground, stock: '#f7efdd',
  view: { pitch: 47, dist: 66, target: [0, 1.5, -1], closer: 1.9 },
  bounds: { x0: -26, x1: 26, z0: -32, z1: 28 },
  roam: true, autoOpen: true,
});
const { P2 } = H;
const rnd = P2.rng(20251205);
const between = (a, b) => a + rnd() * (b - a);
const popup = (pts, paint, o = {}) => H.popup(pts, paint, o);

// ---- 中性地面：浅暖灰印纸 + 每件一张撕边样品垫（structures: printed page） ----
const SPOTS = { // [x, z, 相机距, 焦点高]
  building: [-13, -21, 26, 3.4], tree: [0, -21, 17, 3.2], gate: [13, -21, 34, 2.0],
  swing: [-13, -8, 15, 2.2], window: [0, -8, 17.5, 2.6], flower: [13, -8, 10.5, 1.7],
  shed: [-13, 5, 21, 2.2], mountains: [0, 5, 27, 2.8], bush: [13, 5, 14, 1.5],
  rain: [-13, 18, 20, 2.6], sunbow: [0, 18, 24, 2.6], ground: [13, 18, 22, 0.8],
};
for (const k in SPOTS) H.spots[k] = [SPOTS[k][0], SPOTS[k][1]];
H.printGround(({ washes, torn }) => {
  washes(['#e4dfd0', '#e0dac9', '#e6e0cf', '#ddd6c2']);
  for (const k in SPOTS) { const [x, z] = SPOTS[k]; const hw = k === 'mountains' ? 7.4 : 5.4; torn([[-hw, -3.6], [hw, -3.6], [hw, 3.6], [-hw, 3.6]].map(([u, v]) => [x + u, z + v]), C.mat); }
});

// ---- 通用印刷件 ----
const mound = (w, h, lobes = 7, depth = 0.18) => P2.shape.mound(rnd, { w, h, lobes, depth });
const peak = (w, h, lean = 0.12) => { const p = [[w / 2, 0]]; for (let i = 1; i < 26; i++) { const t = i / 26, x = w / 2 - t * w, k = Math.min(1, Math.abs(x / (w / 2) - lean)); p.push([x, h * (1 - Math.pow(k, 1.65)) * (0.96 + 0.04 * Math.sin(t * 9))]); } p.push([-w / 2, 0]); return p; };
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
const bushPaint = (base, withFlowers) => (P) => {
  const { box, g } = P;
  P.gradient(P2.shade(base, 0.08), P2.shade(base, -0.14), 0.5); P.felt(0.8);
  P.layer((gg) => { gg.fillStyle = P2.shade(base, 0.16); gg.beginPath(); gg.ellipse((box.x0 + box.x1) / 2, box.y0 + box.h * 0.52, box.w * 0.36, box.h * 0.36, 0, 0, 7); gg.fill(); }, P2.shade(base, 0.16), { lip: 0.8 });
  P.marks('tick', { color: P2.shade(base, -0.42), alpha: 0.4, size: 0.05, angle: 0.4 });
  if (withFlowers) P.draw(() => { for (let i = 0; i < 12; i++) { const x = box.x0 + box.w * (0.14 + rnd() * 0.72), y = box.y0 + box.h * (0.3 + rnd() * 0.55), s = box.w * 0.02; g.fillStyle = i % 3 ? C.flower : C.cream; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * s, y + Math.sin(t) * s, s * 0.75, 0, 7); g.fill(); } g.fillStyle = C.flowerDeep; g.beginPath(); g.arc(x, y, s * 0.5, 0, 7); g.fill(); } });
  P.innerShade(P2.shade(base, -0.55), { alpha: 0.35, blurPx: 7 });
};

// ================= 1. 教学楼（folded volume: boxFold + 砖墙印刷 + 瓦楞屋顶 + 发光窗） =================
const wallPaint = (windows, door) => (P) => {
  const { box } = P, cx = (box.x0 + box.x1) / 2;
  P.gradient(P2.shade(C.brick, 0.07), P2.shade(C.brick, -0.09), 0.5); P.felt(0.9);
  P.marks('brick', { color: P2.shade(C.brickDeep, -0.2), alpha: 0.5, size: 0.055 });
  P.layer((gg) => gg.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.09 + 1), P2.shade(C.brick, -0.22), { lip: 0.8 });
  const ww = box.w * 0.16, wh = box.h * 0.30;
  const xs = windows === 0 ? [] : windows === 1 ? [cx] : [box.x0 + box.w * 0.26, box.x0 + box.w * 0.74];
  for (const x of xs) {
    const y = box.y0 + box.h * 0.52;
    P.layer((gg) => gg.fillRect(x - ww / 2 - ww * 0.07, y - ww * 0.07, ww * 1.14, wh + ww * 0.14), C.cream, { lip: 0.7 });
    P.draw((gg) => { gg.fillStyle = '#7d6248'; gg.fillRect(x - ww / 2, y, ww, wh); });
    P.glow((gc) => { const fr = ww * 0.09; gc.fillRect(x - ww / 2 + fr, y + fr, ww / 2 - fr * 1.4, wh / 2 - fr); gc.fillRect(x + fr * 0.4, y + fr, ww / 2 - fr * 1.4, wh / 2 - fr); gc.fillRect(x - ww / 2 + fr, y + wh / 2 + fr * 0.4, ww / 2 - fr * 1.4, wh / 2 - fr); gc.fillRect(x + fr * 0.4, y + wh / 2 + fr * 0.4, ww / 2 - fr * 1.4, wh / 2 - fr); });
    P.draw((gg) => { gg.fillStyle = 'rgba(255,196,90,0.85)'; const fr = ww * 0.09; gg.fillRect(x - ww / 2 + fr, y + fr, ww / 2 - fr * 1.4, wh / 2 - fr); gg.fillRect(x + fr * 0.4, y + fr, ww / 2 - fr * 1.4, wh / 2 - fr); gg.fillRect(x - ww / 2 + fr, y + wh / 2 + fr * 0.4, ww / 2 - fr * 1.4, wh / 2 - fr); gg.fillRect(x + fr * 0.4, y + wh / 2 + fr * 0.4, ww / 2 - fr * 1.4, wh / 2 - fr); });
    P.layer((gg) => gg.fillRect(x - ww / 2 - ww * 0.09, y - ww * 0.16, ww * 1.18, ww * 0.11), P2.shade(C.roof, -0.1), { lip: 0.6 });
  }
  if (door) {
    const dw = box.w * 0.15, dh = box.h * 0.44;
    P.layer((gg) => gg.fillRect(cx - dw / 2, box.y0, dw, dh), C.wood, { lip: 0.8 });
    P.marks('stripe', { color: P2.shade(C.wood, -0.4), alpha: 0.5, size: 0.06, region: { x0: cx - dw / 2, x1: cx + dw / 2, y0: box.y0, y1: box.y0 + dh } });
    P.draw((gg) => { gg.fillStyle = C.cream; gg.beginPath(); gg.arc(cx + dw * 0.3, box.y0 + dh * 0.5, box.w * 0.009, 0, 7); gg.fill(); });
  }
  P.innerShade(P2.shade(C.brick, -0.55), { alpha: 0.3, blurPx: 9 });
};
const roofPaint = (P) => {
  const { box } = P;
  P.gradient(P2.shade(C.roof, 0.08), P2.shade(C.roof, -0.10), 0.5); P.felt(0.8);
  P.marks('scallop', { color: P2.shade(C.roofDeep, -0.15), alpha: 0.6, size: 0.085 });
  P.marks('dot', { color: P2.shade(C.roof, 0.3), alpha: 0.3, size: 0.03, density: 0.4 });
  P.innerShade(P2.shade(C.roof, -0.55), { alpha: 0.3, blurPx: 8 });
};
{
  const [x, z] = SPOTS.building;
  const node = boxFold({ w: 8.6, d: 6.2, wallH: 4.4, roofH: 2.6, paper: H.paper, seed: 71, print: H.cardOpts(x, z),
    paints: { front: wallPaint(2, true), gable: wallPaint(1, false), roof: roofPaint } });
  const h = popup(null, null, { node, height: 7.0, x, z, yaw: 0.0 });
  H.glowing(h.group);
}

// ================= 2. 纸树（slotted full cross，主平面偏相机 ~24°） =================
{
  const [x, z] = SPOTS.tree;
  // 轮廓 = 干 + 冠一体（冠为多瓣圆弧，瓣间微凹），十字插接（structures §3 full cross）
  const outline = [[-0.5, 0], [0.5, 0], [0.5, 2.6]];
  for (let i = 0; i <= 30; i++) { const a = -0.32 + i / 30 * (Math.PI + 0.64), r = 2.55 * (1 + 0.07 * Math.sin(a * 7 + 1)); outline.push([Math.cos(a) * r, 5.0 + Math.sin(a) * r * 0.92]); }
  outline.push([-0.5, 2.6]);
  popup(P2.roughen(outline, rnd), treePaint(C.leaf, C.flower), { x, z, cross: true, sway: 0.5 });
  popup(mound(3.2, 1.6, 6, 0.3), tuftPaint(C.lawnDeep), { x: x + 1.8, z: z + 1.2, sway: 0.4 });
}

// ================= 3. 校门（组合型：prism 立柱 ×2 + 横梁卡 + 门牌卡 + 镂空格栅） =================
{
  const [x, z] = SPOTS.gate;
  const postPaint = (P) => { const { box } = P; P.gradient(P2.shade('#b9ac93', 0.06), P2.shade('#b9ac93', -0.12), 0.5); P.felt(0.9); P.marks('brick', { color: '#8a7a5c', alpha: 0.5, size: 0.07 }); P.innerShade('#5d4f38', { alpha: 0.3, blurPx: 6 }); };
  for (const dx of [-3.4, 3.4]) {
    const post = prismFold(P2.shape.ngon(4, 0.62), { h: 3.6, roof: 'pyramid', roofH: 0.8, center: true, paper: H.paper, seed: dx < 0 ? 31 : 37, print: H.cardOpts(x + dx, z), paints: { wall: postPaint, roof: roofPaint } });
    popup(null, null, { node: post, height: 4.4, x: x + dx, z });
  }
  const beamPaint = (P) => { const { box, g } = P; P.fill(C.wood); P.marks('stripe', { color: P2.shade(C.wood, -0.35), alpha: 0.45, size: 0.1 }); P.draw((gg) => { gg.fillStyle = P2.shade(C.wood, 0.25); gg.fillRect(box.x0, box.y1 - box.h * 0.16, box.w, box.h * 0.16); }); P.innerShade(P2.shade(C.wood, -0.5), { alpha: 0.3, blurPx: 5 }); };
  // 横梁架在柱顶：静态卡手工定位
  const beam = makeCard(P2.shape.rect(7.6, 0.55), { paint: beamPaint, paper: H.paper, seed: 41, pxPerUnit: 40 });
  beam.position.set(x, 3.62, z); H.scene.add(beam);
  const boardPaint = (P) => { const { box, g } = P; P.fill(C.cream); P.draw((gg) => { gg.strokeStyle = C.roof; gg.lineWidth = box.w * 0.022; gg.strokeRect(box.x0 + box.w * 0.05, box.y0 + box.h * 0.08, box.w * 0.9, box.h * 0.84); gg.fillStyle = C.flower; for (const sx of [-1, 1]) { const bx = (box.x0 + box.x1) / 2 + sx * box.w * 0.32, by = (box.y0 + box.y1) / 2; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; gg.beginPath(); gg.arc(bx + Math.cos(t) * box.w * 0.021, by + Math.sin(t) * box.w * 0.021, box.w * 0.017, 0, 7); gg.fill(); } } }); P.innerShade('#c9b890', { alpha: 0.2, blurPx: 5 }); };
  const board = makeCard(P2.shape.rect(2.6, 1.0), { paint: boardPaint, paper: H.paper, seed: 43, pxPerUnit: 40 });
  board.position.set(x, 2.35, z + 0.1); H.scene.add(board);
}

// ================= 4. 秋千（mover：A 架卡 + 横梁 + 链 + 座板绕梁摆动） =================
let swingPivot = null;
{
  const [x, z] = SPOTS.swing;
  const framePaint = (P) => { const { box } = P; P.fill(C.wood); P.marks('stripe', { color: P2.shade(C.wood, -0.35), alpha: 0.4, size: 0.09 }); P.innerShade(P2.shade(C.wood, -0.5), { alpha: 0.3, blurPx: 5 }); };
  const aOutline = [[-1.5, 0], [1.5, 0], [0, 3.0]];
  const aHole = [[-0.52, 0.18], [0.52, 0.18], [0, 2.15]];
  for (const dz of [-1.05, 1.05]) popup(aOutline, framePaint, { x, z: z + dz, yaw: Math.PI / 2, holes: [aHole], order: 30 });
  const beam = makeCard(P2.shape.rect(2.6, 0.34), { paint: framePaint, paper: H.paper, seed: 55, pxPerUnit: 40 });
  beam.rotation.y = Math.PI / 2; beam.position.set(x, 2.98, z); H.scene.add(beam);
  swingPivot = new H.THREE.Group(); swingPivot.position.set(x, 3.0, z); H.scene.add(swingPivot);
  const chainPaint = (P) => { const { box, g } = P; P.fill('#5d5148'); P.draw((gg) => { gg.fillStyle = '#8d8175'; for (let y = box.y0 + box.h * 0.04; y < box.y1 - box.h * 0.05; y += box.h / 7) gg.fillRect(box.x0 + box.w * 0.12, y, box.w * 0.76, box.h * 0.045); }); };
  for (const dz of [-0.85, 0.85]) { const ch = makeCard(P2.shape.rect(0.09, 2.05), { paint: chainPaint, paper: H.paper, seed: 57, pxPerUnit: 40 }); ch.position.set(0, -2.05, dz); swingPivot.add(ch); }
  const seatPaint = (P) => { const { box } = P; P.fill(P2.shade(C.wood, 0.12)); P.marks('stripe', { color: P2.shade(C.wood, -0.3), alpha: 0.45, size: 0.12 }); P.innerShade(P2.shade(C.wood, -0.5), { alpha: 0.3, blurPx: 4 }); };
  const seat = makeCard(P2.shape.rect(0.62, 1.9), { paint: seatPaint, paper: H.paper, seed: 59, pxPerUnit: 40 });
  seat.rotation.x = Math.PI / 2; seat.position.set(0, -2.12, 0); swingPivot.add(seat);
  popup(mound(2.6, 1.1, 6, 0.3), tuftPaint(C.lawn), { x: x - 1.9, z: z + 0.8, sway: 0.4 });
}

// ================= 5. 教室的窗（layered：墙卡 + 窗框层 + 发光窗格 + 窗帘层 + 窗台花） =================
{
  const [x, z] = SPOTS.window;
  popup(P2.shape.rect(6.2, 4.8), wallPaint(0, false), { x, z, order: 20 });
  const framePaint = (P) => { const { box, g } = P; P.fill(C.cream); P.draw((gg) => { gg.fillStyle = '#7d6248'; gg.fillRect(box.x0 + box.w * 0.07, box.y0 + box.h * 0.07, box.w * 0.86, box.h * 0.86); }); P.glow((gc) => { gc.fillRect(box.x0 + box.w * 0.10, box.y0 + box.h * 0.10, box.w * 0.80, box.h * 0.80); }); P.draw((gg) => { gg.fillStyle = 'rgba(255,196,90,0.9)'; gg.fillRect(box.x0 + box.w * 0.10, box.y0 + box.h * 0.10, box.w * 0.80, box.h * 0.80); gg.fillStyle = C.cream; gg.fillRect(box.x0 + box.w * 0.485, box.y0 + box.h * 0.07, box.w * 0.03, box.h * 0.86); gg.fillRect(box.x0 + box.w * 0.07, box.y0 + box.h * 0.485, box.w * 0.86, box.h * 0.03); }); P.innerShade('#8a6a44', { alpha: 0.3, blurPx: 6 }); };
  const win = popup(P2.shape.rect(3.6, 3.0), framePaint, { x, z: z + 0.30, order: 26 });
  win.group.position.y = 1.15;
  H.glowing(win.group);
  const curtainPaint = (col) => (P) => { const { box } = P; P.gradient(P2.shade(col, 0.10), P2.shade(col, -0.14), 0.3); P.felt(0.7); P.marks('scallop', { color: P2.shade(col, -0.3), alpha: 0.45, size: 0.09 }); P.innerShade(P2.shade(col, -0.5), { alpha: 0.3, blurPx: 5 }); };
  const hem = []; for (let i = 0; i <= 12; i++) hem.push([-0.58 + i / 12 * 1.16, 0.05 + 0.09 * (0.5 + 0.5 * Math.sin(i / 12 * Math.PI * 3))]);
  const panel = [...hem, [0.58, 1.9], [-0.58, 1.9]];
  for (const sx of [-1, 1]) popup(panel, curtainPaint('#d98a94'), { x: x + sx * 1.24, z: z + 0.48, order: 28 }).group.position.y = 2.28;
  const sillPaint = (P) => { const { box, g } = P; P.fill(C.roof); P.draw((gg) => { gg.fillStyle = C.flower; for (let i = 0; i < 6; i++) { const fx = box.x0 + box.w * (0.16 + i * 0.13), fy = box.y0 + box.h * 0.62; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; gg.beginPath(); gg.arc(fx + Math.cos(t) * box.w * 0.013, fy + Math.sin(t) * box.w * 0.013, box.w * 0.011, 0, 7); gg.fill(); } } }); P.innerShade(P2.shade(C.roof, -0.5), { alpha: 0.3, blurPx: 4 }); };
  popup(P2.shape.rect(3.7, 0.42), sillPaint, { x, z: z + 0.52, order: 29 }).group.position.y = 1.02;
}

// ================= 6. 小黄花（facing card：单卡正对相机，花头分层印刷） =================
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

// ================= 7. 车棚（built：立柱卡 + 斜顶卡 + 自行车卡） =================
{
  const [x, z] = SPOTS.shed;
  const postPaint = (P) => { const { box } = P; P.fill('#6d7a72'); P.marks('stripe', { color: '#4c574f', alpha: 0.4, size: 0.14 }); P.innerShade('#39423c', { alpha: 0.3, blurPx: 4 }); };
  for (const dx of [-3.1, 3.1]) for (const dz of [-1.3, 1.3]) popup(P2.shape.rect(0.22, 2.6), postPaint, { x: x + dx, z: z + dz, yaw: 0.2, order: 22 });
  const roofP = (P) => { const { box } = P; P.gradient(P2.shade('#7d8b84', 0.10), P2.shade('#7d8b84', -0.14), 0.4); P.felt(0.7); P.marks('stripe', { color: '#5a6860', alpha: 0.5, size: 0.055 }); P.innerShade('#46524b', { alpha: 0.3, blurPx: 6 }); };
  const roofCard = makeCard(P2.shape.rect(7.6, 3.6), { paint: roofP, paper: H.paper, seed: 67, pxPerUnit: 40 });
  roofCard.rotation.x = -Math.PI / 2 + 0.20; roofCard.position.set(x, 2.78, z); H.scene.add(roofCard);
  const bikePaint = (P) => { const { box, g } = P; P.draw((gg) => { gg.strokeStyle = '#a83c2e'; gg.lineWidth = box.w * 0.013; gg.lineCap = 'round';
    const wy = box.y0 + box.h * 0.30, r = box.h * 0.28, x1 = box.x0 + box.w * 0.24, x2 = box.x0 + box.w * 0.76, xm = box.x0 + box.w * 0.47, ym = box.y0 + box.h * 0.52;
    gg.beginPath(); gg.arc(x1, wy, r, 0, 7); gg.stroke(); gg.beginPath(); gg.arc(x2, wy, r, 0, 7); gg.stroke();
    gg.beginPath(); gg.moveTo(x1, wy); gg.lineTo(xm, ym); gg.lineTo(x2, wy); gg.moveTo(xm, ym); gg.lineTo(box.x0 + box.w * 0.66, box.y0 + box.h * 0.60); gg.lineTo(x2, wy); gg.moveTo(box.x0 + box.w * 0.66, box.y0 + box.h * 0.60); gg.lineTo(box.x0 + box.w * 0.70, box.y0 + box.h * 0.68); gg.moveTo(xm, ym); gg.lineTo(box.x0 + box.w * 0.42, box.y0 + box.h * 0.66); gg.stroke();
    gg.fillStyle = C.ink; gg.fillRect(box.x0 + box.w * 0.36, box.y0 + box.h * 0.66, box.w * 0.12, box.h * 0.035); }); P.innerShade('#5d5148', { alpha: 0.2, blurPx: 4 }); };
  popup(P2.shape.rect(3.4, 2.0), bikePaint, { x: x - 0.6, z: z + 0.2, order: 24 });
  popup(mound(2.4, 1.0, 6, 0.3), tuftPaint(C.lawn), { x: x + 3.4, z: z + 1.6, sway: 0.4 });
}

// ================= 8. 远山层（layered stack of sails：3–5 层、逐层变浅、层距 ~12%） =================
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

// ================= 9. 草丛花丛（layeredCard 灌木 + 草簇 + 小花卡簇） =================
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

// ================= 10. 雨幕件（layered 云卡 + paper-life streak 雨丝 + 地面水洼印刷） =================
let rainLife = null;
{
  const [x, z] = SPOTS.rain;
  const pole = makeCard(P2.shape.rect(0.14, 4.6), { paint: (P) => { P.fill('#7a6a55'); P.innerShade('#4c4132', { alpha: 0.3, blurPx: 3 }); }, paper: H.paper, seed: 71, pxPerUnit: 40 });
  pole.position.set(x - 2.2, 0, z - 0.3); H.scene.add(pole);
  const cloudPaint = (base) => (P) => { const { box } = P; P.gradient(P2.shade(base, 0.10), P2.shade(base, -0.14), 0.5); P.felt(0.85); P.layer((gg) => { gg.fillStyle = P2.shade(base, 0.17); gg.beginPath(); gg.ellipse(box.x0 + box.w * 0.38, box.y0 + box.h * 0.60, box.w * 0.26, box.h * 0.30, 0, 0, 7); gg.fill(); }, P2.shade(base, 0.17), { lip: 0.8 }); P.innerShade(P2.shade(base, -0.5), { alpha: 0.34, blurPx: 8 }); };
  const cloud = layeredCard([
    { pts: P2.roughen(mound(5.6, 2.2, 8, 0.30), rnd), paint: cloudPaint(P2.shade(C.cloud, -0.08)) },
    { pts: P2.roughen(mound(4.4, 1.7, 7, 0.26), rnd), paint: cloudPaint(C.cloud), z: 0.36 },
  ], H.cardOpts(x, z));
  const ch = popup(null, null, { node: cloud, height: 2.2, x, z, order: 30 });
  ch.group.position.y = 4.35;
  rainLife = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 97, wind: [0.25, 0.05], box: { w: 5.2, d: 3.4, h: 4.1 } });
  rainLife.fallers({ count: 130, cut: 'streak', streak: true, colors: [C.rain, '#a8c8d8', '#8fb8cc'], size: [0.10, 0.16], fall: [2.6, 3.6], land: 0.5 });
  rainLife.reset(new H.THREE.Vector3(x, 0, z));
  H.onStep((t, dt) => rainLife.update(dt, new H.THREE.Vector3(x, 0, z)));
  H.onRestart(() => rainLife.reset(new H.THREE.Vector3(x, 0, z)));
}

// ================= 11. 放晴太阳/虹（组合卡：虹弧+日轮一体轮廓 + 脚云 layered） =================
{
  const [x, z] = SPOTS.sunbow;
  const pts = [];
  const cx = 0, R1 = 4.7, R2 = 3.35;
  for (let i = 0; i <= 24; i++) { const a = Math.PI - i / 24 * Math.PI; pts.push([cx + Math.cos(a) * R1, Math.sin(a) * R1]); }
  pts.push([R2, 0]);
  for (let i = 24; i >= 0; i--) { const a = Math.PI - i / 24 * Math.PI; pts.push([cx + Math.cos(a) * R2, Math.sin(a) * R2]); }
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
  popup(mound(2.6, 1.1, 7, 0.3), (P) => { const { box } = P; P.gradient('#f8efdb', '#e8dcc2', 0.5); P.felt(0.85); P.innerShade('#c9b890', { alpha: 0.25, blurPx: 6 }); }, { x: x - 4.1, z: z + 0.5, sway: 0.3 });
  popup(mound(2.6, 1.1, 7, 0.3), (P) => { const { box } = P; P.gradient('#f8efdb', '#e8dcc2', 0.5); P.felt(0.85); P.innerShade('#c9b890', { alpha: 0.25, blurPx: 6 }); }, { x: x + 4.1, z: z + 0.5, sway: 0.3 });
}

// ================= 12. 地面片（prism 扁台 + 盖面印刷：草坪/跑道环/小路/花汀） =================
{
  const [x, z] = SPOTS.ground;
  const lidPaint = (P) => {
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
  const sidePaint = (P) => { const { box } = P; P.fill('#e9dfc6'); P.marks('dot', { color: '#cbbd9c', alpha: 0.4, size: 0.04, density: 0.5 }); P.innerShade('#b3a37f', { alpha: 0.25, blurPx: 5 }); };
  const slab = prismFold(P2.shape.rect(9.2, 6.4), { h: 0.3, roof: 'flat', center: true, paper: H.paper, seed: 83, print: H.cardOpts(x, z), paints: { wall: sidePaint, roof: lidPaint } });
  popup(null, null, { node: slab, height: 0.3, x, z });
  popup(mound(1.8, 0.9, 6, 0.32), tuftPaint(C.lawn), { x: x - 2.8, z: z + 1.4, sway: 0.5 });
  popup(mound(1.5, 0.7, 5, 0.32), bushPaint(C.lawnDeep, true), { x: x + 3.0, z: z + 1.2, sway: 0.5 });
}

// ---- 相机：总览 / 逐件近景（控制器缓动，守镜头规范：俯角 47°、长焦、推近克制） ----
const VIEWS = { overview: { t: [0, 1.5, -1], d: 100, p: 47, f: 1 } };
for (const k in SPOTS) { const [x, z, d, hy] = SPOTS[k]; VIEWS[k] = { t: [x, hy, z], d, p: 47, f: 0.55 }; }
VIEWS.ground.p = 52;
let goal = VIEWS.overview, cur = { t: new H.THREE.Vector3(0, 1.5, -1), d: 100, p: 47, f: 1, az: 0 };
VIEWS.swing.az = 0.7;
window.__setView = (name) => { if (VIEWS[name]) goal = VIEWS[name]; };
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
H.onStep((t) => { if (swingPivot) swingPivot.rotation.x = Math.sin(t * 1.35) * 0.26; });

H.start();
