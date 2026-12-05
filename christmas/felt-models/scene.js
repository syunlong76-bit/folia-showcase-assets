// 毛毡素材库 · 实时 3D 模型版 —— 每件都是几何 + 毡材质的实时模型（做法同 papercraft-models 的评审架构、
// papercraft-felt 的毡材质语言）：程序化纤维纹理（map+bump 同步）+ MeshPhysicalMaterial sheen 掠射绒光
// + fresnel 轮廓绒光；主角与主件再加噪点断丝绒毛壳。没有一张平面图片。
import * as THREE from 'three';

const showErr = (m) => { if (window.showErr) window.showErr(m); else console.error(m); };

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
function fbm(x, y, z, oct = 4) { let a = 0, amp = 0.5, f = 1; for (let i = 0; i < oct; i++) { a += amp * vnoise(x * f, y * f, z * f); f *= 2.03; amp *= 0.5; } return a; }

/* ---------------- 程序化纤维纹理（512 足够近看；尺寸克制保 iOS 纹理上限） ---------------- */
function feltTextures({ base, tones, size = 512, strands = 7000, seed = 7, blotch = 26 }) {
  const rnd = lcg(seed);
  const cA = document.createElement('canvas'); cA.width = cA.height = size;
  const cB = document.createElement('canvas'); cB.width = cB.height = size;
  const a = cA.getContext('2d'), b = cB.getContext('2d');
  a.fillStyle = base; a.fillRect(0, 0, size, size);
  b.fillStyle = '#808080'; b.fillRect(0, 0, size, size);
  for (let i = 0; i < blotch; i++) {
    const x = rnd() * size, y = rnd() * size, r = 30 + rnd() * 120;
    const col = tones[Math.floor(rnd() * tones.length)];
    const g = a.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col + '2e'); g.addColorStop(1, col + '00');
    a.fillStyle = g; a.beginPath(); a.arc(x, y, r, 0, 7); a.fill();
    const gb = b.createRadialGradient(x, y, 0, x, y, r);
    const gv = rnd() > 0.5 ? '255,255,255' : '0,0,0';
    gb.addColorStop(0, `rgba(${gv},0.07)`); gb.addColorStop(1, `rgba(${gv},0)`);
    b.fillStyle = gb; b.beginPath(); b.arc(x, y, r, 0, 7); b.fill();
  }
  for (let i = 0; i < strands; i++) {
    const x = rnd() * size, y = rnd() * size;
    const ang = rnd() * Math.PI * 2;
    const fly = rnd() < 0.1;
    const len = (fly ? 8 : 3) + rnd() * (fly ? 9 : 5);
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
function strandAlphaTexture(seed = 3, size = 256) {
  const rnd = lcg(seed);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) {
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

/* ---------------- 毡材质：sheen + fresnel 绒光；userData.felt 登记绒毛壳参数 ---------------- */
function feltMaterial({ tex, tint = 0xffffff, fuzz = 0xffffff, fuzzStrength = 0.38, repeat = 2, bumpScale = 0.5, sheen = 0.7, thick = 0.03, extra = {} }) {
  const map = tex.map.clone(); map.repeat.set(repeat, repeat); map.needsUpdate = true;
  const bump = tex.bump.clone(); bump.repeat.set(repeat, repeat); bump.needsUpdate = true;
  const m = new THREE.MeshPhysicalMaterial({
    map, bumpMap: bump, bumpScale, color: tint,
    roughness: 0.96, metalness: 0,
    sheen, sheenRoughness: 0.72, sheenColor: new THREE.Color(fuzz),
    ...extra,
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
  m.userData.felt = { color: fuzz, thick };
  return m;
}
function shellMaterial(baseColor, layer, step, fuzz, texRepeat = 8) {
  const col = new THREE.Color(baseColor).lerp(new THREE.Color(0xffffff), 0.04 + layer * 0.03);
  const at = strandTex.clone(); at.repeat.set(texRepeat, texRepeat); at.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: 1, metalness: 0, alphaMap: at, alphaTest: 0.04 + layer * 0.11, side: THREE.FrontSide });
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
function addShells(mesh, baseColor, { layers = 3, step = 0.03, fuzz = 0xffffff, texRepeat = 8 } = {}) {
  const g = new THREE.Group();
  for (let i = 1; i <= layers; i++) {
    const s = new THREE.Mesh(mesh.geometry, shellMaterial(baseColor, i, step, fuzz, texRepeat));
    s.position.copy(mesh.position); s.rotation.copy(mesh.rotation); s.scale.copy(mesh.scale);
    g.add(s);
  }
  if (mesh.parent) mesh.parent.add(g);
  return g;
}
/* 给一棵子树里所有带 felt 登记的网格各加 2 层绒毛壳（主角专用） */
const fuzzNoiseTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); const im = g.createImageData(256, 256);
  for (let i = 0; i < im.data.length; i += 4) { const v = 90 + Math.random() * 165; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; return tx; })();
function fuzzShell(geo, felt, layer) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(felt.color) }, uNoise: { value: fuzzNoiseTex }, uThick: { value: felt.thick * (layer ? 1.0 : 0.45) }, uLayer: { value: layer }, uAlpha: { value: layer ? 0.17 : 0.30 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; uniform float uThick;\nvoid main(){ vUv = uv; vec3 p = position + normal * uThick; vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vN; varying vec3 vV; varying vec2 vUv; uniform vec3 uColor; uniform sampler2D uNoise; uniform float uLayer; uniform float uAlpha;\nvoid main(){ float fr = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.3); float n = texture2D(uNoise, vUv * 6.0).r; float cut = uLayer * 0.40; float a = uAlpha * fr * smoothstep(cut, cut + 0.32, n); if (a < 0.004) discard; gl_FragColor = vec4(uColor, a); }',
    transparent: true, depthWrite: false });
  const m = new THREE.Mesh(geo, mat); m.castShadow = false; m.receiveShadow = false; return m;
}
function addFuzz(root) { const jobs = []; root.traverse((o) => { if (o.isMesh && o.material && o.material.userData && o.material.userData.felt) { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; const maxDim = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z); if (maxDim < 3.4) jobs.push(o); } }); // 大件平板（校舍墙身/屋顶/侧楼）不挂绒壳：正面会浮一层雾板压住窗格
  for (const o of jobs) for (let l = 0; l < 2; l++) { const s = fuzzShell(o.geometry, o.material.userData.felt, l); s.position.copy(o.position); s.rotation.copy(o.rotation); s.scale.copy(o.scale); o.parent.add(s); } }

/* ---------------- 形体工具 ---------------- */
function roughen(geo, amp, freq, seed = 0) {
  if (!geo.attributes.normal) geo.computeVertexNormals();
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
function blob(r, amp = 0.09, freq = 1.6, seed = 0, w = 28, h = 20) {
  const g = new THREE.SphereGeometry(r, w, h);
  return roughen(g, r * amp, freq / r, seed);
}
function mergeParts(parts) { const pos = [], nor = [], uv = []; const M = new THREE.Matrix4(), NM = new THREE.Matrix3(), V = new THREE.Vector3(), NV = new THREE.Vector3(), E = new THREE.Euler();
  for (const p of parts) { const g0 = p.g.index ? p.g.toNonIndexed() : p.g;
    M.makeRotationFromEuler(E.set(p.rx || 0, p.ry || 0, p.rz || 0)); M.scale(V.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1)); M.setPosition(p.x || 0, p.y || 0, p.z || 0); NM.getNormalMatrix(M);
    const pa = g0.attributes.position, na = g0.attributes.normal, ua = g0.attributes.uv;
    for (let i = 0; i < pa.count; i++) { V.fromBufferAttribute(pa, i).applyMatrix4(M); pos.push(V.x, V.y, V.z); NV.fromBufferAttribute(na, i).applyMatrix3(NM).normalize(); nor.push(NV.x, NV.y, NV.z); uv.push(ua ? ua.getX(i) : 0, ua ? ua.getY(i) : 0); } }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out; }
const sph = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h);
function mesh(geo, mat, parent, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
function tube(p1, p2, r, mat, parent) {
  const a = new THREE.Vector3(...p1), b = new THREE.Vector3(...p2);
  const d = b.clone().sub(a), len = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  m.castShadow = true; if (parent) parent.add(m);
  return m;
}
/* 径向柔光贴图（光晕/光池共用） */
function glowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.32)') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62);
  gr.addColorStop(0, inner); gr.addColorStop(0.45, mid); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); return t;
}
const glowTex = glowTexture();
function haloSprite(color, scale, opacity = 0.8) {
  const m = new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });
  const s = new THREE.Sprite(m); s.scale.setScalar(scale); return s;
}
function lightPool(color, r, opacity = 0.55) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; return m;
}

