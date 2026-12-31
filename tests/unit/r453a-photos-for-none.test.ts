/**
 * Round 453 (the review of 31 December): photographs of the living plant for pages that show none.
 *   1. A page without a GBIF key is asked by the keys its records are read under, with their exceptions. On 4037d2a8 the
 *      fill passed such a page by and the build wrote `skipped`: FAILED (Abies marocana's records hold photographs).
 *   2. A page whose stored photographs are all another page's too is one with none: the fills counted them. FAILED.
 *   3. A species and its own subspecies answering to one name are one answer, the species. "ambiguous" before: FAILED.
 *   5. GBIF's answer from its download is an answer: 15,927 pages were asked again one by one. A herbarium's scan filed
 *      as an observation is no photograph of the plant, and is not counted as one given. Both FAILED on 4037d2a8.
 *   4. The Smithsonian's photographs of living plants, by what each record says of itself. No such reader before.
 */
import { describe, it, expect } from 'vitest';
import { fixtureFetcher } from '$dossier/fetch';
import { fillOpenGbif, wantsOpen, askedOpen, OPEN_NONE, OPEN_NONE_LIVING } from '$dossier/open-gbif-fill';
import { fillOpenGbifAll } from '$dossier/corpus-run';
import { wantsCommons } from '$dossier/commons-fill';
import { taxon, overItsOwn, answeredNow } from '$dossier/sources/inat';
import { fieldPhotosOf, fillField, FIELD_DATASET, type FieldRecord } from '$dossier/field-photos';
import { ownNames } from '$dossier/own-names';
import { isSpecimenMedia, leadRank } from '$dossier/dedupe';
import { shownPhotos } from '$dossier/photo-kind';
import { mergeGbifPhotos, gbifPhotosFromFile } from '$dossier/build';

const by = 'http://creativecommons.org/licenses/by/4.0/legalcode', cc0 = 'http://creativecommons.org/publicdomain/zero/1.0/';
const sighting = (key: number, taxonKey: number) => ({ key, taxonKey, license: by, datasetKey: 'd', media: [{ type: 'StillImage', identifier: `https://example.org/${key}.jpg`, license: by, creator: 'A. Botanist' }] });
const key = (k: number, except?: number[]) => ({ key: k, label: `Name ${k}`, how: 'synonym', ...(except ? { except } : {}) }) as never;
type D = { key: string; ids: { gbif?: number }; name: { scientific: string; synonyms?: string[] }; photos: Array<Record<string, unknown>>; upstream: Record<string, { status: string; at: string; detail?: string }>; occurrences?: unknown };
const page = (o: Partial<D> = {}): D => ({ key: 'k1', ids: {}, name: { scientific: 'Abies marocana' }, photos: [], upstream: {}, ...o });

describe('r453a 1: a page without a GBIF key, by the keys its records are read under', () => {
  it('is given their photographs, those of an excepted name left out', async () => {
    const d = page();
    const f = fixtureFetcher({ 're:taxonKey=2685472&': { results: [sighting(1, 2685472), sighting(2, 99)], endOfRecords: true, count: 2 } });
    expect(await fillOpenGbif(d as never, f, () => 'now', undefined, [key(2685472, [99])])).toEqual({ added: 1 });
    expect(d.photos.map((p) => p.id)).toEqual(['1:0']);
    expect(d.upstream['gbif.media'].status).toBe('ok');
  });
  it('over the corpus: one with keys is asked, one with none is passed by and left as it was (guard)', async () => {
    const files: Record<string, D> = { a: page(), b: page({ key: 'k2' }) }, wrote: string[] = [], after: string[] = [];
    const store = { files: () => Object.keys(files), read: (x: string) => files[x], write: (x: string) => { wrote.push(x); } };
    const c = await fillOpenGbifAll(store as never, fixtureFetcher({ 're:taxonKey=5&': { results: [sighting(1, 5)], endOfRecords: true, count: 1 } }), undefined, undefined, (p) => (p === 'k1' ? [key(5)] : undefined), (x) => after.push(x));
    expect(c).toMatchObject({ asked: 1, filled: 1, failed: 0 });
    expect(wrote).toEqual(['a']);
    expect(after).toEqual(['a', 'b']);
  });
});

