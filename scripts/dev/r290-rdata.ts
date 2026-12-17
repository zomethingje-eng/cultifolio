/**
 * Round 290 (the data hand-off's source 8, a seed-dormancy table that comes as one R workspace): a reader of R's
 * serialisation format, decoding only. The repository has no R and takes no package for this (package.json is not to
 * change), so this reads the bytes with Node's own zlib and nothing else.
 *
 *   npx tsx scripts/dev/r290-rdata.ts <file.Rdata> [--tsv <variable> <out.tsv>] [--top 8]
 *
 * It prints what the workspace holds: each variable, and for a data frame each column with its kind, how many values
 * are missing, how many are distinct and the commonest. With --tsv it writes one data frame as a tab-separated table.
 *
 * **What it reads, and what it refuses.** A workspace is data that R would turn back into objects, and some kinds of
 * object are code. This reader builds no object that can run and evaluates nothing. It reads: NULL; logical, integer,
 * double and character vectors; lists; attributes (so factors and data frames, which are vectors with attributes); the
 * symbols that name them; and the compact form R writes for a plain sequence such as 1:n (its length, first value and
 * step). **Anything else is refused, the whole file with it, naming the kind and where it
 * sits:** a closure, an environment, a promise, a call, an expression, byte-code, an external pointer, a weak
 * reference, an S4 object, a complex or raw vector, a namespace or package reference, and any other compact form. A
 * refusal is a `Refused` error; nothing of a refused file is returned.
 *
 * The format (R's serialize.c, version 2 and 3, the binary "X" form inside gzip; `save()` writes "RDX2" or "RDX3"
 * before it, `saveRDS()` nothing): every item starts with a 32-bit big-endian word of flags, the kind in its low
 * byte, "has attributes" at 0x200, "has a tag" at 0x400, and for a string its encoding in the bits from 12 up. A
 * vector is its length and its values, big-endian; a string is its byte length (-1 for NA) and its bytes; a pairlist
 * (the workspace itself, and every set of attributes) is a chain of tagged items ended by the NULL marker, 254. A
 * symbol met a second time is written as a reference to the first (255).
 *
 * A table of four million rows is some gigabytes unpacked, so the file is read as a stream and a character vector is
 * kept as its distinct strings and one index a value (`dict`, `codes`), not as four million strings.
 */
import { createReadStream } from 'node:fs';
import { createGunzip, constants as Z } from 'node:zlib';
import { writeFileSync } from 'node:fs';

export class Refused extends Error {}

export const NA_INT = -2147483648;
export type Attrs = Record<string, RValue>;
export type RValue =
  | { t: 'null' }
  | { t: 'logical' | 'integer'; v: Int32Array; attr?: Attrs }
  | { t: 'double'; v: Float64Array; /** Which values are R's NA (a NaN with its own mark), not a computed NaN. */ na: Set<number>; attr?: Attrs }
  | { t: 'character'; dict: string[]; /** An index into dict a value; -1 is NA. */ codes: Int32Array; attr?: Attrs }
  | { t: 'list'; v: RValue[]; attr?: Attrs };

/** The kinds refused, by R's number for them. */
const REFUSED_KINDS: Record<number, string> = {
  3: 'a closure (a function)', 4: 'an environment', 5: 'a promise', 6: 'a call (code)', 7: 'a special function', 8: 'a built-in function',
  15: 'a complex vector', 17: 'a "..." object', 18: 'an "any" object', 20: 'an expression (code)', 21: 'byte-code', 22: 'an external pointer',
  23: 'a weak reference', 24: 'a raw vector', 25: 'an S4 object',
  253: 'a reference to the global environment', 252: 'an unbound-value marker', 251: 'a missing-argument marker', 250: 'a reference to the base namespace',
  249: 'a namespace reference', 248: 'a package reference', 247: 'a persistent reference', 246: 'a class reference', 245: 'a generic-function reference',
  244: 'byte-code', 243: 'byte-code', 242: 'the empty environment', 241: 'the base environment', 240: 'a call with attributes (code)', 239: 'a pairlist with attributes'
};

