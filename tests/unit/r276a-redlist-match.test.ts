/**
 * Round 276 (UX-4's round 111): which IUCN Red List assessment is a page's (src/lib/dossier/redlist.ts).
 *
 * 1. A page with an IUCN id is matched by it, whatever its names; an id naming an infraspecific taxon is not taken (the
 *    page keeps its line).
 * 2. A page with no id is matched by its accepted name, then by a homotypic synonym ("assessed as" that name); never by a
 *    shortened name or likeness; two taxa under its names are two candidates, not taken.
 * 3. A page none of whose names IUCN's list holds has no global assessment (said so, never "not threatened").
 * 4. Only latest, global assessments are read: a regional or superseded one in the answers is passed by.
 * 5. Category words are IUCN's own, from its table, the older "Lower Risk" forms included; a code whose versions disagree
 *    gets none. The year is the assessment's own, the publication's only where there is no assessment date.
 * 6. The owner's decisions of 15 December (row 10): an id IUCN's list no longer holds (Wikidata's is stale) is matched by
 *    the page's names under rule 2, and one that matches nothing so is not taken, never "no global assessment"; an id
 *    assessed under a name Kew sinks as a heterotypic synonym of the page's is not taken; a spelling or homotypic name
 *    keeps its "assessed as".
 * 7. The record's line is drawn by the page's server (`redListHtml`): every word in it escaped there, a name holding < and
 *    & included, the word of art linked to its glossary entry; none for "not asked", which the component says itself.
 *
 * On 251c5694: 1 to 5 FAILED (no src/lib/dossier/redlist.ts). On the trial's matcher of 15 December (before row 10):
 * 6 FAILED (a stale id was not taken and names were not tried; Tulipa tarda's id was taken as T. urumiensis). On
 * b4061df9 (276 rebased on 268, the line drawn by RiskLine): 7 FAILED (no redListHtml).
 */
import { describe, it, expect } from 'vitest';
import { redListIndex, matchRedList, categoryWords, assessedYear, redListView, redListHtml, type RedListAssessment } from '../../src/lib/dossier/redlist';

const A = (sis: number, name: string, code = 'EN', extra: Partial<RedListAssessment> = {}): RedListAssessment => ({ sis_taxon_id: sis, assessment_id: sis * 10, taxon_scientific_name: name, red_list_category_code: code, assessment_date: '2009-11-18T00:00:00.000+00:00', year_published: '2013', url: `https://www.iucnredlist.org/species/${sis}/${sis * 10}`, latest: true, scopes: [{ code: '1' }], ...extra });
const idx = redListIndex([
  A(40962, 'Echinocactus grusonii'),
  A(1, 'Abies pinsapo', 'EN'),
  A(2, 'Pinus nigra subsp. salzmannii', 'LC'),
  A(3, 'Aloe vera', 'DD'), A(4, 'Aloe vera', 'LC'),
  A(5, 'Cycas revoluta', 'LC', { scopes: [{ code: '2' }] }),
  A(6, 'Quercus robur', 'LC', { latest: false }),
  A(7, 'Tulipa urumiensis', 'VU'),
  A(8, 'Lavandula angustifolia', 'LC'),
  A(9, 'Brahea edulis', 'EN')
]);

describe('r276a 1: by identifier', () => {
  it('the id decides, whatever the names', () => {
    const m = matchRedList({ iucnId: '1', names: ['Something else'] }, idx);
    expect(m).toMatchObject({ status: 'taken', how: 'id', a: { sis_taxon_id: 1 } });
  });
  it('an id of an infraspecific taxon is not taken', () => {
    expect(matchRedList({ iucnId: '2', names: ['Pinus nigra'] }, idx)).toMatchObject({ status: 'not-taken' });
  });
});

describe('r276a 2: by name', () => {
  it('the accepted name', () => {
    expect(matchRedList({ names: ['Abies pinsapo'] }, idx)).toMatchObject({ status: 'taken', how: 'name' });
  });
  it('a homotypic synonym: assessed as that name (Kroenleinia grusonii)', () => {
    expect(matchRedList({ names: ['Kroenleinia grusonii', 'Echinocactus grusonii'] }, idx)).toMatchObject({ status: 'taken', how: 'synonym', via: 'Echinocactus grusonii', a: { taxon_scientific_name: 'Echinocactus grusonii' } });
  });
  it('two candidates: not taken', () => {
    expect(matchRedList({ names: ['Aloe vera'] }, idx)).toMatchObject({ status: 'not-taken', why: expect.stringMatching(/two candidates/) });
  });
  it('no shortening, no likeness', () => {
    expect(matchRedList({ names: ['Pinus nigra'] }, idx).status).toBe('none');
    expect(matchRedList({ names: ['Abies pinsappo'] }, idx).status).toBe('none');
    expect(matchRedList({ names: ['Abies'] }, idx).status).toBe('none');
  });
});

describe('r276a 3-4: none, and only latest global', () => {
  it('a page none of whose names is held has no global assessment', () => {
    expect(matchRedList({ names: ['Nopalea cochenillifera'] }, idx)).toEqual({ status: 'none', asked: ['Nopalea cochenillifera'] });
  });
  it('a regional or superseded assessment is passed by', () => {
    expect(matchRedList({ names: ['Cycas revoluta'] }, idx).status).toBe('none');
    expect(matchRedList({ names: ['Quercus robur'] }, idx).status).toBe('none');
  });
});

