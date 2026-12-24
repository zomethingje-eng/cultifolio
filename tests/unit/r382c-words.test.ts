/**
 * Round 382 (the reviewer's reply 96): what a page read from a download of its own says, and where it stands. Proves:
 * 1, one in forty: the reviewer's words under the six; and on a page of either download the place is close to the middle of
 *    the recorded places read here, under the cold figure and the height, and never of all the places (reply 98);
 * 2, the native countries: no word of one in forty, and the first step says where the records were asked for;
 * 3, GBIF's total is never the sample's count; no page says its records were not noted as planted where no notes were read;
 * 4, the page's own field takes it out of the pages read in part: the line, the front page's list and examples (by its row
 *    in the index) and the closest climates; without the field, or with an index made before it, it stays out of them;
 * 5, the line under the records map for records of a download no notes were read over;
 * 6, /about/how gives both counts and the bar as the list holds them.
 * On 63235d95: the file does not load (no scripts/most-recorded).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { howWeKnow, gbifTotal, placeSteps, recordSteps, spotWhy, IN_PART, ONE_IN_FORTY, type SourceIn } from '$lib/ui/ref/sourcing';
import { forNearest, markedInPart, readAgainLine } from '$dossier/read-in-part';
import LIST from '$dossier/read-in-part.json';
import { todayPool } from '$dossier/todays-plant';
import { notesTally, notesWords } from '$dossier/notes-left-out';
import { notesLine } from '$lib/ui/ref/notes-line';
import { mostRecorded } from '../../scripts/most-recorded';

const src = (part?: 'sample' | 'native' | 'all', over: Partial<SourceIn['occurrences']> = {}): SourceIn => ({ occurrences: { nOpenInRange: 900, nRestrictedInRange: 700, nVague: 0, rangeTested: true, sample: { cap: 2000, keys: [{ key: 1, n: 9043 }] }, funnel: { read: 2000, living: 0, introduced: 0, gardens: 0, defaults: 0, outside: 400, inRange: 1600 }, ...(part ? { part } : {}), ...over } as SourceIn['occurrences'], climate: { records: 1600, cells: 900, alike: 3 }, wild: true });
const spot = { from: 1981, to: 2025, corrected: false };
const cold = (s: SourceIn) => placeSteps('cold', s, { spot })[0].s, ground = (s: SourceIn) => placeSteps('ground', s, { spot: null, cellGround: true })[0].s;
const WORDS = "GBIF holds more records of this plant than are read here. One in forty was taken, by GBIF's own record number and not by place. Regions where few plants are recorded may count for less than they should.";

describe('r382c: a page read from a download of its own', () => {
  it('1. one in forty, in the reviewer\'s words', () => {
    expect(ONE_IN_FORTY).toBe(WORDS);
    expect(howWeKnow(src('sample'), 45)).toBe(`1,600 wild records, inside Kew's native range. Not checked for notes that say it was planted. Cold from 45 years of nights at one place. ${WORDS}`);
    for (const say of [cold, ground]) {
      for (const part of ['sample', 'native', 'all'] as const) {
        expect(say(src(part))).toContain('close to the middle of the recorded places read here');
        expect(say(src(part))).not.toContain('all the places');
        expect(say(src(part))).not.toContain(IN_PART.slice(0, 40));
      }
      expect(say(src())).toContain('close to the middle of all the places where the plant grows wild');
      expect(say(src())).not.toContain('read here');
    }
    expect(spotWhy(true)).toBe('Its coldest month is close to the middle of all the places where the plant grows wild. The page keeps this place while it still fits, so the figures do not jump when a few records are added.');
  });
  it('2. the native countries', () => {
    expect(howWeKnow(src('native'), 45)).toBe("1,600 wild records, inside Kew's native range. Not checked for notes that say it was planted. Cold from 45 years of nights at one place.");
    expect(howWeKnow(src(), 45)).toBe("1,600 wild records, inside Kew's native range. Cold from 45 years of nights at one place.");
    // Cut to the native range before any were drawn: both counts, and those read.
    expect(recordSteps(src('native', { sample: undefined, cut: { held: 15603, inside: 402 } })).steps[0].t).toBe('15,603 published records of it with a position in its native countries, 402 of them inside its native range; 2,000 read');
    // All of GBIF's records of it, for the four read from all of them.
    expect(recordSteps(src('all', { sample: undefined, cut: { held: 130640, inside: 129000 } })).steps[0]).toEqual({ t: '130,640 published records of it with a position, 129,000 inside its native range, 2,000 read', s: 'GBIF' });
    expect(recordSteps(src('native')).steps[0]).toEqual({ t: '9,043 published records of it with a position in its native countries; 2,000 read', s: 'GBIF, asked for its records in the native countries only' });
    expect(recordSteps(src('native', { sample: undefined })).steps[0].t).toBe('2,000 published records of it with a position in its native countries read');
  });
  it('3. no total that is not GBIF\'s, and no notes said to be read', () => {
    expect(gbifTotal(src('sample').occurrences)).toBeNull();
    expect(recordSteps(src('sample')).steps[0]).toEqual({ t: '2,000 published records of it with a position read', s: "GBIF. GBIF's total is not on this page" });
    const kept = (s: SourceIn) => recordSteps(s).steps[1].s;
    expect(kept(src('sample'))).toBe("Inside its native range (Kew's World Checklist), placed to within 10\u00a0km. Not checked for notes that say it was planted");
    expect(kept(src('native', { keys: [{ key: 5, name: 'x', kew: 'y', n: 3, from: 'download', doi: '10.15468/dl.cccccc' }] }))).toMatch(/\. Not all were checked for notes that say it was planted$/);
    expect(kept(src())).toMatch(/, and not noted as planted$/);
  });
  it('4. back in the lists by its own field, and not without it', () => {
    const key = LIST.keys[0], months = Array(12).fill({}), page = (part?: string) => ({ key, occurrences: part ? { part } : {}, climate: { status: 'ok', months } as { status: string; months: unknown[]; readInPart?: true } });
    expect([markedInPart(page()).climate.readInPart, markedInPart(page('sample')).climate.readInPart, markedInPart(page('native')).climate.readInPart]).toEqual([true, undefined, undefined]);
    expect([forNearest(page()), forNearest(page('sample')), forNearest(page('native'))]).toEqual([false, true, true]);
    const row = (part?: 1) => ({ key, slug: key, name: 'Testia', common: 'test', grown: 5, climate: 'ok', low: -3, thumb: 't', photos: 3, ...(part ? { part } : {}) });
    expect([todayPool([row()] as never).length, todayPool([row(1)] as never).length]).toEqual([0, 1]);
    expect(howWeKnow({ ...src('sample') }, 45)).not.toContain(IN_PART);
    // The index's line, which the plan stops on.
    expect(readAgainLine([row(), { ...row(), climate: 'none' }, row(1), { ...row(1), key: 'k0' }, { key: 'k1', climate: 'ok' }])).toBe('the most recorded species: 2 pages read from a download of their own; 1 still say their climate is being read again');
  });
  it('5. records whose notes no file read', () => {
    const t = (over: object) => notesLine(notesWords({ ...notesTally(), ...over }, '1.7'));
    expect(t({ unread: 2000, unreadFile: 2000 })).toBe('Its records were not checked for notes that say it was planted.');
    expect(t({ unread: 1860, unreadFile: 1860, read: 140 })).toBe('1,860 records were not checked for notes that say it was planted.');
    expect(t({ unread: 900 })).toBe("900 records from GBIF's search were not checked for such notes.");
    expect(t({ unread: 903, unreadFile: 3, read: 5 })).toBe("3 records were not checked for notes that say it was planted. 900 records from GBIF's search were not checked for such notes.");
  });
  it('6. /about/how', () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8'), li = how.slice(how.indexOf('<li id="most-recorded">'), how.indexOf('<li id="read-in-part">')), m = mostRecorded();
    expect(li).toContain(`${m.sample.keys.length + m.native.keys.length + m.all.keys.length} species have more than 100,000 records each under one of GBIF's keys`);
    expect(li).toContain('are read from three downloads made for them');
    expect(li).toContain('The last four are');
    expect(m.all.keys.length).toBe(4);
    expect(li).toContain(`${m.sample.keys.length} are read from one that took one record in forty`);
    expect(li).toContain(`fewer than ${m.bar.toLocaleString('en-GB')} records of the other ${m.native.keys.length} in their native range`);
    expect(li).toContain('every record of them in their native countries, and for none elsewhere. Each page\'s records are cut to the native range first, and to the names Kew holds as the plant');
  });
});