/** Bytes as they come, with a synchronous fast path: `has(n)` is a comparison, and only a shortfall waits for the stream. */
class Source {
  buf: Buffer = Buffer.alloc(0);
  pos = 0;
  read = 0;
  private it: AsyncIterator<Buffer>;
  constructor(chunks: AsyncIterable<Buffer> | Iterable<Buffer>) {
    this.it = (Symbol.asyncIterator in chunks ? (chunks as AsyncIterable<Buffer>)[Symbol.asyncIterator]() : (async function* () { yield* chunks as Iterable<Buffer>; })());
  }
  has(n: number): boolean { return this.buf.length - this.pos >= n; }
  async fill(n: number): Promise<void> {
    while (this.buf.length - this.pos < n) {
      const { value, done } = await this.it.next();
      if (done) throw new Refused(`the file ends ${n - (this.buf.length - this.pos)} bytes short, at byte ${this.read + this.pos}`);
      const rest = this.buf.subarray(this.pos);
      this.read += this.pos;
      this.buf = rest.length ? Buffer.concat([rest, value]) : value;
      this.pos = 0;
    }
  }
  async int(): Promise<number> { if (!this.has(4)) await this.fill(4); const v = this.buf.readInt32BE(this.pos); this.pos += 4; return v; }
  async bytes(n: number): Promise<Buffer> { if (!this.has(n)) await this.fill(n); const b = this.buf.subarray(this.pos, this.pos + n); this.pos += n; return b; }
  /** Whether anything is left: the stream's end is not known until asked. */
  async more(): Promise<boolean> { if (this.has(1)) return true; try { await this.fill(1); return true; } catch { return false; } }
}

type Sym = { sym: string };
type Pairs = Array<[tag: string | null, value: RValue]>;

class Reader {
  private refs: Sym[] = [];
  private native = 'utf8';
  constructor(private s: Source) {}

  /** The lines before the first item: the form, the versions, and in version 3 the writer's own encoding. */
  async header(): Promise<{ version: number; writer: string; encoding: string }> {
    const form = (await this.s.bytes(2)).toString('latin1');
    if (form !== 'X\n') throw new Refused(`not the binary form (it starts ${JSON.stringify(form)}; "A\\n" is R's text form, which this does not read)`);
    const version = await this.s.int(), w = await this.s.int();
    await this.s.int();
    if (version !== 2 && version !== 3) throw new Refused(`serialisation version ${version}: this reads 2 and 3`);
    let encoding = 'not stated (version 2)';
    if (version === 3) {
      const n = await this.s.int();
      if (n < 0 || n > 64) throw new Refused(`an encoding name of ${n} bytes`);
      encoding = (await this.s.bytes(n)).toString('latin1');
      const e = encoding.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (e === 'UTF8' || e === 'ASCII' || e === 'ANSIX341968') this.native = 'utf8';
      else if (e === 'LATIN1' || e === 'ISO88591' || e === 'CP1252' || e === 'WINDOWS1252') this.native = 'latin1';
      else throw new Refused(`strings in the writer's own encoding, ${encoding}, which this does not read`);
    }
    return { version, writer: `${w >> 16}.${(w >> 8) & 255}.${w & 255}`, encoding };
  }

  private refuse(kind: number, path: string): never {
    throw new Refused(`${path}: holds ${REFUSED_KINDS[kind] ?? `an object of a kind this reader does not know (${kind})`}; the file is refused whole`);
  }

  private async length(path: string): Promise<number> {
    const n = await this.s.int();
    if (n === -1) throw new Refused(`${path}: a vector of more than 2,147,483,647 values`);
    if (n < 0) throw new Refused(`${path}: a length of ${n}`);
    return n;
  }

  private decode(b: Buffer, levels: number): string {
    // The string's own mark: UTF-8 (8) or ASCII (64); Latin-1 (4); "bytes" (2), read as Latin-1 so that nothing is lost; none: the writer's.
    if (levels & 8 || levels & 64) return b.toString('utf8');
    if (levels & 4 || levels & 2) return b.toString('latin1');
    return b.toString(this.native as BufferEncoding);
  }

  /** A symbol: written once as a string, afterwards as a reference to it. */
  private async symbol(flags: number, path: string): Promise<Sym> {
    const kind = flags & 0xff;
    if (kind === 255) {
      let i = flags >>> 8;
      if (i === 0) i = await this.s.int();
      const r = this.refs[i - 1];
      if (!r) throw new Refused(`${path}: a reference to item ${i}, which is not a symbol read before it`);
      return r;
    }
    if (kind !== 1) this.refuse(kind, `${path} (where a name is expected)`);
    const f = await this.s.int();
    if ((f & 0xff) !== 9) throw new Refused(`${path}: a symbol that is not a string`);
    const n = await this.s.int();
    if (n < 0) throw new Refused(`${path}: a symbol with no name`);
    const sym = { sym: this.decode(await this.s.bytes(n), f >>> 12) };
    this.refs.push(sym);
    return sym;
  }

