/**
 * Round 314 (17 December 2026): a name the hand list sets back is never a species page's lead and never among the
 * three names shown first, however few other English names the page has.
 *
 * Round 312 set "Kaffir boxthorn" back, and after its deploy Lycium afrum's title and the line under its heading
 * still said it (read on the live site, 19:46 UTC). The name rule (`englishNames`) gave the page no `common`, as
 * r312a holds, but it returns a set-back name among `commons`, and the page's server made its list of names as
 * `[common, ...commons]` and led with the first: where the set-back name was the only English name it led, and where
 * a page had one or two others it stood second or third. Round 176's rule ("kept from heading a page and from the
 * first three names shown") held only on a page with three other names.
 *
 * What is held: `shownNames` (the list the page's server now sends) for a page whose only English name is set back
 * (nothing shown: the scientific name alone), with one other and with two others (the others only), with three or
 * more (three others, then the set-back name as the fourth, a tap away, as before); a page with no set-back name
 * is as before. And the page itself, since the fault was one the rule's answer did not show: the species page's own
 * server is run on a fixture page given those English names, and the page is mounted on what it sent. With the
 * set-back name its only English name, the title, the heading's line, the structured data and the page's whole text
 * hold no English name; with one other name they hold that one and not the set-back name.
 * On 3f5bea0e the first three FAILED (no such function; by the page's own expression the lists were
 * ["Kaffir boxthorn"], ["Ice plant", "Kaffir Fig"] and ["Sour fig", "Kaffir Fig", "Ice plant"]: read, not run). The
 * two tests of the page with a set-back name FAILED with the server's old line put back (run: it sent
 * ["Kaffir boxthorn"] and ["Ice plant", "Kaffir Fig"]), and the live page that day said "Lycium afrum (Kaffir
 * boxthorn)" in its title.
 * Round 308: those two names are now left out by the names rule, not set back, so the tests set back names only the
 * hand list's rule holds ("Hottentot", the owner's ruling of 17 December 2026): "Hottentot Sugarbush" for the page's
 * only English name, "Hottentot Bean" beside the others.
 */
import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import type { Route } from '@playwright/test';
import { load } from '../../src/routes/species/[slug]/+page.server';
import { _forgetIndex } from '$lib/server/dossiers';
import { mount, stopMounting } from './helpers/mount';
import { englishNames, shownNames } from '$dossier/index-entry';

afterAll(stopMounting, 60_000);
const SLOW = 240_000; // the first mount of a file pays for the browser and the transform

