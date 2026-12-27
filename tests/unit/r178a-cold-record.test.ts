/**
 * Round 178 (docs/REVIEW-ROUND-178.md; the review hand-off's round 69): the habitat's cold said as the habitat's, and the
 * record's conservation lines said in the order the sources rank.
 *
 * - The title and description put "habitat" before every zone word (69.4, 69.12); the chip says "Habitat zone".
 * - A page with a climate and no zone says why, in its own reason (69.6): records placed loosely, a sea cell, a lapse,
 *   a source that did not answer (rule 2), never "none".
 * - The yearly lows give the mean a zone rests on, the record low with its year and the next lowest (69.5, 69.8).
 * - CITES (69.7): the family is tried before a synonym's genus (peyote: Appendix II at least, by CACTACEAE spp.;
 *   Ariocarpus spp., Appendix I, not decided); "succulent species only" gives Kew's life form and says CITES's
 *   checklist is not read; only a synonym's genus listed leads with the page's own names not being listed.
 * - The risk line (69.9): "confident" said as what it means, the interval not crossing the threshold.
 * - Kew's "artificial hybrid" read as a cultigen is (69.2): no habitat climate, its own words.
 * - /about/how says each.
 *
 * On ac7a199: FAILED (no cold-words module, no coldTitle or lowYear; peyote "not decided" through Ariocarpus; "the model
 * is confident of this class"; "as a naturalised artificial hybrid" read as a wild range; /about/how had none of the
 * anchors).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { notDerived, yearLowsOf, HABITAT_ZONE } from '$lib/ui/ref/cold-words';
import { titleWords, coldTitle, TITLE_FIT, lowYear } from '$lib/ui/ref/brief';
import { parseCitesTable, CitesIndex, citesOf, CITES_TABLE_FILE } from '$dossier/cites';
import { citesWords, riskWords } from '$lib/ui/ref/source-words';
import { cultigenOf, artificialOnly, cultigenClimateWhy, asCultigenWords, AS_CULTIGEN } from '$core/cultigen';

const TODAY = '2026-12-03';
const TABLE = readFileSync(CITES_TABLE_FILE, 'utf8').replace(/^# checked: .*$/m, '# checked: 2026-11-10 md5 0123456789abcdef0123456789abcdef');
const idx = new CitesIndex(parseCitesTable(TABLE));
const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');

describe('the title, the chip and the description say the habitat', () => {
  it('no zone word after the plant\'s name without "habitat" before it', () => {
    expect(HABITAT_ZONE).toBe('Habitat zone');
    const w = titleWords({ hardiness: true, extremes: true })!;
    expect(w).toBe('habitat hardiness zone and climate');
    expect(titleWords({ hardiness: false, extremes: true })).toBe('habitat climate and coldest night');
    expect(titleWords({ hardiness: false, extremes: false })).toBeNull();
    const t = coldTitle('Acer palmatum', 'Japanese maple', w);
    expect(t).toBe('Acer palmatum (Japanese maple): habitat hardiness zone and climate');
    expect(t.length).toBeLessThanOrEqual(TITLE_FIT);
    expect(t).not.toMatch(/\): hardiness zone/);
    // Too long with the English name: the name alone, the words kept.
    expect(coldTitle('Echinocereus ferreiranus subsp. lindsayorum', 'Lindsay\'s hedgehog cactus', w)).toBe(`Echinocereus ferreiranus subsp. lindsayorum: ${w}`);
  });
});

describe('a page with a climate and no zone says why', () => {
  const ok = { status: 'ok', months: [] };
  it('each reason its own, and a silent source said as not checked', () => {
    expect(notDerived({ ...ok, coarse: { km: 30 } }, 'metric')).toMatchObject({ href: '#climate', text: expect.stringContaining('within 30\u00a0km') });
    expect(notDerived({ ...ok, extremesStatus: 'sea', landFraction: 0.42 }, 'metric')).toMatchObject({ href: '#seacell', text: expect.stringContaining('42% land') });
    expect(notDerived({ ...ok, extremesStatus: 'lapse' }, 'metric')!.href).toBe('#lapsecell');
    expect(notDerived({ ...ok, extremesStatus: 'refused' }, 'metric')!.text).toContain('not checked, not none');
    expect(notDerived({ ...ok, extremes: { minAbs: -5, minP01: -3, maxP99: 30, years: 40, frostDaysPerYear: 4, lapseAppliedM: 0 } }, 'metric')).toBeNull();
    expect(notDerived({ status: 'none' }, 'metric')).toBeNull();
  });
});

describe('the yearly lows', () => {
  const lows = { from: 1981, t: [-10, -12.5, null, -17.2, -11, -14.1] };
  it('the mean, the record with its year and the next lowest with its', () => {
    const y = yearLowsOf(lows)!;
    expect(y.n).toBe(5);
    expect(y.mean).toBeCloseTo((-10 - 12.5 - 17.2 - 11 - 14.1) / 5, 6);
    expect(y.low).toEqual({ c: -17.2, year: 1984 });
    expect(y.next).toEqual({ c: -14.1, year: 1986 });
    expect(yearLowsOf(null)).toBeNull();
  });
  it('the record low\'s year found from the record itself, not guessed', () => {
    expect(lowYear(-17.2, lows)).toBe(1984);
    expect(lowYear(-30, lows)).toBeNull();
  });
});

describe('CITES: the family before a synonym\'s genus, and the words', () => {
  it('peyote: Appendix II at least, by CACTACEAE spp.; Ariocarpus spp. not decided', () => {
    const c = citesOf(idx, { name: 'Lophophora williamsii', family: 'Cactaceae', synonyms: ['Ariocarpus williamsii'] }, TODAY);
    expect(c).toMatchObject({ status: 'ok', appendix: 'II', listed: 'CACTACEAE spp.', level: 'family', atLeast: true });
    const w = citesWords(c).body;
    expect(w).toContain('Listed in Appendix II at least of CITES');
    expect(w).toContain('Whether Ariocarpus spp. (Appendix I) applies is not decided');
  });
  it('round 377 (the reviewer\'s reply 95): Pelecyphora vivipara, whose own genus the Appendices draw narrower, is Appendix II at least by the family; on 51e2f36e it was "Not decided" and no listing', () => {
    const c = citesOf(idx, { name: 'Pelecyphora vivipara', family: 'Cactaceae', synonyms: ['Escobaria vivipara', 'Mammillaria vivipara'] }, TODAY);
    expect(c).toMatchObject({ status: 'ok', appendix: 'II', listed: 'CACTACEAE spp.', level: 'family', atLeast: true });
    expect(citesWords(c).body).toContain('Listed in Appendix II at least of CITES');
    expect(citesWords(c).body).toContain('Whether Pelecyphora spp. (Appendix I) applies is not decided: Kew has joined Escobaria to Pelecyphora');
    // A synonym in a genus the family's listing excepts leaves it open. One with no name in a genus Kew joined to it is Pelecyphora in both.
    expect(citesOf(idx, { name: 'Pelecyphora x', family: 'Cactaceae', synonyms: ['Escobaria x', 'Pereskia x'] }, TODAY).status).toBe('undecided');
    expect(citesOf(idx, { name: 'Pelecyphora aselliformis', family: 'Cactaceae' }, TODAY)).toMatchObject({ status: 'ok', appendix: 'I', listed: 'Pelecyphora spp.' });
  });
  it('a sister with no listed synonym reads the family plainly', () => {
    expect(citesOf(idx, { name: 'Lophophora diffusa', family: 'Cactaceae' }, TODAY)).toMatchObject({ status: 'ok', listed: 'CACTACEAE spp.' });
    expect(citesOf(idx, { name: 'Lophophora diffusa', family: 'Cactaceae' }, TODAY).atLeast).toBeUndefined();
  });
  it('Euphorbia obesa: CITES lists the succulent species; Kew\'s life form; the checklist not read', () => {
    const c = citesOf(idx, { name: 'Euphorbia obesa', family: 'Euphorbiaceae', lifeform: 'succulent subshrub' }, TODAY);
    expect(c.status).toBe('undecided');
    expect(c.detail).toBe('CITES lists the succulent species of Euphorbia (Euphorbia spp., Appendix II); Kew describes this one as "succulent subshrub"; which species CITES counts as succulent is in its own checklist, which is not read here');
  });
  it('Haworthiopsis attenuata and Heliamphora nutans: their own names are not listed, the synonym is the caveat', () => {
    for (const [page, syn] of [[{ name: 'Haworthiopsis attenuata', family: 'Asphodelaceae', synonyms: ['Aloe attenuata'] }, 'Aloe spp.'], [{ name: 'Heliamphora nutans', family: 'Sarraceniaceae', synonyms: ['Sarracenia nutans'] }, 'Sarracenia spp.']] as const) {
      const c = citesOf(idx, page, TODAY);
      expect(c.status, page.name).toBe('undecided');
      expect(c.detail, page.name).toMatch(new RegExp(`^its accepted name, its genus and its family are not in the Appendices, but CITES lists ${syn.replace('.', '\\.')}`));
    }
  });
  it('Aldrovanda vesiculosa: the same, through Anacampseros', () => {
    const c = citesOf(idx, { name: 'Aldrovanda vesiculosa', family: 'Droseraceae', synonyms: ['Anacampseros polyphylla'] }, TODAY);
    expect(c.status).toBe('undecided');
    expect(c.detail).toContain('not in the Appendices, but CITES lists Anacampseros spp.');
  });
});

describe('the risk line says what "confident" means', () => {
  it('the interval does not cross the threshold', () => {
    const r = { status: 'ok', read: TODAY, asOf: '2024-02-01', p: 0.1, lo: 0.07, hi: 0.14, predicted: 'not threatened', confident: true } as never;
    expect(riskWords(r).body).toContain("its 95% interval does not cross the model's threshold");
    expect(riskWords(r).body).not.toContain('confident');
  });
});

describe('an artificial hybrid in Kew\'s words is read as a cultigen is', () => {
  it('Fragaria × ananassa: no habitat climate, and Kew\'s words', () => {
    const t = cultigenOf('as a naturalised artificial hybrid')!;
    expect(t).toBe('as a naturalised artificial hybrid');
    expect(artificialOnly(t)).toBe(true);
    expect(cultigenClimateWhy(t)).toBe('Kew\'s World Checklist gives this plant as an artificial hybrid ("as a naturalised artificial hybrid"), made in cultivation, with no wild habitat, so no habitat climate is read from where it is grown');
    expect(asCultigenWords(t)).toBe(' (as an artificial hybrid)');
    // A cultigen stays a cultigen; a wild area is not one; the × alone decides nothing.
    expect(artificialOnly('as a cultigen derived from artificial hybrids.')).toBe(false);
    expect(asCultigenWords('as a cultigen from Peru')).toBe(AS_CULTIGEN);
    expect(cultigenOf('Korea (Jejudo)')).toBeUndefined();
  });
});

describe('/about/how says each', () => {
  it('the anchors and the words', () => {
    // Round 426: the line on a typical spot outside Kew's words for the range is gone from the page (most of its mismatches were false), and its rule from here.
    expect(how).not.toContain('id="kew-spot"');
    for (const id of ['artificial-hybrid', 'hybrid-planted', 'conserve-pointer', 'cites-at-least', 'record-low-year', 'not-derived', 'title-cold']) expect(how, id).toContain(`id="${id}"`);
    expect(how).toContain('Assessed by the IUCN Red List: read the assessment there');
    expect(how).not.toContain('whether it is confident of it');
  });
});
