/**
 * Round 457 (an outside review), the search's leads. Proves:
 *
 * 1. "Orange": a genus is offered for an everyday word only where its species with that word are recorded in cultivation at least half as
 *    often as the one most recorded species with it, so the bitter orange's word is not Strychnos's; Rosa for "rose" stays.
 * 2. "Slipper orchid": Paphiopedilum, Cypripedium and Phragmipedium are offered, above the one species headed so.
 * 3. "Sophronitis": the plants with older names in the genus say where they are now, though two others have the word for an epithet.
 * 4. "Irises": a species with no photograph does not lead those of its genus that have one and are more recorded.
 *
 * On 8e20cde1: 1 to 4 FAILED (Strychnos first; no genus at all; null; no `picturedFirst`, and Iris × fulvala first).
 */
import { describe, it, expect } from 'vitest';
import type { IndexEntry } from '$lib/server/dossiers';
import { gbifPage } from '$core/page-id';
import { prepared } from '$lib/browse/engine';
import { browseTableOf } from '$lib/browse/table';
import { suggest } from '$lib/browse/suggest';
import * as everyday from '$lib/browse/everyday';
import { olderGenusNote, olderGenusOf, olderGenusRow } from '$lib/ui/ref/searched';

let n = 0;
const page = (name: string, family: string, common: string | null, grown: number): IndexEntry => {
  n++;
  return { key: gbifPage(9_457_000 + n), gbif: 9_457_000 + n, slug: name.toLowerCase().replace(/ /g, '-'), name, family, origin: ['Alps'], photos: 10, open: 3, climate: 'ok', grown, ...(common ? { common } : {}) } as IndexEntry;
};
const L = ['a', 'b', 'c', 'd', 'e', 'f'];
const table = prepared(browseTableOf([
  page('Citrus aurantium', 'Rutaceae', 'Bitter orange', 18872), ...L.map((x) => page(`Citrus ${x}ina`, 'Rutaceae', `${x} lime`, 10)),
  ...L.map((x) => page(`Strychnos ${x}ina`, 'Loganiaceae', `${x} orange`, 8)), page('Strychnos nuda', 'Loganiaceae', null, 1),
  ...L.map((x) => page(`Rosa ${x}ina`, 'Rosaceae', `${x} rose`, 1500)), page('Adenium obesum', 'Apocynaceae', 'Desert-rose', 17337),
  page('Cryptostylis ovata', 'Orchidaceae', 'Slipper Orchid', 2), page('Cryptostylis una', 'Orchidaceae', null, 2),
  ...['Paphiopedilum', 'Cypripedium', 'Phragmipedium'].flatMap((g) => L.slice(0, 3).map((x) => page(`${g} ${x}ina`, 'Orchidaceae', `${x} ${g}`, 5)))
]));
const labels = (q: string) => suggest(table, q).map((r) => r.label);

describe('r457b: search', () => {
  it('1: a word is a genus\'s only where it is grown as the word\'s plants are', () => {
    expect(labels('orange')).not.toContain('Strychnos');
    expect(labels('oranges')).not.toContain('Loganiaceae');
    expect(labels('rose')[0]).toBe('Rosa'); // 9,000 to 17,337
  });
  it('2: the slipper orchids are three genera, above the one species headed so', () => {
    for (const q of ['slipper orchid', 'Slipper orchids', "lady's slipper orchid", 'lady’s slipper orchids']) expect(labels(q), q).toEqual(['Paphiopedilum', 'Cypripedium', 'Phragmipedium']);
    const rows = suggest(table, 'slipper orchid');
    expect(rows[0].sub).toBe('genus · Orchidaceae · slipper orchids · 3 species');
    expect(everyday.genusFirst(rows, [{ name: 'Cryptostylis ovata', grown: 2 }])).toBe(true);
    expect(labels('orchid')).not.toContain('Paphiopedilum');
  });
  it('3: an older genus says where its plants are, whatever else has the word for an epithet', () => {
    const c = (e: string) => ({ key: 'k1', name: `Cattleya ${e}`, syn: [`Sophronitis ${e}`] }), epi = (g: string) => ({ key: 'k2', name: `${g} sophronitis`, syn: ['Aucellia sophronitis'] });
    const all = [epi('Epidendrum'), epi('Maxillaria'), c('acuensis'), c('alaorii')] as never;
    expect(olderGenusNote('sophronitis', all)).toBe('2 of these plants have older names in Sophronitis; Kew places them in Cattleya.');
    expect(olderGenusNote('sophronitis', [epi('Epidendrum'), c('acuensis')] as never)).toBe('One of these plants has an older name in Sophronitis; Kew places it in Cattleya.');
    expect(olderGenusRow('sophronitis', all)).toMatchObject({ label: 'Cattleya', href: '/genus/cattleya' });
    expect(olderGenusOf('sophronitis', [epi('Epidendrum')] as never)).toBeNull();
    expect(olderGenusOf('sophronitis', [c('acuensis'), { name: 'Rosa una', common: 'Sophronitis rose' }] as never)).toBeNull(); // found by another name: nothing is said of the genus
    expect(olderGenusNote('sophronitis', [c('acuensis'), c('alaorii')] as never)).toBe('These plants have older names in Sophronitis; Kew places them in Cattleya.');
  });
  it('4: irises begin with one that is pictured', () => {
    const genus = [{ kind: 'genus', label: 'Iris' }], bare = { name: 'Iris × fulvala', photos: 0, grown: 3 }, a = { name: 'Iris × germanica', photos: 90, grown: 9664 }, b = { name: 'Iris pallida', photos: 108, grown: 1662 }, other = { name: 'Dietes grandiflora', photos: 9, grown: 8632 };
    const names = (h: Array<{ name: string }>) => h.map((x) => x.name);
    expect(names(everyday.picturedFirst(genus, [bare, a, b, other]))).toEqual([a.name, b.name, bare.name, other.name]);
    expect(names(everyday.picturedFirst(genus, [{ ...bare, photos: 2 }, a, b]))[0]).toBe(bare.name);
    expect(names(everyday.picturedFirst([], [bare, a, b]))[0]).toBe(bare.name); // no genus's row over them
  });
});