/* ---------------- 材质色板（羊毛染色：略灰柔和） ---------------- */
const TEX = {
  skin:   feltTextures({ base: '#eab184', tones: ['#f6cf9f', '#d1915c', '#eec39a'], seed: 67 }),
  navy:   feltTextures({ base: '#2e4059', tones: ['#46597a', '#22334a', '#3a4f6e'], seed: 71 }),
  jean:   feltTextures({ base: '#33506e', tones: ['#476a8c', '#27405a'], seed: 73 }),
  white:  feltTextures({ base: '#f2ecdc', tones: ['#fffdf4', '#d9d2bd'], seed: 79 }),
  red:    feltTextures({ base: '#c23b2a', tones: ['#d65443', '#a02c1e'], seed: 83 }),
  hairB:  feltTextures({ base: '#6e4a2c', tones: ['#96683f', '#4a2e1a', '#7d5636'], seed: 89 }),
  hairG:  feltTextures({ base: '#282119', tones: ['#59493a', '#171310'], seed: 97 }),
  grass:  feltTextures({ base: '#8cab5e', tones: ['#7a9a4e', '#9dbc6c', '#a9c47a'], seed: 11 }),
  grassD: feltTextures({ base: '#66884a', tones: ['#587a3e', '#74955a', '#4f7038'], seed: 23 }),
  cream:  feltTextures({ base: '#ece1c9', tones: ['#ded0ae', '#f6ecd6', '#e2d2b2'], seed: 53 }),
  terra:  feltTextures({ base: '#b26a4c', tones: ['#9e5a3e', '#c37d5a', '#c98a68'], seed: 59 }),
  bark:   feltTextures({ base: '#8a6a4e', tones: ['#77573c', '#9c7c5c'], seed: 61 }),
  rock:   feltTextures({ base: '#a49e92', tones: ['#8f897d', '#b5afa2'], seed: 103 }),
  cloud:  feltTextures({ base: '#f2efe6', tones: ['#e6e1d2', '#faf7ee', '#ffffff'], seed: 41 }),
  cloudG: feltTextures({ base: '#9db3c2', tones: ['#879fb2', '#b3c5d2', '#7d94a8'], seed: 43 }),
  soil:   feltTextures({ base: '#6e4f30', tones: ['#7d5c3a', '#5d4026'], seed: 107 }),
  pink:   feltTextures({ base: '#e5a3b4', tones: ['#d98a94', '#f0bcc8'], seed: 109 }),
  yellow: feltTextures({ base: '#f2c531', tones: ['#f7d774', '#dda91c'], seed: 113 }),
  skyblu: feltTextures({ base: '#7fb3c8', tones: ['#93c2d6', '#6a9db4'], seed: 127 }),
  mtnF:   feltTextures({ base: '#a8bfb2', tones: ['#97b09f', '#bccfc2'], seed: 131 }),
  mtnN:   feltTextures({ base: '#74987f', tones: ['#64866e', '#86aa90'], seed: 137 }),
};
const FM = {
  skin:   feltMaterial({ tex: TEX.skin, fuzz: 0xf5cf9f, fuzzStrength: 0.30, repeat: 2.2, thick: 0.020, sheen: 0.5 }),
  skinPk: feltMaterial({ tex: TEX.skin, tint: 0xffc9a8, fuzz: 0xffd9bd, fuzzStrength: 0.3, repeat: 2, thick: 0.018, sheen: 0.5 }),
  navy:   feltMaterial({ tex: TEX.navy, fuzz: 0x7d94b8, repeat: 2.2, thick: 0.032 }),
  jean:   feltMaterial({ tex: TEX.jean, fuzz: 0x7f9cc0, repeat: 2.2, thick: 0.032 }),
  white:  feltMaterial({ tex: TEX.white, fuzz: 0xfff6e0, repeat: 2, thick: 0.028 }),
  red:    feltMaterial({ tex: TEX.red, fuzz: 0xff9a86, repeat: 2, thick: 0.028 }),
  hairB1: feltMaterial({ tex: TEX.hairB, fuzz: 0xa87c4c, repeat: 2.4, thick: 0.026 }),
  hairB2: feltMaterial({ tex: TEX.hairB, tint: 0xd8b28c, fuzz: 0xa87c4c, repeat: 2.4, thick: 0.026 }),
  hairB3: feltMaterial({ tex: TEX.hairB, tint: 0x9a7a56, fuzz: 0xa87c4c, repeat: 2.4, thick: 0.026 }),
  hairG:  feltMaterial({ tex: TEX.hairG, fuzz: 0x77644f, repeat: 2.4, thick: 0.026 }),
  grass:  feltMaterial({ tex: TEX.grass, fuzz: 0xd8e8ae, fuzzStrength: 0.5, repeat: 3, thick: 0.03 }),
  grassD: feltMaterial({ tex: TEX.grassD, fuzz: 0xcde0a2, fuzzStrength: 0.5, repeat: 3, thick: 0.03 }),
  cream:  feltMaterial({ tex: TEX.cream, fuzz: 0xfff4dc, fuzzStrength: 0.32, repeat: 2.4, thick: 0.026 }),
  terra:  feltMaterial({ tex: TEX.terra, fuzz: 0xffd9bd, fuzzStrength: 0.32, repeat: 2.4, thick: 0.026 }),
  bark:   feltMaterial({ tex: TEX.bark, fuzz: 0xe8cfaa, fuzzStrength: 0.3, repeat: 2.2, thick: 0.024 }),
  rock:   feltMaterial({ tex: TEX.rock, fuzz: 0xf2eee2, fuzzStrength: 0.26, repeat: 2.2, thick: 0.022 }),
  cloud:  feltMaterial({ tex: TEX.cloud, fuzz: 0xffffff, fuzzStrength: 0.5, repeat: 2.2, thick: 0.034 }),
  cloudG: feltMaterial({ tex: TEX.cloudG, fuzz: 0xdcebf4, fuzzStrength: 0.4, repeat: 2.2, thick: 0.034 }),
  soil:   feltMaterial({ tex: TEX.soil, fuzz: 0xc9a06a, fuzzStrength: 0.28, repeat: 2.4, thick: 0.024 }),
  pink:   feltMaterial({ tex: TEX.pink, fuzz: 0xffd3dd, fuzzStrength: 0.36, repeat: 2, thick: 0.026 }),
  yellow: feltMaterial({ tex: TEX.yellow, fuzz: 0xffe9a0, fuzzStrength: 0.36, repeat: 2, thick: 0.026 }),
  skyblu: feltMaterial({ tex: TEX.skyblu, fuzz: 0xd6ecfa, fuzzStrength: 0.34, repeat: 2, thick: 0.024 }),
  mtnF:   feltMaterial({ tex: TEX.mtnF, fuzz: 0xe4f0e6, fuzzStrength: 0.3, repeat: 2.6, thick: 0.026 }),
  mtnN:   feltMaterial({ tex: TEX.mtnN, fuzz: 0xcfe2cc, fuzzStrength: 0.34, repeat: 2.6, thick: 0.028 }),
  ground: feltMaterial({ tex: TEX.grass, tint: 0xcfd2ba, fuzz: 0xe8eec9, fuzzStrength: 0.3, repeat: 34, bumpScale: 0.4 }),
  mat:    feltMaterial({ tex: TEX.cream, tint: 0xd9d2bd, fuzz: 0xfff6e0, fuzzStrength: 0.25, repeat: 3, thick: 0.02 }),
  black:  new THREE.MeshStandardMaterial({ color: 0x26221f, roughness: 0.55 }),
  darkMetal: new THREE.MeshStandardMaterial({ color: 0x3a4148, roughness: 0.6, metalness: 0.35 }),
  eyeWhite: new THREE.MeshStandardMaterial({ color: 0xfdfaf4, roughness: 0.32 }),
  irisBoy: new THREE.MeshStandardMaterial({ color: 0x6e4525, roughness: 0.25 }),
  irisGirl: new THREE.MeshStandardMaterial({ color: 0x3d2a1a, roughness: 0.25 }),
  pupil: new THREE.MeshStandardMaterial({ color: 0x17100b, roughness: 0.2 }),
  hi: new THREE.MeshBasicMaterial({ color: 0xffffff }),
  brow: new THREE.MeshStandardMaterial({ color: 0x4a3220, roughness: 0.85 }),
  lid: new THREE.MeshStandardMaterial({ color: 0x8a6844, roughness: 0.95 }),
  mouth: new THREE.MeshStandardMaterial({ color: 0x9c4f38, roughness: 0.7 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xb9cdd6, roughness: 0.35, metalness: 0, sheen: 0.4, sheenColor: new THREE.Color(0xeaf6ff) }),
};
const blushTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(243,120,118,0.85)'); gr.addColorStop(0.55, 'rgba(243,130,120,0.38)'); gr.addColorStop(1, 'rgba(243,130,120,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })();

/* ---------------- 渲染器 / 场景 / 光 ---------------- */
const QPARAMS = new URLSearchParams(location.search);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
} catch (e) { showErr('WebGL 初始化失败：' + e.message); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, parseFloat(QPARAMS.get('dpr')) || 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false; // 光与绝大多数件静止：阴影图只在首帧烘一次（摆动件的影子不逐帧追，软阴影下不可辨）
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
window.__feltBooted = true; // 渲染器已建、构建开始——供页面看门狗区分「脚本没加载」与「首帧慢」
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xaec6d2);
scene.fog = new THREE.Fog(0xc3d2d2, 55, 130);
const camera = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 260);

scene.add(new THREE.HemisphereLight(0xd8e6ee, 0x9aa06e, 1.0));
const sun = new THREE.DirectionalLight(0xfff0d4, 1.8);
sun.position.set(16, 24, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
sun.shadow.camera.top = 36; sun.shadow.camera.bottom = -30;
sun.shadow.camera.far = 90; sun.shadow.bias = -0.0006; sun.shadow.radius = 5;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xdcebf7, 0.38);
fill.position.set(-14, 9, -10); scene.add(fill);

{ // 中性毡地面（整场一块，件与件之间不抢色）
  const g = new THREE.CircleGeometry(52, 48); g.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(g, FM.ground);
  ground.receiveShadow = true; ground.position.z = 3.5;
  scene.add(ground);
}
function sampleMat(parent, r = 2.3) {
  const m = mesh(new THREE.CylinderGeometry(r, r * 1.04, 0.09, 36), FM.mat, parent, 0, 0.045, 0);
  m.castShadow = false;
  return m;
}

/* ---------------- 毡偶（身份：男孩棕卷发+深蓝校服+红领巾；女孩黑长发+黄耳机+校服裙；大头小身约 2.5 头身） ---------------- */
function headGeo() { const g = new THREE.SphereGeometry(0.52, 48, 36); const pa = g.attributes.position; const V = new THREE.Vector3();
  for (let i = 0; i < pa.count; i++) { V.fromBufferAttribute(pa, i); const ny = V.y / 0.52;
    let w = 1 + 0.095 * Math.exp(-(((ny + 0.10) / 0.30) ** 2));
    if (ny < -0.45) w -= 0.30 * Math.min(1, (-ny - 0.45) / 0.55);
    if (ny > 0.35) w += 0.03;
    V.x *= w; V.z *= (V.z < -0.05 ? w * 0.95 : w); V.y *= 1.07;
    pa.setXYZ(i, V.x, V.y, V.z); }
  g.computeVertexNormals(); return g; }
