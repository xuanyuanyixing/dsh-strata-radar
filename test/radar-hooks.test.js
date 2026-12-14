// Regression test for the "pill silently vanished" class of bug.
//
// History: when new useState/useEffect hooks were added AFTER a conditional
// early return (e.g. `if (data === null) return ...`), the first render
// (data null) executed fewer hooks than the second render (data set), so React
// threw "Rendered more hooks than during the previous render" and the whole
// dock slot disappeared with no visible error.
//
// This test renders the registered component twice with a mock React — once
// with data === null, once with a payload injected into the first hook — and
// asserts the hook count is identical across the two renders. If a future
// change places a hook after a conditional early return again, the count
// changes (or the mock throws) and this test fails.
import { test } from 'node:test';
import assert from 'node:assert';

test('RadarPill hook order is stable across data-null and data-set renders', async () => {
  // client.js registers its module factory through window.__ModuleLoader__.
  globalThis.window = { __ModuleLoader__: { load: (m) => { globalThis.__mod = m; } } };
  await import(new URL('../client.js', import.meta.url).href);

  let prevLen = null;
  let hooks = null;
  const track = (slot) => {
    hooks.idx += 1;
    if (prevLen !== null && hooks.idx > prevLen) {
      throw new Error(
        `Rendered more hooks than during the previous render (at hook #${hooks.idx}, prev=${prevLen})`,
      );
    }
    if (hooks.list.length < hooks.idx) hooks.list.push(slot);
    return hooks.list[hooks.idx - 1];
  };
  const React = {
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
    useState: (initial) => {
      const slot = track({ v: typeof initial === 'function' ? initial() : initial });
      return [slot.v, () => {}];
    },
    useRef: (init) => track({ current: init === undefined ? null : init }),
    useEffect: () => { track({}); },
    useLayoutEffect: () => { track({}); },
    useMemo: (fn) => track({ v: fn() }).v,
    useCallback: (fn) => { track({ v: fn }); return fn; },
  };
  const req = (name) => (name === 'react' ? React : {});
  const mod = globalThis.__mod.factory(req);

  const registered = [];
  const ctx = {
    slots: {
      inject: (slot, get) => { registered.push(get()); },
      register: (meta, comp) => ({ meta, comp }),
    },
    effect: (fn) => fn(),
    on: () => {},
  };
  mod.apply(ctx, undefined);

  const comp = registered[0] && registered[0].comp;
  assert.ok(comp, 'a component was registered into the dock slot');

  // Render the wrapper, then the real component it returns (if any), so hooks
  // declared by either level are counted.
  const renderOnce = (props) => {
    const el = comp(props);
    return el && typeof el.type === 'function' ? el.type(el.props) : el;
  };

  // Render 1: data is null (initial state, before any poll resolves).
  hooks = { idx: 0, list: [] };
  renderOnce({ sessionId: 'test-session' });
  const count1 = hooks.list.length;
  assert.ok(count1 > 0, 'the component declares hooks');

  // Render 2: a payload arrives. Inject it into the first hook (the data state)
  // and reset the cursor while keeping the same slot list, exactly as React
  // would on a re-render.
  prevLen = count1;
  hooks.list[0] = {
    v: {
      ok: true, state: 'idle', servers: [], probes: [], server: null, serverUrl: null,
      experts: {}, run: {},
      speed_range: { decode: { min: null, max: null }, prefill: { min: null, max: null } },
      history: { tok_s: [], prefill_tok_s: [], pcie_rx: [], disk_read: [] },
      last_request: null, queued: 0,
    },
  };
  hooks = { idx: 0, list: hooks.list };
  renderOnce({ sessionId: 'test-session' });
  const count2 = hooks.idx;

  assert.strictEqual(
    count2,
    count1,
    `hook count changed between renders (${count1} -> ${count2}); a hook was likely placed after a conditional early return`,
  );
});