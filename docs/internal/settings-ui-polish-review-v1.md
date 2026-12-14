# 设置页美化整改清单 v1（美感／去通用化审查）

- 审查对象：`settings-ui-mockup-v1.html`（全文源码审读）＋ `settings-ui-spec-v1.md` ＋ 速览卡令牌规格 v3.5 ＋ client.js 令牌实证
- 审查人：UI 视觉验收设计师 · 2026-12-14
- 范围：只出定调与编号清单，不改 HTML；落码由 UI 设计师执行
- 硬约束遵守：不动已确认板块结构与五个功能点、不新增信息架构；状态签四态、分组、WCAG AA、light-dark() 成对、零第三方库、中文标签全部保留

---

## 一、总判定：通用感的三个根源

模拟稿功能与规格完全对齐，但「一看就是通用表单」的根源有三，全部可修：

1. **尺度全平**：页头标题、组标题、状态签、正文、helper 全部 12px，仅靠字重 600/400 与灰阶区分。速览卡家族的核心节奏是「16px 锚点 → 12px 正文」（v2 §2），设置页没有任何锚点，平铺直叙。
2. **容器无分化**：服务器行、空态、警示面板、生效配置提示条要么同一种发丝盒、要么裸文字浮空。数据、系统消息、空态三类内容读起来是同一种东西。
3. **控件是默认 HTML**：原生 select 白箭头、输入框无凹陷质感、按钮无按下态、焦点环还是已报废的旧紫蓝 #7aa2f7。

---

## 二、视觉语言定调（intended feel）

**一句话定调：安静的精密仪器操控面板。速览卡是「仪器的表盘」，设置页是「仪器的操控面板」——所有信息住在发丝盒里，颜色只出现在「需要你注意的事」上（跟随、在线、错误、未保存），其余一律灰阶安静；每一行是一台仪器，被跟随的那台是亮着的一台。**

三条去通用化纪律（所有整改都服从这三条）：

1. **焦点节奏**：全页必须有一个焦点锚点（16px/700 锚点档，家族有先例），其余退到 12px 正文。全元素 12px 等尺度是通用感的第一根源。
2. **容器分化**：数据行／系统消息／空态是三类容器，各有处理（标准发丝盒／淡色底提示条／插画化空态），不再共用一种盒子。
3. **状态用光环不用色块**：关键状态（被跟随、出错、未保存）用描边变色、光环、呼吸点表达，不加底色——继承药丸钉住光环的既有手法，守住「彩色只出现在语义位、透明底」。

**颜色预算表**（超出此表的颜色一律不配，这张表本身就是「设计过的」纪律）：

| 颜色 | 允许位置 |
|---|---|
| sky | 主按钮（动作）；跟随签＋被跟随行光环（状态）；生效配置签（来源）；空态扫掠扇形（身份） |
| green | 在线签＋在线点；连接成功反馈；保存成功消息 |
| red | 校验错误；连接失败；保存失败；删除／重置悬停 |
| amber | 未保存更改＋保存按钮注意力光环；未加载签；轮询越界（非阻断） |
| 灰阶 | 其余一切 |

---

## 三、编号整改清单

优先级＝高（最影响「是否显得设计过」）→ 中 → 低。每条：改什么／为什么／CSS 方向。

### 高优先级

#### 1. 页头焦点锚点＋雷达身份标记＋页头分隔线

- **改什么**：页头标题从 12px/600 提到 **16px/700**（家族锚点档）；标题左侧加一枚 18px 雷达身份标记（手绘内联 SVG：两圈发丝同心圆＋一个 sky 色低透明扫掠扇形，描边 `var(--radar-track)`，扇形 `color-mix(in srgb,var(--radar-sky) 18%,transparent)`）；页头下加发丝分隔线，形成「页头—内容—动作栏」三段式仪器结构。
- **为什么显得设计过**：速览卡家族的命脉就是「16px 锚点／12px 正文」的焦点节奏；设置页全元素 12px 等尺度是通用感的头号根源。身份标记让页面自报「这是 Strata 雷达的设置页」而不是通用插件表单，且复用状态点／同心环语言，不引入新图形系统。
- **CSS 方向**：
  ```css
  .rs-head{border-bottom:1px solid var(--radar-border);padding-bottom:12px}
  .rs-head h1{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700}
  .rs-head .mark{width:18px;height:18px;flex:none}
  ```
  SVG 内联、`aria-hidden="true"`（装饰）。
