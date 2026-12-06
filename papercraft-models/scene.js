// papercraft 模型样板评审页 — 《晴天》纸艺模型样板包 v2（按 xikhar/papercraft skill 方法施工）
// ============================================================================
// 纸艺规格卡（paper spec，本页所有件的统一依据）
// BRIEF      《晴天》校园 · 雨后初晴 · 怀念暖黄 × 雨青；评审页：每件独立立于中性地面，近距离机位逐件看工艺
// SUBJECT    43 件模型样板（主元素 12 + 主角 3 + 光源组 4 + 光演示 1 + 本体光源新增萤火虫 1 + 校园 16 + 天气 6）+ 夜景演示格 1，不组装整场
// HEROES     主角例外（Miller 2026-12-05 定版参考图 + 羊毛毡视频纠正）：人物不用纸片——真 3D 体积人偶（皮克斯式
//            Q 版比例与表情、表面全羊毛毡语言：纤维纹理 + sheen 柔散射 + fresnel 绒毛壳、分层眼、缕状体积发），
//            brief 优先于 skill 的 flat-sheet 默认；被否试验件（侧影/背影/共伞）已撤除
// STOCK      丝绒纸（植绒）：细密植绒噪点表面（无粗纤维）+ 材质 sheen 掠射绒光 + 全线印刷加深提饱和
//            —— Miller 2026-12-05 定版覆盖 skill 默认「never plush」（SKILL.md：brief 优先于默认）
// PALETTE    地面(中性) #ddd4bf / 草坪 #93b264 / 深绿 #5d8140 / 叶 #7fa653 / 小黄花 #f2b53a / 砖 #c08552
//            瓦 #b45a38 / 木 #8a5a34 / 雨云 #aebfca / 雨丝·天青 #7fb3c8 / 山远 #74987f / 奶油 #f6ead2 / 墨 #3a2c1c
//            月白 #dfe7f5 / 灯暖 #ffb070 / 玻璃青 #b9cdd6 / 校服蓝 #2e4059 / 花瓣粉 #e5a3b4 / 土壤 #6e4f30
// LIGHT      模板日光：key #ffdcb2 3.0（45–55° 高、偏轴 45–65°）、正面 fill #f2dcc2 0.8、leak #a0602c（暖琥珀影）
//            光必有源：纸面亮点只来自太阳/月亮/路灯/窗光（glow 件已登记，灯光池 H.lamp 随 mood 点亮）
// SELF-LIGHT 本体光源（Miller 2026-12-05 澄清：光从物件本体发出，不是外部打光）：透光窗（逐扇 glow 覆盖卡
//            + 窗下漏光卡 + 楼前光池，亮窗比例可控）、萤火虫（本体发光 + 光晕纸层 + 地面微光斑，缓漂移 + 呼吸）、
//            路灯透光头 + 同轴光池、月面柔光 + 星星闪烁——全部覆盖件不进 harness 全局登记，由文件末
//            本体光源驱动逐帧给值（基准 = 当前 mood 的 glow/lamp 插值）；夜景演示格可一键关本体光对照剪影
// MOODS      光演示簇三态 = harness 实测集：昼 day / 黄昏 dusk（key #ffb38a 3.2 低角、glow 1.1、lamp 6）/
//            夜 night（月光 key #c8d6ff 1.6、glow 1.4、lamp 4.5、leak #26368a 藏青）——印刷不变，只换光
// LENS       长焦 fov≈28、俯角 47°、锐带 ~36–45% 帧高、最大模糊 18px@1080（模板 PaperPost 定版值）
// PIECES     卡厚 0.08u（≈2.2% 主体高）；每件印刷 = 3–5 墨色、3+ 明度阶、P.layer 唇边+短影、P.rim 切边
//            （深棕线 + 仅受光侧 pale 高光，折边无切边）；结构按 structures.md 选型（见每件注释）
// MOTION     铰链升起（过冲 8–15%）；秋千摆锤、纸太阳升降、旗帜飘、蝴蝶振翅、纸飞机浮、雨丝/花瓣 paper-life
// BANNED     AI 生图、几何凑形、镜面/高光、灰黑阴影、贴纸白边、文字印刷、无源发光、书本/桌面入画
// ============================================================================
import { createHarness } from './harness.js';
import { GLTFLoader } from './loaders/GLTFLoader.js';
import { boxFold, prismFold, layeredCard, makeCard, imageCard } from 'papercraft/lib/paperkit-3d.js';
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
  bounds: { x0: -40, x1: 40, z0: -54, z1: 80 },
  roam: true, autoOpen: true,
});
const { P2 } = H;
const rnd = P2.rng(20251205);
const popup = (pts, paint, o = {}) => { if (o.yaw === undefined && !o.node) o.yaw = o.cross ? -0.42 : 0; return H.popup(pts, paint, o); }; // 评审页：卡面一律正对评审相机（harness 默认 autoYaw 按建场相机算，远排件会侧对镜头）
const T = H.THREE;

// ================= 本体光源基础设施（光从物件本体发出） =================
// 本体光覆盖件一律不进 harness 全局 glow 登记：建时把 setGlow 摘下自管，文件末的驱动钩子逐帧给值。
// 基准值与 harness MOODS 对齐（glow：昼 0.35 / 黄昏 1.1 / 夜 1.4；lamp：昼 0 / 黄昏 6 / 夜 4.5）。
const GLOWV = { day: 0.35, golden: 0.35, dusk: 1.1, night: 1.4 };
const LAMPV = { day: 0, golden: 0, dusk: 6, night: 4.5 };
const SELF = { schools: [], lamps: [], moons: [], stars: [], flies: [], lampOverrides: [] };
let selfMasterNS = 1, selfMasterNSGoal = 1;   // 夜景演示格「本体光开/关」总闸（缓动趋近，慢而稳）
let nsSchool = null, nsLampPos = null;        // 夜景演示格的教学楼控制器与路灯灯头世界坐标（驱动钩子用）
const stashGlow = (obj) => { const fns = []; obj.traverse((o) => { if (o.userData && o.userData.setGlow) { fns.push(o.userData.setGlow); o.userData.setGlow = undefined; } }); return fns; };
// 平铺 glow 光池/光斑卡：径向渐变印刷（rgb 淡暖）+ glow 通道径向白渐变；关光时只剩一层淡纸色
const poolPaint = (tint = '#e8d09c') => (P) => { const { box } = P; const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
  P.glow((gc) => { const gr = gc.createRadialGradient(cx, cy, 0, cx, cy, box.w * 0.5); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.38)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gc.fillStyle = gr; gc.fillRect(box.x0, box.y0, box.w, box.h); });
  P.draw((gg) => { const gr = gg.createRadialGradient(cx, cy, 0, cx, cy, box.w * 0.5); gr.addColorStop(0, tint); gr.addColorStop(0.6, P2.shade(tint, -0.05)); gr.addColorStop(1, P2.shade(tint, -0.13)); gg.fillStyle = gr; gg.fillRect(box.x0, box.y0, box.w, box.h); });
  P.felt(0.6); };
