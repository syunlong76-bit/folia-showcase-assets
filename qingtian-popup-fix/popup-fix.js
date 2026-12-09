/**
* 纸艺舞台《晴天》- 立体书试点段 (00:00 - 00:28)
* 基于 Gemini 第二稿骨架（立体书展开 / 俯瞰缓动镜头 / 时间轴控制条），假素材全部换成真件：
* 1. 人物 = n03 真分层（642×1011 同画布叠齐 + 手臂 474×889 按标定偏移 (98,58) 叠入）
* 2. 世界 = papercraft-qingtian-atlas.png 真切片 + papercraft-qingtian-page.jpg 底页纹理
* 3. 步长按真腿重算（见 CONFIG.strideLength 的算式）
* 4. 无吉他、无弹奏：前奏自然站立；歌词只上三句真词，无词时纸牌收起
*/

const CONFIG = {
duration: 28, // 总长 28 秒（第三句真词顺延）
worldWidth: 2100,
viewHeight: 720,
viewWidth: 1280, // 横屏 1280；竖屏由 fit() 改为 800
// 步长-位移绝对锁定，按真腿几何重算：
// 髋枢轴画布 y = 0.569×1011 = 575.3；鞋底画布 y = 930（legL/legR alpha 实测）
// L_canvas = 930 − 575.3 = 354.7 px；渲染比 s = 288/1011 = 0.28487
// L = 354.7 × 0.28487 ≈ 101.0 舞台单位
// strideLength = 4 × L × sin(最大摆角) = 4 × 101.0 × sin(26°) ≈ 177.2
strideLength: 177.2,
maxLegAngle: 26, // 最大迈步角度(度)
maxArmAngle: 22, // 最大摆臂角度(度)
camLerp: 0.082, // 镜头平滑追踪阻尼（沿用原稿）
baseCamPitch: 16, // 3D 俯瞰视角角度（沿用原稿）
puppetStartX: 360
};

// 状态管理
const state = {
playing: false,
time: 0,
puppetX: CONFIG.puppetStartX,
camX: 0,
lastTime: 0,
hasPoppedUp: false
};

// 歌词及叙事时间轴：段界沿用原稿 11.5 / 14.5 / 20.0 / 24.0，第三句顺延至 28s
// 前奏（0–11.5s）无词：人物自然站立，歌词牌收起
const TIMELINE = [
{ start: 0, end: 3.0, lyric: "", walk: false, speed: 0, mode: "立体书展开"},
{ start: 3.0, end: 11.5, lyric: "", walk: false, speed: 0, mode: "自然站立"},
{ start: 11.5, end: 14.5, lyric: "", walk: true, speed: 45, mode: "起步前行"},
{ start: 14.5, end: 20.0, lyric: "故事的小黄花", walk: true, speed: 72, mode: "行走"},
{ start: 20.0, end: 24.0, lyric: "从出生那年就飘着", walk: true, speed: 76, mode: "行走"},
{ start: 24.0, end: 28.0, lyric: "童年的荡秋千 随记忆一直晃到现在", walk: false, speed: 0, mode: "停步驻足"}
];

function puppetXAtTime(t) {
let x = CONFIG.puppetStartX;
for (const seg of TIMELINE) {
if (t <= seg.start) break;
x += seg.speed * (Math.min(t, seg.end) - seg.start);
}
return x;
}

// DOM 元素引用
const dom = {
frame: document.getElementById('stage-frame'),
viewport: document.getElementById('stage-viewport'),
world: document.getElementById('world-root'),
farLayer: document.getElementById('far-layer'),
puppet: document.getElementById('puppet-container'),
torso: document.getElementById('p-torso'),
head: document.getElementById('p-head'),
armL: document.getElementById('p-armL'),
armR: document.getElementById('p-armR'),
legL: document.getElementById('p-legL'),
legR: document.getElementById('p-legR'),
lyricsTab: document.getElementById('lyrics-tab'),
lyricText: document.getElementById('lyric-text'),
btnPlay: document.getElementById('btn-play'),
trackSlot: document.getElementById('track-slot'),
trackFill: document.getElementById('track-fill'),
timeBadge: document.getElementById('time-badge'),
modeDisplay: document.getElementById('mode-display'),
popElements: Array.from(document.querySelectorAll('.pop-up-hinge'))
};

