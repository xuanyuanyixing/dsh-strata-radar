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
.radar-speed-col{display:flex;flex-direction:column;gap:4px;min-width:0}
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
.radar-exp-pct{font-size:16px;font-weight:700;font-variant-numeric:tabular-nums}
.radar-exp-detail{font-size:12px;color:var(--radar-text3);margin:2px 0 4px;font-variant-numeric:tabular-nums}
.radar-exp-flow{font-size:12px;color:var(--radar-text3);margin:4px 0 2px 0}
.radar-exp-flow-main{color:var(--radar-sky)}
.radar-cols{display:grid;grid-template-columns:56fr 44fr;gap:12px;align-items:stretch}
.radar-col-left{min-width:0;display:flex;flex-direction:column;justify-content:space-between}
.radar-col-right{min-width:0;display:flex;flex-direction:column;gap:8px}
.radar-panel{border:1px solid var(--radar-border);border-radius:8px;padding:8px 10px;background:transparent}
.radar-mini-label{font-size:12px;color:var(--radar-text3)}
.radar-mini-value{font-size:16px;font-weight:700;line-height:1.25;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.radar-mini-unit{font-size:12px;font-weight:500;color:var(--radar-text3);margin-left:3px}
.radar-mini-sub{font-size:12px;color:var(--radar-text3);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.radar-mini-chart{width:100%;height:16px;display:block;margin-top:4px;color:var(--radar-sky)}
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
.radar-tier-260 .radar-exp-flow{font-size:9px;margin:2px 0}
.radar-tier-260 .radar-col-right{gap:4px}
.radar-tier-260 .radar-mini-inner{gap:1px}
.radar-tier-260 .radar-mini-label{font-size:9px}
.radar-tier-260 .radar-mini-value{font-size:12px;font-weight:700}
.radar-tier-260 .radar-mini-unit{font-size:9px;font-weight:500;margin-left:2px}
.radar-tier-260 .radar-mini-sub{font-size:9px}
.radar-tier-260 .radar-mini-chart{height:8px}
.radar-tier-260 .radar-foot{font-size:8px;margin:4px 0 0;padding-top:4px}
.radar-tier-320 .radar-card{zoom:0.667}
.radar-tier-240 .radar-card{zoom:0.5}
.radar-settings{display:flex;flex-direction:column;gap:10px;padding:4px 2px;font-size:12px;color:light-dark(#1f2328,#f9fafb)}
.radar-settings label{display:flex;flex-direction:column;gap:3px}
.radar-settings input,.radar-settings select{font:inherit;font-size:12px;padding:4px 6px;border:1px solid light-dark(#d0d7de,#3a3a3c);border-radius:6px;background:light-dark(#ffffff,#2c2c2e);color:inherit}
.radar-settings .row{display:grid;grid-template-columns:1fr 2fr 1.5fr auto;gap:6px;align-items:center}
.radar-settings .bar{display:flex;gap:8px;align-items:center}
.radar-settings button{font:inherit;font-size:12px;padding:4px 10px;border:1px solid light-dark(#d0d7de,#3a3a3c);border-radius:6px;background:transparent;color:inherit;cursor:pointer}
.radar-settings button.primary{background:light-dark(#2563eb,#7aa2f7);border-color:transparent;color:#fff}
.radar-settings .msg{font-size:11px;opacity:.7}
.radar-settings .head{font-size:12px;font-weight:600}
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
                    fetch(path, { cache: 'no-store', signal: ac.signal })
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
                    h('div', { key: 'a1', className: 'radar-exp-flow radar-exp-flow-main' }, '↕ 自适应交换 · 热进冷出'),
                    h('div', { key: 'ram', className: 'radar-exp-layer' }, [
                        h('span', { key: 'n', className: 'radar-exp-name' }, '内存'),
                        h('span', { key: 'c', className: 'radar-exp-nums' }, `${fmtGiB(data.arena_mib)} · 专家工作副本`),
                    ]),
                    h('div', { key: 'a2', className: 'radar-exp-flow' }, '▲ 按需补读 SSD ▸ 内存 ▸ 显存'),
                    h('div', { key: 'ssd', className: 'radar-exp-layer' }, [
                        h('span', { key: 'n', className: 'radar-exp-name' }, 'SSD'),
                        h('span', { key: 'c', className: 'radar-exp-nums' }, !isNil(last?.file_blobs) && last.file_blobs > 0
                            ? `源文件 · 上次流入 ${fmtInt(last.file_blobs)} 块${!isNil(last.file_mb) ? ` / ${Math.round(last.file_mb)} MB` : ''}`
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
         * Settings page on the plugin page (plugins.bundle.config): server rows
         * with masked keys, the tier select and the poll interval. Writes go
         * through the host config form (profile patch layer); volatile fields
         * apply hot, so saving needs no restart.
         */
        function RadarSettings({ ctx }) {
            const form = React.useMemo(() => {
                try {
                    const forms = ctx?.configForms ?? (typeof ctx?.get === 'function' ? ctx.get('configForms') : undefined);
                    return (forms && typeof forms.get === 'function' ? forms.get('dsh-strata-radar') : null) || null;
                }
                catch {
                    return null;
                }
            }, [ctx]);
            const read = React.useCallback(() => {
                const snap = form && typeof form.getSnapshot === 'function' ? form.getSnapshot() : null;
                const values = (snap && (snap.value ?? snap.values ?? snap.config)) || {};
                return { snap, values };
            }, [form]);
            const [state, setState] = React.useState(read);
            React.useEffect(() => (form && typeof form.subscribe === 'function' ? form.subscribe(() => setState(read())) : undefined), [form, read]);
            const [draft, setDraft] = React.useState(null);
            const [msg, setMsg] = React.useState('');
            const values = state.values ?? {};
            const current = draft ?? {
                size: typeof values.size === 'string' ? values.size : '260',
                pollMs: Number.isFinite(Number(values.pollMs)) ? Number(values.pollMs) : 1000,
                servers: Array.isArray(values.servers)
                    ? values.servers.map((server) => ({ name: server?.name ?? '', url: server?.url ?? '', apiKey: server?.apiKey ?? '' }))
                    : [],
            };
            const setRow = (index, field, value) => {
                const servers = current.servers.slice();
                servers[index] = { ...servers[index], [field]: value };
                setDraft({ ...current, servers });
            };
            const save = async () => {
                try {
                    const ops = [
                        { op: 'set', path: ['size'], value: current.size },
                        { op: 'set', path: ['pollMs'], value: Math.min(10000, Math.max(500, Number(current.pollMs) || 1000)) },
                        { op: 'set', path: ['servers'], value: current.servers },
                    ];
                    const accepted = await form.mutate(ops, state.snap?.revision);
                    setMsg(accepted === false ? '保存被拒：版本冲突，请重试' : '已保存，即时生效');
                    setDraft(null);
                }
                catch (error) {
                    setMsg('保存失败：' + (error instanceof Error ? error.message : String(error)));
                }
            };
            return h('div', { className: 'radar-settings' }, [
                h('div', { key: 'h', className: 'head' }, 'Strata 雷达设置'),
                ...current.servers.map((server, index) => h('div', { key: 's' + index, className: 'row' }, [
                    h('input', { key: 'n', value: server.name, placeholder: '名称', onChange: (event) => setRow(index, 'name', event.target.value) }),
                    h('input', { key: 'u', value: server.url, placeholder: 'http://127.0.0.1:8088', onChange: (event) => setRow(index, 'url', event.target.value) }),
                    h('input', { key: 'k', type: 'password', value: server.apiKey, placeholder: 'API 密钥', onChange: (event) => setRow(index, 'apiKey', event.target.value) }),
                    h('button', { key: 'd', onClick: () => setDraft({ ...current, servers: current.servers.filter((_, i) => i !== index) }) }, '删除'),
                ])),
                h('div', { key: 'add' }, h('button', { onClick: () => setDraft({ ...current, servers: [...current.servers, { name: '', url: '', apiKey: '' }] }) }, '＋ 添加服务器')),
                h('label', { key: 'size' }, '卡片尺寸档', h('select', { value: current.size, onChange: (event) => setDraft({ ...current, size: event.target.value }) }, [
                    h('option', { key: 'full', value: 'full' }, '全宽 480'),
                    h('option', { key: '320', value: '320' }, '紧凑 320'),
                    h('option', { key: '260', value: '260' }, '默认 260'),
                    h('option', { key: '240', value: '240' }, '缩略 240'),
                ])),
                h('label', { key: 'poll' }, '轮询间隔（毫秒，500–10000）', h('input', {
                    type: 'number',
                    min: 500,
                    max: 10000,
                    step: 100,
                    value: current.pollMs,
                    onChange: (event) => setDraft({ ...current, pollMs: event.target.value }),
                })),
                h('div', { key: 'bar', className: 'bar' }, [
                    h('button', { key: 'save', className: 'primary', onClick: save }, '保存'),
                    h('button', { key: 'reset', onClick: () => { setDraft(null); setMsg(''); } }, '重置'),
                    h('span', { key: 'm', className: 'msg' }, msg || (form ? '' : '宿主未提供配置表单——重启应用后宿主 Config 生效才有此项')),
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