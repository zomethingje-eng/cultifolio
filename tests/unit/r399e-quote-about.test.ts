/**
 * Round 399, the review of 25 December 2026: what a page quotes is about its plant, and what a source left in its fields
 * is not shown as it stands (docs/REVIEW-ROUND-399.md). On b89f44a2, as the live pages showed on 25 December: "About the genus" on Dracula's
 * 60 pages quoted the novel, Thomasia foliosa's page quoted Thomasia discolor's description, Alnus rubra's quotation ended
 * before its verb, and a page native to the Canary Islands ended "Canary Is..".
 */
import { describe, it, expect } from 'vitest';
import { aboutGenus, quoteFault } from '$dossier/quote-about';
import { openingParagraph } from '$dossier/sources/wikipedia';
import { genusAnswer, genusLeads, genusPassedBy, NO_GENUS_ARTICLE, GENERA_PER_ASK } from '$dossier/genus-fill';
import { mended, plainCredit, plainTitle } from '$dossier/served-mends';
import { debrisName, shownNames } from '$dossier/index-entry';
import { giveUp, ownerOf, taxonNameOf, type OwnerPage } from '$dossier/inat-owner';
import type { JsonFetcher } from '$dossier/fetch';

describe('a genus quotation is about the plant genus', () => {
  it('another thing of the same name is not', () => {
    for (const [g, t] of [
      ['Dracula', 'Dracula is an 1897 Gothic horror novel by Irish author Bram Stoker. The narrative is related through letters.'],
      ['Viola', 'The viola (, also UK: , Italian: [ˈvjɔːla]) is a string instrument that is usually bowed when played.'],
      ['Cola', 'Cola is a carbonated soft drink flavored with vanilla. The name comes from the kola nut (Cola acuminata), which imbues the beverage with caffeine.'],
      ['Okenia', 'Okenia is a genus of colorful sea slugs, specifically of dorid nudibranchs, marine gastropod mollusks in the family Goniodorididae.'],
      ['Stenia', 'The grass moth genus Stenia is probably a junior synonym of Dolicharthria; see there.'],
      ['Passerina', 'The genus Passerina is a group of birds in the cardinal family (Cardinalidae). They are sometimes known as buntings.'],
      ['Verticordia', 'For the clam genus, see Verticordia (bivalve).'],
      ['Hieracium', 'Hieracium…'],
      ['Oroya', 'Matucana is a genus of cacti, containing approximately 20 species of mostly globular plants.'],
      ['Pseudodictamnus', 'Lamioideae is a subfamily of plants in the family Lamiaceae.']
    ] as const) expect(aboutGenus(t, g), g).toBe(false);
  });
  it('round 400: one of its own species in the first sentence is proof, further on it is none', () => {
    const e = (...x: string[]) => new Set(x);
    expect(aboutGenus('Cryptocarpus pyriformis which is commonly known as salt bush is native to the Galápagos Islands. It is the only species in the genus Cryptocarpus.', 'Cryptocarpus', 'Nyctaginaceae', e('pyriformis'))).toBe(true);
    expect(aboutGenus('The monotypic genus Anemopsis has only one species, Anemopsis californica, with the common names yerba mansa or lizard tail.', 'Anemopsis', 'Saururaceae', e('californica'))).toBe(true);
    expect(aboutGenus('Sclerolepis is an aquatic plant native to the eastern United States. It has only one known species, Sclerolepis uniflora.', 'Sclerolepis', 'Asteraceae', e('uniflora'))).toBe(true);
    expect(aboutGenus('Cola is a carbonated soft drink flavored with vanilla. The name comes from the kola nut (Cola acuminata), which imbues the beverage with caffeine.', 'Cola', 'Malvaceae', e('acuminata'))).toBe(false);
    expect(aboutGenus('Stevia is a sugar substitute that is about 50 to 300 times sweeter than sugar. It is extracted from the leaves of Stevia rebaudiana.', 'Stevia', 'Asteraceae', e('rebaudiana'))).toBe(false);
  });
  it('the genus itself is, however its article opens', () => {
    for (const [g, t, e] of [
      ['Dracula', 'Dracula is a genus in the family Orchidaceae. It consists of more than 150 species of orchids.', []],
      ['Grevillea', 'Grevillea, commonly known as spider flowers, is a genus of about 360 species of evergreen flowering plants in the family Proteaceae.', []],
      ['Nerine', 'Nerine (nerines, Guernsey lily, spider lily) is a genus of flowering plants belonging to the family Amaryllidaceae.', []],
      ['Lorenzochloa', 'Lorezochloa is a genus of flowering plants in the grass family, Poaceae.', []],
      ['Tussilago', 'Tussilago farfara, commonly known as coltsfoot, is a plant in the tribe Senecioneae in the family Asteraceae.', ['farfara']],
      ['Buddleja', 'Buddleja (orth. var. Buddleia) is a genus comprising over 140 species of flowering plants. Butterflies visit them.', []]
    ] as const) { expect(aboutGenus(t, g, null, new Set(e)), g).toBe(true); expect(aboutGenus(t, g), `${g}, epithets not given`).toBe(true); }
  });
});

