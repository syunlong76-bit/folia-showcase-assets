/**
 * 纸艺舞台《晴天》- 试点段 (前奏至首句歌词 0s ~ 30s)
 * 攻坚：
 * 1. 步长-位移绝对锁定算法 (消除脚底打滑)
 * 2. 关节层次绑定体系 (解决手臂僵死与物理起伏)
 * 3. 电影级缓动视差镜头 (Parallax Camera Tracking)
 * 4. 纸艺机关展开效果
 */

const CONFIG = {
    totalDuration: 30, // 试点段30秒
    stageWidth: 1280,
    viewportCenter: 640,
    strideLength: 68, // 纸偶单步物理跨度(像素)
    legMaxAngle: 28,  // 行走最大摆角(度)
    armMaxAngle: 24,  // 行走最大摆角(度)
    guitarStrumAmp: 15, // 弹吉他摆幅
    cameraLerp: 0.075 // 镜头追踪平滑度
};

// 状态机与数据存储
const state = {
    isPlaying: false,
    currentTime: 0,
    puppetX: 320,
    puppetY: 0,
    lastPuppetX: 320,
    cameraX: 0,
    isWalking: false,
    isStrumming: true,
    lastTimestamp: 0
};

// 歌词时间轴与镜头轨迹
const TIMELINE = [
    { start: 0, end: 3.5, lyric: "晴天 • 前奏旋律 (弹奏中)", walk: false, speed: 0, camTarget: 320 },
    { start: 3.5, end: 7.5, lyric: "校园的微风与风车", walk: false, speed: 0, camTarget: 320 },
    { start: 7.5, end: 12.0, lyric: "小黄花在风中飘扬", walk: false, speed: 0, camTarget: 320 },
    { start: 12.0, end: 14.5, lyric: "准备起步前行...", walk: true, speed: 45, camTarget: 410 },
    { start: 14.5, end: 21.0, lyric: "故事的小黄花", walk: true, speed: 65, camTarget: 680 },
    { start: 21.0, end: 27.0, lyric: "从出生那年就飘着", walk: true, speed: 75, camTarget: 1050 },
    { start: 27.0, end: 30.0, lyric: "童年的秋千 随记忆摇晃", walk: false, speed: 0, camTarget: 1150 }
];

// 节点引用
const dom = {
    viewport: document.getElementById('stage-viewport'),
    inner: document.getElementById('stage-inner'),
    puppet: document.getElementById('n03-puppet'),
    torso: document.getElementById('n03-torso'),
    head: document.getElementById('n03-head'),
    armL: document.getElementById('n03-armL'),
    armR: document.getElementById('n03-armR'),
    legL: document.getElementById('n03-legL'),
    legR: document.getElementById('n03-legR'),
    guitar: document.getElementById('n03-guitar'),
    btnPlay: document.getElementById('btn-play'),
    progressContainer: document.getElementById('progress-container'),
    progressFill: document.getElementById('progress-fill'),
    timeDisplay: document.getElementById('time-display'),
    lyricContainer: document.getElementById('lyrics-container'),
    lyricText: document.getElementById('lyric-text'),
    windmill1: document.getElementById('windmill-blades-1'),
    windmill2: document.getElementById('windmill-blades-2'),
    layerFar: document.getElementById('layer-far'),
    layerHills: document.getElementById('layer-hills'),
    layerMid: document.getElementById('layer-mid'),
    layerProps: document.getElementById('layer-props'),
    layerPuppet: document.getElementById('layer-puppet'),
    layerForeground: document.getElementById('layer-foreground')
};

// 1. 初始化风车扇叶与纸质零件
function initPapercraft() {
    // 动态生成风车扇叶
    [dom.windmill1, dom.windmill2].forEach(wm => {
        if (!wm) return;
        wm.innerHTML = '';
        for (let i = 0; i < 4; i++) {
            const blade = document.createElement('div');
            blade.style.position = 'absolute';
            blade.style.width = '14px';
            blade.style.height = '65px';
            blade.style.background = i % 2 === 0 ? '#e8d5b5' : '#d2bd9a';
            blade.style.border = '1px solid #9e8869';
            blade.style.borderRadius = '3px';
            blade.style.top = '5px';
            blade.style.left = '63px';
            blade.style.transformOrigin = '50% 100%';
            blade.style.transform = `rotate(${i * 90}deg)`;
            wm.appendChild(blade);
        }
        // 核心纸铆钉
        const cap = document.createElement('div');
        cap.style.position = 'absolute';
        cap.style.width = '16px';
        cap.style.height = '16px';
        cap.style.borderRadius = '50%';
        cap.style.background = '#8c7456';
        cap.style.left = '62px';
        cap.style.top = '62px';
        wm.appendChild(cap);
    });

    // 创建小黄花粒子
    for (let i = 0; i < 15; i++) {
        spawnPetal(Math.random() * 1200 + 100, Math.random() * 150 + 50);
    }
}