describe('r453a 2: photographs another page holds too are none', () => {
  const hidden = (src: string) => ({ src, id: '1', url: 'https://example.org/1.jpg', shared: ['k9'] });
  it('GBIF is asked where they came from elsewhere, not where they are its own; Commons where fewer than six are left', () => {
    expect(wantsOpen({ photos: [hidden('inat')] } as never)).toBe(true);
    expect(wantsOpen({ photos: [hidden('gbif')] } as never)).toBe(false);
    expect(wantsOpen({ photos: [hidden('inat'), { src: 'inat', id: '2', url: 'x' }] } as never)).toBe(false);
    expect(wantsCommons({ photos: Array.from({ length: 9 }, () => hidden('gbif')), upstream: {} } as never)).toBe(true);
  });
});

describe('r453a 3: a species and its own subspecies are one answer', () => {
  const t = (id: number, name: string, rank: string) => ({ id, name, rank, matched_term: 'Thelypteris bergiana' });
  const two = [t(142187, 'Amauropelta bergiana bergiana', 'variety'), t(142188, 'Amauropelta bergiana', 'species')];
  it('takes the species, unless the reference holds it as another page', async () => {
    const f = fixtureFetcher({ 're:/taxa\\?q=': { results: two } });
    expect(await taxon(f, 'Thelypteris bergiana')).toMatchObject({ status: 'ok', data: { id: 142188 } });
    expect((await taxon(f, 'Thelypteris bergiana', () => true)).status).toBe('none');
  });
  it('two plants stay two answers (guard)', async () => {
    const f = fixtureFetcher({ 're:/taxa\\?q=': { results: [t(1, 'Calystegia occidentalis', 'species'), t(2, 'Calystegia macrostegia macrostegia', 'subspecies')] } });
    expect((await taxon(f, 'Thelypteris bergiana')).status).toBe('ambiguous');
    expect(overItsOwn([{ name: 'Aus bus' }, { name: 'Aus busii minor' }])).toBeUndefined();
  });
  it('a record of the rule before is asked again only where the rule now answers', () => {
    const row = (x: string) => ({ status: 'ambiguous', detail: `carried from build of 2026-10-22 (rederive); that build: not taken: two taxa answered to Thelypteris bergiana (${x})` });
    expect(answeredNow(row('Amauropelta bergiana, 142188; Amauropelta bergiana bergiana, 142187'))).toBe(true);
    expect(answeredNow(row('Phlegmariurus varius, 402570; Phlegmariurus billardierei, 950544'))).toBe(false);
    expect(answeredNow({ status: 'ok' })).toBe(false);
  });
});

