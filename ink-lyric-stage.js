'use strict';
/* 水墨歌词舞台 MVP（C 路线 · 手卷）
   墨效三件套：预渲染墨烟/笔触图集 + 流场 ribbon 拖尾 + 1/4 分辨率晕染 pass + 纸纹 multiply
   DPR 分层：歌词/印章走 #text 原生 DPR；墨与粒子走 #stage 低分辨率渲染后放大 */
const TIMELINE = {"title":"江夜有寄","artist":"示范词 · 无名氏","duration":80.5,"outroStart":74.6,"lines":[{"i":0,"scene":0,"text":"江雨敲篷夜未央","start":0,"end":4.6,"negated":false,"chars":[{"ch":"江","t0":0,"t1":0.657},{"ch":"雨","t0":0.657,"t1":1.314},{"ch":"敲","t0":1.314,"t1":1.971},{"ch":"篷","t0":1.971,"t1":2.629},{"ch":"夜","t0":2.629,"t1":3.286},{"ch":"未","t0":3.286,"t1":3.943},{"ch":"央","t0":3.943,"t1":4.6}],"accents":[{"charIndex":1,"type":"rain","at":0.702}]},{"i":1,"scene":0,"text":"孤舟系在柳汀旁","start":5,"end":9.6,"negated":false,"chars":[{"ch":"孤","t0":5,"t1":5.657},{"ch":"舟","t0":5.657,"t1":6.314},{"ch":"系","t0":6.314,"t1":6.971},{"ch":"在","t0":6.971,"t1":7.629},{"ch":"柳","t0":7.629,"t1":8.286},{"ch":"汀","t0":8.286,"t1":8.943},{"ch":"旁","t0":8.943,"t1":9.6}],"accents":[{"charIndex":1,"type":"boat","at":5.702}]},{"i":2,"scene":0,"text":"远山衔雾归不得","start":10,"end":14.6,"negated":false,"chars":[{"ch":"远","t0":10,"t1":10.657},{"ch":"山","t0":10.657,"t1":11.314},{"ch":"衔","t0":11.314,"t1":11.971},{"ch":"雾","t0":11.971,"t1":12.629},{"ch":"归","t0":12.629,"t1":13.286},{"ch":"不","t0":13.286,"t1":13.943},{"ch":"得","t0":13.943,"t1":14.6}],"accents":[]},{"i":3,"scene":0,"text":"今夜没有雨声来","start":15,"end":19.6,"negated":true,"chars":[{"ch":"今","t0":15,"t1":15.657},{"ch":"夜","t0":15.657,"t1":16.314},{"ch":"没","t0":16.314,"t1":16.971},{"ch":"有","t0":16.971,"t1":17.629},{"ch":"雨","t0":17.629,"t1":18.286},{"ch":"声","t0":18.286,"t1":18.943},{"ch":"来","t0":18.943,"t1":19.6}],"accents":[{"charIndex":4,"type":"rain","at":17.674}]},{"i":4,"scene":0,"text":"灯火渡头人未睡","start":20,"end":24.6,"negated":false,"chars":[{"ch":"灯","t0":20,"t1":20.657},{"ch":"火","t0":20.657,"t1":21.314},{"ch":"渡","t0":21.314,"t1":21.971},{"ch":"头","t0":21.971,"t1":22.629},{"ch":"人","t0":22.629,"t1":23.286},{"ch":"未","t0":23.286,"t1":23.943},{"ch":"睡","t0":23.943,"t1":24.6}],"accents":[{"charIndex":0,"type":"lamp","at":20.045}]},{"i":5,"scene":1,"text":"晴窗有风过书香","start":25,"end":29.6,"negated":false,"chars":[{"ch":"晴","t0":25,"t1":25.657},{"ch":"窗","t0":25.657,"t1":26.314},{"ch":"有","t0":26.314,"t1":26.971},{"ch":"风","t0":26.971,"t1":27.629},{"ch":"过","t0":27.629,"t1":28.286},{"ch":"书","t0":28.286,"t1":28.943},{"ch":"香","t0":28.943,"t1":29.6}],"accents":[]},{"i":6,"scene":1,"text":"秋千空荡花影长","start":30,"end":34.6,"negated":false,"chars":[{"ch":"秋","t0":30,"t1":30.657},{"ch":"千","t0":30.657,"t1":31.314},{"ch":"空","t0":31.314,"t1":31.971},{"ch":"荡","t0":31.971,"t1":32.629},{"ch":"花","t0":32.629,"t1":33.286},{"ch":"影","t0":33.286,"t1":33.943},{"ch":"长","t0":33.943,"t1":34.6}],"accents":[{"charIndex":4,"type":"flower","at":32.674}]},{"i":7,"scene":1,"text":"少年笑指云来处","start":35,"end":39.6,"negated":false,"chars":[{"ch":"少","t0":35,"t1":35.657},{"ch":"年","t0":35.657,"t1":36.314},{"ch":"笑","t0":36.314,"t1":36.971},{"ch":"指","t0":36.971,"t1":37.629},{"ch":"云","t0":37.629,"t1":38.286},{"ch":"来","t0":38.286,"t1":38.943},{"ch":"处","t0":38.943,"t1":39.6}],"accents":[]},{"i":8,"scene":1,"text":"不是花期花不开","start":40,"end":44.6,"negated":true,"chars":[{"ch":"不","t0":40,"t1":40.657},{"ch":"是","t0":40.657,"t1":41.314},{"ch":"花","t0":41.314,"t1":41.971},{"ch":"期","t0":41.971,"t1":42.629},{"ch":"花","t0":42.629,"t1":43.286},{"ch":"不","t0":43.286,"t1":43.943},{"ch":"开","t0":43.943,"t1":44.6}],"accents":[{"charIndex":2,"type":"flower","at":41.359}]},{"i":9,"scene":1,"text":"放学铃惊起白鸽","start":45,"end":49.6,"negated":false,"chars":[{"ch":"放","t0":45,"t1":45.657},{"ch":"学","t0":45.657,"t1":46.314},{"ch":"铃","t0":46.314,"t1":46.971},{"ch":"惊","t0":46.971,"t1":47.629},{"ch":"起","t0":47.629,"t1":48.286},{"ch":"白","t0":48.286,"t1":48.943},{"ch":"鸽","t0":48.943,"t1":49.6}],"accents":[]},{"i":10,"scene":2,"text":"窗前细雨打芭蕉","start":50,"end":54.6,"negated":false,"chars":[{"ch":"窗","t0":50,"t1":50.657},{"ch":"前","t0":50.657,"t1":51.314},{"ch":"细","t0":51.314,"t1":51.971},{"ch":"雨","t0":51.971,"t1":52.629},{"ch":"打","t0":52.629,"t1":53.286},{"ch":"芭","t0":53.286,"t1":53.943},{"ch":"蕉","t0":53.943,"t1":54.6}],"accents":[{"charIndex":3,"type":"rain","at":52.016}]},{"i":11,"scene":2,"text":"一盏孤灯照未眠","start":55,"end":59.6,"negated":false,"chars":[{"ch":"一","t0":55,"t1":55.657},{"ch":"盏","t0":55.657,"t1":56.314},{"ch":"孤","t0":56.314,"t1":56.971},{"ch":"灯","t0":56.971,"t1":57.629},{"ch":"照","t0":57.629,"t1":58.286},{"ch":"未","t0":58.286,"t1":58.943},{"ch":"眠","t0":58.943,"t1":59.6}],"accents":[{"charIndex":3,"type":"lamp","at":57.016}]},{"i":12,"scene":2,"text":"夜深人静书声远","start":60,"end":64.6,"negated":false,"chars":[{"ch":"夜","t0":60,"t1":60.657},{"ch":"深","t0":60.657,"t1":61.314},{"ch":"人","t0":61.314,"t1":61.971},{"ch":"静","t0":61.971,"t1":62.629},{"ch":"书","t0":62.629,"t1":63.286},{"ch":"声","t0":63.286,"t1":63.943},{"ch":"远","t0":63.943,"t1":64.6}],"accents":[]},{"i":13,"scene":2,"text":"檐下无雨夜自凉","start":65,"end":69.6,"negated":true,"chars":[{"ch":"檐","t0":65,"t1":65.657},{"ch":"下","t0":65.657,"t1":66.314},{"ch":"无","t0":66.314,"t1":66.971},{"ch":"雨","t0":66.971,"t1":67.629},{"ch":"夜","t0":67.629,"t1":68.286},{"ch":"自","t0":68.286,"t1":68.943},{"ch":"凉","t0":68.943,"t1":69.6}],"accents":[{"charIndex":3,"type":"rain","at":67.016}]},{"i":14,"scene":2,"text":"天明又是好晴光","start":70,"end":74.6,"negated":false,"chars":[{"ch":"天","t0":70,"t1":70.657},{"ch":"明","t0":70.657,"t1":71.314},{"ch":"又","t0":71.314,"t1":71.971},{"ch":"是","t0":71.971,"t1":72.629},{"ch":"好","t0":72.629,"t1":73.286},{"ch":"晴","t0":73.286,"t1":73.943},{"ch":"光","t0":73.943,"t1":74.6}],"accents":[]}],"windows":[{"i":0,"scene":0,"lineFrom":0,"lineTo":2,"start":0,"end":14.6,"slot":0},{"i":1,"scene":0,"lineFrom":3,"lineTo":4,"start":15,"end":24.6,"slot":1},{"i":2,"scene":1,"lineFrom":5,"lineTo":7,"start":25,"end":39.6,"slot":0},{"i":3,"scene":1,"lineFrom":8,"lineTo":9,"start":40,"end":49.6,"slot":1},{"i":4,"scene":2,"lineFrom":10,"lineTo":12,"start":50,"end":64.6,"slot":0},{"i":5,"scene":2,"lineFrom":13,"lineTo":14,"start":65,"end":74.6,"slot":1}]};

