/**
 * Round 176 (docs/REVIEW-ROUND-176.md; the review hand-off's round 67): names, photographs and papers read by rule, and the
 * hand list for what a rule cannot decide.
 *
 * Proves:
 * 1. The hand list (corrections/hand-list.json) holds only entries that hold: each has its reason and day, a lead names
 *    its page; a bad entry is refused, never guessed at. A barred name heads no page and is not among the first three;
 *    a hidden photograph is off the page, a lead photograph leads.
 * 2. The heading: English Wikipedia's title where a source gives the plant that name (Peyote over "Cactus pudding" for
 *    Lophophora williamsii); not a title no source gives; slurs set back (Makrut lime over Kaffir lime).
 * 3. Debris is no name ("Species code: Ea", "Lady of the night)"); a slip folds into its name ("Clubed begonia" into
 *    "Clubbed begonia"), a plural does not.
 * 4. The quoted summary loses a footnote, a pronunciation, an empty bracket and a pointer, and says so.
 * 5. "Also called": Kew's synonyms first, the accepted name's slips last.
 * 6. Search: "loquat" puts Eriobotrya japonica (grown 18,300, no English name, reached by an older name) first among the
 *    loquats; "clivia" Clivia miniata (grown 8,750) first.
 * 7. Papers: plant fields first, the others apart and counted; a twice-listed work once; a title's lost spaces mended.
 * 8. The photograph's mark said as the mark ("not marked cultivated (iNaturalist)"), never "wild"; /about/how and
 *    /about/corrections say each rule.
 *
 * On ac7a199 every `it` FAILED: corrections/hand-list.json and $core/hand-list did not exist; englishNames read no wiki,
 * kept "Species code: Ea" and "Clubed begonia"; cutSummary kept the footnote; alsoCalledOrder, quoteDebris, oneEach,
 * mendTitle and markWords did not exist; "loquat" put Eriobotrya japonica after "Loquat leaf oak"; the about pages said
 * the English name was "never by hand".
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { HAND, checkHandEntry, readHandList, handName, handHidden, handLead } from '$core/hand-list';
import { englishNames, indexNames, debrisName, wikiOf } from '$dossier/index-entry';
import { heroOf } from '$dossier/dedupe';
import { quoteDebris, debrisWords } from '$core/text';
import { alsoCalledOrder } from '$lib/ui/ref/notes';
import { markWords, UNMARKED_WORDS } from '$lib/ui/ref/photos';
import { titleLiterature, oneEach, mendTitle, PLANT_SUBFIELDS } from '$dossier/sources/openalex';
import { prepare, search, GROWN_AMONG_NAMES } from '$core/search';

const v = (name: string, source = 'A', lang = 'eng') => ({ name, lang, source });
const read = (f: string) => readFileSync(f, 'utf8');

describe('1. the hand list', () => {
  it('every entry holds; a bad one is refused', () => {
    const raw = JSON.parse(read('corrections/hand-list.json'));
    for (const e of raw.names) expect(checkHandEntry(e, 'names'), e.name).toBeNull();
    for (const e of raw.photos) expect(checkHandEntry(e, 'photos'), e.id).toBeNull();
    expect(HAND.names.length).toBe(raw.names.length);
    expect(checkHandEntry({ name: 'X', why: 'y' }, 'names')).toBe('day');
    expect(checkHandEntry({ name: 'X', why: '', day: '2026-12-03' }, 'names')).toBe('why');
    expect(checkHandEntry({ src: 'inat', id: '1', do: 'lead', why: 'y', day: '2026-12-03' }, 'photos')).toBe('a lead names its page');
    expect(checkHandEntry({ src: 'flickr', id: '1', do: 'not shown', why: 'y', day: '2026-12-03' }, 'photos')).toBe('src');
  });
  it('a name is matched folded, on every page or the one named', () => {
    expect(handName('Wandering Jew')).not.toBeNull();
    expect(handName('hottentot fig')).not.toBeNull();
    expect(handName('Makrut lime')).toBeNull();
    const list = readHandList({ names: [{ name: 'Fig', page: 'ficus-carica', why: 'test', day: '2026-12-03' }], photos: [] });
    expect(handName('Fig', 'ficus-carica', list)).not.toBeNull();
    expect(handName('Fig', 'ficus-lyrata', list)).toBeNull();
  });
  it('a photograph is hidden or leads by its source and id', () => {
    const list = readHandList({ names: [], photos: [
      { src: 'inat', id: '7', do: 'not shown', why: 'a bird', day: '2026-12-03' },
      { src: 'inat', id: '9', do: 'lead', page: 'ficus-carica', why: 'the plant whole', day: '2026-12-03' }
    ] });
    expect(handHidden({ src: 'inat', id: '7' }, 'any', list)).not.toBeNull();
    expect(handHidden({ src: 'gbif', id: '7' }, 'any', list)).toBeNull();
    expect(handLead({ src: 'inat', id: '9' }, 'ficus-carica', list)).not.toBeNull();
    expect(handLead({ src: 'inat', id: '9' }, 'ficus-lyrata', list)).toBeNull();
    // heroOf reads the repo's list (empty of photographs today): the rule as before.
    const ps = [{ src: 'inat', id: '1', url: 'https://a/1.jpg', w: 2000, h: 1500 }, { src: 'inat', id: '2', url: 'https://a/2.jpg', w: 2000, h: 1500 }];
    expect((heroOf(ps as never) as unknown as { id: string }).id).toBe('1');
  });
  it('a barred name heads no page and is not among the first three; it stays listed', () => {
    const r = englishNames([v('Kaffir lime'), v('Kaffir lime', 'B'), v('Kaffir lime', 'C'), v('Makrut lime')] as never, { genus: 'Citrus hystrix' });
    // Round 308: the names rule now leaves the name out (`$core/names-rule`), so it is no longer kept among the others.
    expect(r).toEqual({ common: 'Makrut lime' });
    const w = englishNames([v('Wandering-Jew'), v('Wandering-Jew', 'B'), v('Inch plant'), v('Spiderwort'), v('Small-leaf spiderwort'), v('Speedy Henry')] as never, { genus: 'Tradescantia fluminensis' });
    expect(w.common).not.toBe('Wandering-Jew');
    expect(w.commons!.indexOf('Wandering-Jew')).toBe(2); // after the first three shown (heading and two)
  });
});

describe('2. the heading', () => {
  const lw = JSON.parse(read('tests/unit/fixtures/r86s/k2337299-names.json'));
  it('English Wikipedia\'s title, where a source gives the plant that name: Peyote', () => {
    const wiki = wikiOf({ title: 'Peyote', text: 'Lophophora williamsii, known as peyote, is a small spineless cactus.', url: 'https://en.wikipedia.org/wiki/Peyote' });
    const r = englishNames(lw.name.vernacular, { genus: lw.name.scientific, wiki, page: 'lophophora-williamsii' });
    expect(r.common).toBe('Peyote');
    expect([r.common, ...r.commons!.slice(0, 2)]).not.toContain('Indian-dope'); // the first three shown
    expect(indexNames(lw.name.vernacular, { genus: lw.name.scientific }).common).toBe('Cactus pudding'); // no article: as before
  });
  it('not a title no source gives, nor a genus, a scientific name, or another wiki than English', () => {
    const vs = [v('Cactus pudding'), v('Dumpling cactus')] as never;
    expect(englishNames(vs, { genus: 'Lophophora williamsii', wiki: { title: 'Mescaline' } }).common).toBe('Cactus pudding');
    expect(englishNames(vs, { genus: 'Lophophora williamsii', wiki: { title: 'Lophophora williamsii' } }).common).toBe('Cactus pudding');
    expect(englishNames(vs, { genus: 'Lophophora williamsii', wiki: { title: 'Lophophora' } }).common).toBe('Cactus pudding');
    expect(wikiOf({ title: 'Peyote', url: 'https://de.wikipedia.org/wiki/Peyote' })).toBeUndefined();
  });
});

describe('3. debris and slips', () => {
  it('"Species code: Ea" and a name with a bracket are no names', () => {
    expect(debrisName('Species code: Ea')).toBe(true);
    expect(debrisName('Lady of the night)')).toBe(true);
    expect(debrisName('Night jessamine')).toBe(false);
    expect(englishNames([v('Species code: Ea'), v('Lady of the night)'), v('Night jessamine')] as never, { genus: 'Cestrum nocturnum' })).toEqual({ common: 'Night jessamine' });
  });
  it('a slip folds into its name, the barred spelling never winning; a plural stays apart', () => {
    expect(englishNames([v('Clubbed begonia'), v('Clubed begonia', 'B'), v('Clubed begonia', 'C')] as never, { genus: 'Begonia x' })).toEqual({ common: 'Clubbed begonia' });
    expect(englishNames([v('Showy milkweed'), v('Showy milkwed', 'B')] as never, { genus: 'Asclepias speciosa' })).toEqual({ common: 'Showy milkweed' });
    expect(englishNames([v('Golden dewdrop'), v('Golden dewdrops', 'B')] as never, { genus: 'Duranta erecta' }).commons).toHaveLength(1);
  });
});

describe('4. the quoted summary', () => {
  it('a footnote, a pronunciation, an empty bracket and a pointer are taken out, and said', () => {
    const r = quoteDebris('Ginkgo biloba ( GINK-oh, -⁠goh), also known as the maidenhair tree, is a species of tree (). It is grown (see Uses below) widely. "The Ginkgo Pages". Retrieved 2020-01-01.');
    expect(r.text).toBe('Ginkgo biloba, also known as the maidenhair tree, is a species of tree. It is grown widely.');
    expect(r.removed).toEqual(['footnote', 'pronunciation', 'empty bracket', 'pointer']);
    expect(debrisWords(r.removed)).toMatch(/a footnote/);
    const s = quoteDebris('The saguaro ( sə-(G)WAR-oh; Spanish: [saˈɣwaɾo]; Carnegiea gigantea) is a cactus.');
    expect(s.text).toBe('The saguaro (Carnegiea gigantea) is a cactus.');
    expect(quoteDebris('Aloe vera (syn. Aloe barbadensis) is a succulent.')).toEqual({ text: 'Aloe vera (syn. Aloe barbadensis) is a succulent.', removed: [] }); // guard
  });
});

describe('5. "Also called"', () => {
  it('Kew\'s synonyms first, the accepted name\'s slips and ranks last', () => {
    expect(alsoCalledOrder(['Echinopsis pachanoi var. x', 'Trichocereus pachanoi', 'Echinopsis pachanoii', 'Cereus pachanoi'], 'Echinopsis pachanoi', ['Cereus pachanoi']))
      .toEqual(['Cereus pachanoi', 'Trichocereus pachanoi', 'Echinopsis pachanoi var. x', 'Echinopsis pachanoii']);
  });
});

describe('6. search: much-grown species among the names', () => {
  const e = (key: string, name: string, grown: number, x: Record<string, unknown> = {}) => ({ key, slug: name.toLowerCase().replace(/ /g, '-'), name, family: 'F', photos: 10, grown, ...x });
  it('"loquat": Eriobotrya japonica first; "clivia": Clivia miniata first', () => {
    expect(GROWN_AMONG_NAMES).toBe(1000);
    const idx = [
      e('k1', 'Quercus rhaphiolepis', 116, { common: 'Loquat leaf oak' }),
      e('k2', 'Eriobotrya deflexa', 300, { common: 'Bronze loquat' }),
      e('k3', 'Eriobotrya japonica', 18300, { older: ['Rhaphiolepis loquata'] }),
      e('k4', 'Clivia nobilis', 400, { common: 'Green-tip forest lily' }),
      e('k5', 'Clivia miniata', 8750),
      e('k6', 'Clivia gardenii', 200)
    ];
    const p = prepare(idx as never);
    const names = (q: string) => (search(p, q, 10) as Array<{ name: string }>).map((x) => x.name);
    expect(names('loquat')[0]).toBe('Eriobotrya japonica');
    expect(names('clivia')[0]).toBe('Clivia miniata');
    // Guard: a much-grown species whose own name only begins with the word stays after the names holding it whole.
    const q = prepare([e('k7', 'Salvia rosmarinus', 50000, { common: 'Rosemary' }), e('k8', 'Rosa canina', 900, { common: 'Dog rose' })] as never);
    expect((search(q, 'rose', 10) as Array<{ name: string }>).map((x) => x.name)).toEqual(['Rosa canina', 'Salvia rosmarinus']);
  });
});

describe('7. papers', () => {
  it('plant fields first; others apart and counted; a twice-listed work once; lost spaces mended', () => {
    expect(PLANT_SUBFIELDS.has('Plant Science')).toBe(true);
    expect(oneEach([{ title: 'A b', year: 1 }, { title: 'a  B', year: 1 }, { title: 'A b', year: 2 }])).toHaveLength(2);
    expect(mendTitle('Antifungal Activities ofEchinopsis pachanoisubsp.pachanoi')).toBe('Antifungal Activities of Echinopsis pachanoi subsp. pachanoi');
    expect(mendTitle('Growth of Aloe vera in pots')).toBe('Growth of Aloe vera in pots'); // guard
    expect(typeof titleLiterature).toBe('function');
  });
});

describe('8. the words of the page and the about pages', () => {
  it('the mark is said as the mark', () => {
    expect(markWords({ captive: false })).toBe('not marked cultivated (iNaturalist)');
    expect(markWords({ captive: true })).toBe('in cultivation');
    expect(markWords({ captive: null })).toBe('');
    expect(UNMARKED_WORDS.row).toBe('Not marked cultivated');
    expect(read('src/lib/ui/Photos.svelte')).not.toMatch(/class="tag">wild</);
  });
  it('/about/how and /about/corrections say each rule, the subfields as the code holds them', () => {
    const how = read('src/routes/about/how/+page.svelte');
    expect(how).not.toMatch(/never by hand/);
    for (const id of ['names-heading', 'names-debris', 'names-hand', 'photos-unmarked', 'photos-hand', 'literature-fields']) expect(how).toContain(`id="${id}"`);
    const sub = how.match(/<span id="lit-subfields">([^<]+)<\/span>/)![1].split('; ');
    expect(new Set(sub)).toEqual(new Set(PLANT_SUBFIELDS));
    const corr = read('src/routes/about/corrections/+page.svelte');
    expect(corr).toContain('id="hand-list"');
    expect(read('src/lib/ui/ref/Literature.svelte')).toContain('/about/how#literature-fields');
  });
});
