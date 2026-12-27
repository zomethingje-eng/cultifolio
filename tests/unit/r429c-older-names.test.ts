/**
 * Round 429 (the reviewer's reply 131, part 5): the English names GBIF holds under an older name of the plant. Proves:
 *
 * 1. The list: a page with no English name of its own and a Kew entry; the entry's own name and its homotypic synonyms at
 *    species rank, matched to GBIF's usages by exact name and author; never a synonym on another type, another author's
 *    name, a variety, or the page's own GBIF key.
 * 2. The loquat: "Loquat" stands on GBIF's usage of the page's own Kew name, and the page takes it with the name it was given
 *    under, pooled over its sources; the index and the search read it as any name.
 * 3. The rows refused: another language, a scientific name, a genus alone, another script, a word of the names rule.
 * 4. A usage not answered leaves the page as it was ("not asked", never none); a second run changes nothing; the names go
 *    the day the page has an English name of its own; a build again carries them, and drops them for one of its own.
 * 5. Asked once: a run carries on where the last stopped, a 404 is an answer, no answer is none written.
 * 6. The page says each name's origin once, escaped, and its script's line of Wikidata's stands down; a name not shown is said
 *    as searched.
 * 7. The daily plan runs it after Wikidata's names, which come first, and before the index.
 *
 * On ba8b8312 (round 425) none of it exists: every test fails.
 */
import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { applyOlderNames, carryOlderNames, answersOf, fillOlderNames, listPage, olderCounts, usagesByPage, OLDER_NAMES, type OlderAnswer, type OlderPage, type UsageRow } from '$dossier/older-names';
import { englishNames, indexNames } from '$dossier/index-entry';
import { fillWikidataNames } from '$dossier/wikidata-names';
import { olderNameHtml } from '$lib/ui/ref/older-name-line';
import { namesSource } from '$lib/ui/ref/upstream';
import { wantedNames, usagesOf, askMissing, answersFile, authorLetters } from '../../scripts/older-names';
import { parsePlan } from '../../scripts/corpus-step.mjs';

const AT = '2026-12-27T16:00:00.000Z';
const loquat = (rows: OlderPage['name']['vernacular'] = []): OlderPage => ({
  key: 'k2901791',
  name: { scientific: 'Eriobotrya japonica', synonyms: ['Mespilus japonica Thunb.'], vernacular: rows, kew: { synonyms: ['Crataegus bibas', 'Mespilus japonica'] } },
  upstream: { 'gbif.vernacular': { status: 'ok', at: AT } }
});
const LIST: UsageRow[] = [['k2901791', 3024200, 'Mespilus japonica', 'homotypic', 't'], ['k2901791', 3024146, 'Eriobotrya japonica', 'own', 't']];
const answer = (k: number, rows: Array<[string, string, string?]>): [number, OlderAnswer] => [k, { k, s: 'ok', at: AT, rows: rows.map(([n, l, s]) => ({ n, l, s })) }];
const SCOPE = { genera: new Set(['eriobotrya', 'photinia', 'mespilus']) };
const take = (d: OlderPage, answers: Array<[number, OlderAnswer]>, list: UsageRow[] = LIST) => { const c = olderCounts(); return { changed: applyOlderNames(d, usagesByPage(list).get(d.key), new Map(answers), SCOPE, c), c }; };
const both = [answer(3024146, [['Loquat', 'eng', 'A'], ['Loquat', 'eng', 'B'], ['Néflier du Japon', 'fra', 'A']]), answer(3024200, [['Loquat', 'eng', 'A'], ['Japanese medlar', 'eng', 'C']])];

