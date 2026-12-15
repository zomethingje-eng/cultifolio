/**
 * Round 264 (docs/PLAN-264.md; the owner's answers of 14 December 2026 in docs/TRIALS-264.md): the size table's three
 * answers.
 *
 * 1. The spellings: the 53 pairs read are an allow-list (scripts/size/spellings-taken.tsv). A spelling Kew does not list,
 *    within two letters of the page's name, is taken only from the list; one not on it is refused, the reason naming the
 *    list, so the trial's refused.tsv lists it.
 * 2. The order and the one rule: CactEcoDB and PalmTraits; the e-Flora; AusTraits; TRY's global mean; TRY 55040's stated
 *    maxima (A); the tallest measured (B). In an outright contradiction (a figure over twice a maximum another source
 *    states, no regional words) the lower-ranked source's figure is not shown and the record says why: a mean over twice
 *    a higher-ranked maximum; A now below the mean, so A under half the mean is held (round 262's rule as this rule); a
 *    maximum over twice a mean is no contradiction; regional words exempt.
 * 3. Withheld: corrections.json's `done: "withheld"` holds its fields or is refused naming the field; the size table's
 *    rows lose that one figure on that one page; an entry whose figure is not the source's row there is refused.
 *
 * On cc1a540e: FAILED (scripts/size/size-lib.ts has no synonymRule, spelling list, ROW_ORDER, sizeRule or
 * applyWithheld; src/lib/corrections.ts refuses `done: "withheld"` as 'done').
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { loadKew } from '../../scripts/select-species-lib';
import { synonymRule, spellingPair, SPELLINGS_TAKEN, SPELLINGS_FILE, ROW_ORDER, rankOf, sizeRule, contradict, applyWithheld, withheldOf, tableLine, type Figure, type SizeRow } from '../../scripts/size/size-lib';
import { checkCorrection, readCorrections, doneWords, whoseWords } from '$lib/corrections';

const HEAD = 'plant_name_id|ipni_id|taxon_rank|taxon_status|family|genus_hybrid|genus|species_hybrid|species|infraspecific_rank|infraspecies|parenthetical_author|primary_author|publication_author|place_of_publication|volume_and_page|first_published|nomenclatural_remarks|geographic_area|lifeform_description|climate_description|taxon_name|taxon_authors|accepted_plant_name_id|basionym_plant_name_id|replaced_synonym_author|homotypic_synonym|parent_plant_name_id|powo_id|hybrid_formula|reviewed';
const row = (id: string, status: string, family: string, genus: string, name: string, authors: string, acc: string) =>
  [id, '', 'Species', status, family, '', genus, '', '', '', '', '', '', '', '', '', '', '', '', '', '', name, authors, acc, '', '', '', '', `${id}-1`, '', ''].join('|');
const kew = loadKew([
  HEAD,
  row('20', 'Accepted', 'Fabaceae', 'Robinia', 'Robinia pseudoacacia', 'L.', '20'),
  row('21', 'Accepted', 'Balsaminaceae', 'Impatiens', 'Impatiens walleriana', 'Hook.f.', '21')
]);

describe('r264c 1: the spellings Kew does not list, taken only from the owner\'s list', () => {
  it('the list in the repository holds the pairs read (53 lines, 49 pairs), Robinia pseudacacia among them', () => {
    const lines = readFileSync(SPELLINGS_FILE, 'utf8').split('\n').filter((l) => l && !l.startsWith('#') && !l.startsWith('as written\t'));
    expect(lines).toHaveLength(53);
    expect(SPELLINGS_TAKEN.size).toBe(49);
    expect(readFileSync(SPELLINGS_FILE, 'utf8').split('\n')[0]).toMatch(/^# .*the owner's yes of 14 December 2026/);
    expect(SPELLINGS_TAKEN.has(spellingPair('Robinia pseudacacia', 'Robinia pseudoacacia'))).toBe(true);
  });
  it('on the list: taken as a spelling', () => {
    expect(synonymRule(kew, 'Robinia pseudacacia', '20')).toEqual({ take: true, kind: 'spelling' });
    expect(synonymRule(kew, 'Impatiens wallerana', '21')).toEqual({ take: true, kind: 'spelling' });
  });
  it('within two letters and not on the list: refused, the reason naming the list', () => {
    const v = synonymRule(kew, 'Robinia pseudoacacya', '20');
    expect(v.take).toBe(false);
    expect('why' in v && v.why).toContain(SPELLINGS_FILE);
    expect('why' in v && v.why).toMatch(/^a spelling Kew does not list, within 2 letters of Robinia pseudoacacia, not on the owner's list/);
  });
});

const fig = (source: Figure['source'], kind: Figure['kind'], metres: number | null, regional?: string): Figure => ({ source, kind, metres, ...(regional ? { regional } : {}) });

describe('r264c 2: the order and the one rule', () => {
  it('the order: CactEcoDB and PalmTraits; the e-Flora; AusTraits; the global mean; A; B', () => {
    expect(ROW_ORDER.map((g) => [...g])).toEqual([['cactecodb', 'palmtraits'], ['eflora'], ['austraits'], ['try'], ['try55040-a'], ['try55040-b']]);
    expect(rankOf('try')).toBeLessThan(rankOf('try55040-a'));
    // the row first, the rest in the order, whatever order they come in
    expect(sizeRule([fig('try55040-b', 'measured', 3), fig('try', 'mean', 2), fig('try55040-a', 'maximum', 3), fig('austraits', 'maximum', 2.5)]).shown.map((f) => f.source)).toEqual(['austraits', 'try', 'try55040-a', 'try55040-b']);
  });
  it('a mean over twice a higher-ranked maximum is not shown (Bowenia spectabilis: TRY 19 m, AusTraits 2 m), and the record says why', () => {
    const r = sizeRule([fig('try', 'mean', 19), fig('austraits', 'maximum', 2)]);
    expect(r.shown.map((f) => f.source)).toEqual(['austraits']);
    expect(r.held).toHaveLength(1);
    expect(r.held[0].why).toBe("TRY's mean, 19 m, not shown: over twice AusTraits' stated maximum");
  });
  it('A ranks below the mean: A under half the mean is held (round 262\'s rule, now this rule)', () => {
    const r = sizeRule([fig('try55040-a', 'maximum', 4), fig('try', 'mean', 22.4)]);
    expect(r.shown.map((f) => f.source)).toEqual(['try']);
    expect(r.held[0].why).toBe("TRY 55040's stated maximum, 4 m, not shown: under half TRY's mean, 22 m");
  });
  it('a maximum over twice a mean is no contradiction: both shown, the mean first', () => {
    expect(contradict(fig('try55040-a', 'maximum', 8), fig('try', 'mean', 3))).toBe(false);
    expect(sizeRule([fig('try55040-a', 'maximum', 8), fig('try', 'mean', 3)]).shown.map((f) => f.source)).toEqual(['try', 'try55040-a']);
  });
  it('regional words explain a figure: AusTraits "in Australia" contradicts nothing', () => {
    const r = sizeRule([fig('try', 'mean', 19), fig('austraits', 'maximum', 2, 'in Australia')]);
    expect(r.held).toEqual([]);
    expect(r.shown.map((f) => f.source)).toEqual(['austraits', 'try']);
  });
  it('the tallest measured over twice a stated maximum is held; a leaf blade and a quoted sentence are never compared', () => {
    const r = sizeRule([fig('try55040-a', 'maximum', 3), fig('try55040-b', 'measured', 10)]);
    expect(r.shown.map((f) => f.source)).toEqual(['try55040-a']);
    expect(r.held[0].why).toBe("TRY 55040's tallest measured, 10 m, not shown: over twice TRY 55040's stated maximum");
    expect(sizeRule([fig('palmtraits', 'other', 0.2), fig('eflora', 'other', null), fig('try', 'mean', 12)]).held).toEqual([]);
  });
  it('a figure held contradicts nothing below it: the row is never held', () => {
    // the mean is held by AusTraits; A, under half the held mean, stays
    const r = sizeRule([fig('austraits', 'maximum', 2), fig('try', 'mean', 19), fig('try55040-a', 'maximum', 2.5)]);
    expect(r.shown.map((f) => f.source)).toEqual(['austraits', 'try55040-a']);
    expect(r.held.map((h) => h.fig.source)).toEqual(['try']);
  });
});

const corrections = JSON.parse(readFileSync('corrections/corrections.json', 'utf8')) as { from: string; entries: Array<Record<string, unknown>> };
const sizeRow = (source: SizeRow['source'], value: string, what: SizeRow['what']): SizeRow => ({ key: 'k37655', page: 'Chamaedorea seifrizii', source, kind: 'number', value, unit: 'm', what, reference: '', asGiven: 'Chamaedorea seifrizii', how: 'strict', read: '2026-12-14' });

describe('r264c 3: a figure withheld by the Corrections record', () => {
  const entry = corrections.entries.find((e) => e.done === 'withheld')!;
  it('the first entry: Chamaedorea seifrizii, PalmTraits 1.0\'s stem maximum 0.25 m, against HortFlora and UF/IFAS; it holds', () => {
    expect(entry).toMatchObject({ page: 'chamaedorea-seifrizii', whose: 'source', source: 'PalmTraits 1.0', withheld: { table: 'palmtraits', figure: '0.25', unit: 'm' } });
    expect((entry.against as string[]).join(' ')).toMatch(/HortFlora.*UF\/IFAS/);
    expect(checkCorrection(entry)).toBeNull();
    const shown = readCorrections(corrections).entries.find((e) => e.done === 'withheld')!;
    expect(whoseWords(shown)).toBe("PalmTraits 1.0's figure");
    expect(doneWords(shown)).toBe(`kept off the page: ${entry.reason} (RBG Victoria's HortFlora: trunks to 3 m; UF/IFAS: 4 to 12 feet)`);
  });
  it('an entry that does not hold is refused, naming its field', () => {
    const { withheld, against, reason, ...rest } = entry;
    expect(checkCorrection({ ...rest, against, reason })).toBe('withheld');
    expect(checkCorrection({ ...entry, withheld: { ...(withheld as object), figure: 'about 0.25' } })).toBe('withheld');
    expect(checkCorrection({ ...entry, withheld: { ...(withheld as object), table: 'a flora' } })).toBe('withheld');
    expect(checkCorrection({ ...entry, withheld: { ...(withheld as object), unit: 'ft' } })).toBe('withheld');
    expect(checkCorrection({ ...rest, withheld, reason })).toBe('against');
    expect(checkCorrection({ ...entry, against: [] })).toBe('against');
    expect(checkCorrection({ ...rest, withheld, against })).toBe('reason');
    expect(checkCorrection({ ...entry, page: null })).toBe('page');
    expect(checkCorrection({ ...entry, whose: 'site' })).toBe('whose');
  });
  it('the size table leaves the figure out of that page, and the mean it contradicted is then shown', () => {
    const rows = [sizeRow('palmtraits', '0.25', 'maximum'), sizeRow('try', '0.8', 'species mean')];
    const w = applyWithheld(rows, withheldOf(corrections), (s) => (s === 'chamaedorea-seifrizii' ? 'k37655' : undefined), new Set(['palmtraits', 'try']));
    expect(w.problems).toEqual([]);
    expect(w.kept.map((r) => r.source)).toEqual(['try']);
    expect(w.withheld.map((x) => x.row.source)).toEqual(['palmtraits']);
    expect(w.kept.map(tableLine).join('\n')).not.toMatch(/\tpalmtraits\t/);
    // Before the entry, the rule held the mean against the stem; with the stem withheld, the mean stands.
    expect(sizeRule([fig('palmtraits', 'maximum', 0.25), fig('try', 'mean', 0.8)]).held.map((h) => h.fig.source)).toEqual(['try']);
    expect(sizeRule(w.kept.map((r) => fig(r.source, 'mean', Number(r.value)))).held).toEqual([]);
  });
  it('an entry whose figure is not the source\'s row on that page is refused, and nothing is left out', () => {
    const rows = [sizeRow('palmtraits', '0.3', 'maximum')];
    const w = applyWithheld(rows, withheldOf(corrections), (s) => (s === 'chamaedorea-seifrizii' ? 'k37655' : undefined), new Set(['palmtraits']));
    expect(w.problems).toEqual(["corrections.json withholds the palmtraits figure 0.25 m on chamaedorea-seifrizii, but the table's palmtraits row there is 0.3 m"]);
    expect(w.kept).toEqual(rows);
    const none = applyWithheld(rows, withheldOf(corrections), () => undefined, new Set(['palmtraits']));
    expect(none.problems[0]).toMatch(/a page the index does not hold$/);
  });
});