/* ---------- 基础工具 ---------- */
let _seed = 20261210;
function rnd(){ _seed|=0; _seed = _seed + 0x6D2B79F5 | 0; let t = Math.imul(_seed ^ _seed>>>15, 1|_seed); t = t + Math.imul(t ^ t>>>7, 61|t) ^ t; return ((t ^ t>>>14)>>>0)/4294967296; }
function rr(a,b){ return a + rnd()*(b-a); }
function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
function lerp(a,b,k){ return a+(b-a)*k; }
function easeIO(k){ return k<.5 ? 4*k*k*k : 1-Math.pow(-2*k+2,3)/2; }
function easeO(k){ return 1-Math.pow(1-k,3); }
function mkCanvas(w,h){ const c=document.createElement('canvas'); c.width=Math.max(2,Math.round(w)); c.height=Math.max(2,Math.round(h)); return c; }

/* ---------- 纸纹（multiply 用） ---------- */
function buildPaper(w,h){
  const c = mkCanvas(w,h), x = c.getContext('2d');
  x.fillStyle = '#f3ead8'; x.fillRect(0,0,w,h);
  const img = x.getImageData(0,0,w,h), d = img.data;
  for(let i=0;i<d.length;i+=4){ const n = (rnd()-.5)*14; d[i]+=n; d[i+1]+=n; d[i+2]+=n*.8; }
  x.putImageData(img,0,0);
  x.globalAlpha = .05; x.strokeStyle = '#a68d5f';
  for(let i=0;i<w*h/900;i++){ const y = rnd()*h; x.beginPath(); x.moveTo(0,y); x.bezierCurveTo(w*.3,y+rr(-3,3), w*.7,y+rr(-3,3), w,y); x.stroke(); }
  x.globalAlpha = .04; x.fillStyle = '#8a6f45';
  for(let i=0;i<w*h/2600;i++){ x.fillRect(rnd()*w, rnd()*h, rr(1,2.4), 1); }
  x.globalAlpha = 1;
  return c;
}

/* ---------- 墨烟/笔触图集（程序预渲染序列帧） ---------- */
const ATLAS = { cell:256, puffs:8, strokes:4, canvas:null };
function buildAtlas(){
  const cols = 8, rows = 2, c = mkCanvas(cols*256, rows*256), x = c.getContext('2d');
  for(let f=0; f<8; f++){ // 墨烟帧：由内向外扩散、边缘渐碎
    const ox = f*256, grow = .45 + f*.085;
    for(let b=0;b<46;b++){
      const ang = rnd()*Math.PI*2, rad = Math.pow(rnd(),.6)*105*grow;
      const px = ox+128+Math.cos(ang)*rad, py = 128+Math.sin(ang)*rad*.82;
      const r = rr(9,34)*(1.15-f*.07), a = rr(.05,.16)*(1-f*.06);
      const g = x.createRadialGradient(px,py,0,px,py,r);
      g.addColorStop(0,'rgba(38,38,44,'+a+')'); g.addColorStop(1,'rgba(38,38,44,0)');
      x.fillStyle = g; x.beginPath(); x.arc(px,py,r,0,7); x.fill();
    }
    for(let s=0;s<260;s++){ // 碎墨点
      const ang = rnd()*Math.PI*2, rad = Math.pow(rnd(),.5)*118*grow;
      x.fillStyle = 'rgba(30,30,36,'+rr(.1,.4)*(1-f*.05)+')';
      x.fillRect(ox+128+Math.cos(ang)*rad, 128+Math.sin(ang)*rad*.82, rr(1,2.6), rr(1,2.6));
    }
  }
  for(let sIdx=0; sIdx<4; sIdx++){ // 笔触帧：横扫的枯笔
    const ox = sIdx*256, oy = 256;
    for(let b=0;b<130;b++){
      const px = ox + 18 + (b/130)*220 + rr(-3,3), py = oy + 128 + Math.sin(b/130*Math.PI)*rr(-8,8) + rr(-9,9);
      const r = Math.sin(b/130*Math.PI)*rr(3,9)+1.2;
      x.fillStyle = 'rgba(35,34,40,'+rr(.12,.4)+')';
      x.beginPath(); x.arc(px,py,r,0,7); x.fill();
    }
    for(let s=0;s<90;s++){ x.fillStyle='rgba(35,34,40,'+rr(.15,.45)+')'; x.fillRect(ox+rr(8,248), oy+128+rr(-26,26), rr(1,3), 1.4); }
  }
  ATLAS.canvas = c;
}
function drawPuff(x, frame, px, py, scale, alpha, rot){
  const c = ATLAS.canvas; if(!c) return;
  x.save(); x.translate(px,py); x.rotate(rot||0); x.globalAlpha = clamp(alpha,0,1);
  x.drawImage(c, frame*256, 0, 256, 256, -128*scale, -128*scale, 256*scale, 256*scale);
  x.restore();
}
function drawStrokeSprite(x, idx, px, py, scale, alpha, rot){
  const c = ATLAS.canvas; if(!c) return;
  x.save(); x.translate(px,py); x.rotate(rot||0); x.globalAlpha = clamp(alpha,0,1);
  x.drawImage(c, idx*256, 256, 256, 256, -128*scale, -128*scale, 256*scale, 256*scale);
  x.restore();
}

