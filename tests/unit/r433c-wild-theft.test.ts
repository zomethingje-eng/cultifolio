/**
 * Round 433 (docs/REVIEW-ROUND-433.md; the owner's yes): a third reason to round a plant's places to 0.1 degree, beside its CITES line and
 * its few wild places: a published source says it is taken from the wild. The list here is the test's own, with an invented source.
 *
 * - a listed key is rounded everywhere the other two reasons round: the page served, its data, the sheet, the export; the stored page and
 *   every figure as they were; a page that is not on the list as stored;
 * - one reason is said, the first that applies: CITES, few places, taken from the wild;
 * - the page's sentence, which names who says so and gives no link (the reviewer's reply 135), the schema's field, and the two about pages;
 * - the list as kept holds (each entry has a key, a name, a source and a quotation of fewer than 15 words, and no place), and the check
 *   refuses what does not;
 * - no page's script can hold the list: nothing but the server's own modules and the builders' import what reads it.
 *
 * On b2741a37: FAILED (no list; the listed page was served as stored).
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as v from 'valibot';

const ENTRY = { key: 'k2735933', name: 'Testus plantus', title: 'An invented report', publisher: 'The test', url: 'https://example.org/report', day: '2026-12-27', words: 'plants are dug from the wild and sold' };
vi.mock('../../corrections/wild-theft.json', () => ({ default: { entries: [{ key: 'k2735933', publisher: 'The test' }, { key: null }, null] } }));

const { asServed, roundedWhy, withRoundedPoints } = await import('$core/cites-points');
const { roundedWords, roundedSeen } = await import('$core/rounded-words');
const { checkWildTheft, takenFromWild } = await import('$lib/server/wild-theft');
const { sheetOf } = await import('$dossier/sheet');
const { Occurrences } = await import('$dossier/schema');
const { buildBundle } = await import('../../scripts/export-corpus-lib');

// The fixture page with every position moved by an invented hundredth, no CITES line and many places: the test's own.
const BASE = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
const finer = (x: number) => Number((x + 0.0123).toFixed(4));
for (const q of BASE.occurrences.open) { q[0] = finer(q[0]); q[1] = finer(q[1]); }
for (const q of [BASE.centroid, BASE.climate.at]) { q.lat = finer(q.lat); q.lon = finer(q.lon); }
BASE.cites = { status: 'none' };
BASE.climate = { ...BASE.climate, cells: 40, records: 90 };
const onTenth = (x: number) => Math.abs(x * 10 - Math.round(x * 10)) < 1e-9;
const placesOf = (d: any): number[] => [...d.occurrences.open.flatMap((p: number[]) => p.slice(0, 2)), d.centroid.lat, d.centroid.lon, d.climate.at.lat, d.climate.at.lon];
const flat = (f: string) => readFileSync(f, 'utf8').replace(/\s+/g, ' ');

describe('round 433: a plant known to be taken from the wild', () => {
  it('every place served and exported is on a tenth; the stored page and the figures do not move', () => {
    const was = JSON.stringify(BASE), s: any = asServed(BASE);
    expect(JSON.stringify(BASE)).toBe(was);
    expect(placesOf(BASE).every(onTenth)).toBe(false);
    expect(placesOf(s).every(onTenth)).toBe(true);
    expect(placesOf(withRoundedPoints(BASE)).every(onTenth)).toBe(true);
    expect(s.occurrences.pointsRounded).toEqual({ deg: 0.1, taken: 'The test' });
    expect(v.safeParse(Occurrences, s.occurrences).success).toBe(true);
    expect(s.occurrences.nOpenInRange).toBe(BASE.occurrences.nOpenInRange);
    expect(s.climate.months).toEqual(BASE.climate.months);
    expect(roundedSeen(s)).toBe(true);
    const b = buildBundle({ index: [{ key: 'k2735933', slug: 'copiapoa-cinerea', name: 'Copiapoa cinerea' }] as never, dossiers: new Map([['k2735933', BASE]]) as never }, { version: 't', homepage: 'h', repo: 'r', today: '2026-12-27' });
    expect(placesOf(JSON.parse(b.files['species/copiapoa-cinerea.json'])).every(onTenth)).toBe(true);
    const sheet: any = sheetOf(BASE as never);
    expect([sheet.habitatLat].every(onTenth)).toBe(true);
    const other = { ...BASE, key: 'k1' }; // not on the list
    expect(asServed(other)).toBe(other);
  });
  it('Kew\'s words are given as for the other two reasons', () => {
    // The same page rounded for CITES says the same of where it grows.
    const kew = (d: any) => asServed(d).distribution;
    expect(kew(BASE)).toEqual(kew({ ...BASE, cites: { status: 'ok', appendix: 'II' } }));
  });
  it('one reason, the first that applies', () => {
    expect(roundedWhy(BASE)).toBe('taken');
    expect(roundedWhy({ ...BASE, cites: { status: 'ok', appendix: 'II' } })).toBe('II');
    expect(roundedWhy({ ...BASE, climate: { ...BASE.climate, cells: 2 } })).toBe('few');
    expect(roundedWhy({ ...BASE, key: 'k1' })).toBeNull();
    expect([takenFromWild(undefined), takenFromWild(''), takenFromWild(null)]).toEqual([null, null, null]);
  });
  it('the sentence, and the about pages', () => {
    expect(roundedWords({ deg: 0.1, taken: 'US National Park Service' }, { status: 'none' })).toBe("The points and the marker are shown rounded to 0.1° (about 10\u00a0km), here and in this page's own data file, because the plant is known to be taken illegally from the wild (US National Park Service).");
    expect(flat('src/routes/about/how/+page.svelte')).toContain('A plant with four places or more is shown exactly, unless CITES lists it, a source says it is taken illegally from the wild, or CITES lists its genus for other populations and it is not settled that no record of it stands there. The list of plants taken illegally from the wild is short, and a plant missing from it is not thereby safe.');
    const formats = flat('src/routes/about/formats/+page.svelte');
    expect(formats).toContain('undecided?, few?, scoped?, taken? }');
    expect(formats).toContain('(<code>taken</code>) where a published source says the plant is taken illegally from the wild, and the field names who says so. One reason is given, the first of these that applies.');
  });
  it('the check of an entry', () => {
    expect(checkWildTheft(ENTRY)).toBeNull();
    for (const [change, why] of [
      [{ key: '2735933' }, 'key'], [{ key: undefined }, 'key'], [{ name: ' ' }, 'name'], [{ title: '' }, 'title'], [{ publisher: undefined }, 'publisher'],
      [{ url: 'report.pdf' }, 'url'], [{ day: '27 December 2026' }, 'day'], [{ day: '2026-13-40' }, 'day'], [{ words: '' }, 'words'],
      [{ words: 'one two three four five six seven eight nine ten eleven twelve thirteen poached plants' }, 'words'],
      [{ words: 'a rare and lovely plant' }, 'words'], [{ words: 'poached 3 km from the road' }, 'a position'], [{ title: 'Poached at 12.345' }, 'a position'],
      [{ note: 'x' }, 'no field is called note']
    ] as const) expect(checkWildTheft({ ...ENTRY, ...change }), JSON.stringify(change)).toBe(why);
    expect(checkWildTheft(null)).toBe('not an object');
  });
  it('the list as kept holds, each key once', () => {
    const { entries } = JSON.parse(readFileSync('corrections/wild-theft.json', 'utf8')) as { entries: { key: string }[] };
    expect(entries.map(checkWildTheft).filter(Boolean)).toEqual([]);
    expect(new Set(entries.map((e) => e.key)).size).toBe(entries.length);
  });
  it('no page\'s script imports the list or what reads it', () => {
    const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(ts|svelte)$/.test(f)).map((f) => join('src', f).replace(/\\/g, '/'));
    const holders = files.filter((f) => /^\s*(?:import(?! type)|export)\b[^;]*from '[^']*(?:wild-theft(?:\.json)?|cites-points)'/m.test(readFileSync(f, 'utf8'))).sort();
    expect(holders).toEqual(['src/lib/core/cites-points.ts', 'src/lib/dossier/build-kew.ts', 'src/lib/dossier/build.ts', 'src/lib/dossier/paper-photos.ts', 'src/lib/dossier/places-fill.ts', 'src/lib/dossier/sheet.ts', 'src/lib/server/dossiers.ts', 'src/lib/server/wild-theft.ts']);
    // Of those, what a page's own code names is the sheet, by its types alone.
    const named = files.filter((f) => f.endsWith('.svelte') || f.endsWith('.svelte.ts')).filter((f) => /^\s*import(?! type)[^;]*from '[^']*(?:dossier\/(?:sheet|build|build-kew|places-fill)|lib\/server\/)/m.test(readFileSync(f, 'utf8')));
    expect(named).toEqual([]);
  });
});
