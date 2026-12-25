/**
 * Round 397 (rule 2): a page keeps "at most 2,000 of its N records" when the GBIF download is read in several parts. Two
 * small files put beside the main one on 24 December made it "part 1 of 3", `OccIndex.heldOf` then gave no count for any
 * key, and 7,677 of the 24,329 pages built again lost `occurrences.sample` with no word from the build. Proved here:
 *   1. the count is by key: a key whose records are all in one part has it, one with records in two parts has none;
 *   2. it goes through the bulk cache, and a cache of several parts written before this gives no counts;
 *   3. a page that reads a key from another part than the one it cites first says that count beside that part's citation;
 *   4. `--fill sample` works by key, and leaves a page with a key in two parts as it is, never `removed`;
 *   5. the guard: a page that had a count and still reads a sample with none is a line of drops.txt.
 *
 * On a3546ca8: all 15 FAILED (run there): no key of three parts had a count, a page of three parts could not be filled, and
 * nothing was said of a count lost. That a key in two parts and an old cache of several parts give no count, and that 5's
 * "no loss" is none, was so there too: those cases failed on what they ask beside it (`inTwoParts`, `partOf`, `pendingDropOf`).
 */
import { describe, it, expect, afterAll } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { OccIndex, bulkFetcher, mostFetcher } from '$lib/dossier/bulk';
import { sampleFillOf, uncountedOf, type SamplePage } from '$lib/dossier/sample';
import { dropsBetween, dropsAsWritten, pendingDropOf } from '$dossier/drops';
import { buildDossier, extraOccurrences, extraKeyWords } from '$dossier/build';
import { fixtureFetcher } from '$dossier/fetch';
import * as gbif from '$dossier/sources/gbif';
import { readCache, writeCache } from '../../scripts/bulk-cache';
import { copiapoa } from '../../fixtures/upstream';

const MAIN = '10.15468/dl.aaaaaa', SMALL = '10.15468/dl.bbbbbb', THIRD = '10.15468/dl.cccccc';
const rec = (id: number, key: number) => ({ key: id, decimalLatitude: (id % 80) - 40, decimalLongitude: (id % 170) - 85, speciesKey: key, taxonKey: key, acceptedTaxonKey: key });
/** An index of the parts given: each its DOI and how many records of which key; ids run on, so no record is in two. */
function index(cap: number, parts: Array<[doi: string, keys: Array<[key: number, n: number]>]>): OccIndex {
  const x = new OccIndex(cap);
  x.doi = parts[0][0];
  let id = 1;
  for (const [doi, keys] of parts) {
    x.startPart(doi, '2026-12-24');
    for (const [key, n] of keys) for (let i = 0; i < n; i++) x.add(rec(id++, key));
  }
  x.seal();
  return x;
}
/** Keys 100 and 200 in the main part, 300 in the second, 400 in the main one and the third. */
const three = () => index(5, [[MAIN, [[100, 12], [200, 3], [400, 8]]], [SMALL, [[300, 9]]], [THIRD, [[400, 1]]]]);

describe('r397a 1: a download in several parts is counted by key', () => {
  const x = three();
  it('a key whose records are all in one part has its count, and that part\'s DOI', () => {
    expect([x.heldOf(100), x.heldOf(200), x.heldOf(300)]).toEqual([12, 3, 9]);
    expect([x.doiOf(100), x.doiOf(300)]).toEqual([MAIN, SMALL]);
    expect(x.dois).toEqual([MAIN, SMALL, THIRD]);
  });
  it('a key with records in two parts has none, though the other keys have; a key with no record is neither', () => {
    expect([x.heldOf(400), x.inTwoParts(400), x.doiOf(400)]).toEqual([undefined, true, undefined]);
    expect([x.heldOf(999), x.inTwoParts(999), x.doiOf(999)]).toEqual([undefined, false, undefined]);
    expect([x.countsDistinct, x.keysInTwoParts]).toEqual([false, 1]);
    expect(index(5, [[MAIN, [[100, 12]]], [SMALL, [[300, 9]]]]).countsDistinct).toBe(true);
  });
  it('`insideOf` follows: a key cut to its range is counted in one part, and not in two', () => {
    const cut = new OccIndex(5, undefined, undefined, undefined, new Map([[100, () => true], [400, () => true]]));
    cut.startPart(MAIN); for (let i = 1; i <= 7; i++) cut.add(rec(i, i > 5 ? 400 : 100));
    cut.startPart(SMALL); cut.add(rec(8, 400));
    cut.seal();
    expect([cut.insideOf(100), cut.insideOf(400)]).toEqual([5, undefined]);
  });
  it('the answer to the build carries the count, and says where as many were read as the sample keeps', async () => {
    const f = bulkFetcher(fixtureFetcher({}), { occ: x });
    expect(await gbif.occurrences(f, 100)).toMatchObject({ status: 'ok', held: { n: 12, cap: 5 }, full: true });
    expect((await gbif.occurrences(f, 200)).full).toBeUndefined();
    const two = await gbif.occurrences(f, 400);
    expect([two.held, two.full]).toEqual([undefined, true]);
    expect((await gbif.occurrences(mostFetcher(f, new Map([[100, { part: 'sample', folder: 's', occ: x }]])), 100)).full).toBe(true);
  });
});

