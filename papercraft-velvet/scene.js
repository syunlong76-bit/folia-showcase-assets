// papercraft 材质对比页 — 现版粗纤维卡纸 vs 丝绒/毛毡质感（Miller A/B 判定用）
// ============================================================================
// 做法：同一场景、同一机位、同一光：每件样板左右并排各立一份，左 = 现版卡纸材质
// （harness 原纸 + 原色板 + 原纸光 Lambert），右 = 丝绒版（MeshPhysicalMaterial sheen
// 绒面 + 植绒纸面 + 加深提饱和色板 + 纸边收细）。两份用同一批 paint 函数、同一随机
// 流种子逐件复刻，印刷图案逐点一致，只许材质不同。
// 丝绒参数（定版，写在评审页规格卡上）：
//   sheen 1.0 / sheenRoughness 0.52 / sheenColor #ffedd6，sheenColorMap = 本件印刷图
//   （绒光按印刷色逐像素着色）；纸光模型（wrap 0.3 / 暖琥珀 leak / 背透）从 Lambert
//   移植到 Physical 的 RE_Direct，漫反射仍是纸的死哑光，sheen 只加掠射一层绒光。
//   植绒纸面：细密绒噪（逐像素 ±8% 绒毛斑点 + 1–3px 微绒丝）替换长纤维纸纹；
//   法线强度 3 → 1.15、贴图单位 5 → 1.8（绒面细而软）。
//   色板：饱和 ×1.30、明度 ×0.88（近白 ×1.12 / ×0.95）；纸边 edgeWidth 0.08 → 0.035。
// 件：纸树 / 教学楼 / 小黄花 / 地面片 / 远山层 + 全景簇（楼＋树＋地面片拼合）。
// ============================================================================
import { createHarness } from './harness.js';
import { boxFold, prismFold, layeredCard, makeCard, crossCard, PAPER_LIGHT } from 'papercraft/lib/paperkit-3d.js';
import { normalMap as sheetNormal } from 'papercraft/lib/paperkit-2d.js';

// ---- 色板：原版（与 papercraft-models 完全一致） ----
const C0 = {
  ground: '#ddd4bf', wash: '#e7dec9', mat: '#efe7d2',
  lawn: '#93b264', lawnDeep: '#6d8f4c', leaf: '#7fa653', leafDeep: '#5d8140',
  flower: '#f2b53a', flowerDeep: '#d98e22', cream: '#f6ead2',
  brick: '#c08552', brickDeep: '#a06a3e', roof: '#b45a38', roofDeep: '#96482c',
  wood: '#8a5a34', woodDeep: '#6e4525', ink: '#3a2c1c',
  cloud: '#aebfca', cloudDeep: '#8fa3b0', rain: '#7fb3c8',
  mtnFar: '#8fae9d', mtnMid: '#74987f', mtnNear: '#5d8140',
  sun: '#f6c64a',
  frameBrown: '#7d6248', windowGlow: 'rgba(255,196,90,0.85)',
  slabSide: '#e9dfc6', slabSideDot: '#cbbd9c', slabPath: '#e8d9b0',
  cloudCream0: '#f8efdb', cloudCream1: '#e8dcc2', cloudShade: '#c9b890',
};
const RAINBOW0 = ['#d96a4e', '#eda83e', '#f2d06b', '#7fa653', '#5e8f86'];

