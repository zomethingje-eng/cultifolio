/**
 * Round 255 (docs/REVIEW-ROUND-255.md; the owner's size hand-off of 11 December 2026, its round 90): the size table's
 * rules, as the hand-off's tests ask:
 *
 * 1. a variety does not match its species; a hybrid does not match a parent; a name through a synonym is marked so; a
 *    name Kew leads to two species is no match;
 * 2. the native rule: an introduced plant the e-Flora describes gives no row; a species native only to Namibia gives
 *    one; AusTraits keeps Australia's natives;
 * 3. the e-Flora's sentence: the first sentence when it states a height, else the first that does, quoted whole; a
 *    description with no stated height gives none; "long" is not a height;
 * 4. the TRY figure in the table is the file's, as written;
 * 5. SIZE-2's 105: a made-up species with 30 and 0.3 in two rows is flagged as a unit slip; one with a mean above another
 *    source's maximum is listed as a disagreement whatever the ratio, and rows within three times of each other are not.
 *
 * On 2fb0cffd: FAILED (no scripts/size/size-lib.ts).
 */
import { describe, it, expect } from 'vitest';
import { loadKew } from '../../scripts/select-species-lib';
import { synonymRule, spellingPair, matchName, nativeHere, heightSentence, ccByMarked, statesHeight, sentences, splitAuthor, tableLine, TABLE_HEAD, unitSlips, disagreements, metres, SYNONYM_LEFT_OUT, type SizeRow } from '../../scripts/size/size-lib';

const HEAD = 'plant_name_id|ipni_id|taxon_rank|taxon_status|family|genus_hybrid|genus|species_hybrid|species|infraspecific_rank|infraspecies|parenthetical_author|primary_author|publication_author|place_of_publication|volume_and_page|first_published|nomenclatural_remarks|geographic_area|lifeform_description|climate_description|taxon_name|taxon_authors|accepted_plant_name_id|basionym_plant_name_id|replaced_synonym_author|homotypic_synonym|parent_plant_name_id|powo_id|hybrid_formula|reviewed';
const row = (id: string, rank: string, status: string, family: string, genus: string, name: string, authors: string, acc: string, parent = '', hybrid = '', homotypic = '') =>
  [id, '', rank, status, family, '', genus, hybrid, '', '', '', '', '', '', '', '', '', '', '', '', '', name, authors, acc, '', '', homotypic, parent, `${id}-1`, '', ''].join('|');
const kew = loadKew([
  HEAD,
  row('1', 'Species', 'Accepted', 'Magnoliaceae', 'Magnolia', 'Magnolia obovata', 'Thunb.', '1'),
  row('2', 'Species', 'Accepted', 'Magnoliaceae', 'Magnolia', 'Magnolia × soulangeana', 'Soul.-Bod.', '2', '', '×'),
  row('3', 'Species', 'Accepted', 'Aizoaceae', 'Ruschia', 'Ruschia pungens', '(A.Berger) H.Jacobsen', '3'),
  row('4', 'Variety', 'Accepted', 'Aizoaceae', 'Ruschia', 'Ruschia pungens var. minor', 'L.Bolus', '4', '3'),
  row('5', 'Species', 'Synonym', 'Aizoaceae', 'Mesembryanthemum', 'Mesembryanthemum pungens', 'A.Berger', '3', '', '', 'T'),
  row('10', 'Species', 'Synonym', 'Aizoaceae', 'Ruschia', 'Ruschia acuta', 'L.Bolus', '3'),
  row('6', 'Species', 'Accepted', 'Rutaceae', 'Citrus', 'Citrus × aurantium', 'L.', '6', '', '×'),
  row('7', 'Species', 'Accepted', 'Fabaceae', 'Acacia', 'Acacia dupla', 'A.Smith', '7'),
  row('8', 'Species', 'Accepted', 'Fabaceae', 'Vachellia', 'Vachellia dupla', 'B.Jones', '8'),
  row('9', 'Species', 'Synonym', 'Fabaceae', 'Acacia', 'Acacia dupla', 'C.Brown', '8')
]);

