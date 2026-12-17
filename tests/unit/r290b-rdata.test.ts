/**
 * Round 290 (the data hand-off's source 8; docs/REVIEW-ROUND-290.md): the reader of R's serialisation format,
 * scripts/dev/r290-rdata.ts. The dormancy table comes as one R workspace; the repository has no R and takes no package
 * for it. A workspace can hold code, so the reader decodes data only and refuses the rest. The fixtures here are
 * written by hand, byte for byte, in the format: no R wrote them.
 *
 * 1. A workspace with one data frame is read whole: a factor through its levels, a character column with a missing
 *    value and a Latin-1 string, a double column with R's NA told from a computed NaN, a logical column, and a symbol
 *    met a second time read as a reference to the first. A column's repeated strings are kept once.
 * 2. The same bytes inside gzip, from a file, as R writes them.
 * 3. One object saved alone (saveRDS: no "RDX3" before it), holding the compact form of 5:7.
 * 4. **The refusals, each naming the kind and where it sits, nothing of the file returned:** a function, an
 *    environment, a call inside an attribute, an external pointer, byte-code, a compact form other than a sequence
 *    and one of another package, a pairlist as a value.
 * 5. A file that is not what it says: R's text form, a version this does not read, an encoding it does not read, a
 *    file cut short, bytes after the end, bzip2.
 *
 * On 33f9f15e: FAILED (no scripts/dev/r290-rdata.ts).
 */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { readSerialized, readRData, frameOf, cell, describe as describeWorkspace, Refused, NA_INT, type Workspace } from '../../scripts/dev/r290-rdata';

// ---- the format, written by hand ------------------------------------------------------------------------------------
const int = (...xs: number[]) => { const b = Buffer.alloc(4 * xs.length); xs.forEach((x, i) => b.writeInt32BE(x | 0, i * 4)); return b; };
const dbl = (x: number) => { const b = Buffer.alloc(8); b.writeDoubleBE(x); return b; };
/** R's NA for a double: a NaN whose low word is 1954. */
const NA_REAL = Buffer.from([0x7f, 0xf0, 0x00, 0x00, 0x00, 0x00, 0x07, 0xa2]);
const UTF8 = 8 << 12, LATIN1 = 4 << 12, ASCII = 64 << 12;
const HAS_ATTR = 0x200, HAS_TAG = 0x400, IS_OBJ = 0x100;
const chr = (s: string | null, mark = UTF8) => (s == null ? int(9, -1) : Buffer.concat([int(9 | mark, Buffer.byteLength(s, mark === LATIN1 ? 'latin1' : 'utf8')), Buffer.from(s, mark === LATIN1 ? 'latin1' : 'utf8')]));
const sym = (name: string) => Buffer.concat([int(1), chr(name, ASCII)]);
const ref = (i: number) => int((i << 8) | 255);
const NIL = int(254);
const strs = (xs: Array<string | null | Buffer>, flags = 0) => Buffer.concat([int(16 | flags, xs.length), ...xs.map((x) => (typeof x === 'string' || x === null ? chr(x) : x))]);
const ints = (xs: number[], flags = 0, kind = 13) => Buffer.concat([int(kind | flags, xs.length), int(...xs)]);
const reals = (xs: Array<number | Buffer>, flags = 0) => Buffer.concat([int(14 | flags, xs.length), ...xs.map((x) => (typeof x === 'number' ? dbl(x) : x))]);
/** A pairlist of tagged values, ended by the NULL marker. */
const pairs = (...cells: Array<[tag: Buffer, value: Buffer]>) => Buffer.concat([...cells.map(([t, v]) => Buffer.concat([int(2 | HAS_TAG), t, v])), NIL]);
const HEAD3 = Buffer.concat([Buffer.from('X\n', 'latin1'), int(3, 0x040202, 0x030500, 5), Buffer.from('UTF-8', 'latin1')]);
const workspace = (...vars: Array<[tag: Buffer, value: Buffer]>) => Buffer.concat([Buffer.from('RDX3\n', 'latin1'), HEAD3, pairs(...vars)]);

/**
 * dat <- data.frame(species = factor(c("Abies_alba", "Abies_alba", "Larix_decidua", NA)),
 *                   class = c("PD", "PD", NA, "café"), lat = c(47.5, NA, NaN, -3), wild = c(TRUE, FALSE, NA, TRUE))
 * The symbols in the order they are first written: dat 1, levels 2, class 3, names 4, row.names 5. The data frame's
 * own "class" attribute is the second use of that symbol: a reference to item 3.
 */