function spawnPetal(x, y) {
    const p = document.createElement('div');
    p.className = 'falling-petal';
    p.style.left = x + 'px';
    p.style.top = y + 'px';
    dom.layerProps.appendChild(p);
}

// 2. 步频-位移绝对锁定核心物理逻辑 (Anti-Skating)
function updatePuppetPhysics(dt, currentSegment) {
    if (state.currentTime >= CONFIG.totalDuration) {
        state.isPlaying = false;
        dom.btnPlay.innerText = '▶';
        return;
    }

    // 更新位移
    if (currentSegment.walk) {
        state.isWalking = true;
        state.isStrumming = false;
        state.puppetX += currentSegment.speed * dt;
    } else {
        state.isWalking = false;
        state.isStrumming = (state.currentTime < 12.0); // 12s前在前奏弹琴
    }

    // 绝对锁定步态计算 (X 驱动相位)
    const displacement = state.puppetX - 320; // 相对起步点
    const walkPhase = (displacement / CONFIG.strideLength) * Math.PI * 2;

    let angleLegL = 0;
    let angleLegR = 0;
    let angleArmL = 0;
    let angleArmR = 0;
    let bobY = 0;
    let tiltTorso = 0;
    let bobHead = 0;

    if (state.isWalking) {
        // 迈步角与位移精确绑定，无打滑
        angleLegL = Math.sin(walkPhase) * CONFIG.legMaxAngle;
        angleLegR = -Math.sin(walkPhase) * CONFIG.legMaxAngle;

        // 手臂反相交替摆荡
        angleArmL = -Math.sin(walkPhase) * CONFIG.armMaxAngle;
        angleArmR = Math.sin(walkPhase) * CONFIG.armMaxAngle;

        // 重心随迈步周期自然起伏 (双腿交替交叉时下沉，迈开时微升)
        bobY = Math.abs(Math.sin(walkPhase * 2)) * 5.5;
        tiltTorso = Math.sin(walkPhase) * 3.5 + 2.5; // 行走前倾
        bobHead = -Math.sin(walkPhase) * 1.5;
    } else if (state.isStrumming) {
        // 弹吉他状态：右臂扫弦，左臂微动，身体微晃
        const strumCycle = state.currentTime * Math.PI * 4.2; // 随音乐和弦节拍
        angleArmR = Math.sin(strumCycle) * CONFIG.guitarStrumAmp + 10;
        angleArmL = Math.sin(strumCycle * 0.5) * 4;
        angleLegL = 2;
        angleLegR = -2;
        bobY = Math.sin(strumCycle * 0.5) * 2;
        tiltTorso = Math.sin(strumCycle * 0.25) * 2;
    } else {
        // 静止呼吸感
        const breathe = Math.sin(state.currentTime * Math.PI * 1.5);
        bobY = breathe * 1.2;
        tiltTorso = breathe * 0.6;
        angleArmL = breathe * 1.5;
        angleArmR = breathe * 1.2;
    }

    // 物理状态渲染
    dom.puppet.style.transform = `translateX(${state.puppetX}px) translateY(${bobY}px)`;
    dom.torso.style.transform = `rotate(${tiltTorso}deg)`;
    dom.head.style.transform = `rotate(${bobHead + tiltTorso * 0.4}deg)`;
    dom.armL.style.transform = `rotate(${angleArmL}deg)`;
    dom.armR.style.transform = `rotate(${angleArmR}deg)`;
    dom.legL.style.transform = `rotate(${angleLegL}deg)`;
    dom.legR.style.transform = `rotate(${angleLegR}deg)`;

    // 吉他部件显隐与姿态
    if (state.isStrumming) {
        dom.guitar.style.display = 'block';
        dom.guitar.style.transform = `rotate(${tiltTorso * 0.8}deg)`;
    } else {
        dom.guitar.style.display = 'none';
    }
}

// 3. 缓动视差镜头追踪系统
function updateCamera(dt, currentSegment) {
    // 摄像机目标焦点居中于人物
    const targetCamX = state.puppetX - CONFIG.viewportCenter;
    const clampedCamX = Math.max(0, Math.min(3200 - CONFIG.stageWidth, targetCamX));

    // Lerp 平滑插值
    state.cameraX += (clampedCamX - state.cameraX) * CONFIG.cameraLerp;

    // 分层视差矩阵
    dom.layerFar.style.transform = `translateX(${-state.cameraX * 0.25}px) translateZ(0px)`;
    dom.layerHills.style.transform = `translateX(${-state.cameraX * 0.48}px) translateZ(0px)`;
    dom.layerMid.style.transform = `translateX(${-state.cameraX * 0.72}px) translateZ(0px)`;
    dom.layerProps.style.transform = `translateX(${-state.cameraX * 0.92}px) translateZ(0px)`;
    dom.layerPuppet.style.transform = `translateX(${-state.cameraX}px) translateZ(0px)`;
    dom.layerForeground.style.transform = `translateX(${-state.cameraX * 1.25}px) translateZ(0px)`;
}