/** The fixture corpus, with Copiapoa cinerea's page given these English names (two sources each, as GBIF gives a name). */
const fixturesWith = (names: string[]) => (async (u: string | URL) => {
  const p = new URL(String(u), 'http://x').pathname;
  const f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
  if (!f || !existsSync(f)) return new Response('{}', { status: 404 });
  if (!p.endsWith('/k2735933.json')) return new Response(readFileSync(f), { headers: { 'content-type': 'application/json' } });
  const d = JSON.parse(readFileSync(f, 'utf8')) as { name: { vernacular: unknown[] } };
  d.name.vernacular = names.flatMap((name) => [{ name, lang: 'eng', source: 'A' }, { name, lang: 'eng', source: 'B' }]);
  return new Response(JSON.stringify(d), { headers: { 'content-type': 'application/json' } });
}) as typeof fetch;
const nothing = (r: Route) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
/** The species page as its own server sends it and as it is drawn, for a page with these English names. */
async function drawn(names: string[]): Promise<{ sent: string[]; title: string; vern: string | null; head: string; text: string }> {
  _forgetIndex();
  const url = new URL('http://x/species/copiapoa-cinerea');
  const data = JSON.parse(JSON.stringify(await load({ params: { slug: 'copiapoa-cinerea' }, platform: undefined, fetch: fixturesWith(names), setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.1', locals: {}, isDataRequest: true } as never))) as { commonNames: string[] };
  const m = await mount('src/routes/species/[slug]/+page.svelte', { data }, { answer: nothing });
  try {
    const vern = m.page.locator('#target p.vern');
    return {
      sent: data.commonNames,
      title: await m.page.title(),
      vern: (await vern.count()) ? ((await vern.first().textContent()) ?? '').replace(/\s+/g, ' ').trim() : null,
      head: await m.page.evaluate(() => document.head.innerHTML),
      text: await m.page.locator('#target').evaluate((el) => el.textContent ?? '')
    };
  } finally {
    await m.close();
  }
}

const v = (name: string, source = 'A', lang = 'eng') => ({ name, lang, source });
const of = (names: string[], sci: string) => englishNames(names.flatMap((n) => [v(n), v(n, 'B')]) as never, { genus: sci });

describe('r314a: a set-back name never leads a species page', () => {
  it('the only English name set back: no name by the heading', () => {
    const n = of(['Hottentot Sugarbush'], 'Lycium afrum');
    expect(n.common).toBeUndefined();
    expect(n.commons).toEqual(['Hottentot Sugarbush']); // the rule keeps it for the search, as round 176 says
    expect(shownNames(n, 'lycium-afrum')).toEqual([]);
  });
  it('one other name, or two: the others only', () => {
    expect(shownNames(of(['Hottentot Bean', 'Ice plant'], 'Carpobrotus edulis'))).toEqual(['Ice plant']);
    const two = shownNames(of(['Hottentot Bean', 'Ice plant', 'Sour fig'], 'Carpobrotus edulis'));
    expect(two).toHaveLength(2);
    expect(two).not.toContain('Hottentot Bean');
  });
  it('three others or more: three others first, the set-back name the fourth at the earliest', () => {
    const s = shownNames(of(['Hottentot Bean', 'Ice plant', 'Sour fig', 'Pigface', 'Sea fig'], 'Carpobrotus edulis'));
    expect(s).toHaveLength(4);
    expect(s.slice(0, 3)).not.toContain('Hottentot Bean');
    // whatever order the rule gives, a set-back name handed over second is still not among the first three
    expect(shownNames({ common: 'Ice plant', commons: ['Hottentot Bean', 'Sour fig', 'Pigface'] }).slice(0, 3)).toEqual(['Ice plant', 'Sour fig', 'Pigface']);
    expect(shownNames({ commons: ['Hottentot Bean', 'Hottentot-fig'] })).toEqual([]);
  });
  it('a page with no set-back name is as before: the lead, then up to three more', () => {
    expect(shownNames({ common: 'Fig', commons: ['Common fig', 'Edible fig', 'Higo', 'Figuier'] })).toEqual(['Fig', 'Common fig', 'Edible fig', 'Higo']);
    expect(shownNames({ common: 'Fig' })).toEqual(['Fig']);
    expect(shownNames({})).toEqual([]);
  });
  it('the page, its only English name set back: no English name in the title, by the heading, in the structured data or anywhere on it', async () => {
    const p = await drawn(['Hottentot Sugarbush']);
    expect(p.sent).toEqual([]);
    expect(p.title).toMatch(/^Copiapoa cinerea[:,]/); // the scientific name, then the title's own words: no "(…)"
    expect(p.title).not.toMatch(/\(/);
    expect(p.vern).toBeNull();
    for (const part of [p.title, p.head, p.text]) expect(part).not.toMatch(/hottentot/i);
  }, SLOW);
  it('the page, with one other English name: that one leads, the set-back name nowhere on it', async () => {
    const p = await drawn(['Hottentot Bean', 'Ice plant']);
    expect(p.sent).toEqual(['Ice plant']);
    expect(p.title).toContain('Copiapoa cinerea (Ice plant)');
    expect(p.vern).toBe('Ice plant');
    expect(p.head).toContain('"alternateName":["Ice plant"');
    for (const part of [p.title, p.head, p.text]) expect(part).not.toMatch(/hottentot/i);
  }, SLOW);
  it('the page, with no name set back, is as before: its lead in the title and three by the heading', async () => {
    const p = await drawn(['Ash copiapoa', 'Grey copiapoa', 'Cinerea cactus', 'Fourth name', 'Fifth name']);
    expect(p.sent).toHaveLength(4);
    expect(p.title).toContain(`Copiapoa cinerea (${p.sent[0]})`);
    expect(p.vern).toContain(p.sent.slice(0, 3).join(' · '));
  }, SLOW);
});