const species = Buffer.concat([ints([1, 1, 2, NA_INT], HAS_ATTR | IS_OBJ), pairs([sym('levels'), strs(['Abies_alba', 'Larix_decidua'])], [sym('class'), strs(['factor'])])]);
const cls = strs(['PD', 'PD', null, chr('café', LATIN1)]);
const lat = reals([47.5, NA_REAL, dbl(NaN), -3]);
const wild = ints([1, 0, NA_INT, 1], 0, 10);
const frame = Buffer.concat([
  int(19 | HAS_ATTR | IS_OBJ, 4), species, cls, lat, wild,
  pairs([sym('names'), strs(['species', 'class', 'lat', 'wild'])], [ref(3), strs(['data.frame'])], [sym('row.names'), ints([NA_INT, -4])])
]);
const DAT = workspace([sym('dat'), frame]);

const read = (b: Buffer, chunk = b.length) => { const cs: Buffer[] = []; for (let i = 0; i < b.length; i += chunk) cs.push(b.subarray(i, i + chunk)); return readSerialized(cs); };
const refusal = async (b: Buffer) => { try { await read(b); } catch (e) { expect(e).toBeInstanceOf(Refused); return (e as Error).message; } throw new Error('read, where a refusal was expected'); };

function expectFrame(w: Workspace) {
  expect(w).toMatchObject({ version: 3, writer: '4.2.2', encoding: 'UTF-8', saved: 'workspace' });
  expect([...w.vars.keys()]).toEqual(['dat']);
  const f = frameOf(w.vars.get('dat')!)!;
  expect(f.rows).toBe(4);
  expect(f.names).toEqual(['species', 'class', 'lat', 'wild']);
  const col = (i: number) => [0, 1, 2, 3].map(cell(f.cols[i]));
  expect(col(0)).toEqual(['Abies_alba', 'Abies_alba', 'Larix_decidua', null]);
  expect(col(1)).toEqual(['PD', 'PD', null, 'café']);
  expect(col(2)).toEqual(['47.5', null, 'NaN', '-3']);
  expect(col(3)).toEqual(['TRUE', 'FALSE', null, 'TRUE']);
  return f;
}

describe('r290b 1: a workspace with one data frame', () => {
  it('is read whole: a factor, a character column, R\'s NA beside a computed NaN, a logical, a symbol by reference', async () => {
    const f = expectFrame(await read(DAT));
    const c = f.cols[1];
    // "PD" twice is one entry of the column's strings and two indexes.
    expect(c.t === 'character' && c.dict).toEqual(['PD', 'café']);
    expect(c.t === 'character' && [...c.codes]).toEqual([0, 0, -1, 1]);
    const l = f.cols[2];
    expect(l.t === 'double' && [...l.na]).toEqual([1]);
  });
  it('whatever the sizes the bytes arrive in', async () => {
    for (const chunk of [1, 3, 7, 64]) expectFrame(await read(DAT, chunk));
  });
  it('says what it holds: the rows, each column\'s kind, the missing, the distinct', async () => {
    const lines = describeWorkspace(await read(DAT));
    expect(lines[0]).toBe('saved as a workspace, serialisation version 3, written by R 4.2.2, strings in UTF-8; 1 variable');
    expect(lines[1]).toBe('dat: a data frame of 4 rows and 4 columns');
    expect(lines[2]).toBe('  species: factor, 2 levels; 1 missing; 2 distinct; the commonest: "Abies_alba" 2, "Larix_decidua" 1');
    expect(lines[3]).toBe('  class: character; 1 missing; 2 distinct; the commonest: "PD" 2, "café" 1');
  });
});

describe('r290b 2: the file as R writes it', () => {
  it('gzip around the same bytes', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'r290b-'));
    writeFileSync(join(dir, 'x.Rdata'), gzipSync(DAT));
    expectFrame(await readRData(join(dir, 'x.Rdata')));
  });
  it('bzip2 and xz are refused by their first bytes', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'r290b-'));
    writeFileSync(join(dir, 'b.Rdata'), Buffer.concat([Buffer.from('BZh91AY&SY', 'latin1'), Buffer.alloc(32)]));
    writeFileSync(join(dir, 'x.Rdata'), Buffer.concat([Buffer.from([0xfd]), Buffer.from('7zXZ', 'latin1'), Buffer.alloc(32)]));
    await expect(readRData(join(dir, 'b.Rdata'))).rejects.toThrow(/bzip2/);
    await expect(readRData(join(dir, 'x.Rdata'))).rejects.toThrow(/xz/);
  });
});

/** A compact form's class: the class's name, the package's name, a kind number. */
const altClass = (name: Buffer, pkg: Buffer) => Buffer.concat([int(2), name, int(2), pkg, int(2), ints([13]), NIL]);

