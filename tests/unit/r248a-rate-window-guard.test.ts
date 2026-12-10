/**
 * Round 248: the guard for a cause seen three times (docs/GATE-FAILURES.md): a unit test that walks a server limiter to
 * its ceiling on the real clock, and under a whole run's load crosses a boundary of the limiter's ten-minute windows, so
 * the count begins again and the 429 it waits for never comes. Round 243's gate b (r60-review-server's "/48"), which
 * made `atWindowStart` (tests/unit/helpers/window-start.ts) and gave it to five files; round 246's gate a (products'
 * search rate, held by hand); and round 247's deploy, whose own unit run failed on r87u's render count (/region/namibia
 * answered, not refused). Five tests in four more files walked so with no helper.
 *
 * The rule: a test (one `it`) that loops to a bucket's `RATE.<bucket>.limit`, or loops a fixed count and waits for a 429
 * from the server's code, starts at a window's start (`atWindowStart()`) or holds the clock itself (fake timers, a
 * mocked `Date.now`, or its own time passed to each call). Proves:
 *
 * 1. The rule finds such a walk with no hold, and passes one with each kind of hold.
 * 2. No unit test walks so. On bad8c303: FAILED (hooks-r60, r82o's /compare, r87u's two, search-api).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const unit = resolve(__dirname);
const CEILING = /for \(let \w+ = 0; \w+ < RATE\.\w+\.limit\b/;
const FIXED = /for \(let \w+ = 0; \w+ < [\d_]{2,};/;
const REFUSED = /\btoBe\(429\)|status: 429\b|status === 429\b/;
const SERVER = /from '(\$lib\/server\/[^']+|(\.\.\/)+src\/(lib\/server|routes)\/[^']+)'/;
const HELD = /atWindowStart\(|useFakeTimers|setSystemTime|spyOn\(Date\b|\bnow \+= |\bT0? \+ \w+\)/;

/** The (1-based) lines of the `it` blocks in `text` that walk a limiter to its ceiling on the real clock. */
export function openWalks(text: string): number[] {
  const server = SERVER.test(text);
  const starts = [...text.matchAll(/\n\s*it\(/g)].map((m) => m.index!);
  const out: number[] = [];
  starts.forEach((a, k) => {
    const blk = text.slice(a, starts[k + 1] ?? text.length);
    const walks = CEILING.test(blk) || (server && FIXED.test(blk) && REFUSED.test(blk));
    if (walks && !HELD.test(blk)) out.push(text.slice(0, a).split('\n').length + 1);
  });
  return out;
}

describe('r248a: a test that walks a limiter to its ceiling starts at a window\'s start', () => {
  const IMPORT = "import { RATE } from '$lib/server/sync';\n";
  it('the rule finds an unheld walk and passes each kind of hold', () => {
    const walk = `${IMPORT}it('x', async () => {\n  for (let i = 0; i < RATE.search.limit; i++) await call();\n  expect((await call()).status).toBe(429);\n});\n`;
    expect(openWalks(walk)).toEqual([2]);
    expect(openWalks(walk.replace("async () => {\n", "async () => {\n  atWindowStart();\n"))).toEqual([]);
    expect(openWalks(walk.replace("async () => {\n", "async () => {\n  vi.spyOn(Date, 'now').mockImplementation(() => T);\n"))).toEqual([]);
    const fixed = `${IMPORT}it('y', async () => {\n  for (let i = 0; i < 70; i++) last = await call();\n  expect(last.status).toBe(429);\n});\n`;
    expect(openWalks(fixed)).toEqual([2]);
    expect(openWalks(fixed.replace(IMPORT, ''))).toEqual([]); // no server code: a fetcher's own 429, not a window
    expect(openWalks(`${IMPORT}it('z', async () => {\n  for (let i = 0; i < 3; i++) await call();\n});\n`)).toEqual([]);
  });
  it('no unit test walks a limiter to its ceiling on the real clock', () => {
    const open: string[] = [];
    for (const f of readdirSync(unit).filter((n) => n.endsWith('.test.ts') && n !== 'r248a-rate-window-guard.test.ts')) {
      for (const line of openWalks(readFileSync(join(unit, f), 'utf8'))) open.push(`${f}:${line}`);
    }
    expect(open).toEqual([]);
  });
});
