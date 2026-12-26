/**
 * Round 409 (docs/REVIEW-ROUND-409.md; Design's reply 23). Proves:
 *
 * 1. The hemisphere cookie on species pages says the side and, with an "h", that the habitat's own months were last chosen;
 *    anything else is no answer, and shares the plain page's held copy.
 * 2. No hemisphere, no cookie, whatever months were chosen: a first visit is not guessed at.
 *
 * On 0ef5ebd5: 1 fails (one letter, and "sh" was no answer).
 */
import { describe, it, expect, vi } from 'vitest';
import { HEMI_VALUES, readHemi } from '../../src/lib/ui/cookie';

vi.mock('$app/environment', () => ({ browser: true, dev: false, building: false, version: 'test' }));

describe('r409a', () => {
  it('1: the four values, and nothing else', () => {
    expect(HEMI_VALUES.map((v) => readHemi(v))).toEqual([
      { lat: 1, own: false, key: 'n' }, { lat: -1, own: false, key: 's' }, { lat: 1, own: true, key: 'nh' }, { lat: -1, own: true, key: 'sh' }
    ]);
    for (const v of [undefined, '', 'h', 'x', 'nn', 'hs', 's&u=us']) expect(readHemi(v)).toEqual({ lat: null, own: false, key: '' });
  });
  it('2: the choice goes with the side, and never without one', async () => {
    const cookies: string[] = [], store = new Map<string, string>();
    vi.stubGlobal('document', { set cookie(v: string) { cookies.push(v); }, get cookie() { return ''; } });
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
    vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    const { site } = await import('../../src/lib/ui/site.svelte');
    const last = () => cookies.filter((c) => c.includes('path=/species;')).at(-1)!;
    site.setMonths('habitat');
    expect(last()).toMatch(/^cultifolio\.hemi=;.*max-age=0/);
    site.setHemi('n');
    expect(last()).toMatch(/^cultifolio\.hemi=nh;.*max-age=31536000/);
    site.setMonths('mine');
    expect(last()).toMatch(/^cultifolio\.hemi=n;/);
    vi.unstubAllGlobals();
  });
});
