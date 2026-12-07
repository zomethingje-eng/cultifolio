/**
 * Round 231 (docs/REVIEW-ROUND-231.md; docs/GATE-FAILURES.md): the guard for r69w W2's timeout, seen twice in a whole unit
 * run (round 214's, 6 December 2026, and rounds 180 and 219 before it, each "Test timed out in 20000ms"; passing alone).
 *
 * Measured: the test's thousand pulls took 15.5 s alone and 15.8 s under the whole suite, of which the counter's ask and
 * settle took 0.02 to 0.17 ms a pull, the same over the first and the last hundred. The rest was the shared fake bucket's
 * wait, `setTimeout(r, Math.random() * 3)`, which on Windows waits for the system clock's tick, about 15.5 ms whatever
 * the delay: one timer a pull. The vault's pull is not slow; the test spent its time waiting on a timer that ordered
 * nothing, since its pulls run one after another. Proves:
 *
 * 1. The rule finds a loop of 200 or more awaits in a row over a bucket made by the shared `fakeR2()` with its timer, and
 *    passes one made with `{ wait: nextTurn }`, a short loop, and a loop over a file's own fake.
 * 2. No unit test loops so (on a7b0df7: r69w-server.test.ts:149, the thousand pulls, FAILED).
 * 3. `nextTurn` waits on no timer: a thousand pulls through it start none and the count still holds the thousand pages;
 *    through the default wait, every pull starts one (the cause).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { listBatches, resetRateLimits } from '$lib/server/sync';
import { fakeKV, fakeR2, countersNs, nextTurn } from './helpers/fake-sync';

const unit = resolve(__dirname);
/** A loop of awaits in a row, with its count: `for (let i = 0; i < 1000; i++) await …`. */
const LOOP = /for \(let \w+ = 0; \w+ < ([\d_]+);[^)]*\) await\b/;
const LONG = 200;

/** The lines (1-based) of `text` that loop LONG or more times over a bucket the shared fakeR2 made with its timer. */
function timerLoops(text: string): number[] {
  if (!/import \{[^}]*\bfakeR2\b[^}]*\} from '\.\/helpers\/fake-sync'/.test(text)) return []; // a file's own fake is its own
  const lines = text.split(/\r?\n/);
  const out: number[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(\/\/|\/?\*)/.test(lines[i])) continue; // a comment
    const m = LOOP.exec(lines[i]);
    if (!m || Number(m[1].replace(/_/g, '')) < LONG) continue;
    // The bucket the loop uses: the nearest fakeR2 made above it, within its test.
    let made: string | null = null;
    for (let j = i - 1; j >= Math.max(0, i - 15) && made == null; j--) if (/= fakeR2\(/.test(lines[j])) made = lines[j];
    if (made && !/wait:/.test(made)) out.push(i + 1);
  }
  return out;
}

const IMPORT = "import { fakeKV, fakeR2, countersNs } from './helpers/fake-sync';\n";

describe('1. the rule', () => {
  it('finds a long loop over the timed bucket, and passes nextTurn, a short loop and a file\'s own fake', () => {
    const bad = `${IMPORT}it('x', async () => {\n  const r2 = fakeR2();\n  const ns = countersNs();\n  for (let i = 0; i < 1000; i++) await listBatches(r2 as never, ID, null, 500, null, q(ns, now));\n});`;
    expect(timerLoops(bad)).toEqual([5]);
    expect(timerLoops(bad.replace('fakeR2()', 'fakeR2({ wait: nextTurn })'))).toEqual([]);
    expect(timerLoops(bad.replace('i < 1000', 'i < 102'))).toEqual([]);
    const own = `function fakeR2(now = { t: 1 }) { return {}; }\nit('x', async () => {\n  const r2 = fakeR2(now);\n  for (let i = 0; i < 501; i++) await r2.put(k(i), b);\n});`;
    expect(timerLoops(own)).toEqual([]);
  });
});

describe('2. no unit test waits a timer a step through a long loop', () => {
  it('every loop of 200 or more over the shared bucket uses nextTurn', () => {
    const files = readdirSync(unit).filter((f) => f.endsWith('.ts') && f !== 'r231a-timer-loops.test.ts'); // this file's loops are the rule's examples, in strings
    expect(files.length).toBeGreaterThan(500);
    const found = files.flatMap((f) => timerLoops(readFileSync(join(unit, f), 'utf8')).map((n) => `${f}:${n}`));
    expect(found).toEqual([]);
  });
});

describe('3. nextTurn starts no timer', () => {
  afterEach(() => vi.restoreAllMocks());
  const ID = 'ABCDEFGHJKMNPQRSTVWXYZ2346';
  const now = Date.UTC(2026, 9, 10, 12, 15);
  const q = (counters: unknown) => ({ kv: fakeKV() as never, ip: '1.2.3.4', counters: counters as never, now });
  it('a thousand pulls through nextTurn start no timer and are all counted; through the default wait, each pull starts one', async () => {
    resetRateLimits();
    const timers = vi.spyOn(globalThis, 'setTimeout');
    const quick = fakeR2({ wait: nextTurn }); const ns = countersNs();
    for (let i = 0; i < 1000; i++) await listBatches(quick as never, ID, null, 500, null, q(ns));
    expect(timers).toHaveBeenCalledTimes(0);
    const l = ns.raw(`bytes:${ID}`).m.get('l') as { m: [number, number][] };
    expect(l.m.reduce((t, [, n]) => t + n, 0)).toBe(1000);
    timers.mockClear();
    const timed = fakeR2(); const ns2 = countersNs();
    for (let i = 0; i < 20; i++) await listBatches(timed as never, ID, null, 500, null, q(ns2));
    expect(timers.mock.calls.length).toBeGreaterThanOrEqual(20);
  });
});
