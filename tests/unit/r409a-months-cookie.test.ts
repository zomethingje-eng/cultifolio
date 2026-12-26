/**
 * Round 409 (docs/REVIEW-ROUND-409.md; Design's reply 23). Proves:
 *
 * 1. The hemisphere cookie on species pages says the side and, with an "h", that the habitat's own months were last chosen;
 *    anything else is no answer, and shares the plain page's held copy.
 * 2. No hemisphere, no cookie, whatever months were chosen: a first visit is not guessed at.
 * 3. Compare says which of a row's figures read warm: one, some, both or all (the reviewer's reply 107).
 * 4. /about/privacy says of the cookie what it does: where it goes, what it holds, what keys a held copy.
 *
 * On 0ef5ebd5: 1, 3 and 4 fail (one letter, and "sh" was no answer; "some" for both or all; no word of the choice).
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { readWarmIn } from '../../src/lib/core/extremes';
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
  it('3: one, some, both, all', () => {
    expect([[1, 2], [1, 3], [2, 3], [2, 2], [3, 3]].map(([n, of]) => readWarmIn(n, of))).toEqual(['one of these reads warm', 'one of these reads warm', 'some of these read warm', 'both of these read warm', 'all of these read warm']);
  });
  it('4: the privacy page, against the code', () => {
    const page = readFileSync('src/routes/about/privacy/+page.svelte', 'utf8'), hooks = readFileSync('src/hooks.server.ts', 'utf8'), site = readFileSync('src/lib/ui/site.svelte.ts', 'utf8');
    expect(page).toContain("with a second while you have each habitat's own months chosen");
    expect(site).toContain("put('/species', !!v, this.months === 'habitat' ? 'h' : '');");
    expect(page).toContain('with Compare only while you compare in your own months');
    expect(site).toContain("put('/compare', !!v && this.months === 'mine');");
    expect(page).toContain('the hemisphere and the choice of months, as the cookie above gives them');
    expect(hooks).toMatch(/readHemi\(event\.cookies\.get\('cultifolio\.hemi'\)\)\.key[\s\S]*&h=\$\{hemi\}/);
  });
});