describe('a species quotation is about the species', () => {
  it('another species of the genus, a sign to another article and words without a verb are not', () => {
    expect(quoteFault('Thomasia discolor is a species of flowering plant in the family Malvaceae.', ['Thomasia foliosa', 'Thomasia foliosa'])).toEqual({ another: 'Thomasia discolor' });
    expect(quoteFault('Dendrobium moschatum Griff. is a synonym of Dendrobium pulchellum.', ['Dendrobium moschatum'])).toBe('nothing');
    expect(quoteFault('Alnus rubra, the red alder…', ['Alnus rubra'])).toBe('nothing');
    expect(quoteFault('This is in an old memory game…', ['Argentipallium obtusifolium'])).toBe('nothing');
    expect(quoteFault('.', ['Acacia prainii'])).toBe('nothing');
  });
  it('guard: a slip, an older name, the article\'s own title and a text that names the page later all stand', () => {
    expect(quoteFault('Adesmia argenta is an endemic perennial shrub native to northern Chile.', ['Adesmia argentea'])).toBeNull();
    expect(quoteFault('Millettia xylocarpa is a species of plant in the family Fabaceae.', ['Pongamia xylocarpa', 'Millettia xylocarpa'])).toBeNull();
    expect(quoteFault('Mellissia was formerly a monotypic genus in the family Solanaceae with the single species Mellissia begoniifolia.', ['Mellissia begoniifolia'])).toBeNull();
    expect(quoteFault('Pea is a pulse or fodder crop, but the word often refers to the seed of this flowering plant species.', ['Lathyrus oleraceus', 'Pisum sativum'])).toBeNull();
    expect(quoteFault('Prunus ulmifolia is species of Prunus native to Central Asia. It is often treated as a synonym of P. triloba.', ['Prunus ulmifolia'])).toBeNull();
  });
});

describe('the opening paragraph is read whole', () => {
  it('a line broken inside a sentence goes on, a paragraph that ends stops', () => {
    expect(openingParagraph('Alnus rubra, the red alder,\nis a deciduous broadleaf tree.\nIt grows fast.')).toBe('Alnus rubra, the red alder, is a deciduous broadleaf tree.');
    expect(openingParagraph('Aloe vera () is a succulent.\nAn evergreen perennial, it originates from Arabia.')).toBe('Aloe vera is a succulent.');
    expect(openingParagraph('A heading\n\nIts text.')).toBe('A heading');
  });
  it('round 400: a paragraph whose last full stop is missing is not run into the next; one that goes on is', () => {
    expect(openingParagraph('Allium hymenorhizum is a wild onion. It grows at elevations of 1100–2700 m\nAllium hymenorhizum has bulbs up to 15 mm across.')).toBe('Allium hymenorhizum is a wild onion. It grows at elevations of 1100–2700 m');
    expect(openingParagraph('Centrolepis strigosa is found in New Zealand and Australia\nIt is an annual tufted herb.')).toBe('Centrolepis strigosa is found in New Zealand and Australia');
    expect(openingParagraph('Malva thuringiaca is a plant in the mallow family\nMalvaceae, native to eastern Europe.')).toBe('Malva thuringiaca is a plant in the mallow family Malvaceae, native to eastern Europe.');
    expect(openingParagraph('Vitex altissima is a tree in the family of\nLamiaceae. It is native to India.')).toBe('Vitex altissima is a tree in the family of Lamiaceae. It is native to India.');
  });
  it('round 400: a note on another use of the name is passed over', () => {
    expect(openingParagraph('Stewartia as described by Philibert Commerçon is a synonym of Dombeya.\nStewartia is a genus of flowering plants in the family Theaceae.')).toBe('Stewartia is a genus of flowering plants in the family Theaceae.');
    expect(openingParagraph('Encyclia is also a Greek term for the Codex Encyclius\n\nEncyclia is a genus of orchids.')).toBe('Encyclia is a genus of orchids.');
    expect(openingParagraph('Idesia as established by Scopoli is a suppressed name; see Diospyros.\nIdesia is a genus in the family Salicaceae.')).toBe('Idesia is a genus in the family Salicaceae.');
  });
  it('a line about a moth of the same name is passed over', () => {
    expect(openingParagraph('The moth genus Dryopteris is now considered a junior synonym of Oreta.\n\nDryopteris, commonly called the wood ferns, is a fern genus.')).toBe('Dryopteris, commonly called the wood ferns, is a fern genus.');
    expect(openingParagraph('For the clam genus, see Verticordia (bivalve).')).toBe('For the clam genus, see Verticordia (bivalve).');
  });
});

