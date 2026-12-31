/**
 * Round 436, part C (an outside review), the search. Proves:
 *
 * 1. "Roses" and "rose" put the genus Rosa above Rosa mollis, called "Rose" and recorded in cultivation 5 times to the 8,349 of Rosa
 *    rugosa: in the box's first row and on the results page (what Enter opens: tests/e2e/r436c-quote.spec.ts, 3). Not so where the species is one growers know ("strawberries"), where
 *    the genus's others are recorded less than 100 times as often ("violets"), where it is of another genus, or where several share the name.
 * 2. A family is offered by its everyday word, by the rule of the genera: "palm" and "palms" are Arecaceae's, and it says how many of its
 *    pages are named so. Not where a genus is offered for the word ("rose"), nor for a word of many families ("daisy"), nor for one that
 *    is a plant group's ("orchids") or any plant's ("grass").
 * 3. "Dragon fruit": the row of the species searched by that name and showing six others says the name that matched; a row that shows it,
 *    and a single word, say nothing more.
 * 4. No source the site reads says "houseplant", so no group is offered for it.
 *
 * On b40a0736: 1 to 3 FAILED (no such rule; "palm" offered no family; the row said nothing of why it came first); 4 passed and holds.
 */
import { describe, it, expect } from 'vitest';
import { render } from 'svelte/server';
import Results from '../../src/routes/search/+page.svelte';
import type { IndexEntry } from '$lib/server/dossiers';
import { gbifPage } from '$core/page-id';
import { prepare, search, searchedName } from '$core/search';
import { prepared } from '$lib/browse/engine';
import { browseTableOf } from '$lib/browse/table';
import { suggest } from '$lib/browse/suggest';
import { everydayLeads, genusFirst, searchedWords } from '$lib/browse/everyday';

let n = 0;
const page = (name: string, family: string, common: string | null, grown: number, o: Partial<IndexEntry> = {}): IndexEntry => {
  n++;
  return { key: gbifPage(9_436_000 + n), gbif: 9_436_000 + n, slug: name.toLowerCase().replace(/ /g, '-'), name, family, origin: ['Alps'], photos: 10, open: 3, climate: 'ok', grown, ...(common ? { common } : {}), ...o } as IndexEntry;
};
const L = ['a', 'b', 'c', 'd', 'e', 'f'];
const IDX: IndexEntry[] = [
  page('Rosa mollis', 'Rosaceae', 'Soft downy-rose', 5, { commons: ['Rose'] }), page('Rosa rugosa', 'Rosaceae', 'Japanese rose', 8349), ...L.map((x, i) => page(`Rosa ${x}ina`, 'Rosaceae', `${x} rose`, 100 + i)),
  page('Adenium obesum', 'Apocynaceae', 'Desert-rose', 17337),
  page('Fragaria ananassa', 'Rosaceae', 'Strawberry', 5720), ...L.map((x, i) => page(`Fragaria ${x}ina`, 'Rosaceae', `${x} strawberry`, 10 + i)),
  page('Viola sororia', 'Violaceae', 'Woolly blue violet', 36, { commons: ['Violet'] }), page('Viola odorata', 'Violaceae', 'Sweet violet', 1076), ...L.map((x, i) => page(`Viola ${x}ina`, 'Violaceae', `${x} violet`, 10 + i)),
  // No genus of palms holds five of the names, so the word is the family's alone. Round 457: grown together as the live index has them, more than the sago palm, which is none.
  ...['Phoenix', 'Sabal', 'Howea', 'Areca', 'Trachycarpus', 'Butia'].flatMap((g) => [page(`${g} una`, 'Arecaceae', `${g} fan palm`, 950), page(`${g} bina`, 'Arecaceae', `${g} feather palm`, 960), page(`${g} trina`, 'Arecaceae', null, 5)]), page('Cycas revoluta', 'Cycadaceae', 'Sago palm', 21059),
  page('Palmatiboea una', 'Orchidaceae', null, 1), page('Palmatiboea bina', 'Orchidaceae', null, 1), // begins with the word
  ...L.flatMap((x, i) => [page(`Bellis ${x}ina`, 'Asteraceae', `${x} daisy`, 9 + i), page(`Senecio ${x}ina`, 'Asteraceae', `${x} ragwort`, 9), page(`Emilia ${x}ina`, 'Asteraceae', `${x} tassel`, 9)]),
  ...L.map((x) => page(`Poa ${x}ina`, 'Poaceae', `${x} meadow-grass`, 3)),
  page('Selenicereus undatus', 'Cactaceae', 'Nightblooming Cactus', 5847, { commons: ['Red pitaya'], spellings: ['dragon fruit'] }), page('Selenicereus ocamponis', 'Cactaceae', null, 76, { commons: ['dragon fruit'] })
];
const whole = prepare(IDX), table = prepared(browseTableOf(IDX));
const rows = (q: string) => suggest(table, q), hits = (q: string) => search(whole, q, 30) as IndexEntry[];
const first = (q: string) => genusFirst(rows(q), hits(q)) && everydayLeads(q, {}, hits(q) as never).length === 1;
const results = (q: string) => render(Results as never, { props: { data: { q, at: 0, browse: rows(q), answer: { hits: hits(q), total: hits(q).length }, units: 'metric', hemiLat: null } } as never }).body.replace(/<!--[\s\S]*?-->/g, '');

