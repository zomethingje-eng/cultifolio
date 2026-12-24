/**
 * Round 393: a backup's papers under their own names, which photograph is whose, and the plants removed here.
 *
 * 1. A paper is in the zip as the file it was added as, under its plant's number, its name and its own file name, with
 *    its true ending; two of one name are two files; a name no file system takes is made one it does.
 * 2. It is still in photos/ as every version's reader takes it: this version reads back the same photographs and changes
 *    from the new file as from one without the new entries, which is the old shape, and the entries the reader of af98cffc
 *    knows (its own pattern, copied here) leave the new names out.
 * 3. photos.csv has a row for each photograph whose pixels are in the file, a batch's included, and none for a paper.
 *    Where the second copy of the papers would take the file past 300 MB, there is none, and the file is as before.
 * 4. `previewMerge` names the plants removed here that a merge leaves removed, and not one the file brings back.
 *
 * On af98cffc: 1, 3 and 4 FAILED (no such entry and no such list).
 */
import { describe, it, expect } from 'vitest';
import { strFromU8, unzipSync, zipSync } from 'fflate';
import { buildBackup, readBackup, previewMerge, paperPath } from '$lib/backup/backup';
import { wrap, ENVELOPE, type Attachment } from '$lib/attach/attach';
import type { Change } from '$core/log';

let n = 0;
const at = (ms: number) => `${1789520000000 + ms}-${(n++).toString(16).padStart(4, '0')}-abcdefabcdef0000`;
const rec = (kind: Change['kind'], id: string, f: Record<string, unknown>, ms = 0): Change[] => Object.entries(f).map(([field, value]) => ({ t: at(ms), kind, id, field, value }));
const PDF = Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d, 9, 8, 7]);
const JPG = Uint8Array.from([0xff, 0xd8, 0xff, 1, 2, 3]);
const changes: Change[] = [
  ...rec('accession', 'r1', { acc: '2024-0003', taxonName: 'Copiapoa cinerea', status: 'growing' }),
  ...rec('sowing', 'b1', { no: 'S2024-01', taxonName: 'Lithops lesliei', sown: '2024-03-01', count: 5, method: 'seed', status: 'active' }),
  ...rec('photo', 'p1', { acc: 'r1', d: '2024-05-01', w: 10, h: 10, bytes: 6 }),
  ...rec('photo', 'p2', { sowing: 'b1', d: '2024-04-01', w: 10, h: 10, bytes: 6 }),
  ...rec('photo', 'a1', { acc: 'r1', d: '2024-05-02', bytes: 8, mime: 'application/pdf', fileName: 'permit: EU/123.PDF', doc: 'cites' }),
  ...rec('photo', 'a2', { acc: 'r1', d: '2024-05-03', bytes: 8, mime: 'application/pdf', fileName: 'permit- EU-123.pdf', doc: 'cites' }),
  ...rec('photo', 'p3', { acc: 'r1', d: '2024-05-04', w: 10, h: 10, bytes: 6 })
];
const build = () => buildBackup({ changes, settings: { hemisphere: 's', appearance: 'dark' }, readPhoto: async (id) => (id === 'p3' ? null : { id, full: id.startsWith('a') ? wrap(PDF) : JPG, thumb: id.startsWith('a') ? ENVELOPE : JPG }) });
/** The entry names af98cffc's reader takes. */
const KNOWN_BEFORE = /^(manifest\.json|changes\.json|unreadable\.json|device\.json|plants\.csv|batches\.csv|events\.csv|photos\/[^\0]{1,200}\.jpg)$/;

describe('r393c: the backup file', () => {
  it('1: each paper is a file of its own, whole', async () => {
    const z = unzipSync((await build()).bytes);
    // "EU/123" is a path to `cleanName`, which keeps its last part, as the app does when the paper is added.
    const papers = Object.keys(z).filter((k) => k.startsWith('papers/')).sort();
    expect(papers).toEqual(['papers/2024-0003 Copiapoa cinerea 123.pdf', 'papers/2024-0003 Copiapoa cinerea permit- EU-123.pdf']);
    for (const p of papers) expect([...z[p]]).toEqual([...PDF]);
    const a = { mime: 'image/jpeg', fileName: 'a:b?.jpeg' } as Attachment, taken = new Set<string>();
    expect([paperPath(a, { no: '1', name: 'Aloe' }, taken), paperPath(a, { no: '1', name: 'ALOE' }, taken), paperPath({ ...a, fileName: '...' }, null, taken)]).toEqual(['papers/1 Aloe a-b-.jpg', 'papers/1 ALOE a-b- (2).jpg', 'papers/paper.jpg']);
  });
  it('2: a file of the old shape reads as it did, and the new one reads the same', async () => {
    const now = (await build()).bytes;
    const all = unzipSync(now);
    const before = zipSync(Object.fromEntries(Object.entries(all).filter(([k]) => KNOWN_BEFORE.test(k)).map(([k, v]) => [k, [v, { level: 0 as const }]])));
    expect(Object.keys(all).filter((k) => !KNOWN_BEFORE.test(k)).every((k) => k === 'photos.csv' || k.startsWith('papers/'))).toBe(true);
    const [a, b] = [await readBackup(before), await readBackup(now)];
    for (const r of [a, b]) {
      expect(r.changes).toEqual(changes);
      expect([...r.photoIds].sort()).toEqual(['a1', 'a2', 'p1', 'p2']);
      expect([...r.readPhoto('a1')!.full]).toEqual([...wrap(PDF)]);
      expect(r.settings).toEqual({ hemisphere: 's', appearance: 'dark' });
    }
  });
  it('2: no second copy where it would take the file past what a phone reads', async () => {
    const big = [...changes, ...rec('photo', 'p1', { bytes: 300 * 1024 * 1024 - 20 }, 500)];
    const z = unzipSync((await buildBackup({ changes: big, readPhoto: async (id) => ({ id, full: id.startsWith('a') ? wrap(PDF) : JPG, thumb: JPG }) })).bytes);
    expect(Object.keys(z).filter((k) => k.startsWith('papers/'))).toEqual([]);
    expect([...z['photos/a1.jpg']]).toEqual([...wrap(PDF)]);
  });
  it('3: photos.csv says which photograph is whose', async () => {
    const z = unzipSync((await build()).bytes);
    expect(strFromU8(z['photos.csv']).replace(/^\uFEFF/, '').trim().split(/\r?\n/)).toEqual(['file,number,species,date', 'photos/p1.jpg,2024-0003,Copiapoa cinerea,2024-05-01', 'photos/p2.jpg,S2024-01,Lithops lesliei,2024-04-01']);
  });
  it('4: the plants removed here', () => {
    const gone = [...changes, ...rec('accession', 'r1', { _deleted: true }, 1000)];
    expect(previewMerge(gone, changes).removedPlants).toEqual(['r1']);
    expect(previewMerge(changes, changes).removedPlants).toEqual([]);
    expect(previewMerge(gone, [...changes, ...rec('accession', 'r1', { _deleted: false }, 2000)]).removedPlants).toEqual([]);
  });
});