// ---- 丝绒色板：同色相，饱和提、明度压（绒面吸光，颜色沉而润） ----
function deepen(hex, sMul = 1.30, lMul = 0.88) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex); if (!m) return hex;
  const n = parseInt(m[1], 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) h = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h /= 6; }
  s = Math.min(1, s * sMul); const l2 = Math.max(0.04, l * lMul);
  const q = l2 < 0.5 ? l2 * (1 + s) : l2 + s - l2 * s, p = 2 * l2 - q;
  const f = (t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; };
  const to = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  return '#' + [to(f(h + 1 / 3)), to(f(h)), to(f(h - 1 / 3))].map((v) => v.toString(16).padStart(2, '0')).join('');
}
const CV = {};
for (const k in C0) { const v = C0[k]; CV[k] = /^#/.test(v) ? (k === 'cream' || k === 'cloudCream0' || k === 'slabSide' ? deepen(v, 1.12, 0.95) : deepen(v)) : v; }
const RAINBOWV = RAINBOW0.map((h) => deepen(h, 1.22, 0.90));

// ---- 毛毡色板：降饱和、往柔和走（毡色粉而闷，不加深、不提艳） ----
function soften(hex) {
  const d = deepen(hex, 0.70, 1.02); // 先借 HSL 通道降饱和
  const n = parseInt(d.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b); // 再掺 14% 自身明度灰 = 粉雾感
  const mixv = (v) => Math.max(0, Math.min(255, Math.round(v * 0.86 + lum * 0.14)));
  return '#' + [mixv(r), mixv(g), mixv(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
const CF = {};
for (const k in C0) { const v = C0[k]; CF[k] = /^#/.test(v) ? soften(v) : v; }

const H = createHarness({
  ground: C0.ground, stock: '#f7efdd',
  view: { pitch: 47, dist: 66, target: [-33, 2.2, -24], closer: 1.9 },
  bounds: { x0: -64, x1: 64, z0: -40, z1: 40 },
  roam: true, autoOpen: true,
});
const { P2, THREE } = H;

// ================= 植绒纸面（替换长纤维纸纹） =================
function feltSheet({ size = 512, color = '#f7efdd', seed = 20251206, noiseAmp = 0.17, strandDiv = 7, strandMax = 2.2, lightShare = 0.62, flecks = 0 } = {}) {
  const r = P2.rng(seed);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, size, size);
  // 柔和云斑（绒的密度不均，低幅）
  for (let i = 0; i < 240; i++) {
    const x = r() * size, y = r() * size, rad = 24 + r() * 76, light = r() < 0.5;
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
      gr.addColorStop(0, light ? `rgba(255,252,243,${0.045 + r() * 0.04})` : `rgba(112,92,62,${0.04 + r() * 0.035})`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x + ox, y + oy, rad, 0, 7); g.fill();
    }
  }
  // 逐像素绒毛斑点（短绒的颗粒感）
  const img = g.getImageData(0, 0, size, size), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * noiseAmp, w = (r() - 0.5) * 0.035;
    d[i] = Math.max(0, Math.min(255, d[i] * (1 + n + w)));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] * (1 + n)));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] * (1 + n - w)));
  }
  g.putImageData(img, 0, 0);
  // 混纺杂色斑（毛毡专用 flecks>0）：双色小斑掺进任何印刷色，形成混纺毡面
  for (let i = 0; i < flecks; i++) {
    const x = r() * size, y = r() * size, rx = 0.8 + r() * 2.6, ry = rx * (0.5 + r() * 0.6);
    g.fillStyle = r() < 0.52 ? `rgba(255,246,224,${0.06 + r() * 0.09})` : `rgba(66,58,44,${0.05 + r() * 0.08})`;
    g.beginPath(); g.ellipse(x, y, rx, ry, r() * 3, 0, 7); g.fill();
  }
  // 微绒丝：1–3 px、密、低透明（长纤维在这里不存在）
  const n = Math.round(size * size / strandDiv);
  g.lineCap = 'round'; g.lineWidth = 0.7;
  for (let i = 0; i < n; i++) {
    const x = r() * size, y = r() * size, a = r() * Math.PI * 2, len = 0.8 + r() * strandMax;
    g.strokeStyle = r() < lightShare ? `rgba(255,253,246,${0.05 + r() * 0.08})` : `rgba(105,86,58,${0.04 + r() * 0.06})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
    if (x < 4 || y < 4 || x > size - 4 || y > size - 4) { // 边缘回绕，保证可平铺
      const ox = x < 4 ? size : x > size - 4 ? -size : 0, oy = y < 4 ? size : y > size - 4 ? -size : 0;
      g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len); g.stroke();
    }
  }
  return c;
}
const feltPaper = (() => {
  const sheet = feltSheet({});
  const aniso = H.renderer.capabilities.getMaxAnisotropy();
  const mk = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.repeat.set(1 / 1.8, 1 / 1.8); return t; };
  return { sheet, map: mk(sheet, true), normalMap: mk(sheetNormal(sheet, 1.15), false), unitsPerTile: 1.8 };
})();

// ---- 毛毡纸面：毡化纤维（更密、更短、交缠）＋双色混纺斑＋更强的哑光凹凸 ----
const woolPaper = (() => {
  const sheet = feltSheet({ seed: 20251207, noiseAmp: 0.26, strandDiv: 4.2, strandMax: 1.6, lightShare: 0.54, flecks: 3200 });
  const aniso = H.renderer.capabilities.getMaxAnisotropy();
  const mk = (cv, srgb, rep) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.repeat.set(rep, rep); return t; };
  return { sheet, map: mk(sheet, true, 1 / 2.6), normalMap: mk(sheetNormal(sheet, 1.7), false, 1 / 2.6), unitsPerTile: 2.6 };
})();
// 毛毡凹凸贴图（灰度毡噪，作 bumpMap 覆到每块毛毡材质上，含侧边——纤维毛边从这里来）
const woolBump = (() => {
  const size = 256, r = P2.rng(20251208);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, size, size);
  const img = g.getImageData(0, 0, size, size), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = 128 + (r() - 0.5) * 92; d[i] = d[i + 1] = d[i + 2] = v; }
  g.putImageData(img, 0, 0);
  g.lineWidth = 0.8; g.lineCap = 'round';
  for (let i = 0; i < size * 26; i++) {
    const x = r() * size, y = r() * size, a = r() * Math.PI * 2, len = 1 + r() * 2.6, v = 96 + Math.round(r() * 64);
    g.strokeStyle = `rgba(${v},${v},${v},${0.25 + r() * 0.3})`;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 7);
  return t;
})();
// 毛毡化：材质仍是 paperkit 的全哑光 Lambert（构造上无任何方向性高光），只加毡面凹凸
function feltify(root) {
  const done = new Set();
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (done.has(m) || !m.isMeshLambertMaterial) continue;
      done.add(m);
      m.bumpMap = woolBump; m.bumpScale = 0.9; m.needsUpdate = true;
    }
  });
}

// ================= 丝绒材质：Physical + sheen，纸光模型移植 =================
let _lightsPatched = null;
function paperLightsChunk() { // 与 paperkit 内部同一补丁（截获阴影因子，让阴影漏世界色而非乘黑）
  if (_lightsPatched !== null) return _lightsPatched;
  const src = THREE.ShaderChunk.lights_fragment_begin;
  const key = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]';
  const at = src.indexOf(key);
  if (at < 0) { _lightsPatched = src; return src; }
  const end = src.indexOf(';', at) + 1;
  const call = src.slice(at + 'directLight.color *= '.length, end);
  _lightsPatched = src.slice(0, at) + 'gPaperShadow = ' + call + '\n#ifdef PAPERCRAFT_PCSS\ngPaperShadowT = orLitT;\n#else\ngPaperShadowT = gPaperShadow;\n#endif\n' + src.slice(end);
  return _lightsPatched;
}
const VELVET_PAPER = /* glsl */`
uniform float uPaperWrap; uniform vec3 uPaperLeak; uniform float uPaperTrans; uniform vec3 uPaperTransTint;
float gPaperShadow = 1.0; float gPaperShadowT = 1.0;
void RE_Direct_VelvetPaper( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  float nl = dot( geometryNormal, directLight.direction );
  float front = saturate( ( nl + uPaperWrap ) / ( 1.0 + uPaperWrap ) );
  vec3 irradiance = front * directLight.color * mix( uPaperLeak, vec3( 1.0 ), gPaperShadow );
  float back = saturate( ( - nl + 0.1 ) / 1.1 );
  irradiance += back * uPaperTrans * uPaperTransTint * directLight.color * gPaperShadowT;
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  #ifdef USE_SHEEN
    vec3 sheenIrr = front * directLight.color * gPaperShadow;
    sheenSpecularDirect += sheenIrr * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
  #endif
  gPaperShadow = 1.0; gPaperShadowT = 1.0;
}
void RE_IndirectDiffuse_VelvetPaper( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#undef RE_Direct
#define RE_Direct RE_Direct_VelvetPaper
#undef RE_IndirectDiffuse
#define RE_IndirectDiffuse RE_IndirectDiffuse_VelvetPaper
`;
function velvetShader(shader) {
  shader.uniforms.uPaperWrap = PAPER_LIGHT.wrap;
  shader.uniforms.uPaperLeak = PAPER_LIGHT.leak;
  shader.uniforms.uPaperTrans = PAPER_LIGHT.trans;
  shader.uniforms.uPaperTransTint = PAPER_LIGHT.transTint;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + VELVET_PAPER)
    .replace('#include <lights_fragment_begin>', paperLightsChunk());
}
const _q = new URLSearchParams(location.search); // ?sheen=RRGGBB / ?sheenrough= 仅供自验时标定绒光通路，默认值为定版参数
const VELVET = { sheenColor: _q.get('sheen') ? '#' + _q.get('sheen') : '#ffedd6', sheenRoughness: _q.has('sheenrough') ? Number(_q.get('sheenrough')) : 0.52 };
function velvetize(root) {
  const cache = new Map();
  const conv = (m) => {
    if (!m || !m.isMeshLambertMaterial) return m;
    if (cache.has(m)) return cache.get(m);
    const p = new THREE.MeshPhysicalMaterial({
      color: m.color ? m.color.clone() : new THREE.Color('#ffffff'),
      map: m.map || null,
      normalMap: m.normalMap || null,
      side: m.side, vertexColors: !!m.vertexColors,
      ...(m.alphaTest > 0 ? { alphaTest: m.alphaTest } : {}),
      roughness: 1.0, metalness: 0.0,
      sheen: 1.0, sheenRoughness: VELVET.sheenRoughness,
      sheenColor: new THREE.Color(VELVET.sheenColor),
      sheenColorMap: m.map || null,
    });
    if (m.normalMap && m.normalScale) p.normalScale.copy(m.normalScale);
    if (m.emissive) { p.emissive.copy(m.emissive); p.emissiveIntensity = m.emissiveIntensity; if (m.emissiveMap) p.emissiveMap = m.emissiveMap; }
    p.onBeforeCompile = velvetShader;
    p.customProgramCacheKey = () => 'papercraft-velvet' + (m.alphaTest > 0 ? '-cut' : '');
    cache.set(m, p);
    return p;
  };
  root.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); });
}

// ================= 印刷 paint（与评审页同一批配方，色板/随机流参数化） =================
const mound = (rnd, w, h, lobes = 7, depth = 0.18) => P2.shape.mound(rnd, { w, h, lobes, depth });
const peak = (w, h, lean = 0.12) => { const p = [[w / 2, 0]]; for (let i = 1; i < 26; i++) { const t = i / 26, x = w / 2 - t * w, k = Math.min(1, Math.abs(x / (w / 2) - lean)); p.push([x, h * (1 - Math.pow(k, 1.65)) * (0.96 + 0.04 * Math.sin(t * 9))]); } p.push([-w / 2, 0]); return p; };
const tuftPaint = (K, rnd, base) => (P) => {
  P.gradient(P2.shade(base, 0.10), P2.shade(base, -0.14), 0.45); P.felt(0.7);
  P.marks('tick', { color: P2.shade(base, -0.4), alpha: 0.4, size: 0.05, angle: 0.35 });
  P.marks('dot', { color: P2.shade(base, 0.35), alpha: 0.35, size: 0.03, density: 0.5 });
  P.innerShade(P2.shade(base, -0.55), { alpha: 0.35, blurPx: 7 });
};
const treePaint = (K, rnd, leaf, accent) => (P) => {
  const { box, g } = P, cx = (box.x0 + box.x1) / 2;
  P.gradient(P2.shade(leaf, 0.10), P2.shade(leaf, -0.12), 0.4); P.felt(0.8);
  P.layer((gg) => { gg.fillStyle = K.woodDeep; const tw = box.w * 0.19; gg.fillRect(cx - tw / 2, box.y0, tw, box.h * 0.36);
    gg.save(); gg.translate(cx, box.y0 + box.h * 0.33); for (const a of [-0.7, -0.35, 0.3, 0.65]) { gg.save(); gg.rotate(a); gg.fillRect(-tw * 0.16, 0, tw * 0.32, -box.h * 0.30); gg.restore(); } gg.restore(); }, K.woodDeep, { lip: 0.5 });
  const leafAt = (x, y, s, col) => { g.save(); g.translate(x, y); g.rotate((rnd() - 0.5) * 1.2); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, s, s * 0.62, 0, 0, 7); g.fill(); g.strokeStyle = P2.rgba(P2.shade(col, 0.35), 0.5); g.lineWidth = box.w * 0.004; g.beginPath(); g.moveTo(-s * 0.8, 0); g.lineTo(s * 0.8, 0); g.stroke(); g.restore(); };
  P.draw(() => { for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.30, x = cx + Math.cos(a) * box.w * r, y = box.y0 + box.h * (0.68 + Math.sin(a) * r * 0.5); leafAt(x, y, box.w * 0.17, P2.shade(leaf, -0.24)); } });
  P.draw(() => { for (let i = 0; i < 21; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 0.40, x = cx + Math.cos(a) * box.w * r, y = box.y0 + box.h * (0.68 + Math.sin(a) * r * 0.55); leafAt(x, y, box.w * 0.10, [leaf, P2.shade(leaf, 0.20), P2.shade(leaf, -0.22)][i % 3]); } });
  P.draw(() => { for (let i = 0; i < 7; i++) { const x = cx + (rnd() - 0.5) * box.w * 0.66, y = box.y0 + box.h * (0.55 + rnd() * 0.38); g.fillStyle = accent; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * box.w * 0.016, y + Math.sin(t) * box.w * 0.016, box.w * 0.013, 0, 7); g.fill(); } g.fillStyle = K.flowerDeep; g.beginPath(); g.arc(x, y, box.w * 0.010, 0, 7); g.fill(); } });
  P.innerShade(P2.shade(leaf, -0.55), { alpha: 0.32, blurPx: 9 });
};
const bushPaint = (K, rnd, base, withFlowers) => (P) => {
  const { box, g } = P;
  P.gradient(P2.shade(base, 0.08), P2.shade(base, -0.14), 0.5); P.felt(0.8);
  P.layer((gg) => { gg.fillStyle = P2.shade(base, 0.16); gg.beginPath(); gg.ellipse((box.x0 + box.x1) / 2, box.y0 + box.h * 0.52, box.w * 0.36, box.h * 0.36, 0, 0, 7); gg.fill(); }, P2.shade(base, 0.16), { lip: 0.8 });
  P.marks('tick', { color: P2.shade(base, -0.42), alpha: 0.4, size: 0.05, angle: 0.4 });
  if (withFlowers) P.draw(() => { for (let i = 0; i < 12; i++) { const x = box.x0 + box.w * (0.14 + rnd() * 0.72), y = box.y0 + box.h * (0.3 + rnd() * 0.55), s = box.w * 0.02; g.fillStyle = i % 3 ? K.flower : K.cream; for (let q = 0; q < 5; q++) { const t = q / 5 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * s, y + Math.sin(t) * s, s * 0.75, 0, 7); g.fill(); } g.fillStyle = K.flowerDeep; g.beginPath(); g.arc(x, y, s * 0.5, 0, 7); g.fill(); } });
  P.innerShade(P2.shade(base, -0.55), { alpha: 0.35, blurPx: 7 });
};
const wallPaint = (K, windows, door) => (P) => {
  const { box } = P, cx = (box.x0 + box.x1) / 2;
  P.gradient(P2.shade(K.brick, 0.07), P2.shade(K.brick, -0.09), 0.5); P.felt(0.9);
  P.marks('brick', { color: P2.shade(K.brickDeep, -0.2), alpha: 0.5, size: 0.055 });
  P.layer((gg) => gg.fillRect(box.x0 - 1, box.y0 - 1, box.w + 2, box.h * 0.09 + 1), P2.shade(K.brick, -0.22), { lip: 0.8 });
  const ww = box.w * 0.16, wh = box.h * 0.30;
  const xs = windows === 0 ? [] : windows === 1 ? [cx] : [box.x0 + box.w * 0.26, box.x0 + box.w * 0.74];
  for (const x of xs) {
    const y = box.y0 + box.h * 0.52;
    P.layer((gg) => gg.fillRect(x - ww / 2 - ww * 0.07, y - ww * 0.07, ww * 1.14, wh + ww * 0.14), K.cream, { lip: 0.7 });
    P.draw((gg) => { gg.fillStyle = K.frameBrown; gg.fillRect(x - ww / 2, y, ww, wh); });
    P.glow((gc) => { const fr = ww * 0.09; gc.fillRect(x - ww / 2 + fr, y + fr, ww / 2 - fr * 1.4, wh / 2 - fr); gc.fillRect(x + fr * 0.4, y + fr, ww / 2 - fr * 1.4, wh / 2 - fr); gc.fillRect(x - ww / 2 + fr, y + wh / 2 + fr * 0.4, ww / 2 - fr * 1.4, wh / 2 - fr); gc.fillRect(x + fr * 0.4, y + wh / 2 + fr * 0.4, ww / 2 - fr * 1.4, wh / 2 - fr); });
    P.draw((gg) => { gg.fillStyle = K.windowGlow; const fr = ww * 0.09; gg.fillRect(x - ww / 2 + fr, y + fr, ww / 2 - fr * 1.4, wh / 2 - fr); gg.fillRect(x + fr * 0.4, y + fr, ww / 2 - fr * 1.4, wh / 2 - fr); gg.fillRect(x - ww / 2 + fr, y + wh / 2 + fr * 0.4, ww / 2 - fr * 1.4, wh / 2 - fr); gg.fillRect(x + fr * 0.4, y + wh / 2 + fr * 0.4, ww / 2 - fr * 1.4, wh / 2 - fr); });
    P.layer((gg) => gg.fillRect(x - ww / 2 - ww * 0.09, y - ww * 0.16, ww * 1.18, ww * 0.11), P2.shade(K.roof, -0.1), { lip: 0.6 });
  }
  if (door) {
    const dw = box.w * 0.15, dh = box.h * 0.44;
    P.layer((gg) => gg.fillRect(cx - dw / 2, box.y0, dw, dh), K.wood, { lip: 0.8 });
    P.marks('stripe', { color: P2.shade(K.wood, -0.4), alpha: 0.5, size: 0.06, region: { x0: cx - dw / 2, x1: cx + dw / 2, y0: box.y0, y1: box.y0 + dh } });
    P.draw((gg) => { gg.fillStyle = K.cream; gg.beginPath(); gg.arc(cx + dw * 0.3, box.y0 + dh * 0.5, box.w * 0.009, 0, 7); gg.fill(); });
  }
  P.innerShade(P2.shade(K.brick, -0.55), { alpha: 0.3, blurPx: 9 });
};
const roofPaint = (K) => (P) => {
  const { box } = P;
  P.gradient(P2.shade(K.roof, 0.08), P2.shade(K.roof, -0.10), 0.5); P.felt(0.8);
  P.marks('scallop', { color: P2.shade(K.roofDeep, -0.15), alpha: 0.6, size: 0.085 });
  P.marks('dot', { color: P2.shade(K.roof, 0.3), alpha: 0.3, size: 0.03, density: 0.4 });
  P.innerShade(P2.shade(K.roof, -0.55), { alpha: 0.3, blurPx: 8 });
};
const flowerPaint = (K, rnd) => (P) => {
  const { box, g } = P, cx = (box.x0 + box.x1) / 2;
  P.draw((gg) => { gg.strokeStyle = K.leafDeep; gg.lineWidth = box.w * 0.055; gg.lineCap = 'round'; gg.beginPath(); gg.moveTo(cx, box.y0); gg.quadraticCurveTo(cx - box.w * 0.06, box.y0 + box.h * 0.3, cx, box.y0 + box.h * 0.52); gg.stroke();
    gg.fillStyle = K.leaf; for (const s of [-1, 1]) { gg.save(); gg.translate(cx, box.y0 + box.h * 0.26); gg.rotate(s * 0.7); gg.beginPath(); gg.ellipse(s * box.w * 0.13, 0, box.w * 0.15, box.w * 0.06, 0, 0, 7); gg.fill(); gg.restore(); } });
  P.layer((gg) => { const hy = box.y0 + box.h * 0.74, hr = box.w * 0.30; for (let q = 0; q < 6; q++) { const t = q / 6 * 6.283; gg.save(); gg.translate(cx + Math.cos(t) * hr * 0.62, hy + Math.sin(t) * hr * 0.62); gg.rotate(t); gg.fillStyle = K.flower; gg.beginPath(); gg.ellipse(0, 0, hr * 0.52, hr * 0.30, 0, 0, 7); gg.fill(); gg.restore(); } }, K.flower, { lip: 0.9 });
  P.layer((gg) => { gg.fillStyle = K.flowerDeep; gg.beginPath(); gg.arc(cx, box.y0 + box.h * 0.74, box.w * 0.115, 0, 7); gg.fill(); gg.fillStyle = P2.shade(K.flowerDeep, -0.3); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = rnd() * box.w * 0.08; gg.beginPath(); gg.arc(cx + Math.cos(a) * r, box.y0 + box.h * 0.74 + Math.sin(a) * r, box.w * 0.016, 0, 7); gg.fill(); } }, K.flowerDeep, { lip: 0.7 });
  P.innerShade(P2.shade(K.leaf, -0.5), { alpha: 0.22, blurPx: 6 });
};
const lidPaint = (K, rnd) => (P) => {
  const { box, g } = P;
  P.gradient(P2.shade(K.lawn, 0.06), P2.shade(K.lawn, -0.10), 0.5); P.felt(0.85);
  P.draw((gg) => {
    gg.strokeStyle = K.roof; gg.lineWidth = box.h * 0.085; gg.beginPath(); gg.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.52, box.w * 0.36, 0, 7); gg.stroke();
    gg.strokeStyle = P2.rgba(K.cream, 0.9); gg.lineWidth = box.w * 0.006; gg.beginPath(); gg.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.52, box.w * 0.36 - box.h * 0.048, 0, 7); gg.stroke(); gg.beginPath(); gg.arc(box.x0 + box.w * 0.5, box.y0 + box.h * 0.52, box.w * 0.36 + box.h * 0.048, 0, 7); gg.stroke();
    gg.strokeStyle = P2.rgba(K.slabPath, 0.95); gg.lineWidth = box.h * 0.075; gg.beginPath(); gg.moveTo(box.x0 + box.w * 0.06, box.y0 + box.h * 0.94); gg.quadraticCurveTo(box.x0 + box.w * 0.5, box.y0 + box.h * 0.70, box.x0 + box.w * 0.94, box.y0 + box.h * 0.90); gg.stroke();
    for (let i = 0; i < 26; i++) { const fx = box.x0 + rnd() * box.w, fy = box.y0 + rnd() * box.h; if (Math.hypot(fx - (box.x0 + box.w * 0.5), fy - (box.y0 + box.h * 0.52)) < box.w * 0.40 && Math.hypot(fx - (box.x0 + box.w * 0.5), fy - (box.y0 + box.h * 0.52)) > box.w * 0.20) continue; gg.fillStyle = i % 3 ? K.flower : K.cream; gg.beginPath(); gg.arc(fx, fy, box.w * 0.007, 0, 7); gg.fill(); }
    gg.strokeStyle = P2.rgba(P2.shade(K.lawn, -0.4), 0.5); gg.lineWidth = box.w * 0.005; for (let i = 0; i < 60; i++) { const fx = box.x0 + rnd() * box.w, fy = box.y0 + rnd() * box.h; gg.beginPath(); gg.moveTo(fx, fy); gg.lineTo(fx + box.w * 0.006, fy - box.h * 0.012); gg.stroke(); }
  });
  P.innerShade(P2.shade(K.lawn, -0.5), { alpha: 0.22, blurPx: 8 });
};
const sidePaint = (K) => (P) => { const { box } = P; P.fill(K.slabSide); P.marks('dot', { color: K.slabSideDot, alpha: 0.4, size: 0.04, density: 0.5 }); P.innerShade('#b3a37f', { alpha: 0.25, blurPx: 5 }); };
const mountainPaint = (K, col) => (P) => {
  P.gradient(P2.shade(col, 0.09), P2.shade(col, -0.10), 0.45); P.felt(0.8);
  P.layer((gg) => { const { box } = P; gg.fillStyle = P2.rgba(K.cream, 0.85); gg.beginPath(); gg.moveTo(box.x0 + box.w * 0.40, box.y1); gg.lineTo(box.x0 + box.w * 0.47, box.y1 - box.h * 0.16); gg.lineTo(box.x0 + box.w * 0.52, box.y1 - box.h * 0.05); gg.lineTo(box.x0 + box.w * 0.58, box.y1 - box.h * 0.15); gg.lineTo(box.x0 + box.w * 0.63, box.y1); gg.closePath(); gg.fill(); }, K.cream, { lip: 0.5 });
  P.marks('tick', { color: P2.shade(col, -0.4), alpha: 0.35, size: 0.045, angle: 0.5 });
  P.innerShade(P2.shade(col, -0.5), { alpha: 0.28, blurPx: 8 });
};

// ================= 单件构造（左右两版走同一构造，只换纸/色板/纸边） =================
const card = (pts, paint, paper, edgeW, seed, th = 0.08) => makeCard(pts, { paint, paper, seed, pxPerUnit: 40, edgeWidth: edgeW, thickness: th, effects: 1 });
function buildTree(K, paper, edgeW, rnd, th = 0.08) {
  const g = new THREE.Group();
  const outline = [[-0.5, 0], [0.5, 0], [0.5, 2.6]];
  for (let i = 0; i <= 30; i++) { const a = -0.32 + i / 30 * (Math.PI + 0.64), r = 2.55 * (1 + 0.07 * Math.sin(a * 7 + 1)); outline.push([Math.cos(a) * r, 5.0 + Math.sin(a) * r * 0.92]); }
  outline.push([-0.5, 2.6]);
  g.add(crossCard(P2.roughen(outline, rnd), { paint: treePaint(K, rnd, K.leaf, K.flower), paper, seed: 501, pxPerUnit: 40, edgeWidth: edgeW, thickness: th }));
  const m = card(mound(rnd, 3.2, 1.6, 6, 0.3), tuftPaint(K, rnd, K.lawnDeep), paper, edgeW, 502, th); m.position.set(1.8, 0, 1.2); g.add(m);
  return g;
}
function buildBuilding(K, paper, edgeW, rnd, th = 0.08) {
  const print = { paper, thickness: th, edgeWidth: edgeW, pxPerUnit: 40, effects: 1, seed: 71 };
  return boxFold({ w: 8.6, d: 6.2, wallH: 4.4, roofH: 2.6, paper, seed: 71, edgeWidth: edgeW, print,
    paints: { front: wallPaint(K, 2, true), gable: wallPaint(K, 1, false), roof: roofPaint(K) } });
}
function buildFlower(K, paper, edgeW, rnd, th = 0.08) {
  const g = new THREE.Group();
  const outline = [[-0.16, 0], [0.16, 0], [0.10, 1.5], [0.95, 1.86], [0.98, 2.5], [0.55, 2.86], [0.30, 3.3], [-0.30, 3.3], [-0.55, 2.86], [-0.98, 2.5], [-0.95, 1.86], [-0.10, 1.5]];
  g.add(card(outline, flowerPaint(K, rnd), paper, edgeW, 601, th));
  const m1 = card(mound(rnd, 2.2, 0.9, 6, 0.3), tuftPaint(K, rnd, K.lawn), paper, edgeW, 602, th); m1.position.set(1.2, 0, 0.7); g.add(m1);
  const m2 = card(mound(rnd, 1.7, 0.7, 5, 0.3), bushPaint(K, rnd, K.lawnDeep, true), paper, edgeW, 603, th); m2.position.set(-1.5, 0, 0.9); g.add(m2);
  return g;
}
function buildGroundSlab(K, paper, edgeW, rnd, th = 0.08) {
  const g = new THREE.Group();
  const print = { paper, thickness: th, edgeWidth: edgeW, pxPerUnit: 40, effects: 1, seed: 83 };
  g.add(prismFold(P2.shape.rect(9.2, 6.4), { h: 0.3, roof: 'flat', center: true, paper, seed: 83, edgeWidth: edgeW, print, paints: { wall: sidePaint(K), roof: lidPaint(K, rnd) } }));
  const m1 = card(mound(rnd, 1.8, 0.9, 6, 0.32), tuftPaint(K, rnd, K.lawn), paper, edgeW, 611, th); m1.position.set(-2.8, 0, 1.4); g.add(m1);
  const m2 = card(mound(rnd, 1.5, 0.7, 5, 0.32), bushPaint(K, rnd, K.lawnDeep, true), paper, edgeW, 612, th); m2.position.set(3.0, 0, 1.2); g.add(m2);
  return g;
}
function buildMountains(K, paper, edgeW, rnd, th = 0.08) {
  const g = new THREE.Group();
  const cols = [K.mtnFar, K.mtnMid, P2.shade(K.mtnNear, 0.06), K.mtnNear];
  const layers = cols.map((col, k) => ({ pts: P2.roughen(peak(13.5 - k * 1.1, 6.4 - k * 0.9, 0.10 + k * 0.05), rnd), paint: mountainPaint(K, col), z: k * 0.85 }));
  g.add(layeredCard(layers, { paper, seed: 701, pxPerUnit: 40, edgeWidth: edgeW, thickness: th, effects: 1 }));
  const m = card(mound(rnd, 3.0, 1.3, 6, 0.3), tuftPaint(K, rnd, K.lawn), paper, edgeW, 750, th); m.position.set(-4.6, 0, 2.2); g.add(m);
  return g;
}
function buildCluster(K, paper, edgeW, rnd, th = 0.08) {
  const g = new THREE.Group();
  const slab = buildGroundSlab(K, paper, edgeW, rnd, th); g.add(slab);
  const b = buildBuilding(K, paper, edgeW, th); b.scale.setScalar(0.5); b.position.set(-2.0, 0.32, -1.0); g.add(b);
  const t = buildTree(K, paper, edgeW, rnd, th); t.scale.setScalar(0.7); t.position.set(2.6, 0.32, 1.2); t.rotation.y = 0.4; g.add(t);
  return g;
}
const BUILDERS = { cluster: buildCluster, building: buildBuilding, tree: buildTree, flower: buildFlower, ground: buildGroundSlab, mountains: buildMountains };

// ================= 布局：6 个工位，每工位三方并排（左卡纸 / 中丝绒 / 右毛毡） =================
const STATIONS = {
  cluster:   { c: [-33, -24], off: 11.5, dist: 128, hy: 2.2, matW: 6.4, matD: 5.4, yaw: 0.0, close: 30 },
  building:  { c: [33, -24],  off: 11.5, dist: 127, hy: 3.4, matW: 6.2, matD: 4.4, yaw: 0.0, close: 24 },
  tree:      { c: [-33, 0],   off: 10.0, dist: 106, hy: 3.0, matW: 6.2, matD: 4.4, yaw: 0.42, close: 22 },
  flower:    { c: [33, 0],    off: 5.0,  dist: 59, hy: 1.7, matW: 3.6, matD: 4.4, yaw: 0.0, close: 17 },
  ground:    { c: [-33, 24],  off: 11.5, dist: 129, hy: 0.9, matW: 6.2, matD: 4.4, yaw: 0.0, pitch: 52, close: 26 },
  mountains: { c: [33, 24],   off: 12.5, dist: 155, hy: 2.8, matW: 8.2, matD: 4.4, yaw: 0.0, close: 30 },
};
const ONLY = _q.get('only') ? _q.get('only').split(',') : null; // 自验取材用：?only=tree 只建该工位，加快出帧
const mats = [];
for (const k in STATIONS) { if (ONLY && !ONLY.includes(k)) continue; const S = STATIONS[k]; for (const dx of [-S.off, 0, S.off]) mats.push([S.c[0] + dx, S.c[1], S.matW, S.matD]); }
H.printGround(({ washes, torn }) => {
  washes(['#e4dfd0', '#e0dac9', '#e6e0cf', '#ddd6c2']);
  for (const [x, z, hw, hd] of mats) torn([[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([u, v]) => [x + u, z + v]), C0.mat);
});
for (const k in STATIONS) {
  if (ONLY && !ONLY.includes(k)) continue;
  const S = STATIONS[k], build = BUILDERS[k];
  const pa = build(C0, H.paper, 0.08, P2.rng(20251205));
  pa.position.set(S.c[0] - S.off, 0.02, S.c[1]); pa.rotation.y = S.yaw; H.scene.add(pa);
  const pv = build(CV, feltPaper, 0.035, P2.rng(20251205));
  velvetize(pv);
  pv.position.set(S.c[0], 0.02, S.c[1]); pv.rotation.y = S.yaw; H.scene.add(pv);
  const pf = build(CF, woolPaper, 0.02, P2.rng(20251205), 0.14);
  feltify(pf);
  pf.position.set(S.c[0] + S.off, 0.02, S.c[1]); pf.rotation.y = S.yaw; H.scene.add(pf);
}

// ================= 相机（与评审页同一控制器：俯角 47°、长焦、缓动） =================
const VIEWS = {};
for (const k in STATIONS) { const S = STATIONS[k]; VIEWS[k] = { t: [S.c[0], S.hy, S.c[1]], d: S.dist, p: S.pitch || 47, f: 0.62 }; }
// 隐藏近景机位（不在 chips 里）：只供页内 100% 裁切图取材，单件特写（L 卡纸 / M 丝绒 / R 毛毡）
for (const k in STATIONS) {
  const S = STATIONS[k], p = S.pitch || 47;
  VIEWS[k + 'L'] = { t: [S.c[0] - S.off, S.hy + 0.4, S.c[1]], d: S.close, p, f: 0.62 };
  VIEWS[k + 'M'] = { t: [S.c[0], S.hy + 0.4, S.c[1]], d: S.close, p, f: 0.62 };
  VIEWS[k + 'R'] = { t: [S.c[0] + S.off, S.hy + 0.4, S.c[1]], d: S.close, p, f: 0.62 };
}
const Q = new URLSearchParams(location.search);
const startView = Q.get('view') && VIEWS[Q.get('view')] ? Q.get('view') : (ONLY && ONLY.length === 1 ? ONLY[0] : 'cluster');
let goal = VIEWS[startView];
let cur = { t: new THREE.Vector3(...goal.t), d: goal.d, p: goal.p, f: goal.f, az: 0 };
if (!Q.has('snap')) { cur.d = goal.d * 1.25; cur.f = 1; } // 非定格时从稍远处缓入
window.__setView = (name) => { if (VIEWS[name]) { goal = VIEWS[name]; if (Q.has('snap')) { cur = { t: new THREE.Vector3(...goal.t), d: goal.d, p: goal.p, f: goal.f, az: 0 }; } } };
H.setCameraController((t, dt, ctx) => {
  const k = 1 - Math.exp(-2.6 * dt);
  cur.t.x += (goal.t[0] - cur.t.x) * k; cur.t.y += (goal.t[1] - cur.t.y) * k; cur.t.z += (goal.t[2] - cur.t.z) * k;
  cur.d += (goal.d - cur.d) * k; cur.p += (goal.p - cur.p) * k; cur.f += (goal.f - cur.f) * k;
  const pr = cur.p * Math.PI / 180, az = cur.az + Math.sin(t * 0.05) * 0.02, dd = cur.d * (H.frame.mag || 1) * cur.f;
  ctx.target.copy(cur.t);
  ctx.camera.position.set(cur.t.x + Math.sin(az) * Math.cos(pr) * dd, cur.t.y + Math.sin(pr) * dd, cur.t.z + Math.cos(az) * Math.cos(pr) * dd);
  ctx.camera.lookAt(ctx.target);
  ctx.setFocus(cur.t.x, cur.t.y, cur.t.z);
  ctx.fitShadow(ctx.lights, ctx.target);
});

H.start();
