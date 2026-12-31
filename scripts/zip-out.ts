/**
 * A zip written to disk one file at a time (round 456), so the published copy of the reference is not held in memory.
 *
 * An ordinary zip's end record counts to 65,535. Past that the ZIP64 records carry the count, and the ordinary one says "read
 * those" (PKWARE's APPNOTE 4.3.14 to 4.4.24): December's copy held 73,379 files and said 7,843. No file here, and no archive, may
 * reach 4 GB, and one that would stops the writing: the sizes stay in the ordinary fields.
 */
import { closeSync, openSync, writeSync } from 'node:fs';
import { crc32, deflateRawSync } from 'node:zlib';

const MOST = 0xffff, WIDE = 0xffffffff;

export interface ZipOut { put(name: string, text: string): void; end(): { files: number; bytes: number } }

export function zipTo(path: string, day: string): ZipOut {
  const fd = openSync(path, 'w');
  const [y, m, d] = day.split('-').map(Number);
  const date = ((y - 1980) << 9) | (m << 5) | d;
  const list: Buffer[] = [];
  const names = new Set<string>();
  let at = 0;
  const write = (b: Buffer) => { for (let i = 0; i < b.length; ) i += writeSync(fd, b, i); at += b.length; };
  return {
    put(name, text) {
      if (names.has(name)) throw new Error(`zip: ${name} twice`);
      names.add(name);
      const raw = Buffer.from(text, 'utf8'), body = deflateRawSync(raw, { level: 6 }), called = Buffer.from(name, 'utf8'), start = at;
      if (raw.length >= WIDE || start + body.length + 100_000 >= WIDE) throw new Error(`zip: ${name} would pass 4 GB`);
      // From "version needed" to "extra length", the same in both headers: UTF-8 names (bit 11), deflated, midnight of the day.
      const h = Buffer.alloc(26);
      h.writeUInt16LE(20, 0); h.writeUInt16LE(0x800, 2); h.writeUInt16LE(8, 4); h.writeUInt16LE(date, 8);
      h.writeUInt32LE(crc32(raw), 10); h.writeUInt32LE(body.length, 14); h.writeUInt32LE(raw.length, 18); h.writeUInt16LE(called.length, 22);
      write(Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), h, called, body]));
      const tail = Buffer.alloc(14);
      tail.writeUInt32LE(start, 10);
      list.push(Buffer.concat([Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), h, tail, called]));
    },
    end() {
      const start = at, n = list.length;
      for (let i = 0; i < n; i += 1000) write(Buffer.concat(list.slice(i, i + 1000)));
      const size = at - start;
      if (at >= WIDE) throw new Error('zip: the archive would pass 4 GB');
      if (n >= MOST) {
        const e = Buffer.alloc(76), here = at;
        e.writeUInt32LE(0x06064b50, 0); e.writeBigUInt64LE(44n, 4); e.writeUInt16LE(45, 12); e.writeUInt16LE(45, 14);
        e.writeBigUInt64LE(BigInt(n), 24); e.writeBigUInt64LE(BigInt(n), 32); e.writeBigUInt64LE(BigInt(size), 40); e.writeBigUInt64LE(BigInt(start), 48);
        e.writeUInt32LE(0x07064b50, 56); e.writeBigUInt64LE(BigInt(here), 64); e.writeUInt32LE(1, 72);
        write(e);
      }
      const e = Buffer.alloc(22);
      e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Math.min(n, MOST), 8); e.writeUInt16LE(Math.min(n, MOST), 10); e.writeUInt32LE(size, 12); e.writeUInt32LE(start, 16);
      write(e);
      closeSync(fd);
      return { files: n, bytes: at };
    }
  };
}