/* ---------- 水墨绘制小工具 ---------- */
function ridge(x, bx, by, w, h, tone, seedJit, light){ // 远山：平滑脊线 + 上浓下淡
  x.save();
  const n = 9, pts = [];
  for(let i=0;i<=n;i++){ const u = i/n;
    const env = Math.pow(Math.sin(Math.PI*u), .75) + .22*Math.sin(Math.PI*u*3 + .6) - .1*Math.sin(Math.PI*u*5 + 2);
    pts.push({ px: bx + w*u, py: by - h*(.16 + .78*clamp(env,0,1)) + rr(-seedJit,seedJit) }); }
  x.beginPath(); x.moveTo(bx, by); x.lineTo(pts[0].px, pts[0].py);
  for(let i=1;i<pts.length;i++){ const p = pts[i], q = pts[i-1];
    x.quadraticCurveTo(q.px, q.py, (q.px+p.px)/2, (q.py+p.py)/2); }
  x.lineTo(pts[n].px, pts[n].py); x.lineTo(bx+w, by); x.closePath();
  const col = light ? '128,136,152' : '52,55,63';
  const g = x.createLinearGradient(0, by-h, 0, by);
  g.addColorStop(0,'rgba('+col+','+tone+')'); g.addColorStop(1,'rgba('+col+','+(tone*.12)+')');
  x.fillStyle = g; x.fill();
  x.globalAlpha = .13; x.strokeStyle = 'rgba(240,236,224,.8)'; x.lineWidth = 1; // 枯笔亮边
  for(let i=0;i<6;i++){ const yy = by - h*rr(.2,.8); x.beginPath(); x.moveTo(bx+rr(0,w*.4), yy); x.lineTo(bx+rr(w*.5,w), yy+rr(-3,3)); x.stroke(); }
  x.restore();
}
function brushLine(x, x1,y1, x2,y2, w0, w1, tone, alpha){ // 渐细笔触
  const steps = Math.max(8, Math.round(Math.hypot(x2-x1,y2-y1)/3));
  x.fillStyle = 'rgba(40,39,45,'+alpha+')';
  for(let i=0;i<=steps;i++){ const k=i/steps, px=lerp(x1,x2,k)+rr(-1,1), py=lerp(y1,y2,k)+rr(-1,1), r=lerp(w0,w1,k)*tone;
    x.beginPath(); x.arc(px,py,Math.max(.5,r),0,7); x.fill(); }
}
function washBlob(x, cx, cy, r, tone, alpha){ // 晕染团
  const g = x.createRadialGradient(cx,cy,0,cx,cy,r);
  g.addColorStop(0,'rgba(58,58,66,'+(alpha*tone)+')'); g.addColorStop(.7,'rgba(58,58,66,'+(alpha*tone*.45)+')'); g.addColorStop(1,'rgba(58,58,66,0)');
  x.fillStyle = g; x.beginPath(); x.arc(cx,cy,r,0,7); x.fill();
}
function willow(x, bx, by, s){ // 柳：干 + 垂丝
  brushLine(x, bx, by, bx+7*s, by-58*s, 3.4*s, 1.6*s, 1, .8);
  brushLine(x, bx+5*s, by-36*s, bx+28*s, by-62*s, 2.2*s, .9*s, 1, .7);
  brushLine(x, bx+4*s, by-44*s, bx-20*s, by-60*s, 2*s, .9*s, 1, .65);
  for(let i=0;i<26;i++){ const sx2 = bx + rr(-16,32)*s, sy = by - rr(44,66)*s;
    x.strokeStyle = 'rgba(70,74,66,'+rr(.16,.38)+')'; x.lineWidth = 1*s;
    x.beginPath(); x.moveTo(sx2,sy); x.quadraticCurveTo(sx2+rr(-5,5)*s, sy+30*s, sx2+rr(-9,9)*s, sy+rr(44,64)*s); x.stroke(); }
}
function pine(x, bx, by, s){ // 松：干 + 针簇团
  brushLine(x, bx, by, bx-6*s, by-58*s, 5.4*s, 2*s, 1, .85);
  brushLine(x, bx-4*s, by-38*s, bx-34*s, by-56*s, 2.6*s, 1*s, 1, .7);
  brushLine(x, bx-5*s, by-48*s, bx+30*s, by-64*s, 2.6*s, 1*s, 1, .7);
  [[-30,-58],[26,-66],[0,-76],[-8,-52]].forEach(p=>{ washBlob(x, bx+p[0]*s, by+p[1]*s, rr(15,22)*s, .8, .5); });
}