  /** A pairlist from its first cell's flags: tagged values, ended by the NULL marker. Read only as a workspace or as attributes. */
  async pairs(flags: number, path: string): Promise<Pairs> {
    const out: Pairs = [];
    let f = flags;
    for (;;) {
      const kind = f & 0xff;
      if (kind === 254 || kind === 0) return out;
      if (kind !== 2) this.refuse(kind, `${path} (inside a pairlist, where its next cell is expected)`);
      if (f & 0x200) this.refuse(239, path);
      let tag: string | null = null;
      if (f & 0x400) tag = (await this.symbol(await this.s.int(), `${path}, a tag`)).sym;
      out.push([tag, await this.value(await this.s.int(), `${path} → ${tag ?? `[${out.length + 1}]`}`)]);
      f = await this.s.int();
    }
  }

  private async attrs(flags: number, path: string): Promise<Attrs | undefined> {
    if (!(flags & 0x200)) return undefined;
    const out: Attrs = {};
    for (const [tag, v] of await this.pairs(await this.s.int(), `${path}, attributes`)) {
      if (tag == null) throw new Refused(`${path}: an attribute with no name`);
      out[tag] = v;
    }
    return out;
  }

  /** One value from its flags. Only data: see the head of the file for what is refused. */
  async value(flags: number, path: string): Promise<RValue> {
    const kind = flags & 0xff, s = this.s;
    switch (kind) {
      case 254: case 0: return { t: 'null' };
      case 10: case 13: {
        const n = await this.length(path), v = new Int32Array(n);
        for (let i = 0; i < n;) {
          if (!s.has(4)) await s.fill(4);
          const k = Math.min(n - i, (s.buf.length - s.pos) >> 2);
          for (let j = 0; j < k; j++, s.pos += 4) v[i + j] = s.buf.readInt32BE(s.pos);
          i += k;
        }
        const attr = await this.attrs(flags, path);
        return { t: kind === 10 ? 'logical' : 'integer', v, ...(attr ? { attr } : {}) };
      }
      case 14: {
        const n = await this.length(path), v = new Float64Array(n), na = new Set<number>();
        for (let i = 0; i < n;) {
          if (!s.has(8)) await s.fill(8);
          const k = Math.min(n - i, (s.buf.length - s.pos) >> 3);
          for (let j = 0; j < k; j++, s.pos += 8) {
            const x = s.buf.readDoubleBE(s.pos);
            v[i + j] = x;
            // R's NA for a double: a NaN whose low word is 1954.
            if (x !== x && s.buf.readUInt32BE(s.pos + 4) === 1954) na.add(i + j);
          }
          i += k;
        }
        const attr = await this.attrs(flags, path);
        return { t: 'double', v, na, ...(attr ? { attr } : {}) };
      }
      case 16: {
        const n = await this.length(path), codes = new Int32Array(n), dict: string[] = [], seen = new Map<string, number>();
        // A table's column repeats its last value often: the bytes are compared before a string is made of them.
        let last: Buffer | null = null, lastLevels = -1, lastCode = -1;
        for (let i = 0; i < n; i++) {
          if (!s.has(8)) await s.fill(8);
          const f = s.buf.readInt32BE(s.pos), len = s.buf.readInt32BE(s.pos + 4);
          if ((f & 0xff) !== 9) throw new Refused(`${path}: value ${i + 1} of a character vector is not a string (kind ${f & 0xff})`);
          s.pos += 8;
          if (len === -1) { codes[i] = -1; continue; }
          if (len < 0) throw new Refused(`${path}: a string of length ${len}`);
          if (!s.has(len)) await s.fill(len);
          const b = s.buf.subarray(s.pos, s.pos + len);
          s.pos += len;
          if (last && lastLevels === f >>> 12 && last.length === len && last.equals(b)) { codes[i] = lastCode; continue; }
          const str = this.decode(b, f >>> 12);
          let c = seen.get(str);
          if (c === undefined) { c = dict.length; dict.push(str); seen.set(str, c); }
          codes[i] = c;
          last = Buffer.from(b); lastLevels = f >>> 12; lastCode = c;
        }
        const attr = await this.attrs(flags, path);
        return { t: 'character', dict, codes, ...(attr ? { attr } : {}) };
      }
      case 19: {
        const n = await this.length(path), v: RValue[] = [];
        for (let i = 0; i < n; i++) v.push(await this.value(await s.int(), `${path} → [${i + 1}]`));
        const attr = await this.attrs(flags, path);
        return { t: 'list', v, ...(attr ? { attr } : {}) };
      }
      case 238: return this.compact(path);
      case 2: throw new Refused(`${path}: holds a pairlist as a value; this reads one only as the workspace itself or as attributes`);
      case 1: case 255: throw new Refused(`${path}: holds a bare symbol (a name, as code holds them)`);
      case 9: throw new Refused(`${path}: a string outside a character vector`);
      default: return this.refuse(kind, path);
    }
  }

