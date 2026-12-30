/**
 * Round 444, the reviewer's reply 144 (docs/REVIEW-ROUND-444.md, 6). Proves:
 *
 * 1. A page of a plant of water draws no soil temperature, and its closed list of sources says why; a plant of land's page draws it as before; a list
 *    with no entry for the page still says so, not that it was withheld.
 * 2. The light's sheet names the water over the plant on such a page, and on no other.
 * 3. The short link stands beside the hardiness zone where the page has a planted note, and says the place where the note is of the place.
 * 4. Each page held on the range list by hand has a reason and the day it was read beside its name.
 *
 * On 7eb73341: 1 (the page and the list), 2 and 4 FAILED; 3 passed there, for the page already gave the section the note.
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { render } from 'svelte/server';

vi.mock('$lib/server/lists', async (original) => {
  const { LIST_CARDS } = await import('$dossier/list-cards');
  const cards = LIST_CARDS.filter((c) => c.id === 'soil-temperature'), now = { v: 1 as const, set: 'open' as const, read: '2026-12-18-0badf00d', day: '2026-12-18', shards: 256, sources: cards.map((c) => ({ id: c.id, version: c.version })) };
  return { ...(await original<object>()), getLists: async () => [{ cards, now, entries: { 'soil-temperature': 'made-up words\nmore of them' } }] };
});
const { load } = await import('../../src/routes/species/[slug]/+page.server');
import { _forgetIndex } from '$lib/server/dossiers';
import { askedLines } from '$dossier/lists';
import { LIST_CARDS } from '$dossier/list-cards';
import HabitatLine from '$lib/ui/ref/HabitatLine.svelte';
import Hardiness from '$lib/ui/ref/Hardiness.svelte';
import { sixPropsOf } from '$lib/ui/ref/six-props';

const WHY = 'not shown: a plant of water; the temperatures held are of soil on land';
type Page = { coldLine?: string; askedHtml?: string; water?: true; d: Parameters<typeof sixPropsOf>[0] };
/** A fixture page, its plant given Kew's life form `form`. */
async function page(form: string): Promise<Page> {
  const fixtures = (async (u: string) => {
    const p = `fixtures/dossiers${new URL(String(u), 'http://x').pathname.replace('/s/v3/index.json', '/index.json')}`;
    if (!existsSync(p)) return new Response('', { status: 404 });
    const t = JSON.parse(readFileSync(p, 'utf8'));
    if (t.distribution?.kew) t.distribution.kew.lifeform = form;
    return new Response(JSON.stringify(t));
  }) as typeof fetch;
  _forgetIndex();
  const slug = 'copiapoa-cinerea', url = new URL(`http://x/species/${slug}`);
  return await load({ params: { slug }, platform: undefined, fetch: fixtures, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '', locals: {} } as never) as unknown as Page;
}
const flat = (h: string) => h.replace(/<!--[\s\S]*?-->/g, '');

describe('r444b', () => {
  it('1 and 2. a plant of water: no soil temperature, why in the list, the water over it by the light', async () => {
    const land = await page('succulent subshrub'), sea = await page('hydroperennial');
    expect(land.coldLine).toContain('made-up words'); expect(land.askedHtml).toMatch(/<tr data-ls="taken">/); expect(land.water).toBeUndefined();
    expect('coldLine' in sea).toBe(false); expect(JSON.stringify(sea)).not.toContain('made-up words');
    expect(sea.askedHtml).toMatch(/<tr data-ls="not-shown">/); expect(sea.askedHtml).toContain(WHY); expect(sea.water).toBe(true);
    const light = (water?: true) => flat(render(HabitatLine, { props: { ...sixPropsOf(land.d)!, water, units: 'metric', back: '/' } as never }).body);
    expect(light()).toContain('It does not count shade from other plants or rocks.</p>');
    expect(light(true)).toContain('It does not count shade from other plants or rocks, or the water over it.</p>');
  }, 120_000);
  it('1. a list with no entry says so', () => {
    const cards = LIST_CARDS.filter((c) => c.id === 'soil-temperature'), now = { v: 1 as const, set: 'open' as const, read: 'x', day: '2026-12-18', shards: 256, sources: cards.map((c) => ({ id: c.id, version: c.version })) };
    const says = (entries: object) => askedLines({ cards, now, entries } as never, undefined, {}, { 'soil-temperature': 'why' })[0];
    expect(says({ 'soil-temperature': 'words' })).toMatchObject({ state: 'not-shown', says: 'not shown: why' });
    expect(says({}).says).not.toContain('why'); expect(says({ 'soil-temperature': 1 }).says).toMatch(/^not asked/);
  });
  it('3. the short link beside the zone', () => {
    const extremes = { years: 44, minAbs: -5, minP01: -2, maxP99: 35, frostDaysPerYear: 2, lows: { from: 2000, t: Array.from({ length: 25 }, () => -2) } };
    const hardiness = { usda: { meanC: -2, meanF: 28.4, zone: '9b', years: 25, from: 2000, to: 2024 }, rhs: { lowC: -5, band: 'H3', years: 44 }, src: 'NASA POWER' };
    const html = (more: object) => flat(render(Hardiness as never, { props: { hardiness, extremesShown: true, extremes, records: 40, units: 'metric', ...more } as never }).body);
    expect(html({ food: true })).toContain('<a href="#food-note">Some spots may be of planted ones</a>');
    expect(html({ food: true }).indexOf('id="cold-food"')).toBeLessThan(html({ food: true }).indexOf('<details'));
    expect(html({ food: true, outside: true })).not.toContain('Some spots may be of planted ones'); expect(html({})).not.toContain('cold-food');
  });
  it('4. a reason and a day beside each name read by hand', () => {
    const block = /FIRM=\{([\s\S]*?)\n    \}/.exec(readFileSync('scripts/dev/r439-range-words.py', 'utf8').replace(/\r/g, ''))![1], names = block.split('\n').slice(1);
    expect(names).toHaveLength(28);
    for (const l of names) expect(l).toMatch(/^ {8}(['"])[A-Z][a-z]+ (?:× )?[a-z-]+\1: (['"]).{20,}; read \d+ \w+ 2026\2,$/);
  });
});
