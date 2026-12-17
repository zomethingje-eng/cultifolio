/**
 * One member of a zip, streamed and inflated in this process (round 300): no tar or unzip child, so a pass stopped early
 * (the first gigabyte's measure) stops at once and leaves nothing running. Zip64 is read (GBIF's archive is 65 GB, its
 * occurrence.txt 200.7 GB unpacked); the member must be stored or deflated, as GBIF's downloads are.
 */
import { openSync, readSync, fstatSync, closeSync, createReadStream } from 'node:fs';
import { createInflateRaw } from 'node:zlib';
import { StringDecoder } from 'node:string_decoder';
import type { Readable } from 'node:stream';

export interface ZipEntry { name: string; method: number; compressed: number; size: number; offset: number }

function readAt(fd: number, pos: number, len: number): Buffer {
  const b = Buffer.alloc(len);
  const n = readSync(fd, b, 0, len, pos);
  return b.subarray(0, n);
}

/** The zip's members, from its central directory. */
export function zipEntries(path: string): ZipEntry[] {
  const fd = openSync(path, 'r');
  try {
    const size = fstatSync(fd).size;
    const tailLen = Math.min(size, 65_557);
    const tail = readAt(fd, size - tailLen, tailLen);
    const e = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    if (e < 0) throw new Error(`${path}: not a zip (no end of central directory)`);
    let cdSize = tail.readUInt32LE(e + 12), cdOff = tail.readUInt32LE(e + 16);
    if (cdOff === 0xffffffff || cdSize === 0xffffffff) {
      const loc = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 0x06, 0x07]), e);
      if (loc < 0) throw new Error(`${path}: zip64 with no locator`);
      const z = readAt(fd, Number(tail.readBigUInt64LE(loc + 8)), 56);
      if (z.readUInt32LE(0) !== 0x06064b50) throw new Error(`${path}: zip64 end record not found`);
      cdSize = Number(z.readBigUInt64LE(40)); cdOff = Number(z.readBigUInt64LE(48));
    }
    const cd = readAt(fd, cdOff, cdSize);
    const out: ZipEntry[] = [];
    for (let p = 0; p + 46 <= cd.length && cd.readUInt32LE(p) === 0x02014b50;) {
      const nl = cd.readUInt16LE(p + 28), el = cd.readUInt16LE(p + 30), cl = cd.readUInt16LE(p + 32);
      let compressed = cd.readUInt32LE(p + 20), sz = cd.readUInt32LE(p + 24), offset = cd.readUInt32LE(p + 42);
      for (let x = p + 46 + nl, end = x + el; x + 4 <= end;) {
        const id = cd.readUInt16LE(x), len = cd.readUInt16LE(x + 2);
        if (id === 1) {
          let q = x + 4;
          if (sz === 0xffffffff) { sz = Number(cd.readBigUInt64LE(q)); q += 8; }
          if (compressed === 0xffffffff) { compressed = Number(cd.readBigUInt64LE(q)); q += 8; }
          if (offset === 0xffffffff) { offset = Number(cd.readBigUInt64LE(q)); q += 8; }
        }
        x += 4 + len;
      }
      out.push({ name: cd.toString('utf8', p + 46, p + 46 + nl), method: cd.readUInt16LE(p + 10), compressed, size: sz, offset });
      p += 46 + nl + el + cl;
    }
    return out;
  } finally { closeSync(fd); }
}

/** A member's bytes, inflated, as a stream; `size` is its size unpacked as the zip states it. */
export function memberStream(path: string, name: string | ((n: string) => boolean)): { stream: Readable; entry: ZipEntry } {
  const entry = zipEntries(path).find((x) => (typeof name === 'string' ? x.name === name : name(x.name)));
  if (!entry) throw new Error(`${path}: no member ${typeof name === 'string' ? name : 'that fits'}`);
  if (entry.method !== 0 && entry.method !== 8) throw new Error(`${path}: ${entry.name} is packed by method ${entry.method}, neither stored nor deflated`);
  const fd = openSync(path, 'r');
  const h = readAt(fd, entry.offset, 30);
  closeSync(fd);
  if (h.readUInt32LE(0) !== 0x04034b50) throw new Error(`${path}: ${entry.name}'s local header not found`);
  const start = entry.offset + 30 + h.readUInt16LE(26) + h.readUInt16LE(28);
  const raw = createReadStream(path, { start, end: start + entry.compressed - 1, highWaterMark: 1 << 20 });
  if (entry.method === 0) return { stream: raw, entry };
  const inflate = createInflateRaw({ chunkSize: 1 << 20 });
  raw.on('error', (e) => inflate.destroy(e));
  inflate.on('close', () => raw.destroy());
  return { stream: raw.pipe(inflate), entry };
}

/** A stream's lines (no line breaks), with the bytes read so far; stops when the caller breaks. */
export async function* lines(stream: Readable, bytes: { n: number } = { n: 0 }): AsyncGenerator<string> {
  const dec = new StringDecoder('utf8');
  let rest = '';
  try {
    for await (const chunk of stream as AsyncIterable<Buffer>) {
      bytes.n += chunk.length;
      const s = rest + dec.write(chunk);
      let from = 0;
      for (let i = s.indexOf('\n'); i >= 0; i = s.indexOf('\n', from)) { yield s.slice(from, i); from = i + 1; }
      rest = s.slice(from);
    }
    rest += dec.end();
    if (rest) yield rest;
  } finally { stream.destroy(); }
}
