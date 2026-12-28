/**
 * Round 327 (18 December 2026; docs/REVIEW-ROUND-327.md): the round turns five of the species page's spots' words in
 * lists.ts to "drawn" (life, traits, names, asked, ground) and writes round 315's half (a fact whose section a page
 * does not draw). No card of the site is shown by it, so a reader must see nothing from it. What is held here:
 *
 * 1. With the site's own cards, each taken as not shown (as every one is at this round; a later round's shown card is
 *    hidden here, so the test stays this round's claim), and a read that names every one of them with words for the
 *    page, a species page's load is equal in every byte to its load with no read at all: no row, no closed list, no
 *    "What it grows on". So on every fixture page. The comparison can see a difference: with the same cards marked
 *    shown the load differs, and the closed list has a line for each card (every spot is drawn since round 315
 *    turned `cold`; at round 327 the soil's card waited and had none). And whatever the site shows, a shown card is
 *    sound: it stands in a spot the page draws.
 * 2. The page drawn from that load has no "Lists asked for this page", no row of a list and no "What it grows on".
 * 3. /about/data's sentence on "not shown" (the reviewer's reply 22): two kinds of reason only where a list the
 *    served read shows stands in a spot whose section a page may lack ("How cold it gets"); with no such list, the
 *    sentence as it was. The page's own load says which, from the read (`listNoHomeShown`; round 315, when `cold`
 *    was turned: at round 327 it was the table's word).
 *
 * On 716eed64 (main before this round) 1 and 2 are the claim: before and after, the same (what was run on each is in
 * the record). 3 cannot pass there (no `listsNoHome`).
 */