function buildHead(girl, headG) {
  mesh(headGeo(), FM.skin, headG);
  const irisM = girl ? FM.irisGirl : FM.irisBoy, eyeS = girl ? 1.10 : 1.0;
  for (const s of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(0.185 * s, 0.03, 0.450); eye.rotation.y = -0.16 * s; eye.rotation.x = -0.12; headG.add(eye);
    const ball = mesh(sph(0.100, 24, 18), FM.eyeWhite, eye); ball.scale.set(eyeS, eyeS * 1.22, eyeS * 0.66);
    const iris = mesh(sph(0.063, 20, 14), irisM, eye, 0, 0.002, 0.050 * eyeS); iris.scale.set(1, 1.18, 0.42);
    const pup = mesh(sph(0.033, 16, 12), FM.pupil, eye, 0, 0.002, 0.066 * eyeS); pup.scale.set(1, 1.22, 0.38);
    const hi1 = mesh(sph(0.0155, 8, 8), FM.hi, eye, -0.022, 0.034, 0.076 * eyeS); hi1.castShadow = false;
    const hi2 = mesh(sph(0.008, 8, 8), FM.hi, eye, 0.020, -0.022, 0.070 * eyeS); hi2.castShadow = false;
    const lid = mesh(new THREE.TorusGeometry(0.102 * eyeS, 0.0052, 8, 24, Math.PI * 0.62), FM.lid, eye, 0, 0.055, 0.024); lid.rotation.z = Math.PI * 0.19; lid.scale.set(1, 1.18, 1);
    const browCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.088, 0, 0), new THREE.Vector3(0, girl ? 0.034 : 0.027, 0.012), new THREE.Vector3(0.088, 0.005, 0));
    const brow = mesh(new THREE.TubeGeometry(browCurve, 12, girl ? 0.0090 : 0.0100, 6), FM.brow, headG, 0.185 * s, girl ? 0.222 : 0.212, 0.462); brow.scale.set(1, 0.62, 1); brow.rotation.y = -0.17 * s; brow.rotation.z = 0.03 * s;
    const ear = mesh(sph(0.098, 18, 14), FM.skin, headG, 0.545 * s, -0.03, -0.01); ear.scale.set(0.48, 0.80, 0.62);
    const earIn = mesh(sph(0.052, 14, 10), FM.skinPk, headG, 0.580 * s, -0.03, 0.012); earIn.scale.set(0.30, 0.58, 0.42);
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.088, 20), new THREE.MeshBasicMaterial({ map: blushTex, transparent: true, depthWrite: false, opacity: 0.6 }));
    blush.position.set(0.375 * s, -0.125, 0.468); blush.rotation.y = 0.74 * s; blush.rotation.x = -0.08; headG.add(blush);
  }
  const nose = mesh(sph(0.055, 16, 12), FM.skinPk, headG, 0, -0.072, 0.530); nose.scale.set(0.92, 0.74, 0.82);
  const mouthCurve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(girl ? -0.058 : -0.078, 0, 0), new THREE.Vector3(0, girl ? -0.042 : -0.054, 0.014), new THREE.Vector3(girl ? 0.058 : 0.078, 0.007, 0));
  const mouth = mesh(new THREE.TubeGeometry(mouthCurve, 16, 0.0105, 6), FM.mouth, headG, 0, -0.178, 0.520); mouth.scale.set(1, 0.66, 1);
}
function boyHairG(seed) {
  const rr = lcg(seed); const byMat = [[], [], []];
  byMat[0].push({ g: sph(0.55, 28, 20), x: 0, y: 0.10, z: -0.10 });
  for (let i = 0; i < 30; i++) { const th = rr() * Math.PI * 2, ph = Math.acos(1 - rr() * 0.92); let dx = Math.sin(ph) * Math.cos(th), dy = Math.cos(ph), dz = Math.sin(ph) * Math.sin(th);
    if (dz > 0.30 && dy < 0.38) { dz = 0.30; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l; }
    const r = 0.095 + rr() * 0.07, R = 0.50 + rr() * 0.05;
    byMat[(rr() * 3) | 0].push({ g: sph(r, 14, 10), x: dx * R, y: 0.06 + dy * R, z: -0.06 + dz * R, sx: 1, sy: 0.82 + rr() * 0.25, sz: 1 }); }
  for (let i = 0; i < 6; i++) { const a = -0.85 + i * 0.34, r = 0.102 + rr() * 0.026;
    byMat[(rr() * 3) | 0].push({ g: sph(r, 14, 10), x: Math.sin(a) * 0.40, y: 0.362 + Math.cos(a * 0.7) * 0.045, z: 0.335 - Math.abs(Math.sin(a)) * 0.10, sy: 0.85 }); }
  const grp = new THREE.Group();
  const mats = [FM.hairB1, FM.hairB2, FM.hairB3];
  byMat.forEach((parts, i) => { if (parts.length) mesh(mergeParts(parts), mats[i], grp); });
  const curl1 = mesh(new THREE.TorusGeometry(0.075, 0.030, 10, 20, 4.4), FM.hairB2, grp, 0.06, 0.615, 0.04); curl1.rotation.set(1.15, 0.3, 0.6);
  const curl2 = mesh(new THREE.TorusGeometry(0.055, 0.026, 10, 18, 4.0), FM.hairB1, grp, -0.10, 0.585, -0.03); curl2.rotation.set(0.9, -0.4, 2.4);
  return grp;
}
function girlHairG() {
  const parts = [
    { g: sph(0.545, 28, 20), x: 0, y: 0.10, z: -0.05 },
    { g: sph(0.56, 28, 20), x: 0, y: -0.12, z: -0.145, sx: 1.03, sy: 1.38, sz: 1.0 },
    { g: new THREE.CapsuleGeometry(0.088, 0.42, 6, 12), x: 0.465, y: -0.30, z: 0.10, rz: -0.06 },
    { g: new THREE.CapsuleGeometry(0.088, 0.42, 6, 12), x: -0.465, y: -0.30, z: 0.10, rz: 0.06 },
    { g: new THREE.CapsuleGeometry(0.058, 0.28, 6, 10), x: 0.40, y: -0.20, z: 0.31, rz: -0.10 },
    { g: new THREE.CapsuleGeometry(0.058, 0.28, 6, 10), x: -0.40, y: -0.20, z: 0.31, rz: 0.10 },
  ];
  for (let i = 0; i < 5; i++) { const fx = -0.30 + i * 0.15; parts.push({ g: sph(0.115, 14, 10), x: fx, y: 0.335 - Math.abs(fx) * 0.10, z: 0.415 - Math.abs(fx) * 0.30, sx: 1.15, sy: 0.72, sz: 0.5 }); }
  const grp = new THREE.Group(); mesh(mergeParts(parts), FM.hairG, grp);
  const ah1 = mesh(new THREE.TorusGeometry(0.085, 0.013, 8, 18, 3.6), FM.hairG, grp, 0.03, 0.615, 0); ah1.rotation.set(0.4, 0, 0.5);
  const ah2 = mesh(new THREE.TorusGeometry(0.055, 0.011, 8, 16, 3.2), FM.hairG, grp, -0.07, 0.63, -0.03); ah2.rotation.set(-0.3, 0.4, 2.2);
  const band = mesh(new THREE.TorusGeometry(0.565, 0.034, 10, 36, Math.PI), FM.yellow, grp, 0, 0.03, 0); band.rotation.x = -0.07;
  for (const s of [-1, 1]) { const cup = mesh(new THREE.CylinderGeometry(0.160, 0.160, 0.090, 24), FM.yellow, grp, 0.548 * s, -0.01, 0.01); cup.rotation.z = Math.PI / 2;
    const pad = mesh(new THREE.CylinderGeometry(0.118, 0.118, 0.098, 20), FM.white, grp, 0.548 * s, -0.01, 0.01); pad.rotation.z = Math.PI / 2; }
  return grp;
}
function buildHero(girl, seedB) {
  const root = new THREE.Group(); const bob = new THREE.Group(); root.add(bob);
  const mkLeg = (side) => { const hip = new THREE.Group(); hip.position.set(0.155 * side, 0.64, 0); bob.add(hip);
    if (girl) { mesh(new THREE.CapsuleGeometry(0.072, 0.34, 6, 12), FM.white, hip, 0, -0.29, 0);
      const shoe = mesh(sph(0.096, 18, 12), FM.black, hip, 0, -0.60, 0.048); shoe.scale.set(0.84, 0.52, 1.38);
    } else { mesh(new THREE.CapsuleGeometry(0.105, 0.34, 6, 14), FM.jean, hip, 0, -0.27, 0);
      mesh(new THREE.CylinderGeometry(0.110, 0.112, 0.075, 16), FM.jean, hip, 0, -0.465, 0);
      const sole = mesh(sph(0.105, 18, 12), FM.white, hip, 0, -0.618, 0.045); sole.scale.set(0.76, 0.30, 1.52);
      const upper = mesh(sph(0.105, 18, 12), FM.white, hip, 0, -0.575, 0.038); upper.scale.set(0.74, 0.52, 1.48);
      const toe = mesh(sph(0.07, 14, 10), FM.terra, hip, 0, -0.578, 0.155); toe.scale.set(0.95, 0.55, 0.8); }
    return hip; };
  const legL = mkLeg(-1), legR = mkLeg(1);
  const pelvis = mesh(sph(0.30, 20, 14), girl ? FM.navy : FM.jean, bob, 0, 0.70, 0); pelvis.scale.set(1, 0.55, 0.80);
  const torso = mesh(new THREE.CylinderGeometry(0.295, 0.35, 0.68, 28), FM.navy, bob, 0, 1.02, 0); torso.scale.set(1, 1, 0.80);
  const shoulders = mesh(sph(0.315, 22, 16), FM.navy, bob, 0, 1.335, 0); shoulders.scale.set(1, 0.55, 0.82);
  const shirt = mesh(sph(0.50, 22, 16), FM.white, bob, 0, 1.16, 0.205); shirt.scale.set(0.255, 0.40, 0.155);
  for (const s of [-1, 1]) { const col = mesh(new THREE.BoxGeometry(0.115, 0.048, 0.020), FM.white, bob, 0.064 * s, 1.408, 0.230); col.rotation.set(-0.42, -0.42 * s, 0.12 * s);
    const btn = mesh(sph(0.019, 10, 8), FM.black, bob, 0.148 * s, 1.06, 0.243); btn.castShadow = false;
    const btn2 = mesh(sph(0.019, 10, 8), FM.black, bob, 0.150 * s, 0.90, 0.252); btn2.castShadow = false; }
  mesh(sph(0.048, 12, 10), FM.red, bob, 0, 1.345, 0.262);
  const tail = mesh(new THREE.ConeGeometry(0.088, 0.21, 14), FM.red, bob, 0, 1.205, 0.268); tail.rotation.x = Math.PI - 0.06;
  if (girl) { const skirtGeo = new THREE.CylinderGeometry(0.345, 0.52, 0.42, 48, 1, true); const pa = skirtGeo.attributes.position; const V = new THREE.Vector3();
    for (let i = 0; i < pa.count; i++) { V.fromBufferAttribute(pa, i); const a = Math.atan2(V.z, V.x); const k = 1 + 0.045 * Math.sin(a * 14); pa.setXYZ(i, V.x * k, V.y, V.z * k); }
    skirtGeo.computeVertexNormals();
    const skirtMat = feltMaterial({ tex: TEX.navy, fuzz: 0x7d94b8, repeat: 2.2, thick: 0.032, extra: { side: THREE.DoubleSide } });
    const skirt = mesh(skirtGeo, skirtMat, bob, 0, 0.845, 0); skirt.scale.set(1, 1, 0.88);
    mesh(new THREE.CylinderGeometry(0.348, 0.352, 0.075, 28), FM.navy, bob, 0, 1.055, 0).scale.set(1, 1, 0.86); }
  const mkArm = (side) => { const sh = new THREE.Group(); sh.position.set(0.335 * side, 1.30, 0); bob.add(sh);
    mesh(new THREE.CapsuleGeometry(0.083, 0.20, 6, 12), FM.navy, sh, 0, -0.155, 0);
    const el = new THREE.Group(); el.position.set(0, -0.325, 0); sh.add(el);
    mesh(new THREE.CapsuleGeometry(0.067, 0.155, 6, 12), FM.navy, el, 0, -0.125, 0);
    mesh(new THREE.CylinderGeometry(0.071, 0.073, 0.05, 14), FM.white, el, 0, -0.238, 0);
    const hand = mesh(sph(0.072, 14, 12), FM.skin, el, 0, -0.315, 0); hand.scale.set(0.9, 1.12, 0.92);
    sh.rotation.z = 0.10 * side; el.rotation.x = -0.12;
    return { sh, el }; };
  const armL = mkArm(-1), armR = mkArm(1);
  const neck = new THREE.Group(); neck.position.set(0, 1.40, 0); bob.add(neck);
  mesh(new THREE.CylinderGeometry(0.088, 0.098, 0.15, 14), FM.skin, neck, 0, 0.03, 0);
  const headG = new THREE.Group(); headG.position.set(0, 0.545, 0); neck.add(headG);
  buildHead(girl, headG);
  headG.add(girl ? girlHairG() : boyHairG(seedB));
  addFuzz(bob);
  return { root, bob, neck, armL, armR, legL, legR };
}
function poseSit(h) { h.legL.rotation.set(-1.25, 0, 0.5); h.legR.rotation.set(-1.25, 0, -0.5); h.legL.rotation.y = -0.45; h.legR.rotation.y = 0.45; h.bob.position.y = -0.40; h.armL.sh.rotation.z = -0.35; h.armR.sh.rotation.z = 0.35; h.armL.el.rotation.x = -0.5; h.armR.el.rotation.x = -0.5; }
function poseRun(h) { h.legL.rotation.x = 0.62; h.legR.rotation.x = -0.72; h.armL.sh.rotation.x = -0.55; h.armR.sh.rotation.x = 0.55; h.armL.el.rotation.x = -0.95; h.armR.el.rotation.x = -0.95; h.bob.rotation.x = 0.10; h.bob.position.y = 0.07; h.neck.rotation.x = -0.05; }
/* 毡伞：伞盖（球面扇）+ 伞骨尖 + 杆 + J 柄 */
function buildUmbrella(r = 1.0, mat = FM.red) {
  const g = new THREE.Group();
  const canopyGeo = new THREE.SphereGeometry(r, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.42);
  roughen(canopyGeo, 0.012, 3, 5);
  const canopy = mesh(canopyGeo, mat, g, 0, 0, 0); canopy.scale.y = 0.62;
  const tip = mesh(new THREE.CylinderGeometry(0.016, 0.03, 0.22, 8), FM.bark, g, 0, r * 0.62 + 0.08, 0);
  const pole = mesh(new THREE.CylinderGeometry(0.022, 0.022, r * 1.5, 8), FM.bark, g, 0, -r * 0.55, 0);
  const hook = mesh(new THREE.TorusGeometry(0.09, 0.02, 8, 16, Math.PI), FM.bark, g, 0.09, -r * 1.28, 0); hook.rotation.z = Math.PI;
  return g;
}

