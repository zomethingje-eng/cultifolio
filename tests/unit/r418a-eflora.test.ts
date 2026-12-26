/**
 * Round 418 (docs/REVIEW-ROUND-418.md): the e-Flora of South Africa's habitat and flowering texts, by the reviewer's replies
 * 118 and 119. What is held here, on rows written by hand (no text of the archive is quoted, and no real place that a text was
 * left out for is named):
 *
 * 1. Only an English text whose own citation is marked [CC BY], and by no other mark that disagrees with it, is read.
 * 2. The work is chosen by what it covers: southern Africa, South Africa or a revision first, then a region's flora, then any
 *    other paper; within each the newest that says a habitat. A work that does not cover South Africa is not read.
 * 3. The row's head names the area, and a work whose area is not settled says so.
 * 4. A text naming a place narrower than a region gives no row, on any page, by capitals and by words with none (a farm, a
 *    distance, a bearing, a grid square, coordinates), and the page's next text is taken. A distance from the sea, a compass's
 *    letters, a vegetation type and a region as wide as a province name no such place.
 * 5. A page with no text, and one whose only text was left out, are the same in the entry and in the closed list's words.
 * 6. A flowering time is read whole or not at all, and stands beside another that shares no month.
 * 7. The row (Design's reply 28): the work's words in quotation marks, the site's note outside them, the credit on its own line in
 *    short; whole sentences first, the rest and the whole citation opened in place, the licence by name and link at its end, every word escaped.
 * 8. The two cards are sound and shown, /about/how states the rules, and a flowering time stands only under ten observations.
 *
 * On 207e767a (round 417) nothing here can run: there is no reader and no card.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { chooseFlowering, chooseHabitat, efloraRows, floweringIn, floweringWords, monthsOf, namesAPlace, openCitation, ordinaryWords, saysNothing, workOf } from '../../scripts/lists/eflora';
import { askedLines, cardFaults, firstSentences, listRowHtml, listRows, listSpots, workShort, FLOWER_COUNTED, FLOWER_FEW, type ListNow } from '$dossier/lists';
import { LIST_CARDS_EFLORA } from '$dossier/list-cards-eflora';
import { EFLORA_AREAS } from '$dossier/eflora-areas';

const EC = 'Proba, B. 2019. Testaceae. In: A Flora of the Eastern Cape Province, Strelitzia 41(1): 1-2. SANBI, Pretoria. [CC BY]';
const GC = 'Proba, B. 2012. Testaceae. In: Plants of the Greater Cape Floristic Region 1, Strelitzia 29: 1-2. SANBI, Pretoria. [CC BY]';
const SA = 'Proba, B. 1985. Testaceae, Fl. S. Africa 14: 1-229. [CC BY]';
const REV = 'Proba, B. 1999. A revision of the genus Testus. Bothalia 29(1): 35-58. [CC BY]';
const PAPER = 'Proba, B. 2005. Notes on some plants. S. African J. Bot. 71: 1-2. [CC BY]';
/** The archive's three tables from [text, type, citation, language] rows of one plant. */
const tables = (rows: Array<[string, string, string, string?]>) => ({
  taxon: `id\ttaxonID\tscientificName\nw1\tw1\tTestus africanus L.`,
  reference: ['id\tidentifier\tcitation', ...rows.map((r, i) => `w1\tr${i}\t${r[2]}`)].join('\n'),
  description: ['id\tdescription\ttype\tsource\tlanguage', ...rows.map((r, i) => `w1\t${r[0]}\t${r[1]}\tr${i}\t${r[3] ?? 'English'}`),
    ...[0, 1, 2].map(() => 'w1\trocky stony sandy slopes flats rocks among bushes near in on of the grassland forest margins mountain shaded flowering\tMorphology\tnone\tEnglish')].join('\n')
});
const habitat = (rows: Array<[string, string, string, string?]>) => efloraRows(tables(rows), 'habitat').map((r) => r.fact);
const areaOf = (parts: readonly string[]) => EFLORA_AREAS.filter((_, i) => parts[i * 2]).map((a) => a.grows);
const said = (parts: readonly string[]) => parts.filter((_, i) => i % 2 === 0).filter(Boolean);

