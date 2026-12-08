/**
 * Round 240 (docs/REVIEW-ROUND-240.md; the second review's 87): the plant everyone means is found by its English name.
 *
 * Round 192 gave Kew's Taraxacum sect. Taraxacum, the common dandelion, GBIF's key 5394163 (Taraxacum officinale) by
 * hand, and the page read its records and photographs under it. A Kew page asked GBIF for no common names, under any
 * key, so the page had none ("wikidata.names: none"), its title named no English name and /api/search?q=dandelion gave
 * 43 rows without it. This proves:
 *
 * 1. `handNames` reads GBIF's common names under a key the hand list gives the page (the owner's match), says how many
 *    and from which key, drops a binomial this reference holds as another species, and says a key that did not answer
 *    as not answered (rule 2), keeping no row from it.
 * 2. With GBIF's English rows for 5394163 (fixture: read 8 December 2026), the index's rule names the page "Common
 *    dandelion" and keeps "dandelion" among its names, so the search finds it by that word.
 * 3. The Kew build asks for them only for a hand key: built with a hand key, the page holds them and says where from;
 *    built with a key from Kew's synonymy, nothing is asked and gbif.vernacular stays skipped, as before.
 *
 * On efc2527: `handNames` does not exist and the build skips gbif.vernacular for every Kew page: FAILED.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { handNames, buildKewDossier, type KewSpecies } from '../../src/lib/dossier/build-kew';
import { NO_GBIF_WHY } from '../../src/lib/core/no-gbif';
import type { Dossier } from '../../src/lib/dossier/schema';
import { englishNames } from '../../src/lib/dossier/index-entry';
import type { ExtraKey } from '../../src/lib/dossier/extra-keys';
import type { FetchResult, JsonFetcher } from '../../src/lib/dossier/fetch';

const FIX = JSON.parse(readFileSync(new URL('./fixtures/r240-dandelion-vernacular.json', import.meta.url), 'utf8'));
const HAND: ExtraKey = { key: 5394163, label: 'Taraxacum officinale Weber ex F.H.Wigg.', status: 'ACCEPTED', kew: '2916959', kewLabel: 'Taraxacum sect. Taraxacum', how: 'hand' } as ExtraKey;

const fetcher = (answer: (url: string) => unknown): JsonFetcher => (async (url: string) => answer(url)) as unknown as JsonFetcher;

describe('r240a 1: handNames reads the hand key’s common names', () => {
  it('reads every English row under the key and says so', async () => {
    const asked: string[] = [];
    const r = await handNames(fetcher((u) => { asked.push(u); return { status: 'ok', data: FIX }; }), [HAND]);
    expect(asked.length).toBe(1);
    expect(asked[0]).toContain('/species/5394163/vernacularNames');
    expect(r.status).toBe('ok');
    expect(r.rows.map((v) => v.name)).toContain('Common Dandelion');
    expect(r.detail).toMatch(/^\d+ read under GBIF's key 5394163 \(Taraxacum officinale Weber ex F\.H\.Wigg\.\), which the hand list gives this page$/);
  });

  it('drops a binomial this reference holds as another species, and says so', async () => {
    const data = { results: [{ vernacularName: 'Common Dandelion', language: 'eng' }, { vernacularName: 'Taraxacum erythrospermum', language: 'eng' }], endOfRecords: true };
    const r = await handNames(fetcher(() => ({ status: 'ok', data })), [HAND], (n) => n === 'Taraxacum erythrospermum');
    expect(r.rows.map((v) => v.name)).toEqual(['Common Dandelion']);
    expect(r.detail).toContain('"Taraxacum erythrospermum" not shown: a scientific name this reference holds');
  });

  it('a key that did not answer is said as not answered, with no rows', async () => {
    const r = await handNames(fetcher(() => ({ status: 'refused', detail: 'api.gbif.org 429' })), [HAND]);
    expect(r.status).toBe('refused');
    expect(r.rows).toEqual([]);
    expect(r.detail).toContain('not answered (refused: api.gbif.org 429)');
  });

  it('a key with no names is none, not a failure', async () => {
    const r = await handNames(fetcher(() => ({ status: 'ok', data: { results: [], endOfRecords: true } })), [HAND]);
    expect(r.status).toBe('none');
    expect(r.detail).toMatch(/^0 read under GBIF's key 5394163/);
  });
});

describe('r240a 2: the index names the page by them', () => {
  it('"Common dandelion" heads the page and "dandelion" is among its names', async () => {
    const r = await handNames(fetcher(() => ({ status: 'ok', data: FIX })), [HAND]);
    const e = englishNames(r.rows, { genus: 'Taraxacum sect. Taraxacum' });
    expect(e.common?.toLowerCase()).toBe('common dandelion');
    expect([e.common, ...(e.commons ?? [])].map((n) => n?.toLowerCase())).toContain('dandelion');
  });
});

describe('r240a 3: the build asks only for a hand key', () => {
  const dandelion: KewSpecies = {
    id: '2916959', name: 'Taraxacum sect. Taraxacum', authors: 'F.H.Wigg.', family: 'Asteraceae', genus: 'Taraxacum', synonyms: [],
    range: [{ locationId: 'TDWG:GRB', locality: 'Great Britain', establishmentMeans: 'NATIVE', source: 'World Checklist of Vascular Plants (WCVP), RBG Kew' }] as KewSpecies['range'], file: '2026-06-04'
  };
  const opts = { builtBy: 'node' as const, now: () => new Date('2026-12-08T00:00:00Z'), skip: ['wikidata', 'wikipedia', 'inat', 'commons'] as never };
  const asking = () => {
    const asked: string[] = [];
    const f = (async <T,>(url: string): Promise<FetchResult<T>> => {
      asked.push(url);
      if (url.includes('/species/5394163/vernacularNames')) return { status: 'ok', data: FIX as T };
      if (url.includes('/occurrence/search')) return { status: 'ok', data: { results: [], endOfRecords: true } as T };
      return { status: 'skipped', detail: 'not asked here' };
    }) as JsonFetcher;
    return { f, asked };
  };
  it("a page with a hand key holds the key's English names and says where they came from", async () => {
    const { f, asked } = asking();
    const r = await buildKewDossier(dandelion, { ...opts, fetcher: f, extraKeys: [HAND] });
    const d = (r as { ok: true; dossier: Dossier }).dossier;
    expect(asked.filter((u) => u.includes('vernacularNames'))).toHaveLength(1);
    expect(d.name.vernacular.map((v) => v.name)).toContain('Common Dandelion');
    expect(d.upstream['gbif.vernacular'].status).toBe('ok');
    expect(d.upstream['gbif.vernacular'].detail).toContain("read under GBIF's key 5394163 (Taraxacum officinale Weber ex F.H.Wigg.), which the hand list gives this page");
  });
  it("a page whose keys come from Kew's synonymy asks for no names, and says so as before", async () => {
    const { f, asked } = asking();
    const r = await buildKewDossier(dandelion, { ...opts, fetcher: f, extraKeys: [{ ...HAND, how: 'entry' }] });
    const d = (r as { ok: true; dossier: Dossier }).dossier;
    expect(asked.some((u) => u.includes('vernacularNames'))).toBe(false);
    expect(d.name.vernacular).toEqual([]);
    expect(d.upstream['gbif.vernacular']).toMatchObject({ status: 'skipped', detail: NO_GBIF_WHY });
  });
});
