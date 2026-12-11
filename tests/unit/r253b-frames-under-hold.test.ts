/**
 * Round 253 (docs/REVIEW-ROUND-253.md; docs/GATE-FAILURES.md, r82u 14 seen in the gates of rounds 249 and 252, the owner's
 * rule that a second sighting is settled before the next deploy): the guard for its cause.
 *
 * The cause, reproduced (2 of 200 runs in desktop WebKit, four at once) and read in both traces: a spec held every
 * request of the page on a route, then awaited two animation frames before letting the requests go. Under load WebKit
 * sometimes drew no frame while the page's photographs were held, and the page answered nothing until the hold ended at
 * the test's 60 s: the frames waited on the hold and the hold on the frames. The fix waits for the frames at most 2 s.
 *
 * The guard: between a route whose handler waits on a promise the test holds (`await held`, `await gate`, `held.shut`)
 * and the line that lets it go (`release()`, `.open()`), no spec awaits a two-frame wait without a time limit on the same
 * line (`timeout:` or `Promise.race`). It reads every spec; its rule is proved on samples first.
 *
 * On 932c88e5: FAILED (r82u 14 awaited its two frames under the hold with no limit).
 */
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const HOLD = /route\(.*await (held|gate)\b|route\(.*held\.shut/;
const LET_GO = /\brelease\(\)|\.open\(\)/;
const FRAMES = /requestAnimationFrame\(\(\) => requestAnimationFrame|polling: 'raf'/;

/** The lines, 1-based, that await two frames inside a hold with no time limit. */
export function framesUnderHold(src: string): number[] {
  const out: number[] = [];
  let holding = false;
  src.split('\n').forEach((line, i) => {
    if (HOLD.test(line)) holding = true;
    else if (holding && LET_GO.test(line)) holding = false;
    if (holding && FRAMES.test(line) && /\bawait\b/.test(line) && !/Promise\.race|\btimeout: /.test(line)) out.push(i + 1);
  });
  return out;
}

describe('r253b: no spec waits for frames while it holds the page\'s requests, with no limit', () => {
  it('the rule, on samples', () => {
    const route = "  await page.route(/^https:/, async (r) => { await held; await r.abort(); });";
    const frames = '  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));';
    expect(framesUnderHold([route, frames, '  release();'].join('\n'))).toEqual([2]);
    expect(framesUnderHold([route, `  await Promise.race([${frames.trim().replace(/^await /, '').replace(/;$/, '')}, page.waitForTimeout(2_000)]);`, '  release();'].join('\n'))).toEqual([]);
    expect(framesUnderHold([route, '  release();', frames].join('\n'))).toEqual([]); // after the hold is let go
    const counted = "  await page.waitForFunction(() => { const w = window as unknown as { f?: number }; w.f = (w.f ?? 0) + 1; return w.f >= 3; }, undefined, { polling: 'raf', timeout: 2_000 }).catch(() => {});";
    expect(framesUnderHold([route, counted, '  release();'].join('\n'))).toEqual([]);
    expect(framesUnderHold([route, counted.replace('timeout: 2_000', 'x: 1'), '  release();'].join('\n'))).toEqual([2]); // frames counted, no limit
    expect(framesUnderHold([frames, route, '  release();'].join('\n'))).toEqual([]); // before the hold
    expect(framesUnderHold(["  await page.route('**/x', async (r) => { await gate; await r.continue(); });", frames, '  held.open();'].join('\n'))).toEqual([2]);
  });
  it('every spec', () => {
    const dir = 'tests/e2e';
    const found = readdirSync(dir).filter((f) => f.endsWith('.ts')).flatMap((f) => framesUnderHold(readFileSync(join(dir, f), 'utf8')).map((n) => `${f}:${n}`));
    expect(found).toEqual([]);
  });
});