describe('r418a: which texts are read', () => {
  it('1: marked CC BY and by nothing that disagrees, in English', () => {
    expect(openCitation(SA)).toBe(true);
    for (const c of [undefined, 'Proba, B. 1985. A work.', 'Proba, B. 1985. A work. All rights reserved. [CC BY]', '[Copyright held by a society (2001)] [CC BY]']) expect(openCitation(c), String(c)).toBe(false);
    expect(habitat([['Rocky slopes.', 'Habitat', SA, 'Afrikaans']])).toEqual([]);
    expect(habitat([['Rocky slopes.', 'Habitat', 'Proba, B. 1985. A work. All rights reserved.']])).toEqual([]);
  });
  it('2: by what the work covers, then the newest', () => {
    const all: Array<[string, string, string]> = [['Stony flats.', 'Habitat', EC], ['Rocky slopes.', 'Habitat', SA], ['Sandy flats.', 'Habitat', GC], ['Forest margins.', 'Habitat', PAPER]];
    expect(said(chooseHabitat(habitat(all)))).toEqual(['Rocky slopes.']);
    expect(said(chooseHabitat(habitat(all.filter((r) => r[2] !== SA))))).toEqual(['Stony flats.']);
    expect(said(chooseHabitat(habitat([...all, ['Shaded rocks.', 'Habitat', REV]])))).toEqual(['Shaded rocks.']); // a revision, newer than the flora of 1985
    expect(said(chooseHabitat(habitat([all[3], all[2]])))).toEqual(['Sandy flats.']); // a region's flora before a newer paper on nothing it names
    expect(workOf('Proba, B. 1971. Testaceae, Fl. Zambes. 7: 1-2. [CC BY]')).toBeNull();
    expect(workOf('Proba, B. 1971. Testaceae, Fl. Trop. E. Afr. 1-2. [CC BY]')).toBeNull();
  });
  it('2: an altitude alone, or "Uncertain", is no habitat, so the next text is taken', () => {
    for (const t of ['Uncertain', 'Uncertain.', 'Alt. 50-1200 m.', '50-1200 m', 'Habitat?, alt. 50-1500 m.', 'Widespread.', 'Widespread, 50-300 m.', 'T. minor is distinguished from T. major by its sepals.']) expect(saysNothing(t), t).toBe(true);
    for (const t of ['Grassland.', 'Forests, alt. 50 m.', 'Shale', 'Widespread in grassland.']) expect(saysNothing(t), t).toBe(false);
    expect(said(chooseHabitat(habitat([['Uncertain', 'Habitat', SA], ['Stony flats.', 'Habitat', EC]])))).toEqual(['Stony flats.']);
  });
  it('3: the head names the area the work covers, or says that it is not settled', () => {
    for (const [c, head] of [[SA, 'Habitat in southern Africa'], [EC, 'Habitat in the Eastern Cape'], [GC, 'Habitat in the Greater Cape'], [PAPER, 'Habitat'], ['Proba, B. 1999. A revision of Testus in South Africa. Bothalia 1: 2. [CC BY]', 'Habitat in South Africa']] as const) expect(areaOf(chooseHabitat(habitat([['Rocky slopes.', 'Habitat', c]]))), c).toEqual([head]);
  });
});

