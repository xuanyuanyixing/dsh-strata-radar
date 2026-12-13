import { buildNone, buildSummary } from './lib/summary.js';

export const name = 'dsh-strata-radar';

/**
 * The service this plugin needs.
 *
 * The web server is *declared*, not looked up: the composition creates it
 * after a plugin module is loaded, so a plugin that asks the context for it
 * at apply time can get nothing back and quietly never claim its route.
 */
export const inject = ['webServer'];

/** A stalled Strata must not stall the panel: give up after this long. */
const TIMEOUT_MS = 3000;
/** Liveness probes are lighter and may be shorter. */
const PROBE_TIMEOUT_MS = 1500;

/**
 * The configured Strata instances: `config.servers`, a list of
 * `{ name, url, apiKey }` entries coming from the profile's patch layer.
 * A broken entry is skipped. No default address stands in: when nothing is
 * configured the route reports nothing to probe instead of guessing a port
 * (a guessed port once answered the wrong service on this machine).
 */
function resolveServers(config) {
    const entries = Array.isArray(config?.servers) ? config.servers : [];
    const servers = [];
    for (const entry of entries) {
        const name = typeof entry?.name === 'string' ? entry.name.trim() : '';
        const url = typeof entry?.url === 'string' ? entry.url.trim() : '';
        if (name === '' || !/^https?:\/\//i.test(url))
            continue;
        if (servers.some((server) => server.name === name))
            continue;
        const apiKey = typeof entry?.apiKey === 'string' ? entry.apiKey.trim() : '';
        servers.push({ name, url: url.replace(/\/+$/, ''), apiKey });
    }
    return servers;
}

/** Read one JSON endpoint of the given Strata. */
async function readJson(base, path, apiKey, timeoutMs) {
    const response = await fetch(`${base}${path}`, {
        signal: AbortSignal.timeout(timeoutMs ?? TIMEOUT_MS),
        headers: apiKey
            ? { accept: 'application/json', authorization: `Bearer ${apiKey}` }
            : { accept: 'application/json' },
    });
    if (!response.ok)
        throw new Error(`${path} answered HTTP ${response.status}`);
    return await response.json();
}

/** Send a JSON response with no-store caching. */
function sendJson(response, status, body) {
    response.writeHead(status, {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
    });
    response.end(JSON.stringify(body));
}

/** Whether the request comes from the page this server served. */
function sameOrigin(request) {
    const origin = request.headers.origin;
    const host = request.headers.host;
    if (origin === undefined)
        return true;
    if (host === undefined)
        return false;
    return origin === `http://${host}` || origin === `https://${host}`;
}

/**
 * Host half of the bundle: one read-only route that carries Strata's live
 * numbers to the browser. The panel talks to this route instead of Strata
 * itself, so the browser never needs a cross-origin grant from Strata.
 *
 * Every request probes all configured servers with `/health` and follows the
 * first that answers, unless `?server=<name>` pins one. When nothing answers
 * the payload says so, distinguishing an absence after a server was seen
 * (`offline`) from one where nothing was ever seen (`undetected`); neither
 * carries a model name, so a stale name never masquerades as live.
 */
/**
 * Standalone floating page. An OS-level window (Electron BrowserWindow, or a
 * popup) can load this URL and show the card by itself: it polls the same
 * /strata/radar route and renders a compact card, so the data stays live even
 * when the DSH window is minimized.
 */
const FLOATING_HTML = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>Strata 雷达 · 浮窗</title>
<style>
:root{color-scheme:light dark}
body{margin:0;background:light-dark(#f5f5f7,#17181a);font:12px/1.5 system-ui,"Microsoft YaHei",sans-serif;color:light-dark(#1f2328,#e6e6e6)}
.card{max-width:480px;margin:10px auto;padding:12px 14px;border:1px solid light-dark(#d0d7de,#3a3a3c);border-radius:10px;background:light-dark(#ffffff,#2c2c2e)}
.head{display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap}
.chip{font-size:12px;font-weight:600;padding:1px 8px;border-radius:999px}
.chip-idle{background:light-dark(#dcfce7,rgba(34,197,94,.16));color:light-dark(#166534,#22c55e)}
.chip-unload{background:light-dark(#f3f4f6,rgba(161,161,170,.16));color:light-dark(#4b5563,#c9c9d1)}
.panelL{border:1px solid light-dark(#d0d7de,#3a3a3c);border-radius:8px;padding:8px 10px}
.ttl{font-size:12px;opacity:.65;margin-bottom:4px}
.pct{font-size:16px;font-weight:700;font-variant-numeric:tabular-nums}
.bar{height:5px;border-radius:3px;background:light-dark(#e5e7eb,#3f3f46);overflow:hidden;margin:4px 0}
.bar>i{display:block;height:100%;border-radius:3px;background:light-dark(#0369a1,#38bdf8)}
.chip-gen{background:light-dark(#fdf0d5,rgba(245,158,11,.16));color:light-dark(#92400e,#f59e0b)}
.chip-read{background:light-dark(#e0f2fe,rgba(56,189,248,.16));color:light-dark(#0369a1,#38bdf8)}
.model{font-weight:600}
.port{margin-left:auto;font-size:12px;opacity:.65}
.speeds{display:flex;justify-content:space-between;gap:12px}
.col{display:flex;flex-direction:column;gap:2px;min-width:0}
.num{font-size:36px;font-weight:800;line-height:1;font-variant-numeric:tabular-nums}
.num small{font-size:13px;font-weight:500;opacity:.6;margin-left:3px}
.sub{font-size:12px;opacity:.65}
.range{font-size:12px;opacity:.65;font-variant-numeric:tabular-nums}
svg{width:100%;height:32px;display:block;margin:8px 0 2px}
.note{font-size:12px;opacity:.65}
.sep{border-top:1px solid light-dark(#e5e7eb,#33363a);margin-top:8px;padding-top:6px}
.exp{font-size:12px;font-variant-numeric:tabular-nums}
.cols{display:flex;gap:10px;align-items:flex-start}
.colL{flex:1 1 56%;min-width:0}
.colR{flex:1 1 44%;min-width:0;display:flex;flex-direction:column;gap:8px}
.mini{border:1px solid light-dark(#d0d7de,#3a3a3c);border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:2px}
.mini .ml{font-size:12px;opacity:.65}
.mini .mv{font-size:16px;font-weight:700;font-variant-numeric:tabular-nums}
.mini .mu{font-size:12px;font-weight:500;opacity:.65;margin-left:3px}
.mini .ms{font-size:12px;opacity:.65;font-variant-numeric:tabular-nums}
.mini svg{width:100%;height:16px;display:block;margin-top:4px}
.foot{font-size:12px;opacity:.65;font-variant-numeric:tabular-nums}
.prog-track{height:6px;border-radius:3px;background:light-dark(#e5e7eb,#3f3f46);overflow:hidden;margin-top:4px}
.prog-fill{height:100%;border-radius:3px;background:light-dark(#0369a1,#38bdf8)}
.empty{padding:6px 0;opacity:.7}
</style>
</head>
<body>
<div class="card" id="c"><div class="empty">加载中…</div></div>
<script>
var fmt = function (n) { return n == null ? '—' : Math.round(n).toLocaleString('en-US'); };
function spark(v) {
    var a = (v || []).map(function (x) { return x == null ? 0 : x; });
    if (a.length < 2) return { line: '', area: '' };
    var top = Math.max(1, Math.max.apply(null, a));
    var p = a.map(function (x, i) { return [(i / (a.length - 1)) * 100, 30 - (x / top) * 26]; });
    var line = p.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('');
    return { line: line, area: line + 'L100,32L0,32Z' };
}
function mrg(range, live) {
    if (live == null) return range;
    if (!range || range.min == null) return { min: live, max: live };
    return { min: Math.min(range.min, live), max: Math.max(range.max, live) };
}
function fmtRate(mb) { if (mb == null) return null; return mb >= 1000 ? (mb / 1024).toFixed(2) + ' GB/s' : mb.toFixed(mb < 10 ? 1 : 0) + ' MB/s'; }
function fmtRateNum(mb) { return mb >= 1000 ? { num: (mb / 1024).toFixed(2), unit: 'GB/s' } : { num: mb.toFixed(mb < 10 ? 1 : 0), unit: 'MB/s' }; }
function miniSpark(values) {
    var a = (values || []).map(function (x) { return x == null ? 0 : x; });
    var col = 'light-dark(#0369a1,#38bdf8)';
    if (a.length < 2) return '<svg viewBox="0 0 100 16" preserveAspectRatio="none"><path d="M0,15 H100" fill="none" style="stroke:light-dark(#d4d4d8,#3f3f46)" stroke-width="1" vector-effect="non-scaling-stroke"/></svg>';
    var top = Math.max(1, Math.max.apply(null, a));
    var pts = a.map(function (x, i) { return [(i / (a.length - 1)) * 100, 14 - (x / top) * 12]; });
    var line = pts.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('');
    return '<svg viewBox="0 0 100 16" preserveAspectRatio="none"><path d="' + line + 'L100,16L0,16Z" style="fill:' + col + ';opacity:0.12"/><path d="' + line + '" fill="none" style="stroke:' + col + '" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>';
}
function miniCard(label, value, sub, spark) {
    return '<div class="mini"><div class="ml">' + label + '</div>' + value + '<div class="ms">' + sub + '</div>' + spark + '</div>';
}
function render(d) {
    if (!d) return;
    if (d.state === 'undetected') {
        document.getElementById('c').innerHTML = '<div class="empty">未检测到：' + ((d.probes || []).map(function (p) { return p.url + ' 无应答'; }).join(' · ') || '无配置端口') + '</div>';
        return;
    }
    var st = d.state === 'offline' ? 'undetected' : d.state;
    var chip = st === 'generating' ? 'chip-gen' : st === 'reading' ? 'chip-read' : st === 'unloaded' ? 'chip-unload' : 'chip-idle';
    var word = st === 'generating' ? '生成中' : st === 'reading' ? '读提示词' : st === 'unloaded' ? '已卸载' : '空闲';
    if (st === 'unloaded') {
        document.getElementById('c').innerHTML = '<div class="head"><span class="chip chip-unload">已卸载</span><span class="model">' + (d.model || '') + '</span><span class="port">' + (d.serverUrl ? String(d.serverUrl).replace(/^https?:\\/\\//, '') : '') + '</span></div><div class="empty">模型已卸载——权重与专家已释放，下一次请求会自动重新加载。</div>';
        return;
    }
    var g = spark(d.history && d.history.tok_s);
    var p = spark(d.history && d.history.prefill_tok_s);
    var run = d.run || {};
    var pcie = d.pcie || {};
    var disk = d.disk || {};
    var rd = mrg(d.speed_range && d.speed_range.decode, d.tok_s);
    var rp = mrg(d.speed_range && d.speed_range.prefill, run.prefill_tok_s);
    var last = d.last_request || null;
    var ex = d.experts || {};
    var pct = ex.resident != null && ex.total ? Math.round((ex.resident / ex.total) * 100) + '%' : '—';
    var ssd = last && last.file_blobs > 0
        ? '上次流入 ' + fmt(last.file_blobs) + ' 块' + (last.file_mb != null ? ' / ' + Math.round(last.file_mb) + ' MB' : '')
        : '无补读';
    document.getElementById('c').innerHTML =
        '<div class="head"><span class="chip ' + chip + '">' + word + '</span>'
        + '<span class="model">' + (d.model || '') + '</span>'
        + '<span class="port">' + (d.serverUrl ? String(d.serverUrl).replace(/^https?:\\/\\//, '') : '') + (d.engine ? ' · 引擎 ' + d.engine : '') + '</span></div>'
        + (st === 'reading' && d.prompt_read != null && d.prompt_total ? '<div class="prog"><div class="sub">正在读提示词 ' + fmt(d.prompt_read) + ' / ' + fmt(d.prompt_total) + '</div><div class="prog-track"><div class="prog-fill" style="width:' + Math.min(100, Math.round((d.prompt_read / d.prompt_total) * 100)) + '%"></div></div></div>' : '')
        + '<div class="speeds">'
        + '<div class="col"><span class="num">' + (d.tok_s == null ? '—' : d.tok_s.toFixed(1)) + '<small>t/s</small></span>'
        + '<span class="sub">' + (st === 'generating' ? 'Decode · 当前' : 'Decode · 本轮均值') + '</span>'
        + '<span class="range">' + (rd && rd.min != null ? '最低 ' + Math.round(rd.min) + ' · 最高 ' + Math.round(rd.max) : '') + '</span></div>'
        + '<div class="col" style="text-align:right"><span class="num">' + (run.prefill_tok_s == null ? '—' : fmt(run.prefill_tok_s)) + '<small>t/s</small></span>'
        + '<span class="sub">' + (st === 'reading' || st === 'generating' ? 'Prefill · 本请求' : 'Prefill · 本轮均值') + '</span>'
        + '<span class="range">' + (rp && rp.min != null ? '最低 ' + Math.round(rp.min) + ' · 最高 ' + Math.round(rp.max) : '') + '</span></div></div>'
        + '<svg viewBox="0 0 100 32" preserveAspectRatio="none" aria-label="速度曲线">'
        + '<g style="color:light-dark(#b45309,#f59e0b)"><path d="' + g.area + '" fill="currentColor" opacity="0.12"/><path d="' + g.line + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></g>'
        + '<g style="color:light-dark(#0ea5e9,#38bdf8)"><path d="' + p.area + '" fill="currentColor" opacity="0.12"/><path d="' + p.line + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></g></svg>'
        + '<div class="note" style="display:flex;align-items:center;flex-wrap:wrap;row-gap:2px"><span style="color:light-dark(#b45309,#f59e0b);display:inline-flex;align-items:center"><svg width="18" height="6" viewBox="0 0 18 6" aria-hidden="true"><path d="M1 3 H17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span> Decode'
        + ' · '
        + '<span style="color:light-dark(#0ea5e9,#38bdf8);display:inline-flex;align-items:center"><svg width="18" height="6" viewBox="0 0 18 6" aria-hidden="true"><path d="M1 3 H17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span> Prefill'
        + ' · 最近 60 秒 · 缺值画零线</div>'
        + '<div class="sep cols"><div class="colL panelL"><div class="ttl">专家存放</div><div class="ms">显存 <span class="pct">' + pct + '</span></div><div class="bar"><i style="width:' + (ex.resident != null && ex.total ? Math.min(100, Math.round((ex.resident / ex.total) * 100)) : 0) + '%"></i></div><div class="ms">' + fmt(ex.resident) + ' / ' + fmt(ex.total) + ' · ' + (ex.cache_mib != null ? (ex.cache_mib / 1024).toFixed(1) + ' GB' : '—') + '</div><div class="flw" style="font-size:12px;color:light-dark(#0369a1,#38bdf8);margin:2px 0 2px 10px">↕ 自适应交换 · 热进冷出</div><div class="ms">内存 ' + (d.arena_mib != null ? (d.arena_mib / 1024).toFixed(1) + ' GB' : '—') + ' · 专家工作副本</div><div class="flw" style="font-size:12px;opacity:.65;margin:2px 0 2px 10px">▲ 按需补读 · SSD ▸ 内存 ▸ 显存</div><div class="ms">SSD ' + ssd + '</div></div>'
        + '<div class="colR">' + miniCard('PCIe', pcie.rxMb != null ? '<span class="mv">' + fmtRateNum(pcie.rxMb).num + '<span class="mu">' + fmtRateNum(pcie.rxMb).unit + '</span></span>' : '<span class="mv">—</span>', pcie.gen != null && pcie.width != null ? '链路 Gen' + pcie.gen + ' x' + pcie.width : '—', miniSpark(d.history && d.history.pcie_rx)) + miniCard('磁盘读取', disk.readMb != null ? '<span class="mv">' + fmtRateNum(disk.readMb).num + '<span class="mu">' + fmtRateNum(disk.readMb).unit + '</span></span>' : '<span class="mv">—</span>', disk.writeMb != null ? '写入 ' + fmtRate(disk.writeMb) : '—', miniSpark(d.history && d.history.disk_read)) + '</div></div>'
        + '<div class="foot">上一次请求 ' + (last ? last.duration_s.toFixed(1) + ' 秒 · 输出 ' + fmt(last.output_tokens) + ' token · 首字 ' + (last.first_token_s != null ? last.first_token_s.toFixed(1) + ' 秒' : '—') : '—') + ' · 排队 ' + (d.queued == null ? '—' : d.queued) + '</div>';
}
function tick() {
    fetch('/strata/radar', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(render).catch(function (e) {
        document.getElementById('c').innerHTML = '<div class="empty">路由不可用：' + e + '</div>';
    });
}
tick();
setInterval(tick, 1000);
</script>
</body>
</html>`;

export function apply(ctx, config) {
    const servers = resolveServers(config);
    const names = servers.map((server) => server.name);
    /** Server names seen alive at least once since this process started. */
    const seen = new Map();

    ctx.effect(() => ctx.webServer.register({
        kind: 'exact',
        path: '/strata/radar',
        handler: async (request, response) => {
            if (request.method !== 'GET' && request.method !== 'HEAD') {
                sendJson(response, 405, { error: 'method not allowed' });
                return;
            }
            if (!sameOrigin(request)) {
                sendJson(response, 403, { error: 'cross-origin request refused' });
                return;
            }
            const wanted = new URLSearchParams((request.url ?? '').split('?')[1] ?? '').get('server');
            const probes = await Promise.all(servers.map(async (server) => {
                let alive = false;
                try {
                    await readJson(server.url, '/health', server.apiKey, PROBE_TIMEOUT_MS);
                    alive = true;
                }
                catch { /* down: recorded below */ }
                if (alive)
                    seen.set(server.name, Date.now());
                return { name: server.name, url: server.url, alive };
            }));
            const urlOf = (name) => servers.find((server) => server.name === name)?.url ?? null;
            const base = { server: null, serverUrl: null, servers: names, probes };
            let followed = null;
            if (wanted !== null && names.includes(wanted))
                followed = servers.find((server) => server.name === wanted) ?? null;
            else {
                const firstAlive = probes.find((probe) => probe.alive);
                if (firstAlive)
                    followed = servers.find((server) => server.name === firstAlive.name) ?? null;
            }
            const followedAlive = followed !== null
                && probes.some((probe) => probe.name === followed.name && probe.alive);
            if (!followedAlive) {
                // Nothing to follow, or the pinned one is down: name the absence honestly.
                let none = { reason: 'undetected' };
                if (followed !== null && !followedAlive)
                    none = { reason: 'offline', server: followed.name, url: followed.url };
                else {
                    let lastSeen = null;
                    for (const [name, at] of seen) {
                        if (lastSeen === null || at > seen.get(lastSeen))
                            lastSeen = name;
                    }
                    if (lastSeen !== null && names.includes(lastSeen))
                        none = { reason: 'offline', server: lastSeen, url: urlOf(lastSeen) };
                }
                sendJson(response, 200, buildNone(none, base));
                return;
            }
            try {
                const [status, metrics] = await Promise.all([
                    readJson(followed.url, '/status', followed.apiKey),
                    readJson(followed.url, '/metrics', followed.apiKey),
                ]);
                sendJson(response, 200, {
                    ...buildSummary(status, metrics),
                    ...base,
                    server: followed.name,
                    serverUrl: followed.url,
                });
            }
            catch (error) {
                const reason = error instanceof Error ? error.message : String(error);
                sendJson(response, 200, buildNone({ reason: 'offline', server: followed.name, url: followed.url, error }, base));
            }
        },
    }), 'strata-radar: /strata/radar');

    /** Shell probe: can the host process reach Electron's window API (always-on-top windows)? */
    ctx.effect(() => ctx.webServer.register({
        kind: 'exact',
        path: '/strata/radar/shell',
        handler: async (request, response) => {
            let electron = { err: 'unknown' };
            try {
                const mod = await import('electron');
                const e = mod.default ?? mod;
                electron = { browserWindow: typeof e.BrowserWindow === 'function', app: typeof e.app === 'object' };
            }
            catch (error) {
                electron = { err: error instanceof Error ? error.message : String(error) };
            }
            sendJson(response, 200, { processType: process.type ?? null, pid: process.pid, electron });
        },
    }), 'strata-radar: /strata/radar/shell');

    /** The standalone floating page, loadable by any OS-level window. */
    ctx.effect(() => ctx.webServer.register({
        kind: 'exact',
        path: '/strata/radar/floating',
        handler: async (request, response) => {
            response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
            response.end(FLOATING_HTML);
        },
    }), 'strata-radar: /strata/radar/floating');
}