/**
 * Round 442, part D (two outside reviews of 29 December 2026), the search and three small slips. Proves:
 *
 * 1. "Corn": the species called so stand above a genus that only begins with the letters (Cornus); a genus named so, spelt so, or a place
 *    spelt so keeps its place above.
 * 2. "Orange": a genus whose names are "mock-orange" is not offered for the word.
 * 3. "Geranium": the genus typed first, and under it the genus growers call so, where it is grown as often or more.
 * 4. An older genus typed alone: each row's older name is the one with the plant's own epithet, whatever its ending.
 * 5. The one genus the plants of an older genus are in now is a row of its own.
 * 6. A small country that is one region is named once, and the fern group is ferns.
 *
 * On 5c912c67: 1 to 6 FAILED (Cornus first; Philadelphus offered; no Pelargonium; "Notocactus araneolarius"; no such row;
 * "Seychelles, Seychelles"; "ferns and mosses").
 */
import { describe, it, expect } from 'vitest';
import type { IndexEntry } from '$lib/server/dossiers';
import { gbifPage } from '$core/page-id';
import { prepared } from '$lib/browse/engine';
import { browseTableOf } from '$lib/browse/table';
import { suggest } from '$lib/browse/suggest';
import { speciesFirst } from '$lib/browse/everyday';
import { olderGenusRow, olderNameOf } from '$lib/ui/ref/searched';
import { placeShown } from '$core/kew-words';
import { ARCH } from '$core/arch';

let n = 0;
const page = (name: string, family: string, common: string | null, grown: number, o: Partial<IndexEntry> = {}): IndexEntry => {
  n++;
  return { key: gbifPage(9_442_000 + n), gbif: 9_442_000 + n, slug: name.toLowerCase().replace(/ /g, '-'), name, family, origin: ['Alps'], photos: 10, open: 3, climate: 'ok', grown, ...(common ? { common } : {}), ...o } as IndexEntry;
};
const L = ['a', 'b', 'c', 'd', 'e', 'f'];
const table = prepared(browseTableOf([
  page('Zea mays', 'Poaceae', 'Maize', 12573, { commons: ['Corn'] }), ...L.map((x) => page(`Cornus ${x}ina`, 'Cornaceae', `${x} dogwood`, 900)),
  page('Citrus aurantium', 'Rutaceae', 'Bitter orange', 18872), ...L.map((x) => page(`Philadelphus ${x}ina`, 'Hydrangeaceae', `${x} mock-orange`, 9000)),
  ...L.flatMap((x, i) => [page(`Geranium ${x}ina`, 'Geraniaceae', i < 5 ? `${x} geranium` : `${x} crane's-bill`, 600), page(`Pelargonium ${x}ina`, 'Geraniaceae', `${x} geranium`, 2700), page(`Crocus ${x}ina`, 'Iridaceae', `${x} crocus`, 1000), page(`Colchicum ${x}ina`, 'Colchicaceae', `${x} crocus`, 100)])
]));
const rows = (q: string) => suggest(table, q);

describe('r442d: search', () => {
  it('1: corn is maize before Cornus', () => {
    const maize = [{ common: 'Maize', commons: ['Corn', 'Indian corn'] }], b = rows('corn');
    expect(b[0]?.label).toBe('Cornus');
    expect(speciesFirst('corn', b, maize)).toBe(true);
    expect(speciesFirst('cor', rows('cor'), maize)).toBe(false);
    expect(speciesFirst('corn', [], maize)).toBe(false);
    expect(speciesFirst('cornus', rows('cornus'), [{ common: 'Cornus', commons: [] }])).toBe(false); // the genus itself
    expect(speciesFirst('rose', [{ kind: 'genus', label: 'Rosa', sub: 'genus · Rosaceae · 163 species, 69 of them named “… rose”' }], [{ common: 'Rose' }])).toBe(false);
    expect(speciesFirst('orange', [{ kind: 'region', label: 'Orange Free State', sub: 'TDWG region OFS' }], [{ common: 'Bitter orange' }])).toBe(true);
    expect(speciesFirst('orange', [{ kind: 'region', label: 'Orange Free State', sub: '' }], [{ common: 'Sweet mock orange' }])).toBe(false);
    expect(speciesFirst('tibet', [{ kind: 'region', label: 'Tibet', sub: '' }], [{ common: 'Tibet' }])).toBe(false);
  });
  it('2: a mock orange is not an orange', () => expect(rows('orange').map((r) => r.label)).not.toContain('Philadelphus'));
  it('3: geranium offers Pelargonium second; crocus no Colchicum', () => {
    expect(rows('geranium').map((r) => r.label).slice(0, 2)).toEqual(['Geranium', 'Pelargonium']);
    expect(rows('geraniums').map((r) => r.label).slice(0, 2)).toEqual(['Geranium', 'Pelargonium']);
    expect(rows('geranium')[1].sub).toContain('6 of them named “… geranium”');
    expect(rows('crocus').map((r) => r.label)).not.toContain('Colchicum');
  });
  it('4: the older name with the plant\'s own epithet', () => {
    const p = { name: 'Parodia ottonis', syn: ['Cactus ottonis'], kew: ['Notocactus araneolarius', 'Notocactus ottonis var. tortuosus', 'Notocactus ottonis'] };
    expect(olderNameOf('notocactus', p as never)).toBe('Notocactus ottonis');
    expect(olderNameOf('zygocactus', { name: 'Schlumbergera truncata', kew: ['Zygocactus altensteinii', 'Zygocactus truncatus'] } as never)).toBe('Zygocactus truncatus');
    expect(olderNameOf('zygocactus', { name: 'Schlumbergera orssichiana', kew: ['Zygocactus altensteinii'] } as never)).toBe('Zygocactus altensteinii');
  });
  it('5: the genus they are in now is a row', () => {
    const p = (e: string) => ({ name: `Parodia ${e}`, kew: [`Notocactus ${e}`] }), e = { name: 'Eriosyce una', kew: ['Notocactus una'] };
    expect(olderGenusRow('notocactus', [p('ottonis'), p('scopa')] as never)).toMatchObject({ label: 'Parodia', href: '/genus/parodia' });
    expect(olderGenusRow('notocactus', [p('ottonis'), e] as never)).toBeNull();
    expect(olderGenusRow('parodia', [p('ottonis'), p('scopa')] as never)).toBeNull();
  });
  it('6: one name once, and ferns', () => {
    expect(placeShown('Pointe La Rue, Seychelles', [{ code: 'SEY', name: 'Seychelles' }])).toBe('Seychelles');
    expect(ARCH.moist).toMatchObject({ lab: 'Fern', many: 'ferns' });
  });
});
