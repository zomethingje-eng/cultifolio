/**
 * Build and read backup zips. Pure over its inputs (a change log, a photo
 * reader, a photo writer) so the same code is unit-tested in Node and run in
 * the browser; the vault wiring is in ./io.ts.
 */
import { fromFlat, mediumLine, stepWords, partLabel } from '$core/medium';
import { Zip, ZipPassThrough, ZipDeflate, unzipSync, strToU8, strFromU8 } from 'fflate';
import * as v from 'valibot';
import { materialise, apply, live, known, readChanges, changeError, isComplete, type Change, type Record_ } from '$core/log';
import { kindOf, accNo, sowNo, EVENT_LABEL, MEASURES, KEPT_NUMBERS, type Accession, type Photo, type Sowing, type PlantEvent } from '$lib/db/types';
import { MAX_PHOTO_BYTES, SEAL_OVERHEAD } from '$lib/sync/limits';
import { isAttachmentRecord, attachmentOf, unwrap, EXT as PAPER_EXT, type Attachment } from '$lib/attach/attach';
import { PLANT_COLUMNS, plantCtx, plantNoOf, type PlantColumn } from './plant-columns';
import { ownFieldsOf, ownValue } from '$core/own-fields';
import { isPastStamp } from '$core/hlc';
import { isRecordedTime } from '$core/when';
import { BACKUP_FORMAT, BACKUP_V, Manifest, ChangeRow, photoPath, thumbPath } from './format';
import { BIG_RESTORE_BYTES } from './keep-file';
import { PIN_PREFIX } from '$lib/browse/pins';
import { linkId, crossOf } from '$lib/db/lineage';

/** Why a photo's bytes cannot be stored, or null: both files must be JPEGs (the app only ever writes JPEGs) and small enough to sync. */
export function photoBytesError(full: Uint8Array, thumb: Uint8Array): string | null {
  const jpeg = (b: Uint8Array) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (!jpeg(full) || !jpeg(thumb)) return 'not a JPEG';
  if (full.length + thumb.length + SEAL_OVERHEAD > MAX_PHOTO_BYTES) return `${Math.round((full.length + thumb.length) / 1048576)} MB, over the ${MAX_PHOTO_BYTES / 1048576} MB limit`;
  return null;
}

/**
 * A row this version cannot read is kept as it is by a restore, appended to the log, when it has a stamp to be stored
 * under; the fold skips it as it skips the device's own (round seventy; triage-69 R6, R47-15). One with none cannot be
 * kept, and is left out and named.
 */
export const keepable = (r: unknown): boolean => !!r && typeof r === 'object' && typeof (r as { t?: unknown }).t === 'string' && (r as { t: string }).t.length > 0;
type Rows = { changes: Change[]; unreadable: string[]; skipped: unknown[]; leftOut: string[] };
/**
 * Every row the fold can take; a row it cannot take is named in `unreadable` rather than refusing the file (round
 * twenty-nine, 2). Since round sixty-nine (triage-68 R3, the self-review's D3, R46-18) that includes a row whose shape
 * the fold cannot take (an unknown kind, a broken stamp, a reserved field), as the fold skips one in the log: a backup of
 * a log holding one was refused whole ("Change 4 in that backup cannot be read"), so it looked good when made and held
 * nothing that could be restored. Such a row is kept as it is in `skipped` when it has a stamp (`keepable`), and a
 * restore appends it to the log; a row with none, or with a value its field never takes, is `leftOut` (round seventy;
 * triage-69 R6). A list none of whose rows can be read is still refused, since it is damaged or not a backup.
 */
function checkRows(rows: unknown[], name: (i: number) => string, refuseEmpty: boolean): Rows {
  const ok: unknown[] = [];
  const at: number[] = [];
  const unreadable: string[] = [];
  const skipped: unknown[] = [];
  const leftOut: string[] = [];
  rows.forEach((r, i) => {
    const shape = changeError(r, true); // a row it passes is a `ChangeRow`
    if (!shape) { ok.push(v.parse(ChangeRow, r)); at.push(i); return; }
    const said = `${name(i)}: ${shape}`;
    unreadable.push(said);
    if (keepable(r)) skipped.push(r); else leftOut.push(said);
  });
  if (refuseEmpty && rows.length && !ok.length) throw new Error(`Change 1 in that backup cannot be read (${unreadable[0].replace(/^change 1: /, '')}); the file may be damaged or from a newer version.`);
  const read = readChanges(ok);
  // Named by their place in the file's own list, as the rows set apart above are.
  const dropped = read.dropped.map((d) => d.replace(/^change (\d+):/, (_, n) => `${name(at[Number(n)])}:`));
  return { changes: read.changes, unreadable: [...unreadable, ...dropped], skipped, leftOut: [...leftOut, ...dropped] };
}
/**
 * The rows of a backup's `unreadable.json`, what the exporting device's fold skipped: read back as changes where this
 * version can read them (a newer kind it now knows), kept as they are where not (round seventy; triage-69 R6, R47-15:
 * every row was set apart, so a version that could read one still left it out, and a restore lost it for good).
 */
function unreadableRows(bytes: Uint8Array | undefined): Rows {
  if (!bytes) return { changes: [], unreadable: [], skipped: [], leftOut: [] };
  let rows: unknown;
  try { rows = JSON.parse(strFromU8(bytes)); } catch { rows = null; }
  if (!Array.isArray(rows)) return { changes: [], unreadable: ['unreadable.json: not a list this version reads'], skipped: [], leftOut: ['unreadable.json: not a list this version reads'] };
  return checkRows(rows, (i) => `unreadable.json row ${i + 1}`, false);
}