- **登记**：规格 §2.4「页头标题 12px/600」需变更登记（字号不在受保护清单内，家族有 16/700 锚点先例）。**备选**：若坚持 12px 基线，保留 12px/600＋标记＋分隔线，去通用化效果减半。

#### 2. 空态加「雷达身份」插画＋居中式构图

- **改什么**：空态面板顶部加 48px 雷达标记 SVG（两圈发丝同心圆 stroke=`var(--radar-track)`＋sky 18% 扫掠扇形＋中心空心点呼应「未探测」的空心点语言）；空态从左上堆叠改为**居中式构图**（`align-items:center;text-align:center`），说明文字限宽约 320px。
- **为什么显得设计过**：空态是全页唯一被允许出现「画」的位置，也是雷达身份唯一能完整表达的地方。通用表单的空态只是几行字靠左堆；居中构图＋一枚身份图形立刻读作「设计过的空态」。手绘 SVG 不破零库约束（v2 §7.3 已有先例：「想要时一张卡一个小 SVG」）。
- **CSS/SVG 方向**：
  ```html
  <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="20" fill="none" stroke="var(--radar-track)"/>
    <circle cx="24" cy="24" r="12" fill="none" stroke="var(--radar-track)"/>
    <path d="M24,24 L24,4 A20,20 0 0 1 38,10 Z" fill="color-mix(in srgb,var(--radar-sky) 18%,transparent)"/>
    <circle cx="24" cy="24" r="2.5" fill="none" stroke="var(--radar-gray)" stroke-width="1.5"/>
  </svg>
  ```
  ```css
  .empty{align-items:center;text-align:center;padding:24px 16px}
  ```
- **复核**：扇形为装饰无对比度要求；圆环 stroke 走令牌自动适配双主题。

#### 3. 被跟随行的「行级光环」（容器承载状态）

- **改什么**：被跟随行（qwen38）加 sky 光环：`border-color:color-mix(in srgb,var(--radar-sky) 45%,var(--radar-border))`，或叠加 `box-shadow:0 0 0 1px color-mix(in srgb,var(--radar-sky) 25%,transparent)`。**不加底色。**
- **为什么显得设计过**：设置页第一信息是「哪个服务在被用」，现状只靠行内两枚签表达，容器本身没有态度；行级光环让「亮着的那台仪器」一眼可辨。手法与 `.radar-pinned` 的钉住光环（描边变色＋color-mix 环）完全同源——家族手法用在新位置，正是「设计过的」信号。不加底色是为守「透明底＋彩色只在语义位」。
- **复核**：45% sky 描边对周边背景需 ≥3:1（图形可辨性），落码时按规格 §6 方法复测；不达标则提高环不透明度。光环是辅助表达（签仍承载信息），不是唯一载体。

#### 4. 下拉框自绘箭头（替换 appearance:auto）

- **改什么**：`select{appearance:none;padding-right:28px}`；外包一层 `.selwrap{position:relative}`，用 `.selwrap::after` 画 6px 箭头折角（两条 1px 边旋转 45°，描边 `var(--radar-text3)`）。
- **为什么显得设计过**：原生 select 的白色箭头＋系统选项面板是全页最「默认 HTML」的一处，深色主题下尤其露怯；手绘细折角立刻进入「定制设计」行列。纯 CSS 方案优于 data-URI（data URI 无法走 light-dark()，需两套色），::after 自动跟随令牌双主题。
- **CSS 方向**：
  ```css
  .selwrap{position:relative;display:block}
  .selwrap::after{content:"";position:absolute;right:12px;top:50%;width:5px;height:5px;
    border-right:1px solid var(--radar-text3);border-bottom:1px solid var(--radar-text3);
    transform:translateY(-70%) rotate(45deg);pointer-events:none}
  ```
