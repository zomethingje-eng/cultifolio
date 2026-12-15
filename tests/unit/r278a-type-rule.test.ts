/**
 * Round 278 (UX-4's round 113; docs/REVIEW-ROUND-278.md): the type specimen's rule (src/lib/dossier/type-specimen.ts),
 * under the owner's decisions of 15 December (row 9), on made-up rows of Kew's file and of GBIF's download.
 *
 * 1. A, the typified name: a record typifying the page's name, or a homotypic synonym, with Kew's author, is placed; a
 *    record whose years contradict its status is not; a typified name two pages hold places none.
 * 2. B, the identification alone: only a dated status (never a neotype or epitype), only with a year collected no later
 *    than the year of the name bearing the type, a new combination's basionym's.
 * 3. Only CC0 and CC BY records, only preserved specimens; another author than Kew's places none.
 * 4. The line: holotype, else lectotype, else neotype, else the duplicates, else an epitype; herbaria that disagree on
 *    the lead give none (the guard).
 * 5. The elimination test: a B record is left out where Kew places under the species a heterotypic name published in
 *    the record's year or later, or in no known year; an A record is kept; UPS's 1600 is no year under B.
 * 6. Row 9: a record on a name Kew marks Invalid or not validly published is left out, and counted.
 * 7. The fill writes the field on every page read, `none` where no line, and a second run writes nothing; the words, and
 *    the line as the server draws it (every word escaped, the glossary word linked as Term draws it before the page starts),
 *    a rule-B lead said "as the herbarium records it".
 * 9. A record whose GBIF id is not digits is not placed, so only digits reach the record's address (the coordinator's
 *    check of 15 December).
 * 10. Records found and none named are never said as none (the reviewer's list of 15 December): where each is left out
 *    by the rule, or herbaria disagree on the lead, or the name is another page's too, the field is `withheld`, with
 *    why, and its own words; `none` only where none was found; a page with no entry in Kew's checklist, which no record
 *    can be matched to, is given no field, and one it had is taken away.
 * 11. Where the name was published, the line above the type's, is drawn by the server too (`publishedHtml`), as the
 *    component drew it, every word escaped (the reviewer's list of 15 December: the page's first download).
 *
 * On round-277: 1 to 7 FAILED (no type-specimen.ts). On 9bcd45a5: 10 FAILED (each of those pages was written `none`), 11 FAILED (no
 * published-html.ts).
 * On the type-only download (bulk/ux4/types-0001370-…, doi
 * 10.15468/dl.mmhn4x) the module gives the count's 14,934 pages and the same lead on each (scripts/dev/ux4-type-verify.ts).
 */
import { describe, it, expect } from 'vitest';
import { sameNameAuthor, withoutInitials } from '../../src/lib/dossier/authors';
import { publishedHtml } from '../../src/lib/ui/ref/published-html';
import { kewTypeIndex, pageNamesIndex, placeTypeRow, typeLineOf, otherNames, leadOf, fillTypes, typeWords, typeHtml, typesLine, type KewTypeRow, type TypeRow, type TypeRecord } from '../../src/lib/dossier/type-specimen';

const authors = { same: sameNameAuthor, bare: withoutInitials };
const K = (o: Partial<KewTypeRow> & Pick<KewTypeRow, 'id' | 'name' | 'authors'>): KewTypeRow => ({ status: 'Accepted', accepted: o.id, homotypic: false, year: null, basionym: '', parent: '', rank: 'Species', sp: o.name.split(' ')[1] ?? '', infra: '', invalid: false, ...o });
// Copiapoa cinerea (Phil.) Britton & Rose 1922, basionym Echinocactus cinereus Phil. 1872; a heterotypic synonym of 1930;
// Copiapoa humilis, with an invalid synonym.
const kew = [
  K({ id: '1', name: 'Copiapoa cinerea', authors: '(Phil.) Britton & Rose', year: 1922, basionym: '2' }),
  K({ id: '2', name: 'Echinocactus cinereus', authors: 'Phil.', year: 1872, status: 'Synonym', accepted: '1', homotypic: true }),
  K({ id: '3', name: 'Copiapoa dealbata', authors: 'F.Ritter', year: 1930, status: 'Synonym', accepted: '1' }),
  K({ id: '4', name: 'Copiapoa humilis', authors: '(Phil.) Hutchison', year: 1953, basionym: '5' }),
  K({ id: '5', name: 'Echinocactus humilis', authors: 'Phil.', year: 1860, status: 'Synonym', accepted: '4', homotypic: true }),
  K({ id: '6', name: 'Copiapoa nuda', authors: 'Backeb.', year: 1959, status: 'Synonym', accepted: '4', homotypic: true, invalid: true })
];
const k = kewTypeIndex(kew);
const pages = [{ key: 'k1', entry: '1' }, { key: 'k4', entry: '4' }];
const byName = pageNamesIndex(pages, k);
const R = (o: Partial<TypeRow>): TypeRow => ({ gbifid: '100', typestatus: 'Holotype', license: 'CC_BY_4_0', basisofrecord: 'PRESERVED_SPECIMEN', typifiedname: '', scientificname: '', institutioncode: 'SGO', year: '', ...o });
const place = (o: Partial<TypeRow>) => placeTypeRow(R(o), byName, k, authors);

