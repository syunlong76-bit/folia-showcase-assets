# 新封面生产记录（c2–c5，2026-12-02）

与现有村庄雪夜（c1）凑满 5 款。管线与 c1 完全同源，未另起一套。

## 管线（与 c1 的差异仅在文件组织，工艺零差异）
- 原图：media.generate_image 生成，1120×2240 PNG，纯白底纸雕单层图。
  c1 的原图存为 `media-generation-cover-*` 散文件；新款按封面分目录
  `cover-assets/cN/src-l{1..4}.png`（原始生成文件名见各帧的生成记录，
  规则为 media-generation-cN-lX-*.png，已随 /tmp/covergen 生成）。
- 烘焙：`bake_new.py` 直接 exec 复用 `bake.py` 的函数（与 bake2.py 同法）：
  alpha = 近白掩膜边界洪泛回收 + 边缘灰影 fringe 半透明；
  normal = alpha 硬掩膜距离场倒角（BEVEL 30px，强度 2.6）+ 内穹 + 纸齿，
  **不从彩色明暗推法线**（DS 定版）；shadow = alpha 偏移 (-16,+22) +
  高斯 σ11 × 0.42。每层产出 `{l}-rgba.png / {l}-normal.png / {l}-shadow.png`。
- 层序与引擎：与 card-engine / cover-test 相同 4 层（l1 远景无影，
  l2 中景、l3 树、l4 前景带影），平面 6.5×13·scale，z = 0 / 0.38 / 0.85 / 1.35。
  唯一命名差异：c1 中景经 fix 轮改名 `l2b`，新款中景就叫 `l2`。
- 纸颗粒：引擎侧 SVG 噪点 multiply 叠加（与 c1 同），不在资产内。
- 光点：`detect_glows.py` 像素检测（暖白热核 + 红/金圆盘 + 星），
  输出 `glows.js`（window.COVER_GLOWS）。在 c1 上校准：检出 39 点，
  对照引擎内手工核定的 43 点（33 灯泡中命中 28、红盘 4/5、金盘 4/4、星 1/1），
  位置均落在真实灯上。检测要点：灯泡核心须暖色（R-B≥34），
  否则雪面高光会误检（c5 初版 101 点含大量雪点，加暖色约束后 69 点）。

## 各款（层内容 / 提示词要点 / 光点数）
统一风格锚：handmade paper-cut collage, torn layered watercolor paper,
visible fibres, deckled edges, storybook Christmas card, pure white background；
树层以 c1 树原图作风格参考图续画新树，并明示灯泡数量下限。

- **c2 壁炉边的猫**（室内，画廊中关星/雪粒子）
  l1 墙面+拱窗（窗外弯月星空、顶部花环串灯）/ l2 砖壁炉（炉火、三只袜子、
  花环、蜡烛）/ l3 窗边小树（圆润、≥40 灯）/ l4 编织地毯上蜷睡的橘猫+扶手椅一角。
  光点 **59**（灯泡 54 / 红 2 / 金 2 / 星 1）。
- **c3 雪山木屋**
  l1 夜空带（圆满月居中 + 星）+ 底部远山脊 / l2 原木小屋（炊烟、暖窗、门环、栅栏）
  / l3 积雪大松树（螺旋串灯）/ l4 雪人 + 栅栏角 + 雪地脚印。
  光点 **40**（31 / 4 / 4 / 1）。
  注：l1 初版月亮在左上角被拱窗裁切，已重生成 v2（月亮居中）替换，
  旧版留 `c3/src-l1-v1.png`。
- **c4 圣诞集市**
  l1 夜空带（弯月）+ 底部屋顶剪影 / l2 三个条纹棚摊位（花彩串灯、橙子姜饼灯笼）
  / l3 中央大树（≥48 灯、最密）/ l4 人群背影（孩童骑肩）。
  光点 **115**（103 / 7 / 4 / 1）。
- **c5 驯鹿雪橇**
  l1 夜空带（大满月右上）+ 底部淡远山 / l2 雪坡带（松树线、栅栏、远处小屋暖窗）
  / l3 积雪松树（串灯）/ l4 驯鹿 + 红雪橇（礼物、灯笼）。
  光点 **69**（62 / 3 / 3 / 1）。

## 验证
- `christmas/cover-gallery.html`：cover-test 同引擎（板/拱窗/金箔线/做旧/法线光照/
  弹簧倾斜/星雪粒子/树光晕呼吸），顶部按钮或 `?cover=cN&pose=tilt|flat` 切换 5 款；
  c1 以原参数对照渲染无误，证明画廊与原引擎一致。
- 五款逐帧目检通过；`window.__errors` 五款均为 0。
- 帧：your_files/card-review/card-cover2-cat.png、card-cover3-cabin.png、
  card-cover4-market.png、card-cover5-sleigh.png（均为 tilt 姿态）。

