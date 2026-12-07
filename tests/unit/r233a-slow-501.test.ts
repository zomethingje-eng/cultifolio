/**
 * Round 233 (docs/REVIEW-ROUND-233.md; docs/GATE-FAILURES.md): sync-engine's "501 batches that arrived in the same second
 * all arrive" timed out at 20 s in the whole unit runs of rounds 180, 214 and 219, beside r69w W2 (round 231), each time
 * passing alone. Not W2's cause: it starts no timer. Measured on 7 December: 0.7 s alone; 11.0, 12.6, 12.5 and 21.4 s in
 * four whole runs, every part slowed alike by the other workers' CPU (sealing 2.0 s, posting 5.0 s, the join 5.3 s). Honest
 * work, so it has its own time with the reason beside it. Proves, by reading the file:
 *
 * 1. The test runs under `SLOW_501`, not the suite's 20 s.
 * 2. `SLOW_501` is two to four times the worst measured, so the load is allowed for and a real slowing still fails.
 *
 * On 6d66ec3: 1 and 2 FAILED (no SLOW_501; the test ran under the suite's 20 s).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const text = readFileSync(resolve(__dirname, 'sync-engine.test.ts'), 'utf8');
const worstMeasured = 21_356; // the round's last whole unit run, 7 December (docs/REVIEW-ROUND-233.md)

describe('r233a: the 501 batches have their own time', () => {
  it('1. the test runs under SLOW_501', () => {
    const start = text.indexOf("it('501 batches that arrived in the same second all arrive");
    expect(start).toBeGreaterThan(0);
    const next = text.indexOf('\n  it(', start + 1);
    const close = text.indexOf('\n  }, SLOW_501);', start);
    expect(close).toBeGreaterThan(start);
    if (next > 0) expect(close).toBeLessThan(next);
  });
  it('2. SLOW_501 is two to four times the worst measured', () => {
    const m = /\nconst SLOW_501 = ([\d_]+);/.exec(text);
    expect(m).not.toBeNull();
    const ms = Number(m![1].replace(/_/g, ''));
    expect(ms).toBeGreaterThanOrEqual(2 * worstMeasured);
    expect(ms).toBeLessThanOrEqual(4 * worstMeasured);
  });
});