describe("r276a 5: IUCN's words and the year", () => {
  const table = [
    { code: 'EN', version: '3.1', description: { en: 'Endangered' } }, { code: 'EN', version: '2.3', description: { en: 'Endangered' } },
    { code: 'LR/cd', version: '2.3', description: { en: 'Lower Risk/conservation dependent' } }, { code: 'LR/cd', version: '3.1', description: { en: 'Unknown' } },
    { code: 'X', version: '3.1', description: { en: 'One' } }, { code: 'X', version: '2.3', description: { en: 'Two' } }
  ];
  it('in full, the older forms too; a disagreeing code has none', () => {
    expect(categoryWords('EN', table)).toBe('Endangered');
    expect(categoryWords('LR/cd', table)).toBe('Lower Risk/conservation dependent');
    expect(categoryWords('X', table)).toBeNull();
    expect(categoryWords('ZZ', table)).toBeNull();
  });
  it("the assessment's own year, else the publication's, and which", () => {
    expect(assessedYear({ assessment_date: '2009-11-18T00:00:00.000+00:00', year_published: '2013' })).toEqual({ year: 2009, from: 'assessed' });
    expect(assessedYear({ assessment_date: null, year_published: '2013' })).toEqual({ year: 2013, from: 'published' });
    expect(assessedYear({})).toBeNull();
  });
});

describe('r276a 6: stale ids and heterotypic names (row 10)', () => {
  it('a stale id is matched by name, and says so', () => {
    expect(matchRedList({ iucnId: '203244', names: ['Lavandula angustifolia'] }, idx)).toMatchObject({ status: 'taken', how: 'name', staleId: '203244', a: { sis_taxon_id: 8 } });
  });
  it('a stale id that no name matches is not taken, never none', () => {
    expect(matchRedList({ iucnId: '999', names: ['Nopalea cochenillifera'] }, idx)).toMatchObject({ status: 'not-taken', why: expect.stringMatching(/no name of the page matches/) });
    expect(matchRedList({ iucnId: '999', names: ['Aloe vera'] }, idx)).toMatchObject({ status: 'not-taken', why: expect.stringMatching(/two candidates/) });
  });
  it('an id assessed as a heterotypic synonym is not taken', () => {
    expect(matchRedList({ iucnId: '7', names: ['Tulipa tarda'], heterotypic: ['Tulipa urumiensis', 'Tulipa dasystemon'] }, idx)).toMatchObject({ status: 'not-taken', why: expect.stringMatching(/heterotypic/) });
  });
  it('a spelling or homotypic name keeps its assessed-as', () => {
    expect(matchRedList({ iucnId: '9', names: ['Brahea edulis'], heterotypic: ['Erythea edulis'] }, idx)).toMatchObject({ status: 'taken', how: 'id' });
    expect(matchRedList({ iucnId: '7', names: ['Tulipa tarda', 'Tulipa urumiensis'], heterotypic: ['Tulipa urumiensis'] }, idx)).toMatchObject({ status: 'taken', how: 'id' });
  });
});

describe("r276a 7: the record's line, drawn by the server", () => {
  const shown = (entry: unknown) => ({ version: '2026-2', day: '2026-12-15', entry }) as never;
  it('the exact markup of an assessment, as another name', () => {
    const v = redListView(shown({ w: 'Least Concern', y: 2009, u: 'https://www.iucnredlist.org/species/1/2', as: 'Echinocactus humilis' }), { prediction: true, cites: false });
    expect(redListHtml(v)).toBe('<p id="risk-iucn"><b><a class="tw" href="/glossary#term-iucn-red-list">IUCN Red List</a>:</b> Least Concern, assessed 2009 as <i>Echinocactus humilis</i>. <a href="https://www.iucnredlist.org/species/1/2" rel="noopener">Read the assessment</a>. <span class="cr">IUCN 2026. The IUCN Red List of Threatened Species. Version 2026-2; read 2026-12-15. Shown with IUCN&#39;s permission.</span></p>');
  });
  it('a name holding < and & is escaped, and so is the link', () => {
    const v = redListView(shown({ w: 'Vulnerable', y: 2020, u: 'https://x.org/?a=1&b=<2>', as: 'Aloe <b>x</b> & "y"' }), { prediction: false, cites: false });
    const h = redListHtml(v)!;
    expect(h).toContain('as <i>Aloe &lt;b&gt;x&lt;/b&gt; &amp; &quot;y&quot;</i>');
    expect(h).toContain('href="https://x.org/?a=1&amp;b=&lt;2&gt;"');
    expect(h).not.toContain('<b>x</b>');
  });
  it('no assessment: the line says so; not asked and no read: none from the server', () => {
    expect(redListHtml(redListView(shown('none'), { prediction: true, cites: true }))).toBe('<p id="risk-iucn"><b><a class="tw" href="/glossary#term-iucn-red-list">IUCN Red List</a>:</b> no assessment on the IUCN Red List (version 2026-2; asked 2026-12-15).</p>');
    expect(redListHtml(redListView(shown(null), { prediction: true, cites: true }))).toBeNull();
    expect(redListHtml(null)).toBeNull();
  });
});
