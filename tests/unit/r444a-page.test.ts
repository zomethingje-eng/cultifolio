/**
 * Round 444 (docs/REVIEW-ROUND-444.md): the species page draws the cultivated note where no other caution stands, given the index's count, the page's
 * records and the day of the count; and the water sentence is asked of the rows of "What it grows on", with Kew's life form and the family.
 * The rules themselves are r444a-notices.test.ts's; here each is stood in for.
 *
 * On 5c912c67: FAILED (the page asked neither).
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';

const asked = vi.hoisted(() => ({ grown: [] as unknown[][], water: [] as unknown[][] }));
vi.mock('$dossier/grown-note', () => ({ grownNote: (...a: unknown[]) => (asked.grown.push(a), 'Many are planted.') }));
vi.mock('$dossier/water-ground', () => ({ waterGround: (...a: unknown[]) => (asked.water.push(a), `WATER${a[0]}`), isWaterPlant: () => false, WATER_WITHHELD: {} }));
import { load } from '../../src/routes/species/[slug]/+page.server';
import * as lists from '$dossier/lists';
import { _forgetIndex } from '$lib/server/dossiers';

describe('r444a: the page asks each', () => {
  it('the note in the food caution’s place, and the sentence over the rock', async () => {
    const real = lists.listSpots;
    vi.spyOn(lists, 'listSpots').mockImplementation((...a) => ({ ...real(...a), ground: { html: '<p id="ls-rock-usgs">rock</p>', closed: 'x', index: 'x', foot: '' } }));
    const fixtures = (async (u: string) => {
      const p = `fixtures${String(u).replace(/^https?:\/\/x/, '')}`;
      return existsSync(p) ? new Response(readFileSync(p)) : new Response('', { status: 404 });
    }) as typeof fetch;
    _forgetIndex();
    const slug = 'copiapoa-cinerea', url = new URL(`http://x/species/${slug}`);
    const data = await load({ params: { slug }, platform: undefined, fetch: fixtures, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '', locals: {} } as never) as unknown as { food?: string; outside?: string; ground: { html: string; closed: string; index: string }; d: { occurrences: { funnel?: unknown }; distribution: { kew: { lifeform: string } } } };
    expect(data.food).toBe('Many are planted.'); expect(data.outside).toBeUndefined();
    expect(asked.grown[0][0]).toBe(true); expect((asked.grown[0][2] as { funnel?: unknown }).funnel).toEqual(data.d.occurrences.funnel); expect(asked.grown[0][3]).toBe('17 October 2026');
    expect(asked.water).toEqual([['<p id="ls-rock-usgs">rock</p>', data.d.distribution.kew.lifeform, 'Cactaceae']]);
    expect(data.ground.html).toContain('WATER<p id="ls-rock-usgs">rock</p>');
    expect([data.ground.closed, data.ground.index]).toEqual(['', '']); // the closed section and the index name no rock where the sentence stands
  }, 120_000);
});
