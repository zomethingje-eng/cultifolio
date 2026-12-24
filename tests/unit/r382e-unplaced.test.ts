/**
 * Round 382 (the reviewer's reply 99): 18 of the most recorded species' pages read a large key of GBIF's beside or in place of
 * their own, and some of its records are filed under names Kew's file does not hold, or that could not be matched to it.
 * Proves: 1, those records are counted and read, or left out where the list says so, and one that Kew holds as another
 * plant is in that count alone; 2, the page's record says how many, and the schema keeps it; 3, the list's marks are of keys
 * the sample reads, and reach the pages' keys.
 * On 459ae6d8: all FAILED (the records are read and nothing says so).
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { parse } from 'valibot';
import { extraKeyWords, extraOccurrences } from '$dossier/build';
import { Occurrences } from '$dossier/schema';
import { fixtureFetcher } from '$dossier/fetch';
import { unplacedWords } from '../../src/lib/core/no-gbif';
import type { ExtraKey } from '$dossier/extra-keys';
import { markUnplaced, mostRecorded } from '../../scripts/most-recorded';

const rec = (key: number, taxonKey?: number) => ({ key, decimalLatitude: 1, decimalLongitude: 1, basisOfRecord: 'HUMAN_OBSERVATION', license: 'http://creativecommons.org/licenses/by/4.0/legalcode', datasetKey: 'd', coordinateUncertaintyInMeters: 100, year: 2020, speciesKey: 5, taxonKey, acceptedTaxonKey: 5 });
const extra: ExtraKey = { page: 7, key: 5, label: 'Viola x L.', status: 'ACCEPTED', kew: '1', kewLabel: 'Viola x L. (accepted)', how: 'entry', except: [6] };
const f = fixtureFetcher({ 're:occurrence/search\\?taxonKey=5&hasCoordinate': { endOfRecords: true, results: [rec(1, 5), rec(2, 6), rec(3, 8), rec(4, 8), rec(9, 5)] } });
const got = (unplaced?: ExtraKey['unplaced']) => extraOccurrences(f, { status: 'none' }, [{ ...extra, unplaced }]);

describe('r382e', () => {
  it('1: counted and read, or counted and left out', async () => {
    const read = await got({ keys: [8] }), out = await got({ keys: [8], out: true }), plain = await got();
    expect([read, out, plain].map((r) => r.occ.status === 'ok' && r.occ.data.map((x) => x.key))).toEqual([[1, 3, 4, 9], [1, 9], [1, 3, 4, 9]]);
    expect([read, out, plain].map((r) => [r.keys[0].n, r.keys[0].unplaced])).toEqual([[4, { n: 2 }], [2, { n: 2, out: true }], [4, undefined]]);
    expect(out.keys[0].left).toEqual({ keys: [6], n: 1 });
  });
  it('2: the page\'s record says how many', () => {
    expect(unplacedWords({ n: 1234 })).toBe("1,234 of them under names Kew's World Checklist does not hold, or that could not be matched to it");
    expect(unplacedWords({ n: 0 })).toMatch(/^none of them under names/);
    expect(unplacedWords({ n: 2, out: true })).toBe("2 records more under names Kew's World Checklist does not hold, or that could not be matched to it, left out");
    const k = { key: 5, name: 'Viola x L.', kew: 'k', n: 4, from: 'download' as const, unplaced: { n: 2 } };
    expect(extraKeyWords(k)).toBe("4 records of GBIF's key 5, Viola x L. (k): the GBIF download; 2 of them under names Kew's World Checklist does not hold, or that could not be matched to it");
    const o = { open: [], nOpenInRange: 0, nRestrictedInRange: 0, nOutsideRange: 0, restrictedShiftKm: null, thin: true, datasets: [] };
    expect(parse(Occurrences, { ...o, keys: [k] }).keys?.[0].unplaced).toEqual({ n: 2 });
  });
  it('3: the list\'s marks', () => {
    const m = mostRecorded(), marks = Object.entries(m.sample.unplaced ?? {}), xs = [{ ...extra, key: Number(marks[0][0]) }, { ...extra }];
    for (const [k, u] of marks) { expect(m.sample.keys).toContain(Number(k)); expect(u.keys.length).toBeGreaterThan(0); }
    markUnplaced(m, [xs]);
    expect(xs.map((x) => x.unplaced)).toEqual([marks[0][1], undefined]);
    // Four of the 18 had over one in twenty under such names; two since round 391, which reads GBIF's autonyms as the plant; and /about/how gives the rule.
    expect(marks.filter(([, u]) => u.out).map(([k]) => Number(k)).sort((a, b) => a - b)).toEqual([5341197, 6082337]);
    expect(readFileSync('src/routes/about/how/+page.svelte', 'utf8')).toContain("are counted in the page's record, and left out where they are over one in twenty.");
  });
});