const flatGlowDisc = (rx, rz, paint, seed) => { const pts = circlePts(1, 30).map(([px, py]) => [px * rx, py * rz]); const m = makeCard(pts, { paint, paper: H.paper, seed, pxPerUnit: 28 }); m.rotation.x = -Math.PI / 2; m.castShadow = false; return m; };
// 月牙轮廓（双弧）与月面印刷：本体柔光 = glow 通道径向满月式渐变（只在月牙几何上显形）
const crescentPts = (R) => { const pts = []; for (let i = 0; i <= 22; i++) { const a = Math.PI * 0.36 + i / 22 * Math.PI * 1.28; pts.push([Math.cos(a) * R, Math.sin(a) * R]); } for (let i = 22; i >= 0; i--) { const a = Math.PI * 0.36 + i / 22 * Math.PI * 1.28; pts.push([Math.cos(a) * R + R * 0.4, Math.sin(a) * R * 0.8]); } return pts; };
const moonPaintF = (P) => { const { box } = P; P.gradient(P2.shade(C.moon, 0.06), P2.shade(C.moon, -0.14), 0.4); P.felt(0.7); P.marks('dot', { color: C.moonDeep, alpha: 0.35, size: 0.045, density: 0.4 });
  P.glow((gc) => { const cx = box.x0 + box.w * 0.38, cy = box.y0 + box.h * 0.55; const gr = gc.createRadialGradient(cx, cy, 0, cx, cy, box.w * 0.62); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0.15)'); gc.fillStyle = gr; gc.fillRect(box.x0, box.y0, box.w, box.h); });
  P.innerShade(P2.shade(C.moonDeep, -0.3), { alpha: 0.25, blurPx: 6 }); };
const moonHaloPaint = (P) => { const { box } = P; const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
  P.glow((gc) => { const gr = gc.createRadialGradient(cx, cy, 0, cx, cy, box.w * 0.5); gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gc.fillStyle = gr; gc.fillRect(box.x0, box.y0, box.w, box.h); });
  P.draw((gg) => { const gr = gg.createRadialGradient(cx, cy, 0, cx, cy, box.w * 0.5); gr.addColorStop(0, '#eef2fa'); gr.addColorStop(0.7, '#dde5f2'); gr.addColorStop(1, '#ccd6ea'); gg.fillStyle = gr; gg.fillRect(box.x0, box.y0, box.w, box.h); });
  P.felt(0.5); };
const starPtsG = (R) => { const p = []; for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i / 10 * Math.PI * 2, r = i % 2 ? R * 0.45 : R; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };
const starPaintG = (P) => { P.gradient('#f8efdb', '#e8d9ae', 0.5); P.felt(0.6); P.glow((gc) => { const { box } = P; gc.beginPath(); gc.arc((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, box.w * 0.16, 0, 7); gc.fill(); }); P.innerShade('#c9a86a', { alpha: 0.25, blurPx: 4 }); };

// ---- 样板位（x, z, 相机距, 焦点高） ----
const SPOTS = {
  sun: [-26, -48, 15, 4.2], moon: [-13, -48, 13, 3.4], stars: [0, -48, 14, 3.2], lamp: [13, -48, 13, 2.4], notes: [26, -48, 21, 2.8],
  school: [-8, -36, 40, 4.2], tree: [10, -36, 17, 3.2], gate: [23, -36, 30, 2.0],
  swing: [-26, -24, 22, 1.9], window: [-13, -24, 17.5, 2.6], flower: [0, -24, 10.5, 1.7], shed: [13, -24, 21, 2.2], mountains: [26, -24, 27, 2.8],
  bush: [-26, -12, 14, 1.5], sunbow: [-13, -12, 24, 2.6], ground: [0, -12, 22, 0.8], desk: [13, -12, 19, 1.1],
  flag: [-26, 0, 20, 3.4], hoop: [-13, 0, 15, 2.7], bars: [0, 0, 14, 1.7], bench: [13, 0, 13, 1.5], fence: [26, 0, 20, 1.7],
  board: [-26, 12, 16, 2.1], bike: [-13, 12, 13, 1.5], flowerbed: [0, 12, 15, 1.1], shrubR: [13, 12, 12, 1.7], shrubS: [26, 12, 12, 1.7],
  grass2: [-26, 24, 11, 1.3], grass3: [-13, 24, 11, 1.3], leafpile: [0, 24, 13, 0.9], plane: [13, 24, 13, 2.4], birds: [26, 24, 17, 4.0],
  butterfly: [-26, 36, 11, 1.7], cloud: [-13, 36, 20, 4.0], rain: [0, 36, 20, 2.6], puddle: [13, 36, 13, 0.6], umbrella: [26, 36, 15, 2.1],
  petals: [-26, 48, 18, 3.0],
  fireflies: [26, 54, 15, 1.6],
  boy: [-32, 58, 13, 1.55], girl: [-8, 58, 13, 1.55], heroes: [-20, 58, 17, 1.6],
  paperboy: [6, 58, 13, 1.6], papergirl: [17, 58, 13, 1.6],
  n06tex: [18, 66, 13, 1.55], n06geo: [30, 66, 13, 1.55],
  lightdemo: [0, 66, 68, 3.2], nightscene: [-24, 66, 62, 3.4],
};
for (const k in SPOTS) H.spots[k] = [SPOTS[k][0], SPOTS[k][1]];
H.printGround(({ washes, torn }) => {
  washes(['#e4dfd0', '#e0dac9', '#e6e0cf', '#ddd6c2']);
  for (const k in SPOTS) { const [x, z] = SPOTS[k]; const hw = k === 'lightdemo' || k === 'nightscene' ? 11.5 : k === 'mountains' || k === 'school' ? 7.2 : 5.4; const hh = k === 'lightdemo' || k === 'nightscene' ? 6.4 : 3.6; torn([[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([u, v]) => [x + u, z + v]), C.mat); }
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
// ---- 月亮件（本体光源升级）：月牙本体柔光 + 身后光晕纸层，光是月亮自己发的 ----
{
  const [x, z] = SPOTS.moon;
  poleCard(x, z - 0.2, 4.6, 0.13, '#5d6a86');
  const g = skyGroup(x, z, 3.6);
  cardIn(g, circlePts(2.35), moonHaloPaint, { dz: -0.3, seed: 111 });   // 光晕纸层（glow 通道径向渐变，夜里才显形）
  const m = cardIn(g, P2.roughen(crescentPts(1.55), rnd), moonPaintF, { seed: 109 });
  H.glowing(g);
  popup(mound(2.4, 1.0, 6, 0.3), tuftPaint(C.lawnDeep), { x: x + 1.4, z: z + 1.1, sway: 0.4 });
}
// ---- 星星件（本体光源升级）：三颗星卡，本体亮 + 慢闪烁（明暗交替，周期 ≥7s，逐颗手动驱动） ----
{
  const [x, z] = SPOTS.stars;
  [[-1.7, 3.1, 0.62], [0.1, 4.3, 0.85], [1.8, 3.5, 0.55]].forEach(([dx, h, R], i) => {
    poleCard(x + dx, z - 0.15, h, 0.09, '#5d6a86');
    const g = skyGroup(x + dx, z, h + R * 0.8);
    const s = cardIn(g, starPtsG(R), starPaintG, { seed: 113 + i * 2 });
    SELF.stars.push({ fns: stashGlow(s), ph: i * 1.93, sp: 0.8 + i * 0.17 });
  });
}
// ---- 路灯件：杆 + 灯臂 + 灯头（暖光晕纸层 + 发光灯芯），登记真实灯光池 ----
function buildLamp(x, z, k = 0.66, master = () => 1) {
  const g = new T.Group(); g.position.set(x, 0, z); H.scene.add(g);
  const iron = (P) => { P.fill('#4c574f'); P.marks('stripe', { color: '#333d37', alpha: 0.4, size: 0.16 }); P.innerShade('#232a26', { alpha: 0.3, blurPx: 3 }); };
  cardIn(g, P2.shape.rect(0.16, 3.4), iron, { seed: 127 });
  cardIn(g, P2.shape.rect(1.15, 0.15), iron, { dx: -0.45, dy: 3.32, seed: 129 });
  // 暖光晕：灯头后一层暖色圆片（纸层，不是屏幕光斑；小而暖，避免大白盘）——本体光源升级：加 glow 通道，夜里光晕由灯头本体透出
  const halo = cardIn(g, circlePts(0.60), (P) => { const { box, g: gg } = P; const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
    P.glow((gc) => { const gr = gc.createRadialGradient(cx, cy, 0, cx, cy, box.w * 0.5); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.62, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gc.fillStyle = gr; gc.fillRect(box.x0, box.y0, box.w, box.h); });
    const gr = gg.createRadialGradient(cx, cy, 0, cx, cy, box.w * 0.5); gr.addColorStop(0, 'rgba(255,186,92,0.95)'); gr.addColorStop(0.62, 'rgba(255,196,110,0.55)'); gr.addColorStop(1, 'rgba(255,205,130,0.18)'); gg.fillStyle = gr; gg.fillRect(box.x0, box.y0, box.w, box.h); }, { dx: -0.95, dy: 3.05, dz: -0.10, seed: 131 });
  const head = cardIn(g, P2.shape.rect(0.62, 0.78), (P) => { const { box } = P; P.fill('#3d4741'); P.layer((gg) => gg.fillRect(box.x0 + box.w * 0.16, box.y0 + box.h * 0.14, box.w * 0.68, box.h * 0.6), '#ffc45a', { lip: 0.5 }); P.glow((gc) => gc.fillRect(box.x0 + box.w * 0.16, box.y0 + box.h * 0.14, box.w * 0.68, box.h * 0.6)); P.draw((gg) => { gg.fillStyle = '#2c332e'; gg.fillRect(box.x0, box.y1 - box.h * 0.12, box.w, box.h * 0.12); }); P.innerShade('#14181a', { alpha: 0.3, blurPx: 4 }); }, { dx: -0.95, dy: 2.72, dz: 0.02, seed: 133 });
  // 地面光池：不用纸盘（近景硬边像金币）——下方 H.lamp 真实点光在地面自然成池，中心与灯头铅垂点严格同轴（x-0.95 / z+0.3）
  SELF.lamps.push({ headFns: stashGlow(head), haloFns: stashGlow(halo), master });
  H.lamp(x - 0.95, 3.05, z + 0.3, k, 9);
  return g;
}
{
  const [x, z] = SPOTS.lamp;
  buildLamp(x, z, 0.66);
  popup(mound(2.2, 0.9, 6, 0.3), tuftPaint(C.lawn), { x: x - 1.6, z: z + 1.0, sway: 0.4 });
}
// ---- 萤火虫（本体光源）：真萤火虫形态——极小亮芯（小球）+ 三层渐隐柔光晕（Sprite 径向渐变，边缘全透明），
//      不再是带纸边硬轮廓的圆盘卡；成群缓漂移 + 明暗呼吸（驱动接口 fns 不变）；地面微光斑同步 ----
const fireflyHaloTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const gc = cv.getContext('2d');
  const gr = gc.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(246,255,176,0.9)'); gr.addColorStop(0.28, 'rgba(226,247,143,0.42)'); gr.addColorStop(0.62, 'rgba(205,238,125,0.13)'); gr.addColorStop(1, 'rgba(200,235,120,0)');
  gc.fillStyle = gr; gc.fillRect(0, 0, 128, 128); const tx = new T.CanvasTexture(cv); return tx; })();
function buildFireflies(x, z, { n = 24, w = 7, d = 3.2, master = () => 1 } = {}) {
  const g = new T.Group(); g.position.set(x, 0, z); H.scene.add(g);
  const frnd = P2.rng(20251207);
  const items = [];
  for (let i = 0; i < n; i++) {
    const card = new T.Group();
    const coreMat = new T.MeshBasicMaterial({ color: '#f8ffc4' });
    const core = new T.Mesh(new T.SphereGeometry(0.034, 12, 10), coreMat); card.add(core);
    const haloMats = [];
    [[0.30, 0.50], [0.62, 0.26], [1.05, 0.12]].forEach(([sc, op]) => { const sm = new T.SpriteMaterial({ map: fireflyHaloTex, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending });
      const spr = new T.Sprite(sm); spr.scale.set(sc, sc, 1); card.add(spr); haloMats.push({ sm, op }); });
    const setGlow = (v) => { const k = Math.max(0, Math.min(1.6, v)); coreMat.color.setRGB(0.97 * Math.min(1, k + 0.25), 1.0 * Math.min(1, k + 0.25), 0.77 * Math.min(1, k * 0.9 + 0.18));
      for (const h of haloMats) h.sm.opacity = h.op * Math.min(1, k); };
    const hx = (frnd() - 0.5) * w, hz = (frnd() - 0.5) * d, hy = 0.7 + frnd() * 1.5;
    card.position.set(hx, hy, hz); g.add(card);
    items.push({ card, fns: [setGlow], hx, hy, hz, ph: frnd() * 6.28, ph2: frnd() * 6.28, sp: 0.5 + frnd() * 0.5 });
  }
  const spots = [];
  for (let i = 0; i < 7; i++) {
    const disc = flatGlowDisc(0.26 + frnd() * 0.18, 0.2 + frnd() * 0.14, poolPaint('#e6ebbc'), 430 + i);
    disc.position.set(x + (frnd() - 0.5) * w * 0.92, 0.05, z + (frnd() - 0.5) * d * 0.92); H.scene.add(disc);
    spots.push({ fn: stashGlow(disc)[0] || (() => {}), ph: frnd() * 6.28 });
  }
  SELF.flies.push({ items, spots, master });
  return g;
}
{
  const [x, z] = SPOTS.fireflies;
  buildFireflies(x, z, {});
  popup(mound(2.6, 1.0, 6, 0.3), tuftPaint(C.lawn), { x: x - 2.6, z: z + 0.9, sway: 0.4 });
  popup(mound(2.2, 0.85, 6, 0.3), tuftPaint(C.lawnDeep), { x: x + 2.8, z: z + 1.0, sway: 0.5 });
  popup(mound(1.8, 0.7, 5, 0.3), bushPaint(C.leafDeep, false), { x: x + 0.4, z: z + 1.5, sway: 0.35 });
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
const schoolFront = () => (P) => {
  const { box } = P;
  P.gradient(P2.shade(C.brick, 0.07), P2.shade(C.brick, -0.09), 0.5); P.felt(0.9);
  P.marks('brick', { color: P2.shade(C.brickDeep, -0.2), alpha: 0.42, size: 0.05 });
  P.layer((gg) => gg.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.07 + 1), P2.shade(C.brick, -0.24), { lip: 0.8 });
  for (const fy of [0.375, 0.695]) P.layer((gg) => gg.fillRect(box.x0 - 1, box.y0 + box.h * fy, box.w + 2, box.h * 0.032), P2.shade(C.brick, 0.22), { lip: 0.6 });
  const ww = box.w * 0.105, wh = box.h * 0.185;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    if (r === 0 && c === 2) continue;
    const x = box.x0 + box.w * (0.115 + c * 0.185), y = box.y0 + box.h * (0.135 + r * 0.315);
    paneDraw(P, x, y, ww, wh, false);   // 本体光源版：底印只画玻璃，亮窗由独立 glow 覆盖卡逐扇点亮（见 buildSchool）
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
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) paneDraw(P, box.x0 + box.w * (0.18 + c * 0.42), box.y0 + box.h * (0.135 + r * 0.315), ww, wh, false);
  P.innerShade(P2.shade(C.brick, -0.55), { alpha: 0.3, blurPx: 9 });
};
// 透光窗覆盖卡印刷：暗琥珀玻璃（关光即哑）+ glow 通道满窗——夜里光从窗本体透出；框线/十字与底印窗格同规格
const litPanePaint = (P) => { const { box } = P;
  P.layer((gg) => gg.fillRect(box.x0 - box.w * 0.07, box.y0 - box.w * 0.07, box.w * 1.14, box.h + box.w * 0.14), C.cream, { lip: 0.7 });
  P.glow((gc) => gc.fillRect(box.x0, box.y0, box.w, box.h));
  P.draw((gg) => { const gr = gg.createLinearGradient(0, box.y0, 0, box.y1); gr.addColorStop(0, P2.shade('#8a97a3', 0.06)); gr.addColorStop(0.55, '#8a97a3'); gr.addColorStop(1, P2.shade('#8a97a3', -0.14)); gg.fillStyle = gr; gg.fillRect(box.x0, box.y0, box.w, box.h); gg.fillStyle = 'rgba(255,255,255,0.16)'; gg.fillRect(box.x0, box.y0, box.w, box.h * 0.45); });
  P.draw((gg) => { gg.fillStyle = C.cream; gg.fillRect(box.x0 + box.w * 0.485, box.y0, box.w * 0.03, box.h); gg.fillRect(box.x0, box.y0 + box.h * 0.485, box.w, box.h * 0.03); });
  P.felt(0.5); };
// 窗下漏光卡印刷：上强下弱的暖漏光（glow 通道同梯度），rgb 近砖色融入墙面，关光几乎看不见
const spillPaint = (P) => { const { box } = P;
  P.glow((gc) => { const gr = gc.createLinearGradient(0, box.y0, 0, box.y1); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0.9)'); gc.fillStyle = gr; gc.fillRect(box.x0, box.y0, box.w, box.h); });
  P.draw((gg) => { const gr = gg.createLinearGradient(0, box.y0, 0, box.y1); gr.addColorStop(0, P2.shade(C.brick, -0.03)); gr.addColorStop(1, P2.shade(C.brick, 0.10)); gg.fillStyle = gr; gg.fillRect(box.x0, box.y0, box.w, box.h); });
  P.felt(0.85); };
function buildSchool(x, z, seed, master = () => 1) {
  const node = boxFold({ w: 11, d: 6.5, wallH: 6.4, roofH: 1.5, paper: H.paper, seed, print: H.cardOpts(x, z),
    paints: { front: schoolFront(), gable: schoolGable, roof: roofPaint } });
  // 透光窗组：每扇窗一张独立 glow 覆盖卡（贴正面 +z）+ 窗下一张漏光梯形卡；逐扇摘下 setGlow 自管，亮窗比例可控
  const paneFns = [], spillFns = [];
  const PW = 11 * 0.105, PH = 6.4 * 0.185;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    if (r === 0 && c === 2) continue;
    const lx = -5.5 + 11 * (0.115 + c * 0.185), lyb = 6.4 * (0.135 + r * 0.315);
    const pane = makeCard(P2.shape.rect(PW, PH), { paint: litPanePaint, paper: H.paper, seed: seed + 300 + (r * 5 + c), pxPerUnit: 40 });
    pane.position.set(lx + PW / 2, lyb, 0.14); pane.castShadow = false; node.add(pane);
    paneFns.push(stashGlow(pane)[0] || (() => {}));
    const hs = Math.min(1.3, lyb - 0.05), sw = PW * 0.62;
    const spill = makeCard([[-sw, 0], [sw, 0], [PW * 0.55, hs], [-PW * 0.55, hs]], { paint: spillPaint, paper: H.paper, seed: seed + 340 + (r * 5 + c), pxPerUnit: 28 });
    spill.position.set(lx + PW / 2, lyb - hs, 0.11); spill.castShadow = false; node.add(spill);
    spillFns.push(stashGlow(spill)[0] || (() => {}));
  }
  const h = popup(null, null, { node, height: 7.9, x, z, yaw: 0.0 });
  // 楼前地面光池：不用纸盘（硬边像金币），登记一盏真实点光——光池与任何地面自然相融；
  // 中心与窗列同轴（楼体中心线），强度由驱动钩子按亮窗比例逐帧覆写（见 SELF.lampOverrides）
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
  const clockFns = stashGlow(th.group);   // 钟面 glow 一并自管（与窗光同闸）
  const ctl = { paneFns, spillFns, clockFns, lampPos: [x, z + 2.6], lit: [], ratio: 0, master,
    setLit(ratio) { const n = this.paneFns.length; const key = (i) => (i * 2654435761 + seed * 40503) % 997; const order = this.paneFns.map((_, i) => i).sort((a, b) => key(a) - key(b)); const k = Math.round(ratio * n); this.lit = this.paneFns.map((_, i) => order.indexOf(i) < k); this.ratio = n ? k / n : 0; } };
  ctl.setLit(0.36);
  SELF.schools.push(ctl);
  return ctl;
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
// ---- 蝴蝶（返工版：薄翅分层印刷、细长分节身体、铰链开合振翅——停花收翅慢扇 / 起飞快扇 / 滞后弯曲） ----
let bflyStep = null;
{
  const [x, z] = SPOTS.butterfly;
  popup(mound(2.6, 1.2, 6, 0.3), bushPaint(C.lawnDeep, true, C.petal), { x, z: z + 0.6, sway: 0.5 });
  const root = skyGroup(x, z + 0.55, 1.32);
  const PERCH = { x, y: 1.32, z: z + 0.55 }, HOVER = { x, y: 2.2, z: z + 0.1 };
  // 翅膀轮廓（局部坐标：翅根在原点附近、向 +X 展开；前翅大、后翅小，两叶相连成一片）
  const wingPtsR = P2.shape.fromDrawing((gg) => {
    gg.save(); gg.translate(0.55, 1.00); gg.rotate(-0.30); gg.beginPath(); gg.ellipse(0, 0, 0.54, 0.34, 0, 0, 7); gg.fill(); gg.restore();
    gg.save(); gg.translate(0.42, 0.47); gg.rotate(0.35); gg.beginPath(); gg.ellipse(0, 0, 0.38, 0.28, 0, 0, 7); gg.fill(); gg.restore();
    gg.fillRect(-0.10, 0.52, 0.34, 0.38);
  }, { w: 2.4, h: 1.6, name: 'wing-thin' }).map(([px, py]) => [px + 0.06, py - 0.74]);
  const wingPaint = (base) => (P) => { const { box } = P;
    P.gradient(P2.shade(base, 0.16), P2.shade(base, -0.08), 0.45); P.felt(0.7);
    P.draw((gg) => {
      gg.strokeStyle = P2.rgba(P2.shade(base, -0.38), 0.5); gg.lineWidth = box.w * 0.006;
      const rx = box.x0 + box.w * 0.05, ry = box.y0 + box.h * 0.5;
      for (const [fx, fy] of [[0.52, 0.88], [0.76, 0.74], [0.88, 0.5], [0.62, 0.2], [0.84, 0.3]]) { gg.beginPath(); gg.moveTo(rx, ry); gg.lineTo(box.x0 + box.w * fx, box.y0 + box.h * fy); gg.stroke(); }
      gg.fillStyle = P2.rgba(C.cream, 0.85);
      gg.beginPath(); gg.ellipse(box.x0 + box.w * 0.56, box.y0 + box.h * 0.68, box.w * 0.10, box.h * 0.125, -0.3, 0, 7); gg.fill();
      gg.beginPath(); gg.ellipse(box.x0 + box.w * 0.43, box.y0 + box.h * 0.25, box.w * 0.065, box.h * 0.08, 0.3, 0, 7); gg.fill();
      gg.fillStyle = P2.rgba(C.flowerDeep, 0.85); gg.beginPath(); gg.arc(box.x0 + box.w * 0.56, box.y0 + box.h * 0.68, box.w * 0.026, 0, 7); gg.fill();
      gg.fillStyle = P2.rgba(P2.shade(base, -0.45), 0.7);
      for (const [fx, fy] of [[0.28, 0.94], [0.5, 0.98], [0.72, 0.92], [0.9, 0.74], [0.95, 0.5], [0.82, 0.1], [0.58, 0.04]]) { gg.beginPath(); gg.arc(box.x0 + box.w * fx, box.y0 + box.h * fy, box.w * 0.019, 0, 7); gg.fill(); }
    });
    P.innerShade(P2.shade(base, -0.45), { alpha: 0.3, blurPx: 4 }); };
  const mkWing = (mirror, seed) => {
    const pts = mirror ? wingPtsR.map(([px, py]) => [-px, py]) : wingPtsR;
    const card = makeCard(pts, { paint: wingPaint(mirror ? P2.shade(C.petal, -0.05) : C.petal), paper: H.paper, seed, pxPerUnit: 48, thickness: 0.028 });
    const bend = new T.Group(); bend.add(card);
    const pivot = new T.Group(); pivot.position.set(mirror ? -0.07 : 0.07, 0.58, 0); pivot.add(bend); root.add(pivot);
    return { pivot, bend };
  };
  const wR = mkWing(false, 279), wL = mkWing(true, 281);
  // 身体：细长分节 + 小头 + 双触角（一张连通卡，不再是梯形块）
  const bodyPts = P2.shape.fromDrawing((gg) => {
    gg.beginPath(); gg.ellipse(0, 0.40, 0.085, 0.36, 0, 0, 7); gg.fill();
    gg.beginPath(); gg.arc(0, 0.83, 0.115, 0, 7); gg.fill();
    gg.save(); gg.translate(0.03, 0.90); gg.rotate(0.5); gg.fillRect(-0.016, -0.02, 0.032, 0.36); gg.restore();
    gg.save(); gg.translate(-0.03, 0.90); gg.rotate(-0.5); gg.fillRect(-0.016, -0.02, 0.032, 0.36); gg.restore();
  }, { w: 0.9, h: 1.35, name: 'bfly-body' });
  const body = makeCard(bodyPts, { paint: (P) => { const { box } = P; P.fill('#4a3421'); P.felt(0.6);
    P.draw((gg) => { gg.fillStyle = P2.rgba(C.cream, 0.30); for (const f of [0.20, 0.34, 0.48]) gg.fillRect(box.x0, box.y0 + box.h * f, box.w, box.h * 0.05); });
    P.innerShade('#241708', { alpha: 0.35, blurPx: 3 }); }, paper: H.paper, seed: 283, pxPerUnit: 48, thickness: 0.04 });
  root.add(body);
  // 振翅驱动：相位累加（转速随状态缓变）+ 开合角；bend 组低通跟随出滞后弯曲感
  const S = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  const poseQ = new URLSearchParams(location.search).get('bfly');
  let phase = 0, aLag = 1.35;
  const setWings = (A, F) => {
    wR.pivot.rotation.set(0, F * 0.38, A); wL.pivot.rotation.set(0, -F * 0.38, -A);
    wR.bend.rotation.z = aLag * 0.08; wL.bend.rotation.z = -aLag * 0.08;
  };
  bflyStep = (t, dt) => {
    if (poseQ) { // 截图冻结姿态：closed 收翅 / half 半开 / open 全开
      const P0 = poseQ === 'closed' ? [1.35, 0.5, PERCH] : poseQ === 'half' ? [0.55, 0.3, { x, y: 1.85, z: z + 0.3 }] : [0.03, 0, HOVER];
      aLag += (P0[0] - aLag) * 0.4; setWings(P0[0], P0[1]);
      root.position.set(P0[2].x, P0[2].y, P0[2].z); root.rotation.set(0, 0, 0); return;
    }
    const cyc = t % 16;
    const fly = S(6.6, 8.0, cyc) * (1 - S(13.2, 14.6, cyc));            // 起飞包络（16s 循环）
    phase += dt * (2.2 + fly * 26);                                     // 相位速度：停歇慢、飞起快
    const flapFast = 0.55 + 0.45 * Math.sin(phase);
    const slowPulse = Math.pow(Math.max(0, Math.sin(t * 0.85)), 6) * 0.5; // 停歇偶发慢扇
    const perched = cyc < 6.6 || cyc > 14.6;
    const A = perched ? 1.35 - slowPulse : (0.35 + 0.65 * fly) * flapFast + (1 - fly) * 0.88;
    const F = Math.min(1, Math.max(0, A / 1.35)) * (perched ? 0.5 : 0.35 + 0.65 * fly * 0.6);
    aLag += (A - aLag) * Math.min(1, dt * 9);
    setWings(A, F);
    root.position.set(
      PERCH.x + Math.sin(t * 0.62) * 0.55 * fly,
      PERCH.y + (HOVER.y - PERCH.y) * fly + fly * Math.sin(phase - 0.7) * 0.07 + (1 - fly) * Math.sin(t * 1.3) * 0.012,
      PERCH.z + (HOVER.z - PERCH.z) * fly + Math.cos(t * 0.47) * 0.3 * fly);
    root.rotation.z = Math.sin(t * 0.5) * 0.04 * fly;
    root.rotation.x = -0.06 * fly;
  };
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

// ================= 主角（真 3D Q 版人偶：体积建模，推翻印刷脸纸片人） =================
// Miller 2026-12-05 定版参考：皮克斯式 3D 人偶——大头小身约 2.5 头身、立体体积、脸有真表情（大眼分层：
// 眼白/虹膜/瞳孔/高光、雀斑、腮红、鼻头微红）、头发分缕体积块、衣服立体剪裁；表面全按羊毛毡定格视频纠正：
// 物件本身是羊毛毡——形体圆润无硬边、表面真实纤维丝（多向细丝 + 双色混纺）、轮廓 fresnel 绒毛亮边、光柔散射。
// 造型：男孩温和微笑（棕色卷发）+ 女孩灵动（黑长发 + 黄耳机配件），均穿《晴天》校园校服 + 红领巾。
// 结构：颈/肩/肘/髋枢轴分组；动作三段沿用——站立轻晃（idle）/ 原地踏步（walk）/ 挥手（wave）。
const heroFreeze = new URLSearchParams(location.search).get('hero'); // wave | walk（截图冻结）
const heroSpin = parseFloat(new URLSearchParams(location.search).get('spin') || '0') || 0; // 截图用：主角整体转角
// ---- 羊毛毡表面（Miller 2026-12-05 纠正定版：物件本身就是羊毛毡，不是贴图/印刷） ----
// 三层语言：①毡面纹理——多向细纤维丝 + 双色混纺斑（非织纹、非印刷点阵），同图作 bump 让光在纤维里散；
// ②MeshPhysicalMaterial 的 sheen——纤维层柔散射；③fresnel 绒毛壳 2 层（只给主角）——轮廓毛茸茸不锋利。
function heroCanvas(size, fn) { const cv = document.createElement('canvas'); cv.width = cv.height = size; fn(cv.getContext('2d'), size); const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.colorSpace = T.SRGBColorSpace; return tx; }
function feltStrokes(g, s, n, cols, lMin, lMax, aMax, dirBase = null) { for (let i = 0; i < n; i++) { g.strokeStyle = cols[(Math.random() * cols.length) | 0]; g.globalAlpha = 0.05 + Math.random() * aMax; g.lineWidth = 0.7 + Math.random() * 0.9;
    const x = Math.random() * s, y = Math.random() * s, a = dirBase === null ? Math.random() * Math.PI * 2 : dirBase + (Math.random() - 0.5) * 1.1, l = lMin + Math.random() * (lMax - lMin);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } g.globalAlpha = 1; }
function feltSpeck(g, s, n, cols, aMax) { for (let i = 0; i < n; i++) { g.fillStyle = cols[(Math.random() * cols.length) | 0]; g.globalAlpha = Math.random() * aMax; const q = 1 + Math.random() * 2.4; g.fillRect(Math.random() * s, Math.random() * s, q, q); } g.globalAlpha = 1; }
const feltTex = (base, light, dark, dirBase = null) => heroCanvas(256, (g, s) => { g.fillStyle = base; g.fillRect(0, 0, s, s);
  feltSpeck(g, s, 1500, [light, dark], 0.13); feltStrokes(g, s, 5200, [light, dark, base], 3, 9, 0.16, dirBase); feltStrokes(g, s, 900, [light], 2, 5, 0.20, dirBase); });
const skinTex = feltTex('#eab184', '#f6cf9f', '#d1915c');
const navyTex = feltTex('#2e4059', '#46597a', '#22334a'), jeanTex = feltTex('#33506e', '#476a8c', '#27405a');
const feltMat = (map, felt, extra = {}) => { const m = new T.MeshPhysicalMaterial({ map, bumpMap: map, bumpScale: 0.35, roughness: 1.0, sheen: 0.85, sheenRoughness: 0.55, sheenColor: new T.Color(felt.color), ...extra }); m.userData.felt = felt; return m; };
const HM = {
  skin: feltMat(skinTex, { color: '#f5cf9f', thick: 0.022 }, { sheen: 0.5 }),
  skinPink: feltMat(feltTex('#efa87f', '#f8c39c', '#dd9060'), { color: '#ffd9bd', thick: 0.020 }),
  navy: feltMat(navyTex, { color: '#7d94b8', thick: 0.034 }),
  jean: feltMat(jeanTex, { color: '#7f9cc0', thick: 0.034 }),
  white: feltMat(feltTex('#f2ecdc', '#fffdf4', '#d9d2bd'), { color: '#fff6e0', thick: 0.030 }),
  red: feltMat(feltTex('#c23b2a', '#d65443', '#a02c1e'), { color: '#ff9a86', thick: 0.030 }),
  hairBoy: ['#6e4a2c', '#7d5636', '#5d3b22'].map((c) => feltMat(feltTex(c, '#96683f', '#4a2e1a', Math.PI / 2), { color: '#a87c4c', thick: 0.028 })),
  hairGirl: feltMat(feltTex('#282119', '#59493a', '#171310', Math.PI / 2), { color: '#77644f', thick: 0.028 }),
  cream: new T.MeshStandardMaterial({ color: '#efe6d0', roughness: 0.9 }),
  black: new T.MeshStandardMaterial({ color: '#26221f', roughness: 0.55 }),
  shoeCream: new T.MeshStandardMaterial({ color: '#e9e0cc', roughness: 0.8 }),
  brick: new T.MeshStandardMaterial({ color: '#b45a38', roughness: 0.85 }),
  eyeWhite: new T.MeshStandardMaterial({ color: '#fdfaf4', roughness: 0.32 }),
  irisBoy: new T.MeshStandardMaterial({ color: '#6e4525', roughness: 0.25 }),
  irisGirl: new T.MeshStandardMaterial({ color: '#3d2a1a', roughness: 0.25 }),
  pupil: new T.MeshStandardMaterial({ color: '#17100b', roughness: 0.2 }),
  hi: new T.MeshBasicMaterial({ color: '#ffffff' }),
  brow: new T.MeshStandardMaterial({ color: '#4a3220', roughness: 0.85 }),
  lid: new T.MeshStandardMaterial({ color: '#8a6844', roughness: 0.95 }),
  mouth: new T.MeshStandardMaterial({ color: '#9c4f38', roughness: 0.7 }),
  yellow: new T.MeshStandardMaterial({ color: '#f2c531', roughness: 0.5 }),
  yellowSoft: new T.MeshStandardMaterial({ color: '#f7d774', roughness: 0.6 }),
};
// ---- fresnel 绒毛壳（只给主角）：沿法线外推 + 噪点断丝 + 轮廓 fresnel 亮边，2 层 ----
const fuzzNoiseTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); const im = g.createImageData(256, 256);
  for (let i = 0; i < im.data.length; i += 4) { const v = 90 + Math.random() * 165; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; return tx; })();
function fuzzShell(geo, felt, layer) {
  const mat = new T.ShaderMaterial({
    uniforms: { uColor: { value: new T.Color(felt.color) }, uNoise: { value: fuzzNoiseTex }, uThick: { value: felt.thick * (layer ? 1.0 : 0.45) }, uLayer: { value: layer }, uAlpha: { value: layer ? 0.17 : 0.30 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; uniform float uThick;\nvoid main(){ vUv = uv; vec3 p = position + normal * uThick; vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; uniform vec3 uColor; uniform sampler2D uNoise; uniform float uLayer; uniform float uAlpha;\nvoid main(){ float fr = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.3); float n = texture2D(uNoise, vUv * 6.0).r; float cut = uLayer * 0.40; float a = uAlpha * fr * smoothstep(cut, cut + 0.32, n); if (a < 0.004) discard; gl_FragColor = vec4(uColor, a); }',
    transparent: true, depthWrite: false });
  const m = new T.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = false; return m; }
function addFuzz(root) { const jobs = []; root.traverse((o) => { if (o.isMesh && o.material && o.material.userData && o.material.userData.felt) jobs.push(o); });
  for (const o of jobs) for (let l = 0; l < 2; l++) { const s = fuzzShell(o.geometry, o.material.userData.felt, l); s.position.copy(o.position); s.rotation.copy(o.rotation); s.scale.copy(o.scale); o.parent.add(s); } }
const blushTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(243,120,118,0.85)'); gr.addColorStop(0.55, 'rgba(243,130,120,0.38)'); gr.addColorStop(1, 'rgba(243,130,120,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(cv); })();
const freckTex = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const g = cv.getContext('2d'); const rr = P2.rng(777);
  for (let i = 0; i < 60; i++) { const x = 18 + rr() * 220, y = 14 + rr() * 68, w = Math.exp(-(((x - 128) / 95) ** 2)) * Math.exp(-(((y - 48) / 34) ** 2)); if (rr() > w) continue;
    g.fillStyle = 'rgba(122,70,34,0.9)'; g.beginPath(); g.arc(x, y, 1.5 + rr() * 1.8, 0, 7); g.fill(); } return new T.CanvasTexture(cv); })();
// ---- 几何工具：分件合并（同材质多块 → 一件网格） ----
function mergeParts(parts) { const pos = [], nor = [], uv = []; const M = new T.Matrix4(), NM = new T.Matrix3(), V = new T.Vector3(), NV = new T.Vector3(), E = new T.Euler();
  for (const p of parts) { const g0 = p.g.index ? p.g.toNonIndexed() : p.g;
    M.makeRotationFromEuler(E.set(p.rx || 0, p.ry || 0, p.rz || 0)); M.scale(V.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1)); M.setPosition(p.x || 0, p.y || 0, p.z || 0); NM.getNormalMatrix(M);
    const pa = g0.attributes.position, na = g0.attributes.normal, ua = g0.attributes.uv;
    for (let i = 0; i < pa.count; i++) { V.fromBufferAttribute(pa, i).applyMatrix4(M); pos.push(V.x, V.y, V.z); NV.fromBufferAttribute(na, i).applyMatrix3(NM).normalize(); nor.push(NV.x, NV.y, NV.z); uv.push(ua ? ua.getX(i) : 0, ua ? ua.getY(i) : 0); } }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); out.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return out; }