describe('r397a 2: through the bulk cache', () => {
  const dir = mkdtempSync(join(tmpdir(), 'r397a-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  it('the counts, the parts and the key in two of them are read back as written', () => {
    expect(writeCache(dir, 'k1', { occ: three(), media: null, format: 'sql', photos: 'none' }, { format: 'sql', photos: 'none', rows: 33 })).toBeTruthy();
    const x = readCache(dir, 'k1')!.loaded.occ;
    expect([x.heldOf(100), x.heldOf(300), x.heldOf(400), x.inTwoParts(400), x.doiOf(300)]).toEqual([12, 9, undefined, true, SMALL]);
  });
  it('a cache of several parts written before this has no counts; one of a single part keeps its own', () => {
    const older = (key: string, occ: OccIndex) => {
      writeCache(dir, key, { occ, media: null, format: 'sql', photos: 'none' }, { format: 'sql', photos: 'none', rows: 1 });
      const at = join(dir, '.cache', `occ-${key}`, 'occ.json'), { partOf, ...rest } = JSON.parse(readFileSync(at, 'utf8')) as Record<string, unknown>;
      expect(partOf).toBeDefined();
      writeFileSync(at, JSON.stringify(rest));
      return readCache(dir, key)!.loaded.occ;
    };
    const several = older('k2', three());
    expect([several.heldOf(100), several.heldOf(400), several.countsDistinct]).toEqual([undefined, undefined, false]);
    expect(older('k3', index(5, [[MAIN, [[100, 12]]]])).heldOf(100)).toBe(12);
  });
});

describe('r397a 3: a count is said of the download it was made in', () => {
  const X = { page: 1, key: 300, label: 'Testia altera', status: 'ACCEPTED', kew: '1', kewLabel: 'Testia altera L.', how: 'entry' } as never;
  it('a key from another part: beside its own citation, and not in the count of the one named first', async () => {
    const f = bulkFetcher(fixtureFetcher({}), { occ: three() });
    const own = await gbif.occurrences(f, 100), extra = await extraOccurrences(f, own, [X]);
    expect(extra.held).toEqual([]);
    expect(extra.keys).toMatchObject([{ key: 300, doi: SMALL }]);
    expect(extraKeyWords(extra.keys[0], MAIN, extra.from, extra.apart?.get(300))).toMatch(/: the GBIF occurrence download https:\/\/doi\.org\/10\.15468\/dl\.bbbbbb, of 2026-12-24, at most 5 of its 9 records there$/);
  });
  it('a key from the same part: in the page\'s sample, as before', async () => {
    const f = bulkFetcher(fixtureFetcher({}), { occ: index(5, [[MAIN, [[100, 12], [300, 9]]], [SMALL, [[700, 1]]]]) });
    const extra = await extraOccurrences(f, await gbif.occurrences(f, 100), [X]);
    expect(extra.held).toEqual([{ key: 300, held: { n: 9, cap: 5 } }]);
    expect(extra.apart).toBeUndefined();
  });
});