describe('r418a 4: no text that names a place narrower than a region', () => {
  const ordinary = ordinaryWords(['slopes facing known rocky grassland forest on in near the farm coast found at'.replace(/\w+/g, (w) => `${w} ${w} ${w}`)], ['Aloe', 'Testaceae']);
  it('a name, a farm, a distance, a bearing, a grid square, coordinates', () => {
    for (const t of ['Rocky slopes near Testville.', 'On Test Mountain.', 'Slopes of the Test River.', 'Found on the farm.', 'Rocky slopes 8 km north of the coast road.', 'Slopes 12 miles from the farm.', 'North of Testville.', 'At 3318 BC, slopes.', "At 33° 18' S.", 'Found in the nature reserve.', 'Known from a single mountain-top.', 'In the type locality it grows on slopes.', 'Found at one site.', 'Outcrops of Testford Sandstone.']) expect(namesAPlace(t, ordinary), t).toBe(true);
  });
  it('a distance from the sea, a compass, a vegetation type, a wide region, a genus, a month: none', () => {
    for (const t of ['Slopes within 10 km of the coast.', 'Slopes to 1 km inland.', 'S-facing slopes.', 'Rocky, SW-facing slopes.', 'Forest; Sub-Escarpment Grassland, Albany Thicket, Indian Ocean Coastal Belt.', 'Grassland in KwaZulu-Natal and Namaqualand.', 'On Table Mountain Sandstone.', 'Grassland with Aloe.', 'On slopes in August.', 'Known from two populations.']) expect(namesAPlace(t, ordinary), t).toBe(false);
  });
  it('the next text is taken; with none, the plant gives no row at all', () => {
    expect(said(chooseHabitat(habitat([['Rocky slopes near Testville.', 'Habitat', SA], ['Stony flats.', 'Habitat', EC]])))).toEqual(['Stony flats.']);
    expect(habitat([['Rocky slopes near Testville.', 'Habitat', SA]])).toEqual([]);
  });
});

describe('r418a 6: flowering', () => {
  it('the time as written, its sentence whole', () => {
    const w = (t: string) => { const l = floweringIn(t); return l && floweringWords(l); };
    expect(w('Shrub. Flowering time Aug.-Nov. Fruit a capsule.')).toBe('Aug.-Nov.');
    expect(w('Flowering time all year. Fruit a berry.')).toBe('all year');
    expect(w('Flowering time June, July.')).toBe('June, July');
    expect(w('Flowers in March and April.')).toBe('in March and April');
    expect(w('Flowering takes place from March to June, and from August to December in the Eastern Cape. Fruit round.')).toBe('takes place from March to June, and from August to December in the Eastern Cape');
  });
  it('not clear: not read', () => {
    for (const t of ['Flowers in terminal cymes, persisting over several years.', 'Flowering time Oct.-Mar. (June. Nutlet oblong.', 'Leaves in spring.', 'Flowers in June, perianth violet.', 'Flowers in June, but at the last-mentioned locality in May.']) expect(floweringIn(t), t).toBeNull();
  });
  it('months, a range over the new year too, a rarer month in brackets left out', () => {
    expect([...monthsOf('Nov.-Feb. (May)')]).toEqual([10, 11, 0, 1]);
  });
  it('a second work stands beside the first only where no month is shared', () => {
    const f = (rows: Array<[string, string, string]>) => chooseFlowering(efloraRows(tables(rows), 'flowering').map((r) => r.fact)).filter((_, i) => i % 2 === 0).filter(Boolean);
    expect(f([['Flowering time Mar., Apr.', 'Morphology', SA], ['Flowering time Sept.-Nov.', 'Morphology', EC]])).toHaveLength(2);
    expect(f([['Flowering time Mar.-Sept.', 'Morphology', SA], ['Flowering time Sept.-Nov.', 'Morphology', EC]])).toEqual(['Mar.-Sept.']);
  });
});

const now: ListNow = { v: 1, set: 'open', read: '2026-12-26-0badf00d', day: '2026-12-26', shards: 4, sources: LIST_CARDS_EFLORA.map((c) => ({ id: c.id, version: c.version })) };
const shown = (habitatText: string | undefined, flowering?: string) => ({ cards: LIST_CARDS_EFLORA, now, entries: { ...(habitatText === undefined ? {} : { 'eflora-habitat': habitatText }), ...(flowering === undefined ? {} : { 'eflora-flowering': flowering }) } });
const HAB = chooseHabitat(habitat([['Rocky slopes.', 'Habitat', EC]])).join('\n');
const FLO = chooseFlowering(efloraRows(tables([['Flowering time Aug.', 'Morphology', EC]]), 'flowering').map((r) => r.fact)).join('\n');