describe('r278a 1: A, the typified name', () => {
  it('the basionym typified, with its author: placed on the page, as a homotypic name', () => {
    const p = place({ typifiedname: 'Echinocactus cinereus Phil.', scientificname: 'Copiapoa cinerea (Phil.) Britton & Rose', year: '1870' });
    expect(p).toMatchObject({ key: 'k1', rec: { rule: 'A', how: 'homotypic', name: 'Echinocactus cinereus Phil.', classes: ['holotype'] } });
  });
  it('collected after the basionym was published: not placed', () => {
    expect(place({ typifiedname: 'Echinocactus cinereus Phil.', year: '1890' })).toEqual({ why: 'A: collected after the name bearing the type was published' });
  });
  it('a name no page holds', () => {
    expect(place({ typifiedname: 'Copiapoa gigantea Backeb.' })).toEqual({ why: 'A: the name of no page' });
  });
});

describe('r278a 2: B, the identification alone', () => {
  it('a dated status collected no later than the basionym: placed', () => {
    expect(place({ typestatus: 'Isotype', scientificname: 'Copiapoa cinerea (Phil.) Britton & Rose', year: '1871' })).toMatchObject({ key: 'k1', rec: { rule: 'B', classes: ['duplicate'] } });
  });
  it('collected later, no year, or a neotype: not placed', () => {
    expect(place({ scientificname: 'Copiapoa cinerea (Phil.) Britton & Rose', year: '1900' })).toEqual({ why: 'B: collected after the name bearing the type was published' });
    expect(place({ scientificname: 'Copiapoa cinerea (Phil.) Britton & Rose' })).toEqual({ why: 'B: no year collected, or none for the name bearing the type' });
    expect(place({ typestatus: 'Neotype', scientificname: 'Copiapoa cinerea (Phil.) Britton & Rose', year: '1860' })).toEqual({ why: 'B: a neotype, epitype or kin with no typified name' });
  });
});

describe('r278a 3: open records, specimens, Kew\'s author', () => {
  it('each refused', () => {
    expect(place({ license: 'CC_BY_NC_4_0', typifiedname: 'Echinocactus cinereus Phil.' })).toEqual({ why: 'not CC0 or CC BY' });
    expect(place({ basisofrecord: 'MATERIAL_CITATION', typifiedname: 'Echinocactus cinereus Phil.' })).toEqual({ why: 'not a preserved specimen' });
    expect(place({ typifiedname: 'Echinocactus cinereus Hook.' })).toEqual({ why: "A: another author than Kew's" });
  });
});

const T = (o: Partial<TypeRecord>): TypeRecord => ({ gbif: '1', inst: 'SGO', classes: ['holotype'], name: 'Copiapoa cinerea (Phil.) Britton & Rose', how: 'own', rule: 'A', year: '', invalid: false, ...o });
describe('r278a 4: the lead and the guard', () => {
  it('holotype before lectotype before the duplicates', () => {
    expect(leadOf([T({ classes: ['duplicate'], gbif: 'd' }), T({ classes: ['lectotype'], gbif: 'l' })])).toMatchObject({ kind: 'lectotype', duplicates: 1, lead: { gbif: 'l' } });
    expect(leadOf([T({ classes: ['duplicate'], gbif: 'd' }), T({ classes: ['epitype'], gbif: 'e' })])).toMatchObject({ kind: 'duplicates' });
  });
  it('two herbaria holding the holotype: no line', () => {
    expect(typeLineOf([T({ inst: 'SGO' }), T({ inst: 'B' })], [])).toBeNull();
  });
});

