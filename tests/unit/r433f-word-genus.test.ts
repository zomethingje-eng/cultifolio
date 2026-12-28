/**
 * Round 433 (docs/REVIEW-ROUND-433.md; an outside review): "roses" gave Rosa mollis, then a desert rose, a Lenten rose and a moss rose,
 * before any other rose. One everyday word that is a genus's own word now puts that genus's most recorded species in cultivation next.
 *
 * 1. "rose" and "roses", from the whole index and from the key files the Worker reads: the first hit as before, then the genus's most
 *    recorded, no more than five and none a plant ten times as recorded would give way to, then the others as they stood; no hit is lost
 *    or given twice.
 * 2. Two genera of one word stand together ("primrose").
 * 3. A plant whose own name is the word and nothing more keeps its place over them (Crocus sativus, "Saffron", and the Colchicums).
 * 4. Not so: a genus that holds the word for a small part of it ("lily" where most lilies are of other genera), one no grower knows the
 *    word by beside another ("box"), a word for a part of a plant ("weed"), a genus typed by its own name, a query of two words.
 *
 * On b2741a37: 1 and 2 FAILED (the desert rose second; the statice second), 3 and 4 passed and hold.
 */
import { describe, it, expect } from 'vitest';
import { prepare, search, type Searchable } from '$core/search';
import { buildSearchFiles, searchFromFiles, type SearchReader, type Blocks, type Dir, type Answers, type Tables } from '$core/search-files';
import { md5 } from '$dossier/md5';

type E = Searchable & { key: string; slug: string };
let k = 0;
const e = (name: string, common: string, grown: number, x: Partial<E> = {}): E => ({ key: `k${++k}`, slug: name.toLowerCase().replace(/ /g, '-'), name, common, photos: 10, grown, ...x });
const index: E[] = [
  e('Rosa mollis', 'Soft downy-rose', 5, { commons: ['Rose'] }),
  e('Adenium obesum', 'Desert-rose', 17337), e('Helleborus orientalis', 'Lenten-rose', 9287), e('Portulaca grandiflora', 'Moss-rose', 8952),
  e('Rosa rugosa', 'Japanese rose', 8349), e('Rosa canina', 'Dog rose', 2100), e('Rosa glauca', 'Red-leaved rose', 2000), e('Rosa gallica', 'French rose', 900), e('Rosa carolina', 'Pasture rose', 800), e('Rosa arvensis', 'Field rose', 70),
  e('Elaeodendron croceum', 'Saffron', 365), e('Crocus sativus', 'Saffron crocus', 359, { commons: ['Saffron'] }), ...['a', 'b', 'c', 'd', 'e'].map((n, i) => e(`Colchicum ${n}um`, `${n} meadow-saffron`, 900 - i)),
  e('Primula vulgaris', 'English primrose', 4657, { commons: ['Primrose'] }), ...['one', 'two', 'three', 'four', 'five'].flatMap((n, i) => [e(`Primula ${n}a`, `${n} primrose`, 460 - i), e(`Oenothera ${n}a`, `${n} evening-primrose`, 1900 - i)]), e('Limonium sinuatum', 'Primrose statice', 5000),
  ...['a', 'b', 'c', 'd', 'e', 'f'].flatMap((n, i) => [e(`Lilium ${n}um`, `${n} lily`, 900 - i), e(`Crinum ${n}um`, `${n} swamp lily`, i ? 50 + i : 2000), e(`Hymenocallis ${n}a`, `${n} spider lily`, 40 + i), e(`Zephyranthes ${n}a`, `${n} rain lily`, 30 + i), e(`Eucalyptus ${n}ii`, `${n} box`, 100 + i), e(`Asclepias ${n}a`, `${n} butterfly weed`, 300 + i)]), e('Buxus sempervirens', 'Common box', 4000), e('Buxus microphylla', 'Japanese box', 1500), e('Eucalyptus polya', 'Red box', 1000)
];
const whole = prepare(index), built = buildSearchFiles(index, whole, md5);
const blocks = JSON.parse(built.named.get('search/blocks.json')!) as Blocks, text = (h: string) => built.stored.get(h)!;
const files: SearchReader<E> = {
  dirs: [...built.named.keys()].filter((n) => /^search\/\d+\.json$/.test(n)).length,
  dir: async (n) => JSON.parse(built.named.get(`search/${n}.json`)!) as Dir,
  node: async (h) => text(h),
  answers: async (h) => JSON.parse(text(h)) as Answers,
  genera: async () => new Set(JSON.parse(built.named.get('search/genera.json')!) as string[]),
  tables: async () => JSON.parse(built.named.get('search/tables.json')!) as Tables,
  photos: async (b) => JSON.parse(text(blocks.photos[b])) as number[],
  grown: async (b) => (blocks.grown?.[b] ? (JSON.parse(text(blocks.grown[b])) as number[]) : null),
  show: async (b) => JSON.parse(text(blocks.show[b])) as E[]
};
const both = async (q: string): Promise<string[]> => {
  const a = search(whole, q, 100).map((h) => h.name), f = await searchFromFiles(files, q, 100);
  expect('hits' in f && f.hits.map((h) => h.name), `the key files, "${q}"`).toEqual(a);
  expect(new Set(a).size).toBe(a.length);
  return a;
};
const ROSES = ['Rosa rugosa', 'Rosa canina', 'Rosa glauca']; // the rest are recorded less than a tenth as often as the desert rose

describe('r433f', () => {
  it('1: a rose is followed by roses, from the index and from the key files', async () => {
    for (const q of ['rose', 'roses']) {
      const a = await both(q);
      expect(a.slice(0, 5), q).toEqual(['Rosa mollis', ...ROSES, 'Adenium obesum']);
      expect(a).toEqual(expect.arrayContaining(['Rosa arvensis', 'Helleborus orientalis', 'Portulaca grandiflora']));
    }
  });
  it('2: two genera of one word', async () => {
    const a = (await both('primrose')).slice(0, 6);
    expect(new Set(a.map((n) => n.split(' ')[0]))).toEqual(new Set(['Primula', 'Oenothera']));
  });
  it('3: the plant named by the word alone', async () => {
    expect((await both('saffron')).slice(0, 3)).toEqual(['Elaeodendron croceum', 'Crocus sativus', 'Colchicum aum']);
  });
  it('4: where the word is not the genus\'s, the order is as it was', async () => {
    expect((await both('lily')).slice(0, 3).map((n) => n.split(' ')[0])).toEqual(['Crinum', 'Lilium', 'Lilium']); // by how grown they are, as before
    expect((await both('box')).slice(0, 3)).toEqual(['Buxus sempervirens', 'Buxus microphylla', 'Eucalyptus polya']); // the first hit's own genus is not passed
    await both('weed'); await both('rosa'); await both('dog rose');
    expect((await both('dog rose'))[0]).toBe('Rosa canina');
  });
});
