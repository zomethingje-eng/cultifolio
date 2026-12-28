/**
 * Round 395 (docs/REVIEW-ROUND-395.md; the owner's decision D229 of 24 December 2026): a habitat read from fewer than 12
 * records shows no hardiness zone and no RHS band, and its lows say how few they rest on. Proves:
 *
 * 1. The one line, 12, and its words: none at 12 or with no count held; "3 records: too few for a zone"; "from 3 records".
 * 2. A build works out no zone from 11 records and works one out from 12; a page built before loses its stored zone as it
 *    is served (the served page itself: r395c 1), with every temperature as it was; a page of 12 keeps it.
 * 3. "Habitat in brief" and the page's description say it in the zone's place, in °F as in °C.
 * 4. The lows carry "from 4 records" in a search row and a Related tile, a browse row on a phone, the greenhouse sentence,
 *    the year panel's lines and the shared card; at 12 records none does.
 *
 * On af98cffc: 1 and 4 FAILED (no such function; "record low −7.5 °C" alone), 2 and 3 FAILED (a zone on four records).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { FEW_RECORDS, tooFewForZone, tooFewWords, fromRecords } from '$core/few-records';
import { hardinessOf } from '$dossier/hardiness';
import { withoutUnfoundedZone } from '$dossier/read-in-part';
import { rowFigures } from '$lib/browse/row-words';
import { rowRun } from '$lib/browse/row-run';
import { habitatBrief, briefDescription, type BriefIn } from '$lib/ui/ref/brief';
import { figuresOf } from '$dossier/lookups';
import { besideHabitat, coldBeside } from '$core/beside';
import { greenhouseLines, windowsillLines, speciesLines } from '$climate/lens-spaces';
import { outdoorsLines } from '$climate/lens-outdoors';

const D = JSON.parse(readFileSync('fixtures/dossiers/layout/k2360467.json', 'utf8'));
const C = D.climate;
const at = (records: number) => ({ ...C, records });
const temp = (c: number) => `${c.toFixed(1)} °C`, mm = (n: number) => `${Math.round(n)} mm`;

describe('r395a 1: the line and its words', () => {
  it('fewer than 12, never 12, never a count not held', () => {
    expect(FEW_RECORDS).toBe(12);
    expect([1, 11, 12, 400, 0, null, undefined].map(tooFewForZone)).toEqual([1, 11, null, null, null, null, null]);
    expect(tooFewWords(3)).toBe('3 wild spots: too few for a zone');
    expect([1, 3, 12, null].map((n) => fromRecords(n))).toEqual(['from 1 wild spot', 'from 3 wild spots', '', '']);
  });
});

describe('r395a 2: no zone, and every temperature', () => {
  it('a build', () => {
    expect(hardinessOf(at(11))).toBeNull();
    expect(hardinessOf(at(12))?.rhs?.band).toBe('H3');
  });
  it('a page built before, as it is served', () => {
    expect(C.records).toBe(4);
    expect(D.hardiness).toBeTruthy();
    const served = withoutUnfoundedZone(D);
    expect('hardiness' in served).toBe(false);
    expect(served.climate).toBe(D.climate);
    expect(D.hardiness).toBeTruthy(); // the stored page is not changed
    const enough = { ...D, climate: at(12) };
    expect(withoutUnfoundedZone(enough)).toBe(enough);
  });
});

describe('r395a 3: said where the zone stood', () => {
  const F = JSON.parse(readFileSync('tests/unit/fixtures/r114b-k339841.json', 'utf8'));
  const few: BriefIn = { name: F.name, months: F.months, annualRain: F.annualRain, extremes: F.extremes, hardiness: null, noZone: true, tooFew: 3, few: { records: 3, cells: 3 }, kewClimate: F.kewClimate, native: F.native, src: F.src };
  it('"Habitat in brief" and the description, with the temperatures', () => {
    for (const u of ['metric', 'us'] as const) {
      const t = habitatBrief(few, u)!.text, d = briefDescription(few, u)!;
      expect(t).toContain('Read from only 3 wild spots in 3 cells, too few for a zone.');
      expect(t).toContain(u === 'us' ? '41.9\u00a0°F' : '5.5\u00a0°C');
      expect(t + d).not.toMatch(/USDA|RHS/);
      expect(d).toMatch(/^Welwitschia mirabilis in habitat: 3 wild spots: too few for a zone; 1 night in 100 below /);
      expect(d.length).toBeLessThanOrEqual(160);
    }
  });
});

describe('r395a 4: the lows say how few', () => {
  it('a search row and a Related tile: the card carries the count only where it is few', () => {
    expect(rowFigures({ climate: 'ok', low: -7.5, rec: 4, rain: 62 }, 'metric')).toBe('record low −7.5\u00a0°C from 4 wild spots · 62\u00a0mm of rain a year');
    expect(rowFigures({ climate: 'ok', low: -7.5, rec: 12, rain: 62 }, 'us')).toBe('record low 18.5\u00a0°F · 2.4\u00a0in of rain a year');
    expect(figuresOf({ low: 1, rec: 4 } as never)).toEqual({ low: 1, rec: 4 });
    expect(figuresOf({ low: 1, rec: 40 } as never)).toEqual({ low: 1 });
  });
  it('a browse row on a phone', () => {
    const w = { lows: true, low: temp, rain: mm, fmt: String, yours: false };
    const it0 = { climateKnown: true, climateCell: '', low: 2, night: 3, rain: 62, yr: 'winter' as const, grown: null };
    expect(rowRun({ ...it0, rec: 4 }, w)).toEqual([expect.stringMatching(/^3\.0.°C · coldest month's nights, average, from 4 wild spots$/), expect.stringMatching(/^2\.0.°C · record low, from 4 wild spots$/), expect.any(String)]);
    expect(rowRun(it0, w)).toEqual([expect.stringMatching(/^3\.0.°C · coldest month's nights, average$/), expect.stringMatching(/^2\.0.°C · record low$/), expect.any(String)]);
  });
  it('the greenhouse sentence, on the species page and a plant\'s own', () => {
    const yours = { floorC: 5, ppfd: null, lightHours: null };
    const few = coldBeside({ name: 'Greenhouse', yours, habitat: besideHabitat(at(4)), units: 'metric' })!.text;
    expect(few.match(/, from 4 wild spots\)/g)).toHaveLength(1);
    expect(coldBeside({ name: 'Greenhouse', yours, habitat: besideHabitat(at(12)), units: 'metric' })!.text).not.toContain('records');
  });
  it('the year panel\'s and Growing it\'s lines', () => {
    const o = { yearLowC: 2, habitat: C.months, temp, dtemp: temp };
    expect(greenhouseLines({ ...o, heldC: 5, held: true, from: 'from 4 wild spots' }).map((l) => l.text).join(' ')).toContain('(2.0 °C, from 4 wild spots)');
    expect(windowsillLines({ ...o, ppfd: null, hours: null, nightC: 5, from: 'from 4 wild spots' }).map((l) => l.text).join(' ')).toContain('(2.0 °C, from 4 wild spots)');
    expect(greenhouseLines({ ...o, heldC: 5, held: true }).map((l) => l.text).join(' ')).not.toContain('records');
    const l = speciesLines({ name: 'A', other: 'B', habitat: C.months, theirs: C.months, yearMm: 62, theirYearMm: 300, floorC: 1, theirFloorC: 2, from: 'from 4 wild spots', temp, mm });
    expect(l.find((x) => x.k === 'floor')!.text).toBe('Cold floors: 2.0 °C for B; 1.0 °C for A, from 4 wild spots.');
    expect(l.find((x) => x.k === 'rain')!.text).toBe('Rain a year: 300 mm for B; 62 mm for A.'); // each page's own figure, never the months added up
    const out = outdoorsLines({ site: C.months, siteLat: 50, habitat: C.months, habitatLat: -27, floorC: 1, from: 'from 4 wild spots', habitatYearMm: 62, temp, mm, dtemp: temp });
    expect(out.find((x) => x.k === 'floor')!.text).toMatch(/^Its cold floor is 1\.0 °C, from 4 wild spots: /);
  });
});