describe("r453a 4: the Smithsonian's photographs of living plants", () => {
  const rec = (m: Record<string, unknown> = {}, o: Partial<FieldRecord> = {}): FieldRecord => ({ key: 1317785352, taxonKey: 5384433, speciesKey: 5384433, datasetKey: FIELD_DATASET, basisOfRecord: 'MACHINE_OBSERVATION', media: [{ type: 'StillImage', format: 'image/jpeg', identifier: 'https://collections.nmnh.si.edu/media/?i=10237706&h=600', license: cc0, creator: 'W. L. Wagner', description: 'Photograph of Schiedea nuttallii. Cultivated UC Irvine greenhouse.', title: 'Schiedeanuttallii1.jpg', ...m }], ...o });
  const own = ownNames({ scientific: 'Schiedea nuttallii', synonyms: ['Alsinodendron nuttallii (Hook.) Someone'] });
  it('takes one the record calls a photograph of this plant, credits it, and shows it though its host is a museum\'s', () => {
    const [p] = fieldPhotosOf(rec(), own);
    expect(p).toMatchObject({ src: 'gbif', licence: 'cc0', field: true, captive: true, attribution: 'W. L. Wagner, CC0, Smithsonian Institution via GBIF', page: 'https://www.gbif.org/occurrence/1317785352' });
    expect(isSpecimenMedia(p)).toBe(false);
    expect(leadRank({ ...p, captive: undefined })).toBe(1);
    expect(shownPhotos([p] as never)).toHaveLength(1);
    expect(shownPhotos([{ ...p, field: undefined }] as never)).toHaveLength(0); // guard: a sheet from that host stays hidden
  });
  it('one of an older name of the plant is its own; one not called cultivated is not marked', () => {
    const [p] = fieldPhotosOf(rec({ description: 'Photograph of Alsinodendron nuttallii.' }), own);
    expect(p).toBeDefined();
    expect('captive' in p).toBe(false);
  });
  it('leaves out every other thing the dataset holds', () => {
    for (const m of [{ license: 'Usage Conditions Apply' }, { license: by }, { description: 'Barcode 00033650' }, { description: 'Pollen study' }, { description: 'Photograph of Schiedea spergulina.' }, { description: 'Photograph of Schiedea nuttallii specimen.' }, { description: undefined }, { creator: '' }, { title: 'x.tif' }, { title: 'PIC_RJS_DSCN1628' }, { format: 'image/tiff' }]) expect(fieldPhotosOf(rec(m), own), JSON.stringify(m)).toEqual([]);
    expect(fieldPhotosOf(rec({}, { basisOfRecord: 'PRESERVED_SPECIMEN' }), own)).toEqual([]);
    const stem = ownNames({ scientific: 'Borismene japurensis' }); // looked at by eye: a sawn stem (corrections/hand-list.json)
    expect(fieldPhotosOf(rec({ description: 'Photograph of Borismene japurensis (Menispermaceae)' }, { key: 1321004462 }), stem)).toEqual([]);
    expect(fieldPhotosOf(rec({ description: 'Photograph of Borismene japurensis (Menispermaceae)' }, { key: 5 }), stem)).toHaveLength(1);
    expect(fieldPhotosOf(rec({}, { datasetKey: 'another' }), own)).toEqual([]);
  });
  it('fills only the pages that gain one, many keys a request, and a dry run writes nothing', async () => {
    const files = () => [{ file: 'a', d: page({ ids: { gbif: 5384433 }, name: { scientific: 'Schiedea nuttallii' }, upstream: { 'gbif.media': { status: 'none', at: 'x', detail: 'no GBIF record under an open licence has a photograph' } } }) }, { file: 'b', d: page({ key: 'k2', ids: { gbif: 7 }, name: { scientific: 'Schiedea jacobii' } }) }];
    const f = fixtureFetcher({ 're:datasetKey=821cc27a.*&taxonKey=5384433&taxonKey=7&': { results: [rec()], endOfRecords: true, count: 1 } });
    const x = files(), wrote: string[] = [];
    expect(await fillField(x as never, f, (n) => { wrote.push(n); }, { now: () => 'now' })).toMatchObject({ pages: 2, requests: 1, filled: 1, photos: 1, failed: 0 });
    expect(wrote).toEqual(['a']);
    expect(x[0].d.upstream['gbif.media']).toEqual({ status: 'ok', at: 'now', detail: "no GBIF record under an open licence has a photograph; 1 photograph of the living plant by the Smithsonian's botanists, marked CC0, from its dataset at GBIF" });
    const y = files(), dry: string[] = [];
    expect((await fillField(y as never, f, (n) => { dry.push(n); }, { dry: true })).filled).toBe(1);
    expect(dry).toEqual([]);
    expect(y[0].d.photos).toEqual([]);
  });
  it('a refusal is counted and changes nothing; a set read again from GBIF or a download keeps it', async () => {
    const d = page({ ids: { gbif: 5384433 }, name: { scientific: 'Schiedea nuttallii' } });
    expect(await fillField([{ file: 'a', d }] as never, fixtureFetcher({}), () => { throw new Error('written'); })).toMatchObject({ failed: 1, filled: 0 });
    const [p] = fieldPhotosOf(rec(), own), other = { ...p, id: '9:0', url: 'https://example.org/9.jpg', field: undefined };
    expect(mergeGbifPhotos([p], [other]).map((x) => x.id).sort()).toEqual([p.id, '9:0'].sort());
    expect(gbifPhotosFromFile([p], [], true)).toEqual([p]);
  });
});

