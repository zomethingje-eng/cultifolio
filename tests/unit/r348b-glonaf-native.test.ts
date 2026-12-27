/**
 * Round 348b (the reviewer's reply 60; the coordinator's ruling of 20 December 2026): GloNAF's rows leave off every area
 * Kew gives as native for the species, and count them at the row's end; a page where every area is one of them draws
 * no row and says why in "Lists asked for this page" (rule 2: not shown, not "taken", which means a row is drawn).
 *
 * 1. A named row: the native areas left off and counted ("; 2 more areas where Kew gives it as native", "1 more area"),
 *    Lolium pratense's own rows as the trial read gave them, Norway native in Kew.
 * 2. A row by continent counts what is left: eleven areas left and two native are "11 areas: …; 2 more …"; ten left
 *    are named, however many were native.
 * 3. A whole country is left off where any of its areas is native in Kew; GloNAF's own regions never are.
 * 4. Every area native: no row (`quiet`), and the line "not shown: every area it names Kew gives as native"; a row of
 *    the two whose areas are all native is not drawn while the other is.
 * 5. The loader gives the reader Kew's native areas of each page, and refuses to word GloNAF's rows with none read.
 * 6. /about/data's note says why, and no longer says that neither source is corrected by the other.
 * 7. The reviewer's reply 62 (D164): a whole country left off where Kew gives the plant as native in only some of its
 *    areas makes the row's clause, and an empty page's reason, "in all or part"; a country native in all its areas,
 *    or an area, does not. And the note says "in all or in part".
 * On 2fade982 (main) 1 to 5 FAIL: GloNAF's rows named every area, the reader read no page's places, and the card had no
 * reason of its own; 6 FAILS on the note's words.
 */
import { describe as group, it, expect } from 'vitest';
import { kewAllOf } from '../../scripts/lists/list-lib';
import { loadRows, type Description, type PageEntry } from '../../scripts/lists/loader';
import { AREA_NAME, LIST_READERS } from '../../scripts/lists/descriptions';
import { LIST_CARDS } from '$dossier/list-cards';
import { NOT_SHOWN, askedLines } from '$dossier/lists';

const HEAD = 'plant_name_id|ipni_id|taxon_rank|taxon_status|family|genus_hybrid|genus|species_hybrid|species|infraspecific_rank|infraspecies|parenthetical_author|primary_author|publication_author|place_of_publication|volume_and_page|first_published|nomenclatural_remarks|geographic_area|lifeform_description|climate_description|taxon_name|taxon_authors|accepted_plant_name_id|basionym_plant_name_id|replaced_synonym_author|homotypic_synonym|parent_plant_name_id|powo_id|hybrid_formula|reviewed';
const row = (id: string, status: string, name: string, authors: string, acc: string, o: { homotypic?: boolean; ipni?: string; rank?: string; parent?: string } = {}) =>
  [id, o.ipni ?? '', o.rank ?? 'Species', status, 'Pinaceae', '', name.split(' ')[0], '', '', '', '', '', '', '', '', '', '', '', '', '', '', name, authors, acc, '', '', o.homotypic ? 'T' : '', o.parent ?? '', `${id}-1`, '', ''].join('|');

const glonaf = LIST_READERS.find((r) => r.id === 'glonaf')!;
const card = LIST_CARDS.find((c) => c.id === 'glonaf')!;
const nat = (...w: string[]) => w.map((x) => `naturalised\u0001${x}`), inv = (...w: string[]) => w.map((x) => `invasive\u0001${x}`);
const page = (...native: string[]) => ({ native: new Set(native) });
const KHA = AREA_NAME.get('KHA')!;