describe('r418a: the page', () => {
  it('8: both cards are sound and shown', () => { for (const c of LIST_CARDS_EFLORA) { expect(cardFaults(c), c.id).toEqual([]); expect(c.shown).toBe(true); } });
  it('5: no text, and a text left out, are said the same, with no word of a place', () => {
    const lines = askedLines(shown(undefined));
    expect(lines.map((l) => l.says)).toEqual(Array(2).fill('no text shown: none is given, or it is left out by our rules'));
  });
  it('7: the row names its area, links the source and opens the work', () => {
    const [r] = listRows(shown(HAB));
    const h = listRowHtml(r);
    expect(r.label).toBe('Habitat in the Eastern Cape');
    expect(h).toContain('“Rocky slopes.”<div class="ls-cr"><a href="https://ipt.sanbi.org.za/'); // the work's words quoted, the credit on its own line
    expect(h).toContain('<summary>Proba, 2019</summary><span class="ls-rest"> Proba, B. 2019. Testaceae. In:'); // short, and the whole citation opened
    expect(h).toMatch(/Pretoria\. <a href="\/about\/data#ls-row-eflora-habitat">e-Flora of South Africa v1\.42, SANBI<\/a> · <a href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/" rel="license noopener">CC BY 4\.0<\/a><\/span>/); // the reviewer's reply 122
    expect(h).not.toContain('[CC BY]');
    expect(listRowHtml({ ...r, text: '<b>x</b>', work: '<i>y</i>' })).not.toMatch(/<b>x|<i>/);
  });
  it('7: whole sentences first; an abbreviation ends none', () => {
    expect(firstSentences('Slopes, alt. 50 m. Second one. Third one.', 32)).toEqual(['Slopes, alt. 50 m. Second one.', 'Third one.']);
    expect(firstSentences('With L. Testus and St. Testus on slopes. Next.', 20)).toEqual(['With L. Testus and St. Testus on slopes.', 'Next.']);
    const long = listRowHtml({ ...listRows(shown(HAB))[0], text: `${'Slopes. '.repeat(37)}Last one here.`, sentences: 290 });
    expect(long).toMatch(/Slopes\.” <details class="ls-more"><summary>The rest of the text<\/summary><span class="ls-rest"> “.*Last one here\.”<\/span>/); // two quotations, each closed
    expect(firstSentences('One sentence far longer than it may be.', 10)).toEqual(['One sentence far longer than it may be.', '']);
  });
  it('7: a work in short: one or two authors by name, three or more as the first and a count, "et al." with none', () => {
    for (const [c, short] of [['Proba, B. 1984. A work.', 'Proba, 1984'], ['Proba, B; Proba, CL. 2019. A work.', 'Proba and Proba, 2019'], ['Van der Test, RR; Proba, B; Exemplar, C; Testus, A. 2019a. A work.', 'Van der Test and 3 more, 2019a'], ['Proba, B; et al. 2019. A work.', 'Proba and others, 2019'], ['A work with no year.', null]] as const) expect(workShort(c), c).toBe(short);
  });
  it('8: a flowering time stands only where fewer than ten observations are counted; the closed list says why it does not', () => {
    const page = (flower: boolean) => listSpots([shown(undefined, FLO)], { lifeform: null, wildPhoto: false, homes: { flower } });
    expect(FLOWER_FEW).toBe(10);
    expect(page(true).flower).toContain('<b>Flowering time in the Eastern Cape</b>“Aug.”<span class="ls-cr"> · months as written, southern hemisphere</span>');
    expect(page(false).flower).toBe('');
    expect(page(false).asked).toContain(`not shown: ${FLOWER_COUNTED}`);
  });
  it('8: /about/how states the rules', () => {
    const how = readFileSync('src/routes/about/how/+page.svelte', 'utf8');
    const rule = how.slice(how.indexOf('<li id="eflora">'), how.indexOf('<li id="flowering-sides">'));
    for (const w of ['whose own citation is marked CC BY', 'anywhere narrower than a region is left out on every page', 'fewer than ten observations', 'one thing whatever the reason']) expect(rule, w).toContain(w);
  });
});
