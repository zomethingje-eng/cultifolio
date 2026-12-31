/**
 * Round 454: a species page whose one photograph is a picture from a paper, mounted whole with the data its own server
 * gives, at 390 and at 1,280 px.
 *   1. Its credit under the picture names the photographer and the paper, or says the paper names no photographer.
 *   2. A picture is whole in its box, not cut to fill it; one 300 px wide is drawn 300 px wide or less, in the middle of
 *      the box, and so in the sheet.
 *   3. Pressed, the sheet names which picture of which paper it is, what the paper calls and says of the plant, and links the
 *      paper; the picture, the credit and the link are on the screen together.
 * On 4aba2fe0 the page's data fails the schema (no such source): FAILED.
 */
import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { load } from '../../src/routes/species/[slug]/+page.server';
import { _forgetIndex } from '$lib/server/dossiers';
import { photoOfPaper, type PaperPhoto } from '$dossier/paper-photos';
import { mount, stopMounting, ORIGIN } from './helpers/mount';

afterAll(stopMounting, 60_000);
const rec: PaperPhoto = { id: 'PMC1-f2-b', page: 'k1', name: 'Copiapoa cinerea', doi: '10.1000/x', title: 'A new Copiapoa from the coast, with notes on its sisters', authors: 'Chen and others', journal: 'PhytoKeys', year: 2025, licence: 'by', version: '4.0', figure: 'Figure 2', panel: 'B', by: 'Q. Li', as: 'Copiapoa tenebrosa', shown: 'in a pot', counted: 'Copiapoa echinata', taxon: 'var. alba', note: 'An inflorescence.', unplaced: true, captive: true, looked: '2026-12-31', width: 900, height: 600, from: 'publisher', box: [0, 0, 900, 600] };
const withPaper = (r: PaperPhoto) => (async (u: string | URL) => {
  const p = new URL(String(u), 'http://x').pathname;
  const f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
  if (!f || !existsSync(f)) return new Response('{}', { status: 404 });
  const text = readFileSync(f, 'utf8'), d = JSON.parse(text) as { name?: { scientific?: string }; photos?: unknown[] };
  if (d.name?.scientific === 'Copiapoa cinerea' && Array.isArray(d.photos)) return new Response(JSON.stringify({ ...d, photos: [photoOfPaper(r)] }), { headers: { 'content-type': 'application/json' } });
  return new Response(text, { headers: { 'content-type': 'application/json' } });
}) as typeof fetch;
async function pageOf(r: PaperPhoto) {
  _forgetIndex();
  const url = new URL('http://x/species/copiapoa-cinerea');
  return JSON.parse(JSON.stringify(await load({ params: { slug: 'copiapoa-cinerea' }, platform: undefined, fetch: withPaper(r), setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.1', locals: {} } as never))) as Record<string, unknown>;
}
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600"><rect width="900" height="600" fill="#386"/></svg>';

describe('r454b: a page whose photograph is from a paper', () => {
  for (const [w, h] of [[390, 844], [1280, 800]] as const) for (const by of ['Q. Li', null]) it(`${by ? 'names who took it' : 'says the paper names no one'}, and opens with its paper named, at ${w} px`, async () => {
    const m = await mount('src/routes/species/[slug]/+page.svelte', { data: await pageOf({ ...rec, by }) }, { viewport: { width: w, height: h }, setup: "globalThis.__params = { slug: 'copiapoa-cinerea' }; globalThis.__state = { layers: ['species-photo'] };", answer: (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }),
      before: async (page) => { await page.route((u) => u.protocol.startsWith('http') && u.origin !== ORIGIN, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG })); } });
    try {
      const p = m.page, line = by ? 'Q. Li, from a paper by Chen and others (PhytoKeys, 2025)' : 'From a paper by Chen and others (PhytoKeys, 2025); the paper names no photographer';
      const cred = p.locator('.hero .cred');
      await cred.waitFor();
      expect((await cred.innerText()).replace(/\s+/g, ' ')).toContain(line);
      expect(await cred.getAttribute('href')).toBe('https://doi.org/10.1000/x');
      expect(await p.locator('.hero img').getAttribute('alt'), 'read on from "photograph" (round 456)').toContain(by ? '; photograph Q. Li, ' : '; photograph from a paper by Chen');
      expect(await p.locator('.hero img').getAttribute('src')).toBe('https://img.cultifolio.com/paper/PMC1-f2-b/900.jpg');
      expect(await p.locator('.hero img').evaluate((e) => getComputedStyle(e).objectFit), 'whole').toBe('contain');
      await p.locator('.hero a.phlink').click();
      const s = p.locator('dialog[open]:has(#photo-sheet-h)');
      await s.locator('#photo-sheet-paper').waitFor();
      await s.locator('.panel').evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
      expect(await s.locator('#photo-sheet-credit').innerText()).toContain(line);
      expect(await s.locator('#photo-sheet-credit a').getAttribute('href')).toBe('https://creativecommons.org/licenses/by/4.0/');
      expect(await s.locator('#photo-sheet-paper').innerText()).toBe('One picture of Figure 2 of “A new Copiapoa from the coast, with notes on its sisters”, cut out by this site. The paper calls the plant Copiapoa tenebrosa. The paper counts it as Copiapoa echinata; Kew keeps it apart. The picture is of var. alba. An inflorescence. The plant shown is in a pot. The paper does not say where this plant grew.');
      const read = s.locator('a.src');
      expect(await read.innerText()).toBe('Read the paper');
      expect(await read.getAttribute('href')).toBe('https://doi.org/10.1000/x');
      for (const x of [s.locator('.pic img'), s.locator('#photo-sheet-credit'), s.locator('#photo-sheet-paper'), read]) {
        const b = (await x.boundingBox())!;
        expect(b.y, 'on the screen').toBeGreaterThanOrEqual(0);
        expect(b.y + b.height, 'on the screen').toBeLessThanOrEqual(h);
      }
    } finally { await m.close(); }
  }, 240_000);
  for (const [w, h] of [[390, 844], [1280, 800]] as const) it(`draws a small picture no larger than it is, at ${w} px`, async () => {
    const m = await mount('src/routes/species/[slug]/+page.svelte', { data: await pageOf({ ...rec, width: 300, height: 200, box: [0, 0, 300, 200] }) }, { viewport: { width: w, height: h }, setup: "globalThis.__params = { slug: 'copiapoa-cinerea' }; globalThis.__state = { layers: ['species-photo'] };", answer: (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }),
      before: async (page) => { await page.route((u) => u.protocol.startsWith('http') && u.origin !== ORIGIN, (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG })); } });
    try {
      const held = async (img: string, box: string) => {
        const a = (await m.page.locator(img).boundingBox())!, b = (await m.page.locator(box).boundingBox())!;
        expect(a.width).toBeGreaterThan(100);
        expect(a.width).toBeLessThanOrEqual(300.5);
        expect(a.height).toBeLessThanOrEqual(200.5);
        expect(Math.abs(a.x + a.width / 2 - (b.x + b.width / 2)), 'in the middle').toBeLessThan(1.5);
        expect(Math.abs(a.y + a.height / 2 - (b.y + b.height / 2)), 'in the middle, up and down').toBeLessThan(1.5);
      };
      await m.page.locator('.hero .cred').waitFor();
      await held('.hero img', '.hero .phbox');
      await m.page.locator('.hero a.phlink').click();
      await m.page.locator('dialog[open] #photo-sheet-paper').waitFor();
      await m.page.locator('dialog[open] .panel').evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
      await held('dialog[open] .pic img', 'dialog[open] .pic');
    } finally { await m.close(); }
  }, 240_000);
});
