/**
 * Round 453 (the review of 31 December, 2): a pressed sheet from Wikimedia Commons does not lead a page as a photograph of
 * the plant. /species/aa-weddelliana led with "Aa weddelliana.jpg", a sheet whose source gives only the address of its GBIF
 * record; of the first 28 files the site held with such a source, 27 were preserved specimens and one record was gone.
 * On 4037d2a8 the source said nothing of the kind: FAILED. The museums' own addresses added with it: FAILED.
 */
import { describe, it, expect } from 'vitest';
import { fixtureFetcher } from '$dossier/fetch';
import { citedOccurrence, sourceKind } from '$dossier/photo-kind';
import { citedKind, itemCommonsPhotos } from '$dossier/sources/commons';
import { fillCommonsKindAll } from '$dossier/commons-fill';

const cites = '<a rel="nofollow" class="external free" href="https://www.gbif.org/occurrence/1701346424">https://www.gbif.org/occurrence/1701346424</a>';
const file = 'File:Aa weddelliana.jpg';
const info = (Credit: string) => ({ Categories: { value: 'Aa weddelliana' }, Credit: { value: Credit }, Artist: { value: 'Mandon,G' }, LicenseShortName: { value: 'CC BY 4.0' } });
const commons = (credit: string) => ({ 're:commons\\.wikimedia\\.org.*(categorymembers|titles=)': { query: { pages: { '1': { title: file, imageinfo: [{ url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/Aa_weddelliana.jpg', width: 1200, height: 1952, extmetadata: info(credit) }] } } } } });
const record = (basisOfRecord: string) => ({ 're:/occurrence/1701346424$': { key: 1701346424, basisOfRecord } });

describe('r453b: what a Commons file is, by the GBIF record its source names', () => {
  it('reads the record\'s number from its address, in any language, and nothing else', () => {
    expect(citedOccurrence(cites)).toBe(1701346424);
    expect(citedOccurrence('https://www.gbif.org/fr/occurrence/5')).toBe(5);
    expect(citedOccurrence('https://www.gbif.org/species/5')).toBeNull();
    expect(citedOccurrence('Own work')).toBeNull();
  });
  it('the build leaves a preserved specimen out, keeps an observation, and leaves out one GBIF does not answer for', async () => {
    const ask = async (t: Record<string, unknown>) => (await itemCommonsPhotos(fixtureFetcher({ ...commons(cites), ...t }), undefined, 'Aa weddelliana')).r;
    expect((await ask(record('PRESERVED_SPECIMEN'))).status).toBe('none');
    expect((await ask(record('HUMAN_OBSERVATION'))).status).toBe('ok');
    expect((await ask({})).status).toBe('none');
    expect((await ask({ 're:/occurrence/1701346424$': null })).status).toBe('ok'); // the record is gone: nothing says it is a sheet
  });
  it('one looked at and found living is kept, though its uploader named a sheet', async () => {
    const f = fixtureFetcher({ 're:/occurrence/': { basisOfRecord: 'PRESERVED_SPECIMEN' } });
    expect(await citedKind(f, 2513512371)).toBeNull();
    expect(await citedKind(f, 1701346424)).toBe('a herbarium sheet (by its source)'); // guard
  });
  it('the fill reads the files a list names again, though read before, and hides the sheet', async () => {
    const d = { key: 'k39', ids: { gbif: 1 }, name: { scientific: 'Aa weddelliana' }, upstream: {}, photos: [{ src: 'commons', id: file, url: 'u', thumb: 't', licence: 'by', attribution: 'Mandon,G, CC BY 4.0, Wikimedia Commons', categories: ['Aa weddelliana'], sourceRead: true }] as Array<Record<string, unknown>> };
    const wrote: string[] = [], store = { files: () => ['a'], read: () => d, write: (x: string) => { wrote.push(x); } };
    const f = fixtureFetcher({ ...commons(cites), ...record('PRESERVED_SPECIMEN') });
    expect((await fillCommonsKindAll(store as never, f)).asked).toBe(0);
    const c = await fillCommonsKindAll(store as never, f, null, undefined, new Set([file]));
    expect(c).toMatchObject({ asked: 1, hidden: 1, citedUnread: 0 });
    expect(d.photos[0].kind).toBe('a herbarium sheet (by its source)');
    expect(wrote).toEqual(['a']);
  });
  it('GBIF not answering is counted and the file is asked again', async () => {
    const d = { key: 'k39', ids: {}, name: { scientific: 'Aa weddelliana' }, upstream: {}, photos: [{ src: 'commons', id: file, url: 'u', thumb: 't', licence: 'by', attribution: 'Mandon,G, CC BY 4.0, Wikimedia Commons', categories: [] }] as Array<Record<string, unknown>> };
    const c = await fillCommonsKindAll({ files: () => ['a'], read: () => d, write: () => {} } as never, fixtureFetcher(commons(cites)));
    expect(c.citedUnread).toBe(1);
    expect(d.photos[0].kind).toBeUndefined();
    expect(d.photos[0].sourceRead).toBeUndefined();
  });
});

describe('r453b: the museums\' own addresses', () => {
  it('a herbarium\'s record is a sheet; a living plant\'s source is not (guards)', () => {
    for (const x of ['https://science.mnhn.fr/institution/mnhn/collection/p/item/p00362049', 'https://apps.kew.org/herbcat/getImage.do?imageBarcode=K000729730', 'http://data.nhm.ac.uk/dataset/56e711e6']) expect(sourceKind(x), x).toBe('a herbarium sheet (by its source)');
    // Auckland Museum and Te Papa hold living plants' photographs at the same addresses as their sheets: 16 of 18 looked at were living.
    for (const x of ['Own work', 'http://api.aucklandmuseum.com/id/naturalsciences/object/363851', 'https://collections.tepapa.govt.nz/object/1951292', 'https://www.flickr.com/photos/sarahdepper/3727901097/', 'https://images.ala.org.au/image/details?imageId=50f0', 'https://biocache.ala.org.au/occurrences/d4a198bd', 'Orchid collection of Arne and Bent Larsen', 'https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:298267-2/images']) expect(sourceKind(x), x).toBeNull();
  });
});
