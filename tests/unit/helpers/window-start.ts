/**
 * A test that counts requests against a rate window starts at the start of one (round 243). The server's buckets count
 * in windows of the clock (ten minutes, `Math.floor(now / windowMs)`), and a test that walked 200 requests on the real
 * clock across a boundary counted two windows: r60-review-server's "/48" test in round 243's gate b, run at 17:39:5x UTC,
 * found 160 stopped where one window stops 176 (24 let through in each). The clock is set to one second into the next
 * window and keeps running (`shouldAdvanceTime`), so a walk of a few seconds stays in it; the real clock is back when the
 * test finishes, whether it passed or not. Timers stay real.
 */
import { vi, onTestFinished } from 'vitest';

export const WINDOW_MS = 600_000;

export function atWindowStart(windowMs = WINDOW_MS): void {
  const next = Math.ceil(Date.now() / windowMs) * windowMs + 1000;
  vi.useFakeTimers({ toFake: ['Date'], shouldAdvanceTime: true });
  vi.setSystemTime(next);
  onTestFinished(() => { vi.useRealTimers(); });
}