export interface PhotoBytes {
  id: string;
  full: Uint8Array;
  thumb: Uint8Array;
}

/** `device.json` in a backup: this device's settings, which are not records in the log, carried so a restore on a cleared or new device gets them back (round twenty-two, 5). Each is applied on restore only where the device has none of its own. */
export interface DeviceSettings {
  site?: { lat: number; lon: number; name?: string };
  units?: string;
  labels?: Record<string, unknown>;
  prefs?: Record<string, unknown>;
  /** The hemisphere chosen with no location, 'n' or 's' (round 393). */
  hemisphere?: string;
  /** Light or dark, where one was chosen over the system's (round 393). */
  appearance?: string;
}
export interface BuildOpts {
  changes: Change[];
  device?: string;
  app?: string;
  settings?: DeviceSettings;
  /** The stamps of changes this device has parked; those in `changes` go in the manifest (round fifty-eight). */
  parked?: Iterable<string>;
  /** Called once per live photo record; return null when the pixels are missing (the record still travels, and the manifest names it under `photosMissing`). */
  readPhoto: (id: string) => Promise<PhotoBytes | null>;
  /** Rows of the log the fold skips (`changeError`'s shape), carried as they are in `unreadable.json` (round sixty-nine; triage-68 R3). */
  unreadable?: unknown[];
  onProgress?: (done: number, total: number) => void;
}

/** Counts from a change log, for the manifest and for the import preview; a change the fold skips is left out, as the fold leaves it (round sixty-nine; triage-68 R3). */
export function summarise(changes: Change[]) {
  changes = foldable(changes);
  const { state, seen } = materialise(changes);
  const n = (kind: Record_['kind']) => live(state, kind).length;
  return { changes: changes.length, accessions: n('accession'), events: n('event'), locations: n('location'), sowings: n('sowing'), taxa: n('taxon'), photos: n('photo'), state, seen };
}

export interface BuiltBackup {
  /** The zip as the pieces the writer produced, in order: a Blob of them is the file, with nothing held twice (round twenty-nine, 11). */
  parts: Uint8Array[];
  /** The zip's size in bytes. */
  size: number;
  /** The zip as one array, joined on demand: for tests and for the older JSON path; a page should use `parts`. */
  readonly bytes: Uint8Array;
  /** Live photo records whose pixels `readPhoto` could not supply: their records are in the file, their pixels are not, and the manifest says so. */
  photosMissing: string[];
}

/**
 * A paper's own name in the zip (round 393): "papers/2024-0003 Copiapoa cinerea permit.pdf", its plant's number and name
 * before its file name, with what no file system takes in a name replaced, its true ending, and "(2)" for a second of
 * one name. The papers were in the file only as `photos/<id>.jpg`, behind a grey pixel, and opened as a grey pixel.
 */
export function paperPath(a: Attachment, plant: { no: string; name: string } | null, taken: Set<string>): string {
  const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, '-').replace(/\s+/g, ' ').trim();
  const ext = PAPER_EXT[a.mime];
  const own = clean(a.fileName).replace(new RegExp(ext === 'jpg' ? '\\.jpe?g$' : `\\.${ext}$`, 'i'), '');
  const base = Array.from(`${plant ? `${clean(plant.no)} ${clean(plant.name)} ` : ''}${own}`).slice(0, 150).join('').replace(/^\.+/, '').replace(/[. ]+$/, '') || 'paper';
  for (let n = 1; ; n++) {
    const path = `papers/${base}${n > 1 ? ` (${n})` : ''}.${ext}`;
    if (!taken.has(path.toLowerCase())) { taken.add(path.toLowerCase()); return path; }
  }
}
/** The plant or batch a photograph or paper is filed under, as a sheet names it: its number and name, removed or not. */
function ownerOf(state: Map<string, Record_>, r: Record_): { no: string; name: string } | null {
  const a = r.acc ? state.get(`accession:${String(r.acc)}`) : undefined;
  if (a) return { no: accNo(a as unknown as Accession), name: String(a.taxonName ?? '') };
  const s = r.sowing ? state.get(`sowing:${String(r.sowing)}`) : undefined;
  return s ? { no: sowNo(s as unknown as Sowing), name: String(s.taxonName ?? '') } : null;
}
/** `photos.csv` (round 393): which photograph is whose. Each file in photos/ is named by a record id, which says nothing. */
export function photosCsv(photos: Array<Pick<Photo, 'id'> & Record_>, state: Map<string, Record_>): string {
  const rows = photos
    .map((p) => { const o = ownerOf(state, p); return { no: o?.no ?? '', d: String(p.d ?? ''), cells: [photoPath(p.id), o?.no ?? null, o?.name || null, p.d ?? null] }; })
    .sort((a, b) => a.no.localeCompare(b.no) || a.d.localeCompare(b.d))
    .map((r) => r.cells.map(csvCell).join(','));
  return csvSheet(['file', 'number', 'species', 'date'], rows);
}

