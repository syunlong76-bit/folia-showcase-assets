// 羊毛毡世界 · 材质原型 —— 一切物件本身即毡：
// 立体体积（噪点位移的手戳形）+ 程序化纤维表面（多向细丝 + 双色混纺斑，albedo/bump 同步）
// + fresnel 轮廓绒光 + 主件 shell 绒毛壳。没有一张平面卡。
import * as THREE from 'three';

const showErr = (m) => { if (window.__showErr) window.__showErr(m); else console.error(m); };

/* ---------------- 随机与噪点 ---------------- */
function lcg(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function hash3(x, y, z) { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); }
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const s = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const u = s(xf), v = s(yf), w = s(zf);
  const L = (a, b, t) => a + (b - a) * t;
  return L(
    L(L(hash3(xi, yi, zi), hash3(xi + 1, yi, zi), u), L(hash3(xi, yi + 1, zi), hash3(xi + 1, yi + 1, zi), u), v),
    L(L(hash3(xi, yi, zi + 1), hash3(xi + 1, yi, zi + 1), u), L(hash3(xi, yi + 1, zi + 1), hash3(xi + 1, yi + 1, zi + 1), u), v), w);
}
function fbm(x, y, z, oct = 4) {
  let a = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { a += amp * vnoise(x * f, y * f, z * f); f *= 2.03; amp *= 0.5; }
  return a; // ~0..1
}

/* ---------------- 程序化纤维纹理 ----------------
   同一随机序列同步画 albedo 与 bump：混纺大斑（低频色差）+ 数千根多向细丝（混色深浅交织）+ 飞丝。 */