group('r348b 1: a named row', () => {
  it('leaves off the areas Kew gives as native and counts them at the end (Lolium pratense, Norway and Sweden native)', () => {
    const facts = [...nat('NOR', 'SWE', 'KHA', 'c:US', 'x:RUS.RFE.TEM'), ...inv('NOR', 'KHA', 'c:US', 'x:RUS.RFE.TEM')];
    expect(glonaf.word(facts, page('NOR', 'SWE'))).toEqual([
      `${KHA}, United States; and in GloNAF’s own regions: Russian Far East (temperate part); 2 more areas where Kew gives it as native`,
      `${KHA}, United States; and in GloNAF’s own regions: Russian Far East (temperate part); 1 more area where Kew gives it as native`
    ]);
    // With no native area the rows are as before; with no page told, too.
    expect(glonaf.word(facts, page())).toEqual(glonaf.word(facts));
    expect((glonaf.word(facts) as string[])[1]).toBe(`${KHA}, Norway, United States; and in GloNAF’s own regions: Russian Far East (temperate part)`);
  });
});

group('r348b 2: a row by continent', () => {
  const states = ['CAL', 'FLA', 'TEX', 'NWY', 'ORE', 'WAS', 'ARI', 'NEV', 'UTA', 'COL', 'IDA'];
  it('is counted by the areas left, and the native ones after', () => {
    expect((glonaf.word(nat(...states, 'GRB', 'IRE'), page('GRB', 'IRE')) as string[])[0]).toBe('11 areas: Northern America 11; 2 more areas where Kew gives it as native');
  });
  it('ten areas left are named, however many were native', () => {
    const row = (glonaf.word(nat(...states.slice(0, 10), 'GRB', 'IRE', 'FRA'), page('GRB', 'IRE', 'FRA')) as string[])[0];
    expect(row).toMatch(/^Arizona, California, .*Washington; 3 more areas where Kew gives it as native$/);
    expect(row.split(', ')).toHaveLength(10);
  });
});

group('r348b 3: countries and GloNAF\'s own regions', () => {
  it('a whole country is left off where any of its areas is native; GloNAF\'s own regions never are', () => {
    // Native in Florida alone: since reply 62 the clause says "in all or part" (r348b 7).
    expect(glonaf.word(nat('c:US', 'KHA'), page('FLA'))).toEqual([`${KHA}; 1 more area where Kew gives it as native, in all or part`, '']);
    expect(glonaf.word(nat('x:RUS.RFE.TEM', 'NOR'), page('NOR'))).toEqual(['In GloNAF’s own regions: Russian Far East (temperate part); 1 more area where Kew gives it as native', '']);
    // A country named beside one of its areas adds nothing, native or not.
    expect(glonaf.word(nat('c:US', 'CAL', 'KHA'), page('CAL'))).toEqual([`${KHA}; 1 more area where Kew gives it as native`, '']);
  });
});

group('r348b 4: every area native', () => {
  it('no row is drawn, and "Lists asked" says why', () => {
    expect(glonaf.quiet!(nat('NOR', 'SWE'), page('NOR', 'SWE'))).toBe(true);
    expect(glonaf.quiet!(nat('NOR', 'x:RUS.RFE.TEM'), page('NOR'))).toBe(false);
    expect(glonaf.quiet!(nat('NOR'), page())).toBe(false);
    expect(card.asked?.quiet).toEqual(['every area it names Kew gives as native', 'every area it names Kew gives as native, in all or part']);
    const now = { v: 1 as const, set: 'open' as const, read: '2026-12-20-0badf00d', day: '2026-12-20', shards: 4, sources: [{ id: card.id, version: card.version }] };
    const all = { what: 'drawn', wild: 'drawn', flower: 'drawn', brief: 'drawn', life: 'drawn', traits: 'drawn', cold: 'drawn', names: 'drawn', asked: 'drawn', ground: 'drawn' } as const;
    expect(askedLines({ cards: [card], now, entries: { glonaf: NOT_SHOWN.own } }, all)[0]).toMatchObject({ state: 'not-shown', says: 'not shown: every area it names Kew gives as native' });
  });
  it('an invasive row whose areas are all native is not drawn; the naturalised row is', () => {
    expect(glonaf.word([...nat('NOR', 'KHA'), ...inv('NOR')], page('NOR'))).toEqual([`${KHA}; 1 more area where Kew gives it as native`, '']);
  });
});

