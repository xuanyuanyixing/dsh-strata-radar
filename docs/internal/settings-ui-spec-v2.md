# Strata 雷达设置页规格 v2（美化整改登记）

- 版本：2.0
- 日期：2026-12-14
- 取代关系：在 `settings-ui-spec-v1.md` 之上登记变更；v1 与 `settings-ui-mockup-v1.html` 留档不删。
- 整改来源：`settings-ui-polish-review-v1.md`（16 条编号整改＋定调「安静的精密仪器操控面板」＋颜色预算表＋复测清单）。
- 裁决登记：**清单第 1 条页头标题 16px/700 批准采纳（家族锚点档，先例＝速览卡 v2 §2「16px/700 锚点」）；12px/600 备选作废。**
- 硬约束不变：已确认板块结构与五个功能点不动、不新增信息架构；状态签四态；WCAG AA；`light-dark()` 成对；零第三方库；中文标签。
- 配套模拟稿：`docs/internal/settings-ui-mockup-v2.html`（v1 留档）。

---

## A. 令牌与排版变更

### A.1 第 16 条落点：全页令牌映射（v1 模拟稿本地令牌 → 家族令牌）

| v1 本地令牌 | v2 家族令牌（client.js 实有） | 说明 |
|---|---|---|
| `--surface` | `--radar-surface`（＝`--dsw-alias-bg-layer-2`） | 输入框凹陷底（第 5 条） |
| （无） | `--radar-card`（＝`--dsw-alias-bg-layer-1`） | 槽位/舞台底 |
| `--border` | `--radar-border`（＝`--dsw-alias-border-l2`） | 发丝描边 |
| `--sky/green/red/amber/gray` | `--radar-sky/green/red/amber/gray` | 语义色 |
| `--text1/2/3` | `--radar-text/text2/text3` | 文字三级 |
| `--focus:light-dark(#1d4ed8,#7aa2f7)` | `var(--dsw-focus-ring-color, var(--radar-sky))` | 报废本地紫蓝环；宿主有环用宿主环，无环回落 sky |
| 签底色对 | 沿用 v1 四对（与卡 chip-read/idle/unload/gen 同源） | 不变 |

**宿主模拟层（仅模拟稿）**：模拟稿脱离 DSH 宿主运行，故在 `<html data-theme>` 上代宿主供给 `--dsw-alias-*` 变量表（layer-1/2、border-l2/l3、label-primary/secondary/tertiary），家族令牌经 `var(--dsw-…, 回退)` 链解析。**产品代码不写这一层**——落码时 `--radar-*` 直接进 client.js 作用域，宿主变量由 DSH 供给。

### A.2 新增令牌登记（v2 正式入家族）

```css
--radar-red: light-dark(#b42318, #f87171);   /* 校验错误、连接失败、保存失败、删除/重置悬停；仅设置页语义位，速览卡不引用 */
```

v1 §2.2 已预登记；v2 起随家族令牌表一并落码（client.js 设置页作用域）。除 `--radar-red` 外**无其他新增令牌**——16 条整改的全部彩色表达均由既有家族令牌＋`color-mix` 手法承载。

### A.3 排版变更（§2.4 变更登记）

| 元素 | v1 | v2 | 依据 |
|---|---|---|---|
| 页头标题 | 12px/600 | **16px/700** | 裁决批准；家族锚点档先例 |
| 其余全部字号 | — | 不变（12px 基线、签 12/600、helper 12/400） | 硬约束 |

### A.4 间距变更

| 项 | v1 | v2 |
|---|---|---|
| 页头下 | 无分隔 | 发丝分隔线＋padding-bottom 12px（页头—内容—动作栏三段式） |
| 显示组栏间距 | 16px | **12px**（恢复「组间 16＞栏间 12」层级；第 15 条） |
| 其余 | 不变 | 4px 栅格、反馈槽恒高 18px、控件 28px |

### A.5 颜色预算表（审查定调原表＋一处实测调整）

| 颜色 | 允许位置 |
|---|---|
| sky | 主按钮（动作）；跟随签＋被跟随行光环（状态）；生效配置提示条前置点（来源）；空态/页头扫掠扇形（身份） |
| green | 在线签＋在线点；连接成功反馈；保存成功消息 |
| red | 校验错误；连接失败；保存失败；错误行描边；删除／重置悬停 |
| amber | 未保存更改＋保存按钮注意力光环；未加载提示条前置点；轮询越界（非阻断） |
| 灰阶 | 其余一切 |

**调整登记**：审查第 7 条原写提示条「前置状态签」；复测（C-1）表明深色主题 sky 签文字压 8% 淡底仅 4.19:1 破 AA，故提示条前置标记改用 6px 状态点（图形件 ≥3:1 达标：sky 4.19、amber 5.63），正文统一 text3。预算表语义位不变，载体签→点。

---

## B. 十六条整改落点（v2 规格条目）

