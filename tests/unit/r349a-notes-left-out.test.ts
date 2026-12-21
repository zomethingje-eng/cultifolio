/**
 * Round 349 (the owner's D165): a wild record whose own notes say the plant was planted or tended leaves the map, the
 * marker, the habitat climate and the counts, by one fixed file made from round 347's pass of word list 1.7 (reply 64).
 *
 * Proves:
 * 1. `readRecords` leaves a listed record out and counts it by its word; an unlisted one is kept; a listed record within
 *    a kilometre of a botanic garden is counted once, by its notes; a record whose notes the file did not read is counted as
 *    not checked and kept; a record left out is tested against the range, and counted in range by its word (reply 64); where the listed record goes, the next record at its coordinate is the one kept; with no rule
 *    nothing changes and nothing is counted.
 * 2. The rule's reading: a record of a download the file names is read; one GBIF's search served is read where its page's
 *    key or its own is among the second download's keys, and not checked otherwise.
 * 3. The clause (rule 1: what, why, from which notes, counted, and how many in range beside the records kept there; rule
 *    2: not checked is said as not checked, never none; numbers as 2,000), the climate's words (reply 64), and
 *    `notesLeftOut` reads it back.
 * 4. The file's reader refuses a wrong first line, another list, no download, a bad header, a word not the list's, an id
 *    twice and a stray column.
 * 5. The fill: a page the file takes nothing from takes the clause alone; a page it takes records from is written with
 *    the derivation's records, marker, climate, figures and clause, and nothing else, in the page's own key order, only
 *    where the derivation without the file is the page's; every other case is left and says why; a second run writes
 *    nothing.
 * 6. In a checkout of the site the builder refuses a derivation from the download the file was read over when the file
 *    is not there, writing nothing; outside one (the tests' builds) it is not refused; a build from another download (the fixtures') is not refused for it, and says it reads no notes; in a
 *    checkout of the site (svelte.config.js beside it) that is a warning (the coordinator, 20 December, D165).
 *
 * On main 2fade982: FAILED (no notes-left-out.ts, no notes-fill.ts).
 */
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, statSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readRecords } from '../../src/lib/dossier/build';
import { PlaceIndex } from '../../src/lib/dossier/clean';
import { NOTES_FORMAT, notesClimateWords, NOT_CHECKED_ALL, NOT_CHECKED_SEARCH, parseNotesFile, notesRuleFor, notesWords, notesLeftOut, notesTally, NOTES_DOWNLOAD_KEY, type NotesFile } from '../../src/lib/dossier/notes-left-out';
import { notesFillOf, notesFillCounts, notesFillLine, notesNotCheckedOf } from '../../src/lib/dossier/notes-fill';
import { deriveFigures } from '../../src/lib/dossier/habitat-figures';
import { carriedDetail } from '../../src/lib/dossier/rederive';
import type { Dossier } from '../../src/lib/dossier/schema';

const DOI = '10.15468/dl.hbdw64', SQL = '10.15468/dl.kxksma';
const fileText = (rows: string[], keys = '5,6') => [NOTES_FORMAT, '# list\t1.7', '# source\ttest', `# download\t${DOI}`, `# search-download\t${SQL}\t${keys}`, 'gbifID\tword', ...rows, ''].join('\n');
const file = (rows: string[], keys?: string): NotesFile => parseNotesFile(fileText(rows, keys), 'sha');
const rec = (key: number, lat: number, lon: number, o: Record<string, unknown> = {}) => ({ key, decimalLatitude: lat, decimalLongitude: lon, basisOfRecord: 'HUMAN_OBSERVATION', license: 'CC_BY_4_0', datasetKey: 'd', downloadDoi: DOI, ...o });
const box = { s: 0, w: 0, n: 10, e: 10 };