function feltTextures({ base, tones, size = 1024, strands = 16000, seed = 7, blotch = 34 }) {
  const rnd = lcg(seed);
  const cA = document.createElement('canvas'); cA.width = cA.height = size;
  const cB = document.createElement('canvas'); cB.width = cB.height = size;
  const a = cA.getContext('2d'), b = cB.getContext('2d');
  a.fillStyle = base; a.fillRect(0, 0, size, size);
  b.fillStyle = '#808080'; b.fillRect(0, 0, size, size);
  // 混纺斑：同色系深浅大块交织
  for (let i = 0; i < blotch; i++) {
    const x = rnd() * size, y = rnd() * size, r = 60 + rnd() * 240;
    const col = tones[Math.floor(rnd() * tones.length)];
    const g = a.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col + '2e'); g.addColorStop(1, col + '00');
    a.fillStyle = g; a.beginPath(); a.arc(x, y, r, 0, 7); a.fill();
    const gb = b.createRadialGradient(x, y, 0, x, y, r);
    const gv = rnd() > 0.5 ? '255,255,255' : '0,0,0';
    gb.addColorStop(0, `rgba(${gv},0.07)`); gb.addColorStop(1, `rgba(${gv},0)`);
    b.fillStyle = gb; b.beginPath(); b.arc(x, y, r, 0, 7); b.fill();
  }
  // 细丝：多向、微弯、深浅混色
  for (let i = 0; i < strands; i++) {
    const x = rnd() * size, y = rnd() * size;
    const ang = rnd() * Math.PI * 2;
    const fly = rnd() < 0.1;
    const len = (fly ? 14 : 5) + rnd() * (fly ? 16 : 9);
    const bend = (rnd() - 0.5) * 0.45;
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    const cx = (x + x2) / 2 + Math.cos(ang + Math.PI / 2) * bend * len * 0.3;
    const cy = (y + y2) / 2 + Math.sin(ang + Math.PI / 2) * bend * len * 0.3;
    const col = tones[Math.floor(rnd() * tones.length)];
    a.strokeStyle = col; a.globalAlpha = 0.12 + rnd() * 0.24;
    a.lineWidth = 0.6 + rnd() * 0.7; a.lineCap = 'round';
    a.beginPath(); a.moveTo(x, y); a.quadraticCurveTo(cx, cy, x2, y2); a.stroke();
    const bv = rnd() > 0.46 ? '255,255,255' : '0,0,0';
    b.strokeStyle = `rgba(${bv},${0.16 + rnd() * 0.22})`; b.lineWidth = 1 + rnd();
    b.beginPath(); b.moveTo(x, y); b.quadraticCurveTo(cx, cy, x2, y2); b.stroke();
  }
  a.globalAlpha = 1;
  const map = new THREE.CanvasTexture(cA);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(cB);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  return { map, bump };
}
/* shell 壳用丝簇 alpha：黑底白丝，alphaTest 逐层收紧即得由密到疏的绒毛 */
function strandAlphaTexture(seed = 3, size = 512) {
  const rnd = lcg(seed);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, size, size);
  for (let i = 0; i < 5200; i++) {
    const px = rnd() * size, py = rnd() * size, ang = rnd() * Math.PI * 2, len = 3 + rnd() * 7;
    x.strokeStyle = `rgba(255,255,255,${0.3 + rnd() * 0.55})`;
    x.lineWidth = 0.5 + rnd() * 0.6; x.lineCap = 'round';
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const strandTex = strandAlphaTexture();

/* ---------------- 毡材质 ---------------- */
function feltMaterial({ tex, tint = 0xffffff, fuzz = 0xffffff, fuzzStrength = 0.4, repeat = 2, bumpScale = 0.5, sheen = 0.55 }) {
  const map = tex.map.clone(); map.repeat.set(repeat, repeat); map.needsUpdate = true;
  const bump = tex.bump.clone(); bump.repeat.set(repeat, repeat); bump.needsUpdate = true;
  const m = new THREE.MeshPhysicalMaterial({
    map, bumpMap: bump, bumpScale, color: tint,
    roughness: 0.96, metalness: 0,
    sheen, sheenRoughness: 0.85, sheenColor: new THREE.Color(fuzz),
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFuzzColor = { value: new THREE.Color(fuzz) };
    sh.uniforms.uFuzzStrength = { value: fuzzStrength };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float fr = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.6);
          totalEmissiveRadiance += uFuzzColor * (fr * uFuzzStrength); }`)
      .replace('void main() {', 'uniform vec3 uFuzzColor; uniform float uFuzzStrength;\nvoid main() {');
  };
  return m;
}
function shellMaterial(baseMatColor, layer, step, fuzz, texRepeat = 8) {
  const col = new THREE.Color(baseMatColor).lerp(new THREE.Color(0xffffff), 0.04 + layer * 0.03);
  const at = strandTex.clone(); at.repeat.set(texRepeat, texRepeat); at.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({
    color: col, roughness: 1, metalness: 0,
    alphaMap: at, alphaTest: 0.04 + layer * 0.11, side: THREE.FrontSide,
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uShell = { value: layer * step };
    sh.uniforms.uFuzzColor = { value: new THREE.Color(fuzz) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += objectNormal * uShell;')
      .replace('void main() {', 'uniform float uShell;\nvoid main() {');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float fr = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.2);
          totalEmissiveRadiance += uFuzzColor * (fr * 0.30); }`)
      .replace('void main() {', 'uniform vec3 uFuzzColor;\nvoid main() {');
  };
  return m;
}
function addShells(mesh, baseColor, { layers = 3, step = 0.030, fuzz = 0xffffff, texRepeat = 8 } = {}) {
  const g = new THREE.Group();
  for (let i = 1; i <= layers; i++) {
    const s = new THREE.Mesh(mesh.geometry, shellMaterial(baseColor, i, step, fuzz, texRepeat));
    s.position.copy(mesh.position); s.rotation.copy(mesh.rotation); s.scale.copy(mesh.scale);
    g.add(s);
  }
  mesh.parent ? mesh.parent.add(g) : null;
  return g;
}

