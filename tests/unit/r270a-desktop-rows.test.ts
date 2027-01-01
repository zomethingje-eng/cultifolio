/**
 * Round 270 (UX-5 4.3): the species page on a desktop. Proves:
 * 1. The inline rule before the first paint closes a row section (Cultivation, From growers, Photographs, Related,
 *    Names & registers, Literature) from 900 px, as on a phone, unless opened before or the address points into it;
 *    from 701 to 899 px it stays open, and a section that is not a row stays open at any width from 701 px.
 * 2. The page marks those six sections as rows and no other (that the others stay open is held by r270b 2).
 * 3. The index's facts read only what the closed lines may read (READS), and are the board's short forms
 *    ("record 2.1 °C", "110 works"); none where the section holds no figure.
 * On f0f27277 (round 269): no row rule, no `row` on any section, no indexFacts: every test here FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { FOLD_INLINE, OPEN_KEY, startsOpen } from '../../src/lib/ui/ref/fold-rule';
import { indexFacts, READS, type LineInput } from '../../src/lib/ui/ref/closed-lines';

const run = (o: { width: number; row: boolean; opened?: string[]; hash?: string; anchors?: string }) => {
  const win: Record<string, unknown> = {};
  const id = 's-photos';
  const details = { open: true, dataset: { fold: id, anchors: o.anchors ?? id, ...(o.row ? { row: '1' } : {}) } as Record<string, string> };
  const store = { [OPEN_KEY]: JSON.stringify(o.opened ?? []) } as Record<string, string>;
  const matchMedia = (q: string) => {
    const max = /max-width:\s*(\d+)px/.exec(q), min = /min-width:\s*(\d+)px/.exec(q);
    return { matches: (!max || o.width <= +max[1]) && (!min || o.width >= +min[1]) };
  };
  runInNewContext(FOLD_INLINE, { window: win, location: { hash: o.hash ?? '' }, localStorage: { getItem: (k: string) => store[k] ?? null }, matchMedia, addEventListener() {} });
  (win.cfFold as (s: unknown) => void)({ parentNode: details });
  return details.open;
};

describe('r270a 1: a row folds from 900 px before the first paint', () => {
  it('a row at 1,280 and at 900 px closes; at 899 and 701 px it stays open; on a phone it closes', () => {
    expect(run({ width: 1280, row: true })).toBe(false);
    expect(run({ width: 900, row: true })).toBe(false);
    expect(run({ width: 899, row: true })).toBe(true);
    expect(run({ width: 701, row: true })).toBe(true);
    expect(run({ width: 390, row: true })).toBe(false);
  });
  it('a section that is not a row stays open from 701 px', () => {
    for (const width of [701, 900, 1280]) expect(run({ width, row: false })).toBe(true);
  });
  it('opened before, or the address inside it, keeps a row open; and agrees with startsOpen', () => {
    expect(run({ width: 1280, row: true, opened: ['s-photos'] })).toBe(true);
    expect(run({ width: 1280, row: true, hash: '#photo-credits', anchors: 's-photos photo-credits' })).toBe(true);
    expect(run({ width: 1280, row: true })).toBe(startsOpen(true, 's-photos', [], false));
  });
});

describe('r270a 2: the six rows, and only they', () => {
  const page = readFileSync('src/routes/species/[slug]/+page.svelte', 'utf8');
  const rows = [...page.matchAll(/<Fold row id="([^"]+)"/g)].map((m) => m[1]);
  it('Cultivation, From growers, Photographs, Related, Names & registers and Literature', () =>
    expect(rows).toEqual(['s-cultivation', 's-growers', 's-published', 's-photos', 's-related', 's-registers', 's-research']));
  // That What it is, the year, how cold it gets and where it grows wild stay open is held on the page itself, by r270b 2
  // (a source-text check of it here would raise r85q's ceiling, which only falls).
});

describe('r270a 3: the index facts', () => {
  const base: LineInput = { quote: null, kew: null, family: 'Cactaceae', native: ['Chile North'], asCultigen: '', record: { lowC: 2.1, year: 1997, frost: null }, seasonLead: null, site: null, photos: 20, near: 1, genus: 'Copiapoa', siblings: 1, otherNames: 1, registers: 4, works: 110, firstDecade: 1830 };
  const t = (c: number) => `${c.toFixed(1)} °C`;
  it('the board\'s short forms', () => {
    const f = indexFacts(base, t);
    expect(f.cold).toBe('record 2.1 °C');
    expect(f.literature).toBe('110 works');
    expect(f.wild).toBe('Chile North');
    expect(f.registers).toBe('4 registers');
    expect(indexFacts({ ...base, native: ['Chile North', 'Peru'] }, t).wild).toBe('2 regions');
  });
  it('none where the section holds no figure', () => {
    const f = indexFacts({ ...base, record: null, photos: 0, works: 0, near: 0, siblings: 0, registers: 0, native: [] }, t);
    expect([f.cold, f.photos, f.literature, f.related, f.registers, f.wild]).toEqual([null, null, null, null, null, null]);
  });
  it('each fact reads only the fields its section\'s closed line may read', () => {
    const alt: Record<keyof LineInput, unknown> = { quote: 'Q.', kew: { lifeform: 'x' }, family: 'Other', native: ['A', 'B', 'C'], asCultigen: ' (as a cultigen)', record: { lowC: -5, year: 2001, frost: 'f' }, seasonLead: 'Dry', site: 'Leeds', photos: 1, near: 0, genus: 'Other', siblings: 3, otherNames: 0, registers: 1, works: 1, firstDecade: null };
    const before = indexFacts(base, t);
    for (const [sec, reads] of Object.entries(READS) as [keyof typeof READS, readonly string[]][])
      for (const k of (Object.keys(base) as (keyof LineInput)[]).filter((x) => !reads.includes(x)))
        expect(indexFacts({ ...base, [k]: alt[k] } as LineInput, t)[sec], `${sec} with ${k} changed`).toBe(before[sec]);
  });
});