// 0. 朝向适配：竖屏收窄相机可视宽，舞台等比缩放进屏幕
function fit() {
const portrait = window.innerHeight > window.innerWidth;
CONFIG.viewWidth = portrait? 800: 1280;
dom.viewport.style.width = CONFIG.viewWidth + 'px';
const scale = Math.min(
window.innerWidth / (CONFIG.viewWidth + 44),
window.innerHeight / (CONFIG.viewHeight + 44)
);
dom.frame.style.transform = `translate(-50%, -50%) scale(${scale})`;
// 相机立即重钳制，避免切朝向后露出世界外
const target = cameraTarget();
state.camX = Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, state.camX));
if (state.camX > target + CONFIG.viewWidth) state.camX = target;
}
window.addEventListener('resize', fit);

// 1. 初始化：纸花瓣粒子（真实 petal.png 切片）
function initWorld() {
for (let i = 0; i < 16; i++) {
spawnPetal(Math.random() * 1100 + 100, Math.random() * 160 + 40);
}
}
function spawnPetal(x, y) {
const p = document.createElement('div');
p.className = 'falling-petal';
p.style.left = x + 'px';
p.style.top = y + 'px';
dom.world.appendChild(p);
}

// 2. 铰链立体书展开（沿用原稿：0.5s 起、120ms 间隔依次立起）
function triggerPopUp() {
if (state.time >= 0.5 &&!state.hasPoppedUp) {
state.hasPoppedUp = true;
dom.popElements.forEach((el, index) => {
setTimeout(() => el.classList.add('popped-up'), index * 120);
});
}
}
function setPoppedAll(on) {
state.hasPoppedUp = on;
dom.popElements.forEach(el => el.classList.toggle('popped-up', on));
}

// 3. 核心物理：步长-位移绝对锁定（行走） / 自然站立（前奏与驻足）
function updatePuppetPhysics(dt, seg) {
if (seg.walk) {
state.puppetX += seg.speed * dt;
}

// 步态锁相：位移绝对驱动相位
const relativeX = state.puppetX - CONFIG.puppetStartX;
const phase = (relativeX / CONFIG.strideLength) * Math.PI * 2;

let rotL = 0, rotR = 0;
let armRotL = 0, armRotR = 0;
let bobY = 0;
let leanTorso = 0;
let tiltHead = 0;

if (seg.walk) {
// 双腿角度直接绑定位移，消除打滑
rotL = Math.sin(phase) * CONFIG.maxLegAngle;
rotR = -Math.sin(phase) * CONFIG.maxLegAngle;
// 手臂与腿部反相联动
armRotL = -Math.sin(phase) * CONFIG.maxArmAngle;
armRotR = Math.sin(phase) * CONFIG.maxArmAngle;
// 落地踩实：脚掌着地相位身体下沉，迈步相位回升
bobY = Math.abs(Math.sin(phase)) * 4.0;
leanTorso = Math.sin(phase) * 3.0 + 3.5; // 前倾重心
tiltHead = -Math.sin(phase) * 1.5;
} else {
// 自然站立：呼吸起伏 + 手臂随微风轻摆（无吉他、无弹奏）
const breath = Math.sin(state.time * Math.PI * 0.9);
const breeze = Math.sin(state.time * 1.1);
bobY = -breath * 1.2;
leanTorso = breath * 0.6;
tiltHead = breath * 0.4;
armRotL = breeze * 3.5;
armRotR = -Math.sin(state.time * 1.1 + 0.6) * 3.0;
rotL = 1.5;
rotR = -1.5;
}

dom.puppet.style.transform = `translateX(${state.puppetX}px) translateY(${bobY}px)`;
dom.torso.style.transform = `rotate(${leanTorso}deg)`;
dom.head.style.transform = `rotate(${tiltHead + leanTorso * 0.4}deg)`;
dom.armL.style.transform = `rotate(${armRotL}deg)`;
dom.armR.style.transform = `rotate(${armRotR}deg)`;
dom.legL.style.transform = `rotate(${rotL}deg)`;
dom.legR.style.transform = `rotate(${rotR}deg)`;
}

