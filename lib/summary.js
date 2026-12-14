/**
 * Build the compact Strata summary the GUI panel renders.
 *
 * Pure functions: the parsed JSON payloads of Strata's `/status` and
 * `/metrics` endpoints go in, one plain summary object comes out. Every
 * field of Strata's answer is optional, so every read here is defensive: a
 * missing number becomes null, never NaN and never an exception.
 */

/** A finite number, or null when the value is absent or not a number. */
function num(value) {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** A non-empty string, or null otherwise. */
function str(value) {
    return typeof value === 'string' && value !== '' ? value : null;
}

/** The newest request row, or null when Strata has no history yet. */
function lastRequest(requests) {
    if (!Array.isArray(requests) || requests.length === 0)
        return null;
    /** Strata returns the newest request first (server.py reverses the deque), so [0] is the last request. */
    const row = requests[0] ?? {};
    const promptTokens = num(row.prompt_tokens);
    const promptMs = num(row.prompt_ms);
    return {
        duration_s: num(row.duration_s),
        prompt_tokens: promptTokens,
        output_tokens: num(row.output_tokens),
        first_token_s: num(row.first_engine_token_s),
        decode_tok_s: num(row.decode_tok_s),
        // The read rate of this request, when the engine reported both halves.
        prefill_tok_s: promptTokens !== null && promptMs !== null && promptMs > 0
            ? Math.round(promptTokens / (promptMs / 1000))
            : null,
        ram_blobs: num(row.ram_blobs),
        file_blobs: num(row.file_blobs),
        file_mb: num(row.file_mb),
    };
}

/** A numeric history series, null-safe, capped to the newest 60 samples. */
function series(history, key) {
    const raw = Array.isArray(history?.[key]) ? history[key] : [];
    return raw.slice(-60).map((value) => num(value));
}

/** PCIe link + to-GPU traffic: fields live under metrics.hardware; the slowest card's link when a bottleneck is named. */
function pcieInfo(metrics) {
    const hw = metrics?.hardware ?? metrics ?? {};
    const bn = hw.gpu_pcie_bottleneck ?? null;
    return {
        gen: num(bn?.gen ?? hw.gpu_pcie_gen),
        width: num(bn?.width ?? hw.gpu_pcie_width),
        rxMb: num(hw.gpu_pcie_rx_mb),
        bottleneck: bn,
    };
}

/** Disk read/write rates in MB/s, null when telemetry cannot read them. */
function diskInfo(metrics) {
    const hw = metrics?.hardware ?? metrics ?? {};
    return { readMb: num(hw.disk_read_mb), writeMb: num(hw.disk_write_mb) };
}

/**
 * Min/max decode and prefill speeds over every request row the server kept
 * (up to 500) — the official monitor's window, so idle time no longer wipes
 * the line. Prefill counts only the tokens actually read, not the cached
 * prefix, matching the official figure.
 */
function speedRange(requests) {
    const rows = Array.isArray(requests) ? requests : [];
    const decode = [];
    const prefill = [];
    for (const row of rows) {
        const d = num(row?.decode_tok_s);
        if (d !== null && d > 0)
            decode.push(d);
        const read = num(row?.prompt_tokens);
        const ms = num(row?.prompt_ms);
        if (read !== null && ms !== null && ms > 0) {
            const fresh = read - (num(row?.reused) ?? 0);
            if (fresh > 0)
                prefill.push(fresh / (ms / 1000));
        }
    }
    const pair = (list) => list.length
        ? { min: Math.min(...list), max: Math.max(...list), n: list.length }
        : { min: null, max: null, n: 0 };
    return { decode: pair(decode), prefill: pair(prefill) };
}

/**
 * The run's averages from the server's totals, token-weighted — the same
 * figures the official Strata monitor shows while idle (not the last request).
 */
function runAverages(totals) {
    const outputTokens = num(totals?.output_tokens);
    const decodeMs = num(totals?.decode_ms);
    const promptTokens = num(totals?.prompt_tokens);
    const reused = num(totals?.reused) ?? 0;
    const promptMs = num(totals?.prompt_ms);
    return {
        decode_tok_s: outputTokens !== null && decodeMs !== null && decodeMs > 0
            ? outputTokens / (decodeMs / 1000)
            : null,
        prefill_tok_s: promptTokens !== null && promptMs !== null && promptMs > 0 && promptTokens - reused > 0
            ? (promptTokens - reused) / (promptMs / 1000)
            : null,
    };
}

/**
 * @param {object} status parsed body of Strata's `/status`
 * @param {object} metrics parsed body of Strata's `/metrics`
 */
export function buildSummary(status, metrics) {
    const engine = metrics?.engine ?? {};
    const live = metrics?.live ?? {};
    const state = str(live?.state) ?? 'idle';
    return {
        ok: true,
        state,
        queued: num(live?.queued) ?? num(status?.queued) ?? 0,
        prompt_read: num(live?.prompt_read),
        prompt_total: num(live?.prompt_total),
        generated: num(live?.generated) ?? num(status?.generated),
        prompt_tokens: num(live?.prompt_tokens) ?? num(status?.prompt_tokens),
        elapsed_s: num(live?.elapsed_s) ?? num(status?.elapsed_s),
        tok_s: num(live?.tok_s) ?? num(status?.tokens_per_s),
        tok_s_mean: num(live?.tok_s_mean) ?? num(status?.tokens_per_s_mean),
        prefill_tok_s: num(live?.prefill_tok_s_mean),
        model: str(engine?.model),
        engine: str(engine?.version) ?? str(engine?.engine),
        context: num(engine?.context) ?? num(engine?.max_context),
        experts: {
            resident: num(engine?.expert_slots),
            total: num(engine?.experts),
            cache_mib: num(engine?.expert_cache_mib),
        },
        arena_mib: num(engine?.arena_mib),
        run: runAverages(metrics?.totals),
        speed_range: speedRange(metrics?.requests),
        last_request: lastRequest(metrics?.requests),
        history: {
            tok_s: series(metrics?.history, 'tok_s'),
            prefill_tok_s: series(metrics?.history, 'prefill_tok_s_mean'),
            pcie_rx: series(metrics?.history, 'gpu_pcie_rx_mb'),
            disk_read: series(metrics?.history, 'disk_read_mb'),
        },
        pcie: pcieInfo(metrics),
        disk: diskInfo(metrics),
    };
}

/**
 * The summary of an absence: the panel shows 未检测到 instead of pretending
 * the model is idle. No model name travels with it, so a stale name never
 * masquerades as live.
 * @param {{ reason: 'offline' | 'undetected', server?: string | null, url?: string | null, error?: string }} none
 * @param {object} base the resolved server/serverUrl/servers/probes fields
 */
export function buildNone(none, base) {
    return {
        ok: false,
        state: none.reason === 'offline' ? 'offline' : 'undetected',
        none_server: none.server ?? null,
        none_url: none.url ?? null,
        error: none.error ?? null,
        queued: 0,
        prompt_read: null,
        prompt_total: null,
        generated: null,
        prompt_tokens: null,
        elapsed_s: null,
        tok_s: null,
        tok_s_mean: null,
        prefill_tok_s: null,
        model: null,
        engine: null,
        context: null,
        experts: { resident: null, total: null, cache_mib: null },
        arena_mib: null,
        run: { decode_tok_s: null, prefill_tok_s: null },
        speed_range: { decode: { min: null, max: null, n: 0 }, prefill: { min: null, max: null, n: 0 } },
        last_request: null,
        history: { tok_s: [], prefill_tok_s: [], pcie_rx: [], disk_read: [] },
        pcie: { gen: null, width: null, rxMb: null, bottleneck: null },
        disk: { readMb: null, writeMb: null },
        ...base,
    };
}