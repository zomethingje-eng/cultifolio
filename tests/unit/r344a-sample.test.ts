/**
 * Round 344 (the reviewer's reply 52, entry 14c; rule 2): a page read from a GBIF download says, at the download's
 * citation, that it read at most 2,000 of its records there, where the download holds more, with the download's count.
 * The count: `OccIndex` counts each key's rows as the sample is drawn from them, before the cap; one part holds a record
 * once, so the rows are distinct GBIF ids, and a key with records in two parts has no count (until round 397 no key of a
 * download in several parts had one; `r397a-parts-count.test.ts`). The build keeps the keys over
 * the cap (`occurrences.sample`); `--fill sample` writes the same onto the pages on disk; the record's citation says it.
 */
import { describe, it, expect } from 'vitest';
import { OccIndex, OCC_SAMPLE_CAP, bulkFetcher } from '$lib/dossier/bulk';
import { sampleOf, sampleFillOf, withSample, sameSample, type SamplePage } from '$lib/dossier/sample';
import { sampleWords, withSampleWords } from '$lib/ui/ref/sample-words';
import * as gbif from '$dossier/sources/gbif';
import { fixtureFetcher } from '$dossier/fetch';
import { render } from 'svelte/server';
import Provenance from '../../src/lib/ui/Provenance.svelte';

const rec = (id: number, speciesKey: number, taxonKey = speciesKey) => ({ key: id, decimalLatitude: (id % 80) - 40, decimalLongitude: (id % 170) - 85, speciesKey, taxonKey, acceptedTaxonKey: taxonKey });

describe('r344a 1: the download counts each key\'s records before the cap', () => {
  it('counts every row under a key, over the cap too, and a key under another (`under`) as the sample takes it', () => {
    const idx = new OccIndex(10, undefined, new Map([[300, [100]]]));
    for (let i = 1; i <= 25; i++) idx.add(rec(i, 100));
    for (let i = 26; i <= 29; i++) idx.add(rec(i, 200, 300)); // a record of 300, filed under 100 too
    idx.seal();
    expect(idx.get(100)!.length).toBe(10);
    expect(idx.heldOf(100)).toBe(29);
    expect(idx.heldOf(200)).toBe(4);
    expect(idx.heldOf(999)).toBeUndefined();
    expect(idx.countsDistinct).toBe(true);
  });
  it('gives no count for a key with records in two parts, which can hold a record twice', () => {
    const idx = new OccIndex(10);
    idx.startPart('10.15468/dl.a', '2026-10-01');
    idx.add(rec(1, 100));
    idx.startPart('10.15468/dl.b', '2026-10-01');
    idx.add(rec(1, 100));
    idx.seal();
    expect(idx.get(100)!.length).toBe(1);
    expect(idx.countsDistinct).toBe(false);
    expect(idx.heldOf(100)).toBeUndefined();
  });
  it('and gives one for a key with records in one of them alone (round 397)', () => {
    const idx = new OccIndex(3);
    idx.startPart('10.15468/dl.a', '2026-10-01');
    for (let i = 1; i <= 7; i++) idx.add(rec(i, 100));
    idx.startPart('10.15468/dl.b', '2026-10-01');
    for (let i = 8; i <= 12; i++) idx.add(rec(i, 200));
    idx.seal();
    expect([idx.heldOf(100), idx.heldOf(200), idx.countsDistinct]).toEqual([7, 5, true]);
  });
  it('keeps the counts through the bulk cache, and gives none from a cache written before them', () => {
    const idx = new OccIndex(5);
    for (let i = 1; i <= 12; i++) idx.add(rec(i, 100));
    idx.seal();
    const d = idx.dump();
    const rows = new Map(d.keys.map((k) => [k, d.rows(k).slice()] as const));
    const { rows: _r, keys, ...meta } = d;
    void _r;
    expect(OccIndex.restore(meta, keys, (k) => rows.get(k)!).heldOf(100)).toBe(12);
    const { held: _h, ...older } = meta;
    void _h;
    const old = OccIndex.restore(older, keys, (k) => rows.get(k)!);
    expect(old.heldOf(100)).toBeUndefined();
    expect(old.countsDistinct).toBe(false);
  });
});

