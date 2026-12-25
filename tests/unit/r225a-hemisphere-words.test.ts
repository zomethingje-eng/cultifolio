/**
 * Round 225 (docs/REVIEW-ROUND-225.md; the review hand-off's round 84: 84.13, 84.19, 84.28, 84.29). Proves, through the
 * code that reads and words it (no reading of source text, r85q):
 *
 * 1. A hemisphere chosen with no location (84.13) is read as the grower's: a location set wins over it, it wins over a
 *    space's coordinates, and it is said as the grower's choice; with none of them, nothing is read (the north was assumed
 *    by the page until round 380; it now says it is not known, r380a).
 * 2. The choice writes the same one-letter cookie a location writes, while no location is set, and takes it back.
 * 3. The growing-season suggestion (84.19) says what the habitat is, never what the plant does.
 *
 * On 97519e2 (merge6, in a worktree made for it): 1 and 2 FAILED (no hemiLat, readerFrom or setHemi); 3 FAILED ("it grows in
 * the habitat's cooler six months").
 */
import { describe, it, expect, vi } from 'vitest';
import { ruleWords } from '../../src/lib/core/season';

vi.mock('$app/environment', () => ({ browser: true, dev: false, building: false, version: 'test' }));

describe('1. the hemisphere chosen with no location (84.13)', () => {
  it('a location, then the choice, then a space, else nothing', async () => {
    const { readerLat, readerFrom, hemiLat } = await import('../../src/lib/ui/site.svelte');
    const spaces = [{ lat: null }, { lat: 52.1 }];
    expect(hemiLat('s')).toBe(-1);
    expect(hemiLat('n')).toBe(1);
    expect(hemiLat(null)).toBeNull();
    // A location set is read before the choice.
    expect(readerLat(spaces, { lat: -33.9, lon: 18.4 }, 'n')).toBe(-33.9);
    expect(readerFrom(spaces, { lat: -33.9, lon: 18.4 }, 'n')).toBe('site');
    // The grower's word is read before a space's coordinates.
    expect(readerLat(spaces, null, 's')).toBe(-1);
    expect(readerFrom(spaces, null, 's')).toBe('choice');
    // No location and no choice: the first space with coordinates.
    expect(readerLat(spaces, null, null)).toBe(52.1);
    expect(readerFrom(spaces, null, null)).toBe('spaces');
    // None of them: nothing read.
    expect(readerLat([{ lat: null }], null, null)).toBeNull();
    expect(readerFrom([{ lat: null }], null, null)).toBeNull();
  });
});

describe('2. the choice writes the location\'s cookie while no location is set', () => {
  it('one letter on the path that reads it; a location overrides it; null takes it back', async () => {
    const cookies: string[] = [];
    const store = new Map<string, string>();
    vi.stubGlobal('document', { set cookie(v: string) { cookies.push(v); }, get cookie() { return ''; } });
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
    vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    const { site } = await import('../../src/lib/ui/site.svelte');
    site.setHemi('s');
    expect(site.hemi).toBe('s');
    // Species pages alone since round 380: Compare prints the habitats' months, and its copy of the cookie is expired.
    const species = () => cookies.filter((c) => c.includes('path=/species;'));
    expect(cookies.filter((c) => c.startsWith('cultifolio.hemi=s;')).map((c) => /path=([^;]+)/.exec(c)![1])).toEqual(['/species']);
    expect(cookies.filter((c) => c.includes('path=/compare;')).every((c) => c.startsWith('cultifolio.hemi=;') && /max-age=0/.test(c))).toBe(true);
    cookies.length = 0;
    site.set({ lat: 51.5, lon: -0.12 }); // a northern location set: its letter, whatever was chosen
    expect(species().map((c) => c.slice(0, 18))).toEqual(['cultifolio.hemi=n;']);
    cookies.length = 0;
    site.set(null); // the location cleared: the choice is the hemisphere again
    expect(species().map((c) => c.slice(0, 18))).toEqual(['cultifolio.hemi=s;']);
    cookies.length = 0;
    site.setHemi(null);
    expect(cookies.length).toBe(2);
    expect(cookies.every((c) => c.startsWith('cultifolio.hemi=;') && /max-age=0/.test(c))).toBe(true);
    vi.unstubAllGlobals();
  });
});

describe('3. the offer says what the habitat is (84.19; since round 257, OUTSIDE 103, no growing season)', () => {
  it('"At its habitat 70% of the year\'s rain falls in …: wet winters", and nothing of the plant', () => {
    const w = ruleWords({ season: 'winter', rest: [6, 7, 8, 9, 10, 11], rule: 'rain', grow: [12, 1, 2, 3, 4, 5], share: 86 });
    expect(w).toBe("At its habitat 86% of the twelve typical months' rain falls in December to May, here: wet winters, by the rain rule of its page.");
    expect(w).not.toMatch(/it grows|growing season|grower/);
  });
});