// 4. 3D 俯瞰缓动追踪镜头（沿用原稿）+ 远景轻视差
function cameraTarget() {
const focus = state.puppetX + 91; // 人物中心
return Math.max(0, Math.min(CONFIG.worldWidth - CONFIG.viewWidth, focus - CONFIG.viewWidth / 2));
}
function updateCamera(snap) {
const target = cameraTarget();
state.camX = snap? target: state.camX + (target - state.camX) * CONFIG.camLerp;
dom.world.style.transform = `rotateX(${CONFIG.baseCamPitch}deg) translateX(${-state.camX}px) translateZ(0px)`;
dom.farLayer.style.transform = `translateX(${state.camX * 0.18}px)`;
}

// 5. 花瓣随风飘散（沿用原稿运动学，花瓣换成真切片）
function updateEnvironment(dt) {
const petals = document.querySelectorAll('.falling-petal');
petals.forEach((p, i) => {
let x = parseFloat(p.style.left) - dt * (35 + (i % 3) * 12);
let y = parseFloat(p.style.top) + dt * (18 + (i % 2) * 10);
const sway = Math.sin(state.time * 3.5 + i) * 0.7;
p.style.transform = `rotate(${(state.time * 90 + i * 25) % 360}deg) skewX(${sway * 18}deg)`;
if (y > 620 || x < state.camX - 50) {
x = state.camX + CONFIG.viewWidth + Math.random() * 200;
y = Math.random() * 160 + 30;
}
p.style.left = x + 'px';
p.style.top = y + 'px';
});
}

// 6. 歌词纸牌：无词段落收起，真词段落垂下
function updateLyrics(seg) {
if (seg.lyric) {
if (dom.lyricText.innerText!== seg.lyric) {
dom.lyricText.innerText = seg.lyric;
}
dom.lyricsTab.classList.add('active');
} else {
dom.lyricsTab.classList.remove('active');
}
dom.modeDisplay.innerText = seg.mode;
}

// 7. 主循环
function fmt(t) {
const m = Math.floor(t / 60).toString().padStart(2, '0');
const s = Math.floor(t % 60).toString().padStart(2, '0');
return `${m}:${s}`;
}
function tick(timestamp) {
if (!state.lastTime) state.lastTime = timestamp;
const dt = Math.min((timestamp - state.lastTime) / 1000, 0.1);
state.lastTime = timestamp;

if (state.playing) {
state.time += dt;
if (state.time > CONFIG.duration) {
state.time = CONFIG.duration;
state.playing = false;
dom.btnPlay.innerText = '▶';
}
const seg = TIMELINE.find(s => state.time >= s.start && state.time < s.end) || TIMELINE[TIMELINE.length - 1];

triggerPopUp();
updatePuppetPhysics(dt, seg);
updateCamera(false);
updateEnvironment(dt);
updateLyrics(seg);

dom.trackFill.style.width = `${(state.time / CONFIG.duration) * 100}%`;
dom.timeBadge.innerText = `${fmt(state.time)} / ${fmt(CONFIG.duration)}`;
}
requestAnimationFrame(tick);
}

// 8. 控制交互（沿用原稿，位移改用时间轴积分求解）
dom.btnPlay.addEventListener('click', () => {
state.playing =!state.playing;
dom.btnPlay.innerText = state.playing? '❚❚': '▶';
state.lastTime = performance.now();
});

dom.trackSlot.addEventListener('click', (e) => {
const rect = dom.trackSlot.getBoundingClientRect();
const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
state.time = pct * CONFIG.duration;
state.puppetX = puppetXAtTime(state.time);
setPoppedAll(state.time >= 0.5);

const seg = TIMELINE.find(s => state.time >= s.start && state.time < s.end) || TIMELINE[TIMELINE.length - 1];
updatePuppetPhysics(0, seg);
updateCamera(true);
updateLyrics(seg);
dom.timeBadge.innerText = `${fmt(state.time)} / ${fmt(CONFIG.duration)}`;
dom.trackFill.style.width = `${pct * 100}%`;
});

// 运行初始化
fit();
initWorld();
updateCamera(true);
requestAnimationFrame(tick);