export async function buildBackup(o: BuildOpts): Promise<BuiltBackup> {
  const s = summarise(o.changes);
  // Every photograph with a record that is not removed, waiting ones included: round thirty-five kept their pixels on the
  // device for the day the record completes, and a backup made in between must carry them too (round thirty-seven, 1).
  const photos = known<Pick<Photo, 'id'> & Record_>(s.state, 'photo');
  // Written as a stream, one entry at a time: a photograph is read, pushed through the zip and let go before the next
  // is read, and the zip's own output is kept as the pieces it comes in rather than joined. A backup of six hundred
  // photographs held every photograph, the whole zip and a copy of it at once, about three times the file, which is
  // more than a phone gives a tab (round twenty-nine, 11). fflate's streaming classes use no worker, so the CSP stands.
  const parts: Uint8Array[] = [];
  let size = 0;
  let failed: Error | null = null;
  const zip = new Zip((err, chunk) => {
    if (err) failed = err;
    else {
      parts.push(chunk);
      size += chunk.length;
    }
  });
  const entry = (name: string, bytes: Uint8Array, deflate: boolean) => {
    const f = deflate ? new ZipDeflate(name, { level: 6 }) : new ZipPassThrough(name); // JPEGs do not compress; stored as-is so the zip is fast to write and read
    zip.add(f);
    f.push(bytes, true);
    if (failed) throw failed;
  };
  let photoBytes = 0;
  let done = 0;
  const photosMissing: string[] = [];
  const pictures: Array<Pick<Photo, 'id'> & Record_> = [];
  const paperNames = new Set<string>();
  // The papers are written twice, so not where that alone would take the file past what a phone is known to read back
  // (the reason their room is bounded at all: /about/how, "a backup with every paper still opens on a phone").
  const size0 = (r: Record_) => (typeof r.bytes === 'number' && r.bytes > 0 ? r.bytes : 0);
  const papersApart = photos.reduce((n, p) => n + size0(p) * (attachmentOf(p) ? 2 : 1), 0) <= BIG_RESTORE_BYTES;
  for (const p of photos) {
    const b = await o.readPhoto(p.id);
    if (b) {
      entry(photoPath(p.id), b.full, false);
      entry(thumbPath(p.id), b.thumb, false);
      photoBytes += b.full.length + b.thumb.length;
      // A paper also under its own name and type, beside the entry every version's reader takes (round 393). Those readers
      // pass over a name they do not know before they look at it, so an older app restores this file as it always did.
      const paper = attachmentOf(p);
      const file = paper && papersApart ? unwrap(b.full) : null;
      if (paper && file) entry(paperPath(paper, ownerOf(s.state, p), paperNames), file, false);
      else if (!paper) pictures.push(p);
    } else photosMissing.push(p.id);
    o.onProgress?.(++done, photos.length);
  }
  const inLog = new Set(foldable(o.changes).map((c) => c.t));
  const parked = [...new Set(o.parked ?? [])].filter((t) => inLog.has(t)).sort();
  const manifest: Manifest = {
    format: BACKUP_FORMAT,
    v: foldable(o.changes).some((c) => isRecordedTime(c.w)) ? BACKUP_V : o.changes.some((c) => isPastStamp(c.t)) ? 2 : 1, // 3 with a recorded time, which a round-sixty-two build would drop (round sixty-three); 2 only with a marked stamp, which an older build would misread (round sixty-two; outside review B8)
    app: o.app,
    exported: new Date().toISOString(),
    device: o.device,
    counts: { changes: s.changes, accessions: s.accessions, events: s.events, locations: s.locations, sowings: s.sowings, taxa: s.taxa, photos: photos.length - photosMissing.length, photoBytes },
    ...(photosMissing.length ? { photosMissing } : {}),
    ...(parked.length ? { parked } : {})
  };
  entry('manifest.json', strToU8(JSON.stringify(manifest, null, 1)), true);
  entry('changes.json', strToU8(JSON.stringify(foldable(o.changes))), true);
  const unreadable = [...(o.unreadable ?? []), ...o.changes.filter((c) => changeError(c, true))];
  if (unreadable.length) entry('unreadable.json', strToU8(JSON.stringify(unreadable)), true);
  if (o.settings && Object.keys(o.settings).length) entry('device.json', strToU8(JSON.stringify(o.settings, null, 1)), true);
  entry('plants.csv', strToU8(plantsCsv(live<Accession & Record_>(s.state, 'accession'), s.state, s.seen)), true);
  entry('batches.csv', strToU8(batchesCsv(live<Sowing & Record_>(s.state, 'sowing'), s.state)), true);
  entry('events.csv', strToU8(eventsCsv(live<PlantEvent & Record_>(s.state, 'event'), s.state)), true);
  if (pictures.length) entry('photos.csv', strToU8(photosCsv(pictures, s.state)), true);
  zip.end();
  if (failed) throw failed;
  return {
    parts,
    size,
    photosMissing,
    get bytes() {
      const out = new Uint8Array(size);
      let at = 0;
      for (const c of parts) { out.set(c, at); at += c.length; }
      return out;
    }
  };
}

export interface ReadBackup {
  manifest: Manifest;
  changes: Change[];
  /** Every row of either list that is not read as a change, each named ("change 15: price of a accession must be a string, not [1]", "unreadable.json row 1: unknown kind …"), kept as it is or left out. */
  unreadable: string[];
  /**
   * The rows of either list whose shape this version cannot read, as they are, each with a stamp (`keepable`): Merge and
   * Replace append them to the log, which the fold skips, and a backup made from it carries them on (round sixty-nine,
   * triage-68 R3; round seventy, triage-69 R6). The readable rows of `unreadable.json` are in `changes`.
   */
  skipped: unknown[];
  /** The rows neither read nor kept, each named: one with no stamp to keep it under, or a value its field never takes. Replace is refused while there are any; Merge leaves them in the file. */
  leftOut: string[];
  /** The exporting device's settings (`device.json`), when the file has them. */
  settings: DeviceSettings | null;
  /** Photo ids whose pixels are in the file. */
  photoIds: string[];
  readPhoto: (id: string) => PhotoBytes | null;
}

