/**
 * Round 461: photographs looked for again on iNaturalist for the pages that show none. No such lookup before: a page's sets
 * were read once (on 949e64df every case here FAILED, there being no `inat-empty-fill.ts`).
 *   1. Which pages are asked: none of their own of a living plant, and a taxon checked as this species' own.
 *   2. A taxon counted is read by the daily fill's own rules; what they refuse gives nothing, and the page is not written.
 *   3. Taxa below the species count as its own; an answer longer than iNaturalist gives at once is asked in halves.
 *   4. What iNaturalist did not answer is counted so, never as none.
 *   5. The record keeps a later fill from reading the set again from the older open data.
 *   6. Once in 28 days, and the daily plan has it before the index, after the day's own iNaturalist fill.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fixtureFetcher } from '$dossier/fetch';
import { fillInatEmpty, showsNone, notDueTill, heldOf, countsUrl, COUNTS_A_REQUEST } from '$dossier/inat-empty-fill';
import { mostVotedToAsk, MOST_VOTED_RULE, OPEN_WILD_RULE } from '$dossier/inat-open';
import { cultivatedSettled } from '$dossier/sources/inat';
import { SOURCE_KIND_RULE } from '$dossier/photo-kind';
import { HAND } from '$lib/core/hand-list';

type D = { key: string; name: { scientific: string }; ids: { inat?: number }; links: Record<string, string>; photos: Array<Record<string, unknown>>; upstream: Record<string, { status: string; at?: string; detail?: string }> };
const page = (taxon: number | undefined, o: Partial<D> = {}): D => ({ key: `k${taxon}`, name: { scientific: 'Aus bus' }, ids: taxon ? { inat: taxon } : {}, links: {}, photos: [], upstream: { 'inat.taxon': { status: 'ok' }, 'inat.photos.wild': { status: 'none', detail: 'filled 2026-11-13' }, 'inat.photos.cultivated': { status: 'none', detail: 'x' } }, ...o });
const photo = (id: number, licence = 'cc-by') => ({ id, url: `https://inaturalist-open-data.s3.amazonaws.com/photos/${id}/square.jpg`, license_code: licence, attribution: `(c) A. Observer, some rights reserved (${licence.toUpperCase()})` });
const seen = (id: number, taxon: number, photos: unknown[], o: Record<string, unknown> = {}) => ({ id, uuid: `u${id}`, captive: false, quality_grade: 'research', taxon: { id: taxon, name: 'Aus bus', ancestor_ids: [1, taxon] }, community_taxon_id: taxon, num_identification_disagreements: 0, identifications: [1, 2].map(() => ({ current: true, taxon: { id: taxon, ancestor_ids: [1, taxon] } })), user: { login: 'obs' }, photos, ...o });
const counts = (...x: Array<[number, number[]?]>) => ({ total_results: x.length, results: x.map(([id, above]) => ({ count: 1, taxon: { id, ancestor_ids: [...(above ?? []), id] } })) });
const wildCounts = 're:species_counts.*quality_grade=research', grownCounts = 're:species_counts.*captive=true', wildSet = (t: number) => `re:/observations\\?taxon_id=${t}&.*quality_grade=research`, grownSet = (t: number) => `re:/observations\\?taxon_id=${t}&.*captive=true`;
const over = (files: Record<string, D>) => { const wrote: string[] = []; return { wrote, store: { files: () => Object.keys(files), read: (x: string) => files[x], write: (x: string) => { wrote.push(x); } } as never }; };

describe('r461a: pages without a photograph, looked for again on iNaturalist', () => {
  it('1: a paper\'s picture and one another page holds too are none of its own; an unchecked taxon is not asked', async () => {
    const of = (...photos: Array<Record<string, unknown>>) => showsNone(page(5, { photos: photos.map((p, i) => ({ id: `${i}`, url: `https://example.org/${i}.jpg`, thumb: `https://example.org/${i}.jpg`, licence: 'by', attribution: 'A. Observer', page: 'https://example.org/', ...p })) }) as never);
    expect(of()).toBe(true);
    expect(of({ src: 'paper' }, { src: 'inat', shared: ['k9'] })).toBe(true);
    expect(of({ src: 'inat' })).toBe(false);
    // A herbarium sheet of Commons and a photograph on the hand list are held but not shown, so the page shows none.
    const sheet = { src: 'commons', id: 'File:Aus bus.jpg', url: 'https://upload.wikimedia.org/wikipedia/commons/a/aa/Aus_bus.jpg', thumb: 'https://upload.wikimedia.org/wikipedia/commons/a/aa/Aus_bus.jpg', judged: { not: 'a herbarium sheet (by its source)', rank: 0 }, kind: 'a herbarium sheet (by its source)', kindRule: SOURCE_KIND_RULE };
    expect(of(sheet)).toBe(true);
    expect(of({ src: 'inat', id: HAND.photos.find((p) => p.src === 'inat' && p.do === 'not shown')!.id })).toBe(true);
    const { store, wrote } = over({ a: page(undefined), b: page(5, { upstream: { 'inat.taxon': { status: 'skipped' } } }) });
    expect(await fillInatEmpty(store, fixtureFetcher({}))).toMatchObject({ empty: 2, noTaxon: 2, asked: 0, requests: 0, failed: 0 });
    expect(wrote).toEqual([]);
  });
  it('2: wild and cultivated sets by the daily fill\'s rules; a page given none is left as it was', async () => {
    const files = { a: page(5), b: page(6), c: page(7), d: page(8) }, { store, wrote } = over(files), was = JSON.stringify(files.c);
    const f = fixtureFetcher({
      [wildCounts]: counts([5], [7]), [grownCounts]: counts([6]),
      [wildSet(5)]: { results: [seen(50, 5, [photo(500), photo(501, 'cc-by-nc')])] },
      [wildSet(7)]: { results: [seen(70, 7, [photo(700, 'cc-by-nc')])] },
      [grownSet(6)]: { results: [seen(60, 6, [photo(600)], { captive: true }), seen(61, 6, [photo(610)], { captive: true, num_identification_disagreements: 1 })] }
    });
    expect(await fillInatEmpty(store, f, { now: () => '2027-01-02T00:00:00.000Z' })).toMatchObject({ empty: 4, asked: 4, requests: 2, held: 3, filled: 2, photos: 2, none: 1, failed: 0 });
    expect(wrote).toEqual(['a', 'b']);
    expect(files.a.photos.map((p) => [p.id, p.captive])).toEqual([['500', false]]);
    expect(files.b.photos.map((p) => [p.id, p.captive])).toEqual([['600', true]]);
    expect(files.a.links.inat).toBe('https://www.inaturalist.org/taxa/5');
    expect(JSON.stringify(files.c)).toBe(was);
    // 5: what each record says, and that no later fill reads the wild set from the open data of October.
    const row = files.a.upstream['inat.photos.wild'];
    expect(row).toMatchObject({ status: 'ok', at: '2027-01-02T00:00:00.000Z' });
    expect(row.detail).toContain(MOST_VOTED_RULE); expect(row.detail).toContain('filled 2027-01-02'); expect(row.detail!.startsWith(OPEN_WILD_RULE)).toBe(false);
    expect(mostVotedToAsk({ count: () => 99 } as never, 5, row)).toBe(false);
    expect(files.a.upstream['inat.photos.cultivated']).toEqual({ status: 'none', detail: 'x' });
    expect(cultivatedSettled(files.b.upstream['inat.photos.cultivated'])).toBe(true);
  });
  it('2b: a name Kew places under another species is left out, and the page says it was read so', async () => {
    const files = { a: page(5) }, { store } = over(files);
    const set = { results: [seen(50, 5, [photo(500)], { taxon: { id: 55, name: 'Aus bus minor', ancestor_ids: [5, 55] } }), seen(51, 5, [photo(510)])] };
    await fillInatEmpty(store, fixtureFetcher({ [wildCounts]: counts([5]), [grownCounts]: counts(), [wildSet(5)]: set }), { kewOf: () => ({ filter: (n) => (n === 'Aus bus minor' ? 'Aus minor' : null), mark: 'read against Kew' }) });
    expect(files.a.photos.map((p) => p.id)).toEqual(['510']);
    expect(files.a.upstream['inat.photos.wild'].detail).toMatch(/; read against Kew$/);
  });
  it('2c: a photograph another species\' page holds is left to it: taken here too, it would be hidden on both', async () => {
    const had = (id: string, shared?: string[]) => ({ src: 'inat', id, url: `https://inaturalist-open-data.s3.amazonaws.com/photos/${id}/large.jpg`, thumb: `https://inaturalist-open-data.s3.amazonaws.com/photos/${id}/medium.jpg`, licence: 'by', attribution: 'A. Observer', page: 'https://www.inaturalist.org/observations/u50', captive: false, ...(shared ? { shared } : {}) });
    const files = { a: page(5, { photos: [had('500', ['k9'])] }), b: page(6, { photos: [had('600', ['k9'])] }), c: page(7), d: page(9, { photos: [had('700')] }) }, { store, wrote } = over(files);
    const f = fixtureFetcher({ [wildCounts]: counts([5], [6], [7]), [grownCounts]: counts(), [wildSet(5)]: { results: [seen(50, 5, [photo(500)])] }, [wildSet(6)]: { results: [seen(60, 6, [photo(600), photo(601)])] }, [wildSet(7)]: { results: [seen(70, 7, [photo(700)])] } });
    expect(await fillInatEmpty(store, f)).toMatchObject({ empty: 3, held: 3, filled: 1, photos: 1, elsewhere: 2, none: 0 });
    expect(wrote).toEqual(['b']);
    expect(files.b.photos.map((p) => [p.id, p.shared])).toEqual([['601', undefined], ['600', ['k9']]]);
  });
  it('3: a taxon below counts for its species, and a long answer is asked in halves', async () => {
    expect(await heldOf(fixtureFetcher({ [wildCounts]: counts([55, [1, 5]], [9]) }), 'wild', [5, 6], { requests: 0 })).toEqual(new Set([5]));
    const c = { requests: 0 }, f = fixtureFetcher({ [countsUrl('wild', [5, 6])]: { total_results: COUNTS_A_REQUEST + 1, results: [] }, [countsUrl('wild', [5])]: counts([5]), [countsUrl('wild', [6])]: counts([6]) });
    expect(await heldOf(f, 'wild', [5, 6], c)).toEqual(new Set([5, 6]));
    expect(c.requests).toBe(3);
  });
  it('4: not answered is not none', async () => {
    const files = { a: page(5) }, was = JSON.stringify(files), { store, wrote } = over(files);
    const down = (async () => ({ status: 'error', detail: 'fetch failed' })) as never;
    expect(await fillInatEmpty(store, down)).toMatchObject({ asked: 0, failed: 1, filled: 0, lines: ['fetch failed'] });
    expect(wrote).toEqual([]); expect(JSON.stringify(files)).toBe(was);
  });
  it('6: once in 28 days, in the daily plan after the day\'s fill and before the index', () => {
    expect(notDueTill(undefined, '2027-01-02')).toBeNull();
    expect(notDueTill('2027-01-02', '2027-01-29')).toBe('2027-01-30');
    expect(notDueTill('2027-01-02', '2027-01-30')).toBeNull();
    const plan = readFileSync('scripts/corpus-plan-daily.txt', 'utf8').split(/\r?\n/).filter((l) => !l.startsWith('#'));
    const at = (l: string) => { const i = plan.indexOf(l); expect(i, l).toBeGreaterThanOrEqual(0); return i; };
    expect(at('daily dossier --fill inat-empty --monthly --bulk bulk')).toBeGreaterThan(at('daily dossier --fill inat'));
    expect(readFileSync('src/routes/about/how/+page.svelte', 'utf8')).toContain('<li id="photos-again">Once a month, every page that shows no photograph is looked for again on iNaturalist, by the same rules:');
    expect(at('dossier --index')).toBeGreaterThan(at('daily dossier --fill inat-empty --monthly --bulk bulk'));
  });
});
