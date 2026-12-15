/**
 * Client half of the Strata Radar bundle.
 *
 * A pill next to the message composer: the state dot and the one number that
 * matters right now. On hover — or pinned with a click — a quick-view card
 * carries the speeds (official-monitor layout: big figures, min/max lines,
 * one shared chart), the expert load and the last request. Numbers are
 * copyable while the card is pinned; Escape closes it.
 *
 * Design sources: docs/internal/visual-design-spec-v2.md (v3.5)
 * and the Strata official monitor (terminal/serve/web/app.js spark(), tokens.css).
 */
window.__ModuleLoader__.load({
    id: 'dsh-strata-radar',
    factory(require) {
        const React = require('react');
        const h = React.createElement;
        const { useEffect, useLayoutEffect, useRef, useState } = React;

        const POLL_MS = 1000;
        const HOVER_IN_MS = 150;
        const HOVER_OUT_MS = 300;
        const STYLE_ID = 'dsh-strata-radar-style';

        /** Scoped styles, injected once. Surfaces follow DSH theme variables; the state and channel colors are local light-dark() pairs. */
        const CSS = `
.radar-root{position:relative;display:inline-flex;align-items:center;gap:6px;font-size:12px;line-height:1.3;white-space:nowrap;font-variant-numeric:tabular-nums;--radar-amber:light-dark(#b45309,#f59e0b);--radar-sky:light-dark(#0369a1,#38bdf8);--radar-green:light-dark(#0c8a60,#34d399);--radar-gray:light-dark(#6b7280,#a1a1aa);--radar-gray-text:light-dark(#4b5563,#c9c9d1);--radar-track:light-dark(#d4d4d8,#3f3f46);--radar-surface:var(--dsw-alias-bg-layer-2,#323234);--radar-card:var(--dsw-alias-bg-layer-1,#2c2c2e);--radar-border:var(--dsw-alias-border-l2,#3a3a3c);--radar-text:var(--dsw-alias-label-primary,#f9fafb);--radar-text2:var(--dsw-alias-label-secondary,#98989d);--radar-text3:var(--dsw-alias-label-tertiary,#a1a1aa)}
.radar-pill{display:inline-flex;align-items:center;gap:6px;padding:2px 10px;border-radius:999px;background:var(--radar-surface);border:1px solid var(--radar-border);color:var(--radar-text);cursor:pointer;user-select:none}
.radar-pill:hover{border-color:var(--dsw-alias-border-l3,#6e6e73)}
.radar-pill:focus-visible{outline:2px solid var(--dsw-focus-ring-color,#7aa2f7);outline-offset:2px}
.radar-pinned{border-color:var(--radar-pin,#f59e0b);box-shadow:0 0 0 2px color-mix(in srgb,var(--radar-pin,#f59e0b) 30%,transparent)}
.radar-dot{width:8px;height:8px;border-radius:50%;flex:none}
.radar-dot-hollow{background:transparent!important;border:1.5px solid var(--radar-gray)}
.radar-breathe{animation:radar-breathe 2.4s ease-in-out infinite}
@keyframes radar-breathe{0%,100%{opacity:1}50%{opacity:.55}}
.radar-card{box-sizing:border-box;position:fixed;z-index:100;width:480px;max-width:calc(100vw - 32px);background:var(--radar-card);border:1px solid var(--radar-border);border-radius:10px;box-shadow:var(--dsw-elevation-panel,0 10px 28px rgba(0,0,0,.35));padding:12px 14px;color:var(--radar-text);font-size:12px;line-height:1.5;text-align:left;white-space:normal;user-select:none;animation:radar-in 120ms ease-out}
@keyframes radar-in{from{opacity:0;transform:translateY(2px)}to{opacity:1;transform:none}}
.radar-head{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;cursor:grab}
.radar-head:active{cursor:grabbing}
.radar-chip{font-size:12px;font-weight:600;padding:1px 8px;border-radius:999px;white-space:nowrap}
.radar-chip-gen{background:light-dark(#fdf0d5,rgba(245,158,11,.16));color:light-dark(#92400e,#f59e0b)}
.radar-chip-read{background:light-dark(#e0f2fe,rgba(56,189,248,.16));color:var(--radar-sky)}
.radar-chip-idle{background:light-dark(#dcfce7,rgba(34,197,94,.16));color:light-dark(#166534,#22c55e)}
.radar-chip-unload{background:light-dark(#f3f4f6,rgba(161,161,170,.16));color:var(--radar-gray-text)}
.radar-model-line{margin:0 0 8px;font-size:12px;font-weight:600;overflow-wrap:anywhere}
.radar-port{font-size:12px;color:var(--radar-text3);margin-left:auto;white-space:nowrap}
.radar-speeds{display:flex;justify-content:space-between;gap:4px;margin:8px 0 0}
/* 两列各占精确半宽：大数字不随内容宽度漂移，左缘落双栏栅格（家族左对齐不变） */
.radar-speed-col{flex:1 1 0;display:flex;flex-direction:column;gap:4px;min-width:0}
.radar-speed-right{text-align:right}
.radar-speed-value{font-size:36px;font-weight:800;line-height:1;letter-spacing:-.01em;font-variant-numeric:tabular-nums}
.radar-speed-value small{font-size:13px;font-weight:500;color:var(--radar-text3);margin-left:4px}
.radar-speed-sub{font-size:12px;color:var(--radar-text3);font-variant-numeric:tabular-nums}
.radar-speed-range{font-size:11px;color:var(--radar-text3);font-variant-numeric:tabular-nums;margin-top:0}
.radar-dim .radar-speed-value{color:var(--radar-text2)}
.radar-chart{width:100%;height:32px;display:block;margin:8px 0 4px}
.radar-chart-dec{color:var(--radar-amber)}
.radar-chart-pre{color:light-dark(#0ea5e9,#38bdf8)}
.radar-chart-note{font-size:12px;color:var(--radar-text3)}
.radar-note-flex{display:flex;align-items:center;flex-wrap:wrap;row-gap:2px}
.radar-note-dec{color:var(--radar-amber);display:inline-flex;align-items:center}
.radar-note-pre{color:light-dark(#0ea5e9,#38bdf8);display:inline-flex;align-items:center}
.radar-note-flex svg{vertical-align:middle}
.radar-progress{margin:8px 0}
.radar-progress-title{font-size:12px;color:var(--radar-text2);margin-bottom:4px;font-variant-numeric:tabular-nums}
.radar-progress-track{height:6px;border-radius:3px;background:var(--radar-track);overflow:hidden}
.radar-progress-fill{height:100%;border-radius:3px;background:var(--radar-sky);transition:width 300ms ease}
.radar-sep{border-top:1px solid var(--radar-border);margin-top:10px;padding-top:8px}
.radar-sub{font-size:12px;color:var(--radar-text3);margin:2px 0;font-variant-numeric:tabular-nums}
.radar-exp-title{font-size:12px;color:var(--radar-text3);margin:2px 0 6px}
.radar-exp-layer{display:flex;align-items:baseline;gap:8px;margin:2px 0}
.radar-exp-name{font-size:12px;color:var(--radar-text3);min-width:34px;flex:none}
.radar-exp-track{width:48px;height:5px;border-radius:3px;background:var(--radar-track);overflow:hidden;flex:none}
.radar-exp-fill{display:block;height:100%;border-radius:3px;background:var(--radar-sky)}
.radar-exp-pct{font-size:16px;font-weight:700;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.radar-exp-detail{font-size:12px;color:var(--radar-text3);margin:2px 0 4px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.radar-exp-flow{font-size:12px;color:var(--radar-text3);margin:4px 0 2px 0;overflow-wrap:anywhere}
.radar-exp-flow-main{color:var(--radar-sky)}
/* 流向行语义段：整段不断字，换行只落在段与段之间（杜绝孤字单字）；复位继承来的 overflow-wrap:anywhere，防 nowrap 段内部照样断 */
.radar-flow-seg{white-space:nowrap;overflow-wrap:normal}
.radar-cols{display:grid;grid-template-columns:minmax(0,56fr) minmax(0,44fr);gap:12px;align-items:stretch}
.radar-col-left{min-width:0;display:flex;flex-direction:column;justify-content:space-between}
.radar-col-right{min-width:0;display:flex;flex-direction:column;gap:8px}
/* 右栏两卡均分栏高（等高并列仪表），栏底＝左栏底；两卡曲线 margin-top:auto 贴卡底并 flex 吸收空档：preserveAspectRatio='none'＋non-scaling-stroke 竖拉伸线宽不变、振幅变大，读作有意；卡内其余内容（标签/大数/子行）不重排 */
.radar-col-right>.radar-panel{flex:1 1 0;min-height:min-content}
.radar-col-right>.radar-panel .radar-mini-chart{margin-top:auto;flex:1 1 0;min-height:16px}
.radar-panel{border:1px solid var(--radar-border);border-radius:8px;padding:8px 10px;background:transparent}
.radar-mini-label{font-size:12px;color:var(--radar-text3)}
.radar-mini-value{font-size:16px;font-weight:700;line-height:1.25;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.radar-mini-unit{font-size:12px;font-weight:500;color:var(--radar-text3);margin-left:3px}
.radar-mini-sub{font-size:12px;color:var(--radar-text3);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.radar-mini-chart{width:100%;height:16px;display:block;margin-top:4px;color:var(--radar-sky);min-width:0}
.radar-mini-inner{display:flex;flex-direction:column;gap:2px}
.radar-foot{font-size:12px;color:var(--radar-text3);font-variant-numeric:tabular-nums}
/* 260 紧凑档默认手设值（规格 v3.3 §21.4）；320/240 等比档；full＝基线值 */
.radar-tier-260 .radar-card{width:260px;padding:6px 8px;border-radius:6px}
.radar-tier-260 .radar-head{margin-bottom:4px}
.radar-tier-260 .radar-chip{font-size:8px;font-weight:600;padding:1px 6px}
.radar-tier-260 .radar-port{font-size:8px}
.radar-tier-260 .radar-model-line{margin:0 0 3px;font-size:8px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;overflow-wrap:normal}
.radar-tier-260 .radar-speed-value{font-size:24px}
.radar-tier-260 .radar-speed-value small{font-size:10px;font-weight:500;margin-left:3px}
.radar-tier-260 .radar-speed-sub{font-size:8px;margin:2px 0 2px}
.radar-tier-260 .radar-speed-range{font-size:7px}
.radar-tier-260 .radar-chart{height:16px;margin:2px 0 2px}
.radar-tier-260 .radar-chart-note{font-size:8px}
.radar-tier-260 .radar-sep{margin-top:4px;padding-top:4px}
.radar-tier-260 .radar-cols{gap:6.5px}
.radar-tier-260 .radar-panel{padding:4px 5px;border-radius:5px}
.radar-tier-260 .radar-exp-title{font-size:9px;margin:0 0 2px}
.radar-tier-260 .radar-exp-layer{margin:1px 0}
.radar-tier-260 .radar-exp-name{font-size:9px;min-width:24px}
.radar-tier-260 .radar-exp-track{width:40px;height:3.5px}
.radar-tier-260 .radar-exp-pct{font-size:12px;font-weight:700}
.radar-tier-260 .radar-exp-nums{font-size:9px;margin:1px 0 3px}
.radar-tier-260 .radar-exp-detail{font-size:9px;margin:1px 0 3px}
.radar-tier-260 .radar-exp-flow{font-size:9px;margin:2px 0}
.radar-tier-260 .radar-col-right{gap:4px}
.radar-tier-260 .radar-mini-inner{gap:1px}
.radar-tier-260 .radar-mini-label{font-size:9px}
.radar-tier-260 .radar-mini-value{font-size:12px;font-weight:700}
.radar-tier-260 .radar-mini-unit{font-size:9px;font-weight:500;margin-left:2px}
.radar-tier-260 .radar-mini-sub{font-size:9px}
.radar-tier-260 .radar-mini-chart{height:8px}
.radar-tier-260 .radar-col-right>.radar-panel .radar-mini-chart{min-height:8px}
.radar-tier-260 .radar-foot{font-size:8px;margin:4px 0 0;padding-top:4px}
/* 320/240 等比档豁免：zoom 缩放会加粗描边，两卡曲线不做竖拉伸、回到自然高度（margin-top:auto 仍贴卡底；卡片均分不受影响） */
.radar-tier-320 .radar-col-right>.radar-panel .radar-mini-chart{flex:0 0 auto;min-height:0}
.radar-tier-240 .radar-col-right>.radar-panel .radar-mini-chart{flex:0 0 auto;min-height:0}
.radar-tier-320 .radar-card{zoom:0.667}
.radar-tier-240 .radar-card{zoom:0.5}
/* ―― 设置页（规格 v2）：设置页挂在 .radar-root 之外，根节点自带家族令牌表，并新增 --radar-red（规格 A.2，仅设置页语义位）―― */
.radar-settings{display:flex;flex-direction:column;gap:16px;font-size:12px;line-height:1.5;color:var(--radar-text);font-variant-numeric:tabular-nums;--radar-amber:light-dark(#b45309,#f59e0b);--radar-sky:light-dark(#0369a1,#38bdf8);--radar-green:light-dark(#0c8a60,#34d399);--radar-gray:light-dark(#6b7280,#a1a1aa);--radar-gray-text:light-dark(#4b5563,#c9c9d1);--radar-track:light-dark(#d4d4d8,#3f3f46);--radar-red:light-dark(#b42318,#f87171);--radar-surface:var(--dsw-alias-bg-layer-2,#323234);--radar-card:var(--dsw-alias-bg-layer-1,#2c2c2e);--radar-border:var(--dsw-alias-border-l2,#3a3a3c);--radar-text:var(--dsw-alias-label-primary,#f9fafb);--radar-text2:var(--dsw-alias-label-secondary,#98989d);--radar-text3:var(--dsw-alias-label-tertiary,#a1a1aa)}
.radar-settings,.radar-settings *,.radar-settings *::before,.radar-settings *::after{box-sizing:border-box}
.radar-settings button{font:inherit}
/* 第 1 条：页头锚点＋身份标记＋发丝分隔线（三段式仪器结构） */
.radar-settings .rs-head{border-bottom:1px solid var(--radar-border);padding-bottom:12px}
.radar-settings .rs-head h1{display:flex;align-items:center;gap:8px;margin:0;font-size:16px;font-weight:700}
.radar-settings .rs-head .mark{width:18px;height:18px;flex:none}
.radar-settings .rs-head p{margin:4px 0 0;font-size:12px;color:var(--radar-text2)}
/* 第 6 条：组标题＋计数徽标＋延伸发丝线 */
.radar-settings .group-head{display:flex;align-items:center;gap:8px}
.radar-settings .group-head h2{margin:0;font-size:12px;font-weight:600}
.radar-settings .group-head .rule{flex:1;border-top:1px solid var(--radar-border);margin-left:4px}
.radar-settings .group-desc{margin:4px 0 8px;font-size:12px;color:var(--radar-text3)}
/* 第 7 条：提示条统一容器（发丝盒＋8% 同色淡底＋前置状态点）；第 8 条：状态点语言；正文 text3（复测 C-1） */
.radar-settings .note{display:flex;gap:8px;align-items:center;border:1px solid var(--radar-border);border-radius:8px;padding:8px 10px;background:color-mix(in srgb,var(--radar-sky) 8%,transparent);margin-bottom:8px}
.radar-settings .note.warn{background:color-mix(in srgb,var(--radar-amber) 8%,transparent)}
.radar-settings .note-text{font-size:12px;color:var(--radar-text3)}
.radar-settings .dotmark{width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}
.radar-settings .note-sky{color:var(--radar-sky)}
.radar-settings .note-amber{color:var(--radar-amber)}
/* 数据行面板：容器语言与速览卡 .radar-panel 同源 */
.radar-settings .srow{border:1px solid var(--radar-border);border-radius:8px;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
.radar-settings .srow+.srow{margin-top:8px}
/* 第 3 条／第 10 条：被跟随行 sky 光环、错误行 red 描边；混比 70%＝规格 v2 复测定稿值（4.18/3.90 与 3.38/4.52，均 ≥3:1），不得回退 45/50 */
.radar-settings .srow.following{border-color:color-mix(in srgb,var(--radar-sky) 70%,var(--radar-border))}
.radar-settings .srow.has-error{border-color:color-mix(in srgb,var(--radar-red) 70%,var(--radar-border))}
.radar-settings .line1{display:grid;grid-template-columns:168px 150px 1fr 1fr auto;gap:8px;align-items:start}
.radar-settings .status{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding-top:5px}
.radar-settings .dot{width:8px;height:8px;border-radius:50%;flex:none}
.radar-settings .dot-green{background:var(--radar-green)}
.radar-settings .dot-gray{background:var(--radar-gray)}
.radar-settings .dot-hollow{background:transparent;border:1.5px solid var(--radar-gray)}
/* 第 13 条：跟随点呼吸＝微缩放（不用透明度低谷：浅色 .5 低谷仅 1.98:1；缩放不改色值、对比度恒定 6.12/4.36）＋reduced-motion 门控 */
.radar-settings .dot-following{animation:radar-breathe-scale 2s ease-in-out infinite}
@keyframes radar-breathe-scale{0%,100%{transform:scale(1)}50%{transform:scale(.75)}}
@media (prefers-reduced-motion:reduce){.radar-settings .dot-following{animation:none}}
.radar-settings .chip{font-size:12px;font-weight:600;padding:1px 8px;border-radius:999px;white-space:nowrap}
.radar-settings .chip-sky{background:light-dark(#e0f2fe,rgba(56,189,248,.16));color:var(--radar-sky)}
.radar-settings .chip-green{background:light-dark(#dcfce7,rgba(34,197,94,.16));color:light-dark(#166534,#22c55e)}
.radar-settings .chip-gray{background:light-dark(#f3f4f6,rgba(161,161,170,.16));color:var(--radar-gray-text)}
.radar-settings .field{display:flex;flex-direction:column;gap:4px;min-width:0}
/* 第 5 条：输入框凹陷化＝layer-2 底（比槽位 layer-1 沉一层）；占位符 text3 复测达标（C-3）；第 16 条：焦点环归位宿主令牌 */
.radar-settings .txt{height:28px;width:100%;padding:4px 8px;border:1px solid var(--radar-border);border-radius:6px;background:var(--radar-surface);color:var(--radar-text);font:inherit;font-size:12px}
.radar-settings .txt::placeholder{color:var(--radar-text3)}
.radar-settings .txt.invalid{border-color:var(--radar-red)}
.radar-settings .txt:focus-visible,.radar-settings .btn:focus-visible,.radar-settings .keyhint:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--radar-sky));outline-offset:2px}
.radar-settings .err{display:none;font-size:12px;color:var(--radar-red)}
.radar-settings .err.show{display:block}
.radar-settings .keywrap{display:flex;gap:4px;align-items:center}
.radar-settings .keywrap .txt{flex:1;min-width:0}
/* 第 11 条：密钥 hint＝虚线只读签（实线＝可编辑，虚线＝只读封印）；可点击解锁编辑（验收⑤），解锁前显示按钮保持禁用 */
.radar-settings .keyhint{height:28px;flex:1;display:flex;align-items:center;padding:0 8px;border:1px dashed var(--radar-border);border-radius:6px;background:var(--radar-surface);color:var(--radar-text3);font-size:12px;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;cursor:pointer}
.radar-settings .keyhint:hover{border-color:var(--radar-gray)}
/* 第 8 条：反馈槽恒高 18px＋前置 6px 点（currentColor 自动同色）；点由 .has 类控制（有结果才加），消除 :empty 游离点隐患 */
.radar-settings .line2{display:flex;gap:8px;align-items:center}
.radar-settings .fb{display:flex;align-items:center;gap:6px;min-height:18px;font-size:12px}
.radar-settings .fb.has::before{content:"";display:inline-block;width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}
.radar-settings .fb-ok{color:var(--radar-green)}
.radar-settings .fb-fail{color:var(--radar-red)}
.radar-settings .fb-testing{color:var(--radar-text3)}
/* 第 12 条：按钮三态＋120ms 过渡；重置与删除同属破坏性＝悬停转红 */
.radar-settings .btn{height:28px;padding:0 12px;border:1px solid var(--radar-border);border-radius:6px;background:transparent;color:var(--radar-text);cursor:pointer;font-size:12px;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.radar-settings .btn:hover:not(:disabled){border-color:var(--radar-gray);background:light-dark(#f4f4f5,rgba(255,255,255,.04))}
.radar-settings .btn:active:not(:disabled){background:light-dark(#e4e4e7,rgba(255,255,255,.08))}
.radar-settings .btn.danger-hover:hover:not(:disabled){color:var(--radar-red);border-color:var(--radar-red);background:transparent}
.radar-settings .btn.primary{background:var(--radar-sky);border-color:transparent;color:light-dark(#ffffff,#06222f)}
.radar-settings .btn.primary:hover:not(:disabled){background:light-dark(#075985,#5cc8fa)}
.radar-settings .btn.primary:active:not(:disabled){background:var(--radar-sky)}
.radar-settings .btn:disabled{opacity:.6;cursor:not-allowed}
/* 第 9 条：未保存时保存按钮注意力光环（家族钉住光环同手法）；装饰件，无对比度要求 */
.radar-settings .btn.primary.attn{box-shadow:0 0 0 3px color-mix(in srgb,var(--radar-amber) 30%,transparent)}
/* 第 2 条：空态＝居中构图＋48px 雷达身份插画（全页唯一允许「画」的位置） */
.radar-settings .empty{padding:24px 16px;gap:8px;align-items:center;text-align:center}
.radar-settings .empty .mark-lg{width:48px;height:48px}
.radar-settings .empty-title{font-weight:600}
.radar-settings .empty-desc{margin:0;font-size:12px;color:var(--radar-text2);max-width:320px}
.radar-settings .add-line{margin-top:8px}
/* 第 15 条：显示组入盒＋栏间距 12px（组间 16＞栏间 12 恢复间距层级） */
.radar-settings .display-group{border:1px solid var(--radar-border);border-radius:8px;padding:10px 12px}
.radar-settings .grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.radar-settings .flabel{font-size:12px;font-weight:500;color:var(--radar-text2)}
.radar-settings .helper{font-size:12px;color:var(--radar-text3)}
/* 验收③：轮询越界的非阻断 amber 提示（保存时夹回，不禁用按钮） */
.radar-settings .helper.warn{color:var(--radar-amber)}
/* 第 4 条：下拉自绘箭头（双 1px 边旋转 45° 折角，描边 text3 自动双主题；选项面板仍系统样式） */
.radar-settings .selwrap{position:relative;display:block}
.radar-settings .selwrap select{appearance:none;padding-right:28px}
.radar-settings .selwrap::after{content:"";position:absolute;right:12px;top:50%;width:5px;height:5px;border-right:1px solid var(--radar-text3);border-bottom:1px solid var(--radar-text3);transform:translateY(-70%) rotate(45deg);pointer-events:none}
/* 第 14 条：数字框 ms 单位后缀（家族数字＋单位拆分语言） */
.radar-settings .numwrap{position:relative;display:block}
.radar-settings .numwrap .txt{padding-right:30px}
.radar-settings .numwrap .unit{position:absolute;right:8px;top:50%;transform:translateY(-50%);font-size:12px;color:var(--radar-text3);pointer-events:none}
/* 动作栏：上发丝分隔；保存状态前置 6px 点（第 8 条） */
.radar-settings .bar{display:flex;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid var(--radar-border);padding-top:12px}
.radar-settings .bar-status{display:flex;gap:12px;align-items:center;font-size:12px}
.radar-settings .st{display:flex;align-items:center;gap:6px}
.radar-settings .st::before{content:"";display:inline-block;width:6px;height:6px;border-radius:50%;background:currentColor;flex:none}
.radar-settings .st-green{color:var(--radar-green)}
.radar-settings .st-red{color:var(--radar-red)}
.radar-settings .st-amber{color:var(--radar-amber)}
.radar-settings .st-gray{color:var(--radar-text3)}
.radar-settings .bar-actions{display:flex;gap:8px}
.radar-note{font-size:12px;color:var(--radar-text2);margin:2px 0 6px}
.radar-empty{font-size:12px;color:var(--radar-text2);padding:8px 0}
.radar-copy{cursor:copy;border-radius:3px;padding:0 1px}
.radar-flash{background:color-mix(in srgb,var(--radar-amber) 22%,transparent)}
.radar-server-btn{font:inherit;font-size:12px;line-height:1.2;color:inherit;background:transparent;border:1px solid var(--radar-border);border-radius:4px;padding:0 5px;cursor:pointer;opacity:.85}
.radar-server-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08));opacity:1}
.radar-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media (prefers-reduced-motion:reduce){.radar-breathe{animation:none}.radar-card{animation:none}.radar-progress-fill{transition:none}}
`;

        const pinKey = (sessionId) => sessionId ? `dsh-strata-radar.pin.${sessionId}` : 'dsh-strata-radar.pin';
        const serverKey = (sessionId) => sessionId ? `dsh-strata-radar.server.${sessionId}` : 'dsh-strata-radar.server';
        const dragKey = 'dsh-strata-radar.drag';

        /** The five display states; the host's `offline` answers as 未检测到 like `undetected`. */
        const STATE = {
            generating: { word: '生成中', dot: 'var(--radar-amber)', chip: 'radar-chip-gen', breathe: true },
            reading: { word: '读提示词', dot: 'var(--radar-sky)', chip: 'radar-chip-read', breathe: true },
            idle: { word: '空闲', dot: 'var(--radar-green)', chip: 'radar-chip-idle', breathe: false },
            unloaded: { word: '已卸载', dot: 'var(--radar-gray)', chip: 'radar-chip-unload', breathe: false },
            undetected: { word: '未检测到', dot: 'var(--radar-gray)', chip: 'radar-chip-unload', breathe: false, hollow: true },
        };

        function isNil(value) { return value === null || value === undefined; }
        function fmtInt(value) { return isNil(value) ? '—' : Math.round(value).toLocaleString('en-US'); }
        function fmtSpeed(value) { return isNil(value) ? '—' : value.toFixed(1); }
        function fmtSec(value) { return isNil(value) ? '—' : `${value.toFixed(1)} 秒`; }
        function fmtGiB(mib) { return isNil(mib) ? '—' : `${(mib / 1024).toFixed(1)} GB`; }
        function fmtPct(part, whole) { return isNil(part) || isNil(whole) || !whole ? '—' : `${Math.round((part / whole) * 100)}%`; }
        function shortUrl(url) { return String(url ?? '').replace(/^https?:\/\//, ''); }

        /** The official monitor's spark geometry: nulls become zeros, each series auto-scales, area closes to the baseline. */
        function sparkPaths(values) {
            const list = (values || []).map((x) => (isNil(x) ? 0 : x));
            if (list.length < 2)
                return { line: '', area: '' };
            const top = Math.max(1, ...list);
            const pts = list.map((x, i) => [(i / (list.length - 1)) * 100, 30 - (x / top) * 26]);
            const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(2)},${p[1].toFixed(2)}`).join('');
            return { line, area: `${line}L100,32L0,32Z` };
        }

        /** Min/max over the server's kept request window, in the official monitor's line style. */
        function rangeLine(range) {
            if (isNil(range) || isNil(range.min) || isNil(range.max))
                return '';
            return `最低 ${fmtInt(range.min)} · 最高 ${fmtInt(range.max)}`;
        }

        function RadarPill({ sessionId, tier = '260' }) {
            const [data, setData] = useState(null);
            /** The tier the payload carries wins over the compile-time default (client plugins never see patch config). */
            const activeTier = (data && data.size) || tier;
            const cardWidth = { full: 480, 320: 320, 260: 260, 240: 240 }[activeTier] ?? 480;
            /** Lock coordinates from the pill rect: left clamped into the viewport by this tier's card width, bottom above the pill. */
            const lockFromRect = (rect) => ({
                left: `${Math.max(8, Math.min(rect.left, window.innerWidth - cardWidth - 8))}px`,
                bottom: `${Math.max(8, window.innerHeight - rect.top + 8)}px`,
            });
            const [hovered, setHovered] = useState(false);
            const [pinned, setPinned] = useState(() => {
                try { return localStorage.getItem(pinKey(sessionId)) === '1'; } catch { return false; }
            });
            const [manualServer, setManualServer] = useState(() => {
                try { return localStorage.getItem(serverKey(sessionId)); } catch { return null; }
            });
            const [flash, setFlash] = useState(false);
            const [drag, setDrag] = useState(() => {
                try {
                    const raw = localStorage.getItem(dragKey);
                    const value = raw === null ? null : JSON.parse(raw);
                    return value && typeof value.dx === 'number' && typeof value.dy === 'number' ? value : null;
                } catch { return null; }
            });
            const showTimer = useRef(null);
            const hideTimer = useRef(null);
            const announceRef = useRef(null);
            const [grabbing, setGrabbing] = useState(false);
            const dragRef = useRef(null);
            const suppressClick = useRef(false);
            const cardRef = useRef(null);
            const pillRef = useRef(null);
            const pollRef = useRef(POLL_MS);
            const pointerDownRef = useRef(false);

            useEffect(() => {
                if (document.getElementById(STYLE_ID))
                    return;
                const style = document.createElement('style');
                style.id = STYLE_ID;
                style.textContent = CSS;
                document.head.appendChild(style);
            }, []);

            /** Re-clamp a restored drag offset against the current viewport once on mount. */
            useEffect(() => {
                setDrag((d) => d && {
                    dx: Math.max(-window.innerWidth + 40, Math.min(d.dx, window.innerWidth - 60)),
                    dy: Math.max(-window.innerHeight + 40, Math.min(d.dy, window.innerHeight - 60)),
                });
            }, []);

            useEffect(() => {
                try {
                    if (pinned)
                        localStorage.setItem(pinKey(sessionId), '1');
                    else
                        localStorage.removeItem(pinKey(sessionId));
                } catch { /* storage can be unavailable; the pin still works for this session */ }
            }, [pinned, sessionId]);

            useEffect(() => {
                if (!pinned && !hovered)
                    return undefined;
                const onEsc = (event) => {
                    if (event.key === 'Escape') {
                        setHovered(false);
                        setPinned(false);
                    }
                };
                window.addEventListener('keydown', onEsc);
                return () => window.removeEventListener('keydown', onEsc);
            }, [pinned, hovered]);

            useEffect(() => {
                let stopped = false;
                let inFlight = false;
                let failures = 0;
                let currentAc = null;
                const load = () => {
                    if (inFlight)
                        return;
                    inFlight = true;
                    const path = manualServer
                        ? `/strata/radar?server=${encodeURIComponent(manualServer)}`
                        : '/strata/radar';
                    const ac = new AbortController();
                    currentAc = ac;
                    const killer = setTimeout(() => ac.abort(), 4000);
                    /** 免鉴权宿主路由：omit 避开 cookie 签名失配时宿主鉴权中间件的挂起（带 cookie 的 include 会悬住不返 401）。 */
                    fetch(path, { cache: 'no-store', credentials: 'omit', signal: ac.signal })
                        .then((response) => response.json())
                        .then((payload) => { failures = 0; if (!stopped) { const ms = Number(payload?.pollMs); pollRef.current = Number.isFinite(ms) && ms >= 500 && ms <= 10000 ? ms : POLL_MS; setData(payload); } })
                        .catch(() => {
                            failures += 1;
                            if (!stopped && failures >= 2)
                                setData({ ok: false, state: 'undetected', servers: [], probes: [], server: null, serverUrl: null });
                        })
                        .finally(() => { clearTimeout(killer); inFlight = false; });
                };
                load();
                let timeoutId = null;
                const schedule = () => {
                    timeoutId = setTimeout(() => { if (!document.hidden) load(); schedule(); }, pollRef.current);
                };
                schedule();
                const onVisible = () => { if (!document.hidden) load(); };
                document.addEventListener('visibilitychange', onVisible);
                return () => {
                    stopped = true;
                    if (currentAc)
                        currentAc.abort();
                    clearTimeout(timeoutId);
                    document.removeEventListener('visibilitychange', onVisible);
                };
            }, [manualServer, sessionId]);

            const announce = (text) => { if (announceRef.current) announceRef.current.textContent = text; };
            const copy = (value) => {
                if (isNil(value))
                    return;
                navigator.clipboard?.writeText(String(value)).then(() => {
                    setFlash(true);
                    announce('已复制');
                    setTimeout(() => setFlash(false), 1200);
                }).catch(() => { announce('复制失败'); });
            };

            const enter = () => {
                if (pinned)
                    return;
                clearTimeout(hideTimer.current);
                showTimer.current = setTimeout(() => setHovered(true), HOVER_IN_MS);
            };
            const leave = () => {
                clearTimeout(showTimer.current);
                if (pinned)
                    return;
                hideTimer.current = setTimeout(() => setHovered(false), HOVER_OUT_MS);
            };
            /** Reaching the card cancels the hide timer, so the gap crossing does not close it. */
            const cardEnter = () => { clearTimeout(hideTimer.current); };
            /** Dragging the card header moves it; the offset is clamped into the viewport. */
            const startDrag = (event) => {
                setGrabbing(true);
                const card = cardRef.current;
                if (!card)
                    return;
                dragRef.current = {
                    startX: event.clientX,
                    startY: event.clientY,
                    startDx: drag?.dx ?? 0,
                    startDy: drag?.dy ?? 0,
                    rect: card.getBoundingClientRect(),
                    last: drag,
                };
                try { event.currentTarget.setPointerCapture(event.pointerId); } catch { /* capture is a nicety */ }
            };
            const moveDrag = (event) => {
                const d = dragRef.current;
                if (!d)
                    return;
                const left = d.rect.left + (event.clientX - d.startX);
                const top = d.rect.top + (event.clientY - d.startY);
                const maxLeft = Math.max(4, window.innerWidth - d.rect.width - 4);
                const maxTop = Math.max(4, window.innerHeight - d.rect.height - 4);
                d.last = {
                    dx: d.startDx + (Math.min(Math.max(left, 4), maxLeft) - d.rect.left),
                    dy: d.startDy + (Math.min(Math.max(top, 4), maxTop) - d.rect.top),
                };
                setDrag(d.last);
            };
            const endDrag = (event) => {
                setGrabbing(false);
                const d = dragRef.current;
                dragRef.current = null;
                if (!d)
                    return;
                suppressClick.current = Math.abs(event.clientX - d.startX) + Math.abs(event.clientY - d.startY) > 4;
                setTimeout(() => { suppressClick.current = false; }, 0);
                try {
                    if (d.last)
                        localStorage.setItem(dragKey, JSON.stringify(d.last));
                } catch { /* session-local only */ }
            };
            const resetDrag = () => {
                setDrag(null);
                try { localStorage.removeItem(dragKey); } catch { /* storage can be unavailable */ }
            };
            const togglePin = () => setPinned((value) => !value);
            const onKey = (event) => {
                if (event.target !== event.currentTarget)
                    return;
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    togglePin();
                }
                else if (event.key === 'Escape') {
                    setHovered(false);
                    setPinned(false);
                }
            };
            const cycleServer = (event) => {
                event.stopPropagation();
                const names = Array.isArray(data?.servers) ? data.servers : [];
                if (names.length < 2)
                    return;
                const order = [null, ...names];
                const index = order.indexOf(manualServer);
                const next = order[(index + 1) % order.length] ?? null;
                setManualServer(next);
                try {
                    if (next === null)
                        localStorage.removeItem(serverKey(sessionId));
                    else
                        localStorage.setItem(serverKey(sessionId), next);
                } catch { /* session-local only */ }
            };

            const open = pinned || hovered;
            const posRef = useRef(null);
            const [, setBump] = useState(0);
            /** Measure only while unlocked; a locked card never forces layout again. */
            const pillRect = !posRef.current && pillRef.current ? pillRef.current.getBoundingClientRect() : null;
            if (!open)
                posRef.current = null;
            else if (!posRef.current && pillRect)
                posRef.current = lockFromRect(pillRect);
            /** Post-commit fallback: on mount-already-pinned the pill only enters the DOM once the first poll lands, so the render-time measurement above finds no rect then. */
            useLayoutEffect(() => {
                if (!open || posRef.current || !pillRef.current)
                    return;
                posRef.current = lockFromRect(pillRef.current.getBoundingClientRect());
                setBump((n) => n + 1);
            }, [open, data]);

            if (data === null)
                return null;

            const state = data.state === 'offline' ? 'undetected' : (data.state ?? 'undetected');
            const meta = STATE[state] ?? STATE.undetected;
            const probes = Array.isArray(data.probes) ? data.probes : [];
            const last = data.last_request ?? null;
            const experts = data.experts ?? {};
            const run = data.run ?? {};

            const copyProps = (value) => isNil(value)
                ? {}
                : {
                    title: '点击复制',
                    tabIndex: 0,
                    onKeyDown: (event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            event.stopPropagation();
                            copy(value);
                        }
                    },
                    onClick: (event) => { event.stopPropagation(); if (!suppressClick.current) copy(value); },
                };
            const speedValue = (text, copyValue) => h('span', {
                className: 'radar-speed-value' + (flash ? ' radar-flash' : '') + (!isNil(copyValue) ? ' radar-copy' : ''),
                ...copyProps(copyValue),
            }, [text, h('small', { key: 'u' }, ' t/s')]);
            const speedCol = ({ key, value, copyValue, sub, range, dim, right }) => h('div', {
                key,
                className: 'radar-speed-col' + (dim ? ' radar-dim' : '') + (right ? ' radar-speed-right' : ''),
            }, [
                h('div', { key: 'v' }, speedValue(value, copyValue)),
                h('div', { key: 's', className: 'radar-speed-sub' }, sub),
                ...(range ? [h('div', {
                    key: 'r',
                    className: 'radar-speed-range',
                    title: '统计范围：Strata 服务端保留的最近 500 条已完成请求（引擎启动至今），与卡片何时打开无关；当前瞬时值也计入。',
                }, range)] : []),
            ]);

            const cardShell = (blocks) => h('div', {
                key: 'card',
                ref: cardRef,
                className: 'radar-card' + (pinned ? ' radar-card-open' : ''),
                role: 'group',
                'aria-label': 'Strata 速览',
                title: '按住拖动移动卡片 · 双击复位',
                style: {
                    ...(drag ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` } : {}),
                    ...(pinned ? { cursor: grabbing ? 'grabbing' : 'grab' } : {}),
                    ...(posRef.current ?? {}),
                },
                onMouseEnter: cardEnter,
                onClick: (event) => event.stopPropagation(),
                onPointerDown: startDrag,
                onPointerMove: moveDrag,
                onPointerUp: endDrag,
                onPointerCancel: endDrag,
                onDoubleClick: resetDrag,
            }, blocks);

            const head = h('div', {}, [
                h('div', {
                    key: 'h',
                    className: 'radar-head',
                }, [
                    h('span', { key: 'c', className: `radar-chip ${meta.chip}` }, meta.word),
                    ...(data.serverUrl ? [h('span', { key: 'p', className: 'radar-port' }, `端口 ${shortUrl(data.serverUrl)} · 引擎 ${data.engine ?? '—'}`)] : []),
                ]),
                ...(data.model ? [h('div', { key: 'm', className: 'radar-model-line radar-copy', ...copyProps(data.model), title: data.model }, data.model)] : []),
            ]);

            let card = null;
            if (state === 'undetected') {
                card = cardShell([
                    head,
                    h('div', { key: 'e', className: 'radar-empty' }, probes.length === 0
                        ? '还没有配置任何 Strata 端口——请在插件设置里添加。'
                        : `探测了 ${probes.map((probe) => shortUrl(probe.url)).join(' 与 ')}，都没有应答。Strata 可能没有在运行，或端口有变化。`),
                    ...probes.map((probe) => h('div', { key: probe.url, className: 'radar-sub' }, `${shortUrl(probe.url)} 无应答`)),
                ]);
            }
            else if (state === 'unloaded') {
                card = cardShell([
                    head,
                    h('div', { key: 'e', className: 'radar-empty' }, '模型已卸载——权重与专家已释放，下一次请求会自动重新加载（那次会慢一些）。'),
                ]);
            }
            else {
                const generating = state === 'generating';
                const reading = state === 'reading';
                const decodeNow = generating ? data.tok_s : run.decode_tok_s ?? last?.decode_tok_s ?? null;
                const decodeSub = generating ? 'Decode · 当前' : reading ? 'Decode · 上一次' : 'Decode · 本轮均值';
                const prefillNow = reading || generating ? data.prefill_tok_s : null;
                const prefillValue = prefillNow ?? run.prefill_tok_s ?? last?.prefill_tok_s ?? null;
                const prefillSub = prefillNow !== null && prefillNow !== undefined ? 'Prefill · 本请求' : 'Prefill · 本轮均值';
                const blocks = [head];
                if (state === 'idle')
                    blocks.push(h('div', { key: 'i', className: 'radar-note' }, '服务就绪，等待请求。'));
                if (reading && data.prompt_read !== null && data.prompt_total) {
                    blocks.push(h('div', { key: 'p', className: 'radar-progress' }, [
                        h('div', { key: 't', className: 'radar-progress-title' }, `正在读提示词 ${fmtInt(data.prompt_read)} / ${fmtInt(data.prompt_total)} token`),
                        h('div', { key: 'k', className: 'radar-progress-track' }, h('div', {
                            className: 'radar-progress-fill',
                            style: { width: `${Math.min(100, Math.round((data.prompt_read / data.prompt_total) * 100))}%` },
                        })),
                    ]));
                }
                /** Fold the live instantaneous value into the min/max range so the line tracks what is on screen. */
                const mergeLive = (range, live) => {
                    if (isNil(live))
                        return range;
                    return {
                        min: isNil(range?.min) ? live : Math.min(range.min, live),
                        max: isNil(range?.max) ? live : Math.max(range.max, live),
                    };
                };
                blocks.push(h('div', { key: 's', className: 'radar-speeds' }, [
                    speedCol({ key: 'dec', value: fmtSpeed(decodeNow), copyValue: decodeNow, sub: decodeSub, range: rangeLine(mergeLive(data.speed_range?.decode, decodeNow)), dim: reading, right: false }),
                    speedCol({ key: 'pre', value: isNil(prefillValue) ? '—' : fmtInt(prefillValue), copyValue: prefillValue, sub: prefillSub, range: rangeLine(mergeLive(data.speed_range?.prefill, prefillValue)), dim: false, right: true }),
                ]));
                const gen = sparkPaths(data.history?.tok_s);
                const pre = sparkPaths(data.history?.prefill_tok_s);
                const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: activeTier === 'full' ? 1.6 : 1, strokeLinejoin: 'round', strokeLinecap: 'round', ...(activeTier === '320' || activeTier === '240' ? {} : { vectorEffect: 'non-scaling-stroke' }) };
                const noteSwatch = () => h('svg', { key: 'sw', width: 18, height: 6, viewBox: '0 0 18 6', 'aria-hidden': 'true' }, [
                    h('path', { key: 'p', d: 'M1 3 H17', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' }),
                ]);
                blocks.push(h('div', { key: 'c' }, [
                    h('svg', { key: 'svg', className: 'radar-chart', viewBox: '0 0 100 32', preserveAspectRatio: 'none', role: 'img', 'aria-label': '最近 60 秒速度曲线' }, [
                        h('g', { key: 'g', className: 'radar-chart-dec' }, [
                            ...(gen.line
                                ? [h('path', { key: 'a', fill: 'currentColor', opacity: 0.12, d: gen.area }), h('path', { key: 'l', ...stroke, d: gen.line })]
                                : [h('path', { key: 'z', fill: 'none', stroke: 'currentColor', strokeWidth: 1, d: 'M0,30 H100', vectorEffect: 'non-scaling-stroke' })]),
                        ]),
                        h('g', { key: 'p', className: 'radar-chart-pre' }, [
                            ...(pre.line
                                ? [h('path', { key: 'a', fill: 'currentColor', opacity: 0.12, d: pre.area }), h('path', { key: 'l', ...stroke, d: pre.line })]
                                : [h('path', { key: 'z', fill: 'none', stroke: 'currentColor', strokeWidth: 1, d: 'M0,30 H100', vectorEffect: 'non-scaling-stroke' })]),
                        ]),
                    ]),
                    h('div', { key: 'n', className: 'radar-chart-note radar-note-flex' }, [
                        h('span', { key: 'd', className: 'radar-note-dec' }, [noteSwatch()]),
                        ' Decode',
                        h('span', { key: 's1' }, ' · '),
                        h('span', { key: 'p', className: 'radar-note-pre' }, [noteSwatch()]),
                        ' Prefill · 最近 60 秒 · 缺值画零线',
                    ]),
                ]));
                const miniSpark = (values) => {
                    const a = (values || []).map((x) => (isNil(x) ? 0 : x));
                    if (a.length < 2)
                        return h('svg', { viewBox: '0 0 100 16', preserveAspectRatio: 'none', className: 'radar-mini-chart', 'aria-hidden': 'true' },
                            h('path', { d: 'M0,15 H100', fill: 'none', stroke: 'var(--radar-track)', strokeWidth: 1, vectorEffect: 'non-scaling-stroke' }));
                    const top = Math.max(1, ...a);
                    const pts = a.map((x, i) => [(i / (a.length - 1)) * 100, 14 - (x / top) * 12]);
                    const line = pts.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(1)},${q[1].toFixed(1)}`).join('');
                    return h('svg', { viewBox: '0 0 100 16', preserveAspectRatio: 'none', className: 'radar-mini-chart', 'aria-hidden': 'true' }, [
                        h('path', { key: 'a', fill: 'currentColor', opacity: 0.12, d: `${line}L100,16L0,16Z` }),
                        h('path', { key: 'l', ...stroke, d: line }),
                    ]);
                };
                const fmtRate = (mb) => { const s = fmtSplit(mb); return s ? `${s.num} ${s.unit}` : null; };
                const pcie = data.pcie ?? {};
                const disk = data.disk ?? {};
                const fmtSplit = (mb) => isNil(mb) ? null : mb >= 1000 ? { num: (mb / 1024).toFixed(2), unit: 'GB/s' } : { num: mb.toFixed(mb < 10 ? 1 : 0), unit: 'MB/s' };
                const valueSplit = (split) => split
                    ? h('div', { key: 'v', className: 'radar-mini-value' }, [split.num, h('span', { key: 'u', className: 'radar-mini-unit' }, split.unit)])
                    : h('div', { key: 'v', className: 'radar-mini-value' }, '—');
                const pcieCard = h('div', { key: 'pc', className: 'radar-panel radar-mini-inner' }, [
                    h('div', { key: 'l', className: 'radar-mini-label' }, 'PCIe'),
                    valueSplit(fmtSplit(pcie.rxMb)),
                    h('div', { key: 's', className: 'radar-mini-sub' }, !isNil(pcie.gen) && !isNil(pcie.width) ? `链路 Gen${pcie.gen} x${pcie.width}` : '—'),
                    miniSpark(data.history?.pcie_rx),
                ]);
                const diskCard = h('div', { key: 'dk', className: 'radar-panel radar-mini-inner' }, [
                    h('div', { key: 'l', className: 'radar-mini-label' }, '磁盘读取'),
                    valueSplit(fmtSplit(disk.readMb)),
                    h('div', { key: 's', className: 'radar-mini-sub' }, !isNil(disk.writeMb) ? `写入 ${fmtRate(disk.writeMb)}` : '—'),
                    miniSpark(data.history?.disk_read),
                ]);
                blocks.push(h('div', { key: 'x', className: 'radar-sep radar-cols' }, [
                    h('div', { key: 'el', className: 'radar-col-left radar-panel' }, [
                    h('div', { key: 't', className: 'radar-exp-title' }, '专家存放'),
                    h('div', { key: 'vram', className: 'radar-exp-layer' }, [
                        h('span', { key: 'n', className: 'radar-exp-name' }, '显存'),
                        h('span', { key: 'bar', className: 'radar-exp-track' }, h('span', {
                            className: 'radar-exp-fill',
                            style: { width: `${!isNil(experts.resident) && experts.total ? Math.min(100, Math.round((experts.resident / experts.total) * 100)) : 0}%` },
                        })),
                        h('span', { key: 'p', className: 'radar-exp-pct' }, fmtPct(experts.resident, experts.total)),
                    ]),
                    h('div', { key: 'vd', className: 'radar-exp-detail' }, `${fmtInt(experts.resident)} / ${fmtInt(experts.total)} · ${fmtGiB(experts.cache_mib)}`),
                    h('div', { key: 'a1', className: 'radar-exp-flow radar-exp-flow-main' }, [
                        h('span', { key: 'p1', className: 'radar-flow-seg' }, '↕ 自适应交换 ·'),
                        ' ',
                        h('span', { key: 'p2', className: 'radar-flow-seg' }, '热进冷出'),
                    ]),
                    h('div', { key: 'ram', className: 'radar-exp-layer' }, [
                        h('span', { key: 'n', className: 'radar-exp-name' }, '内存'),
                        h('span', { key: 'c', className: 'radar-exp-nums' }, fmtGiB(data.arena_mib)),
                    ]),
                    h('div', { key: 'rc', className: 'radar-exp-detail' }, '专家工作副本'),
                    h('div', { key: 'a2', className: 'radar-exp-flow' }, [
                        h('span', { key: 'p1', className: 'radar-flow-seg' }, '▲ 按需补读'),
                        ' ',
                        h('span', { key: 'p2', className: 'radar-flow-seg' }, 'SSD ▸ 内存 ▸ 显存'),
                    ]),
                    h('div', { key: 'ssd', className: 'radar-exp-layer' }, [
                        h('span', { key: 'n', className: 'radar-exp-name' }, 'SSD'),
                        /** 段保护同流向行：「上次流入 N 块」与「/ M MB」各成 nowrap 段、断点锁段间空格，数值变长时不留「/」后孤尾；文案与数据口径不变。 */
                        h('span', { key: 'c', className: 'radar-exp-nums' }, !isNil(last?.file_blobs) && last.file_blobs > 0
                            ? [
                                h('span', { key: 'p0', className: 'radar-flow-seg' }, '源文件 ·'),
                                ' ',
                                h('span', { key: 'p1', className: 'radar-flow-seg' }, `上次流入 ${fmtInt(last.file_blobs)} 块`),
                                ...(isNil(last.file_mb) ? [] : [
                                    ' ',
                                    h('span', { key: 'p2', className: 'radar-flow-seg' }, `/ ${Math.round(last.file_mb)} MB`),
                                ]),
                            ]
                            : '源文件 · 无补读'),
                    ]),
                    ]),
                    h('div', { key: 'er', className: 'radar-col-right' }, [pcieCard, diskCard]),
                ]));
                blocks.push(h('div', { key: 'f', className: 'radar-foot radar-sep' }, last
                    ? `上一次请求 ${fmtSec(last.duration_s)} · 输出 ${fmtInt(last.output_tokens)} token · 首字 ${isNil(last.first_token_s) ? '—' : `${last.first_token_s.toFixed(1)} 秒`} · 排队 ${data.queued ?? 0}`
                    : '暂无请求历史'));
                card = cardShell(blocks);
            }

            const pillText = state === 'generating' && data.tok_s !== null
                ? `Strata · 生成中 ${Math.round(data.tok_s)} t/s`
                : state === 'reading' && data.prompt_read !== null && data.prompt_total
                    ? `Strata · 读提示词 ${fmtPct(data.prompt_read, data.prompt_total)}`
                    : `Strata · ${meta.word}`;

            const children = [
                h('span', {
                    key: 'dot',
                    className: 'radar-dot' + (meta.hollow ? ' radar-dot-hollow' : '') + (meta.breathe ? ' radar-breathe' : ''),
                    style: meta.hollow ? undefined : { background: meta.dot },
                }),
                h('span', { key: 'label' }, pillText),
            ];
            if ((data.servers ?? []).length > 1) {
                children.push(h('button', {
                    key: 'server',
                    type: 'button',
                    className: 'radar-server-btn',
                    'aria-label': '切换 Strata 端口',
                    onClick: cycleServer,
                }, manualServer ?? '自动'));
            }
            if (open)
                children.push(card);
            children.push(h('span', { key: 'live', ref: announceRef, className: 'radar-sr', 'aria-live': 'polite' }));

            return h('span', {
                ref: pillRef,
                className: 'radar-root radar-pill' + (pinned ? ' radar-pinned' : '') + ` radar-tier-${activeTier}`,
                style: { '--radar-pin': meta.dot },
                'data-strata-radar': 'true',
                tabIndex: 0,
                'aria-pressed': pinned,
                'aria-label': `${pillText}（回车或空格钉住速览，整卡可拖动，双击复位，Esc 收起）`,
                onMouseEnter: enter,
                onMouseLeave: leave,
                onFocus: () => { if (!pinned && !pointerDownRef.current) setHovered(true); },
                onPointerDown: () => { pointerDownRef.current = true; },
                onBlur: (event) => {
                    if (pinned)
                        return;
                    const next = event.relatedTarget;
                    if (next && cardRef.current && cardRef.current.contains(next))
                        return;
                    setHovered(false);
                },
                onClick: () => { pointerDownRef.current = false; togglePin(); },
                onKeyDown: onKey,
            }, children);
        }

        /**
         * Settings page on the plugin page (plugins.bundle.config), spec v2:
         * server rows with live status chips (跟随中／在线／离线／未探测), real-time
         * validation, host-proxied connection tests, masked keys (editable input
         * or sealed dashed hint), the tier select and the poll interval. Writes
         * go through the host config form (profile patch layer); volatile fields
         * apply hot, so saving needs no restart. While the form snapshot is
         * empty the rows seed from the host's live payload; when the host
         * provides no form at all the page says so and disables saving.
         *
         * Design sources: docs/internal/settings-ui-spec-v2.md and
         * settings-ui-mockup-v2.html (product area = structure and interaction).
         */
        function RadarSettings({ ctx }) {
            /** The configForms namespace is the loader's patch id ("strata-radar", see the bundle
             * patch), not the package name: a package-name lookup hands back an unavailable stub
             * whose mutate always answers false. The package name stays as a fallback. */
            const form = React.useMemo(() => {
                try {
                    const forms = ctx?.configForms ?? (typeof ctx?.get === 'function' ? ctx.get('configForms') : undefined);
                    if (!forms || typeof forms.get !== 'function')
                        return null;
                    for (const key of ['strata-radar', 'dsh-strata-radar']) {
                        let candidate = null;
                        try {
                            candidate = forms.get(key) || null;
                        }
                        catch {
                            candidate = null;
                        }
                        if (candidate)
                            return candidate;
                    }
                    return null;
                }
                catch {
                    return null;
                }
            }, [ctx]);
            if (typeof window !== 'undefined')
                window.__radarForm = form, window.__radarCtx = ctx;
            const read = React.useCallback(() => {
                const snap = form && typeof form.getSnapshot === 'function' ? form.getSnapshot() : null;
                return { snap, value: snap && snap.value ? snap.value : null };
            }, [form]);
            const [state, setState] = React.useState(read);
            React.useEffect(() => (form && typeof form.subscribe === 'function' ? form.subscribe(() => setState(read())) : undefined), [form, read]);
            /** The host payload: live probe results and the followed name. Drives the status chips on every row, and seeds the rows while the snapshot is empty. */
            const [payload, setPayload] = React.useState(null);
            React.useEffect(() => {
                if (!form)
                    return undefined;
                let stopped = false;
                /** 免鉴权宿主路由：omit 避开 cookie 签名失配时宿主鉴权中间件的挂起（同 Origin 且路由不读 cookie，语义安全）。 */
                fetch('/strata/radar', { cache: 'no-store', credentials: 'omit' })
                    .then((response) => response.json())
                    .then((data) => { if (!stopped) setPayload(data ?? {}); })
                    .catch(() => { if (!stopped) setPayload({}); });
                return () => { stopped = true; };
            }, [form]);
            const [draft, setDraft] = React.useState(null);
            const [dirty, setDirty] = React.useState(false);
            const [saveResult, setSaveResult] = React.useState(null);
            const [feedback, setFeedback] = React.useState({});
            const [aliveOverride, setAliveOverride] = React.useState({});
            const [shownKeys, setShownKeys] = React.useState({});
            const [unlockedKeys, setUnlockedKeys] = React.useState({});
            const fieldRefs = React.useRef({});

            /** The snapshot is "empty" when the form gives nothing back: no value at all, or no servers key (the patch layer never reached it). */
            const snapEmpty = state.value === null || state.value.servers === undefined;
            const probes = Array.isArray(payload?.probes) ? payload.probes : [];
            const followedName = typeof payload?.server === 'string' ? payload.server : null;
            /** Seeded rows carry no key the client can know: sealed, and saved back as a null sentinel so an untouched key survives (spec v1 §8.2). keyHint null = no key configured, string = last 4 characters. */
            const seedRows = payload ? probes.map((probe) => ({
                name: probe?.name ?? '',
                url: probe?.url ?? '',
                apiKey: null,
                keyHint: typeof probe?.keyHint === 'string' ? probe.keyHint : null,
                sealed: true,
            })) : null;
            const snapshotRows = Array.isArray(state.value?.servers)
                ? state.value.servers.map((server) => ({
                    name: server?.name ?? '',
                    url: server?.url ?? '',
                    apiKey: server?.apiKey ?? '',
                    keyHint: '',
                    sealed: false,
                }))
                : [];
            const base = draft ?? {
                size: typeof state.value?.size === 'string' ? state.value.size : '260',
                pollMs: Number.isFinite(Number(state.value?.pollMs)) ? Number(state.value.pollMs) : 1000,
                servers: snapEmpty ? (seedRows ?? []) : snapshotRows,
            };
            const seedingNote = snapEmpty && seedRows !== null && seedRows.length > 0
                ? `表单快照为空，以下行读自宿主生效配置（${seedRows.map((row) => row.name).join('、')}）；密钥不改动即保留原值。`
                : null;
            /** While the snapshot is empty and the payload has not landed yet, render neither rows nor the empty panel. */
            const seedingPending = snapEmpty && payload === null;
            const showEmpty = form !== null && !seedingPending && base.servers.length === 0;

            /** Real-time validation (spec v1 §3.4, message table); the row's red outline follows from these. */
            const nameError = (row, index) => {
                const value = String(row.name ?? '').trim();
                if (value === '')
                    return '名称不能为空';
                if (value.length > 24)
                    return '名称不超过 24 字符';
                const duplicate = base.servers.findIndex((other, i) => i !== index && String(other.name ?? '').trim() === value);
                return duplicate >= 0 ? `名称与第 ${duplicate + 1} 行重复` : '';
            };
            const urlError = (row) => {
                const value = String(row.url ?? '').trim();
                if (value === '')
                    return '地址不能为空';
                return /^https?:\/\//i.test(value) ? '' : '地址需以 http:// 或 https:// 开头';
            };
            /** Status chip set: payload probes first, a manual test's result overrides them per row. */
            const rowStatus = (index, name) => {
                const probe = probes.find((item) => item?.name === name);
                const override = aliveOverride[index];
                const probed = typeof override === 'boolean' || !!probe;
                const alive = typeof override === 'boolean' ? override : !!probe?.alive;
                const following = followedName !== null && followedName === name;
                if (probed && alive) {
                    return {
                        following,
                        dot: 'dot-green' + (following ? ' dot-following' : ''),
                        chips: [
                            ...(following ? [{ cls: 'chip-sky', text: '跟随中' }] : []),
                            { cls: 'chip-green', text: '在线' },
                        ],
                    };
                }
                if (probed)
                    return { following: false, dot: 'dot-gray', chips: [{ cls: 'chip-gray', text: '离线' }] };
                return { following: false, dot: 'dot-hollow', chips: [{ cls: 'chip-gray', text: '未探测' }] };
            };

            const markDirty = () => {
                setDirty(true);
                setSaveResult(null);
            };
            const setRow = (index, field, value) => {
                const servers = base.servers.slice();
                servers[index] = { ...servers[index], [field]: value };
                setDraft({ ...base, servers });
                markDirty();
            };
            const removeRow = (index) => {
                setDraft({ ...base, servers: base.servers.filter((_, i) => i !== index) });
                /** Per-row state is keyed by row index: drop the removed row's entry and shift the rest up, or feedback would land on the wrong row (acceptance ⑦). */
                const shift = (map) => {
                    const next = {};
                    for (const [key, value] of Object.entries(map)) {
                        const row = Number(key);
                        if (row < index)
                            next[key] = value;
                        else if (row > index)
                            next[String(row - 1)] = value;
                    }
                    return next;
                };
                setFeedback(shift);
                setAliveOverride(shift);
                setShownKeys(shift);
                setUnlockedKeys(shift);
                markDirty();
            };
            const addRow = () => {
                setDraft({ ...base, servers: [...base.servers, { name: '', url: '', apiKey: '', keyHint: '', sealed: false }] });
                markDirty();
            };
            /** Connection test through the host's same-origin proxy route; the browser never talks to Strata directly. */
            const testRow = (index) => {
                const row = base.servers[index];
                if (!row)
                    return;
                setFeedback((map) => ({ ...map, [index]: { phase: 'testing', text: '测试中…' } }));
                    /** 免鉴权宿主路由（同族同中间件）：omit 避开失配 cookie 挂起；路由不读 cookie，Bearer 取自配置，语义安全。 */
                fetch(`/strata/radar/probe?url=${encodeURIComponent(row.url ?? '')}`, { cache: 'no-store', credentials: 'omit' })
                    .then((response) => response.json())
                    .then((result) => {
                        if (result && result.ok) {
                            setFeedback((map) => ({ ...map, [index]: { phase: 'ok', text: `连接正常 · ${result.ms} ms` } }));
                            setAliveOverride((map) => ({ ...map, [index]: true }));
                        }
                        else {
                            setFeedback((map) => ({ ...map, [index]: { phase: 'fail', text: `连接失败：${result?.error ?? '未知错误'}` } }));
                            setAliveOverride((map) => ({ ...map, [index]: false }));
                        }
                    })
                    .catch(() => {
                        setFeedback((map) => ({ ...map, [index]: { phase: 'fail', text: '连接失败：请求未送达' } }));
                        setAliveOverride((map) => ({ ...map, [index]: false }));
                    });
            };
            const save = async () => {
                if (!form)
                    return;
                /** Errors do not lock the save button: clicking it focuses the first bad field and says so in red (spec v1 §3.4). */
                for (let index = 0; index < base.servers.length; index += 1) {
                    const row = base.servers[index];
                    if (nameError(row, index)) {
                        setSaveResult({ tone: 'red', text: '请先修正标红的字段再保存' });
                        fieldRefs.current[`${index}-name`]?.focus();
                        return;
                    }
                    if (urlError(row)) {
                        setSaveResult({ tone: 'red', text: '请先修正标红的字段再保存' });
                        fieldRefs.current[`${index}-url`]?.focus();
                        return;
                    }
                }
                try {
                    const ops = [
                        { op: 'set', path: ['size'], value: base.size },
                        { op: 'set', path: ['pollMs'], value: Math.min(10000, Math.max(500, Math.round(Number(base.pollMs)) || 1000)) },
                        /** Sealed rows save an empty key as the null sentinel (host reuses the last key by name); a typed key replaces it. */
                        { op: 'set', path: ['servers'], value: base.servers.map((row) => ({ name: row.name, url: row.url, apiKey: row.sealed && (row.apiKey === null || row.apiKey === '') ? null : row.apiKey })) },
                    ];
                    console.info('[radar-save] rev=' + String(state.snap?.revision) + ' snapkeys=' + String(state.snap ? Object.keys(state.snap).join(',') : 'null'));
                    const accepted = await form.mutate(ops, state.snap?.revision);
                    console.info('[radar-save] accepted=' + String(accepted));
                    if (accepted === false) {
                        setSaveResult({ tone: 'amber', text: '保存被拒：版本冲突，请重试' });
                    }
                    else {
                        setSaveResult({ tone: 'green', text: '已保存，即时生效' });
                        setDirty(false);
                        setFeedback({});
                        setAliveOverride({});
                        setShownKeys({});
                        setUnlockedKeys({});
                    }
                }
                catch (error) {
                    setSaveResult({ tone: 'red', text: '保存失败：' + (error instanceof Error ? error.message : String(error)) });
                }
            };
            const reset = () => {
                setDraft(null);
                setDirty(false);
                setSaveResult(null);
                setFeedback({});
                setAliveOverride({});
                setShownKeys({});
                setUnlockedKeys({});
            };

            /** Acceptance ③: out-of-range poll interval gets a non-blocking amber hint; saving still clamps it back (v1 §3.4). */
            const pollValue = Number(base.pollMs);
            const pollOut = !Number.isFinite(pollValue) || pollValue < 500 || pollValue > 10000;
            const statusView = !form
                ? { tone: 'gray', text: '表单未加载' }
                : saveResult ?? (dirty
                    ? { tone: 'amber', text: '未保存更改' }
                    : { tone: 'gray', text: '全部已保存' });
            const note = (tone, text) => h('div', { key: tone === 'warn' ? 'nw' : 'sn', className: 'note' + (tone === 'warn' ? ' warn' : '') }, [
                h('span', { key: 'd', className: 'dotmark ' + (tone === 'warn' ? 'note-amber' : 'note-sky'), 'aria-hidden': 'true' }),
                h('span', { key: 't', className: 'note-text' }, text),
            ]);
            /** The 18px radar identity mark (page head) and its 48px empty-state sibling; geometry verbatim from the mockup. */
            const MARK = {
                18: { center: 9, outer: 8, inner: 4.5, sweep: 'M9,9 L9,1 A8,8 0 0 1 14.7,3.3 Z', centerR: 1.5, centerStroke: 1 },
                48: { center: 24, outer: 20, inner: 12, sweep: 'M24,24 L24,4 A20,20 0 0 1 38,10 Z', centerR: 2.5, centerStroke: 1.5 },
            };
            const markSvg = (size, className) => {
                const mark = MARK[size];
                return h('svg', { className, viewBox: `0 0 ${size} ${size}`, 'aria-hidden': 'true' }, [
                    h('circle', { key: 'c1', cx: mark.center, cy: mark.center, r: mark.outer, fill: 'none', stroke: 'var(--radar-track)' }),
                    h('circle', { key: 'c2', cx: mark.center, cy: mark.center, r: mark.inner, fill: 'none', stroke: 'var(--radar-track)' }),
                    h('path', { key: 's', d: mark.sweep, fill: 'color-mix(in srgb,var(--radar-sky) 18%,transparent)' }),
                    h('circle', { key: 'c3', cx: mark.center, cy: mark.center, r: mark.centerR, fill: 'none', stroke: 'var(--radar-gray)', strokeWidth: mark.centerStroke }),
                ]);
            };
            /** A seeded row stays "sealed" until its dashed hint is clicked (acceptance ⑤). */
            const locked = (row, index) => row.sealed && !unlockedKeys[index];
            /**
             * Key cell, three states (acceptance ②b/⑤):
             * sealed & locked — dashed hint, click to unlock; 「已配置 ·••••xxxx」
             * when keyHint carries the last 4 characters, 「未配置」 when null.
             * The show button stays disabled while sealed.
             * unlocked / snapshot — editable input plus a working show/hide toggle.
             */
            const keyCell = (row, index) => {
                const locked = row.sealed && !unlockedKeys[index];
                if (locked) {
                    const configured = typeof row.keyHint === 'string' && row.keyHint !== '';
                    return h('div', { key: 'kw', className: 'keywrap' }, [
                        h('button', {
                            key: 'h',
                            type: 'button',
                            className: 'keyhint',
                            title: '点击解锁编辑；不改动即保留原值',
                            'aria-label': '解锁编辑 API 密钥',
                            onClick: () => setUnlockedKeys((map) => ({ ...map, [index]: true })),
                        }, configured ? `已配置 ·••••${row.keyHint}` : '未配置'),
                        h('button', { key: 'b', className: 'btn', disabled: true, 'aria-label': '显示 API 密钥' }, '显示'),
                    ]);
                }
                const shown = !!shownKeys[index];
                return h('div', { key: 'kw', className: 'keywrap' }, [
                    h('input', {
                        key: 'i',
                        className: 'txt',
                        type: shown ? 'text' : 'password',
                        value: row.apiKey ?? '',
                        placeholder: row.sealed ? '留空＝保留原值' : 'API 密钥',
                        'aria-label': 'API 密钥',
                        onChange: (event) => setRow(index, 'apiKey', event.target.value),
                    }),
                    h('button', {
                        key: 'b',
                        className: 'btn',
                        'aria-pressed': shown,
                        'aria-label': (shown ? '隐藏' : '显示') + ' API 密钥',
                        onClick: () => setShownKeys((map) => ({ ...map, [index]: !shown })),
                    }, shown ? '隐藏' : '显示'),
                ]);
            };
            const renderRow = (row, index) => {
                const nameErr = nameError(row, index);
                const urlErr = urlError(row);
                const hasError = nameErr !== '' || urlErr !== '';
                const status = rowStatus(index, row.name);
                const result = feedback[index] ?? null;
                return h('div', {
                    key: 's' + index,
                    className: 'srow' + (status.following ? ' following' : '') + (hasError ? ' has-error' : ''),
                }, [
                    h('div', { key: 'l1', className: 'line1' }, [
                        h('div', { key: 'st', className: 'status' }, [
                            h('span', { key: 'd', className: 'dot ' + status.dot }),
                            ...status.chips.map((chip, ci) => h('span', { key: 'c' + ci, className: 'chip ' + chip.cls }, chip.text)),
                        ]),
                        h('div', { key: 'n', className: 'field' }, [
                            h('input', {
                                key: 'i',
                                className: 'txt' + (nameErr ? ' invalid' : ''),
                                value: row.name,
                                placeholder: '名称',
                                'aria-label': '服务器名称',
                                ...(nameErr ? { 'aria-describedby': `rs-err-${index}-name` } : {}),
                                ref: (element) => { fieldRefs.current[`${index}-name`] = element; },
                                onChange: (event) => setRow(index, 'name', event.target.value),
                            }),
                            h('div', { key: 'e', id: `rs-err-${index}-name`, className: 'err' + (nameErr ? ' show' : '') }, nameErr),
                        ]),
                        h('div', { key: 'u', className: 'field' }, [
                            h('input', {
                                key: 'i',
                                className: 'txt' + (urlErr ? ' invalid' : ''),
                                value: row.url,
                                placeholder: 'http://127.0.0.1:8088',
                                'aria-label': '服务器地址',
                                ...(urlErr ? { 'aria-describedby': `rs-err-${index}-url` } : {}),
                                ref: (element) => { fieldRefs.current[`${index}-url`] = element; },
                                onChange: (event) => setRow(index, 'url', event.target.value),
                            }),
                            h('div', { key: 'e', id: `rs-err-${index}-url`, className: 'err' + (urlErr ? ' show' : '') }, urlErr),
                        ]),
                        h('div', { key: 'k', className: 'field' }, [
                            keyCell(row, index),
                            /** v1 §3.4 helper under editable key cells; locked sealed rows carry their own hint instead. */
                            ...(locked(row, index)
                                ? []
                                : [h('span', { key: 'h', className: 'helper' }, row.sealed ? '留空＝保留原值' : '留空＝无密钥服务')]),
                        ]),
                        h('button', { key: 'd', className: 'btn danger-hover', onClick: () => removeRow(index) }, '删除'),
                    ]),
                    h('div', { key: 'l2', className: 'line2' }, [
                        h('button', {
                            key: 't',
                            className: 'btn',
                            disabled: result !== null && result.phase === 'testing',
                            onClick: () => testRow(index),
                        }, '测试连接'),
                        h('span', {
                            key: 'f',
                            className: 'fb' + (result ? ' has fb-' + result.phase : ''),
                            'aria-live': 'polite',
                        }, result ? result.text : ''),
                    ]),
                ]);
            };

            return h('div', { className: 'radar-settings' }, [
                h('header', { key: 'hd', className: 'rs-head' }, [
                    h('h1', { key: 't' }, [
                        markSvg(18, 'mark'),
                        '雷达设置',
                    ]),
                    h('p', { key: 'd' }, '保存在本机配置层，即时生效，无需重启。'),
                ]),
                ...(form === null ? [note('warn', '宿主未提供配置表单——重启应用后宿主 Config 生效才有此项。')] : []),
                h('section', { key: 'sec' }, [
                    h('div', { key: 'gh', className: 'group-head' }, [
                        h('h2', { key: 't' }, 'Strata 服务器'),
                        h('span', { key: 'c', className: 'chip chip-gray' }, String(base.servers.length)),
                        h('span', { key: 'r', className: 'rule', 'aria-hidden': 'true' }),
                    ]),
                    h('p', { key: 'gd', className: 'group-desc' }, '药丸跟随第一个应答的服务；多实例在线时药丸尾部出现切换按钮。'),
                    ...(seedingNote ? [note('sky', seedingNote)] : []),
                    ...(showEmpty ? [h('div', { key: 'e', className: 'srow empty' }, [
                        markSvg(48, 'mark-lg'),
                        h('span', { key: 't', className: 'empty-title' }, '尚未配置服务器'),
                        h('p', { key: 'd', className: 'empty-desc' }, '没有服务器时药丸显示「未检测到」。添加一个 Strata 地址开始监测。'),
                        h('button', { key: 'b', className: 'btn primary', onClick: addRow }, '＋ 添加服务器'),
                    ])] : []),
                    ...base.servers.map(renderRow),
                    ...(form !== null && base.servers.length > 0
                        ? [h('div', { key: 'add', className: 'add-line' }, h('button', { className: 'btn', onClick: addRow }, '＋ 添加服务器'))]
                        : []),
                ]),
                h('section', { key: 'disp', className: 'display-group' }, [
                    h('div', { key: 'g', className: 'grid2' }, [
                        h('div', { key: 's', className: 'field' }, [
                            h('label', { key: 'l', className: 'flabel', htmlFor: 'radar-settings-size' }, '卡片尺寸档'),
                            h('span', { key: 'w', className: 'selwrap' }, h('select', {
                                key: 'i',
                                className: 'txt',
                                id: 'radar-settings-size',
                                value: base.size,
                                onChange: (event) => { setDraft({ ...base, size: event.target.value }); markDirty(); },
                            }, [
                                h('option', { key: 'full', value: 'full' }, '全宽 480'),
                                h('option', { key: '320', value: '320' }, '紧凑 320'),
                                h('option', { key: '260', value: '260' }, '默认 260'),
                                h('option', { key: '240', value: '240' }, '缩略 240'),
                            ])),
                            h('span', { key: 'h', className: 'helper' }, '速览卡宽度档；保存即热生效。'),
                        ]),
                        h('div', { key: 'p', className: 'field' }, [
                            h('label', { key: 'l', className: 'flabel', htmlFor: 'radar-settings-poll' }, '轮询间隔'),
                            h('span', { key: 'w', className: 'numwrap' }, [
                                h('input', {
                                    key: 'i',
                                    className: 'txt',
                                    id: 'radar-settings-poll',
                                    type: 'number',
                                    min: 500,
                                    max: 10000,
                                    step: 100,
                                    value: base.pollMs,
                                    onChange: (event) => { setDraft({ ...base, pollMs: event.target.value }); markDirty(); },
                                }),
                                h('span', { key: 'u', className: 'unit', 'aria-hidden': 'true' }, 'ms'),
                            ]),
                            h('span', { key: 'h', className: 'helper' }, '药丸探活与取数间隔；越界保存时夹回。'),
                            ...(pollOut ? [h('span', { key: 'w', className: 'helper warn' }, '超出 500–10000，保存时夹回边界')] : []),
                        ]),
                    ]),
                ]),
                h('div', { key: 'bar', className: 'bar' }, [
                    h('div', { key: 'st', className: 'bar-status', 'aria-live': 'polite' },
                        h('span', { className: 'st st-' + statusView.tone }, statusView.text)),
                    h('div', { key: 'ba', className: 'bar-actions' }, [
                        h('button', { key: 'r', className: 'btn danger-hover', disabled: form === null, onClick: reset }, '重置'),
                        h('button', {
                            key: 's',
                            className: 'btn primary' + (dirty && form !== null ? ' attn' : ''),
                            disabled: form === null,
                            onClick: save,
                        }, '保存'),
                    ]),
                ]),
            ]);
        }

        return {
            inject: ['slots'],
            apply(ctx, config) {
                // Client plugins never receive patch config; this is only the compile-time default.
                // The live tier comes from the payload (data.size), set by the host route.
                const tier = ['full', '320', '260', '240'].includes(config?.size) ? config.size : '260';
                ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
                    name: 'conversation.composer.dock',
                    id: 'strata-radar',
                    order: 1,
                }, (props) => h(RadarPill, { ...props, tier })));
                if (typeof ctx.inject === 'function') {
                    ctx.inject(['configForms'], (child) => {
                        child.slots.inject('plugins.bundle.config', () => child.slots.register({
                            name: 'plugins.bundle.config',
                            key: 'dsh-strata-radar',
                            locale: 'dsh-strata-radar',
                        }, () => h(RadarSettings, { ctx: child })));
                    });
                }
            },
        };
    },
});