const sph = (r, w = 20, h = 14) => new T.SphereGeometry(r, w, h);
const hmesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; };
// 头型雕塑：球体逐顶点塑形——腮帮鼓、下巴收、额头微饱、脑后略扁
function headGeo() { const g = new T.SphereGeometry(0.52, 56, 40); const pa = g.attributes.position; const V = new T.Vector3();
  for (let i = 0; i < pa.count; i++) { V.fromBufferAttribute(pa, i); const ny = V.y / 0.52;
    let w = 1 + 0.095 * Math.exp(-(((ny + 0.10) / 0.30) ** 2));
    if (ny < -0.45) w -= 0.30 * Math.min(1, (-ny - 0.45) / 0.55);
    if (ny > 0.35) w += 0.03;
    V.x *= w; V.z *= (V.z < -0.05 ? w * 0.95 : w); V.y *= 1.07;
    pa.setXYZ(i, V.x, V.y, V.z); }
  g.computeVertexNormals(); return g; }
function buildHead(girl, headG) {
  hmesh(headGeo(), HM.skin, headG);
  const irisM = girl ? HM.irisGirl : HM.irisBoy, eyeS = girl ? 1.10 : 1.0;
  for (const s of [-1, 1]) {
    const eye = new T.Group(); eye.position.set(0.185 * s, 0.03, 0.450); eye.rotation.y = -0.16 * s; eye.rotation.x = -0.12; headG.add(eye);
    const ball = hmesh(sph(0.100, 24, 18), HM.eyeWhite, eye); ball.scale.set(eyeS, eyeS * 1.22, eyeS * 0.66);
    const iris = hmesh(sph(0.063, 20, 14), irisM, eye, 0, 0.002, 0.050 * eyeS); iris.scale.set(1, 1.18, 0.42);
    const pup = hmesh(sph(0.033, 16, 12), HM.pupil, eye, 0, 0.002, 0.066 * eyeS); pup.scale.set(1, 1.22, 0.38);
    const hi1 = hmesh(sph(0.0155, 8, 8), HM.hi, eye, -0.022, 0.034, 0.076 * eyeS); hi1.castShadow = false;
    const hi2 = hmesh(sph(0.008, 8, 8), HM.hi, eye, 0.020, -0.022, 0.070 * eyeS); hi2.castShadow = false;
    const lid = hmesh(new T.TorusGeometry(0.102 * eyeS, 0.0052, 8, 24, Math.PI * 0.62), HM.lid, eye, 0, 0.055, 0.024); lid.rotation.z = Math.PI * 0.19; lid.scale.set(1, 1.18, 1);
    const browCurve = new T.QuadraticBezierCurve3(new T.Vector3(-0.088, 0, 0), new T.Vector3(0, girl ? 0.034 : 0.027, 0.012), new T.Vector3(0.088, 0.005, 0));
    const brow = hmesh(new T.TubeGeometry(browCurve, 12, girl ? 0.0090 : 0.0100, 6), HM.brow, headG, 0.185 * s, girl ? 0.222 : 0.212, 0.462); brow.scale.set(1, 0.62, 1); brow.rotation.y = -0.17 * s; brow.rotation.z = 0.03 * s;
    const ear = hmesh(sph(0.098, 18, 14), HM.skin, headG, 0.545 * s, -0.03, -0.01); ear.scale.set(0.48, 0.80, 0.62);
    const earIn = hmesh(sph(0.052, 14, 10), HM.skinPink, headG, 0.580 * s, -0.03, 0.012); earIn.scale.set(0.30, 0.58, 0.42);
    const blush = new T.Mesh(new T.CircleGeometry(0.088, 20), new T.MeshBasicMaterial({ map: blushTex, transparent: true, depthWrite: false, opacity: 0.6 }));
    blush.position.set(0.375 * s, -0.125, 0.468); blush.rotation.y = 0.74 * s; blush.rotation.x = -0.08; headG.add(blush);
  }
  const nose = hmesh(sph(0.055, 16, 12), HM.skinPink, headG, 0, -0.072, 0.530); nose.scale.set(0.92, 0.74, 0.82);
  const mouthCurve = new T.QuadraticBezierCurve3(new T.Vector3(girl ? -0.058 : -0.078, 0, 0), new T.Vector3(0, girl ? -0.042 : -0.054, 0.014), new T.Vector3(girl ? 0.058 : 0.078, 0.007, 0));
  const mouth = hmesh(new T.TubeGeometry(mouthCurve, 16, 0.0105, 6), HM.mouth, headG, 0, -0.178, 0.520); mouth.scale.set(1, 0.66, 1);
  const freck = new T.Mesh(new T.CylinderGeometry(0.578, 0.578, 0.125, 24, 1, true, -0.37, 0.74), new T.MeshBasicMaterial({ map: freckTex, transparent: true, depthWrite: false, opacity: 0.75 }));
  freck.position.set(0, -0.030, 0); headG.add(freck);
}
function boyHairG(seed) {
  const rr = P2.rng(seed); const byMat = [[], [], []];
  byMat[0].push({ g: sph(0.55, 28, 20), x: 0, y: 0.10, z: -0.10 });
  for (let i = 0; i < 30; i++) { const th = rr() * Math.PI * 2, ph = Math.acos(1 - rr() * 0.92); let dx = Math.sin(ph) * Math.cos(th), dy = Math.cos(ph), dz = Math.sin(ph) * Math.sin(th);
    if (dz > 0.30 && dy < 0.38) { dz = 0.30; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; }
    const r = 0.095 + rr() * 0.07, R = 0.50 + rr() * 0.05;
    byMat[(rr() * 3) | 0].push({ g: sph(r, 14, 10), x: dx * R, y: 0.06 + dy * R, z: -0.06 + dz * R, sx: 1, sy: 0.82 + rr() * 0.25, sz: 1 }); }
  for (let i = 0; i < 6; i++) { const a = -0.85 + i * 0.34, r = 0.102 + rr() * 0.026;
    byMat[(rr() * 3) | 0].push({ g: sph(r, 14, 10), x: Math.sin(a) * 0.40, y: 0.362 + Math.cos(a * 0.7) * 0.045, z: 0.335 - Math.abs(Math.sin(a)) * 0.10, sy: 0.85 }); }
  const grp = new T.Group();
  byMat.forEach((parts, i) => { if (parts.length) hmesh(mergeParts(parts), HM.hairBoy[i], grp); });
  const curl1 = hmesh(new T.TorusGeometry(0.075, 0.030, 10, 20, 4.4), HM.hairBoy[1], grp, 0.06, 0.615, 0.04); curl1.rotation.set(1.15, 0.3, 0.6);
  const curl2 = hmesh(new T.TorusGeometry(0.055, 0.026, 10, 18, 4.0), HM.hairBoy[0], grp, -0.10, 0.585, -0.03); curl2.rotation.set(0.9, -0.4, 2.4);
  return grp;
}
function girlHairG() {
  const parts = [
    { g: sph(0.545, 28, 20), x: 0, y: 0.10, z: -0.05 },
    { g: sph(0.56, 28, 20), x: 0, y: -0.12, z: -0.145, sx: 1.03, sy: 1.38, sz: 1.0 },
    { g: new T.CapsuleGeometry(0.088, 0.42, 6, 12), x: 0.465, y: -0.30, z: 0.10, rz: -0.06 },
    { g: new T.CapsuleGeometry(0.088, 0.42, 6, 12), x: -0.465, y: -0.30, z: 0.10, rz: 0.06 },
    { g: new T.CapsuleGeometry(0.058, 0.28, 6, 10), x: 0.40, y: -0.20, z: 0.31, rz: -0.10 },
    { g: new T.CapsuleGeometry(0.058, 0.28, 6, 10), x: -0.40, y: -0.20, z: 0.31, rz: 0.10 },
  ];
  for (let i = 0; i < 5; i++) { const fx = -0.30 + i * 0.15; parts.push({ g: sph(0.115, 14, 10), x: fx, y: 0.335 - Math.abs(fx) * 0.10, z: 0.415 - Math.abs(fx) * 0.30, sx: 1.15, sy: 0.72, sz: 0.5 }); }
  const grp = new T.Group(); hmesh(mergeParts(parts), HM.hairGirl, grp);
  const ah1 = hmesh(new T.TorusGeometry(0.085, 0.013, 8, 18, 3.6), HM.hairGirl, grp, 0.03, 0.615, 0); ah1.rotation.set(0.4, 0, 0.5);
  const ah2 = hmesh(new T.TorusGeometry(0.055, 0.011, 8, 16, 3.2), HM.hairGirl, grp, -0.07, 0.63, -0.03); ah2.rotation.set(-0.3, 0.4, 2.2);
  const band = hmesh(new T.TorusGeometry(0.565, 0.034, 10, 36, Math.PI), HM.yellow, grp, 0, 0.03, 0); band.rotation.x = -0.07;
  for (const s of [-1, 1]) { const cup = hmesh(new T.CylinderGeometry(0.160, 0.160, 0.090, 24), HM.yellow, grp, 0.548 * s, -0.01, 0.01); cup.rotation.z = Math.PI / 2;
    const pad = hmesh(new T.CylinderGeometry(0.118, 0.118, 0.098, 20), HM.yellowSoft, grp, 0.548 * s, -0.01, 0.01); pad.rotation.z = Math.PI / 2;
    const btn = hmesh(new T.CylinderGeometry(0.045, 0.045, 0.104, 14), HM.yellowSoft, grp, 0.548 * s, -0.01, 0.01); btn.rotation.z = Math.PI / 2; }
  return grp;
}
function buildHero3D(girl, seedB) {
  const root = new T.Group(); const bob = new T.Group(); root.add(bob);
  const mkLeg = (side) => { const hip = new T.Group(); hip.position.set(0.155 * side, 0.64, 0); bob.add(hip);
    if (girl) { hmesh(new T.CapsuleGeometry(0.072, 0.34, 6, 12), HM.white, hip, 0, -0.29, 0);
      const shoe = hmesh(sph(0.096, 18, 12), HM.black, hip, 0, -0.60, 0.048); shoe.scale.set(0.84, 0.52, 1.38);
    } else { hmesh(new T.CapsuleGeometry(0.105, 0.34, 6, 14), HM.jean, hip, 0, -0.27, 0);
      hmesh(new T.CylinderGeometry(0.110, 0.112, 0.075, 16), HM.jean, hip, 0, -0.465, 0);
      const sole = hmesh(sph(0.105, 18, 12), HM.shoeCream, hip, 0, -0.618, 0.045); sole.scale.set(0.76, 0.30, 1.52);
      const upper = hmesh(sph(0.105, 18, 12), HM.shoeCream, hip, 0, -0.575, 0.038); upper.scale.set(0.74, 0.52, 1.48);
      const toe = hmesh(sph(0.07, 14, 10), HM.brick, hip, 0, -0.578, 0.155); toe.scale.set(0.95, 0.55, 0.8); }
    return hip; };
  const legL = mkLeg(-1), legR = mkLeg(1);
  const pelvis = hmesh(sph(0.30, 20, 14), girl ? HM.navy : HM.jean, bob, 0, 0.70, 0); pelvis.scale.set(1, 0.55, 0.80);
  const torso = hmesh(new T.CylinderGeometry(0.295, 0.35, 0.68, 28), HM.navy, bob, 0, 1.02, 0); torso.scale.set(1, 1, 0.80);
  const shoulders = hmesh(sph(0.315, 22, 16), HM.navy, bob, 0, 1.335, 0); shoulders.scale.set(1, 0.55, 0.82);
  const shirt = hmesh(sph(0.50, 22, 16), HM.white, bob, 0, 1.16, 0.205); shirt.scale.set(0.255, 0.40, 0.155);
  for (const s of [-1, 1]) { const col = hmesh(new T.BoxGeometry(0.115, 0.048, 0.020), HM.white, bob, 0.064 * s, 1.408, 0.230); col.rotation.set(-0.42, -0.42 * s, 0.12 * s);
    const btn = hmesh(sph(0.019, 10, 8), HM.black, bob, 0.148 * s, 1.06, 0.243); btn.castShadow = false;
    const btn2 = hmesh(sph(0.019, 10, 8), HM.black, bob, 0.150 * s, 0.90, 0.252); btn2.castShadow = false; }
  const knot = hmesh(sph(0.048, 12, 10), HM.red, bob, 0, 1.345, 0.262);
  const tail = hmesh(new T.ConeGeometry(0.088, 0.21, 14), HM.red, bob, 0, 1.205, 0.268); tail.rotation.x = Math.PI - 0.06;
  if (girl) { const skirtGeo = new T.CylinderGeometry(0.345, 0.52, 0.42, 48, 1, true); const pa = skirtGeo.attributes.position; const V = new T.Vector3();
    for (let i = 0; i < pa.count; i++) { V.fromBufferAttribute(pa, i); const a = Math.atan2(V.z, V.x); const k = 1 + 0.045 * Math.sin(a * 14); pa.setXYZ(i, V.x * k, V.y, V.z * k); }
    skirtGeo.computeVertexNormals();
    const skirtMat = feltMat(navyTex, { color: '#7d94b8', thick: 0.034 }, { side: T.DoubleSide });
    const skirt = hmesh(skirtGeo, skirtMat, bob, 0, 0.845, 0); skirt.scale.set(1, 1, 0.88);
    hmesh(new T.CylinderGeometry(0.348, 0.352, 0.075, 28), HM.navy, bob, 0, 1.055, 0).scale.set(1, 1, 0.86); }
  const mkArm = (side) => { const sh = new T.Group(); sh.position.set(0.335 * side, 1.30, 0); bob.add(sh);
    hmesh(new T.CapsuleGeometry(0.083, 0.20, 6, 12), HM.navy, sh, 0, -0.155, 0);
    const el = new T.Group(); el.position.set(0, -0.325, 0); sh.add(el);
    hmesh(new T.CapsuleGeometry(0.067, 0.155, 6, 12), HM.navy, el, 0, -0.125, 0);
    hmesh(new T.CylinderGeometry(0.071, 0.073, 0.05, 14), HM.white, el, 0, -0.238, 0);
    const hand = hmesh(sph(0.072, 14, 12), HM.skin, el, 0, -0.315, 0); hand.scale.set(0.9, 1.12, 0.92);
    sh.rotation.z = 0.10 * side; el.rotation.x = -0.12;
    return { sh, el }; };
  const armL = mkArm(-1), armR = mkArm(1);
  const neck = new T.Group(); neck.position.set(0, 1.40, 0); bob.add(neck);
  hmesh(new T.CylinderGeometry(0.088, 0.098, 0.15, 14), HM.skin, neck, 0, 0.03, 0);
  const headG = new T.Group(); headG.position.set(0, 0.545, 0); neck.add(headG);
  buildHead(girl, headG);
  headG.add(girl ? girlHairG() : boyHairG(seedB));
  addFuzz(bob);
  return { root, bob, neck, armL, armR, legL, legR };
}
const heroAnims = [];
function placeHero(girl, kind, x, z, ry, seedB, ph) {
  const h = buildHero3D(girl, seedB);
  h.root.position.set(x, 0, z); h.root.rotation.y = ry + heroSpin; H.scene.add(h.root);
  heroAnims.push({ ...h, kind, ph });
}
const heroSolo = new URLSearchParams(location.search).has('solo'); // 截图专用：主角挪到空地（原位被夜景演示学校挡镜头）
if (heroSolo) { placeHero(false, 'walk', -14, 47, 0, 301, 0); placeHero(true, 'wave', -1, 47, 0, 331, 0); placeHero(false, 'duoBoy', -8.48, 41.5, 0.16, 361, 1.2); placeHero(true, 'duoGirl', -6.52, 41.5, -0.16, 391, 2.5); }
else { const [bx, bz] = SPOTS.boy; placeHero(false, 'walk', bx, bz, 0, 301, 0);
  const [gx, gz] = SPOTS.girl; placeHero(true, 'wave', gx, gz, 0, 331, 0);
  const [hx, hz] = SPOTS.heroes; placeHero(false, 'duoBoy', hx - 0.98, hz, 0.16, 361, 1.2); placeHero(true, 'duoGirl', hx + 0.98, hz, -0.16, 391, 2.5); }
