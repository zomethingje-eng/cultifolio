/**
 * r446a (round 446, docs/REVIEW-ROUND-446.md; the reviewer, reading round 445 live).
 *
 * 1. The words on which spots the climate rests on are one function's, which the line under the map takes too: every case,
 *    and never "placed to within 10 km" alone where another reason holds.
 * 2. A page the second species list took for GRIN's use of a synonym reads that use, with the synonym's name before it; a page
 *    the list did not take so keeps "not matched", and a page with facts under its own name keeps those alone.
 * 3. The planted-plants note reads the food in such an entry, and no other sentence in it.
 *
 * 4. What GRIN records is that name, and never "it" or "this plant": in the uses, the note and the record's line, with what Kew counts
 *    the name as, the species or a variety of it.
 *
 * On 2bbfb3f0: every test here FAILED but "a use under its own name is read alone", which holds the rule kept (`restsOn` was the "How
 * we know" line's alone, and the loader took no such name).
 */
import { describe, it, expect } from 'vitest';
import { kewAllOf } from '../../scripts/lists/list-lib';
import { kewCountsAs, listedByGrin, loadRows, type PageEntry } from '../../scripts/lists/loader';
import { LIST_READERS } from '../../scripts/lists/descriptions';
import { LIST_CARDS } from '../../src/lib/dossier/list-cards';
import { render } from 'svelte/server';
import Provenance from '../../src/lib/ui/Provenance.svelte';
import { foodNote, FOOD_NOTE, grinUnder } from '../../src/lib/dossier/food-note';
import type { ListShown } from '../../src/lib/dossier/lists';
import { restsOn } from '../../src/lib/ui/ref/sourcing';

describe('r446a 1: the words under the map', () => {
  const of = (records: number, all: number, nVague: number | undefined, climate: object = {}) => restsOn({ climate: { records, ...climate }, occurrences: { nVague } } as never, all);
  it('each reason', () => {
    expect(of(62, 188, 126)).toBe('the climate rests on the 62 placed to within 10\u00a0km');
    expect(of(9, 9, 0)).toBe('the climate rests on the 9 placed to within 10\u00a0km');
    expect(of(340, 1337, 991)).toBe('the climate rests on 340: those placed to within 10\u00a0km, but for any in cells with no land');
    expect(of(44, 275, 202, { hemispheres: { north: 1, south: 2 } })).toBe('the climate rests on 44: those placed to within 10\u00a0km, but for any across the equator or in cells with no land');
    expect(of(5, 19, 17, { coarse: { km: 30 } })).toBe('the climate rests on the 5 placed only to within 30\u00a0km, as too few are placed closer');
  });
});

const HEAD = 'plant_name_id|ipni_id|taxon_rank|taxon_status|family|genus_hybrid|genus|species_hybrid|species|infraspecific_rank|infraspecies|parenthetical_author|primary_author|publication_author|place_of_publication|volume_and_page|first_published|nomenclatural_remarks|geographic_area|lifeform_description|climate_description|taxon_name|taxon_authors|accepted_plant_name_id|basionym_plant_name_id|replaced_synonym_author|homotypic_synonym|parent_plant_name_id|powo_id|hybrid_formula|reviewed';
const row = (id: string, status: string, name: string, authors: string, acc: string) => [id, '', 'Species', status, 'Pinaceae', '', name.split(' ')[0], '', '', '', '', '', '', '', '', '', '', '', '', '', '', name, authors, acc, '', '', '', '', `${id}-1`, '', ''].join('|');
const kew = kewAllOf([HEAD, row('1', 'Accepted', 'Larix prima', 'L.', '1'), row('2', 'Synonym', 'Larix altera', 'Mill.', '1'), row('3', 'Accepted', 'Picea prima', 'L.', '3'), row('4', 'Synonym', 'Picea altera', 'Mill.', '3')]);
const index: PageEntry[] = [{ key: 'k1', name: 'Larix prima' }, { key: 'k3', name: 'Picea prima' }];
const d = { card: LIST_CARDS.find((c) => c.id === 'grin-uses')!, reader: LIST_READERS.find((r) => r.id === 'grin-uses')! };
const rows = [{ name: 'Larix altera', author: 'Mill.', fact: 'Human food: oil/fat' }, { name: 'Larix altera', author: 'Mill.', fact: 'Medicines: folklore' }, { name: 'Picea altera', author: 'Mill.', fact: 'Human food: fruit' }];
const SAID = 'under Larix altera, which Kew counts as this species: human food (oil/fat); medicines (folklore)';

