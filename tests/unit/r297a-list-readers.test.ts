/**
 * Round 297 (the data hand-off's wave 1 and the lists of wave 2; docs/REVIEW-ROUND-297.md): the seven list sources'
 * descriptions, each a card (src/lib/dossier/list-cards.ts) and a reader (scripts/lists/descriptions.ts), as the
 * reviewer's reply 11 (17 December 2026) puts and words them. The tables are written by hand here; no source's file is
 * read. What each part proves:
 *
 * 1. The seven are described and none is shown: a build takes them only as a trial, each card is sound and of the open
 *    set, and each has its reader. Where a row stands, its label and the words of its credit are the card's, and are
 *    reply 11's.
 * 2. Storage organ (source 4): the four organs only; the source's "non-geophyte" draws nothing and is stored as held,
 *    not as none; a code with no word is not worded; a page of no monocot family is not asked.
 * 3. Growth form (source 6): drawn only where the form is not "free-standing".
 * 4. Brazil (source 7): a label and a value in two parts, the substrate and the vegetation; drawn only where the list
 *    itself gives the species as native; "Desconhecido" draws nothing; four vegetation types, then how many more; a
 *    name below species and a synonym are not read; a page Kew gives no Brazilian area is not asked.
 * 5. Recorded uses (source 9): GRIN's classes in the file's order, four at most; no line on a page where GRIN holds a
 *    poison class, none where the one use left is "ornamental"; the classes that are no uses left out; a class in no
 *    list is not worded.
 * 6. Naturalised (source 10): two parts, every area and those reported as invasive, by Kew's areas through the code
 *    GloNAF gives its regions: ten or fewer by name in the alphabet's order, more by Kew's continents with their counts;
 *    each area's name the name of its own page under /region/; a region with no area of its own said by name only where no area inside
 *    it is named; the POWO number carried for the name rule.
 * 7. EIVE (source 12): species rank only; each value a figure with what a higher value means; only pages Kew gives as
 *    native in Europe, whatever EIVE holds of another; two entries of one page draw neither.
 * 8. The loader stores a page the source holds and says nothing drawn of as not shown, a page outside a strict scope as not
 *    asked though the source holds it, and an entry of two parts as its lines.
 * 9. Each table /about/data prints is the table its reader words by, and the notes say where a source's words come
 *    from (rule 5).
 *
 * On 27396b7d (main before this round) it cannot pass: the readers and tables it imports are not there. Checked to
 * fail one change at a time on this round's code: see the round's record.
 */