describe('r349a 1: readRecords and the notes rule', () => {
  const f = file(['2\tcultivated', '3\tplanted', '4\tcultivated']);
  const rule = notesRuleFor(f, [1]);
  it('leaves a listed record out and counts it by its word; keeps an unlisted one', () => {
    const r = readRecords([rec(1, 1.1, 1.1), rec(2, 2.2, 2.2), rec(3, 3.3, 3.3), rec(4, 4.4, 4.4)], [box], true, undefined, undefined, undefined, undefined, rule);
    expect(r.open.map((p) => [p[0], p[1]])).toEqual([[1.1, 1.1]]);
    expect(r.nInRangeRecords).toBe(1);
    expect(r.notes).toEqual({ by: new Map([['cultivated', 2], ['planted', 1]]), out: 3, read: 4, unread: 0, tested: true, outRec: 3, byRec: new Map([['cultivated', 2], ['planted', 1]]), outIn: 3, byIn: new Map([['cultivated', 2], ['planted', 1]]), kept: 1, mixed: 0 });
  });
  it('counts a listed record in range only where the range test would admit it (reply 64)', () => {
    const r = readRecords([rec(1, 1.1, 1.1), rec(2, 2.2, 2.2), rec(3, 40, 40)], [box], true, undefined, undefined, undefined, undefined, notesRuleFor(file(['2\tcultivated', '3\tplanted']), [1]));
    expect(r.notes).toMatchObject({ out: 2, outRec: 1, outIn: 1, byIn: new Map([['cultivated', 1]]), kept: 1, tested: true, mixed: 0 });
    expect(readRecords([rec(2, 2.2, 2.2)], [], true, undefined, undefined, undefined, undefined, notesRuleFor(file(['2\tcultivated']), [1])).notes).toMatchObject({ out: 1, outIn: 0, tested: false });
  });
  it('counts a listed record near a botanic garden once, by its notes', () => {
    const places = new PlaceIndex([{ id: 'Q1', kind: 'botanic garden', lat: 2.2, lon: 2.2 }]);
    const r = readRecords([rec(2, 2.2, 2.2), rec(9, 2.2005, 2.2005)], [box], true, places, undefined, undefined, undefined, rule);
    expect(r.notes?.out).toBe(1);
    expect(r.nInstitution).toBe(1); // record 9, not listed, near the garden
  });
  it('counts a search-served record whose notes were not checked, and keeps it', () => {
    const other = notesRuleFor(f, [77]);
    const r = readRecords([rec(4, 4.4, 4.4, { downloadDoi: undefined, taxonKey: 77 }), rec(1, 1.1, 1.1)], [box], true, undefined, undefined, undefined, undefined, other);
    expect(r.notes).toMatchObject({ out: 0, read: 1, unread: 1 });
    expect(r.nInRangeRecords).toBe(2);
  });
  it('keeps the next record at a coordinate where the listed one goes', () => {
    const r = readRecords([rec(2, 5.5, 5.5, { license: 'CC_BY_4_0' }), rec(8, 5.5, 5.5, { license: 'CC_BY_NC_4_0' })], [box], true, undefined, undefined, undefined, undefined, rule);
    expect([r.open.length, r.restrictedInRange.length, r.nInRangeRecords]).toEqual([0, 1, 1]); // the restricted one, not the open one that went
  });
  // Reply 66 (round 349c): counted as the page counts "in range", one a three-decimal spot after the merge.
  const spots = (r: ReturnType<typeof readRecords>) => r.open.length + r.restrictedInRange.length;
  it('counts the records left in the page\'s units: two left at one spot are one, as the page would have counted them', () => {
    const r = readRecords([rec(1, 1.1, 1.1), rec(2, 2.2, 2.2), rec(3, 2.2, 2.2), rec(4, 40, 40)], [box], true, undefined, undefined, undefined, undefined, notesRuleFor(file(['2\tcultivated', '3\tplanted', '4\tplanted']), [1]));
    expect(r.notes).toMatchObject({ out: 3, outRec: 2, outIn: 1, kept: 1, mixed: 0 });
    expect(r.notes!.byIn).toEqual(new Map([['cultivated', 1]])); // the merge's pick at the spot: the first, as placed alike
  });
  it('a spot holding both a left and a kept record is counted as mixed, not as left (reply 66, 4)', () => {
    const r = readRecords([rec(1, 1.1, 1.1), rec(2, 1.1, 1.1), rec(3, 3.3, 3.3)], [box], true, undefined, undefined, undefined, undefined, notesRuleFor(file(['2\tplanted', '3\tplanted']), [1]));
    expect(r.notes).toMatchObject({ outRec: 2, outIn: 1, kept: 1, mixed: 1 });
    // A mixed spot outside the range is not counted (it was never on the page).
    expect(readRecords([rec(1, 40, 40), rec(2, 40, 40)], [box], true, undefined, undefined, undefined, undefined, notesRuleFor(file(['2\tplanted']), [1])).notes).toMatchObject({ outIn: 0, mixed: 0 });
  });
  it('left + kept = the page\'s in-range count before leaving, the same records read with no rule (reply 66, 2)', () => {
    const rows = [rec(1, 1.1, 1.1), rec(2, 1.1, 1.1), rec(3, 2.2, 2.2), rec(4, 2.2, 2.2), rec(5, 3.3, 3.3, { license: 'CC_BY_NC_4_0' }), rec(6, 4.4, 4.4), rec(7, 40, 40), rec(8, 5.5, 5.5)];
    const before = spots(readRecords(rows, [box], true));
    const r = readRecords(rows, [box], true, undefined, undefined, undefined, undefined, notesRuleFor(file(['2\tplanted', '3\tplanted', '4\tcultivated', '5\tplanted', '7\tplanted']), [1]));
    expect(r.notes!.kept).toBe(spots(r));
    expect(r.notes!.outIn + r.notes!.kept).toBe(before);
    expect(r.notes).toMatchObject({ outIn: 2, kept: 3, mixed: 1 });
  });
  it('with no rule, nothing changes and nothing is counted', () => {
    const r = readRecords([rec(2, 2.2, 2.2), rec(3, 3.3, 3.3)], [box], true);
    expect(r.nInRangeRecords).toBe(2);
    expect(r.notes).toBeUndefined();
  });
});