// ---- 纸片人立片（皮克斯定妆为身份锚的印刷立绘，imageCard：薄卡厚 + 轮廓投影 + kraft 背） ----
for (const [key, file] of [['paperboy', 'boy-paper.png'], ['papergirl', 'girl-paper.png']]) {
  const [px, pz] = SPOTS[key];
  const img = new Image();
  img.onload = () => { const card = imageCard(img, { height: 3.2, paper: H.paper, thickness: 0.08, rim: 0 }); card.position.set(px, 0, pz); H.scene.add(card); };
  img.onerror = () => { throw new Error('纸片人贴图加载失败：' + file); };
  img.src = './papercraft-models/paper-heroes/' + file;
}
const ss01 = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
H.onStep((t0) => {
  for (const h of heroAnims) {
    const frozen = heroFreeze === 'walk' ? 0.35 : heroFreeze === 'wave' ? 2.0 : null;
    const t = frozen !== null && (h.kind === 'walk' || h.kind === 'wave') ? frozen : t0;
    h.bob.rotation.set(0, 0, Math.sin(t * 0.85 + h.ph) * 0.016);
    h.bob.position.y = Math.sin(t * 1.7 + h.ph) * 0.010;
    h.neck.rotation.set(Math.sin(t * 0.45 + h.ph * 1.7) * 0.02, 0, Math.sin(t * 0.6 + h.ph) * 0.035);
    h.armL.sh.rotation.set(0, 0, -0.10); h.armR.sh.rotation.set(0, 0, 0.10);
    h.armL.el.rotation.set(-0.12, 0, 0); h.armR.el.rotation.set(-0.12, 0, 0);
    h.legL.rotation.set(0, 0, 0); h.legR.rotation.set(0, 0, 0);
    if (h.kind === 'walk') { const p = t * 5.2;
      h.legL.rotation.x = Math.sin(p) * 0.55; h.legR.rotation.x = -Math.sin(p) * 0.55;
      h.armL.sh.rotation.x = -Math.sin(p) * 0.38; h.armR.sh.rotation.x = Math.sin(p) * 0.38;
      h.armL.el.rotation.x = -0.25 - Math.max(0, Math.sin(p)) * 0.25; h.armR.el.rotation.x = -0.25 - Math.max(0, -Math.sin(p)) * 0.25;
      h.bob.position.y = Math.abs(Math.sin(p)) * 0.055; h.bob.rotation.x = 0.045; h.bob.rotation.z = Math.sin(p) * 0.03;
      h.neck.rotation.x = -0.03;
    } else if (h.kind === 'wave' || h.kind === 'duoGirl') {
      const per = h.kind === 'wave' ? 7 : 9, cyc = (t + h.ph) % per;
      const env = ss01(0.4, 1.1, cyc) * (1 - ss01(per - 3.4, per - 2.4, cyc));
      h.armR.sh.rotation.z = 0.10 + env * 2.05;
      h.armR.sh.rotation.x = env * Math.sin(t * 6.8 + 1.2) * 0.10;
      h.armR.el.rotation.z = env * (0.25 + Math.sin(t * 6.8) * 0.38);
      h.neck.rotation.z = -env * 0.06;
    } else if (h.kind === 'duoBoy') {
      h.armR.sh.rotation.x = Math.sin(t * 1.6 + h.ph) * 0.07; h.armL.sh.rotation.x = -Math.sin(t * 1.6 + h.ph) * 0.07;
      h.bob.position.y = Math.abs(Math.sin(t * 1.6 + h.ph)) * 0.018;
    }
  }
});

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