const anims = []; // {fn(t, dt)}
const PIECES3D = {}; // key -> Group（已入场）
function register(key, group) { PIECES3D[key] = group; scene.add(group); return group; }
function heroPiece(key, girl, seed, pose) {
  const g = new THREE.Group(); sampleMat(g, 1.7);
  const h = buildHero(girl, seed);
  if (pose) pose(h);
  g.add(h.root); register(key, g);
  anims.push({ fn: (t) => { h.bob.rotation.z = Math.sin(t * 0.85 + seed) * 0.014; } });
  return { g, h };
}

/* ================= 人物组 10 件 ================= */
heroPiece('boyStand', false, 301, null);
heroPiece('boySit', false, 311, poseSit);
heroPiece('boyRun', false, 321, poseRun);
{ // 男孩 · 回头望：身背向镜头，头越肩回望
  const { g, h } = heroPiece('boyBack', false, 331, null);
  h.root.rotation.y = Math.PI;
  h.neck.rotation.y = -2.30; h.neck.rotation.z = 0.10;
  h.armR.sh.rotation.x = 0.35;
}
heroPiece('girlStand', true, 401, null);
heroPiece('girlSit', true, 411, poseSit);
{ // 女孩 · 撑伞
  const { g, h } = heroPiece('girlUmb', true, 421, null);
  h.armR.sh.rotation.set(-2.55, 0, -0.22); h.armR.el.rotation.x = -0.28;
  const umb = buildUmbrella(1.05); umb.position.set(0.50, 2.78, 0.12); umb.rotation.z = 0.06; g.add(umb);
}
{ // 双人 · 共伞
  const g = new THREE.Group(); sampleMat(g, 2.5);
  const hb = buildHero(false, 501); hb.root.position.x = -0.60; hb.root.rotation.y = 0.14; g.add(hb.root);
  const hg = buildHero(true, 511); hg.root.position.x = 0.60; hg.root.rotation.y = -0.14; g.add(hg.root);
  hb.armR.sh.rotation.set(-2.45, 0, -0.15); hb.armR.el.rotation.x = -0.3;
  const umb = buildUmbrella(1.35); umb.position.set(0.02, 2.95, 0.02); umb.rotation.z = 0.05; g.add(umb);
  register('duoUmb', g);
}
{ // 双人 · 背影并肩
  const g = new THREE.Group(); sampleMat(g, 2.5);
  const hb = buildHero(false, 521); hb.root.position.x = -0.56; hb.root.rotation.y = Math.PI - 0.16; g.add(hb.root);
  const hg = buildHero(true, 531); hg.root.position.x = 0.56; hg.root.rotation.y = Math.PI + 0.16; g.add(hg.root);
  register('duoBack', g);
}
function buildSwing(frameMat, seatMat) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    tube([s * 1.55, 0, -0.55], [s * 1.28, 2.85, 0], 0.055, frameMat, g);
    tube([s * 1.55, 0, 0.55], [s * 1.28, 2.85, 0], 0.055, frameMat, g);
    tube([s * 1.55, 0, -0.55], [s * 1.55, 0, 0.55], 0.045, frameMat, g);
  }
  tube([-1.45, 2.85, 0], [1.45, 2.85, 0], 0.06, frameMat, g);
  const pivot = new THREE.Group(); pivot.position.set(0, 2.85, 0); g.add(pivot);
  for (const s of [-1, 1]) tube([s * 0.95, 0, 0], [s * 0.95, -1.92, 0], 0.016, FM.darkMetal, pivot);
  const seat = mesh(new THREE.BoxGeometry(2.2, 0.09, 0.52, 4, 1, 2), seatMat, pivot, 0, -1.97, 0);
  roughen(seat.geometry, 0.008, 4, 2);
  return { g, pivot };
}
{ // 双人 · 秋千同坐（随秋千一起轻摆）
  const g = new THREE.Group(); sampleMat(g, 2.7);
  const sw = buildSwing(FM.bark, FM.terra); g.add(sw.g);
  const hb = buildHero(false, 541); hb.legL.rotation.x = -0.95; hb.legR.rotation.x = -0.95; hb.root.position.set(-0.55, -2.52, 0); sw.pivot.add(hb.root);
  const hg = buildHero(true, 551); hg.legL.rotation.x = -0.95; hg.legR.rotation.x = -0.95; hg.root.position.set(0.55, -2.52, 0); sw.pivot.add(hg.root);
  register('duoSwing', g);
  anims.push({ fn: (t) => { sw.pivot.rotation.x = Math.sin(t * 0.85) * 0.065; } });
}