describe('r344a 2: the build keeps the keys over the cap', () => {
  it('the bulk answer carries the count and the cap, and GBIF\'s source passes them on', async () => {
    const idx = new OccIndex(3);
    idx.doi = '10.15468/dl.hbdw64';
    for (let i = 1; i <= 7; i++) idx.add(rec(i, 100));
    idx.seal();
    const f = bulkFetcher(fixtureFetcher({}), { occ: idx });
    const r = await gbif.occurrences(f, 100);
    expect(r.status).toBe('ok');
    expect(r.held).toEqual({ n: 7, cap: 3 });
  });
  it('a page\'s sample: only keys over the cap, its own first, each with its count; none at or under it', () => {
    expect(sampleOf([{ key: 1, held: { n: 2000, cap: 2000 } }, { key: 2 }])).toBeUndefined();
    expect(sampleOf([{ key: 1, held: { n: 5412, cap: 2000 } }, { key: 2, held: { n: 300, cap: 2000 } }, { key: 3, held: { n: 2001, cap: 2000 } }])).toEqual({ cap: 2000, keys: [{ key: 1, n: 5412 }, { key: 3, n: 2001 }] });
    expect(OCC_SAMPLE_CAP).toBe(2000);
  });
  it('a build from the download writes `occurrences.sample` where its key holds more than the cap, and none where it does not', async () => {
    const { buildDossier } = await import('$dossier/build');
    const { copiapoa } = await import('../../fixtures/upstream');
    const built = async (held: number) => {
      const table = copiapoa();
      const occUrl = Object.keys(table).find((k) => k.includes('occurrence/search') && k.includes('hasCoordinate'))!;
      const page = table[occUrl] as { results: Array<Record<string, unknown>>; downloadHeld?: number; downloadCap?: number };
      page.results = page.results.map((o) => ({ ...o, downloadDoi: '10.15468/dl.hbdw64', downloadDay: '2026-10-21' }));
      page.downloadHeld = held;
      page.downloadCap = 2000;
      const r = await buildDossier('Copiapoa cinerea', { fetcher: fixtureFetcher(table), builtBy: 'node', quick: true });
      if (!r.ok) throw new Error(r.reason);
      return r.dossier;
    };
    const over = await built(5412);
    expect(over.occurrences.sample).toEqual({ cap: 2000, keys: [{ key: over.ids.gbif, n: 5412 }] });
    expect(over.upstream['gbif.occurrences']?.detail).toMatch(/^GBIF occurrence download https:\/\/doi\.org\/10\.15468\/dl\.hbdw64, of 2026-10-21/);
    expect((await built(2000)).occurrences.sample).toBeUndefined();
  });
});

describe('r344a 3: --fill sample writes the same onto a page on disk, and only that', () => {
  const page = (over: Partial<SamplePage> = {}): SamplePage & { name: { scientific: string }; climate: { status: string } } => ({
    name: { scientific: 'Aster alpinus' },
    ids: { gbif: 5387396 },
    upstream: { 'gbif.occurrences': { detail: 'GBIF occurrence download https://doi.org/10.15468/dl.hbdw64, of 2026-10-21; 35 records at a dataset\'s default point left out' } },
    occurrences: { nOpenInRange: 1297, nRestrictedInRange: 647 },
    climate: { status: 'ok' },
    ...over
  });
  const held = (m: Record<number, number>) => (k: number) => m[k];
  it('gains a sample where the download holds more than the cap under its key, as the last key of its occurrences', () => {
    const r = sampleFillOf(page(), '10.15468/dl.hbdw64', held({ 5387396: 6034 }), 2000);
    expect(r).toMatchObject({ why: 'gained', sample: { cap: 2000, keys: [{ key: 5387396, n: 6034 }] } });
    const d = withSample(page(), r.sample);
    expect(Object.keys(d.occurrences!)).toEqual(['nOpenInRange', 'nRestrictedInRange', 'sample']);
    expect({ ...d, occurrences: { ...d.occurrences, sample: undefined } }).toEqual({ ...page(), occurrences: { ...page().occurrences, sample: undefined } });
    // a second run writes nothing
    expect(sampleFillOf(d, '10.15468/dl.hbdw64', held({ 5387396: 6034 }), 2000).why).toBe('same');
  });
  it('leaves, and says why: none over, no download cited, another download; the other keys read from the download are counted by key', () => {
    expect(sampleFillOf(page(), '10.15468/dl.hbdw64', held({ 5387396: 1998 }), 2000).why).toBe('none over');
    expect(sampleFillOf(page({ upstream: { 'gbif.occurrences': { detail: 'GBIF occurrence search API' } } }), '10.15468/dl.hbdw64', held({ 5387396: 9000 }), 2000).why).toBe('no download');
    expect(sampleFillOf(page(), 'https://doi.org/10.15468/dl.other1', held({ 5387396: 9000 }), 2000).why).toBe('other download');
    const two = page({ occurrences: { keys: [{ key: 7, from: 'download' }, { key: 8, from: 'api' }] } });
    expect(sampleFillOf(two, '10.15468/dl.hbdw64', held({ 5387396: 10, 7: 2500, 8: 9000 }), 2000).sample).toEqual({ cap: 2000, keys: [{ key: 7, n: 2500 }] });
    const had = withSample(page(), { cap: 2000, keys: [{ key: 5387396, n: 6000 }] });
    expect(sampleFillOf(had, '10.15468/dl.hbdw64', held({ 5387396: 6034 }), 2000).why).toBe('changed');
    expect(sampleFillOf(had, '10.15468/dl.hbdw64', held({ 5387396: 1500 }), 2000).why).toBe('removed');
    expect(sameSample(undefined, undefined)).toBe(true);
  });
});