// ================= 夜景演示格（本体光源同框：透光窗 + 路灯 + 萤火虫 + 月亮；可关本体光对照剪影） =================
{
  const [x, z] = SPOTS.nightscene;
  buildGroundSlab(x, z, 19, 11, 211);
  nsSchool = buildSchool(x - 4.8, z - 1.0, 213, () => selfMasterNS);
  nsSchool.setLit(0.55);
  buildTree(x + 6.6, z - 1.8);
  buildLamp(x + 10.2, z + 1.6, 1.0, () => selfMasterNS);
  nsLampPos = [x + 10.2 - 0.95, z + 1.6 + 0.3];
  buildFireflies(x + 5.4, z + 1.6, { n: 22, w: 6.5, d: 3.0, master: () => selfMasterNS });
  const mg = skyGroup(x + 10.6, z + 0.6, 7.3);
  cardIn(mg, circlePts(1.9), moonHaloPaint, { dz: -0.3, seed: 401 });
  cardIn(mg, P2.roughen(crescentPts(1.35), rnd), moonPaintF, { seed: 403 });
  SELF.moons.push({ fns: stashGlow(mg), master: () => selfMasterNS });
  [[x - 9.5, 7.6, 0.5], [x - 6.8, 8.6, 0.38], [x + 3.4, 8.2, 0.44]].forEach(([sx, sy, R], i) => {
    const sg = skyGroup(sx, z + 1.0, sy);
    const s = cardIn(sg, starPtsG(R), starPaintG, { seed: 407 + i * 2 });
    SELF.stars.push({ fns: stashGlow(s), ph: 2.4 + i * 1.37, sp: 0.9 + i * 0.11, master: () => selfMasterNS });
  });
  popup(mound(2.4, 0.9, 6, 0.3), tuftPaint(C.lawn), { x: x + 3.4, z: z + 2.2, sway: 0.4 });
  popup(mound(2.0, 0.8, 6, 0.3), tuftPaint(C.lawnDeep), { x: x - 10.6, z: z + 1.8, sway: 0.45 });
}