describe('r255a 1: names matched on the whole name', () => {
  it('a variety does not match its species', () => {
    expect(matchName(kew, 'Ruschia pungens var. minor')).toEqual({ id: null, why: 'below species rank: a variety or subspecies does not stand for its species' });
    expect(matchName(kew, 'Ruschia pungens')).toEqual({ id: '3', how: 'strict' });
  });
  it('a hybrid is its own page, never a parent; Magnolia × soulangeana is not M. obovata', () => {
    expect(matchName(kew, 'Magnolia × soulangeana')).toEqual({ id: '2', how: 'strict' });
    expect(matchName(kew, 'Magnolia soulangeana')).toEqual({ id: '2', how: 'strict' });
    expect(matchName(kew, 'Magnolia obovata')).toEqual({ id: '1', how: 'strict' });
  });
  it('a synonym is marked, with Kew\'s row; a name Kew leads to two species is no match', () => {
    expect(matchName(kew, 'Mesembryanthemum pungens')).toEqual({ id: '3', how: 'synonym', via: 'Mesembryanthemum pungens A.Berger (Kew: synonym, homotypic)' });
    expect(matchName(kew, 'Acacia dupla')).toEqual({ id: null, why: 'Kew rows lead to two or more species' });
    expect(matchName(kew, 'Acacia dupla', 'A.Smith')).toEqual({ id: '7', how: 'author' });
    expect(matchName(kew, 'Ruschia sp.').id).toBe(null);
  });
  it('round 264: a heterotypic synonym (another taxon Kew sinks into the species) is left out (the owner\'s rule, 12 December 2026)', () => {
    // On 1bd09829 it matched Ruschia pungens as a synonym: FAILED.
    const m = matchName(kew, 'Ruschia acuta');
    expect(m.id).toBe(null);
    expect('why' in m && m.why).toMatch(/^heterotypic: .*Ruschia acuta L\.Bolus \(Kew: synonym\)/);
  });
  it('round 264: the rule for another authority\'s synonym match (TRY 55040, through GBIF): Kew\'s own name, homotypic, a spelling Kew does not list; else left out', () => {
    expect(synonymRule(kew, 'Ruschia pungens', '3')).toEqual({ take: true, kind: 'same' });
    expect(synonymRule(kew, 'Mesembryanthemum pungens', '3')).toEqual({ take: true, kind: 'homotypic' });
    // a spelling Kew holds no row of, one letter from the page's own name (as "Robinia pseudacacia"): taken only from the
    // owner's list (his yes of 14 December 2026; r264c 1 reads the list itself)
    expect(synonymRule(kew, 'Ruschia pungen', '3', new Set([spellingPair('Ruschia pungen', 'Ruschia pungens')]))).toEqual({ take: true, kind: 'spelling' });
    expect(synonymRule(kew, 'Ruschia pungen', '3').take).toBe(false);
    const het = synonymRule(kew, 'Ruschia acuta', '3');
    expect(het.take).toBe(false);
    expect('why' in het && het.why).toMatch(/^heterotypic/);
    // far from the page's name and unknown to Kew: not guessed
    const far = synonymRule(kew, 'Ruschia longa', '3');
    expect('why' in far && far.why).toMatch(/^Kew holds no row of Ruschia longa/);
    expect(synonymRule(kew, 'Ruschia pungens', null).take).toBe(false);
  });
  it('the e-Flora\'s name is read apart from its author', () => {
    expect(splitAuthor('Ruschia pungens (A.Berger) H.Jacobsen')).toEqual({ name: 'Ruschia pungens', author: '(A.Berger) H.Jacobsen' });
    expect(splitAuthor('Aloe ferox Mill.')).toEqual({ name: 'Aloe ferox', author: 'Mill.' });
    expect(splitAuthor('Ruschia pungens var. minor L.Bolus')).toEqual({ name: 'Ruschia pungens var. minor', author: 'L.Bolus' });
    expect(splitAuthor('Aloe × spinosissima Jahand.')).toEqual({ name: 'Aloe × spinosissima', author: 'Jahand.' });
  });
});

describe('r255a 2: the native rule', () => {
  const n = (areas: string[], regions: string[]) => ({ areas: new Set(areas), regions: new Set(regions) });
  it('the e-Flora keeps southern Africa\'s natives; an introduced plant has no native area there', () => {
    expect(nativeHere('eflora', n(['NAM'], ['27']))).toBe(true); // native only to Namibia
    expect(nativeHere('eflora', n(['CPP', 'NAT'], ['27']))).toBe(true);
    expect(nativeHere('eflora', n(['BZE', 'BZL'], ['84']))).toBe(false); // the jacaranda: native to Brazil, introduced in the Cape
    expect(nativeHere('eflora', undefined)).toBe(false);
  });
  it('AusTraits keeps Australia\'s natives (Kew\'s region 50)', () => {
    expect(nativeHere('austraits', n(['NSW'], ['50']))).toBe(true);
    expect(nativeHere('austraits', n(['NZN'], ['51']))).toBe(false);
  });
});

