import { buildNone, buildSummary } from './lib/summary.js';
import z from '@deepseek-ai/schemastery';

export const name = 'dsh-strata-radar';

/**
 * Editable configuration, exposed to DSH's settings forms (profile patch layer).
 * Every field is volatile: a saved change is committed into the running plugin
 * and read at use time, so it reaches the next request without a restart.
 */
const vol = (field) => (typeof field.volatile === 'function' ? field.volatile() : field);
export const Config = z.object({
    size: vol(z.union([
        z.const('full').description('全宽 480'),
        z.const('320').description('紧凑 320'),
        z.const('260').description('默认 260'),
        z.const('240').description('缩略 240'),
    ]).default('260').description('卡片尺寸档')),
    pollMs: vol(z.number().min(500).max(10000).default(1000).description('轮询间隔，毫秒')),
    servers: vol(z.array(z.object({
        name: z.string().default('').description('名称'),
        url: z.string().default('').description('地址'),
        apiKey: z.string().default('').description('API 密钥'),
    })).default([]).description('Strata 服务器列表')),
});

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
const keyCache = new Map();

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
        const rawKey = entry?.apiKey;
        let apiKey = typeof rawKey === 'string' ? rawKey.trim() : '';
        // null is the client's "unchanged" sentinel for sealed (key-not-echoed)
        // rows: reuse the last key seen for this name so renaming a row never
        // wipes the key. Explicit empty string still means "no key".
        if (rawKey === null && apiKey === '')
            apiKey = keyCache.get(name) ?? '';
        else if (apiKey !== '')
            keyCache.set(name, apiKey);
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

/** Volatile config fields arrive as references with a get() method; plain values pass through. */
function readConfigField(value) {
    return value !== null && typeof value === 'object' && typeof value.get === 'function' ? value.get() : value;
}

export function apply(ctx, config) {
    /** Read every volatile field at use time so a saved change reaches the next request without a restart. */
    const readServers = () => resolveServers({ servers: readConfigField(config?.servers) });
    const readSize = () => {
        const value = readConfigField(config?.size);
        return ['full', '320', '260', '240'].includes(value) ? value : '260';
    };
    const readPollMs = () => {
        const value = readConfigField(config?.pollMs);
        return Number.isFinite(value) && value >= 500 && value <= 10000 ? Math.round(value) : 1000;
    };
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
            const servers = readServers();
            const names = servers.map((server) => server.name);
            const probes = await Promise.all(servers.map(async (server) => {
                let alive = false;
                try {
                    await readJson(server.url, '/health', server.apiKey, PROBE_TIMEOUT_MS);
                    alive = true;
                }
                catch { /* down: recorded below */ }
                if (alive)
                    seen.set(server.name, Date.now());
                return { name: server.name, url: server.url, alive, keyHint: server.apiKey ? server.apiKey.slice(-4) : null };
            }));
            const urlOf = (name) => servers.find((server) => server.name === name)?.url ?? null;
            const base = { server: null, serverUrl: null, servers: names, probes, size: readSize(), pollMs: readPollMs() };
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
                    readJson(followed.url, '/metrics?requests=all', followed.apiKey),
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
                sendJson(response, 200, buildNone({ reason: 'offline', server: followed.name, url: followed.url, error: reason }, base));
            }
        },
    }), 'strata-radar: /strata/radar');

    /** Connection test for the settings page: probes an arbitrary URL server-side, so the browser never needs a CORS grant from Strata. */
    ctx.effect(() => ctx.webServer.register({
        kind: 'exact',
        path: '/strata/radar/probe',
        handler: async (request, response) => {
            if (request.method !== 'GET' && request.method !== 'HEAD') {
                sendJson(response, 405, { error: 'method not allowed' });
                return;
            }
            if (!sameOrigin(request)) {
                sendJson(response, 403, { error: 'cross-origin request refused' });
                return;
            }
            const target = (new URLSearchParams((request.url ?? '').split('?')[1] ?? '').get('url') ?? '').trim().replace(/\/+$/, '');
            if (!/^https?:\/\//i.test(target)) {
                sendJson(response, 200, { ok: false, error: '地址需以 http:// 或 https:// 开头' });
                return;
            }
            const known = resolveServers({ servers: readConfigField(config?.servers) }).find((server) => server.url === target);
            const started = Date.now();
            try {
                await readJson(target, '/health', known?.apiKey ?? '', PROBE_TIMEOUT_MS);
                sendJson(response, 200, { ok: true, ms: Date.now() - started });
            }
            catch (error) {
                sendJson(response, 200, { ok: false, ms: Date.now() - started, error: error instanceof Error ? error.message : String(error) });
            }
        },
    }), 'strata-radar: /strata/radar/probe');
}