// ================= n06 3D 对照（GLB 真模型，Miller 2026-12-06 拍板挂评审页自判 A/B） =================
// 两件均为 1.0u 高、脚底 y=0 的绑骨 GLB；统一放大到 ≈3.1u（与主角人偶同高）落在各自 SPOTS 地垫上，静帧绑骨姿势。
const GLB_PIECES = [['n06tex', './papercraft-models/n06-face25d-v42.glb'], ['n06geo', './papercraft-models/n06-jacket-geo-proof.glb']];
{
  const loader = new GLTFLoader();
  for (const [key, url] of GLB_PIECES) {
    const [x, z] = SPOTS[key];
    loader.load(url, (gltf) => {
      const obj = gltf.scene;
      const bb = new T.Box3().setFromObject(obj);
      const h = (bb.max.y - bb.min.y) || 1, s = 3.1 / h;
      obj.scale.setScalar(s);
      obj.position.set(x - (bb.min.x + bb.max.x) / 2 * s, -bb.min.y * s, z - (bb.min.z + bb.max.z) / 2 * s);
      obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      H.scene.add(obj);
      (window.__glbLoaded = window.__glbLoaded || []).push(key);
      (window.__glbObjects = window.__glbObjects || {})[key] = obj;
    }, undefined, (err) => { window.__glbErrors = window.__glbErrors || []; window.__glbErrors.push(key + ': ' + ((err && err.message) || err)); });
  }
}

