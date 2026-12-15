/**
 * Round 276 (UX-4's round 111): what the build stores for the species page, and how the page's server reads it.
 *
 * 1. `entryOf` keeps the three things the permission allows (the category in IUCN's words, the year of the assessment, the
 *    link) and "assessed as" where IUCN's name is not the page's; nothing else of an assessment; an answer with no words,
 *    no assessment date (one year, the assessment's: the owner's decision of 15 December, row 11) or a link not on
 *    iucnredlist.org is not taken.
 * 2. `pageNames`: the page's names are its own, Kew's for its entry and the homotypic or orthographic names under it; the
 *    heterotypic ones apart; misapplied names neither.
 * 3. The shard of a key is stable and in range; the citation's year is the version's own; the page's words, put together
 *    by the server (`redListView`): the mark, the record's line, the brief's line naming only what the record holds; no
 *    assessment, not asked; a page not taken or with no read keeps its old line (null).
 * 4. `getRedList` reads the bucket's read and the page's shard, never IUCN: no request leaves the site; no read is null
 *    (the page keeps its old line), a page not in the read is "not asked", a shard of another version is not used.
 * 5. Rule 2 of the permission: nothing outside the species page reads the Red List: no species file (the dossier's
 *    schema), CSV, feed or structured data names it.
 *
 * On 251c5694: 1 to 4 FAILED (no entryOf, pageNames, shards or reader); 5 passed and must keep passing.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { entryOf, pageNames, redListShardOf, redListShardPath, citationYear, redListCitation, redListView, REDLIST_NOW, type RedListAssessment, type KewNameRow } from '../../src/lib/dossier/redlist';
import { getRedList } from '../../src/lib/server/redlist';

const table = [{ code: 'EN', version: '3.1', description: { en: 'Endangered' } }, { code: 'LC', version: '3.1', description: { en: 'Least Concern' } }];
const a = (x: Partial<RedListAssessment> = {}): RedListAssessment => ({ sis_taxon_id: 1, assessment_id: 2, taxon_scientific_name: 'Echinocactus grusonii', red_list_category_code: 'EN', assessment_date: '2009-11-18T00:00:00.000+00:00', year_published: '2013', url: 'https://www.iucnredlist.org/species/1/2', latest: true, scopes: [{ code: '1' }], criteria: 'B1ab(v)', ...x } as RedListAssessment);

describe('r276b 1: the entry stored', () => {
  it('the category, the year of the assessment, the link, and assessed as', () => {
    expect(entryOf({ status: 'taken', how: 'synonym', via: 'Echinocactus grusonii', a: a() }, table, 'Kroenleinia grusonii')).toEqual({ c: 'EN', w: 'Endangered', y: 2009, u: 'https://www.iucnredlist.org/species/1/2', as: 'Echinocactus grusonii' });
    expect(entryOf({ status: 'taken', how: 'id', a: a() }, table, 'Echinocactus grusonii')).toEqual({ c: 'EN', w: 'Endangered', y: 2009, u: 'https://www.iucnredlist.org/species/1/2' });
  });
  it('nothing else of an assessment', () => {
    expect(JSON.stringify(entryOf({ status: 'taken', how: 'id', a: a() }, table, 'Echinocactus grusonii'))).not.toMatch(/B1ab|criteria|2013/);
  });
  it('none and not taken; no words, no year or another site is not taken', () => {
    expect(entryOf({ status: 'none', asked: ['X y'] }, table, 'X y')).toBe('none');
    expect(entryOf({ status: 'not-taken', why: 'two candidates' }, table, 'X y')).toBe('not-taken');
    expect(entryOf({ status: 'taken', how: 'id', a: a({ red_list_category_code: 'ZZ' }) }, table, 'Echinocactus grusonii')).toBe('not-taken');
    expect(entryOf({ status: 'taken', how: 'id', a: a({ assessment_date: null, year_published: null }) }, table, 'Echinocactus grusonii')).toBe('not-taken');
    // One year, the assessment's (row 11): never the year published in its place.
    expect(entryOf({ status: 'taken', how: 'id', a: a({ assessment_date: null }) }, table, 'Echinocactus grusonii')).toBe('not-taken');
    expect(entryOf({ status: 'taken', how: 'id', a: a({ url: 'https://example.org/1' }) }, table, 'Echinocactus grusonii')).toBe('not-taken');
  });
});

describe("r276b 2: the page's names from Kew's rows", () => {
  const rows: KewNameRow[] = [
    { id: '1', name: 'Kroenleinia grusonii', status: 'Accepted', accepted: '1', homotypic: false },
    { id: '2', name: 'Echinocactus grusonii', status: 'Synonym', accepted: '1', homotypic: true },
    { id: '3', name: 'Echinocactus grusoni', status: 'Orthographic', accepted: '1', homotypic: false },
    { id: '4', name: 'Echinocactus corynodes', status: 'Synonym', accepted: '1', homotypic: false },
    { id: '5', name: 'Echinocactus visnaga', status: 'Misapplied', accepted: '1', homotypic: false }
  ];
  const byId = new Map(rows.map((r) => [r.id, r]));
  const under = new Map([['1', rows.slice(1)]]);
  it('own, homotypic and orthographic first; heterotypic apart; misapplied neither', () => {
    expect(pageNames({ name: 'Kroenleinia grusonii', entry: '1' }, { byId, under })).toEqual({ names: ['Kroenleinia grusonii', 'Echinocactus grusonii', 'Echinocactus grusoni'], heterotypic: ['Echinocactus corynodes'] });
    expect(pageNames({ name: 'Nopalea x', entry: null }, { byId, under })).toEqual({ names: ['Nopalea x'], heterotypic: [] });
  });
});

describe('r276b 3: shards and the citation', () => {
  it('a key has one shard, in range', () => {
    expect(redListShardOf('k2735933')).toBe(redListShardOf('k2735933'));
    for (const k of ['k1', 'k2735933', 'g999', 'k339841']) expect(redListShardOf(k)).toMatch(/^[0-9a-f]{2}$/);
    expect(redListShardPath('2026-2', '0a')).toBe('s/redlist/2026-2/0a.json');
  });
  it("IUCN's citation with the version's year, the version and the day, and the permission", () => {
    expect(citationYear('2026-2')).toBe('2026');
    expect(redListCitation('2026-2', '2026-12-15')).toBe("IUCN 2026. The IUCN Red List of Threatened Species. Version 2026-2; read 2026-12-15. Shown with IUCN's permission.");
  });
});

describe("r276b 3: the page's words", () => {
  const r = (entry: unknown) => ({ version: '2026-2', day: '2026-12-15', entry }) as never;
  it('taken, with assessed as; the brief names what the record holds', () => {
    expect(redListView(r({ c: 'EN', w: 'Endangered', y: 2013, u: 'https://www.iucnredlist.org/species/1/2', as: 'Echinocactus grusonii' }), { prediction: true, cites: true })).toEqual({ kind: 'taken', mark: 'Endangered', text: 'Endangered, assessed 2013', as: 'Echinocactus grusonii', url: 'https://www.iucnredlist.org/species/1/2', cite: "IUCN 2026. The IUCN Red List of Threatened Species. Version 2026-2; read 2026-12-15. Shown with IUCN's permission.", brief: 'IUCN Red List: Endangered, assessed 2013. More in', briefRest: ", with Kew's prediction and CITES." });
    expect((redListView(r({ c: 'LC', w: 'Least Concern', y: 2009, u: 'https://www.iucnredlist.org/species/1/2' }), { prediction: false, cites: false }) as { briefRest: string }).briefRest).toBe('.');
  });
  it('none, not asked, not taken, no read', () => {
    expect(redListView(r('none'), { prediction: true, cites: false })).toEqual({ kind: 'none', text: 'no assessment on the IUCN Red List (version 2026-2; asked 2026-12-15).' });
    expect(redListView(r(null), { prediction: true, cites: false })).toEqual({ kind: 'not-asked', text: 'not asked: the page joined the index after version 2026-2 was read (15 December 2026).' });
    expect(redListView(r('not-taken'), { prediction: true, cites: false })).toBeNull();
    expect(redListView(null, { prediction: true, cites: false })).toBeNull();
  });
});

describe('r276b 4: the page server reads the bucket, never IUCN', () => {
  const now = { v: 1, version: '2026-2', day: '2026-12-15', shards: 256 };
  const shardOf = (pages: Record<string, unknown>, version = '2026-2') => ({ v: 1, version, day: '2026-12-15', pages });
  const c = { corpus: 'abc', fromStore: true } as never;
  const storeOf = (objs: Record<string, unknown>) => ({ get: async (p: string) => (p in objs ? { json: async () => objs[p] } : null) });
  const asked: string[] = [];
  const fetchNone = (async (u: string) => { asked.push(String(u)); return new Response(null, { status: 404 }); }) as unknown as typeof fetch;
  it('the entry from the shard; a page not in it is not asked; nothing asked of IUCN', async () => {
    const key = 'k2735933', s = redListShardOf(key);
    const store = storeOf({ [REDLIST_NOW]: now, [redListShardPath('2026-2', s)]: shardOf({ [key]: { c: 'EN', w: 'Endangered', y: 2009, u: 'https://www.iucnredlist.org/species/1/2' } }) });
    const r = await getRedList({ env: { STORE: store } } as never, fetchNone, key, c);
    expect(r).toEqual({ version: '2026-2', day: '2026-12-15', entry: { c: 'EN', w: 'Endangered', y: 2009, u: 'https://www.iucnredlist.org/species/1/2' } });
    const other = Object.keys({ k1: 0, k2: 0, k3: 0, k4: 0, k5: 0 }).find((k) => redListShardOf(k) === s);
    if (other) expect((await getRedList({ env: { STORE: store } } as never, fetchNone, other, c))?.entry).toBeNull();
    expect(asked.filter((u) => /iucnredlist|api\.iucn/.test(u))).toEqual([]);
  });
});

describe('r276b 5: nothing outside the page reads the Red List', () => {
  const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : [p]; });
  it('the dossier schema, the CSV, the feeds and the structured data name no Red List entry', () => {
    const outside = [...files('src/routes/browse/csv'), 'src/routes/changes.atom/+server.ts', 'src/lib/dossier/schema.ts', ...files('src/lib/browse').filter((f) => /\.ts$/.test(f))];
    for (const f of outside) {
      let s = ''; try { s = readFileSync(f, 'utf8'); } catch { continue; }
      expect(s, f).not.toMatch(/redList|RedList|redlist/);
    }
    const page = readFileSync('src/routes/species/[slug]/+page.svelte', 'utf8');
    const at = page.indexOf('const jsonld = $derived.by(');
    const ld = at < 0 ? '' : page.slice(at, page.indexOf('\n  });\n', at));
    expect(ld.length, 'the JSON-LD block').toBeGreaterThan(0);
    expect(ld).not.toMatch(/redList|RedList/);
  });
});