describe('r278a 5: the elimination test and the filler year', () => {
  const others = otherNames('1', k);
  it("the heterotypic synonym is the species' other name", () => {
    expect(others.map((o) => o.name)).toEqual(['Copiapoa dealbata']);
  });
  it('a B record of 1925 could be the 1930 name\'s type: left out; an A record kept; one of 1940 kept', () => {
    expect(typeLineOf([T({ rule: 'B', year: '1925' })], others)).toBeNull();
    expect(typeLineOf([T({ rule: 'A', year: '1925' })], others)).not.toBeNull();
    expect(typeLineOf([T({ rule: 'B', year: '1940' })], others)).not.toBeNull();
  });
  it("UPS's 1600 is no year under B", () => {
    const left: string[] = [];
    expect(typeLineOf([T({ rule: 'B', year: '1600' })], [], (w) => left.push(w))).toBeNull();
    expect(left).toEqual(['filler year']);
  });
});

describe('r278a 9: a record whose GBIF id is not digits is not placed', () => {
  it('so nothing but digits reaches the record address the server builds', () => {
    expect(place({ gbifid: 'javascript:alert(1)' })).toEqual({ why: 'no GBIF id' });
    expect(place({ gbifid: '' })).toEqual({ why: 'no GBIF id' });
  });
});

describe('r278a 6: names Kew marks invalid', () => {
  it('left out and counted', () => {
    const p = place({ typifiedname: 'Copiapoa nuda Backeb.' });
    expect(p).toMatchObject({ key: 'k4', rec: { invalid: true } });
    const left: string[] = [];
    expect(typeLineOf([(p as { rec: TypeRecord }).rec], [], (w) => left.push(w))).toBeNull();
    expect(left).toEqual(['invalid']);
  });
});

describe('r278a 7: the fill and the words', () => {
  it('a line on one page, none on the other; a second run writes nothing', async () => {
    const docs = new Map<string, Record<string, unknown>>([['k1', { key: 'k1', name: { scientific: 'Copiapoa cinerea' } }], ['k4', { key: 'k4', name: { scientific: 'Copiapoa humilis' } }]]);
    const store = { files: () => [...docs.keys()], read: <X>(f: string) => structuredClone(docs.get(f)) as X, write: (f: string, d: unknown) => void docs.set(f, d as Record<string, unknown>) };
    const lines = async function* () { yield 'plant_name_id|taxon_status|taxon_name|taxon_authors|accepted_plant_name_id|homotypic_synonym|first_published|basionym_plant_name_id|parent_plant_name_id|taxon_rank|species|infraspecies|nomenclatural_remarks|a|b|c|d|e|f|g'; for (const r of kew) yield [r.id, r.status, r.name, r.authors, r.accepted, r.homotypic ? 'T' : '', r.year ? `(${r.year})` : '', r.basionym, r.parent, r.rank, r.sp, r.infra, r.invalid ? ', nom. inval.' : '', '', '', '', '', '', '', ''].join('|'); };
    const rows = async function* () { yield R({ gbifid: '777', typifiedname: 'Echinocactus cinereus Phil.', year: '1870', institutioncode: 'SGO' }); yield R({ gbifid: '778', typestatus: 'Isotype', typifiedname: 'Echinocactus cinereus Phil.', year: '1870', institutioncode: 'B' }); };
    const dl = { doi: '10.15468/dl.mmhn4x', day: '2026-12-14' };
    const c = await fillTypes(store, rows, lines, authors, dl);
    expect(c).toMatchObject({ rows: 2, placed: 2, read: 2, lines: 1, none: 1, changed: 2 });
    expect(docs.get('k1')!.type).toEqual({ status: 'ok', kind: 'holotype', gbif: '777', herbarium: 'SGO', name: 'Echinocactus cinereus Phil.', own: false, collected: '1870', duplicates: 1, download: dl.doi, read: dl.day });
    expect(docs.get('k4')!.type).toEqual({ status: 'none', download: dl.doi, read: dl.day });
    expect((await fillTypes(store, rows, lines, authors, dl)).changed).toBe(0);
    expect(typeWords(docs.get('k1')!.type as never, 'Copiapoa cinerea')).toEqual({ text: 'the holotype, at SGO, collected 1870', sheet: 'Echinocactus cinereus Phil.', href: 'https://www.gbif.org/occurrence/777', after: '; 1 duplicate', source: "GBIF's type specimens, CC0 and CC BY records only; download doi:10.15468/dl.mmhn4x of 2026-12-14." });
    expect(typeWords(docs.get('k4')!.type as never, 'Copiapoa humilis')!.text).toBe('none among the openly licensed records read');
    expect(typeWords(undefined, 'Copiapoa humilis')).toBeNull();
    expect(typeHtml(typeWords(docs.get('k1')!.type as never, 'Copiapoa cinerea'))).toBe('<p class="small muted" id="type-specimen"><b><a class="tw" href="/glossary#term-type-specimen">Type specimen</a>:</b> the holotype, at SGO, collected 1870, of <i>Echinocactus cinereus Phil.</i> (<a href="https://www.gbif.org/occurrence/777" rel="noopener">the GBIF record</a>); 1 duplicate. <span class="faint">(GBIF&#39;s type specimens, CC0 and CC BY records only; download doi:10.15468/dl.mmhn4x of 2026-12-14.)</span></p>');
    expect(typeHtml(null)).toBeNull();
    // A lead read by rule B, from the herbarium's own name for the sheet, is attributed to the herbarium (the reviewer's
    // reply of 15 December): what the elimination test leaves is the herbarium's identification, which no rule can check.
    const b = typeWords({ status: 'ok', kind: 'holotype', gbif: '901', herbarium: 'NY', name: 'Copiapoa humilis', own: true, recorded: true, collected: '1850', duplicates: 0, download: dl.doi, read: dl.day }, 'Copiapoa humilis')!;
    expect(b).toMatchObject({ text: 'the holotype, at NY, collected 1850', recorded: true });
    expect(typeHtml(b)).toContain('collected 1850, as the herbarium records it (<a href="https://www.gbif.org/occurrence/901"');
  });
});

