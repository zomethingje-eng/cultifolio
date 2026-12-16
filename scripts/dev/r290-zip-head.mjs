// Round 290 (DATA-1's step 0): the members of a zip and the first line of each, read without unpacking anything.
//
//   node scripts/dev/r290-zip-head.mjs <zip> [<zip> ...] [--bytes 262144]
//
// For the question DATA-1 part 2 asks of the held GBIF downloads (bulk\occurrence.zip, 65 GB, and bulk\types.zip): which
// columns they carry. It reads the end of the file for the list of members (the zip64 records where the file is over
// 4 GB), then for each member its local header and the first `--bytes` of its data, inflated in memory, and prints the
// first line: the header of a table. It writes nothing and reads a few hundred kilobytes of each zip, whatever its size.
// The zip is data: nothing in it is run.
import { openSync, readSync, fstatSync, closeSync } from 'node:fs';
import { inflateRawSync, constants } from 'node:zlib';

const args = process.argv.slice(2);
const bi = args.indexOf('--bytes');
const BYTES = bi >= 0 ? Number(args[bi + 1]) : 262144;
const zips = args.filter((a, i) => !a.startsWith('--') && (bi < 0 || i !== bi + 1));
const RUN = process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/dev/r290-zip-head.mjs');
if (RUN && !zips.length) { console.error('usage: node scripts/dev/r290-zip-head.mjs <zip> [<zip> ...] [--bytes N]'); process.exit(2); }

function read(fd, pos, len) {
  const b = Buffer.alloc(len);
  const n = readSync(fd, b, 0, len, pos);
  return b.subarray(0, n);
}

/** The central directory's members: name, sizes, method and where the local header begins. */
export function members(fd, size) {
  const tailLen = Math.min(size, 65557 + 20);
  const tail = read(fd, size - tailLen, tailLen);
  let e = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (e < 0) throw new Error('no end-of-central-directory record: not a zip, or cut short');
  let count = tail.readUInt16LE(e + 10), cdSize = tail.readUInt32LE(e + 12), cdOff = tail.readUInt32LE(e + 16);
  const loc = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 0x06, 0x07]));
  if (loc >= 0 && (cdOff === 0xffffffff || cdSize === 0xffffffff || count === 0xffff)) {
    const at = Number(tail.readBigUInt64LE(loc + 8));
    const z = read(fd, at, 56);
    if (z.readUInt32LE(0) !== 0x06064b50) throw new Error('zip64 locator points at no zip64 record');
    count = Number(z.readBigUInt64LE(32)); cdSize = Number(z.readBigUInt64LE(40)); cdOff = Number(z.readBigUInt64LE(48));
  }
  const cd = read(fd, cdOff, cdSize);
  const out = [];
  for (let o = 0, i = 0; i < count && o + 46 <= cd.length; i++) {
    if (cd.readUInt32LE(o) !== 0x02014b50) throw new Error(`member ${i}: no central header`);
    const method = cd.readUInt16LE(o + 10);
    let csize = cd.readUInt32LE(o + 20), usize = cd.readUInt32LE(o + 24);
    const nLen = cd.readUInt16LE(o + 28), xLen = cd.readUInt16LE(o + 30), cLen = cd.readUInt16LE(o + 32);
    let off = cd.readUInt32LE(o + 42);
    const name = cd.toString('utf8', o + 46, o + 46 + nLen);
    // The zip64 extra field: the sizes and the offset that did not fit in 32 bits, in that order.
    for (let x = o + 46 + nLen; x + 4 <= o + 46 + nLen + xLen; ) {
      const id = cd.readUInt16LE(x), len = cd.readUInt16LE(x + 2);
      if (id === 1) {
        let p = x + 4;
        if (usize === 0xffffffff) { usize = Number(cd.readBigUInt64LE(p)); p += 8; }
        if (csize === 0xffffffff) { csize = Number(cd.readBigUInt64LE(p)); p += 8; }
        if (off === 0xffffffff) { off = Number(cd.readBigUInt64LE(p)); p += 8; }
      }
      x += 4 + len;
    }
    out.push({ name, method, csize, usize, off });
    o += 46 + nLen + xLen + cLen;
  }
  return out;
}

/** The first `want` bytes of a member, inflated; a stored member is read as it is. */
export function head(fd, m, want = BYTES) {
  const lh = read(fd, m.off, 30);
  if (lh.readUInt32LE(0) !== 0x04034b50) throw new Error(`${m.name}: no local header at ${m.off}`);
  const start = m.off + 30 + lh.readUInt16LE(26) + lh.readUInt16LE(28);
  const raw = read(fd, start, Math.min(want, m.csize));
  if (m.method === 0) return raw;
  if (m.method !== 8) throw new Error(`${m.name}: compression method ${m.method} not read`);
  // A cut stream: Z_SYNC_FLUSH gives what the bytes read hold and does not ask for the stream's end.
  return inflateRawSync(raw, { finishFlush: constants.Z_SYNC_FLUSH });
}

if (RUN) {
  for (const zip of zips) {
    const fd = openSync(zip, 'r');
    try {
      const size = fstatSync(fd).size;
      const ms = members(fd, size);
      console.log(`${zip}: ${size.toLocaleString('en-GB')} B, ${ms.length} member${ms.length === 1 ? '' : 's'}`);
      for (const m of ms) {
        console.log(`  ${m.name}: ${m.usize.toLocaleString('en-GB')} B (${m.csize.toLocaleString('en-GB')} B in the zip, method ${m.method})`);
        if (m.usize === 0 || m.name.endsWith('/')) continue;
        const text = head(fd, m).toString('utf8');
        const line = text.split(/\r?\n/)[0];
        const cols = line.split('\t');
        if (cols.length > 1) console.log(`    first line, ${cols.length} tab-separated columns: ${cols.join(' | ')}`);
        else console.log(`    first line: ${line.slice(0, 400)}`);
      }
    } finally { closeSync(fd); }
  }
}