/* ---------- 三景构建（每景 5–9 层，预渲染为整幅长卷面板） ---------- */
function buildScene(idx, W, H){
  const c = mkCanvas(W,H), x = c.getContext('2d'), el = {};
  const horizon = H*.62;
  if(idx===0){ /* —— 渡口雨夜 —— */
    // 层1 夜空罩染
    let g = x.createLinearGradient(0,0,0,horizon*1.15);
    g.addColorStop(0,'rgba(43,47,60,.88)'); g.addColorStop(.75,'rgba(43,47,60,.45)'); g.addColorStop(1,'rgba(43,47,60,0)');
    x.fillStyle = g; x.fillRect(0,0,W,horizon*1.15);
    // 层2 月与月晕（素白）
    washBlob(x, W*.74, H*.16, 90, .25, .5);
    x.fillStyle = 'rgba(238,234,220,.85)'; x.beginPath(); x.arc(W*.74, H*.16, 21, 0, 7); x.fill();
    x.fillStyle = 'rgba(43,47,60,.55)'; x.beginPath(); x.arc(W*.74+13, H*.16-6, 18, 0, 7); x.fill();
    // 层3 远山两叠
    ridge(x, -40, horizon, W*.62, H*.30, .5, 6);
    ridge(x, W*.42, horizon+6, W*.66, H*.22, .38, 8);
    // 层4 水面
    g = x.createLinearGradient(0,horizon,0,H);
    g.addColorStop(0,'rgba(70,74,84,.20)'); g.addColorStop(1,'rgba(70,74,84,.34)');
    x.fillStyle = g; x.fillRect(0,horizon,W,H-horizon);
    x.strokeStyle = 'rgba(52,55,63,.35)';
    for(let i=0;i<46;i++){ const yy = horizon + rr(6,H-horizon-8), xx = rr(0,W*.8), ln = rr(18,90);
      x.lineWidth = rr(.7,1.6); x.beginPath(); x.moveTo(xx,yy); x.lineTo(xx+ln,yy); x.stroke(); }
    x.strokeStyle = 'rgba(240,238,228,.28)'; // 月影碎光
    for(let i=0;i<22;i++){ const yy = horizon + rr(4,H-horizon-10), xx = W*.74 + rr(-46,46), ln = rr(6,26);
      x.lineWidth = 1.2; x.beginPath(); x.moveTo(xx,yy); x.lineTo(xx+ln,yy); x.stroke(); }
    // 层5 渡口石阶 + 系船桩
    x.fillStyle = 'rgba(52,53,60,.8)';
    x.fillRect(W*.05, horizon+8, 148, 10); x.fillRect(W*.05, horizon+18, 122, 10); x.fillRect(W*.05, horizon+28, 96, 10);
    washBlob(x, W*.05+70, horizon+44, 80, .3, .5);
    x.fillStyle = 'rgba(40,40,47,.9)'; x.fillRect(W*.115, horizon-16, 9, 40); x.fillRect(W*.30, horizon-10, 8, 32);
    // 层6 对岸松影 + 柳
    pine(x, W*.90, horizon+2, H/620); pine(x, W*.965, horizon+4, H/760);
    willow(x, W*.185, horizon+8, H/560);
    // 层7 雾
    for(let i=0;i<6;i++) washBlob(x, rr(W*.1,W*.95), horizon-rr(0,26), rr(60,130), .16, .55);
    el.boat = { x: W*.44, y: horizon + (H-horizon)*.34, s: H/740 };
    el.rainRect = null; el.baseRain = .38;
  }
  if(idx===1){ /* —— 校园晴 —— */
    // 层1 晴空淡罩 + 日晕
    let g = x.createLinearGradient(0,0,0,H*.7);
    g.addColorStop(0,'rgba(146,152,140,.20)'); g.addColorStop(1,'rgba(146,152,140,0)');
    x.fillStyle = g; x.fillRect(0,0,W,H*.7);
    washBlob(x, W*.82, H*.13, 110, .10, .8);
    x.fillStyle = 'rgba(250,244,224,.9)'; x.beginPath(); x.arc(W*.82, H*.13, 24, 0, 7); x.fill();
    // 层2 远景教学楼（淡影 + 窗格）
    const bx = W*.52, by = H*.30, bw = W*.40, bh = H*.30;
    x.fillStyle = 'rgba(96,98,102,.30)'; x.fillRect(bx,by,bw,bh);
    x.fillStyle = 'rgba(80,82,88,.4)'; x.beginPath(); x.moveTo(bx-14,by); x.lineTo(bx+bw/2,by-30); x.lineTo(bx+bw+14,by); x.closePath(); x.fill();
    x.fillStyle = 'rgba(246,242,230,.5)';
    for(let rI=0;rI<3;rI++) for(let cI=0;cI<7;cI++) x.fillRect(bx+16+cI*(bw-30)/7, by+18+rI*(bh-34)/3, (bw-30)/7*.55, (bh-34)/3*.5);
    el.windowRect = { x:bx, y:by, w:bw, h:bh };
    // 层3 地面与小路
    x.fillStyle = 'rgba(120,124,104,.16)'; x.fillRect(0,H*.60,W,H*.40);
    x.strokeStyle = 'rgba(105,106,94,.30)';
    for(let i=0;i<40;i++){ const yy = rr(H*.63,H*.97), xx = rr(0,W); x.lineWidth = rr(.7,1.5);
      x.beginPath(); x.moveTo(xx,yy); x.lineTo(xx+rr(14,60),yy); x.stroke(); }
    x.fillStyle = 'rgba(196,182,150,.35)';
    x.beginPath(); x.moveTo(W*.30,H); x.quadraticCurveTo(W*.40,H*.78, W*.36,H*.60); x.lineTo(W*.47,H*.60); x.quadraticCurveTo(W*.50,H*.78, W*.46,H); x.closePath(); x.fill();
    // 层4 大树（秋千所在）
    const tx = W*.16, ty = H*.62, ts = H/560;
    brushLine(x, tx, ty, tx-9*ts, ty-148*ts, 7.2*ts, 2.8*ts, 1, .9);
    brushLine(x, tx-5*ts, ty-94*ts, tx-82*ts, ty-124*ts, 3.6*ts, 1.2*ts, 1, .8);
    brushLine(x, tx-7*ts, ty-116*ts, tx+70*ts, ty-138*ts, 3.6*ts, 1.2*ts, 1, .8);
    washBlob(x, tx, ty-148*ts, 100*ts, .42, .5);
    [[-70,-138],[60,-148],[0,-168],[-24,-120],[36,-118]].forEach(p=>{ washBlob(x, tx+p[0]*ts, ty+p[1]*ts, rr(28,42)*ts, .5, .5); });
    for(let i=0;i<40;i++) washBlob(x, tx+rr(-100,100)*ts, ty-rr(102,182)*ts, rr(6,13)*ts, .75, .55);
    el.swing = { x: tx+52*ts, topY: ty-138*ts, rope: 74*ts, s: ts };
    // 层5 秋千（静置）
    x.strokeStyle = 'rgba(45,44,50,.85)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(el.swing.x-13*ts, el.swing.topY); x.lineTo(el.swing.x-11*ts, el.swing.topY+el.swing.rope); x.stroke();
    x.beginPath(); x.moveTo(el.swing.x+13*ts, el.swing.topY); x.lineTo(el.swing.x+11*ts, el.swing.topY+el.swing.rope); x.stroke();
    x.fillStyle = 'rgba(52,50,56,.9)'; x.fillRect(el.swing.x-17*ts, el.swing.topY+el.swing.rope, 34*ts, 4.4*ts);
    // 层6 花丛（花苞为灰点，开放由点睛层负责）
    el.flowers = [];
    const fz = [ [W*.60,H*.715],[W*.70,H*.755],[W*.80,H*.705],[W*.90,H*.765],[W*.37,H*.745] ];
    fz.forEach(p=>{
      for(let st=0;st<7;st++){ const sx = p[0]+rr(-26,26), sy = p[1]+rr(6,20);
        x.strokeStyle='rgba(74,80,66,.6)'; x.lineWidth=1.3; x.beginPath(); x.moveTo(sx,p[1]+22); x.quadraticCurveTo(sx+rr(-4,4), p[1]+10, sx, sy); x.stroke();
        x.fillStyle='rgba(88,86,90,.75)'; x.beginPath(); x.arc(sx,sy,rr(2.4,3.6),0,7); x.fill(); }
      washBlob(x, p[0], p[1]+16, 34, .35, .5);
      el.flowers.push({ x:p[0], y:p[1], r:30 });
    });
    // 层7 飞絮淡点
    x.fillStyle = 'rgba(90,90,88,.25)';
    for(let i=0;i<36;i++) x.fillRect(rr(0,W), rr(H*.08,H*.6), 1.6, 1.6);
    el.baseRain = 0; el.rainRect = null;
  }
  if(idx===2){ /* —— 窗前夜 —— */
    // 层1 室内夜罩
    let g = x.createLinearGradient(0,0,0,H);
    g.addColorStop(0,'rgba(50,47,52,.72)'); g.addColorStop(1,'rgba(50,47,52,.5)');
    x.fillStyle = g; x.fillRect(0,0,W,H);
    // 层2 窗外远山夜色（窗内景深）
    const wx = W*.36, wy = H*.10, ww = W*.44, wh = H*.56;
    el.windowRect = { x:wx, y:wy, w:ww, h:wh };
    x.fillStyle = 'rgba(47,53,68,.92)'; x.fillRect(wx,wy,ww,wh);
    ridge(x, wx-10, wy+wh*.86, ww*.7, wh*.4, .5, 5, true);
    ridge(x, wx+ww*.4, wy+wh*.9, ww*.66, wh*.3, .42, 6, true);
    x.fillStyle = 'rgba(238,234,220,.8)'; x.beginPath(); x.arc(wx+ww*.78, wy+wh*.24, 13, 0, 7); x.fill();
    // 层3 窗框与棂格
    x.strokeStyle = 'rgba(24,23,28,.95)'; x.lineWidth = 10; x.strokeRect(wx,wy,ww,wh);
    x.lineWidth = 4;
    x.beginPath(); x.moveTo(wx+ww/2,wy); x.lineTo(wx+ww/2,wy+wh); x.stroke();
    x.beginPath(); x.moveTo(wx,wy+wh*.38); x.lineTo(wx+ww,wy+wh*.38); x.stroke();
    x.beginPath(); x.moveTo(wx,wy+wh*.72); x.lineTo(wx+ww,wy+wh*.72); x.stroke();
    // 层4 芭蕉（窗左）：整叶面片
    const jx = W*.155, jy = H*.80;
    brushLine(x, jx, jy+40, jx+3, jy-56, 5, 2.2, 1, .85);
    for(let i=0;i<6;i++){ const a = -Math.PI/2 + (i-2.5)*.36, L = rr(120,168)*(H/760), wd = L*.16;
      x.save(); x.translate(jx, jy-40); x.rotate(a + Math.PI/2);
      x.fillStyle = 'rgba(56,62,52,'+rr(.55,.8)+')';
      x.beginPath(); x.moveTo(0,0); x.quadraticCurveTo(wd, -L*.45, 0, -L); x.quadraticCurveTo(-wd, -L*.45, 0, 0); x.fill();
      x.strokeStyle = 'rgba(30,32,28,.5)'; x.lineWidth = 1.4;
      x.beginPath(); x.moveTo(0,-6); x.lineTo(0,-L+8); x.stroke(); x.restore(); }
    // 层4b 壁上挂轴（小幅远山）
    x.fillStyle = 'rgba(238,233,220,.5)'; x.fillRect(W*.245, H*.15, 56, H*.36);
    x.strokeStyle = 'rgba(30,29,34,.7)'; x.lineWidth = 2; x.strokeRect(W*.245, H*.15, 56, H*.36);
    ridge(x, W*.245+3, H*.15+H*.36-8, 50, H*.13, .5, 3);
    x.fillStyle = 'rgba(30,29,34,.8)'; x.fillRect(W*.245-4, H*.15-6, 64, 5); x.fillRect(W*.245-4, H*.15+H*.36+2, 64, 5);
    // 层5 书案与书卷
    x.fillStyle = 'rgba(30,29,34,.92)'; x.fillRect(W*.30, H*.80, W*.56, 12);
    x.fillRect(W*.33, H*.80+12, 10, H*.14); x.fillRect(W*.80, H*.80+12, 10, H*.14);
    x.fillStyle = 'rgba(226,220,204,.85)'; x.fillRect(W*.44, H*.80-9, 66, 9); x.fillRect(W*.455, H*.80-17, 60, 8);
    x.fillStyle = 'rgba(120,116,120,.8)'; x.fillRect(W*.44, H*.80-9, 66, 2);
    x.fillStyle = 'rgba(236,231,218,.92)'; x.fillRect(W*.60, H*.80-6, 92, 6); // 摊开的纸
    // 层6 灯（灯体静置，光晕由点睛/氛围层负责）
    el.lamp = { x: W*.50, y: H*.80-58, s: H/720 };
    x.strokeStyle='rgba(20,20,24,.9)'; x.lineWidth=3;
    x.beginPath(); x.moveTo(el.lamp.x, H*.80); x.lineTo(el.lamp.x, el.lamp.y+16); x.stroke();
    x.fillStyle = 'rgba(28,27,32,.95)';
    x.beginPath(); x.moveTo(el.lamp.x-17*el.lamp.s*1.4, el.lamp.y+16); x.lineTo(el.lamp.x+17*el.lamp.s*1.4, el.lamp.y+16); x.lineTo(el.lamp.x+11*el.lamp.s*1.4, el.lamp.y-14*el.lamp.s*1.4); x.lineTo(el.lamp.x-11*el.lamp.s*1.4, el.lamp.y-14*el.lamp.s*1.4); x.closePath(); x.fill();
    // 层7 侧帘：垂幔 + 三道褶
    const cg = x.createLinearGradient(W*.02, 0, W*.10, 0);
    cg.addColorStop(0,'rgba(70,66,76,.34)'); cg.addColorStop(1,'rgba(70,66,76,.05)');
    x.fillStyle = cg; x.beginPath(); x.moveTo(W*.02,0); x.lineTo(W*.10,0);
    x.quadraticCurveTo(W*.085, H*.34, W*.095, H*.64); x.lineTo(W*.035, H*.64);
    x.quadraticCurveTo(W*.03, H*.3, W*.02, 0); x.fill();
    x.strokeStyle = 'rgba(52,49,58,.35)';
    for(let i=0;i<3;i++){ x.lineWidth = 2.4; x.beginPath(); x.moveTo(W*(.038+i*.02), 0);
      x.quadraticCurveTo(W*(.042+i*.02), H*.32, W*(.045+i*.018), H*.62); x.stroke(); }
    el.baseRain = .3; el.rainRect = { x:wx, y:wy, w:ww, h:wh };
  }
  return { canvas: c, el };
}
function drawBoat(x, b, sway, bobK){ // 活体：孤舟 + 篙手（随点睛轻晃）
  x.save(); x.translate(b.x, b.y + Math.sin(bobK)*2.2); x.rotate(sway);
  const s = b.s;
  x.fillStyle = 'rgba(30,30,37,.92)';
  x.beginPath(); x.moveTo(-58*s,0); x.quadraticCurveTo(0,20*s, 58*s,0); x.quadraticCurveTo(30*s,-6*s, 0,-5*s); x.quadraticCurveTo(-30*s,-6*s, -58*s,0); x.fill();
  x.beginPath(); x.moveTo(-20*s,-4*s); x.quadraticCurveTo(0,-24*s, 22*s,-4*s); x.quadraticCurveTo(0,-10*s, -20*s,-4*s); x.fill(); // 篷
  x.beginPath(); x.arc(34*s,-16*s,5.4*s,0,7); x.fill(); // 人首
  x.beginPath(); x.moveTo(29*s,-2*s); x.lineTo(39*s,-2*s); x.lineTo(37*s,-12*s); x.lineTo(31*s,-12*s); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(30,30,37,.9)'; x.lineWidth = 2.4*s;
  x.beginPath(); x.moveTo(38*s,-8*s); x.lineTo(52*s,16*s); x.stroke(); // 篙
  x.restore();
  x.strokeStyle = 'rgba(240,238,228,.30)'; x.lineWidth = 1.2; // 船影
  x.beginPath(); x.moveTo(b.x-46*b.s, b.y+13*b.s); x.lineTo(b.x+40*b.s, b.y+13*b.s); x.stroke();
}