/* ---------------- 形体：手戳感位移 ---------------- */
function roughen(geo, amp, freq, seed = 0) {
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i); n.fromBufferAttribute(nor, i);
    const d = (fbm(v.x * freq + seed, v.y * freq + seed * 1.7, v.z * freq - seed, 4) - 0.5) * 2 * amp;
    pos.setXYZ(i, v.x + n.x * d, v.y + n.y * d, v.z + n.z * d);
  }
  geo.computeVertexNormals();
  return geo;
}
function blob(r, amp = 0.09, freq = 1.6, seed = 0, w = 40, h = 28) {
  const g = new THREE.SphereGeometry(r, w, h);
  return roughen(g, r * amp, freq / r, seed);
}

/* ---------------- 渲染器 / 场景 ---------------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (e) { showErr('WebGL 初始化失败：' + e.message); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8fc3e2);
scene.fog = new THREE.Fog(0xd7e4d2, 34, 92);

const camera = new THREE.PerspectiveCamera(innerWidth / innerHeight < 0.8 ? 46 : 32, innerWidth / innerHeight, 0.1, 220);

/* 柔光：半球光打底 + 暖主光（软阴影）+ 冷填充，wrap 感来自三向低对比 */
scene.add(new THREE.HemisphereLight(0xcfe2ee, 0x93a06b, 1.05));
const sun = new THREE.DirectionalLight(0xfff0d4, 1.75);
sun.position.set(7, 11, 5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -12; sun.shadow.camera.right = 12;
sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
sun.shadow.camera.far = 40; sun.shadow.bias = -0.0006; sun.shadow.radius = 5;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xdcebf7, 0.38);
fill.position.set(-7, 5, -6); scene.add(fill);

/* ---------------- 色板（羊毛染色感：略灰、柔和） ---------------- */
const TEX = {
  grass:  feltTextures({ base: '#8cab5e', tones: ['#7a9a4e', '#9dbc6c', '#a9c47a', '#87a355', '#c0cf8d'], seed: 11 }),
  grassD: feltTextures({ base: '#66884a', tones: ['#587a3e', '#74955a', '#7fa065', '#4f7038'], seed: 23 }),
  sky:    feltTextures({ base: '#7db4da', tones: ['#6da6cf', '#90c2e2', '#a5cfea', '#74aacf'], seed: 31, strands: 8000 }),
  cloud:  feltTextures({ base: '#f2efe6', tones: ['#e6e1d2', '#faf7ee', '#e9e4d6', '#ffffff'], seed: 41 }),
  cream:  feltTextures({ base: '#ece1c9', tones: ['#ded0ae', '#f6ecd6', '#e2d2b2'], seed: 53 }),
  terra:  feltTextures({ base: '#b26a4c', tones: ['#9e5a3e', '#c37d5a', '#a86448', '#c98a68'], seed: 59 }),
  bark:   feltTextures({ base: '#8a6a4e', tones: ['#77573c', '#9c7c5c', '#84644a'], seed: 61 }),
  doll:   feltTextures({ base: '#f4efe3', tones: ['#e7dfcd', '#fbf7ec', '#ece4d2'], seed: 67 }),
  tan:    feltTextures({ base: '#d6bf95', tones: ['#c6ab7e', '#e4cfa6', '#cdb287'], seed: 71 }),
  rock:   feltTextures({ base: '#a49e92', tones: ['#8f897d', '#b5afa2', '#99938a'], seed: 73 }),
  pink:   feltTextures({ base: '#d98d7c', tones: ['#c97a66', '#e6a48f', '#d2826e'], seed: 79 }),
  red:    feltTextures({ base: '#bf5a4c', tones: ['#a94c3e', '#cf6f5e', '#b55447'], seed: 83 }),
};
const MAT = {
  grass:  feltMaterial({ tex: TEX.grass, fuzz: 0xd8e8ae, fuzzStrength: 0.5, repeat: 26, bumpScale: 0.75 }),
  mound:  feltMaterial({ tex: TEX.grass, fuzz: 0xe2f0b4, fuzzStrength: 0.62, repeat: 6, bumpScale: 1.0 }),
  crown:  feltMaterial({ tex: TEX.grassD, fuzz: 0xcde0a2, fuzzStrength: 0.55, repeat: 5, bumpScale: 0.9 }),
  sky:    feltMaterial({ tex: TEX.sky, fuzz: 0xd6ecfa, fuzzStrength: 0.16, repeat: 4, bumpScale: 0.35, sheen: 0.3 }),
  cloud:  feltMaterial({ tex: TEX.cloud, fuzz: 0xffffff, fuzzStrength: 0.5, repeat: 2.4, bumpScale: 0.55 }),
  cream:  feltMaterial({ tex: TEX.cream, fuzz: 0xfff4dc, fuzzStrength: 0.34, repeat: 2.4 }),
  terra:  feltMaterial({ tex: TEX.terra, fuzz: 0xffd9bd, fuzzStrength: 0.32, repeat: 2.6 }),
  bark:   feltMaterial({ tex: TEX.bark, fuzz: 0xe8cfaa, fuzzStrength: 0.3, repeat: 2.2 }),
  doll:   feltMaterial({ tex: TEX.doll, fuzz: 0xffffff, fuzzStrength: 0.46, repeat: 2.6, bumpScale: 0.45 }),
  tan:    feltMaterial({ tex: TEX.tan, fuzz: 0xffeecb, fuzzStrength: 0.3, repeat: 2.2 }),
  rock:   feltMaterial({ tex: TEX.rock, fuzz: 0xf2eee2, fuzzStrength: 0.26, repeat: 2.2 }),
  pink:   feltMaterial({ tex: TEX.pink, fuzz: 0xffd9c9, fuzzStrength: 0.36, repeat: 2 }),
  red:    feltMaterial({ tex: TEX.red, fuzz: 0xffc9b8, fuzzStrength: 0.36, repeat: 2 }),
  dark:   new THREE.MeshStandardMaterial({ color: 0x4a382c, roughness: 0.9 }),
};

