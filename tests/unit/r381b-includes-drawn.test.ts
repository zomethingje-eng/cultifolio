/**
 * Round 381 (the reviewer's reply 91, 5): the species page as drawn, with the parts Kew accepts within the species. The
 * page's own file is mounted (as r305c does) on the fixture's Copiapoa cinerea, its record given a part among GBIF's names.
 *
 * 1. "Also called" names the synonym alone; "Includes" names the parts; Names and registers lists all of them, sourced,
 *    the rest one press away; GBIF's name for the typical part is said as that. The structured data's other names hold no
 *    part.
 * 2. A page whose record holds no parts says nothing of them.
 *
 * On f5dfdb10 (reasoned from the code there, not run): 1 FAILED (the part was listed under "Also called", "Also known as" and among the structured data's names;
 * no "Includes").
 */
import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import type { Page, Route } from '@playwright/test';
import { load } from '../../src/routes/species/[slug]/+page.server';
import { _forgetIndex } from '$lib/server/dossiers';
import { mount, stopMounting, ORIGIN } from './helpers/mount';

afterAll(stopMounting, 60_000);
const SLOW = 240_000;
const fixtures = (async (u: string | URL) => {
  const p = new URL(String(u), 'http://x').pathname;
  const f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
  return f && existsSync(f) ? new Response(readFileSync(f), { headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 404 });
}) as typeof fetch;
type Data = { d: { name: { synonyms: string[] }; infra?: unknown } };
async function cinerea(): Promise<Data> {
  _forgetIndex();
  const url = new URL('http://x/species/copiapoa-cinerea');
  return JSON.parse(JSON.stringify(await load({ params: { slug: 'copiapoa-cinerea' }, platform: undefined, fetch: fixtures, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.1', locals: {} } as never))) as Data;
}
const at = async (data: Data, width: number) => mount('src/routes/species/[slug]/+page.svelte', { data }, {
  answer: (r: Route) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }), viewport: { width, height: 900 },
  before: async (page: Page) => void await page.route((u) => u.protocol.startsWith('http') && u.origin !== ORIGIN, (r) => r.fulfill({ status: 404, contentType: 'text/plain', body: '' }))
});
const PARTS = ['cinerea', 'krainziana', ...Array.from({ length: 10 }, (_, i) => `madeup${i}`)];

describe('r381b: the parts on the page', () => {
  it('1: never among the other names; named as parts, all of them in Names and registers', async () => {
    const data = await cinerea();
    data.d.name.synonyms = ['Echinocactus cinereus Phil.', 'Copiapoa cinerea subsp. krainziana (F.Ritter) Slaba', 'Copiapoa cinerea var. cinerea'];
    data.d.infra = { file: '2026-06-04', of: PARTS.map((x, i) => ({ row: String(i + 1), name: `Copiapoa cinerea subsp. ${x}` })) };
    const m = await at(data, 1280);
    try {
      const p = m.page;
      await expect.poll(() => p.locator('#includes').count(), { timeout: 30_000 }).toBe(1);
      expect((await p.locator('.idcard .also:not(#includes)').innerText()).trim()).toBe('Also called Echinocactus cinereus.');
      expect((await p.locator('#includes').innerText()).trim()).toBe('Includes subsp. cinerea, subsp. krainziana, and 10 more.');
      const words = (sel: string) => p.locator(sel).evaluate((e) => { const c = e.cloneNode(true) as HTMLElement; c.querySelectorAll('[hidden]').forEach((x) => x.remove()); return c.textContent!.replace(/\s+/g, ' ').trim(); });
      expect(await words('#kew-parts')).toBe(`Includes ${PARTS.slice(0, 10).map((x) => `subsp. ${x}`).join('; ')} 2 more (WCVP, RBG Kew, file of 2026-06-04)`);
      await p.locator('#kew-parts button').evaluate((b) => (b as HTMLButtonElement).click());
      await expect.poll(() => words('#kew-parts')).toContain('subsp. madeup9 fewer');
      expect(await words('#typical-part')).toBe("Also in GBIF's Backbone Copiapoa cinerea var. cinerea, the species' own name repeated at a lower rank. Kew's checklist does not accept it.");
      const known = p.locator('p.names', { hasText: 'Also known as' });
      expect(await known.textContent()).not.toContain('Copiapoa cinerea');
      const ld = await p.locator('script[type="application/ld+json"]').allTextContents();
      expect(ld.join('')).toContain('Echinocactus cinereus');
      expect(ld.join('')).not.toContain('krainziana');
    } finally { await m.close(); }
  }, SLOW);
  it('2: a record with no parts says nothing of them', async () => {
    const m = await at(await cinerea(), 1280);
    try {
      await expect.poll(() => m.page.locator('.idcard h1').count(), { timeout: 30_000 }).toBe(1);
      expect(await m.page.locator('#includes, #kew-parts, #typical-part').count()).toBe(0);
    } finally { await m.close(); }
  }, SLOW);
});