describe('r436c 1: the genus before one species', () => {
  it('a rose no one grows gives way to the roses', () => {
    for (const q of ['roses', 'rose']) {
      expect(hits(q)[0].name, q).toBe('Rosa mollis');
      expect(rows(q)[0], q).toMatchObject({ kind: 'genus', label: 'Rosa' });
      expect(first(q), q).toBe(true);
      const html = results(q);
      expect(html.indexOf('/genus/rosa'), q).toBeGreaterThan(0);
      expect(html.indexOf('/genus/rosa'), q).toBeLessThan(html.indexOf('/species/rosa-mollis'));
    }
  });
  it('not a strawberry, a violet, nor a species of another genus', () => {
    for (const q of ['strawberries', 'strawberry', 'violets', 'violet']) { expect(rows(q)[0], q).toMatchObject({ kind: 'genus' }); expect(first(q), q).toBe(false); }
    expect(results('violets').indexOf('/species/viola-sororia')).toBeLessThan(results('violets').indexOf('/genus/viola'));
    const g = [{ kind: 'genus', label: 'Lilium' }], h = (name: string, grown?: number) => ({ name, grown });
    expect(genusFirst(g, [h('Cardiocrinum cordatum', 3), h('Lilium lancifolium', 3624)])).toBe(false);
    expect(genusFirst(g, [h('Lilium minus'), h('Lilium lancifolium', 100)])).toBe(true);
    expect(genusFirst(g, [h('Lilium minus', 2), h('Lilium lancifolium', 199)])).toBe(false);
    expect(genusFirst([], [h('Lilium minus')])).toBe(false);
  });
});

describe('r436c 2: a family by its everyday word', () => {
  it('palm, palms', () => {
    for (const q of ['palm', 'palms']) expect(rows(q)[0], q).toMatchObject({ kind: 'family', label: 'Arecaceae', href: '/family/arecaceae', sub: 'family · 18 species, 12 of them named “… palm”' });
  });
  it('no other word gains one', () => {
    for (const q of ['rose', 'roses', 'strawberries', 'violets', 'daisy', 'daisies', 'orchids', 'cacti', 'grass', 'ferns']) expect(rows(q).filter((r) => r.kind === 'family'), q).toEqual([]);
  });
});

describe('r436c 3, 4: the name that matched, and houseplants', () => {
  it('dragon fruit', () => {
    const [a, b] = hits('dragon fruit');
    expect([a.name, searchedWords('dragon fruit', a as never)]).toEqual(['Selenicereus undatus', 'matched “dragon fruit”']);
    expect(results('dragon fruit').replace(/<[^>]+>/g, '')).toContain('matched “dragon fruit” · Nightblooming Cactus');
    expect(results('dragon fruit').match(/matched “/g)).toHaveLength(1);
    expect(searchedWords('dragon fruit', b as never)).toBe('');
    expect(searchedName('cactus', { name: 'Testia made', photos: 1, spellings: ['Cactus'] } as never)).toBeNull();
  });
  it('houseplants', () => { for (const q of ['houseplants', 'houseplant']) expect(rows(q)).toEqual([]); });
});