/* ---------------- 地形：起伏的纤维丘陵 ---------------- */
function terrainH(x, z) {
  let h = (fbm(x * 0.14 + 9, 0, z * 0.14 - 4, 4) - 0.5) * 1.5;
  h += 0.55 * Math.exp(-(((x + 4.6) ** 2) + ((z + 3.4) ** 2)) / 9);   // 左后丘
  h += 0.42 * Math.exp(-(((x - 5.2) ** 2) + ((z + 4.2) ** 2)) / 8);   // 右后丘
  const flat = Math.exp(-(((x - 1.2) ** 2) + ((z - 1.6) ** 2)) / 7); // 中央活动区压平
  h = h * (1 - flat * 0.75) + 0.06 * flat;
  const edge = Math.max(0, (Math.hypot(x, z) - 13) / 5);
  return h - edge * edge * 1.4;
}
{
  const g = new THREE.PlaneGeometry(36, 36, 150, 150);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, terrainH(x, z));
    // 顶点色斑驳：打破整片一色的塑料感，像手工铺毡的色差
    const c = 0.84 + fbm(x * 0.33 + 40, 0, z * 0.33, 3) * 0.30;
    cols[i * 3] = c * 0.99; cols[i * 3 + 1] = c * 1.03; cols[i * 3 + 2] = c * 0.90;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  MAT.grass.vertexColors = true;
  const ground = new THREE.Mesh(g, MAT.grass);
  ground.receiveShadow = true;
  scene.add(ground);
}
const onGround = (obj, x, z, sink = 0) => { obj.position.set(x, terrainH(x, z) + sink, z); };

