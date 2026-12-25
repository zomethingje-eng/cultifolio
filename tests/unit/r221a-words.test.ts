/**
 * Round 221 (docs/REVIEW-ROUND-221.md; the review hand-off's round 84, its words). Proves, through the code that makes
 * the words (no reading of source text, r85q):
 *
 * 1. One name for a batch (84.7): the ways in say "New batch" everywhere, and "Sow seed" only from a species page,
 *    where seed of that species is what it starts.
 * 2. "Stock check" for audit (84.18): a stock check's line in a plant's Log says so.
 * 3. The habitat's light written one way (84.17): a space's light is said in mol/m²/day, as the year panel's chart is.
 * 4. "Your location" for the grower's place (84.16): Outdoors says the location's nights are not read.
 *
 * On 93e0645 (in a worktree made for it): 1 FAILED ("Sow seed" in the general ways); 2 FAILED ("Seen at audit");
 * 3 FAILED ("mol a day"); 4 FAILED ("Your site's coldest nights").
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { WAYS, OTHER_WAYS, waysFor } from '../../src/lib/ui/grow/ways';
import { EVENT_LABEL } from '../../src/lib/db/types';
import { windowsillLines, lightsLines } from '../../src/lib/climate/lens-spaces';
import { dayLengths } from '../../src/lib/climate/day-length';

describe('1. one name for a batch (84.7)', () => {
  it('"New batch" in the ways in; "Sow seed" from a species page alone', () => {
    expect(WAYS.map((w) => w.title)).toEqual(['Add a plant', 'Photo walk', 'Import a list', 'New batch']);
    expect(OTHER_WAYS.map((w) => w.title)).not.toContain('Sow seed'); // round 274: the empty page's other ways (was FIRST_WAYS)
    expect(waysFor(null).map((w) => w.title)).toEqual(['Add a plant', 'Photo walk', 'Import a list', 'New batch']);
    const sp = waysFor({ name: 'Lithops lesliei', gbif: 3084856 });
    expect(sp.map((w) => w.title)).toEqual(['Add Lithops lesliei', 'Photo walk', 'Import a list', 'Sow seed']);
    expect(sp[3].href).toBe('/propagation/new?species=Lithops%20lesliei&key=3084856');
  });
});

describe('2. "stock check" for audit (84.18)', () => {
  it('a stock check\'s line in the Log', () => {
    expect(EVENT_LABEL.audit).toBe('Seen at a stock check');
    expect(Object.values(EVENT_LABEL).join(' ')).not.toMatch(/audit/i);
  });
});

describe('3. the habitat\'s light written one way (84.17)', () => {
  const habitat = JSON.parse(readFileSync('tests/unit/fixtures/r114a-k339841.json', 'utf8')).climate.months as Array<{ tmax: number; tmin: number; dli: number }>;
  const fmt = { temp: (c: number) => `${c.toFixed(1)} °C`, dtemp: (c: number) => `${c.toFixed(1)} °C` };
  it('a windowsill and a lamp are said in mol/m²/day, never "mol a day"', () => {
    const w = windowsillLines({ ppfd: 296, hours: 8, nightC: 15, yearLowC: 5.5, habitat, ...fmt });
    const l = lightsLines({ ppfd: 300, hours: 14, habitat, days: dayLengths(-20.5), ...fmt });
    const all = [...w, ...l].map((x) => x.text);
    expect(all.some((t) => t.includes('mol/m²/day'))).toBe(true);
    expect(all.join(' ')).not.toMatch(/mol a day/);
  });
});

describe('4. "your location" for the grower\'s place (84.16)', () => {
  it('Outdoors says the location\'s climate holds no coldest night (round 405: not "not read")', async () => {
    const { outdoorsLines } = await import('../../src/lib/climate/lens-outdoors');
    const site = Array.from({ length: 12 }, () => ({ tmax: 10, tmin: 2, precipMm: 55 }));
    const habitat = Array.from({ length: 12 }, () => ({ tmin: 12, precipMm: 4 }));
    const text = outdoorsLines({ site, siteLat: 51.5, habitat, habitatLat: -25, floorC: 6.5, temp: (c: number) => `${c} °C`, mm: (n: number) => `${n} mm` }).map((x) => x.text).join(' ');
    expect(text).toContain("Your location's climate is monthly averages, with no coldest night");
    expect(text).not.toMatch(/your site/i);
  });
});