/** Photo records in a backup (not removed, whole or waiting) whose pixels are not in it, counted from the file itself (the manifest's list is what the exporting device said; this is what the file holds). */
export function photosWithoutPixels(file: Pick<ReadBackup, 'changes' | 'photoIds'>, state: Map<string, Record_> = materialise(file.changes).state): string[] {
  // The fold of the file may be passed in: the confirm screen has it already from `summarise`, and a second fold of the
  // file was most of a second at 5,000 plants (round sixty-three; the backlog audit, 19).
  const have = new Set(file.photoIds);
  return known<Pick<Photo, 'id'> & Record_>(state, 'photo')
    .map((p) => p.id)
    .filter((id) => !have.has(id));
}

/** The entries a backup carries and nothing else: the three JSON files, the two sheets, a photograph or its thumbnail. */
const KNOWN_ENTRY = /^(manifest\.json|changes\.json|unreadable\.json|device\.json|plants\.csv|batches\.csv|events\.csv|photos\/[^\0]{1,200}\.jpg)$/; // a photo entry's name is judged below, so an impossible one is refused and said rather than skipped
/** The most any one entry may inflate to: a photograph is bounded by the sync limit, and a log of a million changes is well under this. */
export const MAX_ENTRY_BYTES = 256 * 1024 * 1024;
/** The most changes.json may inflate to: a log of a million changes is about a hundred megabytes. */
export const MAX_CHANGES_BYTES = 192 * 1024 * 1024;
/** The manifest and the device settings: a few kilobytes each; anything declaring more is not one of ours. */
export const MAX_SMALL_ENTRY_BYTES = 4 * 1024 * 1024;

/** What a damaged or foreign zip is called, in place of fflate's "invalid zip data" (round fifty-eight; the grower review). */
export const UNREADABLE_ZIP = 'That file is not a readable zip: it may be damaged or not a Cultifolio backup. Nothing on this device was changed.';

/**
 * The stored entries named, as views of the zip's own bytes (`subarray`, no copy), read from its central directory and
 * each entry's local header; or null when the zip is not one this can walk alone (a zip64 field, an entry compressed or
 * of two sizes, a header out of place, a name missing), and the caller has fflate copy them (round eighty-seven, the
 * stage 3 fixes; S2). The entries' names and sizes have been checked by fflate's own walk of the same directory first.
 */
export function storedViews(bytes: Uint8Array, want: ReadonlySet<string>): Map<string, Uint8Array> | null {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u32 = (i: number) => dv.getUint32(i, true), u16 = (i: number) => dv.getUint16(i, true);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) if (u32(i) === 0x06054b50) { end = i; break; }
  if (end < 0) return null;
  const n = u16(end + 10), dir = u32(end + 16);
  if (n === 0xffff || dir === 0xffffffff) return null;
  const out = new Map<string, Uint8Array>();
  const names = new TextDecoder();
  let p = dir;
  for (let k = 0; k < n; k++) {
    if (p + 46 > bytes.length || u32(p) !== 0x02014b50) return null;
    const method = u16(p + 10), size = u32(p + 20), original = u32(p + 24), nl = u16(p + 28), xl = u16(p + 30), cl = u16(p + 32), local = u32(p + 42);
    const name = names.decode(bytes.subarray(p + 46, p + 46 + nl));
    p += 46 + nl + xl + cl;
    if (!want.has(name)) continue;
    if (method !== 0 || size !== original || size === 0xffffffff || local === 0xffffffff || local + 30 > bytes.length || u32(local) !== 0x04034b50) return null;
    const start = local + 30 + u16(local + 26) + u16(local + 28);
    if (start + size > bytes.length) return null;
    out.set(name, bytes.subarray(start, start + size));
  }
  return out.size === want.size ? out : null;
}