/* 毡天：整片弯曲毡幕 + 毡云团 */
{
  const skyGeo = new THREE.CylinderGeometry(40, 40, 52, 48, 1, true, Math.PI * 0.55, Math.PI * 0.95);
  const sky = new THREE.Mesh(skyGeo, MAT.sky);
  sky.position.y = 12; sky.material.side = THREE.BackSide; sky.material.fog = false;
  scene.add(sky);
}
const clouds = new THREE.Group();
function cloud(x, y, z, s) {
  const g = new THREE.Group();
  const puffs = [[0, 0, 0, 1.25], [-1.05, -0.14, 0.1, 0.85], [1.0, -0.1, -0.08, 0.92], [0.35, 0.34, 0.05, 0.8], [-0.4, 0.26, -0.1, 0.72]];
  for (const [px, py, pz, pr] of puffs) {
    const m = new THREE.Mesh(blob(pr, 0.10, 1.5, px * 7 + z), MAT.cloud);
    m.position.set(px, py, pz); m.scale.y = 0.62;
    g.add(m);
  }
  g.position.set(x, y, z); g.scale.setScalar(s);
  clouds.add(g); return g;
}
cloud(-7.5, 7.4, -16, 1.5); cloud(4.8, 8.6, -17.5, 1.9); cloud(0.2, 10.2, -19, 1.3); cloud(9.5, 5.9, -14, 0.95);
scene.add(clouds);

/* 背景毡丘剪影（深绿大团，贴天幕） */
for (const [x, z, r, s] of [[-8.5, -9.5, 4.6, 5], [8.8, -10.5, 5.4, 6], [0.5, -13, 6.5, 7]]) {
  const m = new THREE.Mesh(blob(r, 0.07, 1.1, s), MAT.crown);
  m.position.set(x, -r * 0.45, z); m.scale.y = 0.72;
  scene.add(m);
}

/* ---------------- 英雄草丘（前景，带绒毛壳） ---------------- */
{
  const mound = new THREE.Mesh(blob(1.9, 0.075, 1.5, 3), MAT.mound);
  mound.scale.set(1.35, 0.52, 1.05);
  onGround(mound, 0.2, 3.1, 0.30);
  mound.castShadow = true; mound.receiveShadow = true;
  scene.add(mound); addShells(mound, 0x8cab5e, { layers: 3, step: 0.046, fuzz: 0xe2f0b4 });
}

/* ---------------- 小毡屋 ---------------- */
const house = new THREE.Group();
{
  const bodyGeo = new THREE.BoxGeometry(2.3, 1.7, 1.9, 6, 6, 6);
  { // 圆角化：向球面混合 + 噪点
    const p = bodyGeo.attributes.position; const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const s = v.clone().normalize().multiplyScalar(1.42);
      v.lerp(s, 0.34); p.setXYZ(i, v.x, v.y, v.z);
    }
    bodyGeo.computeVertexNormals(); roughen(bodyGeo, 0.028, 2.2, 5);
  }
  const body = new THREE.Mesh(bodyGeo, MAT.cream);
  body.position.y = 0.82; body.castShadow = true; body.receiveShadow = true;
  house.add(body);
  const roofGeo = new THREE.CylinderGeometry(1.62, 1.62, 2.62, 3, 3, false, Math.PI / 2);
  roofGeo.rotateZ(Math.PI / 2); roughen(roofGeo, 0.045, 1.8, 9);
  const roof = new THREE.Mesh(roofGeo, MAT.terra);
  roof.scale.set(1, 1, 0.86); roof.position.y = 2.02; roof.castShadow = true;
  house.add(roof);
  const chimGeo = new THREE.BoxGeometry(0.36, 0.78, 0.36, 3, 4, 3); roughen(chimGeo, 0.02, 3, 4);
  const chim = new THREE.Mesh(chimGeo, MAT.rock);
  chim.position.set(0.62, 3.05, 0.35); chim.rotation.z = 0.06; chim.castShadow = true;
  house.add(chim);
  const door = new THREE.Mesh(blob(0.34, 0.05, 2.4, 8), MAT.bark);
  door.scale.set(1, 1.5, 0.42); door.position.set(-0.45, 0.62, 0.94);
  house.add(door);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), MAT.dark);
  knob.position.set(-0.24, 0.62, 1.1); house.add(knob);
  for (const wx of [0.52]) {
    const win = new THREE.Mesh(blob(0.27, 0.05, 2.4, 6), MAT.tan);
    win.scale.set(1, 1, 0.4); win.position.set(wx, 1.05, 0.95);
    house.add(win);
    const barV = new THREE.Mesh(blob(0.05, 0.04, 3, 2), MAT.bark); barV.scale.set(0.7, 4.6, 0.5); barV.position.set(wx, 1.05, 1.06); house.add(barV);
    const barH = new THREE.Mesh(blob(0.05, 0.04, 3, 3), MAT.bark); barH.scale.set(4.6, 0.7, 0.5); barH.position.set(wx, 1.05, 1.06); house.add(barH);
  }
  onGround(house, -3.3, -1.5, 0.02);
  house.rotation.y = 0.5;
  scene.add(house);
  // 石子小径
  const rnd = lcg(97);
  for (let i = 0; i < 4; i++) {
    const st = new THREE.Mesh(blob(0.3, 0.06, 2.6, i * 3), MAT.tan);
    st.scale.set(1.15, 0.3, 0.9);
    const px = -2.2 + i * 0.55 + (rnd() - 0.5) * 0.2, pz = 0.6 + i * 0.62;
    onGround(st, px, pz, 0.05); st.receiveShadow = true;
    scene.add(st);
  }
}