describe('r278a 8: a name, herbarium or figure holding < and & reaches the page escaped', () => {
  it('every word escaped, the record link kept whole', () => {
    const h = typeHtml({ text: 'the holotype, at S<B & K, collected 1870', sheet: 'Echinocactus <script>x</script> & Phil.', href: 'https://www.gbif.org/occurrence/1?a=1&b="2"', after: '; 1 <dup> & more', source: "GBIF's <i>type</i> & co" })!;
    expect(h).not.toMatch(/<script|<dup>|<i>type|S<B/);
    expect(h).toContain('S&lt;B &amp; K');
    expect(h).toContain('<i>Echinocactus &lt;script&gt;x&lt;/script&gt; &amp; Phil.</i>');
    expect(h).toContain('href="https://www.gbif.org/occurrence/1?a=1&amp;b=&quot;2&quot;"');
    expect(h).toContain('GBIF&#39;s &lt;i&gt;type&lt;/i&gt; &amp; co');
  });
});

describe('r278a 10: records found and none named are not none', () => {
  const lines = async function* () { yield 'plant_name_id|taxon_status|taxon_name|taxon_authors|accepted_plant_name_id|homotypic_synonym|first_published|basionym_plant_name_id|parent_plant_name_id|taxon_rank|species|infraspecies|nomenclatural_remarks|a|b|c|d|e|f|g'; for (const r of kew) yield [r.id, r.status, r.name, r.authors, r.accepted, r.homotypic ? 'T' : '', r.year ? `(${r.year})` : '', r.basionym, r.parent, r.rank, r.sp, r.infra, r.invalid ? ', nom. inval.' : '', '', '', '', '', '', '', ''].join('|'); };
  const dl = { doi: '10.15468/dl.mmhn4x', day: '2026-12-14' };
  it('herbaria that disagree, a sheet left out, no Kew entry', async () => {
    const docs = new Map<string, Record<string, unknown>>([
      ['k1', { key: 'k1', name: { scientific: 'Copiapoa cinerea' } }],
      ['k4', { key: 'k4', name: { scientific: 'Copiapoa humilis' } }],
      // No entry in Kew's checklist (not a k key, no kew.entry): no record can be matched, so no field, and an old one goes.
      ['g9', { key: 'g9', name: { scientific: 'Copiapoa nova' }, type: { status: 'none', download: dl.doi, read: dl.day } }]
    ]);
    const store = { files: () => [...docs.keys()], read: <X>(f: string) => structuredClone(docs.get(f)) as X, write: (f: string, d: unknown) => void docs.set(f, d as Record<string, unknown>) };
    const rows = async function* () {
      // Two holotypes of Echinocactus cinereus at two herbaria: they disagree on the lead.
      yield R({ gbifid: '801', typifiedname: 'Echinocactus cinereus Phil.', year: '1870', institutioncode: 'SGO' });
      yield R({ gbifid: '802', typifiedname: 'Echinocactus cinereus Phil.', year: '1870', institutioncode: 'B' });
      // The only sheet for Copiapoa humilis is of a name Kew marks invalid: left out.
      yield R({ gbifid: '803', typifiedname: 'Copiapoa nuda Backeb.' });
    };
    const c = await fillTypes(store, rows, lines, authors, dl);
    expect(c).toMatchObject({ read: 3, lines: 0, none: 0, noEntry: 1, withheld: { disagree: 1, 'left out': 1, shared: 0 } });
    expect(docs.get('k1')!.type).toEqual({ status: 'withheld', why: 'disagree', download: dl.doi, read: dl.day });
    expect(docs.get('k4')!.type).toEqual({ status: 'withheld', why: 'left out', download: dl.doi, read: dl.day });
    expect('type' in docs.get('g9')!).toBe(false);
    expect(typeWords(docs.get('k1')!.type as never, 'Copiapoa cinerea')!.text).toBe('records found, none named here: herbaria disagree on which sheet is the type');
    expect(typeWords(docs.get('k4')!.type as never, 'Copiapoa humilis')!.text).toBe("records found, none named here: each is left out by this site's rule for types");
    for (const f of ['k1', 'k4']) expect(typeWords(docs.get(f)!.type as never, 'x')!.text).not.toMatch(/^none/);
    expect(typesLine(c, dl)).toContain('2 with records found and none named (1 each left out by the rule, 1 where herbaria disagree, 0 under a name two pages hold), 0 with none found, 1 with no entry');
    expect((await fillTypes(store, rows, lines, authors, dl)).changed).toBe(0);
  });
  it('a typified name two pages hold: placed on neither, and each told records were found under a shared name', () => {
    const two = pageNamesIndex([{ key: 'k1', entry: '1' }, { key: 'k4', entry: '4' }, { key: 'k1b', entry: '1' }], k);
    const p = placeTypeRow(R({ typifiedname: 'Echinocactus cinereus Phil.', year: '1870' }), two, k, authors);
    expect(p).toMatchObject({ why: 'A: the name of two pages' });
    expect((p as { shared?: string[] }).shared?.sort()).toEqual(['k1', 'k1b']);
    expect(typeWords({ status: 'withheld', why: 'shared', download: dl.doi, read: dl.day }, 'x')!.text).toBe('records found, none named here: they are filed under a name another page holds too');
  });
});