describe('--fill genus asks for the plant', () => {
  const known = { family: 'Orchidaceae', epithets: new Set(['simia']) };
  const answers = (pages: Array<Record<string, unknown>>): JsonFetcher => (async () => ({ status: 'ok', data: { query: { pages } } })) as never;
  const genusLead = async (f: JsonFetcher, g: string, k: typeof known) => (await genusLeads(f, [{ g, known: k }])).get(g)!;
  const novel = { title: 'Dracula', extract: 'Dracula is an 1897 Gothic horror novel by Irish author Bram Stoker.', revisions: [{ revid: 1 }] };
  it('under "(plant)" or "(genus)" where the bare name is something else\'s', async () => {
    const r = await genusLead(answers([novel, { title: 'Dracula (plant)', extract: 'Dracula is a genus of orchids in the family Orchidaceae.', revisions: [{ revid: 7 }] }, { title: 'Dracula (genus)', missing: true }]), 'Dracula', known);
    expect(r).toMatchObject({ status: 'ok', data: { title: 'Dracula (plant)', revision: 7, url: 'https://en.wikipedia.org/wiki/Dracula_(plant)' } });
  });
  it('and records that none is about it, which is not asked again; the novel\'s record and an older "none" are', async () => {
    const r = await genusLead(answers([novel, { title: 'Dracula (plant)', missing: true }, { title: 'Dracula (genus)', missing: true }]), 'Dracula', known);
    expect(r).toEqual({ status: 'none', detail: NO_GENUS_ARTICLE });
    const rec = genusAnswer('Dracula', 'dracula', undefined, r, new Date('2026-12-25T06:00:00Z')).write!;
    expect(genusPassedBy(JSON.stringify(rec), false, known)).toBe(true);
    expect(genusPassedBy(JSON.stringify({ genus: 'Dracula', slug: 'dracula', status: 'none', at: '' }), false, known)).toBe(false);
    expect(genusPassedBy(JSON.stringify({ genus: 'Dracula', slug: 'dracula', status: 'ok', summary: { text: novel.extract }, at: '' }), false, known)).toBe(false);
  });
  it('six genera ask one request, eighteen titles, and each has its own answer', async () => {
    const asked: string[] = [];
    const f: JsonFetcher = (async (u: string) => { asked.push(u); return { status: 'ok', data: { query: { pages: [novel, { title: 'Dracula (plant)', missing: true }, { title: 'Dracula (genus)', missing: true }, { title: 'Aloe', extract: 'Aloe is a genus of succulent plants.', revisions: [{ revid: 3 }] }, { title: 'Aloe (plant)', missing: true }, { title: 'Aloe (genus)', missing: true }] } } }; }) as never;
    expect(GENERA_PER_ASK).toBe(6);
    const r = await genusLeads(f, [{ g: 'Dracula', known }, { g: 'Aloe', known }]);
    expect(asked).toHaveLength(1);
    expect([r.get('Dracula')!.status, r.get('Aloe')!.status]).toEqual(['none', 'ok']);
  });
  it('a title the answer left out is not "none" (rule 2)', async () => {
    expect((await genusLead(answers([novel]), 'Dracula', known)).status).toBe('error');
  });
});