/* ---------------- 毡树（毛球树冠 + 绒毛壳） ---------------- */
function tree(x, z, s, hero) {
  const g = new THREE.Group();
  const trunkGeo = new THREE.CylinderGeometry(0.15, 0.27, 1.5, 14, 6);
  roughen(trunkGeo, 0.03, 2.4, 7);
  const trunk = new THREE.Mesh(trunkGeo, MAT.bark);
  trunk.position.y = 0.7; trunk.castShadow = true;
  g.add(trunk);
  const crown = new THREE.Mesh(blob(1.18, 0.11, 1.5, 12), MAT.crown);
  crown.position.y = 2.05; crown.castShadow = true;
  g.add(crown);
  if (hero) addShells(crown, 0x66884a, { layers: 3, step: 0.042, fuzz: 0xcde0a2 });
  const sat1 = new THREE.Mesh(blob(0.66, 0.11, 1.7, 15), MAT.crown);
  sat1.position.set(0.78, 1.62, 0.28); sat1.castShadow = true; g.add(sat1);
  const sat2 = new THREE.Mesh(blob(0.55, 0.11, 1.7, 18), MAT.crown);
  sat2.position.set(-0.72, 1.78, -0.2); sat2.castShadow = true; g.add(sat2);
  onGround(g, x, z, -0.04); g.scale.setScalar(s);
  g.rotation.y = x * 1.3;
  scene.add(g);
  return g;
}
const heroTree = tree(3.6, -2.4, 1.25, true);
tree(-5.4, -4.4, 0.95, false);
tree(6.4, -5.2, 0.8, false);