// ---- 相机：总览 / 逐件近景 ----
const VIEWS = { overview: { t: [0, 1.5, 6], d: 168, p: 47, f: 1 } };
for (const k in SPOTS) { const [x, z, d, hy] = SPOTS[k]; VIEWS[k] = { t: [x, hy, z], d, p: 47, f: 0.55 }; }
VIEWS.ground.p = 52; VIEWS.puddle.p = 54; VIEWS.swing.p = 42; VIEWS.lightdemo.f = 0.85; VIEWS.nightscene.f = 0.85;
VIEWS.school.t[0] = -6.9; VIEWS.school.d = 48; // 楼体视觉中心略右于锚点，补正取景；竖屏需 48 才装得下 11 宽楼体
VIEWS.winlight = { ...VIEWS.school };   // 透光窗入口 = 教学楼机位 + 夜态（窗光只在夜里成立）
let goal = VIEWS.overview, cur = { t: new T.Vector3(0, 1.5, 6), d: 168, p: 47, f: 1, az: 0 };
window.__setView = (name) => { if (VIEWS[name]) goal = VIEWS[name];
  if (name === 'nightscene' || name === 'winlight' || name === 'fireflies' || name === 'lamp' || name === 'moon' || name === 'stars') { if (moodTo !== 'night') window.__setMood('night'); }
  else if (name !== 'lightdemo' && moodTo !== 'day') window.__setMood('day'); };