describe('what a source left in a field is not shown as it stands', () => {
  const page = (x: object) => ({ name: { scientific: 'Agave wendtii', authorship: 'Cházaro' }, upstream: { wikipedia: { status: 'ok', at: '2026-11-08' } }, ...x });
  it('the quotation goes, and the record says why', () => {
    const d = mended(page({ name: { scientific: 'Thomasia foliosa' }, summary: { title: 'Thomasia foliosa', text: 'Thomasia discolor is a species of flowering plant.' } })) as never as { summary?: unknown; upstream: { wikipedia: { status: string; detail: string } } };
    expect(d.summary).toBeUndefined();
    expect(d.upstream.wikipedia).toMatchObject({ status: 'none', detail: "Wikipedia's article Thomasia foliosa opens with another species, Thomasia discolor: not quoted" });
  });
  it('a placeholder is no place of publication, and a name is no synonym of itself', () => {
    expect((mended(page({ elsewhere: { published: { place: 'Unknown', year: '(XXXX)' }, wikidata: 1 } })) as never as { elsewhere: object }).elsewhere).toEqual({ wikidata: 1 });
    expect((mended(page({ elsewhere: { published: { place: 'Cat. Pl. Upper Louisiana', volPage: ': ?', year: '(1813)' } } })) as never as { elsewhere: { published: object } }).elsewhere.published).toEqual({ place: 'Cat. Pl. Upper Louisiana', year: '(1813)' });
    expect((mended(page({ nameAgreement: { kind: 'synonym', of: 'Agave wendtii Cházaro', ofId: 'wfo-2', wfo: 'wfo-1' } })) as never as { nameAgreement: object }).nameAgreement).toEqual({ kind: 'accepted', wfo: 'wfo-2', detail: 'WFO holds the name in two rows, the other a synonym of this one' });
    const other = page({ nameAgreement: { kind: 'synonym', of: 'Agave wendtii Trel.' } });
    expect(mended(other)).toBe(other); // other authors' name: said as WFO holds it
  });
  it('credits, titles and counts', () => {
    expect(plainCredit('(c) L&amp;amp;L, some rights reserved (CC BY)')).toBe('(c) L&L, some rights reserved (CC BY)');
    expect(plainCredit('[ https://www.flickr.com/people/1@N03 A Photographer], CC BY 2.0, via Wikimedia Commons')).toBe('A Photographer, CC BY 2.0, via Wikimedia Commons');
    expect(plainTitle('\\(\\textit{Ceropegia vietnamensis }\\) (Apocynaceae), a new species from Vietnam')).toBe('Ceropegia vietnamensis (Apocynaceae), a new species from Vietnam');
    expect(plainTitle('<Passiflora vesicaria> var. <vesicaria> (Passifloraceae)')).toBe('Passiflora vesicaria var. vesicaria (Passifloraceae)');
    expect(plainTitle('Quantification, In Vitro</> Assays')).toBe('Quantification, In Vitro Assays');
    expect(plainTitle('forests of Qu\uFFFDbec')).toBe('forests of Qu[?]bec');
    expect(plainTitle('Growth at 5 < 10 °C & after')).toBe('Growth at 5 < 10 °C & after');
    expect((mended(page({ literature: [{ title: 'A' }], literatureCounts: { total: 0 } })) as never as { literatureCounts: object }).literatureCounts).toEqual({ total: 1 });
  });
  it('a code, a mark-up\'s sign and a family are no English names', () => {
    for (const n of ['VIBPRU', 'Cascading Bean<!--', 'Mombasa cycadGiryama: Kisapo', 'Acanthaceae']) expect(debrisName(n), n).toBe(true);
    for (const n of ['Kaka beak', "St. John's-wort", 'ʻŌhiʻa', 'Mother-in-law plant']) expect(debrisName(n), n).toBe(false);
    expect(shownNames({ common: 'Hibbertia sericea sericea', commons: ['Silky guinea flower', 'Burr\u00AD-reed'] }, 'hibbertia-sericea')).toEqual(['Silky guinea flower', 'Burr-reed']);
  });
});

describe('one iNaturalist taxon is one page\'s', () => {
  const p = (scientific: string, synonyms: string[], detail: string): OwnerPage => ({ key: scientific, name: { scientific, synonyms }, ids: { inat: 7 }, links: { inat: 'x', gbif: 'y' }, photos: [{ src: 'inat' }, { src: 'gbif' }], upstream: { 'inat.taxon': { status: 'ok', at: '', detail }, 'inat.photos.wild': { status: 'ok', at: '' } } });
  it('the page of the taxon\'s own name keeps it; the other loses the link and those photographs, and says why', () => {
    const a = p('Antimima intervallaris', ['Mossia intervallaris', 'Ruschia intervallaris L.Bolus'], "iNaturalist's taxon 5 (Antimima intervallaris) is inactive; followed to its current taxon 7 (Mossia intervallaris)"), m = p('Mossia intervallaris', [], '');
    const name = taxonNameOf(7, [a, m])!;
    expect(name).toBe('Mossia intervallaris');
    expect(ownerOf(name, [a, m])).toBe(m);
    expect(giveUp(a, 7, name, m, '2026-12-25T06:00:00Z')).toBe(1);
    expect(a).toMatchObject({ ids: {}, links: { gbif: 'y' }, photos: [{ src: 'gbif' }], upstream: { 'inat.taxon': { status: 'none' }, 'inat.photos.wild': { status: 'none', detail: "iNaturalist's taxon 7 (Mossia intervallaris) is another page's here, Mossia intervallaris: not this plant's" } } });
  });
  it('else the one page that holds the name among its older names, a variety of it not counted; else not decided', () => {
    const o = p('Echinopsis oligotricha', ['Lobivia cinnabarina var. oligotricha (Cárdenas) Rausch'], 'filed by iNaturalist as Lobivia cinnabarina'), c = p('Echinopsis cinnabarina', ['Lobivia cinnabarina (Hook.) Britton & Rose'], '');
    expect(ownerOf(taxonNameOf(7, [o, c])!, [o, c])).toBe(c);
    expect(ownerOf('Lobivia rosea', [o, c])).toBeNull();
  });
});