/* ================= 场景组 12 件 ================= */
function windowUnit(parent, x, y, z, lit, s = 1) {
  const fr = mesh(new THREE.BoxGeometry(0.52 * s, 0.66 * s, 0.07), FM.bark, parent, x, y, z);
  const paneMat = lit ? new THREE.MeshStandardMaterial({ color: 0xffc98a, emissive: 0xffa64d, emissiveIntensity: 0.85, roughness: 0.6 }) : FM.glass;
  const pane = mesh(new THREE.BoxGeometry(0.42 * s, 0.56 * s, 0.03), paneMat, parent, x, y, z + 0.03);
  pane.castShadow = false;
  mesh(new THREE.BoxGeometry(0.045 * s, 0.56 * s, 0.02), FM.bark, parent, x, y, z + 0.055).castShadow = false;
  mesh(new THREE.BoxGeometry(0.42 * s, 0.045 * s, 0.02), FM.bark, parent, x, y, z + 0.055).castShadow = false;
  return fr;
}
function roofPrism(w, h, d, mat, parent, y) {
  // 三棱柱：thetaStart=π/2 让三角截面尖顶朝上、底边朝下；截面高 = 1.5r、宽 = 1.73r
  const r = h / 1.5;
  const geo = new THREE.CylinderGeometry(r, r, w, 3, 1, false, Math.PI / 2);
  geo.rotateZ(Math.PI / 2);
  const m = mesh(geo, mat, parent, 0, y, 0);
  m.scale.z = d / (1.732 * r);
  return m;
}
{ // 毡校舍
  const g = new THREE.Group(); sampleMat(g, 3.1);
  const bodyGeo = new THREE.BoxGeometry(3.6, 2.5, 1.5, 5, 4, 3); roughen(bodyGeo, 0.03, 2.0, 5);
  mesh(bodyGeo, FM.cream, g, 0, 1.34, 0);
  roofPrism(4.1, 1.05, 2.1, FM.terra, g, 2.95);
  const tower = mesh(new THREE.BoxGeometry(0.62, 0.85, 0.62, 2, 2, 2), FM.cream, g, 0, 3.85, 0); roughen(tower.geometry, 0.015, 3, 4);
  roofPrism(0.85, 0.42, 0.85, FM.terra, g, 4.42);
  const clock = mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 20), FM.white, g, 0, 3.9, 0.33); clock.rotation.x = Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.035, 0.15, 0.02), FM.black, g, 0, 3.95, 0.37).castShadow = false;
  const hand2 = mesh(new THREE.BoxGeometry(0.035, 0.11, 0.02), FM.black, g, 0.05, 3.88, 0.37); hand2.rotation.z = -0.9; hand2.castShadow = false;
  let li = 0;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { if (r === 0 && (c === 1 || c === 2)) continue; windowUnit(g, -1.32 + c * 0.88, 1.05 + r * 1.05, 0.76, (li++ % 3 === 0), 1); }
  const door = mesh(new THREE.BoxGeometry(0.62, 1.15, 0.08), FM.bark, g, 0, 0.66, 0.77);
  mesh(new THREE.BoxGeometry(1.0, 0.14, 0.4), FM.rock, g, 0, 0.07, 0.95);
  const sign = mesh(new THREE.BoxGeometry(1.15, 0.3, 0.05), FM.cream, g, 0, 1.58, 0.79);
  mesh(new THREE.BoxGeometry(1.15, 0.3, 0.02), FM.terra, g, 0, 1.58, 0.76).castShadow = false;
  register('school', g);
}
{ // 教室的窗（墙面单件）
  const g = new THREE.Group(); sampleMat(g, 2.2);
  const wallGeo = new THREE.BoxGeometry(2.7, 2.3, 0.24, 5, 4, 1); roughen(wallGeo, 0.02, 2.2, 8);
  mesh(wallGeo, FM.terra, g, 0, 1.24, 0);
  mesh(new THREE.BoxGeometry(1.7, 1.5, 0.1), FM.bark, g, 0, 1.35, 0.13);
  const pane = mesh(new THREE.BoxGeometry(1.5, 1.3, 0.04), new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffb050, emissiveIntensity: 0.55, roughness: 0.55 }), g, 0, 1.35, 0.17);
  pane.castShadow = false;
  mesh(new THREE.BoxGeometry(0.05, 1.3, 0.03), FM.bark, g, 0, 1.35, 0.20).castShadow = false;
  mesh(new THREE.BoxGeometry(1.5, 0.05, 0.03), FM.bark, g, 0, 1.35, 0.20).castShadow = false;
  for (const s of [-1, 1]) { const cur = mesh(blob(0.30, 0.08, 2.4, s * 3), FM.pink, g, s * 0.62, 1.32, 0.24); cur.scale.set(0.75, 2.0, 0.4); }
  const boxF = mesh(new THREE.BoxGeometry(1.5, 0.22, 0.3), FM.bark, g, 0, 0.48, 0.22);
  for (let i = 0; i < 4; i++) { const fx = -0.55 + i * 0.37;
    mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 6), FM.grassD, g, fx, 0.68, 0.22).castShadow = false;
    mesh(blob(0.075, 0.08, 3, i * 2), i % 2 ? FM.pink : FM.yellow, g, fx, 0.83, 0.22); }
  register('classWin', g);
}
{ // 校门
  const g = new THREE.Group(); sampleMat(g, 2.9);
  for (const s of [-1, 1]) {
    const pilGeo = new THREE.BoxGeometry(0.55, 2.3, 0.55, 3, 5, 3); roughen(pilGeo, 0.02, 2.4, s);
    mesh(pilGeo, FM.rock, g, s * 1.7, 1.15, 0);
    const cap = mesh(new THREE.ConeGeometry(0.52, 0.42, 4), FM.terra, g, s * 1.7, 2.52, 0); cap.rotation.y = Math.PI / 4;
  }
  const beamGeo = new THREE.BoxGeometry(4.3, 0.34, 0.4, 6, 1, 1); roughen(beamGeo, 0.015, 2.6, 3);
  mesh(beamGeo, FM.bark, g, 0, 2.62, 0);
  mesh(new THREE.BoxGeometry(1.5, 0.52, 0.07), FM.cream, g, 0, 2.10, 0.1);
  mesh(new THREE.BoxGeometry(1.5, 0.52, 0.03), FM.terra, g, 0, 2.10, 0.05).castShadow = false;
  register('gate', g);
}
{ // 毛球树
  const g = new THREE.Group(); sampleMat(g, 2.3);
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.26, 1.6, 12, 5); roughen(trunkGeo, 0.03, 2.4, 7);
  mesh(trunkGeo, FM.bark, g, 0, 0.8, 0);
  tube([-0.05, 1.3, 0], [-0.55, 1.95, 0.15], 0.07, FM.bark, g);
  tube([0.05, 1.35, 0], [0.5, 2.0, -0.1], 0.06, FM.bark, g);
  const rr = lcg(99); const parts = [];
  for (let i = 0; i < 30; i++) { const th = rr() * Math.PI * 2, ph = Math.acos(1 - rr() * 1.7), R = 0.55 + rr() * 0.5;
    parts.push({ g: sph(0.20 + rr() * 0.13, 12, 10), x: Math.sin(ph) * Math.cos(th) * R, y: 2.45 + Math.cos(ph) * R * 0.8, z: Math.sin(ph) * Math.sin(th) * R }); }
  const crown = mesh(mergeParts(parts), FM.grassD, g);
  addShells(crown, 0x66884a, { layers: 3, step: 0.035, fuzz: 0xcde0a2 });
  register('pomtree', g);
}
{ // 秋千（空，轻摆）
  const g = new THREE.Group(); sampleMat(g, 2.5);
  const sw = buildSwing(FM.bark, FM.terra); g.add(sw.g);
  register('swing', g);
  anims.push({ fn: (t) => { sw.pivot.rotation.x = Math.sin(t * 0.8 + 1.3) * 0.05; } });
}
function buildBicycle(scale = 1) {
  const g = new THREE.Group();
  const wheelM = FM.black;
  for (const s of [-1, 1]) { const w = mesh(new THREE.TorusGeometry(0.34, 0.032, 10, 28), wheelM, g, s * 0.42, 0.36, 0);
    for (let i = 0; i < 3; i++) { const sp = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.64, 6), FM.darkMetal, g, s * 0.42, 0.36, 0); sp.rotation.z = i * Math.PI / 3; sp.castShadow = false; } }
  tube([-0.42, 0.36, 0], [0.02, 0.36, 0], 0.028, FM.terra, g);
  tube([0.02, 0.36, 0], [-0.10, 0.78, 0], 0.028, FM.terra, g);
  tube([-0.10, 0.78, 0], [0.36, 0.82, 0], 0.028, FM.terra, g);
  tube([0.36, 0.82, 0], [0.42, 0.36, 0], 0.028, FM.terra, g);
  tube([0.02, 0.36, 0], [0.36, 0.82, 0], 0.024, FM.terra, g);
  tube([-0.16, 0.86, 0], [0.02, 0.80, 0], 0.026, FM.terra, g);
  const seat = mesh(new THREE.BoxGeometry(0.24, 0.05, 0.13), FM.bark, g, -0.15, 0.90, 0);
  tube([0.40, 0.86, -0.16], [0.40, 0.86, 0.16], 0.02, FM.darkMetal, g);
  g.scale.setScalar(scale);
  return g;
}
{ // 车棚（棚 + 棚内一辆车）
  const g = new THREE.Group(); sampleMat(g, 2.7);
  for (const [px, pz] of [[-1.5, -0.7], [1.5, -0.7], [-1.5, 0.7], [1.5, 0.7]]) mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 10), FM.darkMetal, g, px, 0.95, pz);
  const roofGeo = new THREE.BoxGeometry(3.5, 0.09, 2.0, 6, 1, 4); roughen(roofGeo, 0.015, 2.6, 6);
  const roof = mesh(roofGeo, FM.skyblu, g, 0, 2.0, 0); roof.rotation.z = 0.045;
  const bike = buildBicycle(1.05); bike.position.set(-0.2, 0.02, 0.1); bike.rotation.y = 0.12; g.add(bike);
  register('bikeshed', g);
}
{ // 自行车
  const g = new THREE.Group(); sampleMat(g, 2.0);
  const bike = buildBicycle(1.25); bike.position.y = 0.02; g.add(bike);
  register('bicycle', g);
}
{ // 草丘
  const g = new THREE.Group(); sampleMat(g, 2.6);
  const mound = mesh(blob(1.75, 0.075, 1.5, 3), FM.grass, g, 0, 0.18, 0);
  mound.scale.set(1.3, 0.5, 1.0);
  addShells(mound, 0x8cab5e, { layers: 3, step: 0.042, fuzz: 0xe2f0b4 });
  const rr = lcg(31);
  for (let i = 0; i < 6; i++) { const fx = (rr() - 0.5) * 2.4, fz = (rr() - 0.5) * 1.3;
    mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 6), FM.grassD, g, fx, 0.95, fz).castShadow = false;
    mesh(blob(0.06, 0.08, 3, i), i % 2 ? FM.pink : FM.yellow, g, fx, 1.08, fz); }
  register('grasshill', g);
}
{ // 花丛
  const g = new THREE.Group(); sampleMat(g, 2.3);
  const bedGeo = new THREE.BoxGeometry(2.6, 0.34, 1.3, 5, 2, 3); roughen(bedGeo, 0.02, 2.6, 9);
  mesh(bedGeo, FM.soil, g, 0, 0.26, 0);
  mesh(new THREE.BoxGeometry(2.75, 0.12, 1.45), FM.bark, g, 0, 0.10, 0);
  const bush = mesh(blob(0.85, 0.1, 1.8, 12), FM.grassD, g, -0.75, 0.62, 0); bush.scale.set(1.15, 0.72, 0.8);
  const bush2 = mesh(blob(0.62, 0.1, 1.8, 15), FM.grassD, g, 0.85, 0.55, 0.15); bush2.scale.set(1.1, 0.7, 0.8);
  const rr = lcg(47); const cols = [FM.pink, FM.yellow, FM.red, FM.white];
  for (let i = 0; i < 15; i++) { const fx = (rr() - 0.5) * 2.3, fz = (rr() - 0.5) * 1.0;
    mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.3, 6), FM.grassD, g, fx, 0.55, fz).castShadow = false;
    mesh(blob(0.062, 0.08, 3, i * 3), cols[i % 4], g, fx, 0.74 + rr() * 0.12, fz); }
  register('flowerbed', g);
}
{ // 远山（3 层，前深后浅）
  const g = new THREE.Group(); sampleMat(g, 3.2);
  const mk = (w, h, mat, z, seed) => { const geo = new THREE.ConeGeometry(w, h, 7, 3); roughen(geo, 0.06, 1.4, seed);
    const m = mesh(geo, mat, g, 0, h / 2 + 0.05, z); m.scale.z = 0.45; return m; };
  mk(3.4, 2.5, FM.mtnF, -1.15, 21);
  const mid = mk(2.7, 2.0, FM.mtnN, -0.55, 22); mid.position.x = -0.9;
  const near = mk(2.2, 1.55, FM.grassD, -0.05, 23); near.position.x = 1.0;
  const cap = mesh(new THREE.ConeGeometry(0.62, 0.62, 7), FM.white, g, 0, 2.32, -1.15); cap.scale.z = 0.45;
  register('mountains', g);
}
{ // 地面片（样品：一块带路的草地断面）
  const g = new THREE.Group(); sampleMat(g, 2.4);
  const slabGeo = new THREE.CylinderGeometry(1.85, 1.9, 0.34, 36, 2); roughen(slabGeo, 0.012, 3, 4);
  mesh(slabGeo, FM.soil, g, 0, 0.26, 0);
  const top = mesh(new THREE.CylinderGeometry(1.82, 1.82, 0.1, 36), FM.grass, g, 0, 0.46, 0);
  const path = mesh(new THREE.BoxGeometry(3.0, 0.05, 0.62, 6, 1, 2), FM.cream, g, 0, 0.52, 0.25); path.rotation.y = 0.28; roughen(path.geometry, 0.008, 4, 8);
  const rr = lcg(63);
  for (let i = 0; i < 7; i++) { const a = rr() * Math.PI * 2, rad = 0.7 + rr() * 0.95; const fx = Math.cos(a) * rad, fz = Math.sin(a) * rad;
    if (Math.abs(fz - 0.25) < 0.4) continue;
    mesh(blob(0.055, 0.08, 3, i * 5), i % 2 ? FM.pink : FM.yellow, g, fx, 0.56, fz); }
  register('groundpiece', g);
}
{ // 教学楼侧楼（窄高，窗列）
  const g = new THREE.Group(); sampleMat(g, 2.6);
  const bodyGeo = new THREE.BoxGeometry(2.1, 3.6, 1.3, 4, 7, 3); roughen(bodyGeo, 0.028, 2.0, 14);
  mesh(bodyGeo, FM.cream, g, 0, 1.89, 0);
  mesh(new THREE.BoxGeometry(2.4, 0.18, 1.6), FM.terra, g, 0, 3.78, 0);
  let li = 0;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) windowUnit(g, -0.5 + c * 1.0, 0.85 + r * 0.82, 0.66, (li++ % 4 === 1), 0.92);
  mesh(new THREE.BoxGeometry(0.56, 1.05, 0.08), FM.bark, g, 0, 0.62, 0.67);
  register('sidebldg', g);
}