1. **页头锚点＋身份标记＋分隔线**：`.rs-head` 加发丝下分隔＋12px 底距；h1＝16px/700＋左置 18px 内联 SVG 身份标记（两圈发丝同心圆 `var(--radar-track)`＋sky 18% 扫掠扇形＋中心空心点，`aria-hidden`）。三段式仪器结构成立。
2. **空态插画化居中**：空态面板改居中构图（`align-items:center;text-align:center`），顶置 48px 雷达身份 SVG（同标记放大＋空心点呼应「未探测」），说明限宽 320px，主按钮保留。全页唯一允许「画」的位置。
3. **被跟随行 sky 光环**：`.srow.following{border-color:color-mix(in srgb,var(--radar-sky) 70%,var(--radar-border))}`，不加底色。混比 70% 为复测定稿（C-2：45% 仅 2.74:1 破 3:1）。光环为辅助表达，签仍承载信息。
4. **下拉自绘箭头**：`select{appearance:none;padding-right:28px}`＋`.selwrap::after` 双 1px 边旋转 45° 折角，描边 `var(--radar-text3)` 自动双主题；选项面板仍系统样式（原生极限，登记边界）。
5. **输入框凹陷化**：`.txt{background:var(--radar-surface)}`（layer-2），槽位底 layer-1，输入框沉一层。占位符 text3 复测达标（C-3），不提 text2。
6. **组标题结构件**：组标题行＝flex（h2 12/600＋计数徽标灰签（chip-unload 手法，显示可见行数，随状态联动）＋`flex:1` 发丝延伸线）；说明文字保留标题下方。
7. **提示条统一容器**：生效配置条与未加载警示条共用 `.note`＝发丝盒＋8px 圆角＋8px 10px 内距＋**8% 同色淡底**（sky/amber 版）＋前置 6px 状态点＋text3 正文（标记载体调整见 A.5）。
8. **状态点语言全页统一**：连接反馈（`.fb-ok/.fb-fail`）与动作栏保存状态（`.st`）前置 6px `::before` 点，`background:currentColor` 自动同色、`aria-hidden`；v1 动作栏「●」字符删除。点不承载信息，aria-live 文本不变。
9. **保存注意力光环**：dirty 时保存按钮 `box-shadow:0 0 0 3px color-mix(in srgb,var(--radar-amber) 30%,transparent)`（家族钉住光环同手法），保存/重置后移除；JS 随状态增删 `.attn`。装饰件，无对比度要求。
10. **错误行 red 描边**：行内有校验错误时 `.srow.has-error{border-color:color-mix(in srgb,var(--radar-red) 70%,var(--radar-border))}`；输入框红边框保留；校验联动行类名。混比 70% 为复测定稿（C-2：50% 深色 2.54:1 破 3:1）。与第 3 条构成「亮着＝sky、出错＝red」容器状态语言。
11. **密钥 hint 虚线只读签**：`.keyhint`＝28px 高、1px **dashed** 发丝边、layer-2 底、text3 文字、圆角 6px；「显示」按钮保持禁用。实线＝可编辑、虚线＝只读封印。
12. **按钮三态精修**：幽灵按钮 `:active` 底 `light-dark(#e4e4e7,rgba(255,255,255,.08))`；全按钮 120ms 背景/描边/文字色过渡；主按钮 active＝基色（比 hover 深一档，C-5 压字达标）；重置悬停转 red（与删除统一破坏性语言）。
13. **跟随点呼吸改微缩放**：`.dot-following` 呼吸＝`transform:scale(.75↔1)` 2s，**不用透明度低谷**（C-4：浅色 .5 低谷 1.98:1、.65 仅 2.50:1 均破 3:1；缩放不改色值、对比度恒 6.12/4.36）；`prefers-reduced-motion:reduce` 门控关动画。
14. **轮询 ms 单位后缀**：`.numwrap`＋绝对定位「ms」后缀（text3、pointer-events:none），输入框 padding-right 30px；helper 去重复「毫秒」。家族数字＋单位拆分语言的设置页对应。
15. **显示组入盒**：两字段包进 `.display-group`（与 `.srow` 同源容器：发丝描边＋8px 圆角＋透明底＋10px 12px 内距）；栏间距 12px。「所有内容住在发丝盒里」全页成立。
16. **焦点环归位＋令牌映射**：焦点环 `outline:2px solid var(--dsw-focus-ring-color,var(--radar-sky));outline-offset:2px`；A.1 映射表全量执行；宿主模拟层仅模拟稿使用（A.1 说明）。

---

## C. 落码复测实测表（规格 v1 §6 亮度法，双主题）