// 4. 风车旋转与花瓣飘落
function updateEnvironmentalEffects(dt) {
    const windSpeed = 35; // 度/秒
    const rotation1 = (state.currentTime * windSpeed) % 360;
    const rotation2 = ((state.currentTime * windSpeed * 1.15) + 45) % 360;

    if (dom.windmill1) dom.windmill1.style.transform = `rotate(${rotation1}deg)`;
    if (dom.windmill2) dom.windmill2.style.transform = `rotate(${rotation2}deg)`;

    // 花瓣微风飘落
    const petals = document.querySelectorAll('.falling-petal');
    petals.forEach((p, idx) => {
        let x = parseFloat(p.style.left) - dt * (30 + (idx % 3) * 10);
        let y = parseFloat(p.style.top) + dt * (15 + (idx % 2) * 8);

        // 风中摇曳
        const sway = Math.sin(state.currentTime * 3 + idx) * 0.6;
        p.style.transform = `rotate(${(state.currentTime * 80 + idx * 20) % 360}deg) skewX(${sway * 15}deg)`;

        if (y > 600 || x < -20) {
            x = state.cameraX + CONFIG.stageWidth + Math.random() * 200;
            y = Math.random() * 150 + 40;
        }
        p.style.left = x + 'px';
        p.style.top = y + 'px';
    });
}

// 5. 歌词吊挂纸条系统
function updateLyrics(currentSegment) {
    if (currentSegment.lyric && currentSegment.lyric.trim() !== "") {
        if (dom.lyricText.innerText !== currentSegment.lyric) {
            dom.lyricText.innerText = currentSegment.lyric;
            dom.lyricContainer.classList.remove('active');
            void dom.lyricContainer.offsetWidth; // 触发 reflow 重绘
            dom.lyricContainer.classList.add('active');
        }
    } else {
        dom.lyricContainer.classList.remove('active');
    }
}

// 6. 统一时间轴主循环
function tick(timestamp) {
    if (!state.lastTimestamp) state.lastTimestamp = timestamp;
    const dt = Math.min((timestamp - state.lastTimestamp) / 1000, 0.1);
    state.lastTimestamp = timestamp;

    if (state.isPlaying) {
        state.currentTime += dt;
        if (state.currentTime > CONFIG.totalDuration) {
            state.currentTime = CONFIG.totalDuration;
            state.isPlaying = false;
        }

        // 当前段落判定
        const currentSegment = TIMELINE.find(seg => state.currentTime >= seg.start && state.currentTime <= seg.end) || TIMELINE[0];

        // 核心更新
        updatePuppetPhysics(dt, currentSegment);
        updateCamera(dt, currentSegment);
        updateEnvironmentalEffects(dt);
        updateLyrics(currentSegment);

        // UI 进度条更新
        const progressPct = (state.currentTime / CONFIG.totalDuration) * 100;
        dom.progressFill.style.width = `${progressPct}%`;
        const curM = Math.floor(state.currentTime / 60).toString().padStart(2, '0');
        const curS = Math.floor(state.currentTime % 60).toString().padStart(2, '0');
        dom.timeDisplay.innerText = `${curM}:${curS} / 00:30`;
    }

    requestAnimationFrame(tick);
}

// 7. 交互绑定
dom.btnPlay.addEventListener('click', () => {
    state.isPlaying = !state.isPlaying;
    dom.btnPlay.innerText = state.isPlaying ? '❚❚' : '▶';
    state.lastTimestamp = performance.now();
});

dom.progressContainer.addEventListener('click', (e) => {
    const rect = dom.progressContainer.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const pct = clickX / rect.width;
    state.currentTime = pct * CONFIG.totalDuration;

    // 重新校正人物与镜头位置
    const currentSegment = TIMELINE.find(seg => state.currentTime >= seg.start && state.currentTime <= seg.end) || TIMELINE[0];
    const progressFactor = state.currentTime / CONFIG.totalDuration;
    state.puppetX = 320 + progressFactor * 1000; // 精确映射

    updatePuppetPhysics(0, currentSegment);
    updateCamera(0, currentSegment);
    updateLyrics(currentSegment);

    const curM = Math.floor(state.currentTime / 60).toString().padStart(2, '0');
    const curS = Math.floor(state.currentTime % 60).toString().padStart(2, '0');
    dom.timeDisplay.innerText = `${curM}:${curS} / 00:30`;
    dom.progressFill.style.width = `${pct * 100}%`;
});

// 初始化
initPapercraft();
requestAnimationFrame(tick);