/* ---------------- 毡偶（圆头圆身，本单只验材质） ---------------- */
const doll = new THREE.Group();
{
  const body = new THREE.Mesh(blob(0.52, 0.06, 2.0, 21), MAT.doll);
  body.scale.set(1, 1.18, 0.92); body.position.y = 0.58; body.castShadow = true;
  doll.add(body); addShells(body, 0xf4efe3, { layers: 3, step: 0.026, fuzz: 0xffffff, texRepeat: 12 });
  const head = new THREE.Mesh(blob(0.46, 0.055, 2.1, 25), MAT.doll);
  head.position.y = 1.42; head.castShadow = true;
  doll.add(head); addShells(head, 0xf4efe3, { layers: 3, step: 0.026, fuzz: 0xffffff, texRepeat: 12 });
  for (const sx of [-1, 1]) { // 垂耳
    const ear = new THREE.Mesh(blob(0.17, 0.07, 2.4, sx * 3), MAT.doll);
    ear.scale.set(0.55, 1.15, 0.34); ear.position.set(sx * 0.44, 1.38, 0); ear.rotation.z = sx * 0.22;
    doll.add(ear);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.10, 0.24, 4, 10), MAT.doll);
    roughen(arm.geometry, 0.012, 4, sx);
    arm.position.set(sx * 0.55, 0.72, 0.05); arm.rotation.z = sx * 0.5;
    doll.add(arm);
    const foot = new THREE.Mesh(blob(0.16, 0.06, 2.6, sx * 5), MAT.doll);
    foot.scale.set(1, 0.5, 1.45); foot.position.set(sx * 0.22, 0.07, 0.13);
    doll.add(foot);
  }
  // 脸直接落在头球面上（学参考视频：毡偶的脸是缝在面上的，不另堆嘴罩）
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.037, 12, 10), MAT.dark);
    eye.position.set(sx * 0.155, 1.52, 0.415); doll.add(eye);
    const cheek = new THREE.Mesh(blob(0.075, 0.04, 3, sx), MAT.pink);
    cheek.scale.set(1, 0.75, 0.4); cheek.position.set(sx * 0.27, 1.36, 0.36);
    doll.add(cheek);
  }
  const nose = new THREE.Mesh(blob(0.05, 0.05, 3, 4), MAT.red);
  nose.scale.set(1.25, 0.8, 0.8); nose.position.set(0, 1.44, 0.44);
  doll.add(nose);
  const mouthGeo = new THREE.TorusGeometry(0.055, 0.012, 8, 20, Math.PI * 0.75);
  const mouth = new THREE.Mesh(mouthGeo, MAT.dark);
  mouth.position.set(0, 1.365, 0.452); mouth.rotation.set(0.12, 0, Math.PI * 1.12);
  doll.add(mouth);
  // 红围巾：给偶一个色块
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.085, 10, 24), MAT.red);
  roughen(scarf.geometry, 0.03, 5, 2);
  scarf.position.y = 1.13; scarf.rotation.x = Math.PI / 2 - 0.16; scarf.scale.set(1.05, 0.97, 1);
  doll.add(scarf);
  onGround(doll, 1.9, 1.7, 0);
  doll.rotation.y = -0.35;
  scene.add(doll);
}

/* ---------------- 散件：灌木 / 石 / 毡花 ---------------- */
{
  const rnd = lcg(1234);
  for (const [x, z, r] of [[-1.8, -3.4, 0.55], [5.6, 0.6, 0.7], [-5.8, 1.2, 0.62], [2.8, -5.6, 0.8], [-3.4, 3.6, 0.5]]) {
    const b = new THREE.Mesh(blob(r, 0.1, 1.8, x * 3), MAT.crown);
    b.scale.y = 0.78; onGround(b, x, z, r * 0.32); b.castShadow = true;
    scene.add(b);
  }
  for (const [x, z, r] of [[-1.2, 4.4, 0.24], [4.4, 2.6, 0.3], [-4.8, -0.6, 0.2]]) {
    const rk = new THREE.Mesh(blob(r, 0.07, 2.2, z * 5), MAT.rock);
    rk.scale.y = 0.7; onGround(rk, x, z, r * 0.4);
    scene.add(rk);
  }
  const flowerMats = [MAT.pink, MAT.red, MAT.tan];
  for (let i = 0; i < 9; i++) {
    const x = (rnd() - 0.5) * 9, z = 0.8 + rnd() * 3.6;
    if (Math.hypot(x - 1.9, z - 1.7) < 0.8) continue;
    const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.16, 3, 6), MAT.crown);
    stem.position.set(x, terrainH(x, z) + 0.1, z); scene.add(stem);
    const head = new THREE.Mesh(blob(0.055, 0.08, 3, i), flowerMats[i % 3]);
    head.position.set(x, terrainH(x, z) + 0.24, z); scene.add(head);
  }
}