/** Parse a backup from bytes: the zip a backup is. Throws a readable error for anything else. */
export async function readBackup(bytes: Uint8Array): Promise<ReadBackup> {
  if (!(bytes[0] === 0x50 && bytes[1] === 0x4b)) throw new Error('That file is not a Cultifolio backup (a .cultifolio.zip).');
  // Synchronous for the same reason as the writer: the asynchronous reader inflates entries over 512 kB in a blob: worker
  // the CSP refuses. Only the entries a backup has are inflated, each within a size a backup entry can have: a zip made
  // to inflate to gigabytes is refused at its table of contents, not after the page has frozen on it (round twenty-nine, 10).
  // The sum of what the table of contents declares is bounded by the file's own size too (JPEGs are stored, so a
  // backup inflates to little more than itself), and changes.json by its own cap, so ten entries each under the
  // per-entry cap cannot add up to gigabytes (round thirty, R2-7). An entry that inflates past what it declared is cut
  // by fflate at the declared size.
  // What is inflated, and how much of it: the log under its own cap (it compresses by an order of magnitude, so the
  // file's size says nothing about it: round thirty-three, 3); the manifest and the device settings, which are a few
  // kilobytes, under a small cap; the sheets not at all, since a restore never reads them (they are made again from the
  // log); the photographs, which are stored, bounded by the file's own size. A name seen twice is refused: eight
  // entries alternating the two sheet names at 250 MB each inflated two gigabytes before the manifest was read
  // (round thirty-five, R1-6, R2-4).
  let declared = 0;
  const seen = new Set<string>();
  // The photographs (and the papers, stored as photographs) are stored entries, read as views of the file's own bytes
  // (`storedViews`), not copied: fflate's unzipSync copies every entry it returns, so a 500 MB backup held the file and a
  // second 500 MB of copies at once, past what a phone gives a tab (round eighty-seven, the stage 3 fixes; S2). The checks
  // below see them still; fflate is asked for the other entries only.
  const stored = new Set<string>();
  let files: ReturnType<typeof unzipSync>;
  try {
    files = unzipSync(bytes, {
      filter: (f) => {
        if (!KNOWN_ENTRY.test(f.name) || f.originalSize > MAX_ENTRY_BYTES) return false;
        // Every writer has stored the photographs as they are (JPEGs do not compress), so a deflated photograph entry is not
        // ours, and inflating one is the one cost the declared size does not bound: a 205 kB stream declared as 300 bytes
        // inflated 200 MB before it was cut to the declared size (round thirty-eight, R1-11).
        if (f.name.startsWith('photos/') && f.compression !== 0) throw new Error(`That zip compresses ${f.name}; a Cultifolio backup stores its photographs as they are.`);
        if (seen.has(f.name)) throw new Error(`That zip names ${f.name} twice; it is not a Cultifolio backup.`);
        seen.add(f.name);
        if (f.name === 'plants.csv' || f.name === 'batches.csv' || f.name === 'events.csv') return false;
        if (f.name === 'changes.json') return f.originalSize <= MAX_CHANGES_BYTES;
        if (f.name === 'manifest.json' || f.name === 'device.json') return f.originalSize <= MAX_SMALL_ENTRY_BYTES;
        if (f.name === 'unreadable.json') return f.originalSize <= MAX_CHANGES_BYTES;
        // A stored entry is copied by its compressed size, whatever it declares as its original: a table of contents whose
        // entries all point at one stored block and each declare a byte of content passed the sum and cost a copy of the
        // block apiece (round thirty-seven, R1-5). The larger of the two counts, and a stored entry whose two sizes differ
        // is not one a writer makes.
        if (f.compression === 0 && f.size !== f.originalSize) throw new Error(`That zip stores ${f.name} with two different sizes; it is not a Cultifolio backup.`);
        declared += Math.max(f.size, f.originalSize);
        if (declared > bytes.length * 1.1 + 64 * 1048576) throw new Error('That zip declares far more content than a backup of its size can hold; it is not a Cultifolio backup.');
        if (f.name.startsWith('photos/')) { stored.add(f.name); return false; }
        return true;
      }
    });
    if (stored.size) {
      // A zip this reader cannot walk by itself (one written with zip64 fields) gives its photographs by fflate, copied, as before.
      const views = storedViews(bytes, stored);
      if (views) for (const [k, v] of views) files[k] = v as (typeof files)[string];
      else Object.assign(files, unzipSync(bytes, { filter: (f) => stored.has(f.name) }));
    }
  } catch (e) {
    // fflate's own failures ("invalid zip data", "unexpected EOF") carry a numeric code; the refusals above are ours and
    // already say what is wrong. The file is only read here, so nothing on the device has changed (round fifty-eight; the grower review).
    if (e && typeof (e as { code?: unknown }).code === 'number') throw new Error(UNREADABLE_ZIP);
    throw e;
  }
  if (!files['manifest.json'] || !files['changes.json']) throw new Error('That zip has no manifest.json and changes.json; it is not a Cultifolio backup.');
  const m = v.safeParse(Manifest, JSON.parse(strFromU8(files['manifest.json'])));
  if (!m.success) throw new Error('The backup manifest is not in a shape this version understands.');
  if (m.output.v > BACKUP_V) throw new Error(`This backup was written by a newer Cultifolio (format ${m.output.v}); update the app to restore it.`);
  // Each row on its own (`checkRows`): one row of a kind this version does not know refused the whole file (round
  // sixty-nine; triage-68 R3).
  let rows: unknown;
  try { rows = JSON.parse(strFromU8(files['changes.json'])); } catch { rows = null; }
  if (!Array.isArray(rows)) throw new Error('The change log in that backup does not parse.');
  const photoIds = Object.keys(files)
    .filter((k) => k.startsWith('photos/') && k.endsWith('.jpg') && !k.endsWith('.t.jpg'))
    .map((k) => k.slice('photos/'.length, -'.jpg'.length))
    .filter((id) => files[thumbPath(id)]);
  for (const id of photoIds) {
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) throw new Error(`That backup has a photo entry with an impossible name (${photoPath(id)}).`);
    const e = photoBytesError(files[photoPath(id)], files[thumbPath(id)]);
    if (e) throw new Error(`Photo ${id} in that backup cannot be restored: ${e}.`);
  }
  let settings: DeviceSettings | null = null;
  if (files['device.json']) {
    try {
      const d: unknown = JSON.parse(strFromU8(files['device.json']));
      if (d && typeof d === 'object' && !Array.isArray(d)) settings = d as DeviceSettings;
    } catch {
      /* a device.json that does not parse is left out; the records still restore */
    }
  }
  const read = checkRows(rows, (i) => `change ${i + 1}`, true);
  const apart = unreadableRows(files['unreadable.json']);
  const have = new Set(read.changes.map((c) => c.t));
  const stamps = (x: unknown) => (x as { t: string }).t;
  const changes = [...read.changes, ...apart.changes.filter((c) => !have.has(c.t))];
  for (const c of changes) have.add(c.t);
  const skipped: unknown[] = [];
  for (const r of [...read.skipped, ...apart.skipped]) if (!have.has(stamps(r))) { have.add(stamps(r)); skipped.push(r); }
  return {
    manifest: m.output,
    changes,
    unreadable: [...read.unreadable, ...apart.unreadable],
    skipped,
    leftOut: [...read.leftOut, ...apart.leftOut],
    settings,
    photoIds,
    readPhoto: (id) => (files[photoPath(id)] && files[thumbPath(id)] ? { id, full: files[photoPath(id)], thumb: files[thumbPath(id)] } : null)
  };
}