/* ================= 天气组 6 件 ================= */
function standPost(g, h, r = 1.6) { // 天空件的样品支架
  sampleMat(g, r);
  mesh(new THREE.CylinderGeometry(0.035, 0.045, h, 8), FM.darkMetal, g, 0, h / 2, 0);
}
function cloudCluster(mat, s = 1) {
  const g = new THREE.Group();
  const puffs = [[0, 0, 0, 1.15], [-0.95, -0.13, 0.08, 0.78], [0.92, -0.09, -0.06, 0.85], [0.32, 0.30, 0.04, 0.72], [-0.38, 0.22, -0.08, 0.64]];
  for (const [px, py, pz, pr] of puffs) { const m = mesh(blob(pr, 0.10, 1.5, px * 7 + pz * 13), mat, g, px, py, pz); m.scale.y = 0.62; }
  g.scale.setScalar(s);
  return g;
}
{ // 毡太阳
  const g = new THREE.Group(); standPost(g, 1.5, 1.9);
  const sunG = new THREE.Group(); sunG.position.y = 2.6; g.add(sunG);
  const halo = haloSprite(0xffdf8a, 3.4, 0.55); sunG.add(halo);
  const core = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.22, 28), new THREE.MeshStandardMaterial({ color: 0xffd76a, emissive: 0xffb52e, emissiveIntensity: 0.75, roughness: 0.7 }), sunG);
  core.rotation.x = Math.PI / 2;
  const rayParts = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; rayParts.push({ g: sph(0.30, 12, 10), x: Math.cos(a) * 1.02, y: Math.sin(a) * 1.02, z: 0, sx: 0.55, sy: 1.5, sz: 0.5, rz: a + Math.PI / 2 }); }
  mesh(mergeParts(rayParts), FM.yellow, sunG);
  register('sun', g);
  anims.push({ fn: (t) => { sunG.rotation.z = Math.sin(t * 0.24) * 0.05; } });
}
{ // 毡云朵
  const g = new THREE.Group(); standPost(g, 1.6, 1.9);
  const c = cloudCluster(FM.cloud, 1.15); c.position.y = 2.55; g.add(c);
  const c2 = cloudCluster(FM.cloud, 0.7); c2.position.set(1.15, 2.05, -0.4); g.add(c2);
  register('cloud', g);
  anims.push({ fn: (t) => { c.position.x = Math.sin(t * 0.3) * 0.06; c2.position.x = 1.15 + Math.sin(t * 0.3 + 2) * 0.05; } });
}
{ // 毡线雨幕：云 + 一根根毡线雨丝 + 地面积水
  const g = new THREE.Group(); sampleMat(g, 2.2);
  mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.1, 8), FM.darkMetal, g, -1.15, 0.55, -0.5);
  const c = cloudCluster(FM.cloudG, 1.25); c.position.set(0, 2.9, 0); g.add(c);
  const rr = lcg(77); const lineMat = FM.skyblu;
  const parts = [];
  for (let i = 0; i < 46; i++) { const lx = (rr() - 0.5) * 2.6, lz = (rr() - 0.5) * 0.9, len = 0.55 + rr() * 0.75;
    parts.push({ g: new THREE.CylinderGeometry(0.011, 0.011, len, 5), x: lx, y: 2.35 - len / 2, z: lz, rz: 0.16 }); }
  const rain = mesh(mergeParts(parts), lineMat, g); rain.castShadow = false;
  const pud = mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.05, 26), FM.skyblu, g, 0.2, 0.12, 0.25); pud.scale.z = 0.62;
  register('rain', g);
}
{ // 彩虹
  const g = new THREE.Group(); sampleMat(g, 2.6);
  const cols = [0xd96a4e, 0xeda83e, 0xf2d06b, 0x7fa653, 0x5e8f86];
  cols.forEach((c, i) => {
    const arc = mesh(new THREE.TorusGeometry(1.62 - i * 0.145, 0.075, 10, 40, Math.PI), new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 }), g, 0, 0.35, 0);
    arc.castShadow = false;
  });
  for (const s of [-1, 1]) { const cl = cloudCluster(FM.cloud, 0.55); cl.position.set(s * 1.62, 0.42, 0); g.add(cl); }
  register('rainbow', g);
}
{ // 飘落的树叶
  const g = new THREE.Group(); sampleMat(g, 2.0);
  const leafGeo = () => { const s = new THREE.SphereGeometry(0.16, 12, 8); s.scale(1, 0.16, 0.55); return s; };
  const cols = [FM.terra, FM.yellow, FM.red, FM.pink];
  const rr = lcg(55);
  const spots = [[-0.7, 1.9, 0.2, 0.6], [0.25, 2.35, -0.3, 2.2], [0.85, 1.55, 0.35, 1.2], [-0.2, 1.25, -0.5, 2.8], [0.55, 0.75, 0.55, 0.4], [-0.85, 0.85, -0.15, 1.7]];
  spots.forEach(([x, y, z, rz], i) => { const lf = mesh(leafGeo(), cols[i % 4], g, x, y, z); lf.rotation.set(rr() * 0.9, rr() * 2, rz); });
  for (let i = 0; i < 4; i++) { const lf = mesh(leafGeo(), cols[(i + 1) % 4], g, (rr() - 0.5) * 2.2, 0.16, (rr() - 0.5) * 1.4); lf.rotation.y = rr() * 3; }
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), FM.bark, g, 0.25, 2.62, -0.3).rotation.z = 0.5;
  register('leaves', g);
}
{ // 风吹草浪：草叶同向弯倒
  const g = new THREE.Group(); sampleMat(g, 2.2);
  const base = mesh(new THREE.CylinderGeometry(1.7, 1.8, 0.22, 30), FM.grass, g, 0, 0.2, 0);
  const rr = lcg(88);
  const mkBlades = (mat, bend) => { const parts = [];
    for (let i = 0; i < 42; i++) { const a = rr() * Math.PI * 2, rad = Math.sqrt(rr()) * 1.45; const bx = Math.cos(a) * rad, bz = Math.sin(a) * rad;
      parts.push({ g: new THREE.ConeGeometry(0.035, 0.5 + rr() * 0.35, 5), x: bx, y: 0.52, z: bz, rz: bend + (rr() - 0.5) * 0.22, rx: (rr() - 0.5) * 0.2 }); }
    return mesh(mergeParts(parts), mat, g); };
  mkBlades(FM.grassD, -0.62); mkBlades(FM.grass, -0.5);
  register('grasswind', g);
}

