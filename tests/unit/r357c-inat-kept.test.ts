/**
 * Round 357, part 3: a page read again from an images' download that was asked without iNaturalist's dataset keeps the
 * iNaturalist photographs it has through GBIF's search.
 *
 * On 3b474f77 (the file's set replaced every GBIF photograph; gbifPhotosFromFile did not exist): 1 and 3 FAILED. In the
 * trial of 500 pages 39 were left with no photograph at all.
 */
import { describe, expect, it } from 'vitest';
import { gbifPhotosFromFile } from '$dossier/build';
type P = Parameters<typeof gbifPhotosFromFile>[0][number];
const p = (src: string, id: string, url: string) => ({ src, id, url, thumb: url, licence: 'by', attribution: 'A, CC BY' }) as unknown as P;
const inat = (n: number) => p('gbif', `g${n}`, `https://inaturalist-open-data.s3.amazonaws.com/photos/${n}/original.jpg`);
const own = p('inat', 'i1', 'https://inaturalist-open-data.s3.amazonaws.com/photos/900/original.jpg'), commons = p('commons', 'c1', 'https://upload.wikimedia.org/c.jpg');
const sheet = (n: number) => p('gbif', `s${n}`, `https://herbarium.example.org/${n}.jpg`);
const ids = (x: P[]) => x.map((y) => y.id);

describe('r357c: the images\' download and iNaturalist', () => {
  it('1: asked without iNaturalist, it takes none of the page\'s iNaturalist photographs, and replaces the rest of GBIF\'s', () => {
    expect(ids(gbifPhotosFromFile([own, commons, inat(1), sheet(1)], [sheet(2)], false))).toEqual(['i1', 'c1', 'g1', 's2']);
    expect(ids(gbifPhotosFromFile([inat(1), inat(2)], [], false))).toEqual(['g1', 'g2']);
  });
  it('2: asked with iNaturalist, the file\'s set is GBIF\'s whole set, an empty one too', () => {
    expect(ids(gbifPhotosFromFile([own, inat(1), sheet(1)], [sheet(2)], true))).toEqual(['i1', 's2']);
    expect(ids(gbifPhotosFromFile([own, inat(1)], [], true))).toEqual(['i1']);
  });
  it('3: 24 of GBIF\'s in all, the kept ones first', () => {
    const got = gbifPhotosFromFile(Array.from({ length: 20 }, (_, i) => inat(i)), Array.from({ length: 24 }, (_, i) => sheet(i)), false);
    expect(got).toHaveLength(24);
    expect(ids(got).slice(18, 22)).toEqual(['g18', 'g19', 's0', 's1']);
  });
});
