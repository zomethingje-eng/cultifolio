/**
 * Round 243's gate b (docs/GATE-FAILURES.md): r60-review-server's "/48" test walked 200 requests on the real clock across
 * 17:40:00 UTC, a boundary of the server's ten-minute rate windows, and counted two windows: 160 stopped where one window
 * stops 176. The tests that count against a window now start at one (`atWindowStart`, tests/unit/helpers/window-start.ts):
 * r60-review-server, r213e, r61h, r82o and sync-hardening (server-r60 holds its clock already).
 *
 * This proves the helper: begun 100 ms before a boundary, the walk that follows stays in one window, the clock keeps
 * running, and the real clock is back once the test is done. On c33ad10: no helper; such a walk crossed (FAILED, as the
 * gate saw).
 */
import { describe, it, expect, vi } from 'vitest';
import { limited, RATE, NET_RATE_FACTOR } from '$lib/server/sync';
import { atWindowStart, WINDOW_MS } from './helpers/window-start';

describe('r243c: a counting test starts at the start of a rate window', () => {
  let before = 0;
  it('begun just before a boundary, a walk stays in one window and the clock runs', async () => {
    before = Date.now();
    const boundary = Math.ceil(before / WINDOW_MS) * WINDOW_MS;
    vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
    vi.setSystemTime(boundary - 100); // 100 ms before a boundary
    atWindowStart();
    expect(Math.floor(Date.now() / WINDOW_MS)).toBe(boundary / WINDOW_MS); // past the boundary, in the window after it
    const w = Math.floor(Date.now() / WINDOW_MS);
    expect(Date.now() % WINDOW_MS).toBeGreaterThanOrEqual(1000);
    let stopped = 0;
    for (let i = 0; i < 200; i++) if (await limited(undefined, () => `2001:db8:43:${i.toString(16)}::1`, 'index')) stopped++;
    expect(stopped).toBe(200 - RATE.index.limit * NET_RATE_FACTOR);
    const t = Date.now();
    await new Promise((r) => setTimeout(r, 50));
    expect(Date.now()).toBeGreaterThan(t); // the clock runs
    expect(Math.floor(Date.now() / WINDOW_MS)).toBe(w);
  });
  it('the real clock is back after it', () => {
    expect(Math.abs(Date.now() - before)).toBeLessThan(120_000);
    expect(vi.isFakeTimers()).toBe(false);
  });
});
