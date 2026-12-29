/**
 * Round 393 (the outside reviews of 24 December 2026): an import reads what a sheet holds, and says what it did.
 *
 * 1. A CSV that is not UTF-8 is read as Windows-1252 (Excel's plain CSV) or UTF-16, and which is returned; UTF-8, with a
 *    mark or without, stays UTF-8; a workbook is refused by name.
 * 2. A pasted list with columns is told from a plain list: tabs, or a heading row. A plain list, a numbered list with a
 *    tab after its number, and "name; cultivar" are not.
 * 3. Parents of a plant not marked a hybrid, and "offset" with no plant it was taken from, are kept in the notes; a
 *    hybrid's parents stay its parents. The import key of the line is the one it had, so an earlier import is still found.
 * 4. A row with no name comes back with its line and what it holds; a row the same as an earlier one in every cell says
 *    which, and rows apart by their pot alone, which the key leaves out, are not the same.
 * 5. Each column's filled and blank cells are counted over the lines read.
 * 6. A line changed since an earlier import is left out until added; one with a date or source filled in since is not added
 *    either, and is asked about since round 442, and the exact line is taken before it; two plants of one name still explain one line each.
 *
 * On af98cffc: 1 FAILED on the page (`File.text()` reads UTF-8 alone); 3 FAILED (`recordOf` gave a non-hybrid's parents
 * as null and `rowsFromSheet` only a problem line); 6 FAILED (`markChanged` left `drop` false).
 */
import { describe, it, expect } from 'vitest';
import { decodeSheet, notText, accentedCell } from '$lib/import/decode';
import { parseCsv, detectHeader, guessMapping, pastedColumns, withoutComments, columnCounts } from '$lib/import/csv';
import { rowsFromSheet } from '$lib/import/rows';
import { recordOf, parentsForNotes } from '$lib/import/commit';
import { markChanged, markImported, passOf } from '$lib/import/plan';

const latin = (s: string) => Uint8Array.from(s, (c) => (c === '€' ? 0x80 : c.charCodeAt(0)));
const utf16 = (s: string, le: boolean, mark: boolean) => { const b: number[] = mark ? (le ? [0xff, 0xfe] : [0xfe, 0xff]) : []; for (const c of s) { const n = c.charCodeAt(0); if (le) b.push(n & 255, n >> 8); else b.push(n >> 8, n & 255); } return Uint8Array.from(b); };
const read = (text: string) => { const s = parseCsv(text); const h = detectHeader(s); return rowsFromSheet(s, guessMapping(s, h), h, '2026-12-24'); };

describe('r393a 1: the file is read in its own encoding', () => {
  const text = 'Name,Source,Price\nCopiapoa cinerea,Gärtnerei Müller,€4.50\n';
  it('Excel\'s plain CSV keeps its accents and its euro', () => {
    const got = decodeSheet(latin(text));
    expect(got).toEqual({ text, as: 'Windows-1252' });
    expect(accentedCell(parseCsv(got.text))).toBe('Gärtnerei Müller');
  });
  it('UTF-8 with and without a mark, and UTF-16 four ways', () => {
    const u8 = new TextEncoder().encode(text);
    expect(decodeSheet(u8)).toEqual({ text, as: 'UTF-8' });
    expect(decodeSheet(Uint8Array.from([0xef, 0xbb, 0xbf, ...u8]))).toEqual({ text, as: 'UTF-8' });
    for (const le of [true, false]) for (const mark of [true, false]) expect(decodeSheet(utf16(text, le, mark)), `${le} ${mark}`).toEqual({ text, as: 'UTF-16' });
    expect(decodeSheet(new Uint8Array(0))).toEqual({ text: '', as: 'UTF-8' });
  });
  it('a workbook is refused by name', () => {
    expect(notText(Uint8Array.from([0x50, 0x4b, 3, 4, 0]))).toMatch(/workbook, not a CSV/);
    expect(notText(latin(text))).toBeNull();
  });
});

describe('r393a 2: a pasted list with columns goes to the sheet reader', () => {
  it('tabs, or a heading row with any separator', () => {
    expect(pastedColumns('Name\tField number\tAcquired\nCopiapoa cinerea\tKK 1398\t2024-05-01')).toBe('\t');
    expect(pastedColumns('Copiapoa cinerea\tKK 1398\t2024-05-01')).toBe('\t');
    expect(pastedColumns('# my list\nName, Field number, Acquired\nCopiapoa cinerea, KK 1398, 2024-05-01')).toBe(',');
    expect(pastedColumns('#;Name;Pot\n1;Copiapoa cinerea;9 cm')).toBe(';');
  });
  it('a plain list stays one', () => {
    for (const t of ['Monstera deliciosa\nAloe vera', 'Haworthia truncata; Lime Green\nGymnocalycium ragonesei; ; 2024-0031; club sale; two heads', '1.\tCopiapoa cinerea\n2.\tAloe vera', 'Copiapoa cinerea\t\nAloe vera', 'Name\nCopiapoa cinerea', '# a list, 2024\nCopiapoa cinerea', '']) expect(pastedColumns(t), t).toBeNull();
  });
  it('its comment lines are left out, and a heading that begins with # is not one', () => {
    expect(withoutComments('# mine\n#\tName\n1\tAloe vera', '\t')).toBe('#\tName\n1\tAloe vera');
  });
});