/* ---------- 引擎 ---------- */
const stageC = document.getElementById('stage'), sx = stageC.getContext('2d');
const textC = document.getElementById('text'), tx = textC.getContext('2d');
const TL = TIMELINE;
let DPR = 1, inkScale = 1, scenes = [], panelW = 0, paperTex = null;
let bleed, bleedX, trail, trailX;
const S = { // 仿真状态（still 模式可确定性重演）
  t: 0, win: -1, camX: 0, trans: null,
  rain: 0, rainTarget: 0, rainSurgeUntil: -1,
  boatT0: -99, bloom: 0, bloomT0: -99, lampT0: -99,
  fired: [], skipped: [], degraded: [], strokes: [], parts: [], drops: [],
  sealT: TL.outroStart + 3.2,
};
window.__ink = S;

function buildAll(){
  DPR = Math.min(3, window.devicePixelRatio || 1);
  inkScale = DPR * .85;
  const cw = window.innerWidth, ch = window.innerHeight;
  stageC.width = Math.round(cw * inkScale); stageC.height = Math.round(ch * inkScale);
  textC.width = Math.round(cw * DPR); textC.height = Math.round(ch * DPR);
  panelW = Math.round(stageC.width * 1.5);
  paperTex = buildPaper(512, 512);
  bleed = mkCanvas(Math.round(stageC.width/4), Math.round(stageC.height/4)); bleedX = bleed.getContext('2d');
  trail = mkCanvas(stageC.width, stageC.height); trailX = trail.getContext('2d');
  scenes = [0,1,2].map(i => buildScene(i, panelW, stageC.height));
  scenes.push(buildEndPanel());
  window.__scenes = scenes; window.__trail = trail;
  S.camX = winTarget(TL.windows[0]); S.win = 0;
}
function buildEndPanel(){ // 卷末：素纸 + 轴杆阴影位
  const c = mkCanvas(panelW, stageC.height), x = c.getContext('2d');
  x.fillStyle = '#f3ead8'; x.fillRect(0,0,panelW,stageC.height);
  for(let i=0;i<5;i++) washBlob(x, rr(panelW*.2,panelW*.8), rr(60,stageC.height-60), rr(40,90), .06, .6);
  return { canvas: c, el: {} };
}
function winTarget(w){
  return w.scene * panelW + w.slot * (panelW - stageC.width);
}
/* 当前窗/行查询 */
function curLine(t){ for(const L of TL.lines) if(t >= L.start && t < L.end) return L; return null; }
function sceneOf(t){ const L = curLine(t); if(L) return L.scene; return t >= TL.outroStart ? 2 : 0; }