describe('r446a 2: a use recorded under a synonym', () => {
  it('the pages the list took for it are read from their reasons', () => {
    const l = (id: string, why: string) => `${id}\tX y\tL.\tPinaceae\t${why}\t55`;
    expect([...listedByGrin(['# reason: "; GRIN <day>" after it', l('1', 'open 5 of 2026-09-27, counts of 2026-11-22, as 7 X y; GRIN 2026-12-13; queued, added 2026-12-30'), l('3', 'open 5 of 2026-09-27, counts of 2026-11-22, as 8 X y; queued, added 2026-12-30')].join('\n'))]).toEqual(['k1']);
  });
  it('shown there with the name, and nowhere else', () => {
    const l = loadRows(d, rows, kew, index, new Map(), new Set(['k1']));
    expect([l.entries.get('k1'), l.entries.get('k3'), l.count.how.listed, l.count.taken]).toEqual([SAID, 11, 1, 1]);
    expect(l.refusedNames.map((r) => r.name)).toEqual(['Picea altera Mill.']);
    expect(loadRows(d, rows, kew, index).entries.get('k1')).toBe(11);
  });
  it('a use under its own name is read alone', () => {
    const l = loadRows(d, [...rows, { name: 'Larix prima', author: 'L.', fact: 'Materials: wood' }], kew, index, new Map(), new Set(['k1']));
    expect(l.entries.get('k1')).toBe('materials (wood)');
  });
});

describe('r446a 3: the note', () => {
  const note = (e: string) => foodNote(true, [{ cards: [], now: {}, entries: { 'grin-uses': e } } as unknown as ListShown]);
  it('read in such an entry', () => {
    expect(note(SAID)).toBe('GRIN Taxonomy records Larix altera, which Kew counts as this species, as a food. Where it is grown, some records here may be of planted or escaped ones.');
    expect(note('human food (fruit)')).toBe(FOOD_NOTE);
    expect(note('under Larix altera, which Kew counts as this species: medicines (folklore)')).toBeNull();
  });
});

describe('r446a 4: whose use it is', () => {
  const at = (id: string, rank: string, name: string, authors: string, status: string, acc: string, parent = '') => { const f = row(id, status, name, authors, acc).split('|'); f[2] = rank; f[27] = parent; return f.join('|'); };
  const k = kewAllOf([HEAD, at('1', 'Species', 'Larix prima', 'L.', 'Accepted', '1'), at('5', 'Variety', 'Larix prima var. prima', '', 'Accepted', '5', '1'), at('6', 'Species', 'Larix sexta', '(Gaertn.) Desr.', 'Synonym', '5'), at('7', 'Species', 'Larix septima', 'L.', 'Synonym', '1')]);
  it('the species, or the variety Kew files the name under', () => {
    expect([kewCountsAs(k, 'Larix septima', 'L.'), kewCountsAs(k, 'Larix sexta', '(Gaertn.) Desr.'), kewCountsAs(k, 'Larix sexta')]).toEqual(['this species', "this species' variety prima", "this species' variety prima"]);
  });
  it("the record's line names it, and keeps its words where GRIN records the plant itself", () => {
    const of = (e: string) => grinUnder([null, { cards: [], now: {}, entries: { 'grin-uses': e } } as unknown as ListShown]);
    const dossier = { listed: { n: 17, open: '2026-09-27', counts: '2026-11-22', grin: '2026-12-13' }, upstream: {}, built: '2026-12-30T00:00:00Z' };
    const line = (u: string | null) => render(Provenance, { props: { dossier, datasets: null, grinUnder: u } as never }).body.replace(/<!--[^]*?-->/g, '');
    expect(line(of(SAID))).toContain('GRIN Taxonomy (2026-12-13) records Larix altera, which Kew counts as this species, as a food. Genebank records are not counted.');
    expect(line(of(SAID))).not.toContain('records it');
    expect(line(of('human food (fruit)'))).toContain('GRIN Taxonomy (2026-12-13) records it as a garden or food plant. Genebank records are not counted.');
  });
});