import { describe, it, expect, vi, afterAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import type { Route } from '@playwright/test';
import { _forgetIndex } from '$lib/server/dossiers';
import { mount, stopMounting } from './helpers/mount';
import { LIST_CARDS } from '$dossier/list-cards';
import { listTable, listNoHomeShown, rowSpecs, cardFaults, LIST_NO_HOME, LIST_SECTIONS, LIST_SECTIONS_ALL, type ListCard, type ListNow } from '$dossier/lists';

afterAll(stopMounting, 60_000);
const SLOW = 240_000; // the first mount of a file pays for the browser and the transform

const how = vi.hoisted(() => ({
  read: 'none' as 'none' | 'real cards' | 'real cards, each shown',
  nowOf: (cards: ReadonlyArray<{ id: string; version: string }>) => ({ v: 1 as const, set: 'open' as const, read: '2026-12-18-0badf00d', day: '2026-12-18', shards: 256, sources: cards.map((c) => ({ id: c.id, version: c.version })) })
}));
const nowOf = (cards: readonly ListCard[]): ListNow => how.nowOf(cards);
vi.mock('$lib/server/lists', async (original) => {
  const real = await original<typeof import('$lib/server/lists')>();
  const { LIST_CARDS: cards } = await import('$dossier/list-cards');
  return {
    ...real,
    // The bucket's read as a build would store it: every card of the site named, and words for this page under each.
    // "real cards": every card not shown, whatever a later round shows; the other read marks each shown.
    getLists: async () => {
      if (how.read === 'none') return [null];
      const shown = cards.map((c) => ({ ...c, shown: how.read !== 'real cards' }));
      return [{ cards: shown, now: how.nowOf(shown), entries: Object.fromEntries(shown.map((c) => [c.id, 'made-up words\nmore of them'])) }];
    }
  };
});
const { load } = await import('../../src/routes/species/[slug]/+page.server');
const { load: dataLoad } = await import('../../src/routes/about/data/+page.server');

const fixtures = (async (u: string | URL) => {
  const p = new URL(String(u), 'http://x').pathname;
  const f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
  return f && existsSync(f) ? new Response(readFileSync(f), { headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 404 });
}) as typeof fetch;
type Data = Record<string, unknown>;
async function page(slug: string, read: typeof how.read): Promise<Data> {
  how.read = read;
  _forgetIndex();
  const url = new URL(`http://x/species/${slug}`);
  return JSON.parse(JSON.stringify(await load({ params: { slug }, platform: undefined, fetch: fixtures, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.1', locals: {} } as never))) as Data;
}
const nothing = (r: Route) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });
const ALL = ['copiapoa-cinerea', 'copiapoa-humilis', 'hesperocyparis-lusitanica', 'refusia-testii', 'welwitschia-mirabilis'];
const KEYS = ['lifeRow', 'traitRows', 'coldLine', 'namesRow', 'askedHtml', 'ground', 'wildRows'];

describe('r327a 1: with no card shown, a species page is what it was', () => {
  it('a card the site shows stands in a spot the page draws (none is shown at this round)', () => {
    expect(LIST_CARDS.length).toBeGreaterThanOrEqual(8);
    for (const c of LIST_CARDS.filter((x) => x.shown)) expect(cardFaults(c), c.id).toEqual([]);
  });
  it('a read naming every card, with words for the page: the load is equal in every byte to the load with no read', async () => {
    for (const slug of ALL) {
      const none = await page(slug, 'none'), read = await page(slug, 'real cards');
      expect(JSON.stringify(read), slug).toBe(JSON.stringify(none));
      for (const k of KEYS) expect(k in read, `${slug} holds ${k}`).toBe(false);
      expect(JSON.stringify(read), slug).not.toMatch(/ls-asked|id=\\"ls-|made-up words/);
    }
  });
  it('the comparison sees a card once it is shown: a line for each card, and the soil\'s figure only on a page that draws "How cold it gets"', async () => {
    const none = await page('hesperocyparis-lusitanica', 'none'), read = await page('hesperocyparis-lusitanica', 'real cards, each shown');
    expect(JSON.stringify(read)).not.toBe(JSON.stringify(none));
    const spots = (c: ListCard) => rowSpecs(c).map((r) => r.section);
    const drawn = LIST_CARDS.filter((c) => spots(c).every((s) => LIST_SECTIONS[s] === 'drawn')), waiting = LIST_CARDS.filter((c) => !drawn.includes(c));
    // No card waits: round 315 turned `cold`, the spot the soil's card stands in (at round 327 it was the one that waited).
    expect(waiting.map((c) => c.id)).toEqual([]);
    expect(LIST_CARDS.filter((c) => spots(c).includes('cold')).map((c) => c.id)).toEqual(['soil-temperature']);
    const asked = String(read.askedHtml);
    // Round 436: a plant that bears cones has no flowering section, nor a line for a list that stands in it.
    expect(asked.match(/<tr data-ls="/g)?.length).toBe(LIST_CARDS.filter((c) => !spots(c).includes('flower')).length);
    // This page draws no "How cold it gets": the figure is nowhere in its load, and its line says not shown, with that reason.
    expect('coldLine' in read).toBe(false);
    expect(JSON.stringify(read)).not.toContain('ls-soil-temperature');
    expect(asked).toContain('not shown: this page has no &quot;How cold it gets&quot; section, where it would stand');
    // A page that draws it holds the line.
    expect(String((await page('copiapoa-cinerea', 'real cards, each shown')).coldLine)).toContain('id="ls-soil-temperature"');
  });
});

describe('r327a 2: the page drawn from that load', () => {
  it('no "Lists asked for this page", no row of a list, no "What it grows on"', async () => {
    const data = await page('hesperocyparis-lusitanica', 'real cards');
    const m = await mount('src/routes/species/[slug]/+page.svelte', { data }, { answer: nothing });
    try {
      await m.page.locator('#target h1').first().waitFor();
      expect(await m.page.locator('details#lists-asked, [id^="ls-"], .ls-asked, #s-ground, [data-fold="s-ground"], a[href="#s-ground"], .spotcold').count()).toBe(0);
      const text = await m.page.locator('#target').evaluate((el) => el.textContent ?? '');
      expect(text).not.toMatch(/Lists asked for this page|What it grows on|made-up words/);
    } finally {
      await m.close();
    }
  }, SLOW);
});

describe('r327a 3: /about/data on "not shown" (the reviewer\'s reply 22)', () => {
  const TWO = 'for one of two kinds of reason';
  async function drawnWith(listsNoHome: boolean): Promise<string> {
    how.read = 'none';
    _forgetIndex();
    const data = JSON.parse(JSON.stringify(await dataLoad({ platform: undefined, fetch: fixtures, setHeaders: () => {}, getClientAddress: () => '192.0.2.1' } as never))) as Data;
    // A list in the served read, so the page prints its paragraph on the states.
    const card = { ...LIST_CARDS.find((c) => c.id === 'eive')!, shown: true };
    const lists = listTable([{ cards: [card], now: nowOf([card]) }]);
    const m = await mount('src/routes/about/data/+page.svelte', { data: { ...data, lists, listsRead: lists.filter((r) => r.read), listsAsked: true, listsNoHome } }, { answer: nothing });
    try {
      await m.page.locator('#target #lists').waitFor();
      return (await m.page.locator('#target #lists > p').first().evaluate((el) => el.textContent ?? '')).replace(/\s+/g, ' ');
    } finally {
      await m.close();
    }
  }
  it('the page\'s own load says whether a page can lack a fact\'s section: only where the read shows a list in such a spot', async () => {
    how.read = 'none';
    _forgetIndex();
    const data = (await dataLoad({ platform: undefined, fetch: fixtures, setHeaders: () => {}, getClientAddress: () => '192.0.2.1' } as never)) as Data;
    expect(Object.keys(LIST_NO_HOME)).toEqual(['cold']);
    // No read here, so no list is shown and the page does not say it. Round 333: the table still has a row for each card
    // the site shows, "not yet read onto the site", and none of them is read.
    expect(data.listsRead).toEqual([]);
    expect((data.lists as Array<{ read: boolean }>).every((r) => !r.read)).toBe(true);
    expect(data.listsNoHome).toBe(false);
    expect(data.listsAsked).toBe(true);
    // The fixture corpus's read shows a made-up list in "How cold it gets", so its data page says it (r297c 6, served).
    const f = JSON.parse(readFileSync('fixtures/lists.json', 'utf8')) as { cards: ListCard[]; now: ListNow };
    expect(listNoHomeShown([{ cards: f.cards, now: f.now }])).toBe(true);
    expect(listNoHomeShown([{ cards: f.cards.filter((c) => c.id !== 'test-soilcold'), now: f.now }])).toBe(false);
    // The rule, on the site's own cards: no read, no list shown, or a list shown in a spot every page draws: no. The soil's shown: yes.
    const set = (ids: string[]) => { const cards = LIST_CARDS.map((c) => ({ ...c, shown: ids.includes(c.id) })); return [{ cards, now: nowOf(cards) }]; };
    expect(listNoHomeShown([])).toBe(false);
    expect(listNoHomeShown([null])).toBe(false);
    expect(listNoHomeShown(set([]))).toBe(false);
    expect(listNoHomeShown(set(['eive', 'rock-ultramafic']))).toBe(false);
    expect(listNoHomeShown(set(LIST_CARDS.map((c) => c.id).filter((id) => id !== 'soil-temperature')))).toBe(false);
    expect(listNoHomeShown(set(['soil-temperature']))).toBe(true);
    // A card shown in a spot not drawn is on no page, so it turns nothing (the table as it was at round 327).
    expect(listNoHomeShown(set(['soil-temperature']), { ...LIST_SECTIONS_ALL, cold: 'not yet drawn' })).toBe(false);
  });
  it('with no list in such a spot: one kind of reason, as the sentence was', async () => {
    const p = await drawnWith(false);
    expect(p).toContain('Not shown: the list holds the plant and the page draws nothing of it, because the list states only what the page does not draw, or its entry holds a term the site has no words for, or the list has the plant under two names whose entries differ; the line says which.');
    expect(p).not.toContain(TWO);
    expect(p).not.toContain('How cold it gets');
  }, SLOW);
  it('with a list in such a spot: two kinds of reason, the list\'s entry or the page\'s section', async () => {
    const p = await drawnWith(true);
    expect(p).toContain(`Not shown: the list holds the plant and the page draws nothing of it, ${TWO}. The list's entry is one the site does not show: the list states only what the page does not draw, or its entry holds a term the site has no words for, or the list has the plant under two names whose entries differ. Or the page lacks the section the fact would stand in: a line for "How cold it gets" on a page that draws no such section, or a flowering time where ten or more flowering observations are counted; the line says which.`);
    // Five states, each named once, in both.
    for (const word of ['Taken:', 'No entry:', 'Name not matched:', 'Not shown:', 'Not asked:']) expect(p.split(word).length - 1, word).toBe(1);
  }, SLOW);
});