- **边界**：选项面板仍是系统样式（原生 select 的极限）；要连选项面板一起定制需重写为 listbox，超出本次整改面。

#### 5. 输入框凹陷化：底色降一层（layer-2）

- **改什么**：输入框／下拉底色从 surface 改为 `var(--radar-surface)`（＝`--dsw-alias-bg-layer-2`，#f4f4f6/#323234），比槽位背景（layer-1）深／浅一层，形成「凹陷输入框」。
- **为什么显得设计过**：这是家族药丸的底色（layer-2）用在新位置；凹陷质感是精密仪器语言（如 macOS 搜索框），输入框「沉」进面板而不是「浮」在页面上。**前提**：先确认产品槽位实际底色——若槽位底色本就与 layer-1 有明差（如模拟稿舞台 --bg），保持现有差值即可，不强改 layer-2。
- **CSS 方向**：`.txt{background:var(--radar-surface)}`
- **复核**：text1 压 layer-2 ≥4.5:1（深色 #f9fafb/#323234 约 11:1 ✓）；占位符 text3 压 layer-2（深色约 4.6:1 临界，须复测，不达标则占位符提到 text2）。

### 中优先级

#### 6. 组标题升级为「标题＋计数徽标＋延伸发丝线」结构件

- **改什么**：组标题行改为 flex：组标题（12px/600 text1）＋计数徽标（小号灰签，chip-unload 手法，显示「2」）＋`flex:1` 发丝线填满余宽。说明文字保留在标题下方。
- **为什么显得设计过**：「标签＋延伸发丝线」是精密仪器／金融终端的分区语言；计数徽标是「有信息量的装饰细节」，告诉用户有几台服务器而不新增板块。比给整组加底色更克制，不破透明底原则。
- **CSS 方向**：
  ```css
  .group-head{display:flex;align-items:center;gap:8px}
  .group-head .rule{flex:1;border-top:1px solid var(--radar-border);margin-left:4px}
  ```
  计数徽标复用 chip-unload 底色对。

#### 7. 两类系统消息统一为同一「提示条」容器语言

- **改什么**：「生效配置」提示条（现状裸文字浮空）与「未加载」警示面板（现状有盒）统一为同一种提示条容器：发丝盒＋8px 圆角＋padding 8px 10px＋**8% 同色淡底**（sky 版／amber 版）＋前置状态签＋文字。
- **为什么显得设计过**：两类系统消息一种裸一种有盒，是典型「拼装感」；统一容器＋淡底色后立刻读作「系统消息」，并与数据行分化（无淡底＝数据行，淡底＝系统消息）。淡底用家族已在 chip 底色／光环上使用的 color-mix 手法。
- **CSS 方向**：
  ```css
  .note{display:flex;gap:8px;align-items:center;border:1px solid var(--radar-border);
    border-radius:8px;padding:8px 10px;background:color-mix(in srgb,var(--radar-sky) 8%,transparent)}
  .note.warn{background:color-mix(in srgb,var(--radar-amber) 8%,transparent)}
  ```
- **复核**：text2/text3 压 8% 淡底 ≥4.5:1（双主题各测一次）。

#### 8. 「状态＝点」语言全页统一（含替换「●」字符）

- **改什么**：连接反馈（成功绿／失败红）与动作栏保存状态前置一个 6px 伪元素点；动作栏现有的「●」字符（基线差、尺寸随字号）改用同手法。点 `background:currentColor` 自动与文字同色，`aria-hidden`。
- **为什么显得设计过**：状态点是家族既有语言，但目前只用在行状态位；反馈行、动作栏、错误文案都没有点——把「状态＝点」统一到全页，点语言成为本页签名，同时修掉「●」字符的基线与尺寸问题。
- **CSS 方向**：
  ```css
  .fb-ok::before,.fb-fail::before,.st::before{content:"";display:inline-block;width:6px;height:6px;
    border-radius:50%;background:currentColor;margin-right:6px;flex:none}
  ```
  「未保存更改」的「●」字符删除，改由 `.st-amber::before` 承担。点不承载信息，aria-live 文本不变。

#### 9. 未保存时保存按钮的「注意力光环」