group('r348b 5: the loader', () => {
  const kew = kewAllOf([HEAD, row('1', 'Accepted', 'Abies alba', 'Mill.', '1')]);
  const index: PageEntry[] = [{ key: 'k1', name: 'Abies alba' }];
  const d: Description = { card, reader: glonaf };
  const places = (...native: string[]) => new Map([['1', { native: new Set(native), introduced: new Set<string>(), regions: new Set<string>(), continents: new Set<string>() }]]);
  const rows = [{ name: 'Abies alba', fact: 'naturalised\u0001GRB' }, { name: 'Abies alba', fact: 'naturalised\u0001CAL' }];
  it('gives the reader each page\'s native areas', () => {
    expect(loadRows(d, rows, kew, index, places('GRB')).entries.get('k1')).toBe('California; 1 more area where Kew gives it as native\n');
    const all = loadRows(d, rows, kew, index, places('GRB', 'CAL'));
    expect(all.entries.get('k1')).toBe(NOT_SHOWN.own);
    expect(all.count).toMatchObject({ taken: 0, quiet: 1, notShown: 1 });
  });
  it('refuses to word GloNAF\'s rows with no page\'s places read', () => {
    expect(() => loadRows(d, rows, kew, index)).toThrow(/worded by Kew's places of each page, and none were read/);
  });
});

group('r348b 6: /about/data\'s note', () => {
  it('says why, and that the page counts what it leaves off', () => {
    const note = card.notes!.join(' ');
    expect(note).toContain('In GloNAF’s terms a plant is naturalised only where it is alien, so an area Kew gives as native for it, in all or in part, is one where the two sources disagree on its native range.');
    expect(note).toContain('Such areas are left off GloNAF’s rows and counted at the end of the row (“3 more areas where Kew gives it as native”), and a page where every area is one of them draws no row.');
    expect(note).not.toContain('neither is corrected by the other');
  });
});

group('r348b 7: a country native in only some of its areas (reply 62)', () => {
  it('the clause says "in all or part" on that row only', () => {
    // Native in Florida alone: the United States left off as a whole may be alien in the rest.
    expect(glonaf.word([...nat('c:US', 'KHA'), ...inv('KHA', 'GRB')], page('FLA', 'GRB'))).toEqual([
      // The naturalised row holds every area, Great Britain's too: two left off, one of them the United States.
      `${KHA}; 2 more areas where Kew gives it as native, in all or part`,
      `${KHA}; 1 more area where Kew gives it as native`
    ]);
    // An area left off, or a country native in every one of its areas, is no "part".
    expect(glonaf.word(nat('NOR', 'KHA'), page('NOR'))).toEqual([`${KHA}; 1 more area where Kew gives it as native`, '']);
    expect(glonaf.word(nat('c:IS', 'KHA'), page('ICE'))).toEqual([`${KHA}; 1 more area where Kew gives it as native`, '']);
  });
  it('a page with no row left on such a country gives the card\'s second reason', () => {
    expect(glonaf.quiet!(nat('c:US'), page('FLA'))).toBe(1);
    expect(glonaf.quiet!(nat('c:US', 'NOR'), page('FLA', 'NOR'))).toBe(1);
    expect(glonaf.quiet!(nat('NOR'), page('NOR'))).toBe(true);
    const now = { v: 1 as const, set: 'open' as const, read: '2026-12-20-0badf00d', day: '2026-12-20', shards: 4, sources: [{ id: card.id, version: card.version }] };
    const all = { what: 'drawn', wild: 'drawn', flower: 'drawn', brief: 'drawn', life: 'drawn', traits: 'drawn', cold: 'drawn', names: 'drawn', asked: 'drawn', ground: 'drawn' } as const;
    expect(askedLines({ cards: [card], now, entries: { glonaf: NOT_SHOWN.own + 1 } }, all)[0].says).toBe('not shown: every area it names Kew gives as native, in all or part');
  });
});
