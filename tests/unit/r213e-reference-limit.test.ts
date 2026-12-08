/**
 * Round 213 (merge5's gate, 5 December): the reference reads' limit may be given by the Worker's settings.
 *
 * A whole gate reads from 127.0.0.1 and spent the reference's 600 reads in a ten-minute window, so r161a's read of a
 * species' reports answered 429 and its take-down did nothing. The e2e servers now set `REFERENCE_PER_ADDRESS`, as they
 * set GROWERS_PER_ADDRESS; production sets nothing.
 *
 * Proves: with the variable unset (or not a positive whole number) the limit is RATE.reference's 600, and the 601st read
 * from one address in a window is refused; set, the limit is its figure, still applied (a 429 at the count, said as the
 * address's); no other bucket moves with it.
 *
 * On 03621bf: FAILED (no `referenceLimit`; with the variable at 5 the sixth read passed).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { limited, referenceLimit, RATE, resetRateLimits } from '$lib/server/sync';
import { atWindowStart } from './helpers/window-start';

beforeEach(() => { resetRateLimits(); vi.spyOn(console, 'error').mockImplementation(() => {}); vi.spyOn(console, 'warn').mockImplementation(() => {}); });
const at = (ip: string) => () => ip;
const withVar = (v: unknown) => ({ env: { REFERENCE_PER_ADDRESS: v } }) as unknown as App.Platform;

describe('r213e the reference limit', () => {
  it('reads the variable, and falls back to 600 unset or unusable', () => {
    expect(RATE.reference.limit).toBe(600);
    expect(referenceLimit(undefined)).toBe(600);
    expect(referenceLimit({ env: {} } as unknown as App.Platform)).toBe(600);
    for (const bad of ['0', '-5', 'many', '2.5', '']) expect(referenceLimit(withVar(bad))).toBe(600);
    expect(referenceLimit(withVar('100000'))).toBe(100000); // wrangler's --var gives a string
    expect(referenceLimit(withVar(7))).toBe(7);
  });

  it('unset: the 601st read from one address in a window is refused', async () => {
    atWindowStart(); // round 243: the walk counted in one rate window, not across a boundary of the clock
    let passed = 0;
    let refused: Response | null = null;
    for (let i = 0; i < 601; i++) { const r = await limited(undefined, at('198.51.100.9'), 'reference'); if (r) { refused = r; break; } passed++; }
    expect(passed).toBe(600);
    expect(refused?.status).toBe(429);
  });

  it('set low: still applied, a 429 at its count, said as the address\'s', async () => {
    atWindowStart(); // round 243: the walk counted in one rate window, not across a boundary of the clock
    const p = withVar('5');
    for (let i = 0; i < 5; i++) expect(await limited(p, at('198.51.100.10'), 'reference')).toBeNull();
    const r = await limited(p, at('198.51.100.10'), 'reference');
    expect(r?.status).toBe(429);
    expect(((await r!.json()) as { error: string }).error).toBe('too many requests from this address; wait and try again');
    expect(await limited(p, at('198.51.100.11'), 'reference')).toBeNull(); // another address has its own count
  });

  it('set: no other bucket moves with it', async () => {
    const p = withVar('100000');
    let passed = 0;
    for (let i = 0; i <= RATE.index.limit; i++) if (!(await limited(p, at('198.51.100.12'), 'index'))) passed++;
    expect(passed).toBe(RATE.index.limit);
  });
});
