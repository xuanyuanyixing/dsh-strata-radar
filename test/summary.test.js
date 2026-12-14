import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNone, buildSummary } from '../lib/summary.js';

test('buildSummary maps the live fields', () => {
    const summary = buildSummary(
        { busy: true, queued: 0, tokens_per_s: 233, tokens_per_s_mean: 229.8 },
        {
            engine: { model: 'm', version: '0.1.77', expert_slots: 4932, experts: 10240, expert_cache_mib: 8014, arena_mib: 13879 },
            live: { state: 'generating', tok_s: 233, tok_s_mean: 229.8, prefill_tok_s_mean: 7158, queued: 0 },
            requests: [{ duration_s: 12.4, prompt_tokens: 9000, prompt_ms: 1200, output_tokens: 1830, first_engine_token_s: 0.9, decode_tok_s: 233, ram_blobs: 3, file_blobs: 214, file_mb: 291 }, { duration_s: 99.9, prompt_tokens: 100, prompt_ms: 100, output_tokens: 5, first_engine_token_s: 0.1, decode_tok_s: 50, ram_blobs: 0, file_blobs: 0, file_mb: 0 }],
            history: {
                tok_s: [230, 233],
                prefill_tok_s_mean: [null, 7158],
                gpu_pcie_rx_mb: [2130, 2130],
                disk_read_mb: [0.1, 0.1],
            },
            gpu_pcie_gen: 4,
            gpu_pcie_width: 16,
            gpu_pcie_rx_mb: 2130,
            disk_read_mb: 0.1,
            disk_write_mb: 0.3,
            totals: { output_tokens: 9000, decode_ms: 38626, prompt_tokens: 9000, reused: 0, prompt_ms: 1200 },
        });
    assert.equal(summary.state, 'generating');
    assert.equal(summary.tok_s, 233);
    assert.equal(summary.experts.resident, 4932);
    assert.equal(summary.last_request.prefill_tok_s, 7500);
    assert.equal(summary.last_request.duration_s, 12.4);
    assert.equal(summary.run.decode_tok_s, 9000 / (38626 / 1000));
    assert.equal(summary.run.prefill_tok_s, 7500);
    assert.equal(summary.speed_range.decode.min, 50);
    assert.equal(summary.speed_range.decode.max, 233);
    assert.equal(summary.speed_range.prefill.min, 1000);
    assert.equal(summary.pcie.gen, 4);
    assert.equal(summary.pcie.width, 16);
    assert.equal(summary.pcie.rxMb, 2130);
    assert.equal(summary.disk.readMb, 0.1);
    assert.equal(summary.disk.writeMb, 0.3);
    assert.equal(summary.history.pcie_rx.length, 2);
    assert.equal(summary.history.disk_read.length, 2);
    assert.equal(summary.history.prefill_tok_s[0], null);
});

test('buildSummary survives an empty payload', () => {
    const summary = buildSummary({}, {});
    assert.equal(summary.state, 'idle');
    assert.equal(summary.model, null);
    assert.deepEqual(summary.history, { tok_s: [], prefill_tok_s: [], pcie_rx: [], disk_read: [] });
    assert.deepEqual(summary.run, { decode_tok_s: null, prefill_tok_s: null });
});

test('buildNone carries no model name', () => {
    const none = buildNone({ reason: 'undetected' }, { server: null, serverUrl: null, servers: ['a'], probes: [] });
    assert.equal(none.state, 'undetected');
    assert.equal(none.model, null);
});