/* ================= 光源组 5 件 ================= */
function starGeo(R, depth = 0.09) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i / 10 * Math.PI * 2, r = i % 2 ? R * 0.45 : R;
    const px = Math.cos(a) * r, py = Math.sin(a) * r; if (i === 0) shape.moveTo(px, py); else shape.lineTo(px, py); }
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
}
{ // 毡月亮（月牙本体发光）
  const g = new THREE.Group(); standPost(g, 1.5, 1.9);
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.85, Math.PI * 0.32, Math.PI * 1.68, false);
  shape.absarc(0.34, 0, 0.68, Math.PI * 1.62, Math.PI * 0.38, true);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  const moonMat = new THREE.MeshStandardMaterial({ color: 0xf4e9c8, emissive: 0xd9c98f, emissiveIntensity: 0.5, roughness: 0.85 });
  const moon = mesh(geo, moonMat, g, 0, 2.55, -0.08);
  const halo = haloSprite(0xf7ecc0, 3.1, 0.5); halo.position.set(0, 2.55, -0.3); g.add(halo);
  register('moon', g);
}
const starMats = [];
{ // 毡星星（本体亮 + 慢闪）
  const g = new THREE.Group(); standPost(g, 1.3, 2.0);
  [[-0.85, 2.5, 0.42], [0.15, 2.95, 0.55], [0.95, 2.35, 0.36]].forEach(([x, y, R], i) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xf8efdb, emissive: 0xe8cf8e, emissiveIntensity: 0.7, roughness: 0.8 });
    starMats.push({ m, ph: i * 2.3 });
    mesh(starGeo(R), m, g, x, y, 0);
    const halo = haloSprite(0xf7ecc0, R * 4.2, 0.4); halo.position.set(x, y, -0.25); g.add(halo);
  });
  register('stars', g);
  anims.push({ fn: (t) => { for (const s of starMats) s.m.emissiveIntensity = 0.55 + 0.4 * (0.5 + 0.5 * Math.sin(t * 0.75 + s.ph)); } });
}
{ // 路灯（灯头本体透光 + 同轴光池 + 真实点光）
  const g = new THREE.Group(); sampleMat(g, 2.2);
  mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.18, 14), FM.darkMetal, g, 0, 0.18, 0);
  mesh(new THREE.CylinderGeometry(0.045, 0.06, 2.6, 10), FM.darkMetal, g, 0, 1.5, 0);
  tube([0, 2.72, 0], [0.42, 3.08, 0], 0.038, FM.darkMetal, g);
  tube([0.42, 3.08, 0], [0.55, 3.02, 0], 0.03, FM.darkMetal, g);
  const lampBall = mesh(sph(0.13, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffe2ae, emissive: 0xffb84d, emissiveIntensity: 2.2, roughness: 0.5 }), g, 0.55, 2.95, 0);
  lampBall.castShadow = false;
  const cap = mesh(new THREE.ConeGeometry(0.24, 0.16, 14), FM.darkMetal, g, 0.55, 3.14, 0);
  const halo = haloSprite(0xffcf8a, 1.5, 0.65); halo.position.set(0.55, 2.95, 0.15); g.add(halo);
  const pool = lightPool(0xffbe78, 1.25, 0.5); pool.position.set(0.55, 0.115, 0); g.add(pool);
  const pl = new THREE.PointLight(0xffbe78, 7, 8.5, 2); pl.position.set(0.55, 2.9, 0); g.add(pl);
  register('lamp', g);
}
{ // 透光的窗（光从窗本体透出 + 漏光 + 地面光池）
  const g = new THREE.Group(); sampleMat(g, 2.2);
  const wallGeo = new THREE.BoxGeometry(2.3, 2.2, 0.24, 5, 4, 1); roughen(wallGeo, 0.02, 2.2, 17);
  mesh(wallGeo, FM.cream, g, 0, 1.19, 0);
  mesh(new THREE.BoxGeometry(1.35, 1.35, 0.1), FM.bark, g, 0, 1.35, 0.13);
  const pane = mesh(new THREE.BoxGeometry(1.16, 1.16, 0.04), new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffab4a, emissiveIntensity: 1.5, roughness: 0.5 }), g, 0, 1.35, 0.17);
  pane.castShadow = false;
  mesh(new THREE.BoxGeometry(0.05, 1.16, 0.03), FM.bark, g, 0, 1.35, 0.20).castShadow = false;
  mesh(new THREE.BoxGeometry(1.16, 0.05, 0.03), FM.bark, g, 0, 1.35, 0.20).castShadow = false;
  const leak = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.85), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffbe78, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
  leak.position.set(0, 0.62, 0.135); g.add(leak);
  const pool = lightPool(0xffbe78, 1.15, 0.5); pool.position.set(0, 0.115, 0.55); g.add(pool);
  const halo = haloSprite(0xffcf8a, 2.2, 0.4); halo.position.set(0, 1.35, 0.45); g.add(halo);
  const pl = new THREE.PointLight(0xffbe78, 5, 7, 2); pl.position.set(0, 1.35, 0.8); g.add(pl);
  register('litwin', g);
}
const fireflySet = [];
{ // 萤火虫（亮芯 + 柔光晕，缓漂移 + 呼吸）
  const g = new THREE.Group(); sampleMat(g, 2.2);
  const bush = mesh(blob(0.8, 0.1, 1.8, 31), FM.grassD, g, -0.6, 0.35, -0.3); bush.scale.set(1.2, 0.7, 0.9);
  const bush2 = mesh(blob(0.55, 0.1, 1.8, 33), FM.grassD, g, 0.85, 0.28, 0.3); bush2.scale.set(1.1, 0.65, 0.85);
  const rr = lcg(123);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xf2ffb0 });
  for (let i = 0; i < 18; i++) {
    const bx = (rr() - 0.5) * 3.0, by = 0.45 + rr() * 1.15, bz = (rr() - 0.5) * 1.7;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), coreMat);
    core.position.set(bx, by, bz); g.add(core);
    const halo = haloSprite(0xd8f79a, 0.34, 0.75); halo.position.copy(core.position); g.add(halo);
    fireflySet.push({ core, halo, bx, by, bz, ph: rr() * 9, sp: 0.25 + rr() * 0.3 });
  }
  register('fireflies', g);
  anims.push({ fn: (t) => { for (const f of fireflySet) {
    f.core.position.set(f.bx + Math.sin(t * f.sp + f.ph) * 0.16, f.by + Math.sin(t * f.sp * 1.4 + f.ph * 2) * 0.09, f.bz + Math.cos(t * f.sp * 0.8 + f.ph) * 0.12);
    f.halo.position.copy(f.core.position);
    f.halo.material.opacity = 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.9 + f.ph * 3));
  } } });
}