/** What restoring would do against the current log: new changes, and records that would appear or change. */
export function previewMerge(current: Change[], incoming: Change[]) {
  // What the fold skips is left out on both sides, as the fold leaves it: a reserved field here threw, and no backup could
  // be opened on this device (round sixty-nine; triage-68 R3, the self-review's D3, R46-18).
  current = foldable(current);
  incoming = foldable(incoming);
  const have = new Set(current.map((c) => c.t));
  const fresh = incoming.filter((c) => !have.has(c.t));
  // One fold, not two: the device's log is folded once and the file's new changes are folded on top of it, which is what
  // folding the two together does change by change (`materialise` is `apply` over the list). Only each record's latest
  // stamp is kept from before. Folding the device's log a second time was a second whole fold on the confirm screen of a
  // large collection (round sixty-three; the backlog audit, 19).
  const { state: after, seen } = materialise(current);
  const before = new Map<string, string>();
  for (const [k, r] of after) before.set(k, r._t);
  apply(after, fresh, seen);
  let added = 0, changed = 0, addedDeleted = 0, addedWaiting = 0;
  /** Plants held here, and removed here still once the file is in (round 393): the page offers those the file holds live. */
  const removedPlants: string[] = [];
  const waitingNames: string[] = []; // named, so the grower can find them: a count alone gave nothing to act on (round thirty-seven, R1-4)
  // Added, by kind, live records only, so the preview can say "5 plants, 20 timeline entries" in the words the "In the
  // file" line uses, rather than a total that also counts species notes, the numbering record, deleted records
  // (round twenty-three, 18) and records the file leaves without a required field, which the pages will not show
  // (round thirty-five, R1-4).
  const addedByKind: Record<string, number> = {};
  // A removal tombstones the plant or batch alone, so its timeline lines (a batch's lines are events too) and its
  // photographs fold live. They are on no page while it is removed, so they are counted apart, by kind, rather than as
  // entries "added": a backup holding a removed plant with two lines said "2 timeline entries will be added" (round
  // sixty-three; the backlog audit, 20). An entry whose plant or batch is waiting for a field, or is not in the log at
  // all, is on no page either, and is counted with them.
  let addedOnRemoved = 0;
  const addedOnRemovedByKind: Record<string, number> = {};
  const ownerLive = (r: Record_): boolean => {
    const at = (k: string) => { const o = after.get(k); return o ? !o._deleted && isComplete(o) : null; };
    if (r.kind === 'event') return at(`accession:${String(r.acc)}`) ?? at(`sowing:${String(r.acc)}`) ?? false;
    if (r.kind === 'photo') return r.acc ? at(`accession:${String(r.acc)}`) ?? false : r.sowing ? at(`sowing:${String(r.sowing)}`) ?? false : true; // a photograph of neither is shown as before
    return true;
  };
  for (const [k, r] of after) {
    const b = before.get(k);
    if (b && r._deleted && r.kind === 'accession' && isComplete(r)) removedPlants.push(r.id);
    if (!b) {
      added++;
      if (r._deleted) addedDeleted++;
      // An attachment is a photo record with no picture, whole as it is (round eighty-seven, t3; $lib/attach/attach): a paper, not a record waiting.
      else if (isAttachmentRecord(r)) { if (ownerLive(r)) addedByKind.attachment = (addedByKind.attachment ?? 0) + 1; else { addedOnRemoved++; addedOnRemovedByKind.attachment = (addedOnRemovedByKind.attachment ?? 0) + 1; } }
      else if (!isComplete(r)) {
        addedWaiting++;
        const what = r.kind === 'accession' ? accNo(r as unknown as Accession) : r.kind === 'sowing' ? sowNo(r as unknown as Sowing) : (r.name ?? r.id);
        waitingNames.push(`${r.kind === 'accession' ? 'plant' : r.kind === 'sowing' ? 'batch' : r.kind === 'location' ? 'space' : r.kind} ${String(what)}`);
      }
      else if (!ownerLive(r)) {
        addedOnRemoved++;
        addedOnRemovedByKind[r.kind] = (addedOnRemovedByKind[r.kind] ?? 0) + 1;
      }
      // The numbers a Replace kept are counted apart from the numbering scheme, the other setting record (round eighty-four; B5).
      // So are pinned views, setting records too since round eighty-seven, which the preview called "the numbering
      // scheme" (the review of stage 2's pages, 1): counted under `PIN_PREFIX`, and said as pinned views.
      else { const k = r.kind === 'setting' && r.id.startsWith(KEPT_NUMBERS) ? KEPT_NUMBERS : r.kind === 'setting' && r.id.startsWith(PIN_PREFIX) ? PIN_PREFIX : r.kind; addedByKind[k] = (addedByKind[k] ?? 0) + 1; }
    } else if (b !== r._t) changed++;
  }
  // Numbers the merge would leave shared: a plant here and a plant in the file under one number. Nothing renumbers on
  // its own any more (round fifty-nine): both keep the number until the grower presses Renumber on either page, which
  // the preview says rather than promising a renumbering that does not happen (round sixty; the data review's 7).
  const sharedNumbers: Array<{ no: string; here: boolean; name: string }> = [];
  for (const kind of ['accession', 'sowing'] as const) {
    const byNo = new Map<string, Array<Record_>>();
    for (const r of after.values()) {
      if (r.kind !== kind || r._deleted || !isComplete(r)) continue;
      const no = kind === 'accession' ? accNo(r as unknown as Accession) : sowNo(r as unknown as Sowing);
      const xs = byNo.get(no);
      if (xs) xs.push(r); else byNo.set(no, [r]);
    }
    for (const [no, recs] of byNo) {
      if (recs.length < 2) continue;
      for (const r of recs) sharedNumbers.push({ no, here: before.has(`${kind}:${r.id}`), name: String(r.taxonName ?? '') });
    }
  }
  sharedNumbers.sort((a, b) => a.no.localeCompare(b.no) || Number(b.here) - Number(a.here));
  return { fresh, added, changed, unchanged: after.size - added - changed, addedByKind, addedDeleted, addedWaiting, waitingNames, addedOnRemoved, addedOnRemovedByKind, sharedNumbers, removedPlants };
}