/* ---------- ribbon 流场拖尾 ---------- */
function spawnParts(n, px, py, spread, kind){
  S.lastSpawnT = S.t; S.trailCleared = false;
  for(let i=0;i<n;i++) S.parts.push({ x: px + rr(-spread,spread), y: py + rr(-spread*.5,spread*.5),
    vx: rr(-8,8), vy: rr(-6,6), life: rr(1.4,3), age: 0, kind });
}
function stepParts(dt){
  // destination-out 衰减在 8bit 下有 ≈9/255 的固定点残留：粒子清空且残留老化后整层硬清一次
  if(S.parts.length === 0 && !S.trailCleared && S.t - (S.lastSpawnT || -99) > 4.5){
    trailX.clearRect(0,0,trail.width,trail.height); S.trailCleared = true;
  }
  trailX.globalCompositeOperation = 'destination-out';
  trailX.fillStyle = 'rgba(0,0,0,.07)'; trailX.fillRect(0,0,trail.width,trail.height);
  trailX.globalCompositeOperation = 'source-over';
  S.parts = S.parts.filter(p => (p.age += dt) < p.life);
  for(const p of S.parts){
    const a = Math.sin(p.x*.004 + S.t*.35) * 1.2 + Math.cos(p.y*.005 - S.t*.27) * 1.2;
    p.vx += Math.cos(a)*22*dt; p.vy += Math.sin(a)*22*dt - 3*dt;
    p.vx *= .985; p.vy *= .985;
    const nx = p.x + p.vx*dt*3.2, ny = p.y + p.vy*dt*3.2;
    trailX.strokeStyle = p.kind==='petal' ? 'rgba(178,44,36,.5)' : 'rgba(52,52,60,.42)';
    trailX.lineWidth = p.kind==='petal' ? 2 : 1.6;
    trailX.beginPath(); trailX.moveTo(p.x, p.y); trailX.lineTo(nx, ny); trailX.stroke();
    p.x = nx; p.y = ny;
  }
}
/* ---------- 雨 ---------- */
function stepRain(dt){
  const sc = scenes[sceneOf(S.t)], base = sc.el.baseRain || 0;
  let target = base;
  if(S.t < S.rainSurgeUntil) target = Math.max(base, 1);
  S.rainTarget = target;
  S.rain += (target - S.rain) * Math.min(1, dt*1.6);
  const want = Math.floor(S.rain * 120);
  while(S.drops.length < want) S.drops.push({ x: S.camX + rr(-40, stageC.width+40), y: rr(-stageC.height, 0), l: rr(9,17), v: rr(520,760) });
  if(S.drops.length > want) S.drops.length = want;
  const rect = sc.el.rainRect;
  for(const d of S.drops){
    d.y += d.v*dt; d.x += d.v*.16*dt;
    if(d.y > stageC.height){ d.y = rr(-30,-4); d.x = S.camX + rr(-40, stageC.width+40); }
  }
  // 雨区（窗前夜只落窗内）：把超出窗界的雨滴重投到窗界内
  if(rect){
    const x0 = sceneOf(S.t)*panelW + rect.x, x1 = x0 + rect.w;
    for(const d of S.drops) if(d.x < x0 || d.x > x1) d.x = x0 + rnd()*(x1-x0);
  }
}
function drawRain(){
  if(S.rain < .02) return;
  const sc = scenes[sceneOf(S.t)];
  sx.save();
  if(sc.el.rainRect){ const r = sc.el.rainRect, rx = sceneOf(S.t)*panelW + r.x - S.camX;
    sx.beginPath(); sx.rect(rx, r.y, r.w, r.h); sx.clip(); }
  sx.strokeStyle = 'rgba(228,231,238,'+(.16 + S.rain*.30)+')'; sx.lineWidth = 1.1;
  sx.beginPath();
  for(const d of S.drops){ const dx = d.x - S.camX; sx.moveTo(dx, d.y); sx.lineTo(dx - d.l*.16, d.y + d.l); }
  sx.stroke(); sx.restore();
}
/* ---------- 点睛 ---------- */
function fireAccent(L, ev){
  const scIdx = L.scene, sc = scenes[scIdx];
  const has = (ev.type==='rain' && (sc.el.baseRain>0)) || (ev.type==='boat' && !!sc.el.boat)
           || (ev.type==='flower' && !!sc.el.flowers) || (ev.type==='lamp' && !!sc.el.lamp);
  if(L.negated){ S.skipped.push({ line: L.i, type: ev.type, at: ev.at }); return; }
  if(!has){ // 景里没有 → 降级小笔触，不凭空长物件
    const gx = S.camX + stageC.width*.22, gy = stageC.height*.52;
    S.strokes.push({ t0: S.t, x: gx, y: gy });
    S.degraded.push({ line: L.i, type: ev.type, at: ev.at });
    spawnParts(10, stageC.width*.22, gy, 30, 'ink');
    S.fired.push({ line: L.i, type: ev.type, at: ev.at, degraded: true });
    return;
  }
  if(ev.type==='rain'){ S.rainSurgeUntil = S.t + 3.6; }
  if(ev.type==='boat'){ S.boatT0 = S.t; }
  if(ev.type==='flower'){ if(S.bloom <= 0){ S.bloomT0 = S.t; const f = sc.el.flowers[1];
      spawnParts(22, scIdx*panelW + f.x - S.camX, f.y, 36, 'petal'); } }
  if(ev.type==='lamp'){ S.lampT0 = S.t; }
  S.fired.push({ line: L.i, type: ev.type, at: ev.at, degraded: false });
}
/* ---------- 主步进 ---------- */
function step(dt){
  S.t += dt;
  // 窗口换景：在窗口首行唱到时启动
  for(const w of TL.windows){
    if(w.i > S.win && S.t >= w.start){
      S.win = w.i;
      S.trans = { t0: S.t, dur: 2.0, from: S.camX, to: winTarget(w) };
      spawnParts(24, stageC.width*.5, stageC.height*.42, stageC.width*.36, 'ink'); // trail 为屏幕空间
    }
  }
  if(S.t >= TL.outroStart && !S.transOutro){
    S.transOutro = true;
    S.trans = { t0: S.t + .4, dur: 2.6, from: S.camX, to: 3*panelW + (panelW - stageC.width)*.5 };
  }
  if(S.trans){ const k = clamp((S.t - S.trans.t0)/S.trans.dur, 0, 1);
    S.camX = lerp(S.trans.from, S.trans.to, easeIO(k)); if(k >= 1) S.trans = null; }
  for(const L of TL.lines) for(const ev of L.accents){
    const key = L.i + ':' + ev.type;
    if(!ev._done && S.t >= ev.at){ ev._done = true; fireAccent(L, ev); }
  }
  if(S.bloomT0 > 0) S.bloom = clamp((S.t - S.bloomT0)/1.4, 0, 1);
  stepRain(dt); stepParts(dt);
  S.strokes = S.strokes.filter(st => S.t - st.t0 < 1.3);
}

