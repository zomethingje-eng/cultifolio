/**
 * Round 291 (DATA-1's step 1; the coordinator's condition of 17 December): a species page that draws no list source
 * is what it was before the round. The round changed two values of the page's load, `ecoRow` and `ecoHtml` (round
 * 277's two places, where a source's row and line now ride); everything else the page is served by is the rest of
 * the same load, so the load is compared whole.
 *
 * 1. With no read (no build in the bucket), and with a read that names no source, every page of the fixture corpus
 *    gives `ecoRow` and `ecoHtml` exactly as round 277 wrote them: the ecoregion's markup alone, worked out here
 *    from the dossier by round 277's own functions, and null where the page has no tally (not an empty string).
 *    The two loads are equal in every byte of their JSON.
 * The read is handed to the page as the fixture corpus hands it (`getLists` there gives fixtures/lists.json's cards, read
 * and the page's entries), so the page's own server and `listsHtml` do the rest.
 *
 * 2. With the fixture's read, a page that takes nothing (none, not matched, not asked, and a page that joined after
 *    the read) is equal in every byte to its load with no read but for one value, `askedHtml`: "Lists asked for this
 *    page", which round 297 draws from the push that turned the spot's word, and which says of each list that it
 *    gave the page nothing and why. No row is drawn: no "ls-" id anywhere in the load.
 * 3. The test can see a difference: the page that takes its facts (Hesperocyparis lusitanica) differs from its load
 *    with no read in the values of the spots (round 291's two, and round 305's six that round 297 fills) and in
 *    nothing else, and the ecoregion's markup still comes first.
 *
 * Checked to fail: with `|| null` dropped from either value in the page's server, 1 FAILED on the pages with no tally
 * ("" where null was); with the "not matched" state drawn as a row, 2 FAILED on Copiapoa humilis.
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { ecoregionView, type EcoregionTable } from '$dossier/ecoregion-view';
import ecoregionTable from '$dossier/ecoregions.json';
import { ecoregionRow, ecoregionRowHtml, ecoregionWords, ecoregionHtml } from '$lib/ui/ref/ecoregion-words';
import { _forgetIndex } from '$lib/server/dossiers';

const how = vi.hoisted(() => ({ read: 'fixture' as 'fixture' | 'none' | 'names nothing' }));
vi.mock('$lib/server/lists', async (original) => {
  const real = await original<typeof import('$lib/server/lists')>();
  return {
    ...real,
    // The fixture corpus's read, as `getLists` hands it over there (fixtures/lists.json), or one of the two ways of no source.
    getLists: async (...a: Parameters<typeof real.getLists>) => {
      const fx = JSON.parse(readFileSync('fixtures/lists.json', 'utf8')) as { cards: never[]; now: { sources: unknown[] }; pages: Record<string, Record<string, string | 0 | 1>> };
      if (how.read === 'none') return [null];
      return [{ cards: fx.cards, now: how.read === 'names nothing' ? { ...fx.now, sources: [] } : fx.now, entries: fx.pages[a[2]] ?? null }] as never;
    }
  };
});
const { load } = await import('../../src/routes/species/[slug]/+page.server');

const fixtures = (async (u: string | URL) => {
  const p = new URL(String(u), 'http://x').pathname;
  const f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
  return f && existsSync(f) ? new Response(readFileSync(f), { headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 404 });
}) as typeof fetch;
type Data = { ecoRow: string | null; ecoHtml: string | null; d: { climate: { status: string; ecoregions?: unknown } } } & Record<string, unknown>;
async function page(slug: string, read: typeof how.read): Promise<{ data: Data; json: string }> {
  how.read = read;
  _forgetIndex();
  const url = new URL(`http://x/species/${slug}`);
  const data = (await load({ params: { slug }, platform: undefined, fetch: fixtures, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.1', locals: {} } as never)) as unknown as Data;
  return { data, json: JSON.stringify(data) };
}
/** Round 277's two values, as the page's server wrote them before this round. */
function asRound277(d: Data['d']): { ecoRow: string | null; ecoHtml: string | null } {
  const eco = d.climate.status === 'ok' ? ecoregionView(d.climate.ecoregions as never, ecoregionTable as unknown as EcoregionTable) : null;
  return { ecoRow: eco ? ecoregionRowHtml(ecoregionRow(eco)) : null, ecoHtml: eco ? ecoregionHtml(ecoregionWords(eco)) : null };
}
const ALL = ['copiapoa-cinerea', 'copiapoa-humilis', 'hesperocyparis-lusitanica', 'refusia-testii', 'welwitschia-mirabilis'];
/** None, not matched, not asked, and a page that is in no shard (fixtures/lists.json). */
const TAKE_NOTHING = ['copiapoa-cinerea', 'copiapoa-humilis', 'refusia-testii', 'welwitschia-mirabilis'];