describe('r429c: the list', () => {
  it('1: the names of one type, at species rank, by exact name and author', async () => {
    const scientific = 'Eriobotrya japonica';
    expect(listPage({ key: 'k1', ids: {}, name: { scientific, vernacular: [{ name: 'Loquat', lang: 'eng' }] } })).toBeNull();
    expect(listPage({ key: 'k1', ids: {}, name: { scientific, vernacular: [{ name: 'Tree', lang: 'eng' }] } })).toEqual({ key: 'k1', gbif: undefined, entry: '1' }); // a word no page is named by
    expect(listPage({ key: 'g5', ids: { gbif: 5 }, name: { scientific, vernacular: [] } })).toBeNull();
    expect(listPage({ key: 'k1', ids: { gbif: 9 }, name: { scientific, vernacular: [{ name: 'Néflier', lang: 'fra' }, { name: 'Loquat', lang: 'eng', under: { name: 'X y', gbif: 3 } }] } })).toEqual({ key: 'k1', gbif: 9, entry: '1' });
    const kew = ['plant_name_id|taxon_rank|taxon_name|taxon_authors|accepted_plant_name_id|homotypic_synonym',
      '1|Species|Eriobotrya japonica|(Thunb.) Lindl.|1|', '2|Species|Mespilus japonica|Thunb.|1|T', '3|Species|Crataegus bibas|Lour.|1|', '4|Variety|Mespilus japonica var. x|Thunb.|1|T', '5|Species|Photinia other|Auth.|9|T'];
    const want = await wantedNames(kew, [{ key: 'k1', gbif: 10786206, entry: '1' }]);
    expect([...want.keys()]).toEqual(['Eriobotrya japonica', 'Mespilus japonica']);
    const row = (id: number, name: string, author: string, rank = 'SPECIES', syn = 't') => { const c = Array(30).fill('\\N'); c[0] = String(id); c[3] = syn; c[5] = rank; c[18] = `${name} ${author}`; c[19] = name; return c.join('\t'); };
    const { list, otherAuthor } = await usagesOf([row(3024146, 'Eriobotrya japonica', '(Thunb.)Lindl.'), row(10786206, 'Mespilus japonica', 'Thunb.'), row(7, 'Mespilus japonica', 'Thunb.'), row(8, 'Mespilus japonica', 'Hort.'), row(9, 'Crataegus bibas', 'Lour.'), row(6, 'Mespilus japonica', 'Thunb.', 'VARIETY')], want);
    expect(list).toEqual([['k1', 3024146, 'Eriobotrya japonica', 'own', 't'], ['k1', 7, 'Mespilus japonica', 'homotypic', 't']]);
    expect(otherAuthor).toBe(1);
    expect(authorLetters('(Müll.Arg.) Benth. & Hook.f.')).toBe(authorLetters('(Mull. Arg.) Benth. & Hook. f.'));
  });
});