/* ---------------- 相机：轨道 + 预设机位 ---------------- */
const VIEWS = {
  overview: { az: 0.5, el: 0.36, dist: 18.5, t: [-0.2, 1.3, -1.2] },
  hill:     { az: 0.15, el: 0.16, dist: 4.2,  t: [0.2, 0.8, 3.0] },
  doll:     { az: -0.28, el: 0.22, dist: 3.6, t: [1.9, 1.05, 1.7] },
  house:    { az: 0.85, el: 0.30, dist: 6.4,  t: [-2.6, 1.2, -1.8] },
};
const params = new URLSearchParams(location.search);
const startView = VIEWS[params.get('view')] || VIEWS.overview;
const cam = { ...startView, t: [...startView.t] };
const goal = { ...startView, t: [...startView.t] };
function applyCam() {
  const cx = cam.t[0] + cam.dist * Math.cos(cam.el) * Math.sin(cam.az);
  const cy = cam.t[1] + cam.dist * Math.sin(cam.el);
  const cz = cam.t[2] + cam.dist * Math.cos(cam.el) * Math.cos(cam.az);
  camera.position.set(cx, cy, cz);
  camera.lookAt(cam.t[0], cam.t[1], cam.t[2]);
}
applyCam();
document.querySelectorAll('.chip').forEach((ch) => {
  ch.addEventListener('click', () => {
    document.querySelectorAll('.chip').forEach((c) => c.classList.remove('on'));
    ch.classList.add('on');
    const v = VIEWS[ch.dataset.view]; if (!v) return;
    Object.assign(goal, { az: v.az, el: v.el, dist: v.dist }); goal.t = [...v.t];
  });
});
{ // 拖拽转视角 / 滚轮推近 / 双指捏合
  const el = renderer.domElement;
  const pts = new Map(); let pinchD = 0;
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) {
      goal.az -= (e.clientX - prev[0]) * 0.005;
      goal.el = THREE.MathUtils.clamp(goal.el + (e.clientY - prev[1]) * 0.004, 0.06, 1.25);
    } else if (pts.size === 2) {
      const [p1, p2] = [...pts.values()];
      const d = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]);
      if (pinchD) goal.dist = THREE.MathUtils.clamp(goal.dist * pinchD / d, 3.2, 17);
      pinchD = d;
    }
  });
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinchD = 0; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', (e) => { e.preventDefault(); goal.dist = THREE.MathUtils.clamp(goal.dist * (1 + Math.sign(e.deltaY) * 0.09), 3.2, 17); }, { passive: false });
  goal.az = THREE.MathUtils.clamp(goal.az, -1.6, 1.6);
}

/* ---------------- 循环 ---------------- */
const still = params.get('still') === '1';
const clock = new THREE.Clock();
let frames = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  const k = 1 - Math.exp(-dt * 5.5);
  cam.az += (goal.az - cam.az) * k; cam.el += (goal.el - cam.el) * k; cam.dist += (goal.dist - cam.dist) * k;
  for (let i = 0; i < 3; i++) cam.t[i] += (goal.t[i] - cam.t[i]) * k;
  applyCam();
  if (!still) {
    clouds.children.forEach((c, i) => { c.position.x += Math.sin(t * 0.05 + i * 1.7) * 0.0009; });
    doll.scale.y = 1 + Math.sin(t * 1.6) * 0.008;
    heroTree.rotation.z = Math.sin(t * 0.7) * 0.004;
  }
  renderer.render(scene, camera);
  if (++frames === 3) {
    window.__feltReady = true;
    const boot = document.getElementById('boot'); if (boot) boot.style.display = 'none';
  }
}
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 0.8 ? 46 : 32;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
window.__feltInfo = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles });
