/**
 * Round 308 (DATA-1; the owner's decision of 17 December 2026, D43; the reviewer's replies 12 and 17): one rule, in one
 * file, keeps a common name that holds a word on a short list of slurs out of every source's names, in every language.
 *
 * 1. The rule (`slurName`): every spelling the 17 December scan found, in any case and inside a compound; "cafre" as a
 *    whole word and its plural; "squaw" at a word's start; both forms of the word beginning with "n". Not the words a
 *    wider probe found that are not the word ("squash", "Honiggras", "snakefern", "cickafark"), nor a German "Käfer",
 *    nor a surname holding "caffre" or "caffer" (the re-scan found Caffrey and McCafferty), nor a scientific name with
 *    "caffra" or "cafra".
 * 2. The builder (`leaveOutNames`, `wikidataNames`): such a row leaves a page, in any language or none, and the record
 *    of its source says how many, never which; a count carried by a build that does not ask again is kept.
 * 3. The second guard (`englishNames`, `indexNames`): a page whose first name the rule holds leads with the next, or with
 *    none; a scientific older name stays; the other spellings the search reads hold none.
 * 4. GRIN's names (round 298): the five the owner excluded on 17 December are held by the rule, counted in its own place.
 * 5. The fill and the index step on the real builder: `--fill names-rule --dry-run` counts and writes nothing; the fill
 *    rewrites only the files holding such a row, and a second run finds none; `--index` says its new line and the
 *    finished index holds no listed word.
 * 6. The made-up corpus the browser tests read (the fixture index and page files) holds no listed word.
 *
 * Tests assert behaviour, not the list's text (house rule r85q). On 8171b33d: 1, 2, 4 and 5 FAILED (no
 * `$core/names-rule`, no `leaveOutNames`, no `--fill names-rule`); 3 FAILED ("Kaffir Fig" led a page given it by more
 * sources, and a spelling held one).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { slurName, leftOutOf, withLeftOut } from '$core/names-rule';
import { leaveOutNames, fillNamesRule, namesRuleLine, carriedLeftOut, WIKIDATA_ROW_SOURCE } from '$dossier/names-left-out';
import { wikidataNames, wdNamesRecord, WIKIDATA_SOURCE } from '$dossier/wikidata-names';
import { englishNames, indexNames, type IndexEntry } from '$dossier/index-entry';
import { grinAdds, grinExcluded, addGrinNames, grinLine, grinNamesText, parseGrinNames, GRIN_EXCLUDED } from '$dossier/grin-names';
import { vernacularMark } from '../../scripts/names-step';
import { slugify } from '../../src/lib/core/names';

/** The word beginning with "n", in its two forms, made here so the test file does not spell it out. */
const N1 = ['nig', 'ger'].join(''), N2 = ['nig', 'ga'].join('');

describe('r308a 1: the rule', () => {
  it('every spelling the scan found, in any case, alone or inside a compound', () => {
    for (const n of ['Kaffir lime', 'KAFFIR FIG', 'kaffir-boxthorn', 'Kaffirboom', 'Cape Kaffirboom', 'Small Kaffir Tree', 'Kaffer-pruim', 'rooikafferlelie', 'Kafir corn', 'Kaffre', 'Caffre bread', 'Caffer melon',
      'Squawroot', 'squaw-root', 'Golden squaw-weed', 'Squaw carpet', 'SQUAW CURRANT', "black fellow's yam", 'Blackfellow yam', 'Black-fellows bread', `${N1}head`, `Black ${N2}`, 'Lis des Cafres, Glaïeul écarlate', 'Oreille cafre', 'Maïs cafre', 'sorgo-cafre'])
      expect(slurName(n), n).toBe(true);
  });
  it('not the words the wider probe found that are not the word, nor "Käfer", nor a longer word holding "cafre"', () => {
    for (const n of ['squash', 'Summer squash', 'Black yam', 'fellow yam', 'Honiggras', 'snakefern', 'cickafark', 'Käferblume', 'Kaffee', 'Kaffeestrauch', 'cafreal', 'Escafre', 'McCafferty\'s oak', 'Caffrey\'s lily', 'Makrut lime', 'Ice plant', 'Hottentot-fig', 'Bastard toadflax', 'Bushman\'s poison', 'Gypsywort', 'Rice Paddy Herb', '', '   '])
      expect(slurName(n), n).toBe(false);
    expect(slurName(undefined)).toBe(false);
    expect(slurName(42)).toBe(false);
  });
  it('a scientific name with "caffra" or "cafra" is no common name the rule reads, and is not held', () => {
    for (const n of ['Erythrina caffra', 'Euclea crispa subsp. caffra', 'Dovyalis caffra', 'Hesperantha cafra']) expect(slurName(n), n).toBe(false);
  });
  it('the record\'s clause: a count, added to, replaced, taken away at none, never a name', () => {
    expect(leftOutOf(withLeftOut('names fetched 2026-12-20', 2))).toBe(2);
    expect(withLeftOut(withLeftOut('names fetched 2026-12-20', 2), 3)).toBe(withLeftOut('names fetched 2026-12-20', 3));
    expect(withLeftOut(withLeftOut('names fetched 2026-12-20', 2), 0)).toBe('names fetched 2026-12-20');
    expect(withLeftOut(undefined, 0)).toBeUndefined();
    expect(leftOutOf(undefined)).toBe(0);
    expect(slurName(withLeftOut('x', 7))).toBe(false); // the clause holds no listed word
  });
});

const page = (rows: Array<{ name: string; lang?: string; source?: string }>, upstream: Record<string, { status: string; at?: string; detail?: string }> = { 'gbif.vernacular': { status: 'ok', at: '2026-12-01T00:00:00Z', detail: 'names fetched 2026-12-01' } }) => ({ name: { vernacular: rows.map((r) => ({ ...r })) }, upstream: JSON.parse(JSON.stringify(upstream)) });

describe('r308a 2: the builder', () => {
  it('a row holding a listed word leaves the page, in any language or none; the record says how many, not which', () => {
    const d = page([{ name: 'Ice plant', lang: 'eng', source: 'A' }, { name: 'Kaffir Fig', lang: 'eng', source: 'A' }, { name: 'Kaffervy', lang: 'afr', source: 'B' }, { name: 'Squawroot' }, { name: 'Sourfig', lang: 'eng', source: WIKIDATA_ROW_SOURCE }, { name: 'Kaffir sourfig', lang: 'eng', source: WIKIDATA_ROW_SOURCE }], { 'gbif.vernacular': { status: 'ok', at: '2026-12-01T00:00:00Z', detail: 'names fetched 2026-12-01' }, 'wikidata.names': { status: 'ok', at: '2026-12-01T00:00:00Z', detail: 'Wikidata\'s item Q1; 1 English name taken: "Sourfig"' } });
    expect(leaveOutNames(d, '2026-12-20T00:00:00Z')).toEqual({ gbif: 3, wikidata: 1 });
    expect(d.name.vernacular.map((v) => v.name)).toEqual(['Ice plant', 'Sourfig']);
    expect(leftOutOf(d.upstream['gbif.vernacular'].detail)).toBe(3);
    expect(leftOutOf(d.upstream['wikidata.names'].detail)).toBe(1);
    expect(d.upstream['gbif.vernacular'].detail!.startsWith('names fetched 2026-12-01; ')).toBe(true);
    for (const u of Object.values(d.upstream as Record<string, { detail?: string }>)) expect(slurName(u.detail), u.detail).toBe(false);
    expect(WIKIDATA_ROW_SOURCE).toBe(WIKIDATA_SOURCE);
  });
  it('a page with none is left exactly as it was, and a second run changes nothing', () => {
    const d = page([{ name: 'Ice plant', lang: 'eng' }]);
    const before = JSON.stringify(d), rows = d.name.vernacular;
    expect(leaveOutNames(d, '2026-12-20T00:00:00Z')).toEqual({ gbif: 0, wikidata: 0 });
    expect(JSON.stringify(d)).toBe(before);
    expect(d.name.vernacular).toBe(rows);
    const e = page([{ name: 'Kaffir boxthorn', lang: 'eng' }]);
    leaveOutNames(e, '2026-12-20T00:00:00Z');
    const once = JSON.stringify(e);
    leaveOutNames(e, '2026-12-21T00:00:00Z');
    expect(JSON.stringify(e)).toBe(once);
    expect(e.name.vernacular).toEqual([]);
  });
  it('Wikidata\'s rule: such a name is neither taken nor listed among the refused, and the record counts it', () => {
    const r = wikidataNames([{ name: 'Kaffir sourfig', lang: 'en', rank: 'normal', refs: [] }, { name: 'Sourfig', lang: 'en', rank: 'normal', refs: [] }, { name: 'Squaw berry', lang: 'en', rank: 'deprecated', refs: [] }], { scientific: 'Carpobrotus edulis' });
    expect(r.rows.map((v) => v.name)).toEqual(['Sourfig']);
    expect(r.refused).toEqual([]);
    expect(r.left).toBe(2);
    const rec = wdNamesRecord('Q1', r, '2026-12-20T00:00:00Z');
    expect(leftOutOf(rec.detail)).toBe(2);
    expect(slurName(rec.detail)).toBe(false);
    expect(wikidataNames([{ name: 'Sourfig', lang: 'en', rank: 'normal', refs: [] }], { scientific: 'Carpobrotus edulis' })).not.toHaveProperty('left');
  });
  it('the build\'s names mark keeps the count; a build that carries the names keeps the count of the build before', () => {
    const at = '2026-12-20T00:00:00.000Z';
    expect(leftOutOf(vernacularMark({ status: 'ok', at, detail: withLeftOut(undefined, 2) }, null))).toBe(2);
    expect(vernacularMark({ status: 'ok', at, detail: withLeftOut(undefined, 2) }, null)!.startsWith('names fetched 2026-12-20')).toBe(true);
    expect(vernacularMark({ status: 'ok', at }, null)).toBe('names fetched 2026-12-20'); // none left out: as before
    const prev = { detail: withLeftOut('names fetched 2026-12-01', 2) };
    expect(carriedLeftOut(prev)).toBe(2);
    expect(leftOutOf(vernacularMark({ status: 'ok', at, detail: withLeftOut('carried from build of 2026-12-01', carriedLeftOut(prev)) }, prev))).toBe(2);
  });
});