  /**
   * A compact form (R calls it ALTREP): its class, its state, its attributes. One is plain data and is read: an
   * integer or real sequence (the state is its length, first value and step). Every other is refused by name. The
   * dormancy file holds none; this path is proved on hand-written bytes only (r290b 3).
   */
  private async compact(path: string): Promise<RValue> {
    const info = await this.infoOf(path);
    let out: RValue;
    if (info === 'compact_intseq' || info === 'compact_realseq') {
      const st = await this.value(await this.s.int(), `${path}, the sequence's state`);
      if (st.t !== 'double' && st.t !== 'integer') throw new Refused(`${path}: a sequence whose state is not three numbers`);
      const [n, first, step] = [st.v[0], st.v[1], st.v[2]];
      if (st.v.length !== 3 || !(n >= 0) || n > 2147483647 || !Number.isFinite(first) || !Number.isFinite(step)) throw new Refused(`${path}: a sequence whose state is not a length, a first value and a step`);
      if (info === 'compact_intseq') { const v = new Int32Array(n); for (let i = 0; i < n; i++) v[i] = first + i * step; out = { t: 'integer', v }; }
      else { const v = new Float64Array(n); for (let i = 0; i < n; i++) v[i] = first + i * step; out = { t: 'double', v, na: new Set() }; }
    } else throw new Refused(`${path}: holds a compact form this reader does not read (${info}); the file is refused whole`);
    const f = await this.s.int();
    if ((f & 0xff) !== 254 && (f & 0xff) !== 0) {
      const attr: Attrs = {};
      for (const [tag, v] of await this.pairs(f, `${path}, attributes`)) { if (tag == null) throw new Refused(`${path}: an attribute with no name`); attr[tag] = v; }
      out = { ...out, attr };
    }
    return out;
  }

  /** A compact form's class: a pairlist of the class's name, its package's name and a kind number, all read as names and a number only. */
  private async infoOf(path: string): Promise<string> {
    let f = await this.s.int();
    const names: string[] = [];
    for (let i = 0; i < 2; i++) {
      if ((f & 0xff) !== 2 || f & 0x600) throw new Refused(`${path}: a compact form with no class name`);
      names.push((await this.symbol(await this.s.int(), `${path}, a compact form's class`)).sym);
      f = await this.s.int();
    }
    if ((f & 0xff) !== 2 || f & 0x600) throw new Refused(`${path}: a compact form with no kind`);
    const kind = await this.value(await this.s.int(), `${path}, a compact form's kind`);
    if (kind.t !== 'integer' || kind.v.length !== 1) throw new Refused(`${path}: a compact form whose kind is not one number`);
    const end = await this.s.int();
    if ((end & 0xff) !== 254) throw new Refused(`${path}: a compact form whose class holds more than a name, a package and a kind`);
    if (names[1] !== 'base') throw new Refused(`${path}: holds a compact form of the package ${names[1]} (${names[0]}); only R's own are read`);
    return names[0];
  }
}

export interface Workspace { version: number; writer: string; encoding: string; saved: 'workspace' | 'one object'; vars: Map<string, RValue> }

/** A workspace (save) or one object (saveRDS) from its unpacked bytes, as chunks. */
export async function readSerialized(chunks: AsyncIterable<Buffer> | Iterable<Buffer>): Promise<Workspace> {
  const s = new Source(chunks);
  await s.fill(5);
  const magic = s.buf.subarray(s.pos, s.pos + 5).toString('latin1');
  const workspace = magic === 'RDX2\n' || magic === 'RDX3\n';
  if (workspace) s.pos += 5;
  else if (/^RD[AB][23]\n$/.test(magic)) throw new Refused(`a workspace in R's ${magic[2] === 'A' ? 'text' : 'native binary'} form (${magic.trim()}), which this does not read`);
  const r = new Reader(s);
  const head = await r.header();
  const vars = new Map<string, RValue>();
  const first = await s.int();
  if (workspace) {
    for (const [tag, v] of await r.pairs(first, 'the workspace')) {
      if (tag == null) throw new Refused('the workspace holds a value with no name');
      vars.set(tag, v);
    }
  } else vars.set('(the object)', await r.value(first, 'the object'));
  if (await s.more()) throw new Refused('bytes follow the end of the data');
  return { ...head, saved: workspace ? 'workspace' : 'one object', vars };
}

/** A file as R writes it: gzip (the default of save and saveRDS). bzip2 and xz are refused by their first bytes. */
export async function readRData(path: string): Promise<Workspace> {
  const fh = createReadStream(path, { start: 0, end: 5 });
  let head = Buffer.alloc(0);
  for await (const c of fh) head = Buffer.concat([head, c as Buffer]);
  if (head[0] === 0x42 && head[1] === 0x5a) throw new Refused('compressed with bzip2, which this does not read');
  if (head[0] === 0xfd && head.subarray(1, 5).toString('latin1') === '7zXZ') throw new Refused('compressed with xz, which this does not read');
  const gz = head[0] === 0x1f && head[1] === 0x8b;
  const raw = createReadStream(path, { highWaterMark: 1 << 20 });
  const stream = gz ? raw.pipe(createGunzip({ chunkSize: 1 << 22, finishFlush: Z.Z_FINISH })) : raw;
  try { return await readSerialized(stream as AsyncIterable<Buffer>); }
  finally { raw.destroy(); }
}

const classOf = (v: RValue): string[] => { const c = v.t !== 'null' ? v.attr?.class : undefined; return c && c.t === 'character' ? [...c.codes].map((i) => c.dict[i]) : []; };
const namesOf = (v: RValue): string[] => { const c = v.t !== 'null' ? v.attr?.names : undefined; return c && c.t === 'character' ? [...c.codes].map((i) => (i < 0 ? '' : c.dict[i])) : []; };

/** A column as strings: a character vector, a factor (integers into its levels), numbers and logicals written plainly; NA is null. */
export function cell(v: RValue): (i: number) => string | null {
  if (v.t === 'character') return (i) => (v.codes[i] < 0 ? null : v.dict[v.codes[i]]);
  if (v.t === 'integer' || v.t === 'logical') {
    const lv = v.attr?.levels;
    if (v.t === 'integer' && lv && lv.t === 'character' && classOf(v).includes('factor')) return (i) => (v.v[i] === NA_INT ? null : lv.dict[lv.codes[v.v[i] - 1]] ?? null);
    if (v.t === 'logical') return (i) => (v.v[i] === NA_INT ? null : v.v[i] ? 'TRUE' : 'FALSE');
    return (i) => (v.v[i] === NA_INT ? null : String(v.v[i]));
  }
  if (v.t === 'double') return (i) => (v.na.has(i) ? null : String(v.v[i]));
  return () => null;
}
export const lengthOf = (v: RValue): number => (v.t === 'null' ? 0 : v.t === 'character' ? v.codes.length : v.v.length);

export interface Frame { rows: number; names: string[]; cols: RValue[] }
/** A data frame: a list of equally long columns with names and the class. Null if the value is not one. */
export function frameOf(v: RValue): Frame | null {
  if (v.t !== 'list' || !classOf(v).includes('data.frame')) return null;
  const names = namesOf(v);
  if (names.length !== v.v.length) return null;
  const rows = v.v.length ? lengthOf(v.v[0]) : 0;
  if (v.v.some((c) => c.t === 'list' || lengthOf(c) !== rows)) return null;
  return { rows, names, cols: v.v };
}

