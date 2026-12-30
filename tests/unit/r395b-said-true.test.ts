/**
 * Round 395 (docs/REVIEW-ROUND-395.md; the outside reviews of 24 December 2026): words on a species page that were not
 * quite so, each held to its rule. Proves:
 *
 * 1. The day a source was asked is one function's in both lists: the file's own day, else the day the row's words keep
 *    ("filled", "names fetched", the earliest build it was carried from), else the row's; none for a source not asked.
 * 2. The map's Mediterranean biome beside a desert's climate is said, by three figures together, and never by two.
 * 3. "127 of 824 wild records" where fewer than half of those in range are kept, and the count alone where more are.
 * 4. The reader's own coldest night outdoors is saved as a garden space, and named as the reader's.
 * 5. The four words of the first screen say what they are before the definition, and none promises an absence of frost.
 *
 * On af98cffc: 1 FAILED (the names' row read "read 2026-12-22", the day the page was worked out again); 2 to 5 FAILED (none of it there).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { askedDay } from '$lib/ui/ref/upstream';
import { mapAndClimate, ecoregionHtml, ecoregionWords, MEDITERRANEAN, DESERT_RAIN_MM } from '$lib/ui/ref/ecoregion-words';
import { howWeKnow } from '$lib/ui/ref/sourcing';
import { spaceName, gardenRecord, savedGardenWords } from '$lib/ui/where/where-save';
import { viewOfPath } from '$climate/lens-spaces';
import { coldBeside } from '$core/beside';
import { TERMS } from '$lib/ui/ref/terms';

const D = JSON.parse(readFileSync('fixtures/dossiers/layout/k2360467.json', 'utf8'));
const raw = (f: string) => readFileSync(f, 'utf8');

describe('r395b 1: the day a source was asked', () => {
  const u = D.upstream;
  it('a real page\'s rows', () => {
    expect(askedDay(u['gbif.vernacular'])).toBe('2026-10-22'); // "names fetched 2026-10-22; carried by an offline re-derivation of 2026-12-22"
    expect(askedDay(u['gbif.species'])).toBe('2026-11-01'); // carried from that build
    expect(askedDay(u['wcvp.distribution'])).toBe('2026-06-04'); // the file's own day
    expect(askedDay(u['inat.photos.cultivated'])).toBe('2026-10-23'); // "filled", not the build it was carried from
    expect(askedDay(u.wikidata)).toBe('2026-10-22');
  });
  it('nothing for a source not asked, or with no day', () => {
    expect([askedDay({ status: 'skipped', at: '2026-12-22' }), askedDay(null), askedDay({ status: 'ok' })]).toEqual(['', '', '']);
  });
  it('both lists and Literature read it, and no list cuts an instant itself', () => {
    for (const f of ['src/lib/ui/ref/RecordParts.svelte', 'src/lib/ui/Provenance.svelte', 'src/routes/species/[slug]/+page.svelte']) expect(raw(f), f).toContain('askedDay');
    expect(raw('src/lib/ui/Provenance.svelte')).not.toMatch(/u\.at\.slice/);
    expect(raw('src/routes/species/[slug]/+page.svelte')).toContain('OpenAlex lists no paper with this name in its title');
  });
});

describe('r395b 2: the map and the climate', () => {
  const v = { places: 4, count: 1, named: [{ name: 'Chilean Matorral', biome: MEDITERRANEAN, n: 4 }], under: { count: 0, places: 0 }, outside: 0, ice: 0, biomes: [{ name: MEDITERRANEAN, n: 4 }], biomesUnder: 0, read: '2026-12-15' };
  it('said where all three hold, and drawn with the line', () => {
    const s = mapAndClimate(v, { rainMm: 62, koppen: 'BWk' })!;
    expect(s).toBe("The map draws these places as Mediterranean. The climate read here is a desert's.");
    expect(ecoregionHtml(ecoregionWords(v), s)).toContain('<span id="eco-desert">The map draws these places');
    expect(ecoregionHtml(ecoregionWords(v))).not.toContain('eco-desert');
  });
  it('not where one does not', () => {
    expect(mapAndClimate(v, { rainMm: DESERT_RAIN_MM, koppen: 'BWk' })).toBeNull();
    expect(mapAndClimate(v, { rainMm: 62, koppen: 'BSk' })).toBeNull();
    expect(mapAndClimate(v, { rainMm: 62 })).toBeNull();
    expect(mapAndClimate({ ...v, biomes: [{ name: 'Deserts & Xeric Shrublands', n: 3 }, v.biomes[0]] }, { rainMm: 62, koppen: 'BWk' })).toBeNull();
  });
});

describe('r395b 3: how many of the records in range are kept', () => {
  const s = (kept: number, inRange: number, part?: string) => ({ wild: true, climate: { records: kept, cells: 40 }, occurrences: { nOpenInRange: inRange, nRestrictedInRange: 0, nVague: inRange - kept, ...(part ? { part } : {}) } }) as never;
  it('both counts under half, one from half up', () => {
    expect(howWeKnow(s(127, 824), 44)).toBe("824 wild spots in Kew's native range; the climate rests on the 127 placed to within 10\u00a0km. Cold from 44 years at one place.");
    expect(howWeKnow(s(412, 824), 44)).toMatch(/^412 wild spots, inside/);
  });
});

describe('r395b 4: your own coldest night outdoors', () => {
  it('a garden space, read as outdoors, set beside the average coldest night of the year', () => {
    expect(spaceName('outdoors', 'greenhouse', ['garden'])).toBe('Garden 2');
    const r = gardenRecord('Garden', -5);
    expect(r).toEqual({ name: 'Garden', type: 'garden', floorC: -5 });
    expect(viewOfPath([r.type as string], null)).toBe('outdoors');
    expect(savedGardenWords('Garden', -5, 'us')).toBe('Saved: Garden, coldest 23.0 °F.');
    const t = coldBeside({ name: 'Garden', yours: { floorC: -5, ppfd: null, lightHours: null }, habitat: { yearLowC: 1, years: 44, coldMonthC: 5, darkest: 20 }, units: 'metric' })!;
    expect(t.k).toBe('year');
    expect(t.text).toMatch(/your garden/i);
    expect(t.text).not.toContain('your Garden');
  });
});

describe('r395b 5: a plain sentence first', () => {
  it('zone, band, class and DLI', () => {
    for (const k of ['usda', 'rhs', 'koppen', 'dli'] as const) {
      const first = TERMS[k].tip.split('. ')[0];
      expect(first, k).toMatch(/^(How|A short code)/);
      expect(first.split(' ').length, k).toBeLessThan(26);
      expect(first, k).not.toMatch(/mole|percentile|integral|"/);
    }
    expect(TERMS.usda.tip).toContain('Lower numbers are colder.');
    expect(Object.values(TERMS).map((t) => t.tip).join(' ')).not.toMatch(/frost-free/i);
  });
});