/** The changes the fold can take (`changeError`'s shape, as `applyHere` skips): the same list when every one can be. */
function foldable(changes: Change[]): Change[] {
  return changes.every((c) => !changeError(c, true)) ? changes : changes.filter((c) => !changeError(c, true));
}

const csvCell = (x: unknown) => {
  if (x == null) return '';
  let s = String(x);
  // A text cell beginning =, +, -, @ or a tab (after any leading spaces, and the full-width forms too) is read as a
  // formula by a spreadsheet; a note starting "-5 °C" is the real case. A leading apostrophe makes it text, which is
  // what it is (round twenty-six, 14). A number is a number and is written as one: −5 °C of bottom heat stays -5 (round twenty-nine, 10).
  // A value that already begins with an apostrophe and then a formula sign gets one more, so the import, which takes one
  // off, gives back the apostrophe the grower typed (round sixty-one; the records review, 6).
  if (typeof x === 'string' && /^'*\s*[=+\-@\t\r＝＋－＠]/.test(s)) s = "'" + s;
  // Text a spreadsheet would read as a number or a date and change: a lot "0012" became 12, "1E5" 100000, "3-12" the
  // 3rd of December (round sixty; the data review's 12). Written as ="0012", which spreadsheets show as the text itself;
  // the import page reads it back the same way. Real numbers stay numbers. Round sixty-one adds the shapes Excel and
  // Google Sheets also take for a date or a number: a year and a month ("2026-01", a plant number under a two-digit
  // scheme), a day, month and year ("3-12-2024", "1/2/24"), and a run of 12 digits or more, which a General cell shows
  // as 1.23457E+11 and saves back that way (the records review, 5).
  else if (typeof x === 'string' && (/^0\d+$/.test(s) || /^\d+(\.\d+)?[eE][+-]?\d+$/.test(s) || /^\d{1,2}[-/]\d{1,2}$/.test(s) || /^\d{4}-\d{1,2}$/.test(s) || /^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}$/.test(s) || /^\d{12,}$/.test(s))) s = `="${s}"`;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

/** A place's full path for a sheet cell, "Greenhouse › Bench 2". */
const locPath = (state: Map<string, Record_>, id: string | null | undefined, seen = new Set<string>()): string => {
  if (!id || seen.has(id)) return ''; // a cycle in a damaged log ends here rather than never
  seen.add(id);
  const r = state.get(`location:${id}`);
  if (!r) return '';
  // A removed or incomplete place is walked past to its parent, as the store's own walk does (`rawParent`): the plant
  // the app shows in House was a blank cell in the sheet of the same backup (round thirty-seven, R2-1).
  if (r._deleted || !isComplete(r)) return locPath(state, r.parentId as string | null, seen);
  const parent = locPath(state, r.parentId as string | null, seen);
  return parent ? `${parent} › ${r.name}` : String(r.name);
};
const csvSheet = (head: string[], rows: string[]) => '\ufeff' + [head.join(','), ...rows].join('\r\n') + '\r\n';

/** The plants as a flat sheet: one row each, the fields a person would want in a spreadsheet. */
/**
 * The plants sheet's columns for this collection: the app's own, then (round 207; 85.2) each of the grower's own fields
 * under the name the grower gave it, then the record id, still last. The import reads a column of that name back into the
 * field of that name.
 */
export function plantColumnsOf(state: Map<string, Record_>): PlantColumn[] {
  const own = ownFieldsOf((id) => { const r = state.get(`setting:${id}`); return r && !r._deleted ? (r as unknown as Record<string, unknown>) : null; });
  const last = PLANT_COLUMNS[PLANT_COLUMNS.length - 1];
  return [...PLANT_COLUMNS.slice(0, -1), ...own.map((f): PlantColumn => ({ head: f.name, cell: (a) => ownValue(a as unknown as Record<string, unknown>, f.key) })), last];
}

export function plantsCsv(accs: Array<Accession & Record_>, state: Map<string, Record_>, seen?: Map<string, string>): string {
  // One column a field, from one table (round eighty-seven, t3; plan F11: $lib/backup/plant-columns): the record's
  // identity last, so two plants under one number (two devices gave it out offline) are two rows that a reader and an
  // import can tell apart (round sixty; the data review's 12).
  const ctx = plantCtx(state, (id) => locPath(state, id), seen);
  const cols = plantColumnsOf(state);
  const rows = [...accs]
    .sort((a, b) => accNo(a).localeCompare(accNo(b)))
    .map((a) => cols.map((c) => csvCell(c.cell(a, ctx))).join(','));
  return csvSheet(cols.map((c) => c.head), rows);
}

/**
 * The timeline as a sheet: every entry on every plant and batch, oldest first, with the plant's number and species so
 * the sheet reads on its own (round forty-nine, 1). The years of waterings, repottings and measurements were in the
 * changes file only, which a spreadsheet cannot open.
 */
export function eventsCsv(events: Array<PlantEvent & Record_>, state: Map<string, Record_>): string {
  // Measurements are written as the label and the unit ("height 42 mm"), not the stored key in bare millimetres, which a
  // reader in inches misread; an entry on a removed record says so in its own column (round fifty-one, 5).
  // A cross's pollen parent and a graft's scion and stock plants, by their numbers (round eighty-seven, F4).
  const head = ['date', 'number', 'species', 'entry', 'note', 'count', 'cause', 'used', 'measurements', 'by the app', 'record removed', 'pollen parent', 'scion from', 'stock', 'lowest C', 'roots', 'outcome', 'repotted into', 'record id'];
  const rows = [...events]
    .sort((a, b) => a.d.localeCompare(b.d) || a.id.localeCompare(b.id))
    .map((e) => {
      const acc = state.get(`accession:${e.acc}`) as unknown as (Accession & Record_) | undefined;
      const sow = acc ? undefined : (state.get(`sowing:${e.acc}`) as unknown as (Sowing & Record_) | undefined);
      const no = acc ? accNo(acc) : sow ? sowNo(sow) : e.acc;
      const name = acc?.taxonName ?? sow?.taxonName ?? null;
      const measures = e.measures && typeof e.measures === 'object' ? Object.entries(e.measures).map(([k, v]) => { const m = MEASURES.find((x) => x.k === k) ?? (k === 'pot' ? { label: 'Pot size', unit: 'mm' } : undefined); /* a repot's pot, in mm (round fifty-eight) */ return `${(m?.label ?? k).toLowerCase()} ${v}${m?.unit ? ` ${m.unit}` : ''}`; }).join('; ') : null;
      const removed = (acc ?? sow)?._deleted ? 'yes' : null;
      const own = e.t === 'pollinate' || e.t === 'graft'; // the fields are read on their own kinds of line only, as the pages read them
      return [e.d, no, name, EVENT_LABEL[e.t as keyof typeof EVENT_LABEL] ?? e.t, e.note, e.n, e.cause, e.used, measures, e.auto ? 'yes' : null, removed, own && e.t === 'pollinate' ? plantNoOf(state, e.pollen, e.acc) : null, own && e.t === 'graft' ? plantNoOf(state, e.scion, e.acc) : null, own && e.t === 'graft' ? plantNoOf(state, e.stock, e.acc) : null, e.t === 'cold' ? e.lowC : null, e.t === 'cold' ? e.roots : null, e.t === 'cold' ? (e.outcome ?? null) : null, e.t === 'repot' ? mediumLine(fromFlat(e)) : null, e.acc].map(csvCell).join(',');
    });
  return csvSheet(head, rows);
}

/** The propagation batches as a sheet, with the figures the batch page shows: what went in, the latest count, what was potted and lost (round twenty-eight, 9). */
export function batchesCsv(sowings: Array<Sowing & Record_>, state: Map<string, Record_>): string {
  // The cross the seed came from (seed parent × pollen parent, by number, and its day) and a graft batch's stock plant (round eighty-seven, F4).
  const head = ['number', 'species', 'cultivar', 'kind', 'parentage', 'method', 'parent plant', 'date', 'started', 'counted', 'potted', 'lost', 'from', 'lot', 'field number', 'provenance', 'medium', 'container', 'pre-treatment', 'bottom heat C', 'covered', 'location', 'status', 'notes', 'cross', 'stock plant', 'mineral share', 'medium parts', 'why this medium', 'id'];
  const events = new Map<string, Array<{ t: string; n: number }>>();
  for (const r of state.values()) if (r.kind === 'event' && !r._deleted && isComplete(r) && typeof r.acc === 'string') { let l = events.get(r.acc); if (!l) events.set(r.acc, (l = [])); l.push({ t: String(r.t), n: typeof r.n === 'number' ? r.n : 0 }); }
  const rows = [...sowings]
    .sort((a, b) => sowNo(a).localeCompare(sowNo(b)))
    .map((s) => {
      const ev = events.get(s.id) ?? [];
      const germ = ev.filter((e) => e.t === 'germinate');
      const parent = s.parentAcc ? (state.get(`accession:${s.parentAcc}`) as unknown as Accession | undefined) : undefined;
      const cid = linkId(s.cross);
      const cl = cid ? state.get(`event:${cid}`) : undefined;
      const c = cl && !cl._deleted && isComplete(cl) ? crossOf({ ...(cl as unknown as PlantEvent), id: cid! }) : null;
      const cross = c ? `${plantNoOf(state, c.seed)} × ${plantNoOf(state, c.pollen)}${c.d ? `, ${c.d}` : ''}` : null;
      return [sowNo(s), s.taxonName, s.cultivar, kindOf(s), s.parentage, s.method, parent ? accNo(parent) : s.parentAcc, s.sown, s.count, germ.length ? Math.max(...germ.map((e) => e.n)) : null, ev.filter((e) => e.t === 'potup').reduce((n, e) => n + e.n, 0) || null, ev.filter((e) => e.t === 'loss').reduce((n, e) => n + e.n, 0) || null, s.sourceFrom, s.sourceRef, s.fieldNumber, s.provenance, s.medium, s.container, s.treatment, s.bottomHeatC, s.covered ? 'yes' : null, locPath(state, s.locationId), s.status, s.notes, cross, s.method === 'graft' ? plantNoOf(state, s.stockAcc) : null, stepWords(fromFlat(s)), (() => { const m = fromFlat(s); const p = [...m.parts.map(partLabel), ...(m.other ? [m.other] : [])]; return p.length ? p.join('; ') : null; })(), fromFlat(s).why || null, s.id].map(csvCell).join(',');
    });
  return csvSheet(head, rows);
}