const v = (name: string, source = 'A', lang = 'eng') => ({ name, lang, source });

describe('r308a 3: the second guard, where English names are picked', () => {
  it('a page whose first name the rule holds leads with the next, whatever file it is read from', () => {
    expect(englishNames([v('Kaffir Fig'), v('Kaffir Fig', 'B'), v('Kaffir Fig', 'C'), v('Ice plant')] as never, { genus: 'Carpobrotus edulis' })).toEqual({ common: 'Ice plant' });
  });
  it('or with none, where it has no other: the scientific name alone', () => {
    expect(englishNames([v('Kaffir boxthorn'), v('Kaffir boxthorn', 'B')] as never, { genus: 'Lycium afrum' })).toEqual({});
  });
  it('a comma list loses only the listed part; the spellings the search reads hold none', () => {
    const r = indexNames([v('Kaffir Lily, River-lily'), v('Kaffir-lily', 'B'), v('Squawroot', 'NCBI Taxonomy', undefined as never), v('Crimson flag')] as never, { genus: 'Hesperantha coccinea' });
    expect([r.common, ...(r.commons ?? []), ...(r.spellings ?? [])].some((n) => slurName(n))).toBe(false);
    expect([r.common, ...(r.commons ?? [])].sort()).toEqual(['Crimson flag', 'River-lily']);
  });
  it('a quoted article titled with such a name, or a preferred name the article uses, never heads the page', () => {
    const r = englishNames([v('Kaffir lime'), { ...v('Kaffir lime', 'B'), preferred: true }, v('Makrut lime')] as never, { genus: 'Citrus hystrix', wiki: { title: 'Kaffir lime', text: 'The kaffir lime is a citrus fruit.' } });
    expect(r).toEqual({ common: 'Makrut lime' });
  });
  it('a scientific older name with "caffra" stays an older name; the page is not emptied by it', () => {
    const r = englishNames([v('Coral tree'), v('Erythrina caffra')] as never, { genus: 'Erythrina lysistemon', older: ['Erythrina caffra'] });
    expect(r.common).toBe('Coral tree');
  });
});

describe('r308a 4: GRIN\'s names', () => {
  const FIVE = ['Kaffir palm', 'Kaffir-date', 'Kaffir-lily', 'Kaffir-plum', 'squaw-apple']; // the owner's five of 17 December 2026
  it('the five the owner excluded are held by the rule, so they left the hand-kept list', () => {
    for (const n of FIVE) { expect(slurName(n), n).toBe(true); expect(grinExcluded(n), n).toBe(true); }
    expect(GRIN_EXCLUDED.map((x) => x.name)).toEqual([]);
  });
  it('each is counted by the names rule, apart from the other reasons, and enters no entry', () => {
    const a = grinAdds({ name: 'Harpephyllum afrum' }, ['Kaffir-date', 'Kaffir-plum', 'wild plum']);
    expect(a).toEqual({ add: ['wild plum'], rule: 2, held: 0, excluded: 0, waiting: 0, own: 0, twice: 0, odd: 0 });
    const g = parseGrinNames(grinNamesText({ version: 'a test version', day: '2026-12-20', sha256: 'c'.repeat(64) }, new Map([['k1', FIVE], ['k2', ['wild plum']]])))!;
    const r = addGrinNames([{ key: 'k1', slug: 'a-b', name: 'A b', photos: 0, open: 0, climate: 'none' }, { key: 'k2', slug: 'c-d', name: 'C d', photos: 0, open: 0, climate: 'none' }] as never as IndexEntry[], g);
    expect(r.index[0].commons).toBeUndefined();
    expect(r.count.rule).toBe(5);
    expect(grinLine(r.count, g)).toContain('left out: 5 by the names rule, 0 the index already holds');
  });
});