describe('r290b 3: one object saved alone, and the compact form of a sequence', () => {
  it('5:7 written as its length, first value and step', async () => {
    const w = await read(Buffer.concat([HEAD3, int(238), altClass(sym('compact_intseq'), sym('base')), reals([3, 5, 1]), NIL]));
    expect(w.saved).toBe('one object');
    const v = w.vars.get('(the object)')!;
    expect(v.t === 'integer' && [...v.v]).toEqual([5, 6, 7]);
  });
  it('a list of two vectors with names', async () => {
    const list = Buffer.concat([int(19 | HAS_ATTR, 2), ints([1, 2]), strs(['a']), pairs([sym('names'), strs(['n', 's'])])]);
    const v = (await read(Buffer.concat([HEAD3, list]))).vars.get('(the object)')!;
    expect(v.t).toBe('list');
    expect(v.t === 'list' && v.v.map((x) => x.t)).toEqual(['integer', 'character']);
  });
});

describe('r290b 4: what is not data is refused, the file with it', () => {
  it('a function', async () => {
    // A closure: its environment, its arguments, its body. The reader stops at the first word.
    expect(await refusal(workspace([sym('dat'), frame], [sym('f'), Buffer.concat([int(3), int(253), NIL, NIL])]))).toBe('the workspace → f: holds a closure (a function); the file is refused whole');
  });
  it('an environment', async () => {
    expect(await refusal(workspace([sym('e'), Buffer.concat([int(4), int(0)])]))).toMatch(/^the workspace → e: holds an environment/);
  });
  it('a call hidden in an attribute of a column', async () => {
    const col = Buffer.concat([ints([1, 2], HAS_ATTR), pairs([sym('note'), Buffer.concat([int(6), sym('system'), NIL])])]);
    expect(await refusal(workspace([sym('x'), col]))).toBe('the workspace → x, attributes → note: holds a call (code); the file is refused whole');
  });
  it('an external pointer, byte-code, an expression, an S4 object, a raw vector', async () => {
    for (const [kind, words] of [[22, 'an external pointer'], [21, 'byte-code'], [20, 'an expression (code)'], [25, 'an S4 object'], [24, 'a raw vector'], [5, 'a promise'], [249, 'a namespace reference']] as const) {
      expect(await refusal(workspace([sym('x'), Buffer.concat([int(19, 1), int(kind), int(0)])]))).toBe(`the workspace → x → [1]: holds ${words}; the file is refused whole`);
    }
  });
  it('a kind it has never heard of', async () => {
    expect(await refusal(workspace([sym('x'), int(99)]))).toMatch(/a kind this reader does not know \(99\)/);
  });
  it('a compact form other than a sequence, and one of another package', async () => {
    expect(await refusal(Buffer.concat([HEAD3, int(238), altClass(sym('deferred_string'), sym('base')), NIL, NIL]))).toMatch(/a compact form this reader does not read \(deferred_string\)/);
    expect(await refusal(Buffer.concat([HEAD3, int(238), altClass(sym('compact_intseq'), sym('evil')), reals([3, 5, 1]), NIL]))).toMatch(/a compact form of the package evil/);
  });
  it('a pairlist as a value, a bare symbol', async () => {
    expect(await refusal(workspace([sym('x'), pairs([sym('a'), ints([1])])]))).toMatch(/holds a pairlist as a value/);
    expect(await refusal(workspace([sym('x'), sym('y')]))).toMatch(/holds a bare symbol/);
  });
  it('a refusal returns nothing of the file', async () => {
    await expect(read(workspace([sym('dat'), frame], [sym('f'), int(3)]))).rejects.toBeInstanceOf(Refused);
  });
});

describe('r290b 5: a file that is not what it says', () => {
  it('R\'s text form, another version, another encoding', async () => {
    expect(await refusal(Buffer.concat([Buffer.from('RDX3\nA\n3\n', 'latin1')]))).toMatch(/not the binary form/);
    expect(await refusal(Buffer.concat([Buffer.from('RDA3\nA\n3\n', 'latin1')]))).toMatch(/text form/);
    expect(await refusal(Buffer.concat([Buffer.from('X\n', 'latin1'), int(4, 0, 0)]))).toMatch(/serialisation version 4/);
    expect(await refusal(Buffer.concat([Buffer.from('X\n', 'latin1'), int(3, 0, 0, 6), Buffer.from('EUC-JP', 'latin1'), NIL]))).toMatch(/EUC-JP/);
  });
  it('cut short, and bytes after the end', async () => {
    expect(await refusal(DAT.subarray(0, DAT.length - 9))).toMatch(/the file ends \d+ bytes short/);
    expect(await refusal(Buffer.concat([DAT, int(13, 0)]))).toBe('bytes follow the end of the data');
  });
  it('a length that is no length, a string where none belongs', async () => {
    expect(await refusal(workspace([sym('x'), int(13, -7)]))).toMatch(/a length of -7/);
    expect(await refusal(workspace([sym('x'), Buffer.concat([int(16, 1), int(13, 0)])]))).toMatch(/value 1 of a character vector is not a string/);
    expect(await refusal(workspace([sym('x'), ref(9)]))).toMatch(/holds a bare symbol|a reference to item 9/);
  });
});