/* ================= 道具组 5 件 ================= */
{ // 书包
  const g = new THREE.Group(); sampleMat(g, 1.7);
  const bodyGeo = new THREE.BoxGeometry(0.85, 1.05, 0.45, 4, 5, 3); roughen(bodyGeo, 0.03, 3, 3);
  const body = mesh(bodyGeo, FM.terra, g, 0, 0.72, 0); body.scale.set(1, 1, 1);
  const flapGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.86, 14, 1, false, 0, Math.PI); flapGeo.rotateZ(Math.PI / 2); flapGeo.rotateY(Math.PI / 2);
  const flap = mesh(flapGeo, FM.red, g, 0, 1.18, 0.02); flap.scale.set(1, 1, 0.55);
  mesh(new THREE.BoxGeometry(0.55, 0.4, 0.1), FM.red, g, 0, 0.55, 0.26);
  mesh(sph(0.05, 10, 8), FM.yellow, g, 0, 0.88, 0.28);
  for (const s of [-1, 1]) { const strap = mesh(new THREE.TorusGeometry(0.30, 0.045, 8, 18, Math.PI), FM.bark, g, s * 0.22, 0.95, -0.24); strap.rotation.y = Math.PI / 2; strap.rotation.x = 0.15; }
  const handle = mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 16, Math.PI), FM.bark, g, 0, 1.30, 0);
  register('schoolbag', g);
}
const pinwheelSpin = new THREE.Group();
{ // 风车
  const g = new THREE.Group(); sampleMat(g, 1.7);
  mesh(new THREE.CylinderGeometry(0.028, 0.04, 2.1, 8), FM.bark, g, 0, 1.05, 0);
  pinwheelSpin.position.set(0, 2.0, 0.06); g.add(pinwheelSpin);
  const cols = [FM.red, FM.yellow, FM.skyblu, FM.pink];
  for (let i = 0; i < 4; i++) { const holder = new THREE.Group(); holder.rotation.z = i * Math.PI / 2; pinwheelSpin.add(holder);
    const bladeGeo = new THREE.BoxGeometry(0.16, 0.52, 0.03, 1, 3, 1); roughen(bladeGeo, 0.006, 5, i);
    const blade = mesh(bladeGeo, cols[i], holder, 0.13, 0.30, 0); blade.rotation.y = 0.65; blade.rotation.x = 0.2; }
  mesh(sph(0.06, 12, 10), FM.bark, pinwheelSpin, 0, 0, 0.05);
  register('pinwheel', g);
  anims.push({ fn: (t) => { pinwheelSpin.rotation.z = t * 1.4; } });
}
{ // 纸飞机（毡做的飞机：双翼折形）
  const g = new THREE.Group(); sampleMat(g, 1.8);
  mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.15, 8), FM.darkMetal, g, 0, 0.58, 0);
  const plane = new THREE.Group(); plane.position.set(0, 1.55, 0); plane.rotation.set(-0.18, 0.5, 0.12); g.add(plane);
  const wingShape = new THREE.Shape(); wingShape.moveTo(0.75, 0); wingShape.lineTo(-0.55, 0.34); wingShape.lineTo(-0.38, 0); wingShape.lineTo(-0.55, -0.34); wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.035, bevelEnabled: false });
  wingGeo.rotateX(-Math.PI / 2);
  const wl = mesh(wingGeo, FM.white, plane, 0, 0, 0.10); wl.rotation.x = 0.38;
  const wr = mesh(wingGeo, FM.white, plane, 0, 0, -0.10); wr.rotation.x = -0.38; wr.scale.z = -1;
  const keelShape = new THREE.Shape(); keelShape.moveTo(0.75, 0); keelShape.lineTo(-0.5, 0); keelShape.lineTo(-0.42, -0.22); keelShape.closePath();
  const keel = mesh(new THREE.ExtrudeGeometry(keelShape, { depth: 0.03, bevelEnabled: false }), FM.white, plane, 0, 0, -0.015);
  register('paperplane', g);
}
{ // 空白木牌
  const g = new THREE.Group(); sampleMat(g, 1.9);
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.5, 10), FM.bark, g, s * 0.62, 0.75, 0);
  const boardGeo = new THREE.BoxGeometry(1.7, 0.95, 0.09, 5, 3, 1); roughen(boardGeo, 0.015, 3, 6);
  mesh(boardGeo, FM.bark, g, 0, 1.45, 0);
  const roofB = mesh(new THREE.BoxGeometry(1.95, 0.09, 0.5), FM.terra, g, 0, 2.02, 0); roofB.rotation.x = 0.1;
  register('woodsign', g);
}
{ // 雨伞（单件）
  const g = new THREE.Group(); sampleMat(g, 2.0);
  const umb = buildUmbrella(1.15, FM.red); umb.position.set(0, 2.05, 0); umb.rotation.z = 0.16; umb.rotation.x = 0.05; g.add(umb);
  register('umbrella', g);
}

/* ---------------- 布局：分组网格陈列 ---------------- */
const SPOTS = {
  boyStand: [-15, -21], boySit: [-7.5, -21], boyRun: [0, -21], boyBack: [7.5, -21], girlStand: [15, -21],
  girlSit: [-15, -14], girlUmb: [-7.5, -14], duoUmb: [0, -14], duoBack: [7.5, -14], duoSwing: [15, -14],
  school: [-15, -7], classWin: [-7.5, -7], gate: [0, -7], pomtree: [7.5, -7], swing: [15, -7],
  bikeshed: [-15, 0], bicycle: [-7.5, 0], grasshill: [0, 0], flowerbed: [7.5, 0], mountains: [15, 0],
  groundpiece: [-15, 7], sidebldg: [-7.5, 7], sun: [0, 7], cloud: [7.5, 7], rain: [15, 7],
  rainbow: [-15, 14], leaves: [-7.5, 14], grasswind: [0, 14], moon: [7.5, 14], stars: [15, 14],
  lamp: [-15, 21], litwin: [-7.5, 21], fireflies: [0, 21], schoolbag: [7.5, 21], pinwheel: [15, 21],
  paperplane: [-7.5, 28], woodsign: [0, 28], umbrella: [7.5, 28],
};
for (const k in SPOTS) { const p = PIECES3D[k]; if (p) p.position.set(SPOTS[k][0], 0, SPOTS[k][1]); }

/* ---------------- 机位与镜头 ---------------- */
const VIEWDEF = {
  overview: { az: 0.5, el: 0.50, dist: 47, t: [0, 0.8, 3.5] },
  boyStand: { dist: 5.4, ty: 1.3 }, boySit: { dist: 5.2, ty: 1.0 }, boyRun: { dist: 5.4, ty: 1.3 }, boyBack: { dist: 5.4, ty: 1.3 },
  girlStand: { dist: 5.4, ty: 1.3 }, girlSit: { dist: 5.2, ty: 1.0 }, girlUmb: { dist: 6.0, ty: 1.5 },
  duoUmb: { dist: 6.6, ty: 1.5 }, duoBack: { dist: 6.0, ty: 1.3 }, duoSwing: { dist: 7.2, ty: 1.6 },
  school: { dist: 9.2, ty: 1.7 }, classWin: { dist: 5.6, ty: 1.2 }, gate: { dist: 7.4, ty: 1.4 }, pomtree: { dist: 6.2, ty: 1.6 },
  swing: { dist: 6.8, ty: 1.5 }, bikeshed: { dist: 7.0, ty: 1.2 }, bicycle: { dist: 5.0, ty: 0.8 }, grasshill: { dist: 5.6, ty: 0.7 },
  flowerbed: { dist: 5.2, ty: 0.7 }, mountains: { dist: 8.6, ty: 1.3 }, groundpiece: { dist: 5.6, ty: 0.5 }, sidebldg: { dist: 8.8, ty: 1.9 },
  sun: { dist: 5.6, ty: 2.2 }, cloud: { dist: 5.4, ty: 2.2 }, rain: { dist: 6.4, ty: 1.7 }, rainbow: { dist: 7.0, ty: 1.3 },
  leaves: { dist: 5.0, ty: 1.2 }, grasswind: { dist: 5.0, ty: 0.6 },
  moon: { dist: 5.4, ty: 2.2 }, stars: { dist: 5.6, ty: 2.2 }, lamp: { dist: 5.6, ty: 1.7 }, litwin: { dist: 5.6, ty: 1.2 }, fireflies: { dist: 5.6, ty: 0.9 },
  schoolbag: { dist: 4.2, ty: 0.8 }, pinwheel: { dist: 4.6, ty: 1.3 }, paperplane: { dist: 4.6, ty: 1.1 }, woodsign: { dist: 4.8, ty: 1.2 }, umbrella: { dist: 5.2, ty: 1.4 },
};
const VIEWS = { overview: VIEWDEF.overview };
for (const k in SPOTS) { const d = VIEWDEF[k] || { dist: 5.5, ty: 1.2 }; VIEWS[k] = { az: 0.55, el: 0.33, dist: d.dist, t: [SPOTS[k][0], d.ty, SPOTS[k][1]] }; }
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
window.__setView = (name) => { const v = VIEWS[name]; if (!v) return; Object.assign(goal, { az: v.az, el: v.el, dist: v.dist }); goal.t = [...v.t]; };
{ // 拖拽转视角 / 滚轮推近 / 双指捏合（同 papercraft-felt 的轨道镜头）
  const el = renderer.domElement;
  const pts = new Map(); let pinchD = 0;
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return;
    const prev = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 1) {
      goal.az -= (e.clientX - prev[0]) * 0.005;
      goal.el = THREE.MathUtils.clamp(goal.el + (e.clientY - prev[1]) * 0.004, 0.05, 1.3);
    } else if (pts.size === 2) {
      const [p1, p2] = [...pts.values()];
      const d = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]);
      if (pinchD) goal.dist = THREE.MathUtils.clamp(goal.dist * pinchD / d, 2.4, 60);
      pinchD = d;
    }
  });
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinchD = 0; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', (e) => { e.preventDefault(); goal.dist = THREE.MathUtils.clamp(goal.dist * (1 + Math.sign(e.deltaY) * 0.09), 2.4, 60); }, { passive: false });
}

/* ---------------- 循环 ---------------- */
const still = params.get('still') === '1';
const clock = new THREE.Clock();
let frames = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (still) { Object.assign(cam, { az: goal.az, el: goal.el, dist: goal.dist }); cam.t = [...goal.t]; }
  else {
    const k = 1 - Math.exp(-dt * 5.5);
    cam.az += (goal.az - cam.az) * k; cam.el += (goal.el - cam.el) * k; cam.dist += (goal.dist - cam.dist) * k;
    for (let i = 0; i < 3; i++) cam.t[i] += (goal.t[i] - cam.t[i]) * k;
  }
  applyCam();
  if (!still) for (const a of anims) a.fn(t, dt);
  if (frames < 2) renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  if (++frames === 3) {
    window.__feltReady = true;
    const boot = document.getElementById('boot'); if (boot) boot.style.display = 'none';
  }
}
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 0.8 ? 46 : 34;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
camera.fov = camera.aspect < 0.8 ? 46 : 34; camera.updateProjectionMatrix();
window.__feltInfo = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, pieces: Object.keys(PIECES3D).length });
