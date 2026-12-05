/**
 * r201a: where growers write, one line of links chosen by rule (round 201; the review hand-off's 81, decision 10).
 *
 * 1. Each site is picked by a fixed rule on what the page holds: a bulb by Kew's life form, southern Africa by the native
 *    range, a temperate tree or shrub by Kew's words, an orchid or a carnivorous family by Kew's family. A cactus is
 *    linked to no orchid, bulb or carnivore site; a southern African bulb to both its sites.
 * 2. Each link is a search of that site for the name, as checked: the name in the query, spaces as `+`, on the site's own
 *    host, over https, every entry with its example and the day it was checked.
 * 3. /about/how names every site in the table and the rule that picks it.
 *
 * On 8ad255b + d13bcc2: FAILED, each (no src/lib/ui/ref/growers-sites.ts; the species page linked none of these sites).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { GROWERS_SITES, growersSites, siteSearch } from '$lib/ui/ref/growers-sites';

const ids = (p: Parameters<typeof growersSites>[0], name = 'X y') => growersSites(p, name).map((s) => s.id);

describe('1. picked by rule', () => {
  it('a cactus, an orchid, a carnivore, a southern African bulb, a temperate tree, a tropical tree', () => {
    expect(ids({ family: 'Cactaceae', lifeform: 'succulent subshrub', climate: 'desert or dry shrubland', native: [{ code: 'CLN' }] })).toEqual([]);
    expect(ids({ family: 'Orchidaceae', lifeform: 'epiphyte', climate: 'wet tropical', native: [{ code: 'BZE' }] })).toEqual(['aos']);
    expect(ids({ family: 'Droseraceae', lifeform: 'perennial', climate: 'subtropical', native: [{ code: 'AUS' }] })).toEqual(['icps']);
    expect(ids({ family: 'Amaryllidaceae', lifeform: 'bulbous geophyte', climate: 'subtropical', native: [{ code: 'CPP' }] })).toEqual(['pbs', 'pza']);
    expect(ids({ family: 'Sapindaceae', lifeform: 'tree', climate: 'temperate', native: [{ code: 'CHC' }] })).toEqual(['tso']);
    expect(ids({ family: 'Cupressaceae', lifeform: 'tree', climate: 'subtropical', native: [{ code: 'MXC' }] })).toEqual([]);
    expect(ids({ family: 'Welwitschiaceae', native: [{ code: 'NAM' }, { code: 'ANG' }] })).toEqual(['pza']);
    expect(ids({ family: 'Euphorbiaceae', lifeform: 'succulent shrub', climate: 'temperate' })).toEqual([]); // a succulent shrub is not Trees and Shrubs Online's
    expect(ids({ family: 'Orchidaceae', lifeform: 'pseudobulbous epiphyte' })).toEqual(['aos']); // a pseudobulb is not a bulb
  });
  it('nothing known, nothing picked', () => {
    expect(ids({})).toEqual([]);
  });
});

describe('2. searches, as checked', () => {
  it('the name in the query, spaces as +, the site\'s own host over https, an example and a day', () => {
    for (const s of GROWERS_SITES) {
      const u = new URL(siteSearch(s, 'Haemanthus coccineus'));
      expect(u.protocol).toBe('https:');
      expect(new URL(s.search.replace('$1', 'x')).host).toBe(u.host);
      expect(u.search).toContain('Haemanthus+coccineus');
      expect(s.example).toMatch(/^[A-Z][a-z]+ [a-z-]+$/);
      expect(s.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(s.who.length).toBeGreaterThan(5);
    }
    expect(siteSearch(GROWERS_SITES[0], 'Narcissus × medioluteus')).toContain('Narcissus+%C3%97+medioluteus');
    expect(new Set(GROWERS_SITES.map((s) => s.id)).size).toBe(GROWERS_SITES.length);
  });
});

describe('3. /about/how names them', () => {
  it('every site and its rule', () => {
    const how = readFileSync(new URL('../../src/routes/about/how/+page.svelte', import.meta.url), 'utf8').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
    expect(how).toContain('"Where growers write about this species" links searches of other sites for the name');
    for (const w of ["The Pacific Bulb Society's wiki is linked where Kew describes a bulb, corm, tuber or geophyte", 'PlantZAfrica where the native range includes southern Africa', 'Trees and Shrubs Online for a temperate tree or shrub', 'the American Orchid Society for an orchid', 'the International Carnivorous Plant Society for its eight families']) expect(how).toContain(w);
    expect(how).toContain('A group none of them covers, cacti and other succulents for now, has no line.');
  });
});