describe('r393a 3: what no field takes goes in the notes', () => {
  it('parents of a plant not marked a hybrid; a hybrid keeps its own', () => {
    const [a, b] = read('Name,Kind,Parentage,Notes\nLithops lesliei,,A × B,two heads\nEcheveria Lola,hybrid,A × B,\n').rows;
    expect(parentsForNotes(a)).toBe('A × B');
    expect(recordOf(a, undefined, null)).toMatchObject({ parentage: null, notes: 'two heads\nParentage: A × B' });
    expect(parentsForNotes(b)).toBeNull();
    expect(recordOf(b, undefined, null)).toMatchObject({ parentage: 'A × B', notes: null });
  });
  it('"offset" with no plant it was taken from, and the line keeps its import key', () => {
    const r = read('number,species,taken from,taken as\n0001,Aloe vera,,offset\n').rows[0];
    expect(r.notes).toBe('Taken as: offset');
    expect(r.problems.join()).toMatch(/no plant it was taken from/);
    expect(r.motherHow).toBeNull();
    expect(r.importKeys).toHaveLength(1);
  });
});

describe('r393a 4 and 5: rows without a name, rows the same, and the columns counted', () => {
  const sheet = 'Name,Pot,Source\nAloe vera,9 cm,Mesa\n,12 cm,Uhlig\nAloe vera,9 cm,Mesa\nAloe vera,11 cm,Mesa\nAloe vera,,Mesa\n';
  it('a row with no name says its line and what it holds', () => {
    const r = read(sheet);
    expect(r.noName).toBe(1);
    expect(r.nameless).toEqual([{ line: 3, text: '12 cm, Uhlig' }]);
  });
  it('the same in every cell is said; a pot apart is not the same', () => {
    expect(read(sheet).rows.map((r) => [r.line, r.sameAs])).toEqual([[2, undefined], [4, 2], [5, undefined], [6, undefined]]);
  });
  it('filled and blank, in the sheet\'s order', () => {
    const s = parseCsv(sheet);
    expect(columnCounts(s, [{ i: 1, name: 'Pot', to: '' }, { i: 0, name: 'Name', to: '' }], read(sheet).rows.map((r) => r.line))).toEqual([
      { i: 0, name: 'Name', to: '', filled: 4, blank: 0 },
      { i: 1, name: 'Pot', to: '', filled: 3, blank: 1 }
    ]);
  });
});

describe('r393a 6: a line changed since is left out until it is added', () => {
  const again = (was: string, now: string) => {
    const plants = read(was).rows.map((r, i) => ({ id: `r${i}`, acc: `2024-000${i + 1}`, taxonName: r.name, cultivar: null, acquired: r.acquired, sourceFrom: r.source, importKey: r.importKeys![0] }));
    const next = read(now).rows;
    const here = new Set(plants.map((p) => p.importKey));
    return markChanged(markImported(next, (k) => here.has(k)), plants, new Set(next.flatMap((r) => r.importKeys ?? [])));
  };
  it('a corrected note, a date filled in, and a new plant', () => {
    const got = again('species,acquired,source,notes\nCopiapoa cinerea,2024-05-01,Uhlig,one\nLithops lesliei,,Mesa,\n', 'species,acquired,source,notes\nCopiapoa cinerea,2024-05-01,Uhlig,one now two heads\nLithops lesliei,2023-03-02,Mesa,\nAloe vera,,Mesa,\n');
    // Round 442: a line is left out by itself only where the plant's date and source are both the line's; the date filled in is asked about, and still not added.
    expect(got.map((r) => [r.name, !!r.changed, !!r.nameOnly, r.drop, r.changedFrom])).toEqual([['Copiapoa cinerea', true, false, true, '2024-0001'], ['Lithops lesliei', false, true, true, '2024-0002'], ['Aloe vera', false, false, false, undefined]]);
    const p = passOf(got, 1); // a line left out takes no room in a pass
    expect([p.rows.length, p.later]).toEqual([3, 0]);
  });
  it('a date that differs is another plant, and each plant explains one line', () => {
    const got = again('species,acquired\nAloe vera,2024-05-01\nLithops lesliei,\n', 'species,acquired,notes\nAloe vera,2024-06-01,x\nLithops lesliei,2023-03-02,a\nLithops lesliei,,b\n');
    // Round 436: a line and a plant with no date and no source in common share the name alone, and that is asked, not left out.
    expect(got.map((r) => [!!r.changed, !!r.nameOnly])).toEqual([[false, false], [false, false], [false, true]]);
  });
});