- **改什么**：动作栏为「未保存更改」时，保存按钮加 `box-shadow:0 0 0 3px color-mix(in srgb,var(--radar-amber) 30%,transparent)`；保存成功／重置后移除。
- **为什么显得设计过**：现状 dirty 信号只有左侧小 amber 点＋文字，对主操作的牵引弱；注意力光环与 `.radar-pinned` 光环（`0 0 0 2px color-mix(pin 30%)`）同手法——家族手法用在新位置。不加色块不改底色，注意力被精确引向「下一步该做什么」。
- **CSS 方向**：`.btn.primary.attn{box-shadow:0 0 0 3px color-mix(in srgb,var(--radar-amber) 30%,transparent)}`，JS 随状态增删 class。
- **复核**：光环为装饰，无对比度硬性要求。

#### 10. 错误行的行级红描边

- **改什么**：行内有校验错误时，行面板 `border-color:color-mix(in srgb,var(--radar-red) 50%,var(--radar-border))`（或 30% 光环）；输入框红边框（已有）保留。
- **为什么显得设计过**：错误可达性现状靠「读到红字」，多行时要逐行扫；行级红描边让问题行远距离可辨。与第 3 条 sky 光环构成完整的状态光环语言——**亮着＝sky，出错＝red，容器承载状态**。
- **CSS 方向**：`.srow.has-error{border-color:color-mix(in srgb,var(--radar-red) 50%,var(--radar-border))}`
- **复核**：50% red 描边 ≥3:1（图形），落码复测。

#### 11. 密钥 hint 态改「虚线只读签」而非带值输入框

- **改什么**：qwen4 行的「已配置 ·••••4c1d」从带值输入框改为只读 hint 盒：与输入框同高 28px、**虚线发丝边框**（1px dashed var(--radar-border)）、layer-2 底、text3 文字、圆角 6px；「显示」按钮保持禁用态。
- **为什么显得设计过**：「可编辑」与「只读」的区分应在容器质感——实线描边＝可编辑，虚线／凹陷＝只读——而不是有没有值。现状 hint 用实线输入框，看起来像可改的值，用户会想去编辑它。这是精密仪器的封印标签语言；虚线边框是对家族描边语言的最小扩展。
- **CSS 方向**：
  ```css
  .keyhint{height:28px;display:flex;align-items:center;padding:0 8px;
    border:1px dashed var(--radar-border);border-radius:6px;
    background:var(--radar-surface);color:var(--radar-text3);font-size:12px}
  ```

### 低优先级（精修）

#### 12. 按钮三态精修（悬停／按下／过渡）

- **改什么**：幽灵按钮加 active 态（`:active:not(:disabled){background:light-dark(#e4e4e7,rgba(255,255,255,.08))}`）；全部按钮加 `transition:background-color 120ms ease,border-color 120ms ease`；主按钮 active 比 hover 再深一档；「重置」按钮悬停也转 red（与删除一致），统一「破坏性动作」的悬停语言。
- **为什么显得设计过**：没有按下态的按钮是最典型的拼装感；120ms 色彩过渡＋按下加深是苹果／Linear 系的标准手法。卡内已有 `transition:width 300ms` 动效先例，不违「无入场动画依赖」（过渡≠入场）。重置转红悬停让「哪些是破坏性操作」一眼可辨。
- **复核**：主按钮 active 色压字 ≥4.5:1；重置红悬停只改文字色（底透明），沿用 red 令牌已实测的 6.57/5.04。

#### 13. 「跟随中」状态点呼吸（动效跨页继承）

- **改什么**：被跟随行的状态点加呼吸：`animation:radar-breathe 2s ease-in-out infinite`，`@keyframes radar-breathe{50%{opacity:.5}}`；`@media (prefers-reduced-motion:reduce){.dot-following{animation:none}}` 门控。
- **为什么显得设计过**：速览卡的生成中／读提示词态已用呼吸点（meta.breathe），设置页「跟随中」点继承呼吸＝插件的动效语言跨页面一致——静态页面多一个「活着的」细节，且恰好只给唯一活信号。
- **复核**：opacity .5 低谷时绿点压 #2c2c2e 约 2.8:1 临界——复测，不达标则低谷改 .65 或改用微缩放代替透明度。