// n06 对照视图专属拖动旋转（本页相机控制器托管时 harness 自带拖动不生效，故为这两件补）：
// 横拖改方位角、竖拖改俯角，只在当前件为 n06 两件时响应，其余视图行为一律不变；平滑由相机控制器原有缓动负责。
let curPiece = 'overview';
const _setViewOrig = window.__setView;
window.__setView = (name) => { curPiece = name; _setViewOrig(name); };
const GLB_VIEW_KEYS = new Set(['n06tex', 'n06geo']);
let glbDrag = null;
addEventListener('pointerdown', (e) => { if (!GLB_VIEW_KEYS.has(curPiece)) return; if (e.target && e.target.closest && e.target.closest('.panel, #bottomBar, button')) return; glbDrag = { x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', (e) => { if (!glbDrag) return; const dx = e.clientX - glbDrag.x, dy = e.clientY - glbDrag.y; glbDrag = { x: e.clientX, y: e.clientY };
  goal.az = (goal.az || 0) - dx * 0.008; goal.p = Math.min(65, Math.max(28, goal.p - dy * 0.05)); });
addEventListener('pointerup', () => { glbDrag = null; });
addEventListener('pointercancel', () => { glbDrag = null; });
window.__glbView = () => ({ piece: curPiece, az: goal.az || 0, p: goal.p, errors: window.__glbErrors || [] });
window.__glbProbe = (key) => { const o = (window.__glbObjects || {})[key]; if (!o) return null; o.updateWorldMatrix(true, true); const bb = new T.Box3().setFromObject(o); return { pos: o.position.toArray().map((v) => +v.toFixed(3)), scale: o.scale.toArray().map((v) => +v.toFixed(3)), bbMin: bb.min.toArray().map((v) => +v.toFixed(2)), bbMax: bb.max.toArray().map((v) => +v.toFixed(2)) }; };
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
  if (bflyStep) bflyStep(t, dt);
  if (planeGroup) { planeGroup.position.y = 2.6 + Math.sin(t * 0.9) * 0.22; planeGroup.rotation.z = 0.10 + Math.sin(t * 0.7) * 0.05; }
  if (moodK < 1) { moodK = Math.min(1, moodK + dt / 1.4); const e = moodK * moodK * (3 - 2 * moodK); H.mixMood(moodFrom, moodTo, e); applySky(e); }
});

// ---- 本体光源驱动（注册在 mood 钩子之后：基准取已混合的 moodK 插值；全程缓动、无跳变） ----
const easeK = (k) => k * k * (3 - 2 * k);
const glowBase = () => { const a = GLOWV[moodFrom] ?? 0.35, b = GLOWV[moodTo] ?? 0.35; return a + (b - a) * easeK(moodK); };
const lampBase = () => { const a = LAMPV[moodFrom] ?? 0, b = LAMPV[moodTo] ?? 0; return a + (b - a) * easeK(moodK); };
H.onStep((t, dt) => {
  selfMasterNS += (selfMasterNSGoal - selfMasterNS) * Math.min(1, dt * 3.0);
  if (Math.abs(selfMasterNSGoal - selfMasterNS) < 0.002) selfMasterNS = selfMasterNSGoal;
  const g = glowBase();
  for (const s of SELF.schools) { const v = g * s.master();
    s.paneFns.forEach((fn, i) => fn(s.lit[i] ? v : 0));
    s.spillFns.forEach((fn, i) => fn(s.lit[i] ? v * 0.85 : 0));
    for (const fn of s.clockFns) fn(v); }
  for (const l of SELF.lamps) { const v = g * l.master();
    for (const fn of l.headFns) fn(v);
    for (const fn of l.haloFns) fn(v * 0.85); }
  for (const m of SELF.moons) { const v = g * (m.master ? m.master() : 1); for (const fn of m.fns) fn(v); }
  for (const st of SELF.stars) { const v = g * (st.master ? st.master() : 1) * (0.7 + 0.3 * Math.sin(t * 0.85 * st.sp + st.ph)); for (const fn of st.fns) fn(Math.max(0, v)); }
  for (const fl of SELF.flies) { const mst = fl.master();
    for (const it of fl.items) {
      it.card.position.set(it.hx + Math.sin(t * 0.11 * it.sp + it.ph) * 0.55 + Math.sin(t * 0.043 + it.ph2) * 0.3,
        it.hy + Math.sin(t * 0.17 * it.sp + it.ph2) * 0.22,
        it.hz + Math.cos(t * 0.09 * it.sp + it.ph) * 0.4);
      const b = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.15 * it.sp + it.ph * 3));
      for (const fn of it.fns) fn(g * mst * b * 1.6); }
    for (const sp2 of fl.spots) sp2.fn(g * mst * 0.38 * (0.7 + 0.3 * Math.sin(t * 0.5 + sp2.ph))); }
  if (nsLampPos && H.lampLights) for (const P of H.lampLights) { const dx = P.position.x - nsLampPos[0], dz = P.position.z - nsLampPos[1]; if (dx * dx + dz * dz < 9) P.intensity = lampBase() * (P.userData.k || 1) * selfMasterNS; }
  // 教学楼楼前点光（真实光池）：按亮窗比例逐帧覆写，位置与窗列同轴
  if (H.lampLights) for (const s of SELF.schools) for (const P of H.lampLights) { const dx = P.position.x - s.lampPos[0], dz = P.position.z - s.lampPos[1]; if (dx * dx + dz * dz < 9) P.intensity = lampBase() * (0.25 + 0.75 * (s.ratio || 0)) * s.master(); }
});
window.__setSelfLight = (on) => { selfMasterNSGoal = on ? 1 : 0; };
window.__setWinLit = (r) => { if (nsSchool) nsSchool.setLit(r); };
// 截图钩子（自验用）：?cap&view=<件>&mood=<态>&self=off&winlit=0.55；无头出帧帧数有限，直接吸附终态保证确定性
{ const Q = new URLSearchParams(location.search);
  if (Q.has('cap')) { const v = Q.get('view'); if (v) window.__setView(v); const md = Q.get('mood'); if (md) window.__setMood(md);
    const fc = Q.get('focus'); if (fc) { const [fx, fz, fd, fp, fy, faz] = fc.split(',').map(Number); goal = { t: [fx, fy || 1.45, fz], d: fd || 10, p: fp || 42, f: 0.62, az: faz || 0 }; }
    if (Q.get('self') === 'off') { selfMasterNSGoal = 0; selfMasterNS = 0; }
    if (Q.get('winlit') && nsSchool) nsSchool.setLit(parseFloat(Q.get('winlit')));
    let snapped = false;
    H.onStep(() => { if (snapped) return; snapped = true;
      moodK = 1; H.mixMood(moodTo, moodTo, 1); applySky(1);
      cur.t.set(goal.t[0], goal.t[1], goal.t[2]); cur.d = goal.d; cur.p = goal.p; cur.f = goal.f; cur.az = goal.az || 0; }); } }

H.start();