describe('r255a 3: the e-Flora\'s sentence, quoted whole', () => {
  it('the first sentence when it states a height', () => {
    const d = 'Perennial shrub, succulent, 1.0-2.5 m high, much branched. Leaves opposite, 20-40 mm long. Flowers white.';
    expect(heightSentence(d)).toBe('Perennial shrub, succulent, 1.0-2.5 m high, much branched.');
  });
  it('a later sentence when the first states none', () => {
    const d = 'Succulent shrublet, much branched, c. 3 cm diam. Plants up to 15 cm tall, forming mats. Flowers pink.';
    expect(heightSentence(d)).toBe('Plants up to 15 cm tall, forming mats.');
  });
  it('no sentence when none states a height; a length is not a height', () => {
    expect(heightSentence('Leaves 20-40 mm long, glabrous. Flowers solitary, 15 mm diam.')).toBe(null);
    expect(statesHeight('Stems up to 5 m long.')).toBe(false);
  });
  it('a flora\'s abbreviations do not end a sentence', () => {
    expect(sentences('Tree, ca. 8 m high, alt. 300 m. Bark grey.')).toEqual(['Tree, ca. 8 m high, alt. 300 m.', 'Bark grey.']);
  });
});

it('r417: only an e-Flora text whose own citation is marked [CC BY] is taken (reply 117)', () => {
  expect(ccByMarked('An author. 2020. A work. [CC BY]')).toBe(true);
  for (const c of ['An author. 2020. A work. [All rights reserved]', 'An author. 2020. A work. [CC BY-SA]', 'An author. 2020. A work.', '', undefined]) expect(ccByMarked(c), String(c)).toBe(false);
});

describe('r255a 4: the TRY figure is the file\'s', () => {
  it('a row keeps the value as written, the count beside it, and its source\'s version and licence', () => {
    const r: SizeRow = { key: 'k339841', page: 'Welwitschia mirabilis', source: 'try', kind: 'number', value: '0.77', unit: 'm', what: 'species mean', count: '0', reference: '', asGiven: 'Welwitschia mirabilis', how: 'strict', read: '2026-12-11' };
    const cells = tableLine(r).split('\t');
    expect(cells).toHaveLength(TABLE_HEAD.length);
    expect(cells[TABLE_HEAD.indexOf('value')]).toBe('0.77');
    expect(cells[TABLE_HEAD.indexOf('count')]).toBe('0');
    expect(cells[TABLE_HEAD.indexOf('licence')]).toBe('CC BY');
    expect(cells[TABLE_HEAD.indexOf('version')]).toContain('10.17871/TRY.81');
  });
});

describe('r255a 5: the unit slips and the disagreements (SIZE-2 105)', () => {
  const r = (source: SizeRow['source'], value: string, unit: string, what: SizeRow['what'], max?: string): SizeRow =>
    ({ key: 'k1', page: 'Testia made', source, kind: 'number', value, unit, what, max, reference: '', asGiven: 'Testia made', how: 'strict', read: '2026-12-12' });
  it('30 and 0.3 is a unit slip and a disagreement', () => {
    const rows = [r('try', '30', 'm', 'species mean'), r('austraits', '0.3', 'm', 'maximum', '0.3')];
    expect(unitSlips(rows)).toHaveLength(1);
    expect(unitSlips(rows)[0].why).toContain('100');
    expect(disagreements(rows)).toHaveLength(1);
  });
  it('centimetres are read as such: 150 cm and 1.4 m agree', () => {
    expect(metres(r('cactecodb', '150', 'cm', 'maximum'))).toBe(1.5);
    const rows = [r('cactecodb', '150', 'cm', 'maximum'), r('try', '1.4', 'm', 'species mean')];
    expect(unitSlips(rows)).toHaveLength(0);
  });
  it('a mean above a maximum is listed whatever the ratio; within three times otherwise is not', () => {
    const below = disagreements([r('try', '2', 'm', 'species mean'), r('austraits', '1.8', 'm', 'maximum', '1.8')]);
    expect(below).toHaveLength(1);
    expect(below[0].why).toBe('a maximum below a mean');
    expect(disagreements([r('try', '1', 'm', 'species mean'), r('austraits', '2.5', 'm', 'maximum', '2.5')])).toHaveLength(0);
    expect(unitSlips([r('try', '1', 'm', 'species mean'), r('austraits', '5', 'm', 'maximum', '5')])).toHaveLength(0);
  });
});

describe('r255a 6: the synonym matches the owner left out (12 December 2026)', () => {
  it('three names, each with its reason', () => {
    expect([...SYNONYM_LEFT_OUT.keys()].sort()).toEqual(['Begonia semperflorens', 'Pyrus caucasica', 'Rhododendron adansonii']);
    for (const why of SYNONYM_LEFT_OUT.values()) expect(why).toMatch(/the owner, 12 December 2026/);
  });
});
