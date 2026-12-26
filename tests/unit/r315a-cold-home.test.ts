/**
 * r315a, round 315 (the reviewer's reply 22; session 1's half of round 315, on round 327's `ListPage.homes`): "How cold
 * it gets" is drawn by one rule (`coldSectionDrawn`), and the species page's load tells the lists that rule's answer, so
 * a fact that stands in that section is drawn only on a page that draws it, and the closed list says why it is not
 * where it is not. The word for `cold` is turned in the round's last commit (DATA-1's); this test runs the page's own
 * load with every spot drawn, as the table is since that commit, and with the soil card shown.
 *
 * 1. Over every fixture page, the rule is the page's old condition, word for word: its daily extremes shown, or the
 *    reason it has no zone (`notDerived`), in either unit.
 * 2. The load tells the lists the page's answer (`homes.cold`), on every fixture page.
 * 3. With the soil card shown and its section drawn: Copiapoa cinerea, which has a habitat climate, draws the cold line
 *    and its closed list says "taken"; Hesperocyparis lusitanica, which has none, draws no cold line, and its closed list
 *    says "not shown: this page has no "How cold it gets" section, where it would stand".
 * 4. The page drawn from those loads: the line inside "How cold it gets" on the first; on the second, no such section
 *    and no line anywhere.
 *
 * On 955775bf (round 327): 1 FAILED (no `coldSectionDrawn`: the import fails), so the file fails whole; 2 and 3 by the
 * same absence; read from the code, the load passed no `homes`, so Hesperocyparis lusitanica's data held the cold line
 * and its closed list said "taken" with no section to draw it in.
 */
import { describe, it, expect, vi, afterAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import type { Route } from '@playwright/test';
import { _forgetIndex } from '$lib/server/dossiers';
import { mount, stopMounting } from './helpers/mount';
import { coldSectionDrawn, notDerived } from '$lib/ui/ref/cold-words';
import { fewFlowering } from '$lib/ui/ref/flower-few';
import { noHomeWords } from '$dossier/lists';

afterAll(stopMounting, 60_000);
const SLOW = 240_000;

const seen = vi.hoisted(() => ({ homes: [] as Array<Record<string, boolean> | undefined>, read: 'none' as 'none' | 'soil shown' }));
vi.mock('$dossier/lists', async (original) => {
  const real = await original<typeof import('$dossier/lists')>();
  return {
    ...real,
    // The load's own call, with the word for `cold` turned as DATA-1 turns it once this round is in.
    listSpots: (sets: Parameters<typeof real.listSpots>[0], page: Parameters<typeof real.listSpots>[1], _drawn?: unknown, photoAlone?: boolean) => {
      seen.homes.push(page.homes as Record<string, boolean> | undefined);
      return real.listSpots(sets, page, real.LIST_SECTIONS_ALL, photoAlone);
    }
  };
});
vi.mock('$lib/server/lists', async (original) => {
  const real = await original<typeof import('$lib/server/lists')>();
  const { LIST_CARDS: cards } = await import('$dossier/list-cards');
  return {
    ...real,
    getLists: async () => {
      if (seen.read === 'none') return [null];
      const soil = cards.filter((c) => c.id === 'soil-temperature').map((c) => ({ ...c, shown: true }));
      const now = { v: 1 as const, set: 'open' as const, read: '2026-12-18-0badf00d', day: '2026-12-18', shards: 256, sources: soil.map((c) => ({ id: c.id, version: c.version })) };
      return [{ cards: soil, now, entries: { 'soil-temperature': 'made-up words\nmore of them' } }];
    }
  };
});
const { load } = await import('../../src/routes/species/[slug]/+page.server');

const fixtures = (async (u: string | URL) => {
  const p = new URL(String(u), 'http://x').pathname;
  const f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
  return f && existsSync(f) ? new Response(readFileSync(f), { headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 404 });
}) as typeof fetch;
type Data = Record<string, unknown> & { d: { climate: Parameters<typeof notDerived>[0] } & Parameters<typeof fewFlowering>[0] };
async function page(slug: string, read: typeof seen.read): Promise<Data> {
  seen.read = read;
  seen.homes.length = 0;
  _forgetIndex();
  const url = new URL(`http://x/species/${slug}`);
  return JSON.parse(JSON.stringify(await load({ params: { slug }, platform: undefined, fetch: fixtures, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.1', locals: {} } as never))) as Data;
}
const nothing = (r: Route) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
const ALL = ['copiapoa-cinerea', 'copiapoa-humilis', 'hesperocyparis-lusitanica', 'refusia-testii', 'welwitschia-mirabilis'];
const NOT_SHOWN = `not shown: ${noHomeWords('cold')}`;

describe('r315a: one rule for "How cold it gets", told to the lists', () => {
  it('1. the rule is the page\'s old condition on every fixture page, in either unit', async () => {
    let drawn = 0, not = 0;
    for (const slug of ALL) {
      const c = (await page(slug, 'none')).d.climate;
      for (const u of ['metric', 'us'] as const) {
        const old = (c.status === 'ok' && !!c.extremes) || notDerived(c, u) != null;
        expect(coldSectionDrawn(c), `${slug} ${u}`).toBe(old);
      }
      if (coldSectionDrawn(c)) drawn++; else not++;
    }
    expect([drawn > 0, not > 0], 'the fixture holds pages of both kinds').toEqual([true, true]);
  });
  it('2. the load tells the lists the page\'s answer', async () => {
    for (const slug of ALL) {
      const d = await page(slug, 'none');
      expect(seen.homes, slug).toEqual([{ cold: coldSectionDrawn(d.d.climate), flower: fewFlowering(d.d) }]); // round 418: `flower`
    }
  });
  it('3. the soil card shown: a line where the section is, "not shown" and why where it is not', async () => {
    const with_ = await page('copiapoa-cinerea', 'soil shown');
    expect(coldSectionDrawn(with_.d.climate)).toBe(true);
    expect(String(with_.coldLine ?? '')).toContain('made-up words');
    expect(String(with_.askedHtml)).toMatch(/<tr data-ls="taken">/);
    const without = await page('hesperocyparis-lusitanica', 'soil shown');
    expect(coldSectionDrawn(without.d.climate)).toBe(false);
    expect('coldLine' in without).toBe(false);
    expect(JSON.stringify(without)).not.toContain('made-up words');
    expect(String(without.askedHtml)).toMatch(/<tr data-ls="not-shown">/);
    expect(String(without.askedHtml).replace(/&quot;|&#34;/g, '"')).toContain(NOT_SHOWN);
  });
  it('4. the page drawn from those loads: the line in its section, or neither', async () => {
    for (const [slug, has] of [['copiapoa-cinerea', true], ['hesperocyparis-lusitanica', false]] as const) {
      const data = await page(slug, 'soil shown');
      const m = await mount('src/routes/species/[slug]/+page.svelte', { data }, { answer: nothing });
      try {
        await m.page.locator('#target h1').first().waitFor();
        expect(await m.page.locator('[data-fold="s-cold"]').count(), slug).toBe(has ? 1 : 0);
        const inSection = await m.page.locator('[data-fold="s-cold"]').filter({ hasText: 'made-up words' }).count();
        const anywhere = await m.page.locator('#target').evaluate((el) => (el.textContent ?? '').includes('made-up words'));
        expect([inSection > 0, anywhere], slug).toEqual([has, has]);
      } finally {
        await m.close();
      }
    }
  }, SLOW);
});
