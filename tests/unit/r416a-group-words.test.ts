/**
 * Round 416 (docs/REVIEW-ROUND-416.md; the reviewer's reply 113 and the owner's yes to both its parts): the care group, by the
 * list where Kew's words agree and by Kew's words where the list has none. Kew's words below are its file's of 2026-06-04.
 *
 * 1. A genus listed as tropical foliage keeps no species Kew calls a tuber or a succulent; the gingers stay ("rhizomatous").
 * 2. A temperate listing holds no epiphyte (the Himalayan rhododendrons), and such a page is in no group.
 * 3. Kew's words name a group where the listing fails or there is none: succulent; an epiphytic orchid; a bulb, tuber or caudex
 *    for a listed genus or family alone. The genera under `none` stay in no group.
 * 4. The page says where the group came from.
 *
 * On ff9dfc43: 1, 2, 3 and 4 FAIL (Peperomia jalcaensis "a tropical foliage plant"; Pachypodium, Beaucarnea and Prosthechea in none).
 */
import { describe, it, expect } from 'vitest';
import { archFor } from '$core/arch';
import { groupLine } from '$lib/ui/ref/head';

const of = (name: string, family: string, lifeform: string, climate = '') => { const g = archFor(name, family, { lifeform, climate }); return g ? `${g.arch.key} by ${g.tier}` : 'none'; };

describe('r416a', () => {
  it('1: a tropical listing gives way to a tuber or a succulent, not to a rhizome', () => {
    expect(of('Peperomia jalcaensis', 'Piperaceae', 'tuberous geophyte', 'wet tropical')).toBe('geophyte by kew');
    expect(of('Peperomia congona', 'Piperaceae', 'succulent subshrub', 'wet tropical')).toBe('arid by kew');
    expect(of('Peperomia obtusifolia', 'Piperaceae', 'epiphyte', 'wet tropical')).toBe('tropical by genus');
    expect(of('Zingiber officinale', 'Zingiberaceae', 'rhizomatous geophyte', 'wet tropical')).toBe('tropical by genus');
    expect(of('Heliconia bihai', 'Heliconiaceae', 'rhizomatous geophyte', 'wet tropical')).toBe('tropical by genus');
    expect(of('Euphorbia leuconeura', 'Euphorbiaceae', 'semisucculent subshrub or shrub', 'wet tropical')).toBe('tropical by species');
  });
  it('2: a temperate listing holds no epiphyte', () => {
    expect(of('Rhododendron maddenii', 'Ericaceae', 'hemiepiphytic shrub', 'temperate')).toBe('none');
    expect(of('Rhododendron ponticum', 'Ericaceae', 'shrub or tree', 'temperate')).toBe('temperate by genus');
  });
  it('3: the three groups Kew\'s words name, and no more', () => {
    expect(of('Pachypodium bispinosum', 'Apocynaceae', 'tuberous subshrub', 'subtropical')).toBe('geophyte by kew');
    expect(of('Beaucarnea recurvata', 'Asparagaceae', 'caudex tree', 'seasonally dry tropical')).toBe('geophyte by kew');
    expect(of('Pseudolithos migiurtinus', 'Apocynaceae', 'succulent subshrub', 'desert or dry shrubland')).toBe('arid by kew');
    expect(of('Prosthechea cochleata', 'Orchidaceae', 'pseudobulbous epiphyte', 'wet tropical')).toBe('orchid by kew');
    expect(of('Prosthechea cochleata', 'Orchidaceae', 'pseudobulbous geophyte', 'wet tropical')).toBe('none');
    expect(of('Aconitum napellus', 'Ranunculaceae', 'tuberous geophyte', 'temperate')).toBe('none');
    expect(of('Paphiopedilum callosum', 'Orchidaceae', 'epiphyte', 'wet tropical')).toBe('none');
    expect(of('Pachypodium lamerei', 'Apocynaceae', '')).toBe('none');
  });
  it('4: the page says whose word it is', () => {
    const g = archFor('Peperomia jalcaensis', 'Piperaceae', { lifeform: 'tuberous geophyte', climate: 'wet tropical' })!;
    expect(g.why).toBe('by Kew\'s own description of it, “tuberous geophyte”');
    expect(groupLine(g)).toBe('a bulb, tuber or caudex, by Kew\'s description');
  });
});