## 差异化重做（2026-12-02，Miller 拍板：四款元素太雷同，放开大树约束、每款换主角）

c1/c2 不动；c3/c4/c5 换构图重生成。旧源图归档为 `src-lN-v1.png`
（c3 的 l1 因 v1 已被占用，旧版归为 `src-l1-v2.png`）。层角色按构图重排，
画廊 cover-gallery.html 中三款的层位参数同步更新。

- **c3 木屋（建筑特写）**：l2 原木小屋当主角（居中偏左、暖窗+炊烟+
  屋檐/栅栏串灯），l3 挂灯松树退到右侧中景（x 1.35、s 0.50）。
  光点 **71**（灯泡 69 / 红 1 / 星 1；来源：屋檐+栅栏串灯 30、侧树 39、
  前景栅栏角 5，跨层合并后计数）。
- **c4 集市（人群市集）**：l3 三个条纹棚摊位当主角（占下 2/3），
  l2 背景树改画小树本体（画布中段、s 1.00、y 1.30 退后），l4 人群背影。
  光点 **59**（全为灯泡；来源：摊位花彩串灯+灯笼+蜡烛 44、背景树 25，
  跨层合并后计数）。注：背景树的金星未被星检出（尺寸 below 阈值），
  其位置由附近灯泡点覆盖。
- **c5 雪橇（对角动态）**：l4 驯鹿+红雪橇斜穿画面（鹿前右上、橇后左下、
  倾斜约 15°），l1 满月偏置左上，l3 疏灯松树退到右缘（x 1.70、s 0.50），
  l2 斜坡带+远处小屋。光点 **41**（灯泡 39 / 金 1 / 星 1；来源：
  雪橇灯笼+挽具/橇身串灯+松树 22、斜坡小屋暖窗 2、松树层 22 中含星/金盘）。

检测：新增 `detect_glows2.py`——多层扫描（灯点已分布到窗/檐/摊位/
挽具等层，不再只扫树层），沿用 detect_glows.py 校准阈值（暖核
R-B≥34），另加一条局部对比过滤（核心须比环周更亮 ≥28 或更暖 ≥40），
剔除窗玻璃/奶油纸面的纹理噪点（c3 94→71、c5 50→41）；点位统一换算进
l3 局部坐标写回 glows.js，c1（39）/c2（59）条目原值保留。
叠加图逐点目检：绝大多数落在真实灯上；c3 有 4 点落在亮窗玻璃上
（属窗光锚点、非独立灯泡，保留并在此注明）；c5 曾疑似的斜坡点串经
源图裁切核对，实为松树层螺旋串灯的真实灯泡（被雪橇/鹿遮挡），非误检。
五款画廊逐帧目检无糊层无错位，控制台零报错。
帧：card-cover3-cabin / card-cover4-market / card-cover5-sleigh 已覆盖，
另拼五款并排对照 card-covers-lineup.png。

## 已知小瑕（未处理，供评审取舍）
- c2：壁炉左侧墙面下缘与地毯之间有一块藏青空档（l1 墙面只到画布 57%），
  读作房间暗角，可接受；若要补，可再生成一块地板/墙裙层。
- c3：木屋门与左窗被树遮去一部分（树在左前），构图上成立。
- c5：满月为双层纸圆叠合的质感，近看略像两张金纸；远看为满月。
- c4：树上红盘实际多于检出的 7 枚（部分被归入灯泡点），不影响灯序可用点数。

## Per-cover interiors (2026-12-02, card fix round)

The left-page diorama is per-cover since this round (previously every
cover opened onto the c2 fireplace interior). c2 keeps the original
interior at the assets root (i1..i3); the others live in ic1/, ic3/,
ic4/, ic5/ with the same three-layer layout (i1 wall+window, i2 fire
furniture, i3 foreground), baked by bake_interiors.py with the exact
cover-1 pipeline. Sources: icN/src-i1..i3.png (AI paper-cut layers,
1120x2240, pure white background).

Engines (card-engine.js + the inline copies in card-weather /
card-lamp / card-sign) hold an INTERIORS table keyed by cv: asset dir,
flame / candle / extra-candle anchors, window-glass rect (indoor
snow), frost rect + moon cut-out, garland breath points. Anchors are
MEASURED from the source art (warm-blob centroids via
/tmp/measure_anchors.py at build time), never guessed from prompts;
buildInterior() rebuilds the diorama on every setCover, and the flame
egg, the weather reply's fire control and the fire light all follow
the table entry (INT).

Cover spill fix (same round): cover layer colour + shadow textures
are multiplied by the arch outline at load (texArch, canvas
destination-in, inset 0.045 in layer-local coords) and the depth mask
is DoubleSide, so layer art cannot parallax outside the arch window
at any tilt / mid-open angle.
