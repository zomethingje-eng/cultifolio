/**
 * Round 277 (UX-4's round 112; docs/REVIEW-ROUND-277.md): what a species page says of its ecoregions, from the climate's
 * tally and the map's names table, under the owner's decisions of 15 December (row 12).
 *
 * 1. The names are the map's, letter for letter, each with the map's biome; the counts sum to the climate's places (the
 *    tally's and the outside's); an id the table lacks is counted, never named.
 * 2. The floor: named only at a tenth of the places and at least two; a single record's place never names one, even on
 *    a page of four places; three named, then "and N more", which opens the rest and the count under the floor.
 * 3. No ecoregion over the floor: "Spread across N ecoregions. None holds a tenth of its places", two sentences.
 * 4. The fact list's row is the first name the section gives, or the spread; never a name under the floor.
 * 5. No row and no line without a tally; the words never say the plant prefers, needs or is adapted to a place.
 * 7. Rock and Ice (the reviewer's reply 4, decided 15 December): never one of the N ecoregions and never a biome; where its
 *    places reach the floor they are said apart, in lower case, "which the map gives no ecoregion"; under it they are
 *    counted with the places outside.
 * 6. The page's server draws the line and the fact list's row as markup (`ecoregionHtml`, `ecoregionRowHtml`), the
 *    line's wrapper included, every word escaped; the fold stands in a div, never a p (a details in a p is closed out of
 *    it by the parser). The glossary words are linked as Term draws them before the page starts. That the page's script
 *    carries none of it is held by the page (r277c) and the first download's ceiling, not by reading its source (r85q:
 *    no new test reads code).
 * 8. The line's day is the day the map was read onto the grid that made the tally, carried in the tally's `map`; a tally
 *    from before it did takes the names table's.
 *
 * On round-276 (7c7ad194): 1 to 6 FAILED (no ecoregion-view.ts, no ecoregion-words.ts, no ecoregions on the page).
 * On 09430165 (the reviewer's list of 15 December): 6's row, its wrapper and its div, and 8 FAILED (the lead a p holding the fold; the names table's day).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ecoregionView, ECO_FLOOR, ECO_NAMED, type EcoregionTable } from '../../src/lib/dossier/ecoregion-view';
import { ecoregionRow, ecoregionRowHtml, ecoregionWords, ecoregionHtml } from '../../src/lib/ui/ref/ecoregion-words';
import { esc } from '../../src/lib/ui/ref/server-markup';
import tableJson from '../../src/lib/dossier/ecoregions.json';

const table = tableJson as unknown as EcoregionTable;
const name = new Map(table.ecoregions.map((e) => [e[0], e[1]]));
const biome = new Map(table.ecoregions.map((e) => [e[0], e[3]]));
const tally = (by: Array<[number, number]>, outside = 0, ice?: number) => ({ by, outside, ...(ice ? { ice } : {}), map: 'RESOLVE Ecoregions 2017, CC BY 4.0' });

describe('r277b 1: names and counts', () => {
  it("names are the map's with the map's biome, and the counts sum to the places", () => {
    const v = ecoregionView(tally([[598, 31], [596, 1], [608, 1]], 4), table)!;
    expect(v.places).toBe(37);
    expect(v.named).toEqual([{ name: name.get(598), biome: biome.get(598), n: 31 }]);
    expect(v.named[0].name).toBe('Atacama desert');
    expect(v.named.reduce((a, e) => a + e.n, 0) + v.under.places + v.outside + v.ice).toBe(v.places);
    expect(v.count).toBe(3);
    expect(v.read).toBe(table.read);
  });
  it('an id the table lacks is counted under the floor, never named', () => {
    const v = ecoregionView(tally([[99999, 10], [598, 10]]), table)!;
    expect(v.named.map((e) => e.name)).toEqual(['Atacama desert']);
    expect(v.under).toEqual({ count: 1, places: 10 });
  });
});

describe('r277b 2: the floor', () => {
  it('a tenth and two places', () => {
    expect(ECO_FLOOR).toEqual({ share: 0.1, places: 2 });
    expect(ECO_NAMED).toBe(3);
    // One place of four is a quarter, but a single record near a border names nothing.
    const v = ecoregionView(tally([[598, 3], [596, 1]]), table)!;
    expect(v.named.map((e) => e.name)).toEqual(['Atacama desert']);
    // Two places of 25 is 8%: under a tenth.
    const w = ecoregionView(tally([[598, 23], [596, 2]]), table)!;
    expect(w.named.map((e) => e.name)).toEqual(['Atacama desert']);
  });
  it('three named, then "and N more", opening the rest and the count under the floor', () => {
    const v = ecoregionView(tally([[598, 30], [596, 25], [608, 20], [796, 15], [1, 1], [2, 1]]), table)!;
    expect(v.named.map((e) => e.n)).toEqual([30, 25, 20, 15]);
    const w = ecoregionWords(v);
    expect(w.lead).toBe('Its wild records fall in 6 ecoregions, counted by the 92 places (cells of the climate grid) that hold a wild record: Atacama desert (30), Chilean Matorral (25), Sechura desert (20),');
    expect(w.more).toBe('and 3 more');
    expect(w.rest).toBe('Mediterranean Acacia-Argania dry woodlands and succulent thickets (15); the other 2 ecoregions hold under a tenth of its places each (2 places in all).');
  });
  it('the fixture page Copiapoa humilis: one named, two under, four outside, its biomes', () => {
    const w = ecoregionWords(ecoregionView(tally([[598, 31], [596, 1], [608, 1]], 4), table)!);
    expect(w.lead).toBe('Its wild records fall in 3 ecoregions, counted by the 37 places (cells of the climate grid) that hold a wild record: Atacama desert (31),');
    expect(w.more).toBe('and 2 more');
    expect(w.rest).toBe('2 ecoregions hold under a tenth of its places each (2 places in all).');
    expect(w.outside).toBe("4 places fall outside the map's ecoregions.");
    expect(w.biome).toBe('Biomes: Deserts & Xeric Shrublands (32), and 1 more.');
    expect(w.source).toBe('RESOLVE Ecoregions 2017, CC BY 4.0; read 2026-12-15.');
  });
});

describe('r277b 3: none over the floor', () => {
  it('two sentences', () => {
    const by: Array<[number, number]> = Array.from({ length: 58 }, (_, i) => [i + 1, 2]);
    const v = ecoregionView(tally(by), table)!;
    expect(v.named).toEqual([]);
    expect(ecoregionWords(v).lead).toBe('Spread across 58 ecoregions. None holds a tenth of its places, counted by the 116 places (cells of the climate grid) that hold a wild record.');
    expect(ecoregionRow(v)).toBe('spread across 58 ecoregions');
  });
});

describe("r277b 4: the fact list's row", () => {
  it('the first name the section gives, then how many others', () => {
    const v = ecoregionView(tally([[598, 31], [596, 1], [608, 1]], 4), table)!;
    expect(ecoregionRow(v)).toBe('Atacama desert and 2 more');
    expect(ecoregionWords(v).lead).toContain(`: ${v.named[0].name} (`);
    expect(ecoregionRow(ecoregionView(tally([[598, 5]]), table)!)).toBe('Atacama desert');
  });
});

describe('r277b 5: nothing without a tally; never about the plant', () => {
  it('no view without a tally or with no places', () => {
    expect(ecoregionView(undefined, table)).toBeNull();
    expect(ecoregionView(null, table)).toBeNull();
    expect(ecoregionView(tally([], 0), table)).toBeNull();
  });
  it('the words say where the records are', () => {
    const src = readFileSync('src/lib/ui/ref/ecoregion-words.ts', 'utf8').replace(/\/\*\*[\s\S]*?\*\//g, '');
    expect(src).not.toMatch(/prefer|needs|adapted|typical of/i);
  });
});

describe("r277b 6: the markup", () => {
  it('the fold, the glossary links, the map line; every word escaped', () => {
    const h = ecoregionHtml(ecoregionWords(ecoregionView(tally([[598, 31], [596, 1], [608, 1]], 4), table)!));
    expect(h).toBe('<div class="eco" id="ecoregions"><div class="ecolead">Its wild records fall in 3 ecoregions, counted by the 37 places (cells of the climate grid) that hold a wild record: Atacama desert (31), <details class="ecomore"><summary>and 2 more.</summary><span class="ecorest"> 2 ecoregions hold under a tenth of its places each (2 places in all).</span></details> 4 places fall outside the map&#39;s ecoregions. <a class="tw" href="/glossary#term-biome">Biomes</a>: Deserts &amp; Xeric Shrublands (32), and 1 more.</div><p class="ecosrc"><a class="tw" href="/glossary#term-ecoregion">Ecoregions</a>: RESOLVE Ecoregions 2017, CC BY 4.0; read 2026-12-15.</p></div>');
    // A details may not stand in a p (a parser closes the p before it): no p holds the fold (the reviewer, 15 December).
    expect(h).not.toMatch(/<p\b[^>]*>(?:(?!<\/p>)[\s\S])*<details/);
    expect(esc('<b a="1">&\'')).toBe('&lt;b a=&quot;1&quot;&gt;&amp;&#39;');
  });
});

describe("r277b 6: the fact list's row", () => {
  it('the row as markup, linking the line, its words escaped', () => {
    expect(ecoregionRowHtml('Atacama desert and 2 more')).toBe('<div id="eco-row"><dt>Ecoregion</dt><dd><a class="hit" href="#ecoregions">Atacama desert and 2 more</a></dd></div>');
    expect(ecoregionRowHtml('A<script>x</script> & "B"')).toContain('>A&lt;script&gt;x&lt;/script&gt; &amp; &quot;B&quot;</a>');
  });
});

describe("r277b 8: the day is the grid's", () => {
  it("the line's day is the one the tally's grid carries; a tally without one takes the names table's", () => {
    const t = { ...tally([[598, 31]]), map: 'RESOLVE Ecoregions 2017, CC BY 4.0; read 2026-12-20' };
    expect(ecoregionView(t, table)!.read).toBe('2026-12-20');
    expect(ecoregionWords(ecoregionView(t, table)!).source).toBe('RESOLVE Ecoregions 2017, CC BY 4.0; read 2026-12-20.');
    expect(ecoregionView({ ...tally([[598, 31]]), map: 'RESOLVE Ecoregions 2017, CC BY 4.0' }, table)!.read).toBe(table.read);
  });
});

describe('r277b 6: a name holding < and & reaches the page escaped', () => {
  it('in the lead, the fold, the biome and the row', () => {
    const odd: EcoregionTable = { source: 'test', read: '2026-12-15', ecoregions: [[1, 'Rock <i>& Ice', 11, 'N/A'], [2, 'A<script>alert(1)</script> & B', 1, 'Moist & <b>wet</b>'], [3, 'C', 1, 'Moist & <b>wet</b>'], [4, 'D', 1, 'Moist & <b>wet</b>'], [5, 'E<f', 1, 'Moist & <b>wet</b>']] };
    const v = ecoregionView(tally([[2, 10], [3, 10], [4, 10], [5, 10]]), odd)!;
    const h = ecoregionHtml(ecoregionWords(v));
    expect(h).not.toMatch(/<script|<b>|<i>|E<f/);
    expect(h).toContain('A&lt;script&gt;alert(1)&lt;/script&gt; &amp; B (10)');
    expect(h).toContain('E&lt;f (10)');
    expect(h).toContain('Moist &amp; &lt;b&gt;wet&lt;/b&gt;');
  });
});

describe('r277b 7: Rock and Ice', () => {
  it('at the floor: said apart in lower case, not an ecoregion, not a biome', () => {
    const v = ecoregionView(tally([[598, 16], [596, 1]], 1, 4), table)!;
    expect(v).toMatchObject({ places: 22, count: 2, ice: 4, outside: 1 });
    expect(v.biomes.map((b) => b.name)).not.toContain('N/A');
    const w = ecoregionWords(v);
    expect(w.lead).toMatch(/^Its wild records fall in 2 ecoregions,/);
    expect(w.ice).toBe('4 places lie on rock and ice, which the map gives no ecoregion.');
    expect(w.outside).toBe("1 place falls outside the map's ecoregions.");
    expect(ecoregionHtml(w)).toContain(' 1 place falls outside the map&#39;s ecoregions. 4 places lie on rock and ice, which the map gives no ecoregion.');
    expect(ecoregionHtml(w)).not.toMatch(/Rock and Ice/);
  });
  it('under the floor: counted with the places outside', () => {
    const v = ecoregionView(tally([[598, 30]], 1, 1), table)!;
    expect(v).toMatchObject({ places: 32, ice: 0, outside: 2 });
    expect(ecoregionWords(v).ice).toBeUndefined();
    expect(ecoregionWords(v).outside).toBe("2 places fall outside the map's ecoregions.");
  });
  it('a page whose places are all on rock and ice', () => {
    const w = ecoregionWords(ecoregionView(tally([], 0, 3), table)!);
    expect(w.lead).toBe("None of its wild records falls in one of the map's ecoregions, counted by the 3 places (cells of the climate grid) that hold a wild record.");
    expect(w.ice).toBe('3 places lie on rock and ice, which the map gives no ecoregion.');
  });
});