describe('r291d 1: with no read, or a read that names no source, the page is what round 277 wrote', () => {
  it('the two places hold the ecoregion\'s markup alone, null where there is no tally; the two loads are equal', async () => {
    let withTally = 0, without = 0;
    for (const slug of ALL) {
      const none = await page(slug, 'none'), unnamed = await page(slug, 'names nothing');
      const was = asRound277(none.data.d);
      expect(none.data.ecoRow, slug).toBe(was.ecoRow);
      expect(none.data.ecoHtml, slug).toBe(was.ecoHtml);
      expect(unnamed.json, slug).toBe(none.json);
      if (was.ecoRow === null) without++; else withTally++;
    }
    // Both kinds are among the fixture pages, so the null and the markup are each held.
    expect(withTally).toBeGreaterThan(0);
    expect(without).toBeGreaterThan(0);
  });
});

describe('r291d 2: with the fixture\'s read, a page that takes nothing is equal in every byte but the closed list of what each list gave', () => {
  it('none, not matched, not asked and a page in no shard', async () => {
    for (const slug of TAKE_NOTHING) {
      const none = await page(slug, 'none'), read = await page(slug, 'fixture');
      const { askedHtml, ...rest } = read.data as typeof read.data & { askedHtml?: string };
      expect(JSON.stringify(rest), slug).toBe(none.json);
      expect(askedHtml, slug).toMatch(/^<table class="ls-asked"><tbody>(<tr data-ls="(none|not-matched|not-shown|not-asked)">.*?<\/tr>){9}<\/tbody><\/table>/);
      expect(read.json, slug).not.toContain('ls-test-');
    }
  });
});

describe('r291d 3: the comparison sees a source where one is drawn', () => {
  // Round 305: the wild line is a value of its own, `wildRows` (drawn after "Introduced in"), and `ecoHtml` is the
  // ecoregion's markup alone again, as round 277 wrote it.
  it('the page that takes its facts differs in the spots\' values only, the ecoregion\'s markup first', async () => {
    const none = await page('hesperocyparis-lusitanica', 'none'), read = await page('hesperocyparis-lusitanica', 'fixture');
    expect(read.json).not.toBe(none.json);
    const was = asRound277(read.data.d);
    expect(read.data.ecoRow!.startsWith(was.ecoRow ?? '')).toBe(true);
    expect(read.data.ecoHtml).toBe(was.ecoHtml);
    expect(read.data.ecoRow).toContain('id="ls-test-dormancy"');
    expect(read.data.wildRows).toContain('id="ls-test-naturalised"');
    // Round 327: five further spots are filled on this page (tests/e2e/r297s-spots-filled.spec.ts proves each drawn). The
    // cold spot is drawn since round 315, and this page has no "How cold it gets" for its line to stand in (r297s 2): its
    // key is not taken out here, so a cold line in this load would fail the last line.
    const { wildRows: _w, lifeRow, traitRows, namesRow, askedHtml, ground, ...rest } = read.data as typeof read.data & Record<'lifeRow' | 'traitRows' | 'namesRow' | 'askedHtml', string> & { ground: { closed: string } };
    expect(lifeRow).toContain('id="ls-test-lifeform"');
    expect(traitRows).toContain('id="ls-test-storage"');
    expect(read.json).not.toContain('soilcold');
    expect(namesRow).toContain('id="ls-test-grin-names"');
    expect(askedHtml).toContain('class="ls-asked"');
    expect(ground.closed).toBe('volcanic soils');
    expect(JSON.stringify({ ...rest, ecoRow: none.data.ecoRow })).toBe(none.json);
  });
});