describe('r429c: the rule', () => {
  it("2: the loquat's page takes Loquat, and says the name it was given under", () => {
    const d = loquat([{ name: 'Néflier', lang: 'fra' }]);
    const { changed, c } = take(d, both);
    expect(changed).toBe(true);
    expect(d.name.vernacular).toEqual([
      { name: 'Néflier', lang: 'fra' },
      { name: 'Loquat', lang: 'eng', source: 'A', sources: 2, alsoFrom: ['B'], under: { name: 'Eriobotrya japonica', gbif: 3024146 } },
      { name: 'Japanese medlar', lang: 'eng', source: 'C', under: { name: 'Mespilus japonica', gbif: 3024200 } }
    ]);
    expect(englishNames(d.name.vernacular, { genus: d.name.scientific, genera: SCOPE.genera }).common).toBe('Loquat');
    expect(indexNames(d.name.vernacular, { genus: 'Eriobotrya' })).toEqual({ common: 'Loquat', commons: ['Japanese medlar'] });
    expect(d.upstream[OLDER_NAMES]).toEqual({ status: 'ok', at: AT, detail: '2 English names GBIF holds under Eriobotrya japonica (3024146), Mespilus japonica (3024200)' });
    expect(c).toMatchObject({ listed: 1, answered: 1, taken: 1, changed: 1 });
  });
  it('3: what is refused', () => {
    const d = loquat();
    const { c } = take(d, [answer(3024146, [['Mespilus japonica', 'eng'], ['Photinia', 'eng'], ['Locuata', 'spa'], ['Бибас', 'eng'], ['Kaffir plum', 'eng'], ['Unmarked', '']]), answer(3024200, [])]);
    expect(d.name.vernacular).toEqual([]);
    expect(d.upstream[OLDER_NAMES]).toBeUndefined();
    expect(c).toMatchObject({ taken: 0, none: 1, refused: 3, changed: 0 });
    const e = loquat();
    take(e, [answer(3024146, [['Kaffir plum', 'eng'], ['Loquat', 'eng']]), answer(3024200, [])]);
    expect(e.name.vernacular.map((v) => v.name)).toEqual(['Loquat']);
    expect(e.upstream[OLDER_NAMES]!.detail).toContain("1 name left out by the site's rule on slur words");
  });
  it("3b: an older name spelt as another page's name is not read", () => {
    const d = loquat(), c = olderCounts();
    applyOlderNames(d, usagesByPage(LIST).get(d.key), new Map(both), { ...SCOPE, heldElsewhere: (x) => x === 'Mespilus japonica' }, c);
    expect(d.name.vernacular.map((v) => v.name)).toEqual(['Loquat']);
    expect(d.name.vernacular[0].sources).toBe(2);
  });
  it('4: not asked is left; run again it changes nothing; it goes for a name of its own; a build carries it', async () => {
    const waiting = loquat();
    expect(take(waiting, [both[0]])).toMatchObject({ changed: false, c: { waiting: 1 } });
    expect(waiting).toEqual(loquat());
    const d = loquat();
    take(d, both);
    const again = structuredClone(d);
    expect(take(again, both).changed).toBe(false);
    expect(again).toEqual(d);
    // Built again: carried as it was, with the day GBIF was asked; not onto a page the build named, nor another plant's.
    const built = loquat();
    expect(carryOlderNames(d, built)).toBe(true);
    expect(built).toEqual(d);
    const named = loquat([{ name: 'Loquat tree', lang: 'eng', source: 'Z' }]);
    expect(carryOlderNames(d, named)).toBe(false);
    expect(named.upstream[OLDER_NAMES]).toBeUndefined();
    expect(carryOlderNames(d, { ...loquat(), name: { ...loquat().name, scientific: 'Eriobotrya deflexa' } })).toBe(false);
    // The day a source gives the page its own.
    const own = structuredClone(d);
    own.name.vernacular.unshift({ name: 'Loquat tree', lang: 'eng', source: 'Z' });
    expect(take(own, both)).toMatchObject({ changed: true, c: { own: 1, gone: 1 } });
    expect(own.name.vernacular).toEqual([{ name: 'Loquat tree', lang: 'eng', source: 'Z' }]);
    expect(own.upstream[OLDER_NAMES]).toBeUndefined();
    // Over a store: a page the list no longer holds loses them too, and a dry run writes nothing.
    const files: Record<string, OlderPage> = { 'k2901791.json': structuredClone(d), 'k9.json': { ...loquat([{ name: 'Fern palm', lang: 'eng' }]), key: 'k9' } };
    const wrote: string[] = [];
    const store = { files: () => Object.keys(files), read: <T,>(f: string) => structuredClone(files[f]) as T, write: (f: string) => { wrote.push(f); } };
    const run = (list: UsageRow[], dry = false) => fillOlderNames(store, async (pages) => { expect(pages.map((p) => p.key)).toEqual(['k2901791']); return { list, answers: new Map(both) }; }, dry);
    expect((await run(LIST)).changed).toBe(0);
    expect((await run([], true)).gone).toBe(1);
    expect(wrote).toEqual([]);
    await run([]);
    expect(wrote).toEqual(['k2901791.json']);
  });
  it("4b: Wikidata is still asked for a page named so, and its name comes first", async () => {
    const d = { ...loquat(), ids: { gbif: 10786206, wikidata: 'Q41505' } };
    take(d, both);
    let written: OlderPage | undefined;
    const store = { files: () => ['k2901791.json'], read: <T,>() => structuredClone(d) as T, write: (_: string, x: unknown) => { written = x as OlderPage; } };
    const b = { item: { value: 'http://www.wikidata.org/entity/Q41505' }, st: { value: 's1' }, name: { value: 'loquat', 'xml:lang': 'en' }, rank: { value: 'http://wikiba.se/ontology#NormalRank' } };
    const c = await fillWikidataNames(store, (async () => ({ status: 'ok', data: { results: { bindings: [b] } } })) as never, { keyed: true });
    expect(c.keyed).toBe(1);
    take(written!, both);
    expect(written!.name.vernacular.map((v) => [v.name, v.source, v.under])).toEqual([['loquat', 'Wikidata', undefined]]);
  });
});