/* ---------- 渲染 ---------- */
function render(){
  const W = stageC.width, H = stageC.height, t = S.t;
  sx.setTransform(1,0,0,1,0,0); sx.globalCompositeOperation = 'source-over'; sx.globalAlpha = 1;
  sx.fillStyle = '#f3ead8'; sx.fillRect(0,0,W,H);
  for(let i=0;i<4;i++){ const px = i*panelW - S.camX; if(px + panelW < 0 || px > W) continue;
    sx.drawImage(scenes[i].canvas, px, 0); }
  // 晕染 pass（1/4 分辨率）：换景时墨晕漫开
  if(S.trans && S.t >= S.trans.t0){
    const k = clamp((S.t - S.trans.t0)/S.trans.dur, 0, 1), sw = Math.sin(Math.PI*k);
    const seamX = Math.round(S.trans.to/panelW)*panelW - S.camX; // 入场面板的左缘（卷缝）
    bleedX.clearRect(0,0,bleed.width,bleed.height);
    for(let j=0;j<4;j++) drawPuff(bleedX, Math.min(7, Math.floor(k*8)), (seamX + (j-1.5)*46)/4, bleed.height*rr(.3,.62), .9, .5*sw, 0);
    sx.save(); sx.globalAlpha = .55*sw; sx.globalCompositeOperation = 'multiply';
    sx.drawImage(bleed, 0, 0, W, H); sx.restore();
    drawPuff(sx, Math.min(7, Math.floor(k*8)), seamX, H*.44, 2.6, .30*sw, 0);
    drawPuff(sx, Math.min(7, Math.floor(k*8)), seamX + 52, H*.55, 2.0, .22*sw, .4);
    const sg = sx.createLinearGradient(seamX-70, 0, seamX+70, 0); // 卷缝柔影
    sg.addColorStop(0,'rgba(70,58,42,0)'); sg.addColorStop(.5,'rgba(70,58,42,'+(.20*sw)+')'); sg.addColorStop(1,'rgba(70,58,42,0)');
    sx.fillStyle = sg; sx.fillRect(seamX-70, 0, 140, H);
  }
  sx.drawImage(trail, 0, 0); // ribbon 拖尾
  // —— 活体元素（按面板位置绘制） ——
  const b0 = scenes[0].el.boat;
  if(b0){ const bx = b0.x - S.camX; if(bx > -140 && bx < W+140){
    let sway = Math.sin(t*.8)*.006, amp = 0;
    const kk = (t - S.boatT0)/3.2; if(kk >= 0 && kk < 1) amp = Math.sin(Math.PI*kk)*.05;
    sway += Math.sin((t - S.boatT0)*5.2) * amp;
    S.swayNow = sway;
    drawBoat(sx, { x: bx, y: b0.y, s: b0.s }, sway, t*.9); } }
  const fl = scenes[1].el.flowers;
  if(fl && S.bloom > 0){ const bk = easeO(S.bloom);
    fl.forEach((f, fi) => { const cx = panelW + f.x - S.camX, cy = f.y; if(cx < -60 || cx > W+60) return;
      washBlob(sx, cx, cy, f.r*1.25, .16, .6*bk);
      for(let j=0;j<16;j++){ const a = j*2.399 + fi*1.7, rad = (j/16)*f.r*.85*bk;
        const px2 = cx + Math.cos(a)*rad, py2 = cy + Math.sin(a)*rad*.6;
        const sz = (2.4 + (j%5)*1.1) * (0.4 + .6*bk);
        sx.save(); sx.translate(px2,py2); sx.rotate(a); sx.globalAlpha = (.45 + .45*((j*7)%5)/4)*bk;
        sx.fillStyle = '#b02a21'; sx.beginPath(); sx.ellipse(0,0, sz, sz*.6, 0, 0, 7); sx.fill(); sx.restore(); }
      sx.fillStyle = 'rgba(40,38,44,'+(.8*bk)+')'; sx.beginPath(); sx.arc(cx, cy, 2.2, 0, 7); sx.fill(); }); }
  const lp = scenes[2].el.lamp;
  if(lp){ const lx = 2*panelW + lp.x - S.camX; if(lx > -160 && lx < W+160){
    let env = 0; const kk = (t - S.lampT0)/2.6; if(kk >= 0 && kk < 1) env = Math.sin(Math.PI*kk);
    const glow = .3 + .7*env, swx = Math.sin((t - S.lampT0)*3)*7*env;
    S.lampNow = glow;
    const R = 120*lp.s*(1+.25*env), g = sx.createRadialGradient(lx+swx, lp.y, 0, lx+swx, lp.y, R);
    g.addColorStop(0,'rgba(255,228,175,'+(.42*glow)+')'); g.addColorStop(1,'rgba(255,228,175,0)');
    sx.fillStyle = g; sx.beginPath(); sx.arc(lx+swx, lp.y, R, 0, 7); sx.fill(); } }
  drawRain();
  for(const st of S.strokes){ const k = (t - st.t0)/1.3;
    drawStrokeSprite(sx, 1, st.x - S.camX, st.y, .45 + k*.55, .85*(1-k), .08); }
  // 卷末题字（随卷面走）
  if(t > TL.outroStart){
    const rk = clamp((t - TL.outroStart - .6)/2.6, 0, 1);
    sx.save(); sx.globalAlpha = rk;
    sx.fillStyle = 'rgba(42,40,46,.88)'; sx.font = '34px "Kaiti SC","STKaiti","KaiTi",serif'; sx.textAlign = 'center';
    [...TL.title].forEach((ch, i) => sx.fillText(ch, 3*panelW + panelW*.30 - S.camX, H*.20 + i*46));
    sx.font = '15px "Kaiti SC","STKaiti","KaiTi",serif'; sx.fillStyle = 'rgba(42,40,46,.6)';
    [...TL.artist].forEach((ch, i) => { if(ch !== ' ' && ch !== '·') sx.fillText(ch, 3*panelW + panelW*.30 + 44 - S.camX, H*.20 + i*24); });
    sx.restore();
    // 轴杆：自右向左收卷
    const rodX = W*(1.02 - rk*.34);
    const grd = sx.createLinearGradient(rodX, 0, rodX+90, 0);
    grd.addColorStop(0,'rgba(80,60,40,.35)'); grd.addColorStop(1,'rgba(80,60,40,0)');
    sx.fillStyle = grd; sx.fillRect(rodX, 0, 90, H);
    sx.fillStyle = '#7a5c38'; sx.fillRect(rodX-5, -8, 10, H+16);
    sx.fillStyle = '#5d452a'; sx.beginPath(); sx.arc(rodX, -4, 9, 0, 7); sx.arc(rodX, H+4, 9, 0, 7); sx.fill();
  }
  // 纸纹 multiply 收尾
  sx.globalCompositeOperation = 'multiply'; sx.globalAlpha = .5;
  sx.fillStyle = sx.createPattern(paperTex, 'repeat'); sx.fillRect(0,0,W,H);
  sx.globalCompositeOperation = 'source-over'; sx.globalAlpha = 1;
  renderText();
}
function renderText(){
  const cw = window.innerWidth, ch = window.innerHeight;
  tx.setTransform(1,0,0,1,0,0); tx.clearRect(0,0,textC.width,textC.height);
  tx.setTransform(DPR,0,0,DPR,0,0);
  const t = S.t;
  if(t < TL.outroStart + .5){
    const L = curLine(t) || (t < TL.lines[0].start ? null : TL.lines[TL.lines.length-1]);
    tx.textAlign = 'left'; tx.textBaseline = 'middle';
    if(L && L.i > 0 && t < TL.outroStart){ const P = TL.lines[L.i-1];
      tx.font = '14px "Kaiti SC","STKaiti","KaiTi",serif'; tx.fillStyle = 'rgba(96,90,80,.5)';
      tx.textAlign = 'center'; tx.fillText(P.text, cw/2, ch*.795); }
    if(L){ const fs = clamp(cw*.056, 19, 30);
      tx.font = '600 ' + fs + 'px "Kaiti SC","STKaiti","KaiTi",serif';
      const widths = L.chars.map(c => tx.measureText(c.ch).width), ls = 2.5;
      const total = widths.reduce((a,b)=>a+b,0) + ls*(L.chars.length-1);
      let cxp = (cw - total)/2; const y = ch*.872;
      L.chars.forEach((c, i) => {
        const w = widths[i];
        if(t >= c.t1){ tx.fillStyle = '#221f1a'; tx.fillText(c.ch, cxp, y); }
        else if(t >= c.t0){ tx.save(); tx.translate(cxp + w/2, y); tx.scale(1.1,1.1); tx.translate(-w/2,0);
          tx.fillStyle = '#100e0b'; tx.fillText(c.ch, 0, 0); tx.restore(); }
        else { tx.fillStyle = 'rgba(122,114,100,.55)'; tx.fillText(c.ch, cxp, y); }
        cxp += w + ls; });
    }
  }
  // 朱红印章（原生 DPR 绘制）
  if(t >= S.sealT){
    const k = clamp((t - S.sealT)/.45, 0, 1), sc2 = lerp(1.6, 1, easeO(k));
    const px = (3*panelW + panelW*.52 - S.camX)/inkScale, py = (stageC.height*.42)/inkScale;
    tx.save(); tx.translate(px, py); tx.rotate(-.05); tx.scale(sc2, sc2); tx.globalAlpha = k;
    tx.fillStyle = '#b02a21';
    tx.beginPath(); tx.roundRect(-29,-29,58,58,7); tx.fill();
    tx.strokeStyle = 'rgba(250,244,232,.65)'; tx.lineWidth = 1.4; tx.beginPath(); tx.roundRect(-23.5,-23.5,47,47,4); tx.stroke();
    tx.fillStyle = '#faf4e8'; tx.font = '21px "Kaiti SC","STKaiti","KaiTi",serif'; tx.textAlign = 'center'; tx.textBaseline = 'middle';
    tx.fillText('墨', 0, -13); tx.fillText('歌', 0, 14);
    tx.restore();
  }
  S.rainNow = S.rain; S.bloomNow = S.bloom;
  document.getElementById('prog').style.width = clamp(t/TL.duration*100, 0, 100) + '%';
}
/* ---------- 时钟与控制 ---------- */
let playing = false, stamp = 0;
function targetNow(){ return S.t + (performance.now() - stamp)/1000; }
function frame(){
  if(!playing) return;
  const now = targetNow(); let guard = 0;
  while(S.t < Math.min(now, TL.duration + 2) && guard++ < 10) step(Math.min(1/30, Math.min(now, TL.duration + 2) - S.t));
  stamp = performance.now();
  render();
  requestAnimationFrame(frame);
}
function play(){ if(playing) return; playing = true; stamp = performance.now();
  document.getElementById('btnPlay').textContent = '❚❚'; requestAnimationFrame(frame); }
function pause(){ playing = false; document.getElementById('btnPlay').textContent = '▶'; }
document.getElementById('btnPlay').addEventListener('click', () => playing ? pause() : play());
document.getElementById('btnRe').addEventListener('click', () => location.reload());
/* ---------- 初始化（含 seek/still 验证钩子） ---------- */
const Q = new URLSearchParams(location.search);
buildAtlas(); buildAll();
const seek = parseFloat(Q.get('seek') || '0');
if(seek > 0){ let guard = 0; while(S.t < seek && guard++ < 60*200) step(Math.min(1/30, seek - S.t)); }
if(Q.has('still')){ render(); window.__ready = true; }
else play();
let rszT; window.addEventListener('resize', () => { clearTimeout(rszT); rszT = setTimeout(() => {
  const keep = S.t; buildAll(); S.t = 0; S.fired.length = 0; S.skipped.length = 0; S.degraded.length = 0;
  TL.lines.forEach(L => L.accents.forEach(e => delete e._done));
  let g2 = 0; while(S.t < keep && g2++ < 60*200) step(Math.min(1/30, keep - S.t));
  if(!playing) render();
}, 240); });