describe('r344a 4: the citation says it', () => {
  const cite = 'GBIF occurrence download https://doi.org/10.15468/dl.hbdw64, of 2026-10-21; 35 records at a dataset\'s default point left out';
  it('one key: "at most 2,000 of its N records there, chosen the same way for every page", after the download and its day', () => {
    const w = sampleWords({ cap: 2000, keys: [{ key: 5387396, n: 6034 }] }, 5387396, false);
    expect(w).toBe('at most 2,000 of its 6,034 records there, chosen the same way for every page');
    expect(withSampleWords(cite, w)).toBe('GBIF occurrence download https://doi.org/10.15468/dl.hbdw64, of 2026-10-21: at most 2,000 of its 6,034 records there, chosen the same way for every page; 35 records at a dataset\'s default point left out');
  });
  it('several keys: each count by its key, never a sum', () => {
    expect(sampleWords({ cap: 2000, keys: [{ key: 1, n: 2400 }, { key: 7, n: 3100 }] }, 1, true)).toBe('at most 2,000 of the 2,400 records there under its own key and at most 2,000 of the 3,100 records there under GBIF\'s key 7, each chosen the same way for every page');
    expect(sampleWords({ cap: 2000, keys: [{ key: 7, n: 3100 }] }, null, true)).toBe('at most 2,000 of the 3,100 records there under GBIF\'s key 7, chosen the same way for every page');
  });
  it('nothing where the page has no sample, or its record cites no download', () => {
    expect(sampleWords(undefined, 1, false)).toBeNull();
    expect(withSampleWords(cite, null)).toBe(cite);
    expect(withSampleWords('GBIF occurrence search API', 'x')).toBe('GBIF occurrence search API');
  });
});

describe('r344a 5: "Where this page came from" says it in GBIF\'s records row', () => {
  const text = (occurrences: Record<string, unknown>) => render(Provenance, { props: { datasets: 3, dossier: {
    built: '2026-11-30T18:32:48.108Z',
    ids: { gbif: 5387396 },
    upstream: { 'gbif.occurrences': { status: 'ok', at: '2026-11-30T18:32:48.108Z', asOf: '2026-10-21', detail: 'GBIF occurrence download https://doi.org/10.15468/dl.hbdw64, of 2026-10-21; 35 records at a dataset\'s default point left out' } },
    occurrences
  } as never } }).body.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  it('with a sample: the clause after the download\'s citation; without one: the row as before', () => {
    expect(text({ sample: { cap: 2000, keys: [{ key: 5387396, n: 6034 }] } })).toContain('https://doi.org/10.15468/dl.hbdw64, of 2026-10-21: at most 2,000 of its 6,034 records there, chosen the same way for every page; 35 records');
    const plain = text({});
    expect(plain).toContain('https://doi.org/10.15468/dl.hbdw64, of 2026-10-21; 35 records');
    expect(plain).not.toContain('at most');
  });
});