describe('r349a 2: whose notes the file read', () => {
  const f = file([], '5,6');
  it('a record of a download the file names is read; of another download, not', () => {
    expect(notesRuleFor(f, [1]).read({ downloadDoi: DOI })).toBe(true);
    expect(notesRuleFor(f, [1]).read({ downloadDoi: '10.15468/dl.other' })).toBe(false);
  });
  it("a search-served record is read where its page's key or its own is among the second download's keys", () => {
    expect(notesRuleFor(f, [5]).read({ taxonKey: 99 })).toBe(true);
    expect(notesRuleFor(f, [1, 6]).read({})).toBe(true);
    expect(notesRuleFor(f, [1]).read({ taxonKey: 6 })).toBe(true);
    expect(notesRuleFor(f, [1]).read({ taxonKey: 99 })).toBe(false);
  });
});

describe('r349a 3: the clause', () => {
  const t = (out: Array<[string, number]>, read: number, unread: number) => ({ ...notesTally(), by: new Map(out), out: out.reduce((a, [, n]) => a + n, 0), read, unread });
  const ranged = (out: Array<[string, number]>, outIn: Array<[string, number]>, kept: number) => ({ ...t(out, 50, 0), tested: true, byIn: new Map(outIn), outIn: outIn.reduce((a, [, n]) => a + n, 0), kept });
  it('says what was left out, why, from which notes, counted, commonest word first', () => {
    const w = notesWords(t([['planted', 3], ['cultivated', 12], ['greenhouse', 1]], 40, 0), '1.7');
    expect(w).toBe('16 records left out whose own notes say the plant was planted or tended (cultivated 12, planted 3, greenhouse 1; habitat notes, remarks and field notes, read by word list 1.7)');
    expect(notesLeftOut(w)).toBe(16);
    expect(notesWords(t([['potted', 1]], 1, 0), '1.7')).toMatch(/^1 record left out whose own notes say/);
    expect(notesWords(ranged([['planted', 973], ['cultivated', 3]], [['planted', 961], ['cultivated', 3]], 976), '1.7')).toBe('976 records left out whose own notes say the plant was planted or tended (planted 973, cultivated 3; habitat notes, remarks and field notes, read by word list 1.7); in range, 964 left out by their notes (planted 961, cultivated 3) and 976 kept');
    expect(notesWords(ranged([['planted', 2]], [], 1200), '1.7')).toMatch(/; in range, none left out by their notes and 1,200 kept$/);
  });
  it('says none only of notes read, and not checked as not checked, numbers with commas', () => {
    const none = notesWords(t([], 7, 0), '1.7');
    expect(none).toBe("no record's notes say the plant was planted or tended (the habitat notes, remarks and field notes of 7 records, read by word list 1.7)");
    expect(notesWords(t([], 2000, 0), '1.7')).toContain('field notes of 2,000 records,');
    expect(notesLeftOut(none)).toBe(0);
    expect(notesWords(t([], 0, 3), '1.7')).toBe("3 records from GBIF's search not checked for such notes");
    expect(notesWords(t([['cultivated', 2]], 9, 1), '1.7')).toMatch(/\(cultivated 2; .*\); 1 record from GBIF's search not checked for such notes$/);
    expect(notesLeftOut("3 records from GBIF's search not checked for such notes")).toBeNull();
    expect(notesLeftOut('1,976 records left out whose own notes say the plant was planted or tended (x)')).toBe(1976);
  });
  it("a climate not shown says the records in range its notes left out, in the line's words", () => {
    expect(notesClimateWords({ outIn: 3, outRec: 3, mixed: 0 })).toBe('3 records inside the range were left out because their own notes say the plant was planted or tended');
    expect(notesClimateWords({ outIn: 1, outRec: 4, mixed: 0 })).toBe('1 record inside the range was left out because its own notes say the plant was planted or tended');
    // Reply 66: where a spot held both, the records as read, saying so.
    expect(notesClimateWords({ outIn: 1, outRec: 4, mixed: 1 })).toBe('4 records inside the range were left out because their own notes say the plant was planted or tended, counted before records at one spot are merged');
  });
  it('with no rule, says nothing (no claim either way)', () => {
    expect(notesWords(undefined)).toBe('');
    expect(notesLeftOut('9 records within 1 km of a botanic garden, herbarium or zoo left out')).toBeNull();
  });
});

describe("r349a 4: the file's reader", () => {
  const head = [NOTES_FORMAT, '# list\t1.7', '# source\ttest', `# download\t${DOI}`];
  const cases: Array<[string, string]> = [
    ['# notes-left-out 2\n' + head.slice(1).join('\n') + '\ngbifID\tword\n', 'first line'],
    [[NOTES_FORMAT, '# list\t1.4', `# download\t${DOI}`, 'gbifID\tword'].join('\n'), 'word list "1.4"'],
    [[NOTES_FORMAT, '# list\t1.5', `# download\t${DOI}`, 'gbifID\tword'].join('\n'), 'word list "1.5", where this build reads 1.7'],
    [[NOTES_FORMAT, '# list\t1.7', 'gbifID\tword'].join('\n'), 'no download'],
    [[...head, 'id\tword'].join('\n'), 'not the header'],
    [[...head, 'gbifID\tword', '7\tgarden'].join('\n'), 'line 6'],
    [[...head, 'gbifID\tword', '7\tcultivated', '7\tplanted'].join('\n'), 'GBIF id 7 twice'],
    [[...head, 'gbifID\tword', '7\tcultivated\tx'].join('\n'), 'line 6'],
    [[...head, '# colour\tred', 'gbifID\tword'].join('\n'), '"colour" is not a header']
  ];
  for (const [text, says] of cases) it(`refuses: ${says}`, () => expect(() => parseNotesFile(text, 's')).toThrow(says));
  it('reads a good file whole', () => {
    const f = file(['10\tcultivated', '11\tnursery'], '5');
    expect([f.list, [...f.downloads], f.searchDownload, [...f.searchKeys], [...f.out]]).toEqual(['1.7', [DOI], SQL, [5], [[10, 'cultivated'], [11, 'nursery']]]);
  });
});

type P = Pick<Dossier, 'occurrences' | 'centroid' | 'climate' | 'upstream'> & { name: { scientific: string }; key: string; hardiness?: Dossier['hardiness']; koppen?: Dossier['koppen'] };
const months = Array.from({ length: 12 }, (_, i) => ({ m: i + 1, tmax: 25, tmin: 12, tmean: 18, pr: 40, prSd: 5, tmaxSd: 1, tminSd: 1 }));
const okClimate = (cells: number, records: number, cell: string) => ({ status: 'ok', cells, records, cell, at: { lat: 1, lon: 1 }, months, src: 'grid' }) as unknown as Dossier['climate'];
const occ = (n: number) => ({ open: Array.from({ length: n }, (_, i) => [1 + i / 10, 1, 2020, 'MX', 'HUMAN_OBSERVATION', 'CC_BY_4_0']), nOpenInRange: n, nRestrictedInRange: 0, nOutsideRange: 0, nVague: 0, rangeTested: true, restrictedShiftKm: null, thin: false, datasets: [], admitted: { strict: n, buffer: 0, coast: 0, island: 0 } }) as unknown as Dossier['occurrences'];
const page = (n: number, detail: string, climate = okClimate(n, n, 'c1')): P => ({ key: 'g1', name: { scientific: 'Testia' }, occurrences: occ(n), centroid: { lat: 1, lon: 1, n, share: 1, how: 'x' } as Dossier['centroid'], climate, upstream: { 'gbif.occurrences': { status: 'ok', at: 't0', detail }, climate: { status: 'ok', at: 't0', detail: 'grid' } } as Dossier['upstream'] });
const BASE = `GBIF occurrence download https://doi.org/${DOI}`;

describe('r349a 5: the fill', () => {
  const none = `${BASE}; no record's notes say the plant was planted or tended (the habitat notes, remarks and field notes of 5 records, read by word list 1.7)`;
  const two = `${BASE}; 2 records left out whose own notes say the plant was planted or tended (cultivated 2; habitat notes, remarks and field notes, read by word list 1.7)`;
  it('a page the file takes nothing from takes the clause alone', () => {
    const prev = page(5, BASE);
    const f = notesFillOf(prev, page(5, none));
    expect(f.why).toBe('said');
    expect(f.page).toEqual({ ...prev, upstream: { ...prev.upstream, 'gbif.occurrences': { status: 'ok', at: 't0', detail: none } } });
  });
  it("a page it takes records from takes the derivation's records, marker, climate, figures and clause, in its own key order", () => {
    const prev = { ...page(5, BASE), photos: ['kept'], koppen: { stale: true } } as unknown as P & { photos: string[] };
    const withNotes = page(3, two, okClimate(3, 3, 'c2'));
    withNotes.centroid = { lat: 1.1, lon: 1, n: 3, share: 1, how: 'y' } as Dossier['centroid'];
    withNotes.upstream.climate = { status: 'ok', at: 't1', detail: 'grid, again' };
    const f = notesFillOf(prev, withNotes, page(5, BASE));
    expect(f.why).toBe('written');
    const p = f.page!;
    const own = (o: object) => Object.keys(o).filter((k) => k !== 'koppen' && k !== 'hardiness');
    expect(own(p)).toEqual(own(prev)); // the page's own key order
    expect([p.occurrences, p.centroid, p.climate]).toEqual([withNotes.occurrences, withNotes.centroid, withNotes.climate]);
    expect(p.upstream['gbif.occurrences']).toEqual({ status: 'ok', at: 't0', detail: two });
    expect(p.upstream.climate).toEqual({ status: 'ok', at: 't0', detail: 'grid, again' });
    expect(p.photos).toEqual(['kept']);
    const q: Pick<Dossier, 'climate'> & { hardiness?: unknown; koppen?: unknown } = { climate: withNotes.climate };
    deriveFigures(q as never);
    expect([p.hardiness, p.koppen]).toEqual([q.hardiness, q.koppen]); // worked out again from the written climate, the stale one gone
  });
  it('leaves a page whose derivation without the file is not the page, and says why', () => {
    const prev = page(5, BASE);
    expect(notesFillOf(prev, page(3, two), page(6, BASE)).why).toBe('records differ');
    const moved = page(5, BASE); moved.centroid = { lat: 2, lon: 1, n: 5, share: 1, how: 'x' } as Dossier['centroid'];
    expect(notesFillOf(prev, page(3, two), moved).why).toBe('marker differs');
    expect(notesFillOf(prev, page(3, two), page(5, BASE, okClimate(5, 5, 'c9'))).why).toBe('climate differs');
    expect(notesFillOf(prev, page(5, none, okClimate(5, 4, 'c1'))).why).toBe('climate differs');
    const failed = page(5, BASE); failed.upstream['gbif.occurrences'] = { status: 'refused', at: 't', detail: 'x' };
    const prevNone = page(5, BASE); prevNone.upstream['gbif.occurrences'] = { status: 'none', at: 't0' };
    expect(notesFillOf(prevNone, failed).why).toBe('not derived'); // a page with no records of its own makes no claim
    expect(notesFillOf(prev, page(5, BASE)).why).toBe('not derived'); // no clause: the rule was not given
  });
  it('a page not derived offline (GBIF\'s search, no answer kept) says its records were not checked (reply 64)', () => {
    const skipped = page(5, BASE); skipped.upstream['gbif.occurrences'] = { status: 'skipped', at: 't', detail: 'not asked offline' };
    const search = page(5, "GBIF's occurrence search, 2026-11-13");
    const f = notesFillOf(search, skipped);
    expect(f.why).toBe('not checked');
    expect(f.page).toEqual({ ...search, upstream: { ...search.upstream, 'gbif.occurrences': { status: 'ok', at: 't0', detail: `GBIF's occurrence search, 2026-11-13; ${NOT_CHECKED_SEARCH}` } } });
    expect(notesFillOf(page(5, BASE), skipped).page!.upstream['gbif.occurrences']!.detail).toBe(`${BASE}; ${NOT_CHECKED_ALL}`);
    expect(notesFillOf(f.page!, skipped).why).toBe('unchanged');
    // A species the search download asked is derived twice, neither reading its records offline: said the same (the
    // trial of 20 December left 21,995 such pages saying nothing).
    expect(notesFillOf(search, skipped, skipped)).toEqual(f);
  });
  it('a page whose records the offline build carried as one snapshot (status "ok") is said not checked: Lithospermum mirabile, k2343346, as it is live', () => {
    // The live page's occurrence row (21 December 2026), and the row the offline build gives it: the build before's, carried
    // whole with the records (`carriesCore`), its status "ok". The live fill of 21 December left this page, and 21,994 more,
    // "not derived" on it.
    const row = {"status": "ok", "at": "2026-12-08T00:29:42.264Z", "detail": "GBIF occurrence search API; records tested against the native regions' shapes, openly licensed and restricted alike (Natural Earth 1:10m states and provinces (public domain), placed in TDWG's level-3 regions (WGSRPD second edition) by TDWG's tables and gazetteer; shapes rule r87); a record within the margin, off a coast or on an island too small to draw counted only when it states the region's country, and only on no other region's land but within 0.02° of a native shape across a border, where its stated state or province does not name the other region (read by Natural Earth's name, its ISO 3166-2 code or an old province's name)"} as const;
    const prev = page(5, row.detail); prev.upstream['gbif.occurrences'] = { ...row };
    const carried = page(5, row.detail); carried.upstream['gbif.occurrences'] = { ...row, detail: carriedDetail(row, "2026-12-08T00:29:42.817Z", 'gbif.occurrences skipped', 'carried from build of 2026-12-08 as one snapshot') };
    expect(carried.upstream['gbif.occurrences']!.status).toBe('ok');
    for (const f of [notesFillOf(prev, carried), notesFillOf(prev, carried, carried)]) {
      expect(f.why).toBe('not checked');
      expect(f.page!.upstream['gbif.occurrences']).toEqual({ ...row, detail: `${row.detail}; ${NOT_CHECKED_SEARCH}` });
      expect(notesFillOf(f.page!, carried).why).toBe('unchanged');
      // The page-only fill gives this page byte for byte (--fill notes-not-checked, from the page file alone).
      expect(JSON.stringify(notesNotCheckedOf(prev).page)).toBe(JSON.stringify(f.page));
    }
    expect(notesNotCheckedOf(notesNotCheckedOf(prev).page!).why).toBe('unchanged');
    const notOk = page(5, row.detail); notOk.upstream['gbif.occurrences'] = { ...row, status: 'none' };
    expect(notesNotCheckedOf(notOk)).toEqual({ why: 'not derived' });
    const said = page(5, `${row.detail}; no record's notes say the plant was planted or tended (the habitat notes, remarks and field notes of 2,000 records, read by word list 1.7)`);
    expect(notesNotCheckedOf(said)).toEqual({ why: 'unchanged' });
  });
  it("a page the rule wrote before takes the clause as now counted, in the page's units, and nothing else (reply 66)", () => {
    const old = `${two}; in range, 2 left out by their notes (cultivated 2) and 3 kept`;
    const now = `${two}; in range, 1 left out by their notes (cultivated 1) and 3 kept`;
    const prev = page(3, old, { status: 'none', detail: 'Only 1 distinct land cell; 2 records inside the range were left out because their own notes say the plant was planted or tended' } as P['climate']);
    const withNotes = page(3, now, { status: 'none', detail: 'Only 1 distinct land cell; 1 record inside the range was left out because its own notes say the plant was planted or tended' } as P['climate']);
    const f = notesFillOf(prev, withNotes, page(5, BASE));
    expect(f.why).toBe('recounted');
    expect(f.page).toEqual({ ...prev, climate: withNotes.climate, upstream: { ...prev.upstream, 'gbif.occurrences': { status: 'ok', at: 't0', detail: now } } });
    expect(notesFillOf(f.page!, withNotes, page(5, BASE)).why).toBe('unchanged');
    // Records the derivation does not give are left, as before.
    expect(notesFillOf(prev, page(2, now), page(5, BASE)).why).toBe('records differ');
  });
  it('a second run writes nothing', () => {
    const prev = page(5, BASE);
    const withNotes = page(3, two, okClimate(3, 3, 'c2'));
    const once = notesFillOf(prev, withNotes, page(5, BASE)).page!;
    expect(notesFillOf(once, withNotes, page(5, BASE)).why).toBe('unchanged');
    const said = notesFillOf(prev, page(5, none)).page!;
    expect(notesFillOf(said, page(5, none)).why).toBe('unchanged');
  });
  it('counts and its line', () => {
    const c = notesFillCounts();
    c.read = 5; c.written = 1; c.said = 1; c['not checked'] = 1; c['records differ'] = 2;
    expect(notesFillLine(c, 'abc')).toBe('--fill notes-left-out (sha256 abc): 5 pages read, 1 written with records left out, 1 with the clause alone, 1 not derived offline and said not checked, 0 recounted in the page\'s units, 0 already holding it; left as they are: 2 records differ.');
  });
});

describe('r349a 7: --fill notes-not-checked writes the clause from the page files alone, through the ledger', () => {
  const ROOT = resolve('.');
  const run = (cwd: string, ...a: string[]) => spawnSync(process.execPath, ['--import', pathToFileURL(join(ROOT, 'node_modules/tsx/dist/loader.mjs')).href, join(ROOT, 'scripts/build-dossiers.ts'), ...a], { cwd, encoding: 'utf8', timeout: 120_000, env: { ...process.env, TSX_TSCONFIG_PATH: join(ROOT, 'tsconfig.json') } });
  it('says not checked on an ok row, leaves one already saying notes and one not ok, writes the ledger, and a second run writes nothing', () => {
    const dir = mkdtempSync(join(tmpdir(), 'r349a7-'));
    mkdirSync(join(dir, 'static/s/v3'), { recursive: true });
    mkdirSync(join(dir, 'scripts'));
    copyFileSync(resolve('scripts/tdwg3-shapes.json'), join(dir, 'scripts/tdwg3-shapes.json'));
    const search = page(5, "GBIF occurrence search API; records tested"), dl = page(5, 'GBIF occurrence download 10.15468/dl.hbdw64; records tested');
    const said = page(5, `GBIF occurrence search API; ${NOT_CHECKED_SEARCH}`), none = page(0, 'x'); none.upstream['gbif.occurrences'] = { status: 'none', at: 't0' };
    const pages: Record<string, P> = { k1: search, k2: dl, k3: said, k4: none };
    for (const [k, p] of Object.entries(pages)) writeFileSync(join(dir, `static/s/v3/${k}.json`), JSON.stringify(p));
    writeFileSync(join(dir, 'keys.json'), JSON.stringify(['k1', 'k2', 'k3', 'k4', 'k5'].map((key) => ({ key }))));
    const r = run(dir, '--fill', 'notes-not-checked', '--keys', 'keys.json');
    expect(r.status, r.stderr + r.stdout).toBe(0);
    expect(r.stdout).toContain('--fill notes-not-checked: 4 pages read, 2 said not checked, 1 already saying notes; left as they are: 1 with no occurrence row "ok", 1 with no page file.');
    const read = (k: string) => readFileSync(join(dir, `static/s/v3/${k}.json`), 'utf8');
    expect(read('k1')).toBe(JSON.stringify(notesNotCheckedOf(search).page));
    expect(JSON.parse(read('k1')).upstream['gbif.occurrences'].detail).toBe(`GBIF occurrence search API; records tested; ${NOT_CHECKED_SEARCH}`);
    expect(JSON.parse(read('k2')).upstream['gbif.occurrences'].detail).toBe(`GBIF occurrence download 10.15468/dl.hbdw64; records tested; ${NOT_CHECKED_ALL}`);
    expect(read('k3')).toBe(JSON.stringify(said));
    expect(read('k4')).toBe(JSON.stringify(none));
    expect(readFileSync(join(dir, 'corpus-writes.txt'), 'utf8').split('\n').filter(Boolean).map((l) => l.split('\t')[0])).toEqual(['k1', 'k2']);
    const again = run(dir, '--fill', 'notes-not-checked', '--keys', 'keys.json');
    expect(again.stdout).toContain('4 pages read, 0 said not checked, 3 already saying notes');
  }, 150_000);
});

describe('r349a 6: the builder refuses a derivation from the file\'s download with no notes file', () => {
  const ROOT = resolve('.');
  const run = (cwd: string, ...a: string[]) => spawnSync(process.execPath, ['--import', pathToFileURL(join(ROOT, 'node_modules/tsx/dist/loader.mjs')).href, join(ROOT, 'scripts/build-dossiers.ts'), ...a], { cwd, encoding: 'utf8', timeout: 120_000, env: { ...process.env, TSX_TSCONFIG_PATH: join(ROOT, 'tsconfig.json') } });
  const files = (dir: string): string[] => { const out: string[] = []; const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else out.push(relative(dir, p)); } }; walk(dir); return out.sort(); };
  const setUp = (key: string) => {
    const dir = mkdtempSync(join(tmpdir(), 'r349a-'));
    mkdirSync(join(dir, 'static/s/v3'), { recursive: true });
    mkdirSync(join(dir, 'bulk'));
    mkdirSync(join(dir, 'scripts'));
    writeFileSync(join(dir, 'bulk/download.json'), JSON.stringify({ key, doi: '10.15468/dl.test' }));
    copyFileSync(resolve('scripts/tdwg3-shapes.json'), join(dir, 'scripts/tdwg3-shapes.json'));
    return dir;
  };
  it('in a checkout of the site, exits 2, naming the file, and writes nothing', () => {
    const dir = setUp(NOTES_DOWNLOAD_KEY);
    writeFileSync(join(dir, 'svelte.config.js'), '');
    const before = files(dir).filter((f) => !f.startsWith('corpus-step.lock'));
    const r = run(dir, '--dry-run', '--offline', '--bulk', 'bulk');
    expect(r.status, r.stderr + r.stdout).toBe(2);
    expect(r.stderr).toContain(`bulk/notes-left-out-${NOTES_DOWNLOAD_KEY}.tsv`);
    expect(files(dir).filter((f) => !f.startsWith('corpus-step.lock'))).toEqual(before);
  }, 150_000);
  it('outside a checkout (the tests\' builds, even from the real download\'s key) nothing is refused', () => {
    const dir = setUp(NOTES_DOWNLOAD_KEY);
    const r = run(dir, '--dry-run', '--offline', '--bulk', 'bulk');
    expect(r.stderr).not.toContain('nothing derived');
    expect(r.stdout).toContain(`notes: no bulk/notes-left-out-${NOTES_DOWNLOAD_KEY}.tsv; no record is left out by its notes`);
  }, 150_000);
  it('a build from another download is not refused for it, and says it reads no notes', () => {
    const dir = setUp('0000001-000000000000000');
    const r = run(dir, '--dry-run', '--offline', '--bulk', 'bulk');
    expect(r.stderr).not.toContain('nothing derived');
    expect(r.stdout + r.stderr).toContain('notes: no bulk/notes-left-out-0000001-000000000000000.tsv: the download 0000001-000000000000000 is not the one word list 1.7 was read over');
  }, 150_000);
  it('a build of the site\'s own pages (in a checkout) from another download warns, D165: planted records are never wild', () => {
    const dir = setUp('0000001-000000000000000');
    writeFileSync(join(dir, 'svelte.config.js'), '');
    const r = run(dir, '--dry-run', '--offline', '--bulk', 'bulk');
    expect(r.stderr).toContain('WARNING: notes: no bulk/notes-left-out-0000001-000000000000000.tsv');
    expect(r.stderr).toContain('make the notes file for this download');
  }, 150_000);
});