describe('r429c: asking GBIF', () => {
  it('5: only what has no answer, a line as each comes', async () => {
    const bulk = mkdtempSync(join(tmpdir(), 'r429c-'));
    mkdirSync(join(bulk, 'older-names'));
    writeFileSync(answersFile(bulk), JSON.stringify({ k: 1, s: 'ok', at: AT, rows: [] }) + '\n{"k":2,"s":"o');
    const asked: string[] = [];
    const ask = (async (url: string, init?: RequestInit) => {
      asked.push(url);
      expect(init?.headers).toBeUndefined();
      const k = /species\/(\d+)\//.exec(url)![1];
      if (k === '3') return new Response('', { status: 404 });
      if (k === '4') return new Response('', { status: 429 });
      return new Response(JSON.stringify({ results: [{ vernacularName: 'Loquat', language: 'eng', source: 'A', preferred: true }], endOfRecords: true }));
    }) as typeof fetch;
    const list = [1, 2, 3, 4].map((k): UsageRow => ['k1', k, 'X y', 'own']);
    expect(await askMissing(bulk, list, () => {}, ask, 0)).toEqual({ asked: 2, failed: 1 });
    const got = answersOf(readFileSync(answersFile(bulk), 'utf8'));
    expect([...got.keys()].sort()).toEqual([1, 2, 3]);
    expect(got.get(2)).toMatchObject({ s: 'ok', rows: [{ n: 'Loquat', l: 'eng', s: 'A', p: 1 }] });
    expect(got.get(3)).toMatchObject({ s: 'none', rows: [] });
    expect(asked.some((u) => u.includes('/species/1/'))).toBe(false);
  });
});

describe('r429c: the page', () => {
  const text = (h: string) => h.replace(/<[^>]+>/g, '');
  it('6: each name with the name it was given under, once', () => {
    const d = loquat();
    take(d, both);
    expect(text(olderNameHtml(d, ['Loquat', 'Japanese medlar']))).toBe('English names Loquat, given under Eriobotrya japonica; Japanese medlar, given under Mespilus japonica. (GBIF Backbone, read 2026-12-27, CC BY 4.0)');
    expect(olderNameHtml(d, ['Loquat'])).toContain('<b>English name</b> Loquat, given under <a href="https://www.gbif.org/species/3024146" rel="noopener"><i>Eriobotrya japonica</i></a>.');
    expect(text(olderNameHtml(d, []))).toMatch(/^Found by search as “Loquat”, given under Eriobotrya japonica; “Japanese medlar”, given under Mespilus japonica\. It is not among/);
    expect(olderNameHtml(loquat([{ name: 'Fig', lang: 'eng' }]), ['Fig'])).toBe('');
    const bad = loquat();
    take(bad, [answer(3024146, [['A <b>loquat', 'eng']]), answer(3024200, [])]);
    expect(olderNameHtml(bad, ['A <b>loquat'])).toContain('A &lt;b&gt;loquat');
    // A page with no GBIF key would say "not read" of Wikidata's names over a name it shows.
    expect(namesSource({ ids: {}, name: loquat().name, upstream: {} })).toMatchObject({ word: 'not read' });
    expect(namesSource({ ids: {}, name: d.name, upstream: {} })).toBeNull();
    const page = readFileSync('src/routes/species/[slug]/+page.server.ts', 'utf8');
    expect(page).toContain('olderNameHtml(d, commonNames) + spot.names');
  });
  it('7: the daily plan', () => {
    const steps = (parsePlan(readFileSync('scripts/corpus-plan-daily.txt', 'utf8')) as Array<{ line: string }>).map((s) => s.line);
    const at = steps.indexOf('daily dossier --fill older-names --bulk bulk --ask');
    expect(at).toBeGreaterThan(steps.indexOf('daily dossier --fill wikidata-names --keyed'));
    expect(at).toBeLessThan(steps.indexOf('dossier --index'));
  });
});