/** A project folder as the builder is run in: the Welwitschia fixture as these pages. */
function folder(pages: Array<{ id: string; name: string; vernacular: Array<{ name: string; lang?: string; source?: string }> }>) {
  const dir = mkdtempSync(join(tmpdir(), 'r308a-'));
  const v3 = join(dir, 'static/s/v3');
  mkdirSync(v3, { recursive: true });
  mkdirSync(join(dir, 'scripts'), { recursive: true });
  for (const p of pages) {
    const d = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k339841.json', 'utf8'));
    d.key = p.id;
    d.slug = slugify(p.name);
    d.name.scientific = p.name;
    d.name.genus = p.name.split(' ')[0];
    d.name.synonyms = [];
    d.name.vernacular = p.vernacular;
    delete d.name.kew;
    d.ids = {};
    writeFileSync(join(v3, `${p.id}.json`), JSON.stringify(d));
  }
  writeFileSync(join(dir, 'fake.mjs'), "globalThis.fetch = async () => { throw new TypeError('fetch failed'); };\n");
  return { dir, v3 };
}
const root = resolve('.');
const build = (dir: string, ...more: string[]) => spawnSync(process.execPath, ['--import', pathToFileURL(join(dir, 'fake.mjs')).href, '--import', pathToFileURL(join(root, 'node_modules/tsx/dist/loader.mjs')).href, join(root, 'scripts/build-dossiers.ts'), ...more], { cwd: dir, encoding: 'utf8', env: { ...process.env, TSX_TSCONFIG_PATH: join(root, 'tsconfig.json') } });
const snapshot = (v3: string) => Object.fromEntries(readdirSync(v3).filter((f) => /^k\d+\.json$/.test(f)).map((f) => [f, `${statSync(join(v3, f)).mtimeMs} ${readFileSync(join(v3, f), 'utf8')}`]));