import { describe as group, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { kewAllOf } from '../../scripts/lists/list-lib';
import { describe, loadRows, type Description, type PageEntry } from '../../scripts/lists/loader';
import { AREA_CONTINENT, AREA_NAME, BRAZIL_L3, CONTINENTS, EUROPE_L3, GLONAF_LINE, LIST_READERS, countryName, MONOCOT_FAMILIES, brazilRows, eiveRows, glonafRows, grinUseRows, organRows, supportRows } from '../../scripts/lists/descriptions';
import { LIST_CARDS } from '$dossier/list-cards';
import { BR_SUBSTRATE, BR_SUBSTRATE_TERMS, BR_VEGETATION, BR_VEGETATION_TERMS, DORMANCY, DORMANCY_TERMS, EIVE_DIMS, EIVE_TERMS, GLONAF_BY_CONTINENT, GLONAF_COUNTRY, GLONAF_COUNTRY_TERMS, GLONAF_STRETCH, GLONAF_STRETCH_TERMS, GRIN_LEFT_OUT, GRIN_POISON, GRIN_TERMS, GRIN_USES, ORGAN, ORGAN_TERMS, SUPPORT, SUPPORT_TERMS } from '$dossier/list-terms';
import { cardFaults, listRows, rowSpecs, NOT_ASKED, NOT_SHOWN, OPEN_LICENCES } from '$dossier/lists';
import { REGIONS, regionOf } from '$lib/browse/tdwg';
import levels from '$lib/browse/tdwg-levels.json';
import type { Places } from '../../scripts/lists/list-lib';

const reader = (id: string) => { const r = LIST_READERS.find((x) => x.id === id); if (!r) throw new Error(`no reader ${id}`); return r; };
const card = (id: string) => LIST_CARDS.find((c) => c.id === id)!;
const places = (native: string[], introduced: string[] = []): Places => ({ native: new Set(native), introduced: new Set(introduced), regions: new Set(), continents: new Set() });
const SEVEN = ['growth-form', 'storage-organ', 'seed-dormancy', 'grin-uses', 'brazil-flora', 'glonaf', 'eive'];
/** This round's seven among the cards, in the cards' order: a later round's card (another source, the UX-4 hand-off's four) is its own round's to test. */
const OWN = LIST_CARDS.filter((c) => SEVEN.includes(c.id));

group('r297a 1: seven descriptions, none shown', () => {
  it('the seven cards, each with its reader and no reader without a card', () => {
    expect(OWN.map((c) => c.id)).toEqual(SEVEN);
    expect(LIST_READERS.map((r) => r.id).filter((id) => SEVEN.includes(id)).sort()).toEqual([...SEVEN].sort());
    expect(LIST_READERS.map((r) => r.id).sort()).toEqual(LIST_CARDS.map((c) => c.id).sort());
    expect(describe(LIST_CARDS, LIST_READERS, 'open', SEVEN).map((d) => d.card.id)).toEqual(SEVEN);
  });
  // Round 323: the ultramafic map is shown (D108). Round 346: six of the seven are shown (D53, D147); GloNAF is not (it
  // waited for round 313's area names); round 348 shows it (L2). A build with no trial takes the shown cards and no other.
  it('all seven are shown (GloNAF since round 348), and a build with no trial takes the shown cards alone', () => {
    expect(LIST_CARDS.filter((c) => c.shown).map((c) => c.id)).toEqual(['growth-form', 'storage-organ', 'seed-dormancy', 'grin-uses', 'brazil-flora', 'glonaf', 'eive', 'eflora-habitat', 'eflora-flowering', 'soil-temperature', 'rock-usgs', 'rock-egdi', 'rock-ultramafic']);
    expect(describe(LIST_CARDS, LIST_READERS, 'open').map((d) => d.card.id)).toEqual(['growth-form', 'storage-organ', 'seed-dormancy', 'grin-uses', 'brazil-flora', 'glonaf', 'eive', 'eflora-habitat', 'eflora-flowering', 'soil-temperature', 'rock-usgs', 'rock-egdi', 'rock-ultramafic']);
  });
  it('each is sound, of the open set under an open licence, with its files\' sizes and sums and the day its licence was read', () => {
    for (const c of OWN) {
      expect(cardFaults(c), c.id).toEqual([]);
      expect(c.set, c.id).toBe('open');
      expect(OPEN_LICENCES.some((l) => c.licence.startsWith(l)), c.id).toBe(true);
      expect(c.licenceRead, c.id).toBe('2026-12-16');
      expect(c.url, c.id).toMatch(/^https:\/\//);
    }
  });
  const rows = OWN.flatMap((c) => rowSpecs(c).map((r) => ({ id: c.id + (r.key ? `-${r.key}` : ''), ...r })));
  it('where each row stands: reply 11\'s table of sections and order', () => {
    const by = (s: string) => rows.filter((r) => r.section === s).sort((a, b) => (a.order ?? 0) - (b.order ?? 0)).map((r) => r.id);
    expect(by('life')).toEqual(['growth-form']);
    expect(by('traits')).toEqual(['storage-organ', 'seed-dormancy']);
    expect(by('what')).toEqual(['grin-uses']);
    expect(by('wild')).toEqual(['glonaf-naturalised', 'glonaf-invasive', 'brazil-flora', 'eive']);
    for (const s of ['traits', 'what', 'wild']) { const o = rows.filter((r) => r.section === s).map((r) => r.order); expect(new Set(o).size, s).toBe(o.length); expect(o.every((x) => Number.isFinite(x)), s).toBe(true); }
    // The card's own section is its first row's: one place says where a source stands.
    for (const c of LIST_CARDS) expect(c.section, c.id).toBe(rowSpecs(c)[0].section);
  });
  it('each row\'s label and the words of its credit are reply 11\'s', () => {
    expect(Object.fromEntries(rows.map((r) => [r.id, [r.label, r.credit]]))).toEqual({
      'growth-form': ['Life form', '{Taseski et al. 2019}'],
      'storage-organ': ['Storage organ', '{Howard et al. 2019}'],
      'seed-dormancy': ['Seed dormancy', '{Rosbakh et al. 2023}'],
      'grin-uses': ['Recorded uses', '{GRIN Taxonomy}, version of 13 December 2026. A record of use, not advice that a plant is safe to eat or to use.'],
      'glonaf-naturalised': ['Naturalised', '{GloNAF 2.02}, by Kew’s areas'],
      'glonaf-invasive': ['Reported as invasive', '{GloNAF 2.02}'],
      'brazil-flora': ['In Brazil', '{Flora e Funga do Brasil}, v393.434 · {its terms put into English by a fixed table>/about/data#ls-terms-brazil-flora-0}'],
      eive: ['In Europe’s vegetation · indicator values, each on a scale of 0 to 10', '{EIVE 1.0}, Dengler et al. 2023 · where it is found in Europe’s vegetation, not what a plant needs']
    });
    expect(rows.find((r) => r.id === 'growth-form')!.form).toBe('under');
    expect(rows.find((r) => r.id === 'eive')!.form).toBe('figures');
  });
  it('a version a credit names is the version the card reads, so the two cannot part', () => {
    for (const [id, said] of [['grin-uses', '13 December 2026'], ['glonaf', '2.02'], ['brazil-flora', 'v393.434'], ['eive', '1.0']] as const) {
      expect(card(id).version, id).toContain(said);
      for (const r of rowSpecs(card(id))) expect(r.credit, id).toContain(said);
    }
    // The table the Brazilian row links is the card's first.
    expect(card('brazil-flora').terms![0]).toBe(BR_SUBSTRATE_TERMS);
  });
  it('no card says what none reads as: a source with no entry draws nothing where its row would be', () => {
    for (const c of LIST_CARDS) expect(c.none, c.id).toBeUndefined();
  });
  it('each card\'s line in "Lists asked for this page": the name, and the words of the cases that need their own', () => {
    expect(OWN.map((c) => c.asked?.name)).toEqual(['Growth form · Taseski et al. 2019', 'Storage organ · Howard et al. 2019', 'Seed dormancy · Rosbakh et al. 2023', 'Recorded uses · GRIN Taxonomy', 'Flora e Funga do Brasil', 'Naturalised range · GloNAF 2.02', 'Indicator values · EIVE 1.0']);
    // Why nothing is drawn on a page the list holds, after "not shown: ": the reviewer's reply 12, 1d.
    expect(card('growth-form').asked!.quiet).toBe('the list gives it as free-standing');
    expect(card('storage-organ').asked!.quiet).toBe('the list gives it as a non-geophyte');
    expect(card('grin-uses').asked!.quiet).toEqual(Array(4).fill('its uses in the list are not ones the site shows')); // round 429: the second is a food kept back; round 435: the third and fourth, a food below the species
    // Brazil's are two, since the build knows which; and a third for a plant whose origin the list does not state (rule 2).
    expect(card('brazil-flora').asked!.quiet).toEqual(['the list gives it as not native to Brazil', 'the list gives no substrate or vegetation for it', 'the list does not say whether it is native to Brazil']);
    // Round 348b: GloNAF's, for a page whose every area Kew gives as native (no row left to draw).
    expect(card('glonaf').asked!.quiet).toEqual(['every area it names Kew gives as native', 'every area it names Kew gives as native, in all or part']);
    // The lists that write no author beside a name, to which the owner's ruling of 17 December 2026 applies.
    expect(LIST_READERS.filter((r) => r.bare).map((r) => r.id)).toEqual(['growth-form', 'storage-organ', 'seed-dormancy', 'eive']);
    expect(card('storage-organ').asked!.covers).toBe('the list covers monocots only');
    // Every reader with a scope has the words for it, and every reader that holds pages undrawn the words for that.
    for (const r of LIST_READERS) { if (r.scope) expect(card(r.id).asked?.covers, r.id).toBeTruthy(); if (r.quiet) expect(card(r.id).asked?.quiet, r.id).toBeTruthy(); }
  });
});

group('r297a 2: storage organ (Howard et al. 2019)', () => {
  const r = reader('storage-organ');
  const rows = organRows([['species', 'bio1', 'geophyte_type'], ['Tulipa_gesneriana', '9.1', '0'], ['Crocus_sativus', '12', '1'], ['Iris_germanica', '11', '2'], ['Dioscorea_alata', '25', '3'], ['Poa_annua', '10', '4'], ['Musa_ignota', '22', '7'], ['', '1', '0']]);
  it('one row a species, the code said by the fixed table in the source\'s own words, the name with a space', () => {
    expect(rows).toEqual([{ name: 'Tulipa gesneriana', fact: 'bulb' }, { name: 'Crocus sativus', fact: 'corm' }, { name: 'Iris germanica', fact: 'rhizome' }, { name: 'Dioscorea alata', fact: 'tuber' }, { name: 'Poa annua', fact: 'non-geophyte' }, { name: 'Musa ignota', fact: 'code 7' }]);
  });
  it('the four organs are worded; "non-geophyte" is not, and is held rather than drawn', () => {
    expect(r.word(['bulb'])).toBe('bulb');
    expect(r.word(['rhizome', 'tuber'])).toBe('rhizome and tuber');
    expect(r.quiet!(['non-geophyte'])).toBe(true);
    expect(r.quiet!(['non-geophyte', 'bulb'])).toBe(false);
    expect(r.word(['non-geophyte', 'bulb'])).toBe('bulb');
    expect(r.word(['non-geophyte'])).toBeNull();
  });
  it('a code the table has no word for is not worded and not held as the default', () => {
    expect(r.quiet!(['code 7'])).toBe(false);
    expect(r.word(['code 7'])).toBeNull();
    expect(r.word(['bulb', 'code 7'])).toBeNull();
  });
  it('monocots only: a page of another family is not asked', () => {
    expect(r.scope!.has({ key: 'k1', family: 'Liliaceae' }, undefined)).toBe(true);
    expect(r.scope!.has({ key: 'k1', family: 'Cactaceae' }, undefined)).toBe(false);
    expect(r.scope!.has({ key: 'k1' }, undefined)).toBe(false);
    expect(MONOCOT_FAMILIES.size).toBe(80);
  });
});

group('r297a 3: growth form (Taseski et al. 2019)', () => {
  const r = reader('growth-form');
  it('the support column by the fixed table; the woodiness column is not read', () => {
    expect(supportRows([['sp', 'support', 'woodiness'], ['Hedera helix', 'C', 'W'], ['Quercus robur', 'F', 'W'], ['Ficus aurea', 'H', 'NA'], ['Odd one', 'Q', 'H']]))
      .toEqual([{ name: 'Hedera helix', fact: 'climber' }, { name: 'Quercus robur', fact: 'free-standing' }, { name: 'Ficus aurea', fact: 'hemiepiphyte' }, { name: 'Odd one', fact: 'code Q' }]);
  });
  it('drawn only where the form is not free-standing', () => {
    expect(r.quiet!(['free-standing'])).toBe(true);
    expect(r.word(['free-standing'])).toBeNull();
    expect(r.word(['climber'])).toBe('climber');
    expect(r.word(['free-standing', 'epiphyte', 'climber'])).toBe('epiphyte and climber');
    expect(r.quiet!(['free-standing', 'epiphyte'])).toBe(false);
    expect(r.word(['code Q'])).toBeNull();
  });
});

group('r297a 4: Brazil (Flora e Funga do Brasil)', () => {
  const r = reader('brazil-flora');
  const taxon = [
    'id\tkingdom\tgenus\tspecificEpithet\tinfraspecificEpithet\ttaxonRank\tscientificNameAuthorship\ttaxonomicStatus',
    '1\tPlantae\tCereus\tjamacaru\t\tESPECIE\tDC.\tNOME_ACEITO',
    '2\tPlantae\tHibiscus\trosa-sinensis\t\tESPECIE\tL.\tNOME_ACEITO',
    '3\tPlantae\tCereus\tjamacaru\tcalcirupicola\tSUB_ESPECIE\t(F.Ritter) N.P.Taylor & Zappi\tNOME_ACEITO',
    '4\tPlantae\tCereus\tvetus\t\tESPECIE\tHort.\tSINONIMO',
    '5\tFungi\tAgaricus\tfalsus\t\tESPECIE\tX.\tNOME_ACEITO',
    '6\tPlantae\tNudus\tsine\t\tESPECIE\tY.\tNOME_ACEITO'
  ].join('\n');
  const profile = [
    'id\tlifeForm\thabitat',
    '1\t{"lifeForm":["Árvore"],"habitat":["Rupícola","Terrícola"],"vegetationType":["Caatinga (stricto sensu)","Campo Rupestre","Campo rupestre"]}\t',
    '2\t{"habitat":["Terrícola"],"vegetationType":["Área Antrópica"]}\t',
    '3\t{"habitat":["Rupícola"]}\t',
    '4\t{"habitat":["Terrícola"]}\t',
    '5\t{"habitat":["Solo"]}\t',
    '6\t{"lifeForm":["Erva"]}\t'
  ].join('\n');
  const distribution = ['id\tlocationID\tcountryCode\testablishmentMeans', '1\tBR-BA\tBR\tNativa', '1\tBR-PE\tBR\tNativa', '2\tBR-RJ\tBR\tExótica'].join('\n');
  const rows = brazilRows({ taxon, profile, distribution });
  it('accepted species of plants with a substrate or a vegetation type: a subspecies, a synonym, a fungus and a species with neither are not read', () => {
    expect([...new Set(rows.map((x) => x.name))]).toEqual(['Cereus jamacaru', 'Hibiscus rosa-sinensis']);
    expect(rows.filter((x) => x.name === 'Cereus jamacaru')).toEqual([
      { name: 'Cereus jamacaru', author: 'DC.', fact: 'origin: Nativa' },
      { name: 'Cereus jamacaru', author: 'DC.', fact: 'substrate: Rupícola' },
      { name: 'Cereus jamacaru', author: 'DC.', fact: 'substrate: Terrícola' },
      { name: 'Cereus jamacaru', author: 'DC.', fact: 'vegetation: Caatinga (stricto sensu)' },
      { name: 'Cereus jamacaru', author: 'DC.', fact: 'vegetation: Campo Rupestre' },
      { name: 'Cereus jamacaru', author: 'DC.', fact: 'vegetation: Campo rupestre' }
    ]);
  });
  const facts = (name: string) => rows.filter((x) => x.name === name).map((x) => x.fact);
  it('a label and a value in two parts, not a sentence: the substrate, then the vegetation, each term once', () => {
    expect(r.word(facts('Cereus jamacaru'))).toEqual(['Substrate: on rock; terrestrial.', 'Vegetation: Caatinga, campo rupestre.']);
    expect(r.word(['origin: Nativa', 'substrate: Epífita'])).toEqual(['Substrate: as an epiphyte.', '']);
    expect(r.word(['origin: Nativa', 'vegetation: Restinga'])).toEqual(['', 'Vegetation: Restinga.']);
    // "Terrestrial" is said like any other: nothing reads "it grows on the ground".
    expect(r.word(['origin: Nativa', 'substrate: Terrícola'])).toEqual(['Substrate: terrestrial.', '']);
  });
  // Round 346 (the reviewer's reply 56, 2): the entry holds every type; the card's row shows four and opens the rest.
  it('every vegetation type in the list\'s own order', () => {
    const veg = ['Restinga', 'Manguezal', 'Carrasco', 'Palmeiral', 'Campinarana', 'Cerrado (lato sensu)'].map((v) => `vegetation: ${v}`);
    expect(r.word(['origin: Nativa', ...veg.slice(0, 4)])).toEqual(['', 'Vegetation: Restinga, mangrove, Carrasco, palm grove.']);
    expect(r.word(['origin: Nativa', ...veg])).toEqual(['', 'Vegetation: Restinga, mangrove, Carrasco, palm grove, Campinarana, Cerrado.']);
  });
  it('drawn only where the list gives the species as native to Brazil', () => {
    // Which of the card's reasons: 0 the list gives it as not native, 2 the list does not say.
    expect(r.quiet!(facts('Hibiscus rosa-sinensis'))).toBe(0);
    expect(r.quiet!(['origin: not stated', 'substrate: Terrícola'])).toBe(2);
    expect(r.quiet!(facts('Cereus jamacaru'))).toBe(false);
  });
  it('the list\'s "Desconhecido" draws nothing: alone it is held, beside a vegetation type it is left out', () => {
    expect(r.quiet!(['origin: Nativa', 'substrate: Desconhecido'])).toBe(1);
    expect(r.word(['origin: Nativa', 'substrate: Desconhecido', 'vegetation: Cerrado (lato sensu)'])).toEqual(['', 'Vegetation: Cerrado.']);
  });
  it('a substrate the table has no words for is not worded; a vegetation type with none keeps the list\'s own name', () => {
    expect(r.word(['origin: Nativa', 'substrate: Novo termo'])).toBeNull();
    expect(r.word(['origin: Nativa', 'substrate: Corticícola'])).toBeNull(); // a moss's substrate: no word chosen yet
    expect(r.word(['origin: Nativa', 'substrate: Terrícola', 'vegetation: Vegetação Nova'])).toEqual(['Substrate: terrestrial.', 'Vegetation: Vegetação Nova.']);
  });
  it('a page Kew gives no Brazilian area, native or introduced, is not asked; the list is not held to Kew\'s range beyond that', () => {
    expect([...BRAZIL_L3].sort()).toEqual(['BZC', 'BZE', 'BZL', 'BZN', 'BZS']);
    expect(r.scope!.has({ key: 'k1' }, places(['BZE']))).toBe(true);
    expect(r.scope!.has({ key: 'k1' }, places(['MXC'], ['BZL']))).toBe(true);
    expect(r.scope!.has({ key: 'k1' }, places(['MXC']))).toBe(false);
    expect(r.scope!.has({ key: 'k1' }, undefined)).toBe(false);
    expect(r.scope!.strict).toBeUndefined();
  });
});

group('r297a 5: recorded uses (GRIN Taxonomy)', () => {
  const r = reader('grin-uses');
  const names = [['ID', 'parentID', 'basionymID', 'rank', 'scientificName', 'authorship', 'status'],
    ['1', '', '', 'species', 'Ginkgo biloba', 'L.', ''], ['2', '', '', 'species', 'Nerium oleander', 'L.', ''], ['3', '', '', 'genus', 'Nerium', 'L.', ''],
    ['4', '', '', 'species', 'Nerium odorum', 'Aiton', 'synonym'], ['5', '', '', 'species', 'Datura stramonium', 'L.', ''], ['6', '', '', 'subspecies', 'Beta vulgaris subsp. maritima', '(L.) Arcang.', ''],
    ['7', '', '', 'species', 'Salvia rosmarinus', 'Spenn.', '']];
  const props = [['taxonID', 'property', 'value'],
    ['1', 'Economic Use - Environmental', 'ornamental'], ['1', 'Economic Use - Environmental', 'shade/shelter'], ['1', 'Economic Use - Human food', 'seeds'], ['1', 'Economic Use - Environmental', 'ornamental'],
    ['2', 'Economic Use - Environmental', 'ornamental'], ['2', 'Economic Use - Vertebrate poisons', 'mammals'], ['2', 'Economic Use - Medicines', 'folklore'],
    ['3', 'Economic Use - Materials', 'wood'], ['4', 'Economic Use - Materials', 'wood'], ['6', 'Economic Use - Human food', 'vegetable'],
    ['5', 'Economic Use - Weed', 'potential seed contaminant'], ['5', 'Economic Use - Environmental', 'ornamental'],
    ['7', 'Economic Use - Food additives', 'flavoring'], ['7', 'Economic Use - Materials', 'essential oils'], ['7', 'Economic Use - Bee plants', 'honey production'], ['7', 'Economic Use - Medicines', 'folklore'], ['7', 'Economic Use - Environmental', 'ornamental'], ['7', 'Economic Use - Weed', 'x']];
  const rows = grinUseRows(names, props);
  const facts = (name: string) => [...new Set(rows.filter((x) => x.name === name).map((x) => x.fact))];
  it('accepted names of species rank only: a use of a genus, a subspecies or a synonym is given to no species', () => {
    expect([...new Set(rows.map((x) => x.name))]).toEqual(['Ginkgo biloba', 'Nerium oleander', 'Datura stramonium', 'Salvia rosmarinus']);
    expect(rows[0]).toEqual({ name: 'Ginkgo biloba', author: 'L.', fact: 'Environmental: ornamental' });
  });
  it('GRIN\'s classes in the file\'s order and GRIN\'s spelling, each with its kinds; "ornamental" stays where other uses stand', () => {
    expect(r.word(facts('Ginkgo biloba'))).toBe('environmental (ornamental, shade/shelter); human food (seeds)');
    expect(r.quiet!(facts('Ginkgo biloba'))).toBe(false);
  });
  it('four classes at most on the line, then how many more; a class that is no use is not counted', () => {
    expect(r.word(facts('Salvia rosmarinus'))).toBe('food additives (flavoring); materials (essential oils); bee plants (honey production); medicines (folklore) and 1 more class');
    expect(r.word([...facts('Salvia rosmarinus'), 'Fuels: charcoal'])).toBe('food additives (flavoring); materials (essential oils); bee plants (honey production); medicines (folklore) and 2 more classes');
  });
  it('no use at all on a page where GRIN holds a poison class (call 1): held, never drawn in part', () => {
    expect(GRIN_POISON).toEqual(['Vertebrate poisons', 'Non-vertebrate poisons']);
    expect(r.quiet!(facts('Nerium oleander'))).toBe(true);
    expect(r.quiet!(['Medicines: folklore', 'Non-vertebrate poisons: insects'])).toBe(true);
    // And were such facts to reach the wording, they are not worded: the class is in no list the row names.
    expect(r.word(facts('Nerium oleander'))).toBeNull();
    for (const c of GRIN_POISON) { expect(GRIN_USES, c).not.toContain(c); expect(c in GRIN_LEFT_OUT, c).toBe(false); }
  });
  it('no line where the one use left is "environmental (ornamental)", or where GRIN holds only classes that are no uses', () => {
    expect(r.quiet!(facts('Datura stramonium'))).toBe(true); // a weed, and ornamental
    expect(r.quiet!(['Environmental: ornamental'])).toBe(true);
    expect(r.quiet!(['Weed: x', 'CITES Appendix II: y'])).toBe(true);
    expect(r.quiet!(['Environmental: shade/shelter'])).toBe(false);
    expect(r.quiet!(['Environmental: ornamental', 'Environmental: shade/shelter'])).toBe(false);
  });
  it('a class in no list is not worded, so a later version\'s class is seen in the build before a page', () => {
    expect(r.word(['Environmental: shade/shelter', 'Novel class: thing'])).toBeNull();
    expect(r.quiet!(['Novel class: thing'])).toBe(false);
  });
});

group('r297a 6: naturalised (GloNAF)', () => {
  const r = reader('glonaf');
  const taxon = [['id', 'taxon_corrected', 'powo_id_orig', 'accepted_plant_name_id', 'wcvp_taxon_rank'], ['10', 'Nerium oleander', '81229-1', '136837', 'Species'], ['11', 'Acer palmatum', 'NA', '2616027', 'Species'], ['12', '', 'NA', '', '']];
  // As glonaf_region.csv writes them: a whole country has its own code and a TDWG code that is no Kew area ("000-31").
  const region = [['id', 'code', 'name', 'tdwg4_id', 'parent_id'],
    ['1', 'USA', 'United States of America (the)', '000-31', ''], ['2', 'USA.CA', 'California', 'CAL-OO', '1'], ['3', 'USA.HI', 'Hawaii', 'HAW-HI', '1'], ['4', 'ARM', 'Armenia', 'TCS-AR', ''],
    ['5', 'AUS', 'Australia', '000-11', ''], ['6', 'AUS.NSW', 'New South Wales, Australia', 'NSW-NS', '5'], ['7', 'STM', 'St. Martin (island)', '000-38', ''], ['8', 'MAF', 'Saint-Martin (French part)', '000-40', '7'],
    ['9', 'USA.CON', 'United States of America, contiguous (without Alaska and Hawaii)', '000-33', '1'], ['20', 'CHN.THK', 'China incl. Taiwan and Hong Kong', '000-44', ''], ['21', 'CHN', 'China', '000-15', '20']];
  const flora = [['taxon_wcvp_id', 'status', 'region_id'],
    ['10', 'Naturalized', '1'], ['10', 'Naturalized', '2'], ['10', 'Invasive', '3'], ['10', 'Naturalized', '6'], ['10', 'Invasive', '7'], ['10', 'Invasive', '8'],
    ['11', 'Naturalized', '4'], ['11', 'Invasive', '9'], ['12', 'Naturalized', '4'], ['99', 'Naturalized', '4'], ['10', 'Naturalized', '404'], ['11', 'Naturalized', '21'], ['11', 'Naturalized', '20']];
  const rows = glonafRows(taxon, region, flora);
  const facts = (name: string) => [...new Set(rows.filter((x) => x.name === name).map((x) => x.fact))];
  it('a row a name in a region, with the POWO number of the name where GloNAF gives one; a row of no name or no region is not read', () => {
    expect(rows.length).toBe(10);
    expect(rows[1]).toEqual({ name: 'Nerium oleander', ipni: '81229-1', fact: 'naturalised\u0001CAL' });
    expect(rows.find((x) => x.name === 'Acer palmatum')!.ipni).toBeUndefined();
  });
  it('round 451: the areas a list by region reads: Kew\'s own, less the native ones; a whole country only where it is one area', () => {
    expect(r.areas!(facts('Nerium oleander'))).toEqual({ all: ['CAL', 'HAW', 'NSW'], invasive: ['HAW'] }); // "the United States" says nothing of one state
    expect(r.areas!(facts('Nerium oleander'), { native: new Set(['CAL']) } as never)).toEqual({ all: ['HAW', 'NSW'], invasive: ['HAW'] });
    expect(r.areas!(['naturalised\u0001c:DE', 'invasive\u0001c:DE', 'naturalised\u0001x:STM'])).toEqual({ all: ['GER'], invasive: ['GER'] });
  });
  it('where a region is: the Kew area it lies in; else the country it or a parent is; else its topmost parent, by no name', () => {
    expect(facts('Nerium oleander')).toEqual(['naturalised\u0001c:US', 'naturalised\u0001CAL', 'invasive\u0001HAW', 'naturalised\u0001NSW', 'invasive\u0001x:STM']);
    // The contiguous United States is no Kew area and no country: its parent is one. China's parent is no country: China is.
    expect(facts('Acer palmatum')).toEqual(['naturalised\u0001TCS', 'invasive\u0001c:US', 'naturalised\u0001c:CN', 'naturalised\u0001x:CHN.THK']);
    for (const [, iso, name] of GLONAF_COUNTRY) expect(countryName(iso), iso).toBe(name);
  });
  it('two parts: every area GloNAF lists it for, and those it reports as invasive, by Kew\'s names in the alphabet\'s order', () => {
    expect(AREA_NAME.get('GAM')).toBe('Gambia'); // Kew's name since round 313 ("The Gambia" before)
    // The United States as a whole adds nothing beside its states. St. Martin, which GloNAF draws its own way and its
    // table lists twice (the island and its French part), is one region, said after Kew's areas in GloNAF's words.
    expect(r.word(facts('Nerium oleander'))).toEqual(['California, Hawaii, New South Wales; and in GloNAF’s own regions: St. Martin (island)', 'Hawaii; and in GloNAF’s own regions: St. Martin (island)']);
  });
  it('a country as a whole, by the site\'s own name, among the areas and only where none of its areas is on that row', () => {
    expect(r.word(facts('Acer palmatum'))).toEqual(['China, Transcaucasus, United States; and in GloNAF’s own regions: China incl. Taiwan and Hong Kong', 'United States']);
    // Naturalised in California and invasive in the country as a whole: the first row names the state alone, the second the country.
    expect(r.word(['naturalised\u0001CAL', 'invasive\u0001c:US'])).toEqual(['California', 'United States']);
    // A country with no area of its own lies in another's: Azerbaijan adds nothing beside Transcaucasus.
    expect(r.word(['naturalised\u0001TCS', 'naturalised\u0001c:AZ'])).toEqual(['Transcaucasus', '']);
    expect(r.word(['naturalised\u0001c:AZ'])).toEqual(['Azerbaijan', '']);
    // No name of the row is GloNAF's label: a country GloNAF writes "(the)" after, a name with a comma, an open bracket.
    for (const [, iso] of GLONAF_COUNTRY) expect((r.word([`naturalised\u0001c:${iso}`]) as string[])[0]).not.toMatch(/,|\(|\)/);
    expect(GLONAF_LINE.between).toBe(', ');
  });
  const many = ['CAL', 'HAW', 'NSW', 'FLA', 'REU', 'VIC', 'NZN', 'GRB', 'SPA', 'TCS', 'GAM', 'CPV'].map((c) => `naturalised\u0001${c}`);
  it('ten areas or fewer: all of them by name, Kew\'s first and then GloNAF\'s own regions in its words (the reviewer\'s reply 18); both kinds count toward the ten', () => {
    expect(GLONAF_LINE.show).toBe(10);
    expect(r.word(many.slice(0, 10))).toEqual(['California, Florida, Great Britain, Hawaii, New South Wales, New Zealand North, Réunion, Spain, Transcaucasus, Victoria', '']);
    expect(r.word([...many.slice(0, 9), 'naturalised\u0001x:STM'])).toEqual(['California, Florida, Great Britain, Hawaii, New South Wales, New Zealand North, Réunion, Spain, Victoria; and in GloNAF’s own regions: St. Martin (island)', '']);
    // The reply's own row, Aloe vera's: five areas of Kew's and three regions of GloNAF's, eight in all.
    const aloe = ['ARU', 'CUB', 'LEE', 'NLA', 'PUE', 'x:STM', 'x:VGI', 'x:CHN.THK'].map((c) => `invasive\u0001${c}`);
    expect((r.word(aloe) as string[])[1]).toBe(`Aruba, Cuba, ${AREA_NAME.get('LEE')}, Netherlands Antilles, Puerto Rico; and in GloNAF’s own regions: China incl. Taiwan and Hong Kong, St. Martin (island), Virgin Islands`);
    // Eight areas of Kew's and three of GloNAF's are eleven: by continent, no name of either kind.
    expect((r.word([...many.slice(0, 8), 'naturalised\u0001x:STM', 'naturalised\u0001x:VGI', 'naturalised\u0001x:CHN.THK']) as string[])[0]).toBe('11 areas: Australasia 3, Northern America 2, Southern America 2, Europe 1, Africa 1, Asia-Temperate 1, Pacific 1');
    // A region the fixed table does not hold is counted and not guessed at.
    expect(r.word(['naturalised\u0001CAL', 'naturalised\u0001x:ZZZ'])).toEqual(['California; and 1 of GloNAF’s regions the tables do not name', '']);
    expect(r.word(['naturalised\u0001x:ZZZ', 'naturalised\u0001x:STM'])).toEqual(['In GloNAF’s own regions: St. Martin (island); and 1 of GloNAF’s regions the tables do not name', '']);
    expect(r.word(['naturalised\u0001x:ZZZ'])).toEqual(['1 of GloNAF’s regions the tables do not name', '']);
  });
  it('more than ten (reply 12, 1a): the count, then Kew\'s continents with theirs, the largest first and Kew\'s order between equals; no area\'s name', () => {
    expect(CONTINENTS).toEqual(['Europe', 'Africa', 'Asia-Temperate', 'Asia-Tropical', 'Australasia', 'Pacific', 'Northern America', 'Southern America', 'Antarctic']);
    expect(r.word(many.slice(0, 11))).toEqual(['11 areas: Australasia 3, Europe 2, Africa 2, Northern America 2, Asia-Temperate 1, Pacific 1', '']);
    expect(r.word(many)).toEqual(['12 areas: Africa 3, Australasia 3, Europe 2, Northern America 2, Asia-Temperate 1, Pacific 1', '']);
    // A region GloNAF draws its own way and a whole country are each counted in the continent the fixed tables give.
    expect(r.word([...many, 'naturalised\u0001x:STM', 'naturalised\u0001c:JP'])).toEqual(['14 areas: Africa 3, Australasia 3, Europe 2, Asia-Temperate 2, Northern America 2, Pacific 1, Southern America 1', '']);
    // A whole country beside one of its own areas is not an area more.
    expect(r.word([...many, 'naturalised\u0001c:US'])).toEqual(r.word(many));
    // A region of a later version, in neither table: counted, and said to be in no continent of the tables; never guessed.
    expect((r.word([...many, 'naturalised\u0001x:NEW'])as string[])[0]).toBe('13 areas: Africa 3, Australasia 3, Europe 2, Northern America 2, Asia-Temperate 1, Pacific 1, 1 in no continent of the tables');
    // Each row is counted by itself: a long first row and a short second.
    expect(r.word([...many, 'invasive\u0001HAW'])).toEqual(['12 areas: Africa 3, Australasia 3, Europe 2, Northern America 2, Asia-Temperate 1, Pacific 1', 'Hawaii']);
    for (const w of [r.word(many), r.word(many.slice(0, 11))]) for (const name of AREA_NAME.values()) expect((w as string[])[0].includes(name) && !CONTINENTS.includes(name), name).toBe(false);
  });
  it('the credit of a row counted by continent says so, on either row; a row of names keeps reply 11\'s credit', () => {
    const c = card('glonaf');
    const now = { v: 1 as const, set: 'open' as const, read: '2026-12-17-0badf00d', day: '2026-12-17', shards: 4, sources: [{ id: c.id, version: c.version }] };
    const all = { what: 'drawn', wild: 'drawn', flower: 'drawn', brief: 'drawn', life: 'drawn', traits: 'drawn', cold: 'drawn', names: 'drawn', asked: 'drawn', ground: 'drawn' } as const;
    const credits = (facts: string[]) => listRows({ cards: [{ ...c, shown: true }], now, entries: { glonaf: (r.word(facts) as string[]).join('\n') } }, all).map((x) => x.credit);
    expect(credits(['naturalised\u0001CAL', 'invasive\u0001CAL'])).toEqual(['{GloNAF 2.02}, by Kew’s areas', '{GloNAF 2.02}']);
    expect(credits([...many, ...many.map((m) => m.replace('naturalised', 'invasive'))])).toEqual(['{GloNAF 2.02}, by Kew’s areas and continents', '{GloNAF 2.02}, by Kew’s areas and continents']);
    expect(credits([...many, 'invasive\u0001CAL'])).toEqual(['{GloNAF 2.02}, by Kew’s areas and continents', '{GloNAF 2.02}']);
    expect(new RegExp(GLONAF_BY_CONTINENT).test('12 areas: Africa 3')).toBe(true);
    expect(new RegExp(GLONAF_BY_CONTINENT).test('California, Hawaii and 12 areas: x')).toBe(false);
  });
  it('every name a row can draw is a name of the site\'s own (reply 12, 1b): an area\'s the name of its page under /region/, letter for letter', () => {
    // Kew's level-3 areas: the name on the row is the heading of the area's own page, whatever that heading is. No
    // name is written here: the site's table names 15 of the 369 areas otherwise than Kew's file of today does
    // ("Leeward Is. AB Ant" for Kew's "Leeward Is.": the reviewer's reply 17), and when a heading is set right the row
    // follows it.
    expect(AREA_NAME.size).toBe(levels.l3.length);
    for (const [code, name] of AREA_NAME) { const page = regionOf(code); expect(page?.level, code).toBe(3); expect(name, code).toBe(page!.label); expect(page!.slug, code).toBeTruthy(); }
    // Kew's continents: the names of the nine continent pages, and every area is in one.
    const continentPages = [...REGIONS.values()].filter((x) => x.level === 1).map((x) => x.label);
    expect([...CONTINENTS].sort()).toEqual([...continentPages].sort());
    for (const [code, continent] of AREA_CONTINENT) expect(CONTINENTS, code).toContain(continent);
    // A whole country: the site's own name of it, and a continent that holds at least one of its areas.
    const countries = levels.countries as Record<string, { name: string; own: string[]; main: string[]; also: string[] }>;
    for (const [code, iso, name, continent] of GLONAF_COUNTRY) {
      expect(countries[iso]?.name, code).toBe(name);
      expect([...countries[iso].own, ...countries[iso].main, ...countries[iso].also].map((a) => AREA_CONTINENT.get(a)), code).toContain(continent);
    }
    expect(new Set(GLONAF_COUNTRY.map((x) => x[0])).size).toBe(29);
    // A region of GloNAF's own drawing: on a short row its name as the fixed table says it, GloNAF's words or their
    // start before a bracket; a continent of Kew's for a long one.
    for (const [code, label, continent, said] of GLONAF_STRETCH) {
      expect(CONTINENTS, code).toContain(continent);
      const w = r.word([`naturalised\u0001x:${code}`, 'naturalised\u0001CAL']) as string[];
      expect(w[0], code).toBe(`California; and in GloNAF’s own regions: ${said ?? label}`);
      // Round 348: no name a short row draws holds a comma, since the row parts its names by commas ("Okhota, Russia"
      // would read as two places); a name is GloNAF's, its start before a bracket, or its commas made a bracket.
      expect(said ?? label, code).not.toContain(',');
      if (said && !code.startsWith('RUS.')) expect(label.startsWith(`${said} (`), code).toBe(true);
    }
    expect(Object.fromEntries(GLONAF_STRETCH.filter((x) => x[0].startsWith('RUS.')).map((x) => [x[1], x[3]]))).toEqual({
      'Anyui, Russia': 'Anyui (Russia)', 'Anadyr-Penzhina, Russia': 'Anadyr-Penzhina (Russia)', 'Koryakia, Russia': 'Koryakia (Russia)',
      'Okhota, Russia': 'Okhota (Russia)', 'Russian Far East, temperate part, Russia': 'Russian Far East (temperate part)'
    });
    expect(GLONAF_STRETCH.filter((x) => x[3]).map((x) => x[3])).toEqual(['French Subantarctic Islands', 'Anyui (Russia)', 'Anadyr-Penzhina (Russia)', 'Koryakia (Russia)', 'Okhota (Russia)', 'Russian Far East (temperate part)', 'Virgin Islands']);
    expect(new Set(GLONAF_STRETCH.map((x) => x[0])).size).toBe(16);
  });
  it('not reported as invasive: the second part is empty, and its row is not drawn; nothing at all is not worded', () => {
    expect(r.word(['naturalised\u0001c:JP'])).toEqual(['Japan', '']);
    expect(r.word([])).toBeNull();
  });
  it('only regions GloNAF draws its own way: the row says whose they are, then names them', () => {
    expect(r.word(['naturalised\u0001x:STM'])).toEqual(['In GloNAF’s own regions: St. Martin (island)', '']);
    expect(r.word(['naturalised\u0001x:STM', 'invasive\u0001x:BOR'])).toEqual(['In GloNAF’s own regions: Borneo, St. Martin (island)', 'In GloNAF’s own regions: Borneo']);
  });
});

group('r297a 7: EIVE', () => {
  const r = reader('eive');
  const head = ['TaxonConcept', 'TaxonRank', 'EIVEres-M', 'EIVEres-M.n', 'EIVEres-N', 'EIVEres-N.n', 'EIVEres-R', 'EIVEres-R.n', 'EIVEres-L', 'EIVEres-L.n', 'EIVEres-T', 'EIVEres-T.n'];
  const rows = eiveRows([head,
    ['Nerium oleander', 'Species', '5.46', '3', '4.44', '2', '6.7', '2', '8.71', '4', '7.65', '4'],
    ['Picea pungens', 'Species', '5', '1', '4.9', '1', 'NA', '0', '6.2', '1', '4.5', '1'],
    ['Festuca ovina subsp. ovina', 'Subspecies', '3', '1', '2', '1', '4', '1', '7', '1', '5', '1'],
    ['Rubus fruticosus aggr.', 'Species Aggregate', '5', '1', '5', '1', '5', '1', '5', '1', '5', '1'],
    ['Nullus valor', 'Species', 'NA', '0', 'NA', '0', '', '0', 'NA', '0', 'NA', '0']]);
  it('rows of species rank only; each value a figure to one decimal with what a higher one means; a value the file lacks left out', () => {
    expect(rows).toEqual([
      { name: 'Nerium oleander', fact: 'Moisture=5.5=higher: wetter ground|Nitrogen=4.4=higher: more fertile ground|Soil reaction=6.7=higher: more alkaline ground|Light=8.7=higher: more open sites|Temperature=7.7=higher: warmer sites' },
      { name: 'Picea pungens', fact: 'Moisture=5.0=higher: wetter ground|Nitrogen=4.9=higher: more fertile ground|Light=6.2=higher: more open sites|Temperature=4.5=higher: warmer sites' }
    ]);
  });
  it('the entry is the figures as read: no word such as "alkaline" is put on the plant', () => {
    expect(r.word([rows[0].fact])).toBe(rows[0].fact);
    expect(r.word([])).toBeNull();
  });
  it('two of EIVE\'s names that reach one page with other values: neither is drawn, and the entry says why', () => {
    expect(r.word([rows[0].fact, rows[1].fact])).toBe(NOT_SHOWN.twoEntries);
  });
  it('only pages Kew gives as native somewhere in Europe (call 2), and strictly so', () => {
    expect(EUROPE_L3.size).toBe(41);
    for (const c of ['GRB', 'SPA', 'TUE', 'RUS', 'KRY']) expect(EUROPE_L3.has(c), c).toBe(true);
    for (const c of ['TUR', 'TCS', 'MOR', 'CAL']) expect(EUROPE_L3.has(c), c).toBe(false);
    expect(r.scope!.strict).toBe(true);
    expect(r.scope!.has({ key: 'k1' }, places(['SPA']))).toBe(true);
    expect(r.scope!.has({ key: 'k1' }, places(['CAL', 'GRB']))).toBe(true);
    expect(r.scope!.has({ key: 'k1' }, places(['CAL'], ['GRB']))).toBe(false); // introduced in Europe, native elsewhere
    expect(r.scope!.has({ key: 'k1' }, places(['CAL'], ['NSW']))).toBe(false);
    expect(r.scope!.has({ key: 'k1' }, undefined)).toBe(false);
  });
  // Round 327 (the reviewer's reply 23): a page with no wild range heads its section "Where it is recorded", and a list's
  // rows are drawn there. EIVE's cannot be: it needs a native area in Europe, and such a page has no native area at all.
  it('a page with no wild range is never asked, whatever it holds as introduced; and every fixture page is asked only where a native area is European', () => {
    expect(r.scope!.has({ key: 'k1' }, places([]))).toBe(false);
    expect(r.scope!.has({ key: 'k1' }, places([], ['GRB', 'SPA', 'FRA']))).toBe(false);
    const dirs = ['fixtures/dossiers/s/v3', 'fixtures/dossiers/layout'];
    let pages = 0, noRange = 0;
    for (const dir of dirs) for (const f of readdirSync(dir).filter((x) => /^k\d+\.json$/.test(x))) {
      const d = JSON.parse(readFileSync(join(dir, f), 'utf8')) as { distribution?: { native?: Array<{ code: string }>; introduced?: Array<{ code: string }> } };
      const native = (d.distribution?.native ?? []).map((a) => a.code), introduced = (d.distribution?.introduced ?? []).map((a) => a.code);
      pages++;
      if (!native.length) noRange++;
      expect(r.scope!.has({ key: f.slice(0, -5) }, places(native, introduced)), f).toBe(native.some((c) => EUROPE_L3.has(c)));
      if (!native.length) expect(r.scope!.has({ key: f.slice(0, -5) }, places(native, introduced)), f).toBe(false);
    }
    // Said, so a reader of this test knows what it could see: the fixture pages, and how many of them have no wild range.
    expect([pages, noRange]).toEqual([9, 0]); // nine since round 415
  });
});

group('r297a 8: what the loader stores', () => {
  const HEAD = 'plant_name_id|ipni_id|taxon_rank|taxon_status|family|genus_hybrid|genus|species_hybrid|species|infraspecific_rank|infraspecies|parenthetical_author|primary_author|publication_author|place_of_publication|volume_and_page|first_published|nomenclatural_remarks|geographic_area|lifeform_description|climate_description|taxon_name|taxon_authors|accepted_plant_name_id|basionym_plant_name_id|replaced_synonym_author|homotypic_synonym|parent_plant_name_id|powo_id|hybrid_formula|reviewed';
  const row = (id: string, name: string, authors: string) => [id, '', 'Species', 'Accepted', 'Araliaceae', '', name.split(' ')[0], '', '', '', '', '', '', '', '', '', '', '', '', '', '', name, authors, id, '', '', '', '', `${id}-1`, '', ''].join('|');
  const kew = kewAllOf([HEAD, row('1', 'Hedera helix', 'L.'), row('2', 'Quercus robur', 'L.'), row('3', 'Ficus aurea', 'Nutt.'), row('4', 'Odd one', 'X.'), row('6', 'Magnolia grandiflora', 'L.')]);
  const index: PageEntry[] = [{ key: 'k1' }, { key: 'k2' }, { key: 'k3' }, { key: 'k4' }, { key: 'k5' }, { key: 'k6' }, { key: 'g7' }];
  const of = (id: string): Description => describe(LIST_CARDS, LIST_READERS, 'open', [id])[0];
  it('a page the source holds and says nothing drawn of is not shown, with the card\'s reason: not none, not "not matched", and counted apart', () => {
    const l = loadRows(of('growth-form'), supportRows([['sp', 'support'], ['Hedera helix', 'C'], ['Quercus robur', 'F'], ['Odd one', 'Q']]), kew, index);
    expect(l.entries.get('k1')).toBe('climber');
    expect(l.entries.get('k2')).toBe(NOT_SHOWN.own);
    expect(l.entries.get('k4')).toBe(NOT_SHOWN.notWorded); // a code with no word: matched and not worded, never none
    expect(l.entries.has('k3')).toBe(false); // none: the source holds no row of it
    expect(l.entries.get('g7')).toBe(NOT_ASKED.noKewName);
    expect(l.count).toMatchObject({ taken: 1, quiet: 1, notShown: 2, notMatched: 0, notWorded: 1, none: 3, notAsked: 1 });
    expect(l.count.taken + l.count.notShown + l.count.none + l.count.notMatched + l.count.notAsked).toBe(index.length);
  });
  it('a source shown only for the pages it covers is not asked of another, though it holds a row of it', () => {
    const fig = 'Moisture=5.0=higher: wetter ground';
    const where = new Map<string, Places>([['1', places(['GRB'])], ['6', places(['FLA'], ['SPA'])], ['2', places(['GRB'])]]);
    const l = loadRows(of('eive'), [{ name: 'Hedera helix', fact: fig }, { name: 'Magnolia grandiflora', fact: fig }], kew, index, where);
    expect(l.entries.get('k1')).toBe(fig);
    expect(l.entries.get('k6')).toBe(NOT_ASKED.outside); // EIVE holds it; Kew gives it as introduced in Spain, native in Florida
    expect(l.entries.has('k2')).toBe(false); // native in Europe, and EIVE holds no row of it: none
    expect(l.entries.get('k3')).toBe(NOT_ASKED.outside); // Kew gives it no European area
    expect(l.count).toMatchObject({ taken: 1, heldOutside: 1, none: 1 });
  });
  it('an entry of two parts is its two lines, the second empty where the page has none of it', () => {
    // Round 348b: GloNAF's rows are worded by Kew's places of each page; here native only in Great Britain (r348b holds the rest).
    const gb = new Map<string, Places>([['1', places(['GRB'])], ['2', places(['GRB'])]]);
    const l = loadRows(of('glonaf'), [{ name: 'Hedera helix', fact: 'naturalised\u0001CAL' }, { name: 'Hedera helix', fact: 'invasive\u0001HAW' }, { name: 'Quercus robur', fact: 'naturalised\u0001CAL' }], kew, index, gb);
    expect(l.entries.get('k1')).toBe('California, Hawaii\nHawaii');
    expect(l.entries.get('k2')).toBe('California\n');
  });
});

group('r297a 9: the tables /about/data prints are the tables the readers word by', () => {
  const table = (id: string) => card(id).terms ?? [];
  it('each card carries its source\'s fixed tables, row for row', () => {
    expect(table('storage-organ')).toEqual([ORGAN_TERMS]);
    expect(ORGAN_TERMS.rows).toEqual(Object.entries(ORGAN));
    expect(table('growth-form')).toEqual([SUPPORT_TERMS]);
    expect(SUPPORT_TERMS.rows).toEqual(Object.entries(SUPPORT));
    expect(table('brazil-flora')).toEqual([BR_SUBSTRATE_TERMS, BR_VEGETATION_TERMS]);
    expect(BR_SUBSTRATE_TERMS.rows).toEqual(Object.entries(BR_SUBSTRATE));
    expect(BR_VEGETATION_TERMS.rows).toEqual(Object.entries(BR_VEGETATION));
    expect(table('seed-dormancy')).toEqual([DORMANCY_TERMS]);
    expect(DORMANCY_TERMS.rows).toEqual(Object.entries(DORMANCY));
    expect(table('grin-uses')).toEqual([GRIN_TERMS]);
    expect(GRIN_TERMS.rows.map((x) => x[0])).toEqual([...GRIN_USES, ...GRIN_POISON, ...Object.keys(GRIN_LEFT_OUT)]);
    expect(table('eive')).toEqual([EIVE_TERMS]);
    expect(EIVE_TERMS.rows).toEqual(EIVE_DIMS.map(([, label, higher]) => [label, higher]));
    // GloNAF's two tables: the countries it lists whole and the regions it draws its own way, each with the continent it is counted in.
    expect(table('glonaf')).toEqual([GLONAF_COUNTRY_TERMS, GLONAF_STRETCH_TERMS]);
    expect(GLONAF_COUNTRY_TERMS.rows).toEqual(GLONAF_COUNTRY.map(([, , name, continent]) => [name, continent]));
    expect(GLONAF_STRETCH_TERMS.rows).toEqual(GLONAF_STRETCH.map(([, label, continent]) => [label, continent]));
  });
  it('the words the reviewer settled, and the sources\' own', () => {
    expect(BR_SUBSTRATE['Terrícola']).toBe('terrestrial');
    expect(BR_VEGETATION['Área Antrópica']).toBe('human-altered areas');
    expect(DORMANCY).toEqual({ ND: 'non-dormant', PD: 'physiological', 'PY(PD)': 'physical, alone or with physiological', 'M(P)D': 'morphological or morphophysiological' });
    expect(ORGAN).toEqual({ '0': 'bulb', '1': 'corm', '2': 'rhizome', '3': 'tuber', '4': 'non-geophyte' });
  });
  it('the readers word by those tables: a word changed in a table is the word on the row', () => {
    expect(reader('storage-organ').word([ORGAN['0']])).toBe(ORGAN['0']);
    expect(reader('growth-form').word([SUPPORT.E])).toBe(SUPPORT.E);
    expect(reader('brazil-flora').word(['origin: Nativa', 'substrate: Rupícola'])).toEqual([`Substrate: ${BR_SUBSTRATE['Rupícola']}.`, '']);
    expect(reader('seed-dormancy').word(['PD'])).toBe(`${DORMANCY.PD} (class PD)`);
    expect(eiveRows([['TaxonConcept', 'TaxonRank', ...EIVE_DIMS.map((d) => d[0])], ['A b', 'Species', 'NA', 'NA', 'NA', '5', 'NA']])[0].fact).toBe(`Light=5.0=higher: ${EIVE_DIMS[3][2]}`);
  });
  it('GRIN\'s eighteen classes are each named, never named, or left out: none twice', () => {
    const all = [...GRIN_USES, ...GRIN_POISON, ...Object.keys(GRIN_LEFT_OUT)];
    expect(all.length).toBe(18);
    expect(new Set(all).size).toBe(18);
  });
  it('the notes /about/data prints say where a source\'s words come from and what is not shown from it', () => {
    expect(card('storage-organ').notes!.join(' ')).toContain('"character coding (bulb = 0, corm = 1, rhizome = 2, tuber = 3, non-geophyte = 4)"');
    expect(card('storage-organ').notes!.join(' ')).toContain('no README');
    expect(card('seed-dormancy').notes!.join(' ')).toContain('New Phytologist 240: 555-564');
    expect(card('grin-uses').notes!.join(' ')).toContain('none of its recorded uses is shown');
    expect(card('eive').notes!.join(' ')).toContain('native somewhere in Europe');
    for (const c of OWN) expect(c.notes?.length, c.id).toBeGreaterThan(0);
  });
});