function kindWords(v: RValue): string {
  if (v.t === 'null') return 'NULL';
  const cls = classOf(v);
  if (v.t === 'integer' && cls.includes('factor')) { const lv = v.attr?.levels; return `factor, ${lv && lv.t === 'character' ? lv.codes.length : '?'} levels`; }
  return `${v.t}${cls.length ? ` (class ${cls.join(', ')})` : ''}`;
}

/** What a column holds: how many missing, how many distinct, the commonest. */
export function describeColumn(v: RValue, top: number): string {
  const n = lengthOf(v), get = cell(v);
  const tally = new Map<string, number>();
  let na = 0;
  if (v.t === 'character') { const c = new Int32Array(v.dict.length); for (let i = 0; i < n; i++) { if (v.codes[i] < 0) na++; else c[v.codes[i]]++; } v.dict.forEach((s, i) => { if (c[i]) tally.set(s, c[i]); }); }
  else if (v.t === 'double' && !classOf(v).length) {
    let lo = Infinity, hi = -Infinity; const d = new Set<number>();
    for (let i = 0; i < n; i++) { const x = v.v[i]; if (x !== x) { na++; continue; } if (x < lo) lo = x; if (x > hi) hi = x; if (d.size < 100000) d.add(x); }
    return `${kindWords(v)}; ${na.toLocaleString('en-GB')} missing; ${d.size >= 100000 ? 'over 100,000' : d.size.toLocaleString('en-GB')} distinct; from ${lo} to ${hi}`;
  } else for (let i = 0; i < n; i++) { const s = get(i); if (s == null) na++; else tally.set(s, (tally.get(s) ?? 0) + 1); }
  const order = [...tally].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  return `${kindWords(v)}; ${na.toLocaleString('en-GB')} missing; ${tally.size.toLocaleString('en-GB')} distinct; the commonest: ${order.slice(0, top).map(([s, c]) => `${JSON.stringify(s.length > 60 ? `${s.slice(0, 60)}…` : s)} ${c.toLocaleString('en-GB')}`).join(', ')}`;
}

export function describe(w: Workspace, top = 8): string[] {
  const out = [`saved as ${w.saved === 'workspace' ? 'a workspace' : 'one object'}, serialisation version ${w.version}, written by R ${w.writer}, strings in ${w.encoding}; ${w.vars.size} variable${w.vars.size === 1 ? '' : 's'}`];
  for (const [name, v] of w.vars) {
    const f = frameOf(v);
    if (!f) { out.push(`${name}: ${kindWords(v)}, ${lengthOf(v).toLocaleString('en-GB')} long${v.t === 'list' ? `; names: ${namesOf(v).join(', ')}` : ''}`); continue; }
    out.push(`${name}: a data frame of ${f.rows.toLocaleString('en-GB')} rows and ${f.names.length} columns`);
    f.names.forEach((c, i) => out.push(`  ${c}: ${describeColumn(f.cols[i], top)}`));
  }
  return out;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/dev/r290-rdata.ts')) {
  const args = process.argv.slice(2);
  const ti = args.indexOf('--tsv'), pi = args.indexOf('--top');
  const file = args.find((a: string, i: number) => !a.startsWith('--') && !(ti >= 0 && (i === ti + 1 || i === ti + 2)) && !(pi >= 0 && i === pi + 1));
  if (!file) { console.error('usage: npx tsx scripts/dev/r290-rdata.ts <file.Rdata> [--tsv <variable> <out.tsv>] [--top 8]'); process.exit(2); }
  readRData(file).then((w) => {
    for (const l of describe(w, pi >= 0 ? Number(args[pi + 1]) : 8)) console.log(l);
    if (ti >= 0) {
      const v = w.vars.get(args[ti + 1]), f = v && frameOf(v);
      if (!f) { console.error(`--tsv: ${args[ti + 1]} is not a data frame of the workspace`); process.exit(1); return; }
      const get = f.cols.map(cell), clean = (s: string | null) => (s == null ? 'NA' : s.replace(/[\t\r\n]+/g, ' '));
      const lines = [f.names.join('\t')];
      for (let i = 0; i < f.rows; i++) lines.push(get.map((g) => clean(g(i))).join('\t'));
      writeFileSync(args[ti + 2], lines.join('\n') + '\n');
      console.log(`wrote ${args[ti + 2]}: ${f.rows.toLocaleString('en-GB')} rows`);
    }
  }).catch((e) => { console.error(e instanceof Refused ? `REFUSED: ${e.message}` : e); process.exit(1); });
}
