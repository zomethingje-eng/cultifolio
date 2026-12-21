/**
 * Round 349c (reviewer reply 66): the climate's reason keeps its own first letter after "No habitat climate can be
 * derived:", as the strip at the top already did (`noneWhy`), so "only" is lower case where the reason begins with it, and
 * a name stays a name (r86s holds "Kew's" on the same line).
 *
 * Proves: on the species page, mounted from the fixture Copiapoa cinerea with Euphorbia bourgaeana's live reason as the page
 * file holds it ("only 1 distinct ..."; the Climate section's sentence() raised its first letter), the
 * Climate section reads "No habitat climate can be derived: only 1 distinct land cell ...", never "derived: Only".
 *
 * On main 6729111f: FAILED ("derived: Only 1 distinct").
 */
import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import type { Route } from '@playwright/test';
import { load } from '../../src/routes/species/[slug]/+page.server';
import { _forgetIndex } from '$lib/server/dossiers';
import { mount, stopMounting } from './helpers/mount';

afterAll(stopMounting, 60_000);
const WHY = "only 1 distinct land cell of the climate grid holds an in-range record placed to within 10 km; three are needed for an envelope; 3 records inside the range were left out because their own notes say the plant was planted or tended";

describe('r349c 1: the climate reason after the colon keeps its own case (reply 66)', () => {
  const fixtures = (async (u: string | URL) => {
    const p = new URL(String(u), 'http://x').pathname;
    const f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
    return f && existsSync(f) ? new Response(readFileSync(f), { headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 404 });
  }) as typeof fetch;
  it('"No habitat climate can be derived: only 1 distinct land cell"', async () => {
    _forgetIndex();
    const url = new URL('http://x/species/copiapoa-cinerea');
    const data = JSON.parse(JSON.stringify(await load({ params: { slug: 'copiapoa-cinerea' }, platform: undefined, fetch: fixtures, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.1', locals: {}, isDataRequest: true } as never))) as { d: Record<string, any> };
    data.d.climate = { status: 'none', detail: WHY };
    const m = await mount('src/routes/species/[slug]/+page.svelte', { data }, { answer: (r: Route) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }) });
    try {
      const t = (await m.page.locator('#target').evaluate((el) => el.textContent ?? '')).replace(/\s+/g, ' ');
      expect(t).toContain('No habitat climate can be derived: only 1 distinct land cell of the climate grid');
      expect(t).not.toContain('derived: Only');
    } finally {
      await m.close();
    }
  }, 240_000);
});