describe('r453a 5: what GBIF has already answered, and a scan filed as an observation', () => {
  const media = (status: string, detail: string) => ({ upstream: { 'gbif.media': { status, at: 'x', detail } } }) as never;
  it('none in the download, or none in a build carried forward, is an answer; not asked is none', () => {
    expect(askedOpen(media('none', 'from the GBIF download https://doi.org/10.15468/dl.ptkw6s, of 2026-12-22'))).toBe(true);
    expect(askedOpen(media('none', `carried from build of 2026-12-22 (rederive); that build: ${OPEN_NONE}`))).toBe(true);
    expect(askedOpen(media('skipped', 'carried from build of 2026-10-22 (rederive); that build: GBIF\'s backbone holds no one accepted species'))).toBe(false);
    expect(askedOpen(media('ok', 'from the GBIF download https://doi.org/10.15468/dl.ptkw6s'))).toBe(false);
  });
  it('a page a list names is asked whatever was answered, and no other page', async () => {
    const row = { status: 'none', at: 'x', detail: 'from the GBIF download, of 2026-12-22' };
    const docs: Record<string, D> = { a: page({ key: 'k1', ids: { gbif: 5 }, upstream: { 'gbif.media': { ...row } } }), b: page({ key: 'k2', ids: { gbif: 6 }, upstream: {} }) };
    const f = fixtureFetcher({ 're:taxonKey=5&': { results: [sighting(1, 5)], endOfRecords: true, count: 1 } });
    const c = await fillOpenGbifAll({ files: () => ['a', 'b'], read: (x: string) => docs[x], write: () => {} } as never, f, undefined, undefined, undefined, undefined, new Set(['k1']));
    expect(c).toMatchObject({ asked: 1, filled: 1 });
    expect(docs.b.upstream['gbif.media']).toBeUndefined();
  });
  it('a herbarium\'s scan is not given, and its record says so; a page that holds only one still wants a photograph', async () => {
    const d = page({ ids: { gbif: 5 } }), scan = { ...sighting(1, 5), media: [{ type: 'StillImage', identifier: 'https://oxalis.br.fgov.be/images/BR0/000/1.jpg', license: by, creator: 'Meise Botanic Garden' }] };
    expect(await fillOpenGbif(d as never, fixtureFetcher({ 're:taxonKey=5&': { results: [scan], endOfRecords: true, count: 1 } }))).toEqual({ none: true });
    expect(d.photos).toEqual([]);
    expect(d.upstream['gbif.media'].detail).toBe(OPEN_NONE_LIVING);
    for (const u of ['https://iiif-manifest.oxalis.br.fgov.be/manifest/BR1', 'https://image.bgbm.org/images/herbarium/B/SZ/00/00/24/B_SZ_0000249.jpg']) expect(isSpecimenMedia({ src: 'gbif', url: u }), u).toBe(true);
    expect(isSpecimenMedia({ src: 'gbif', url: 'https://mediahub.bo.berlin/api/File/Original/14c0' })).toBe(false); // Berlin's living plants (guard)
    expect(wantsOpen({ photos: [{ src: 'gbif', url: 'https://oxalis.br.fgov.be/images/BR0/000/1.jpg' }] } as never)).toBe(true);
  });
});
