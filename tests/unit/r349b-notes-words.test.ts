/**
 * Round 349 (D165): the words a reader sees about the notes rule.
 *
 * Proves:
 * 1. /about/how's "Which records count" has the item #notes-planted, after the botanic-garden item and before
 *    #records-unseen, naming the fixed file by its sha256, its records, its day and the two downloads' DOIs, all read from
 *    notes-left-out.ts (the constants the builder checks the file against); and #records-unseen names the notes.
 * 2. The "Wild record" tip lists the notes among the tests and ends as #records-unseen does (r103b holds the glossary's
 *    entry to the tip word for word).
 * 3. The constants are the file's: a sha256 of 64 hex digits, a count of records, and the downloads the builder reads.
 * 4. The line under the species page's records map (`notesLine`), read from the clause `notesWords` writes: what was left
 *    out, why, from which notes, counted, with the share where it is a tenth or more of the records in range (reply 64);
 *    records not checked as not checked, a page not derived offline saying its records were not checked; nothing where nothing was left out, and nothing on a
 *    page built before the rule. Where the page shows it (#records-caption) is not read from the source here (the source-
 *    text rule, r85q): the reviewer's pictures of round 349 show it, rendered from this code.
 *
 * On main 2fade982: FAILED (no #notes-planted; the tip named no notes).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { TERMS } from '../../src/lib/ui/ref/terms';
import { notesLine } from '../../src/lib/ui/ref/notes-line';
import { notesWords, notesTally, NOT_CHECKED_ALL, NOT_CHECKED_SEARCH } from '../../src/lib/dossier/notes-left-out';
import { NOTES_FILE_SHA256, NOTES_FILE_RECORDS, NOTES_FILE_DAY, NOTES_DOWNLOADS } from '../../src/lib/dossier/notes-left-out';

const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
const UNSEEN = 'The tests leave out a garden plant that its source marks or its notes name, and cannot see one that neither does.';

describe('r349b 1: /about/how', () => {
  it('has the item between the garden item and #records-unseen', () => {
    const garden = how.indexOf('of a botanic garden, arboretum, herbarium or zoo on Wikidata');
    const item = how.indexOf('<li id="notes-planted">');
    const unseen = how.indexOf('<li id="records-unseen">');
    expect(garden).toBeGreaterThan(0);
    expect(item).toBeGreaterThan(garden);
    expect(unseen).toBeGreaterThan(item);
    expect(how).toContain(`<li id="records-unseen">${UNSEEN}</li>`);
  });
  it('names the file by its constants, never by figures typed in', () => {
    const li = how.slice(how.indexOf('<li id="notes-planted">'), how.indexOf('<li id="records-unseen">'));
    expect(li).toContain('It drops every record whose own notes say the plant was planted or tended');
    expect(li).toContain('A note that says only where a plant grew or how it got there (a garden, a roadside, a field, an escape) keeps its record.');
    for (const c of ['{NOTES_FILE_DAY}', '{NOTES_DOWNLOADS[0]}', '{NOTES_DOWNLOADS[1]}', "{NOTES_FILE_RECORDS.toLocaleString('en-GB')}", '<code>{NOTES_FILE_SHA256}</code>']) expect(li).toContain(c);
    expect(li).toContain('was not checked for such notes, and the page says how many.');
    expect(li).not.toMatch(/[0-9a-f]{64}/);
  });
});

describe('r349b 2: the tip (the glossary begins with it word for word: r103b)', () => {
  it('lists the notes among the tests and ends as #records-unseen does', () => {
    const tip = TERMS.wildRecord.tip;
    expect(tip).toContain('its own notes do not say it was planted or tended');
    expect(tip).toContain(UNSEEN);
  });
});

describe('r349b 3: the constants are the file\'s', () => {
  it('a sha256, a count, a day and the two downloads', () => {
    expect(NOTES_FILE_SHA256).toMatch(/^[0-9a-f]{64}$/);
    expect(NOTES_FILE_RECORDS).toBeGreaterThan(100_000);
    expect(NOTES_FILE_DAY).toMatch(/^\d{1,2} [A-Z][a-z]+ 2026$/);
    expect(NOTES_DOWNLOADS).toEqual(['10.15468/dl.cjxdbm', '10.15468/dl.kxksma']);
  });
});

describe('r349b 4: the line under the records map', () => {
  const t = (out: Array<[string, number]>, read: number, unread: number) => notesWords({ ...notesTally(), by: new Map(out), out: out.reduce((a, [, n]) => a + n, 0), read, unread }, '1.7');
  const ranged = (out: Array<[string, number]>, outIn: Array<[string, number]>, kept: number) => notesWords({ ...notesTally(), by: new Map(out), out: out.reduce((a, [, n]) => a + n, 0), read: 3000, unread: 0, tested: true, byIn: new Map(outIn), outIn: outIn.reduce((a, [, n]) => a + n, 0), kept }, '1.7');
  const base = 'GBIF occurrence download https://doi.org/10.15468/dl.hbdw64; 9 records within 1 km of a botanic garden, herbarium or zoo left out (9 at a herbarium; Wikidata\'s list)';
  it('says what, why, from which notes, counted', () => {
    expect(notesLine(`${base}; ${t([['cultivated', 12], ['planted', 3]], 50, 0)}`)).toBe('15 records were left out because their own notes say the plant was planted or tended (cultivated 12, planted 3; word list 1.7).');
    expect(notesLine(t([['potted', 1]], 4, 0))).toBe('1 record was left out because its own notes say the plant was planted or tended (potted 1; word list 1.7).');
  });
  it('gives the share where a tenth or more of the records in range left, the count alone below, in the page\'s units (replies 64, 66)', () => {
    // Reply 66: counted as the page counts "in range" (one a spot, after the merge), M = N + the page's in-range count.
    expect(notesLine(`${base}; ${ranged([['planted', 973], ['cultivated', 3]], [['planted', 961], ['cultivated', 3]], 976)}`)).toBe('964 of the 1,940 records in range (50%) were left out because their own notes say the plant was planted or tended (planted 961, cultivated 3; word list 1.7).');
    expect(notesLine(ranged([['planted', 1]], [['planted', 1]], 9))).toBe('1 of the 10 records in range (10%) was left out because its own notes say the plant was planted or tended (planted 1; word list 1.7).');
    // Below a tenth the count is the one in range, in the same units, never more than "in range" could hold.
    expect(notesLine(ranged([['cultivated', 2]], [['cultivated', 1]], 1872))).toBe('1 record was left out because its own notes say the plant was planted or tended (cultivated 1; word list 1.7).');
    expect(notesLine(ranged([['planted', 1200]], [['planted', 1100]], 11000))).toBe('1,100 records were left out because their own notes say the plant was planted or tended (planted 1,100; word list 1.7).');
    // Euphorbia bourgaeana (reply 66's example): 37 kept, 3 left.
    expect(notesLine(ranged([['cultivated', 2], ['planted', 1]], [['cultivated', 2], ['planted', 1]], 37))).toBe('3 records were left out because their own notes say the plant was planted or tended (cultivated 2, planted 1; word list 1.7).');
    // None in range left: the map lost nothing, and the line says nothing (the sources line keeps the count).
    expect(notesLine(ranged([['planted', 2]], [], 1200))).toBe('');
  });
  it('where a spot held both a left and a kept record, counts the records as read, says so, and gives no share (reply 66)', () => {
    const mixed = notesWords({ ...notesTally(), by: new Map([['planted', 973], ['cultivated', 3]]), out: 976, read: 3000, unread: 0, tested: true, outRec: 976, byRec: new Map([['planted', 973], ['cultivated', 3]]), outIn: 900, byIn: new Map([['planted', 900]]), kept: 765, mixed: 12 }, '1.7');
    expect(mixed).toMatch(/; in range, 976 records left out by their notes \(planted 973, cultivated 3\), counted before records at one spot are merged, 12 of their spots also holding a kept record$/);
    expect(notesLine(`${base}; ${mixed}`)).toBe('976 records were left out because their own notes say the plant was planted or tended (planted 973, cultivated 3; word list 1.7), counted before records at one spot are merged.');
  });
  it('says records not checked as not checked, with or without records left out (reply 64)', () => {
    expect(notesLine(t([], 0, 4))).toBe("4 records from GBIF's search were not checked for such notes.");
    expect(notesLine(t([], 0, 1))).toBe("1 record from GBIF's search was not checked for such notes.");
    expect(notesLine(`${base}; ${NOT_CHECKED_SEARCH}`)).toBe("Its records from GBIF's search were not checked for such notes.");
    expect(notesLine(`${base}; ${NOT_CHECKED_ALL}`)).toBe('Its records were not checked for notes that say it was planted.'); // round 382: the notes named, where no line before it does
    expect(notesLine(t([['cultivated', 2]], 8, 1))).toBe("2 records were left out because their own notes say the plant was planted or tended (cultivated 2; word list 1.7). 1 record from GBIF's search was not checked for such notes.");
  });
  it('says nothing where nothing was left out, or the page was built before the rule', () => {
    expect(notesLine(`${base}; ${t([], 30, 0)}`)).toBe('');
    expect(notesLine(base)).toBe('');
    expect(notesLine(undefined)).toBe('');
  });
});