describe('r308a 5: the fill and the index step, on the real builder', () => {
  const PAGES = [
    { id: 'k601', name: 'Carpobrotus edulis', vernacular: [v('Kaffir Fig'), v('Kaffir Fig', 'B'), v('Ice plant'), v('Kaffervy', 'C', 'afr'), v('Hottentotsvy', 'C', 'afr')] },
    { id: 'k602', name: 'Lycium afrum', vernacular: [v('Kaffir boxthorn'), v('Kaffir boxthorn', 'B')] },
    { id: 'k603', name: 'Sorghum bicolor', vernacular: [v('Sorghum'), v('Sorgho commun, Maïs cafre, Mapimbe', 'D', 'fra'), { name: 'sorgo-cafre', lang: 'por', source: 'D' }] },
    { id: 'k604', name: 'Ribes cereum', vernacular: [v('Wax currant'), { name: 'Squaw currant', source: 'E' }] },
    { id: 'k605', name: 'Aloe vera', vernacular: [v('Barbados aloe'), v('Aloe', 'B')] }
  ];
  it('--dry-run counts and writes nothing; the fill writes only the four files with such a row; a second run finds none; --index says its line', () => {
    const { dir, v3 } = folder(PAGES);
    const before = snapshot(v3);
    const dry = build(dir, '--fill', 'names-rule', '--dry-run');
    expect(dry.status, dry.stderr).toBe(0);
    expect(dry.stdout).toContain(namesRuleLine({ read: 5, pages: 4, rows: 8, gbif: 8, wikidata: 0, unreadable: [] }, false));
    expect(snapshot(v3)).toEqual(before);
    const run = build(dir, '--fill', 'names-rule');
    expect(run.status, run.stderr).toBe(0);
    expect(run.stdout).toContain(namesRuleLine({ read: 5, pages: 4, rows: 8, gbif: 8, wikidata: 0, unreadable: [] }, true));
    const after = snapshot(v3);
    expect(Object.keys(after).filter((f) => after[f] !== before[f]).sort()).toEqual(['k601.json', 'k602.json', 'k603.json', 'k604.json']);
    for (const f of Object.keys(after)) {
      const d = JSON.parse(readFileSync(join(v3, f), 'utf8'));
      expect(d.name.vernacular.some((x: { name: string }) => slurName(x.name)), f).toBe(false);
      expect(slurName(JSON.stringify(d.upstream)), f).toBe(false);
    }
    const k601 = JSON.parse(readFileSync(join(v3, 'k601.json'), 'utf8'));
    expect(k601.name.vernacular.map((x: { name: string }) => x.name)).toEqual(['Ice plant', 'Hottentotsvy']);
    expect(leftOutOf(k601.upstream['gbif.vernacular'].detail)).toBe(3);
    const again = build(dir, '--fill', 'names-rule');
    expect(again.status, again.stderr).toBe(0);
    expect(again.stdout).toContain(namesRuleLine({ read: 5, pages: 0, rows: 0, gbif: 0, wikidata: 0, unreadable: [] }, true));
    const ix = build(dir, '--index');
    expect(ix.status, ix.stderr).toBe(0);
    expect(ix.stdout).toContain('names rule (src/lib/core/names-rule.ts): the page files record 8 names left out on 4 pages; 0 more English names left out here, on 0 pages; the hand list\'s rules ("Hottentot", "Wandering Jew") set back 0 names on 0 pages, the first English name on 0 ("Hottentot" 0, "Wandering Jew" 0)');
    const idx = JSON.parse(readFileSync(join(v3, 'index.json'), 'utf8')) as IndexEntry[];
    for (const e of idx) for (const n of [e.common, ...(e.commons ?? []), ...(e.spellings ?? [])]) expect(slurName(n), `${e.name}: ${n}`).toBe(false);
    expect(idx.find((e) => e.key === 'k601')!.common).toBe('Ice plant');
    expect(idx.find((e) => e.key === 'k602')!.common).toBeUndefined();
    expect(idx.find((e) => e.key === 'k602')!.commons).toBeUndefined();
  }, 240_000);
  it('--index before the fill: the second guard leaves the names out of the index all the same, and says how many', () => {
    const { dir, v3 } = folder(PAGES);
    const ix = build(dir, '--index');
    expect(ix.status, ix.stderr).toBe(0);
    expect(ix.stdout).toContain('names rule (src/lib/core/names-rule.ts): the page files record 0 names left out on 0 pages; 4 more English names left out here, on 2 pages;');
    const idx = JSON.parse(readFileSync(join(v3, 'index.json'), 'utf8')) as IndexEntry[];
    for (const e of idx) for (const n of [e.common, ...(e.commons ?? []), ...(e.spellings ?? [])]) expect(slurName(n), `${e.name}: ${n}`).toBe(false);
  }, 120_000);
  it('the loop itself: an unreadable file is said, never written', () => {
    const files: Record<string, string> = { 'k1.json': JSON.stringify(page([v('Squawroot'), v('Blue cohosh')])), 'k2.json': '{"name": "Kaffir', 'k3.json': JSON.stringify(page([v('Blue cohosh')])) };
    const wrote: string[] = [];
    const c = fillNamesRule({ files: () => Object.keys(files), text: (f) => files[f], write: (f) => wrote.push(f) }, '2026-12-20T00:00:00Z', true);
    expect(c).toEqual({ read: 3, pages: 1, rows: 1, gbif: 1, wikidata: 0, unreadable: ['k2.json'] });
    expect(wrote).toEqual(['k1.json']);
  });
});

describe('r308a 6: the made-up corpus holds no listed word', () => {
  it('no entry of the fixture index, and no fixture page file, holds one', () => {
    const idx = JSON.parse(readFileSync('fixtures/dossiers/index.json', 'utf8')) as IndexEntry[];
    for (const e of idx) for (const n of [e.common, ...(e.commons ?? []), ...(e.spellings ?? [])]) expect(slurName(n), `${e.name}: ${n}`).toBe(false);
    for (const f of readdirSync('fixtures/dossiers/s/v3').filter((x) => x.endsWith('.json'))) {
      const d = JSON.parse(readFileSync(join('fixtures/dossiers/s/v3', f), 'utf8'));
      for (const x of d.name?.vernacular ?? []) expect(slurName(x.name), `${f}: ${x.name}`).toBe(false);
    }
  });
});