#### 14. 轮询间隔数字框加「ms」单位后缀

- **改什么**：数字框外包一层 `.numwrap{position:relative}`，后缀「ms」绝对定位 right:8px、text3、pointer-events:none；输入框 padding-right 让位（约 30px）。
- **为什么显得设计过**：家族已有「数字＋单位拆分」语言（速览卡 16/700 数字＋12/500 灰单位，v2 §7.1）；「ms」上框是该语言在设置页的对应——单位从可编辑值中拆出，helper 不必再重复「毫秒」。强同族信号。
- **CSS 方向**：
  ```css
  .numwrap{position:relative}
  .numwrap .unit{position:absolute;right:8px;top:50%;transform:translateY(-50%);
    font-size:12px;color:var(--radar-text3);pointer-events:none}
  ```

#### 15. 显示组入盒＋栏间距降一档（间距层级）

- **改什么**：显示组两字段包进同源容器（发丝描边＋8px 圆角＋透明底＋padding 10px 12px，与 .srow 同）；组内两列 gap 从 16px 改为 **12px**。
- **为什么显得设计过**：现状服务器组有盒、显示组浮空，页面上下容器节奏不一；入盒后「所有内容住在发丝盒里」成立（与速览卡「整卡皆面板」语言一致）。栏间距（12px）比组间距（16px）小一档，恢复「组间＞栏间」的间距层级——同值间距是通用感的常见来源。
- **CSS 方向**：`.display-group{border:1px solid var(--radar-border);border-radius:8px;padding:10px 12px}` `.grid2{gap:12px}`

#### 16. 焦点环归位宿主令牌＋全页令牌映射

- **改什么**：① 焦点环统一 `outline:2px solid var(--dsw-focus-ring-color,var(--radar-sky));outline-offset:2px`，报废模拟稿本地 `--focus:light-dark(#1d4ed8,#7aa2f7)`（#7aa2f7 是 §2.3 已报废的旧主按钮紫蓝）。② 落码时把模拟稿本地令牌全部替换为宿主／家族令牌：--surface→--radar-card（layer-1）或 --radar-surface（layer-2，见第 5 条）；--border→--radar-border（border-l2）；--sky/green/red/amber/gray→--radar-*；--text1/2/3→--radar-text*。
- **为什么显得设计过**：同族不只是长得像，是色值出自同一张令牌表——宿主换主题，设置页跟着变，这是深层的「设计过的」（系统一致性）。紫蓝焦点环会让整页色调拉回旧通用感。
- **登记**：模拟稿的 --focus 值应同步修正；实现一律走宿主令牌。

---

## 四、确认不动项（这些已经是对的）

- 圆角梯度：容器 8px／控件 6px／签 999px／卡 10px——与卡家族同源 ✓
- chip 底色四对与卡 chip-read/idle/unload/gen 同源 ✓
- 反馈槽恒高 18px、4px 栅格、tabular-nums、「＋」全角加号、中文标签 ✓
- 主按钮 §2.3 色值（5.93/7.68 实测）✓；--radar-red §2.2 新令牌 ✓
- 状态签四态、分组结构、五个功能点 ✓（本清单全部不动这些）

---

## 五、落码复测清单（按规格 §6 方法逐项实测）

1. 8% 淡底提示条：text2/text3 压底 ≥4.5:1（双主题各测）
2. 行级光环（sky 45% 描边／red 50% 描边）：≥3:1（图形可辨）
3. 输入框 layer-2 底：text1 ≥4.5:1；占位符 text3 ≥4.5:1（深色临界，必测）
4. 呼吸点低谷（.5）：绿点压 #2c2c2e ≥3:1（不达标改 .65 或改缩放）
5. 主按钮 active 色压字 ≥4.5:1
6. 保存注意力光环 amber 30%：装饰，无对比度要求

---

*编制：UI 视觉验收设计师（agent-3）· 2026-12-14 · 只出清单不改 HTML · 落码由 UI 设计师执行*