describe('r278a 11: where the name was published, drawn by the server', () => {
  it('as the component drew it: linked to BHL with its resolver named, or as text; every word escaped', () => {
    expect(publishedHtml({ text: 'Cactaceae 3: 86 (1922)', file: '2026-06-04', bhl: 'https://www.biodiversitylibrary.org/page/100001', byIpni: 40101 })).toBe('<p class="small muted names" id="first-published"><b>Published in</b> <a href="https://www.biodiversitylibrary.org/page/100001" rel="noopener">Cactaceae 3: 86 (1922)</a> (the page on BHL) <span class="faint">(WCVP, RBG Kew, file of 2026-06-04; page by BHL’s resolver for this citation, in the BHL title IPNI links its publication to (IPNI, RBG Kew))</span></p>');
    expect(publishedHtml({ text: 'Fl. Chil. 1: 2 (1850)' })).toBe('<p class="small muted names" id="first-published"><b>Published in</b> Fl. Chil. 1: 2 (1850) <span class="faint">(WCVP, RBG Kew)</span></p>');
    expect(publishedHtml(null)).toBe('');
    const h = publishedHtml({ text: 'Bull. <script>x</script> & "Soc." 4 (1900)', bhl: 'https://x.org/?a=1&b=<2>' });
    expect(h).toContain('>Bull. &lt;script&gt;x&lt;/script&gt; &amp; &quot;Soc.&quot; 4 (1900)</a>');
    expect(h).toContain('href="https://x.org/?a=1&amp;b=&lt;2&gt;"');
    expect(h).not.toContain('<script>');
  });
});