| # | 组合 | 深色 | 浅色 | 判定与处置 |
|---|---|---|---|---|
| 1 | 8% 淡底提示条正文 text3 | 4.69（sky 底）／4.72（amber 底） | 4.65／4.68 | AA ✓；**text2 压底 4.19／4.21 破 AA，正文统一 text3** |
| 1b | 提示条前置标记 | sky 点 4.19／amber 点 5.63（图形 ≥3:1） | 同左系 ✓ | 标记载体签→点（A.5 调整） |
| 2 | 行级光环描边 sky 70% | 4.18 | 3.90 | ≥3:1 ✓（45% 版 2.74 作废） |
| 2b | 行级光环描边 red 70% | 3.38 | 4.52 | ≥3:1 ✓（50% 版深色 2.54 作废） |
| 3 | 输入框 layer-2 底 text1 | 12.25 | 15.01 | AA ✓ |
| 3b | 占位符 text3 压 layer-2 | 4.99 | 4.76 | AA ✓；审查「约 4.6 临界」估计偏保守，实测通过，**保留 text3 不提 text2** |
| 4 | 呼吸点透明度低谷 .5 | 2.92 | 1.98 | 破 3:1；.65＝3.94／2.50 浅色仍破；.85 浅色 3.41 但低谷过浅近不可见 → **改微缩放，色值不变恒 6.12／4.36 ✓** |
| 5 | 主按钮 active（＝基色）压字 | 7.68 | 5.93 | AA ✓（hover 浅一档 8.69／7.56 亦 ✓） |
| 6 | 保存注意力光环 amber 30% | — | — | 装饰件，无对比度要求 |

---

## D. 确认不动项

板块结构（页头/服务器组/显示组/动作栏）、五个功能点（生效值可编辑、测试反馈、校验、密钥显隐、在线/跟随标记）、状态签四态、反馈槽恒高 18px、4px 栅格、tabular-nums、「＋」全角加号、中文标签、圆角梯度（容器 8/控件 6/签 999/卡 10）、chip 四对底色、主按钮 §2.3 色值、保存热生效链路——全部维持 v1。

---

## E. 落码注记增量

1. 令牌映射照 A.1 执行；`--radar-red` 进 client.js 设置页作用域；宿主模拟层**不进产品代码**。
2. 光环混比常量：sky/red 均 70%＋hairline 30%；不得回退 45/50。
3. 呼吸＝scale 关键帧＋reduced-motion 门控；不得改回透明度。
4. 提示条前置＝6px 点（currentColor），正文 text3；不得用签。
5. 计数徽标＝可见数据行面板数，随状态联动（空态/缺失态归 0）。
6. 回归：hook 数模拟测试需覆盖新增状态 hook（照 v0.1.25 早退规则：新 hook 全放早退之前）。

---

*编制：UI 设计师 · 2026-12-14 · v2.0 · 对比度为本机亮度法实测 · 配套模拟稿 settings-ui-mockup-v2.html*

---

## F. 裁决与登记增量（代码验收后，2026-12-14）

来源：agent-3 代码对规格验收清单（1 高 3 中 6 低）。宿主侧三条由主理人修（index.js），客户端六条派前端开发者（agent-4）。

1. **封印密钥解锁（低#5 裁决）**：点击虚线 `.keyhint` 解锁为可编辑密钥输入框；value 空＝保留 null 哨兵（原值不动），输入＝替换；解锁入口 cursor:pointer＋title。
2. **probe 契约登记（低#6）**：`/strata/radar/probe` 返回 `{ok, ms, error}`（客户端读 `result.ok`；v1 §8.3 的 `{alive,…}` 命名以本登记作废）；probe 按 url 查到已配置密钥时补 Bearer，与 `/strata/radar` 探活同口径。
3. **测试失败后的跟随签（低#10）**：覆写为 false 后该行只余离线签（跟随签与呼吸点移除），合 v1 §3.2「跟随中且在线」以在线为前提；模拟稿 v2 对应行为演示简化，以产品为准。
4. **无密钥服务器显示（中#2b）**：keyHint 为 null 时封印签显「未配置」、显示按钮禁用；keySet 语义以 keyHint 判空实现，宿主不新增字段。
5. **密钥复用限制登记（高#1）**：宿主 resolveServers 对 null 哨兵按名复用进程内最近一次所见密钥（keyCache）；**应用重启后若补丁已持 null 哨兵，该密钥需重填**——此为本方案契约限制而非缺陷；将来要根治须把客户端保存改逐字段 ops、不碰未改的 apiKey 路径。
6. **命名空间登记（保存被拒根因，2026-12-14 实测）**：`configForms.get()` 的命名空间键是 Loader 的 **patch id**（`strata-radar`，见 bundle 自带 cordis.patch.yml 的 id），**不是包名**；传包名拿到的是 unavailable 空壳（status=unavailable、value=undefined、mutate 恒 false，表现为「保存被拒：版本冲突」与快照恒空）。客户端现先试 `strata-radar`、包名留作回退；实测 ready＋mutate=true＋revision 递增。连带修复：probe 路由的 resolveServers 须以 readConfigField 解 volatile 引用（否则 config.servers 读空、Bearer 永不带）。