describe('r397a 4: --fill sample, by key', () => {
  const x = three();
  const page = (gbifKey: number, doi: string, over: SamplePage['occurrences'] = {}): SamplePage => ({ ids: { gbif: gbifKey }, upstream: { 'gbif.occurrences': { detail: `GBIF occurrence download https://doi.org/${doi}, of 2026-12-24` } }, occurrences: over });
  const fill = (p: SamplePage) => sampleFillOf(p, x, (k) => x.heldOf(k) ?? 0, 5);
  it('a page gains the count of the part it cites, whichever part that is', () => {
    expect(fill(page(100, MAIN))).toMatchObject({ why: 'gained', sample: { cap: 5, keys: [{ key: 100, n: 12 }] } });
    expect(fill(page(300, SMALL))).toMatchObject({ why: 'gained', sample: { cap: 5, keys: [{ key: 300, n: 9 }] } });
    expect(fill(page(200, MAIN)).why).toBe('none over');
  });
  it('a page that cites another part than the one its key is in, or no part, is left', () => {
    const had = { sample: { cap: 5, keys: [{ key: 100, n: 11 }] } };
    expect(fill(page(100, SMALL, had)).why).toBe('other download');
    expect(fill(page(100, '10.15468/dl.zzzzzz', had)).why).toBe('other download');
    expect(fill(page(999, '10.15468/dl.zzzzzz', had)).why).toBe('other download');
  });
  it('a page with a key in two parts is left as it is, never `removed`', () => {
    expect(fill(page(400, MAIN, { sample: { cap: 5, keys: [{ key: 400, n: 8 }] } })).why).toBe('two parts');
    expect(fill(page(100, MAIN, { keys: [{ key: 400, from: 'download' }], sample: { cap: 5, keys: [{ key: 100, n: 12 }] } })).why).toBe('two parts');
  });
  it('a key the page says it read from another download is not counted there', () => {
    expect(fill(page(100, MAIN, { keys: [{ key: 300, from: 'download', doi: SMALL }] })).sample).toEqual({ cap: 5, keys: [{ key: 100, n: 12 }] });
  });
});

describe('r397a 5: a count lost with the page still reading a sample is said by the build', () => {
  const N = 2000;
  const built = async (n: number, held?: number) => {
    const table = copiapoa(), url = Object.keys(table).find((k) => k.includes('occurrence/search') && k.includes('hasCoordinate'))!;
    const page = table[url] as gbif.OccPage;
    page.results = page.results.map((o) => ({ ...o, downloadDoi: MAIN, downloadDay: '2026-12-24' }));
    Object.assign(page, { ...(n >= N ? { downloadFull: true } : {}), ...(held != null ? { downloadHeld: held, downloadCap: N } : {}) });
    const r = await buildDossier('Copiapoa cinerea', { fetcher: fixtureFetcher(table), builtBy: 'node', quick: true });
    if (!r.ok) throw new Error(r.reason);
    return r;
  };
  it('read to the cap with no count: a line, as built and as written', async () => {
    const before = (await built(N, 5412)).dossier, now = await built(N);
    const key = before.ids.gbif!;
    expect(before.occurrences.sample).toEqual({ cap: N, keys: [{ key, n: 5412 }] });
    expect(now.uncounted).toEqual([key]);
    const line = `the count of GBIF's records under key ${key} lost (5412 before): the page read 2000 of them and does not say of how many`;
    // The builder's two calls: the loss kept as the page is built (r67n holds it to the keys), and read again as written.
    const pending = pendingDropOf(before, now.dossier, null, now.uncounted)!;
    expect(pending).toMatchObject({ key: before.key, gbif: key, name: before.name.scientific, lines: [line] });
    expect(dropsAsWritten([pending], () => now.dossier)).toEqual([`${before.name.scientific} [${before.key}]: ${line}`]);
    expect(dropsAsWritten([pending], () => before)).toEqual([]); // written with its count after all
  });
  it('no loss: the count still there, fewer read than the cap, exactly the cap held, or no count before', async () => {
    const before = (await built(N, 5412)).dossier;
    for (const r of [await built(N, 6034), await built(300), await built(300, 300), await built(N, N)]) {
      expect(r.uncounted).toBeUndefined();
      expect(pendingDropOf(before, r.dossier, null, r.uncounted)).toBeNull();
    }
    const never = (await built(300, 300)).dossier, now = await built(N);
    expect(dropsBetween(never, now.dossier, null, now.uncounted)).toEqual([]);
  });
  it('by key: one of two counts lost is said; a new key with none is not, while the page still has a count', () => {
    const page = (keys: Array<[number, number]>) => ({ photos: [], occurrences: { ...(keys.length ? { sample: { cap: N, keys: keys.map(([key, n]) => ({ key, n })) } } : {}) } });
    expect(dropsBetween(page([[1, 2400], [7, 3100]]), page([[1, 2400]]), null, [7])).toEqual([expect.stringContaining('under key 7 lost (3100 before)')]);
    expect(dropsBetween(page([[1, 2400]]), page([[1, 2400]]), null, [9])).toEqual([]);
    expect(dropsBetween(page([[1, 2400]]), page([]), null, [9])).toEqual([expect.stringContaining('under key 9 lost (2400 under key 1 before)')]);
    expect(uncountedOf([{ key: 1 }, { key: 2, held: { n: N, cap: N } }, { key: 3, held: { n: 9000, cap: N, inside: 40 } }, { key: 4, held: { n: 9000, cap: N } }, { key: 5 }], [5])).toEqual([1, 4]);
  });
});
