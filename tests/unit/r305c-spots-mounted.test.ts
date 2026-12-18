/**
 * Round 305 (the coordinator's condition of 17 December: no spot is called drawn before it has been seen filled): each
 * of the species page's eight spots for a list source, filled, where the design puts it, and nothing above it moved.
 *
 * Every spot sits in the species page's own file (`src/routes/species/[slug]/+page.svelte`), none in a component that
 * can be mounted alone, so the page itself is mounted (as r85q-species-page does) with the data its own load gives over
 * the fixture corpus (Copiapoa cinerea), and each spot's value is set on that data as the page's server sets it: the
 * page's own `{#if}{@html}` lines draw it. Each spot is mounted empty and filled at 390 and at 1,280 px, every disclosure
 * opened, and:
 * - `life`: inside the Life form row's dd, after Kew's words and their credit.
 * - `traits`: rows of the fact list straight after Life form.
 * - `what`: rows of the fact list after Ecoregion's place (here after Life form and Group), before Your plants.
 * - `wild`: lines of "Where it grows wild"'s list, last, after "Introduced in" where there is one.
 * - `cold`: under "How cold it gets"'s figures, in a wrapper carrying the reader's units (`data-units`).
 * - `names`: in "Names & registers".
 * - `asked`: a closed disclosure, "Lists asked for this page", straight after "Where this page came from".
 * - `ground`: "What it grows on", its own section straight after "Where it grows wild"'s, with its index row and tab.
 * In each, every heading, summary, row label, paragraph and figure before the spot and above it on the screen is where
 * it was with the spot empty; but in the fact list of "What it is" from 860 px, whose rows flow in two balanced columns
 * (round 270), so that any row added moves rows between the columns, as round 291's rows do on the live site today:
 * there the rows are held by their order.
 *
 * The order (the round's one visible change, the reviewer's reply 11, part 1): no fixture page has a Life form, a Group
 * and an Ecoregion together, so Copiapoa cinerea (a Life form and a Group) is mounted with an Ecoregion row as the
 * page's server draws it (`ecoregionRowHtml`), with and without a source's rows: Family, Described by, Native to,
 * Life form, [traits], Group, Ecoregion, [what], Your plants, Ecoregion straight after Group. On 27396b7d this FAILED
 * by the page's file there (Ecoregion drawn before Life form), reasoned, not run.
 *
 * The markup here is made up (each spot's real markup is lists.ts's, round 297's); what is held is where the page puts
 * it. On 27396b7d this file FAILED (no traitRows, wildRows, coldLine, namesRow, askedHtml or ground in the page; the
 * sources' rows of "What it is" before Life form): reasoned from the page's file there, not run. Checked to fail here:
 * with the traits rows drawn before Life form in the page, both traits tests FAILED (the row after Native to).
 *
 * The lead photograph (the train of 17 December, 42e5122f's whole unit run beside other work on the PC: "life ... at 390
 * px" FAILED once, every element above the spot 52 px apart between the two mounts, and passed in the next run). The
 * mount answers only its own origin; the page's lead photograph is asked of img.cultifolio.com itself, over the network
 * (a probe: `https://img.cultifolio.com/q80/inat/1000/medium.jpg`, the fixture's key, failed 180 ms after it was asked),
 * and when it fails the page draws its placeholder in its place (`.hero.photo.failed`), 52 px shorter at 390 px (329
 * to 277). So the page's height hung on the live site's answer: 65, 117 and 248 ms after the mount on a quiet PC, and
 * under load after two reads 300 ms apart had agreed in one mount and before them in the other. Two changes: this file
 * answers every request that leaves the mount's origin itself (404; no test here asks the live site), and `settled`
 * waits for the photograph's own end state before it reads, not for quiet alone. The last test holds that answer back
 * 1.5 s in the empty mount alone: with the wait taken out it FAILED here (run), every element 52 px apart.
 */
import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import type { Page, Route } from '@playwright/test';
import { load } from '../../src/routes/species/[slug]/+page.server';
import { _forgetIndex } from '$lib/server/dossiers';
import { mount, stopMounting, ORIGIN } from './helpers/mount';
import { ecoregionRowHtml } from '$lib/ui/ref/ecoregion-words';

afterAll(stopMounting, 60_000);
const SLOW = 240_000;

const fixtures = (async (u: string | URL) => {
  const p = new URL(String(u), 'http://x').pathname;
  const f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
  return f && existsSync(f) ? new Response(readFileSync(f), { headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 404 });
}) as typeof fetch;
type Data = Record<string, unknown>;
let base: Data | null = null;
async function cinerea(): Promise<Data> {
  if (!base) {
    _forgetIndex();
    const url = new URL('http://x/species/copiapoa-cinerea');
    base = JSON.parse(JSON.stringify(await load({ params: { slug: 'copiapoa-cinerea' }, platform: undefined, fetch: fixtures, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.1', locals: {} } as never))) as Data;
  }
  return JSON.parse(JSON.stringify(base)) as Data;
}
const nothing = (r: Route) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' });

const row = (id: string, label: string) => `<div id="ls-m-${id}" class="ls-row"><dt class="ls-lab">${label}</dt><dd>made-up</dd></div>`;
/** Each spot as the page's server sets it on the data, and the element that should then be on the page. */
const SPOTS: Record<string, { set: (d: Data) => void; sel: string }> = {
  life: { set: (d) => { d.lifeRow = '<span id="ls-m-life" class="ls-row">a made-up life form</span>'; }, sel: '#ls-m-life' },
  traits: { set: (d) => { d.traitRows = row('traits', 'Storage organ'); }, sel: '#ls-m-traits' },
  what: { set: (d) => { d.ecoRow = String(d.ecoRow ?? '') + row('what', 'Seed dormancy'); }, sel: '#ls-m-what' },
  wild: { set: (d) => { d.wildRows = '<p id="ls-m-wild" class="ls-row"><b>Naturalised:</b> made-up.</p>'; }, sel: '#ls-m-wild' },
  cold: { set: (d) => { d.coldLine = '<p id="ls-m-cold" class="ls-row">Soil, coldest month: <span class="ls-c">4 °C</span><span class="ls-f">39 °F</span></p>'; }, sel: '#ls-m-cold' },
  names: { set: (d) => { d.namesRow = '<p id="ls-m-names" class="ls-row"><b>Common names in a made-up list</b> made-up</p>'; }, sel: '#ls-m-names' },
  asked: { set: (d) => { d.askedHtml = '<ul id="ls-m-asked" class="ls-asked"><li>A made-up list: taken</li></ul>'; }, sel: 'details#lists-asked' },
  ground: { set: (d) => { d.ground = { html: '<div class="glines"><p id="ls-m-ground" class="ls-row">limestone in 3 of 4 notes</p></div>', photo: false, closed: 'limestone in 3 of 4 notes', index: 'limestone, 3 of 4' }; }, sel: '[data-fold="s-ground"]' }
};

/**
 * Every disclosure open (but the spot's own), then the measured elements by name (tag, id or first class, first words,
 * and which of that name it is in document order), each with its top on the page. With `sel`, only those before the spot
 * in document order and above its top on the screen, and none inside the fact list where its rows flow in two columns
 * (from 860 px, round 270): there a new row rebalances the columns, as round 291's rows do today, and the list is held
 * by its reading order instead (`where`).
 */
const MEASURED = 'h2, summary, dt, p, figure';
/** The lead photograph's end state where its request is answered 404: the page's placeholder in its place. */
const LEAD_ENDED = '.hero.photo.failed';
/**
 * Every request that leaves the mount's own origin (the lead photograph's, asked of the photographs' own host) answered
 * here and never by the network: 404, `ms` late. The late source of the 52 px, held as round 280's tests hold theirs.
 */
const outside = (ms = 0) => async (page: Page): Promise<void> => {
  await page.route((u) => u.protocol.startsWith('http') && u.origin !== ORIGIN, async (r) => {
    if (ms) await new Promise((done) => setTimeout(done, ms));
    await r.fulfill({ status: 404, contentType: 'text/plain', body: '' });
  });
};
async function tops(p: Page, sel: string | null): Promise<Record<string, number>> {
  return p.evaluate(({ sel, MEASURED }) => {
    for (const d of document.querySelectorAll('details')) if (!d.closest('#lists-asked')) d.open = true;
    const spot = sel ? document.querySelector<HTMLElement>(sel) : null;
    const top = (e: Element) => Math.round((e.getBoundingClientRect().top + scrollY) * 2) / 2;
    const seen = new Map<string, number>(), out: Record<string, number> = {};
    for (const e of document.querySelectorAll<HTMLElement>(MEASURED)) {
      if ((e.id || '').startsWith('ls-m-') || e.closest('[id^="ls-m-"], #lists-asked, [data-fold="s-ground"]')) continue;
      const name = `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : e.classList[0] ? '.' + e.classList[0] : ''} "${(e.textContent ?? '').trim().slice(0, 24)}"`;
      const k = (seen.get(name) ?? 0) + 1; seen.set(name, k);
      if (spot) {
        if (!(e.compareDocumentPosition(spot) & Node.DOCUMENT_POSITION_FOLLOWING) || top(e) >= top(spot)) continue;
        const list = e.closest('dl.whatlist');
        if (list && getComputedStyle(list).columnCount !== 'auto' && getComputedStyle(list).columnCount !== '1') continue;
      }
      out[`${name} ${k}`] = top(e);
    }
    return out;
  }, { sel, MEASURED });
}

/**
 * The page measured once it is still: its fonts in, then two reads 300 ms apart that agree (under a whole run's load
 * the page's late lines were still arriving at the first read, and the top of the page moved 30 to 50 px after it).
 */
async function settled(p: Page, sel: string | null): Promise<Record<string, number>> {
  await p.waitForSelector(LEAD_ENDED, { state: 'attached', timeout: 60_000 });
  await p.evaluate(() => document.fonts.ready.then(() => undefined));
  let last = await tops(p, sel);
  for (let i = 0; i < 40; i++) {
    await p.waitForTimeout(300);
    const now = await tops(p, sel);
    if (JSON.stringify(now) === JSON.stringify(last)) return now;
    last = now;
  }
  throw new Error('the page did not settle in 12 s');
}

async function where(p: Page, spot: string): Promise<Record<string, unknown>> {
  return p.evaluate((spot) => {
    const q = (s: string) => document.querySelector<HTMLElement>(s);
    const label = (el: Element | null) => (el?.id?.startsWith('ls-m-') ? el.id : el?.querySelector('dt')?.textContent?.trim() ?? el?.id ?? null);
    if (spot === 'life') { const el = q('#ls-m-life')!; const dd = el.closest('dd'); return { dt: dd?.previousElementSibling?.textContent, last: dd?.lastElementChild === el, kewFirst: !!dd?.textContent?.startsWith('“') }; }
    if (spot === 'traits') { const el = q('#ls-m-traits')!; return { list: !!el.closest('dl.whatlist'), prev: label(el.previousElementSibling) }; }
    if (spot === 'what') { const el = q('#ls-m-what')!; const rows = [...el.parentElement!.children].map(label); const i = rows.indexOf('ls-m-what'); return { list: !!el.closest('dl.whatlist'), before: rows.slice(0, i), after: rows.slice(i + 1) }; }
    if (spot === 'wild') { const el = q('#ls-m-wild')!; return { list: !!el.closest('[data-fold="s-habitat"] .wglist'), last: el.parentElement!.lastElementChild === el, prev: el.previousElementSibling?.id || null, introduced: !!q('#introduced') }; }
    if (spot === 'cold') { const el = q('#ls-m-cold')!; const w = el.parentElement!; return { wrapper: w.className.includes('spotcold'), units: w.dataset.units, inCold: !!w.closest('#hardiness, [data-fold="s-hardiness"], [data-fold="hardiness"]') || !!w.closest('section')?.querySelector('#hardiness'), lastOfParent: w.parentElement!.lastElementChild === w }; }
    if (spot === 'names') { const el = q('#ls-m-names')!; return { fold: el.closest('[data-fold]')?.getAttribute('data-fold') ?? null }; }
    if (spot === 'asked') { const el = document.querySelector<HTMLDetailsElement>('details#lists-asked')!; return { open: el.open, summary: el.querySelector('summary')?.textContent, list: !!el.querySelector('#ls-m-asked'), afterProvenance: !!el.previousElementSibling?.textContent?.includes('Where this page came from') }; }
    const g = q('[data-fold="s-ground"]')!; const sec = g.closest('section')!;
    return { prevSection: !!sec.previousElementSibling?.querySelector('[data-fold="s-habitat"]') || (sec.previousElementSibling as HTMLElement | null)?.dataset?.fold === 's-habitat', heading: g.querySelector('summary, h2')?.textContent?.includes('What it grows on'), line: !!g.querySelector('#ls-m-ground'), links: document.querySelectorAll('a[href="#s-ground"]').length, index: [...document.querySelectorAll('a[href="#s-ground"]')].map((a) => a.textContent?.trim()) };
  }, spot);
}

const EXPECT: Record<string, (w: Record<string, unknown>) => void> = {
  life: (w) => expect(w).toEqual({ dt: 'Life form', last: true, kewFirst: true }),
  traits: (w) => expect(w).toEqual({ list: true, prev: 'Life form' }),
  what: (w) => { expect(w.list).toBe(true); expect(w.before).toContain('Life form'); expect((w.after as string[]).filter((l) => l !== 'Your plants')).toEqual([]); },
  wild: (w) => { expect(w.list).toBe(true); expect(w.last).toBe(true); if (w.introduced) expect(w.prev).toBe('introduced'); },
  cold: (w) => expect(w).toMatchObject({ wrapper: true, units: 'metric', lastOfParent: true }),
  names: (w) => expect(w.fold).toBe('s-registers'),
  asked: (w) => expect(w).toEqual({ open: false, summary: 'Lists asked for this page', list: true, afterProvenance: true }),
  ground: (w) => { expect(w).toMatchObject({ prevSection: true, heading: true, line: true, links: 2 }); expect(w.index).toEqual(['What it grows onlimestone, 3 of 4', 'Grows on']); }
};

for (const width of [390, 1280]) {
  describe(`r305c: each spot filled, at ${width} px`, () => {
    for (const spot of Object.keys(SPOTS)) {
      it(`${spot}: where the design puts it, nothing above it moved`, () => held(spot, width), SLOW);
    }
  });
}

/** One spot at one width: mounted empty, then filled; `emptyLate`, how late the empty mount's photograph is answered. */
async function held(spot: string, width: number, emptyLate = 0): Promise<void> {
  const viewport = { width, height: 900 };
  const empty = await mount('src/routes/species/[slug]/+page.svelte', { data: await cinerea() }, { answer: nothing, viewport, before: outside(emptyLate) });
  let was: Record<string, number>;
  try {
    expect(await empty.page.locator(SPOTS[spot].sel).count()).toBe(0);
    was = await settled(empty.page, null);
  } finally { await empty.close(); }
  const data = await cinerea();
  SPOTS[spot].set(data);
  const full = await mount('src/routes/species/[slug]/+page.svelte', { data }, { answer: nothing, viewport, before: outside() });
  try {
    // Round 315: the mount returns at the component's mount, before every part is drawn; Vitest's poll gives up after one
    // second by default, which the whole suite's load passed on 18 December (the PC's smoke tier on e9d11213).
    await expect.poll(() => full.page.locator(SPOTS[spot].sel).count(), { timeout: 30_000 }).toBe(1);
    const now = await settled(full.page, SPOTS[spot].sel);
    EXPECT[spot](await where(full.page, spot));
    expect(Object.keys(now).length, 'measured elements above the spot').toBeGreaterThan(5);
    expect(now, 'the elements above the spot').toEqual(Object.fromEntries(Object.keys(now).map((k) => [k, was[k]])));
  } finally { await full.close(); }
}

describe('r305c: the lead photograph late in one mount', () => {
  it('life at 390 px, the photograph answered 1.5 s late in the empty mount: still nothing above it moved', () => held('life', 390, 1500), SLOW);
});

describe('r305c order: the fact list with Life form, Group and Ecoregion together', () => {
  for (const width of [390, 1280]) {
    it(`at ${width} px: Ecoregion straight after Group, the sources' rows after it`, async () => {
      for (const filled of [false, true]) {
        const data = await cinerea();
        data.ecoRow = ecoregionRowHtml('Atacama desert and 2 more') + (filled ? row('what', 'Seed dormancy') : '');
        if (filled) data.traitRows = row('traits', 'Storage organ');
        const m = await mount('src/routes/species/[slug]/+page.svelte', { data }, { answer: nothing, viewport: { width, height: 900 } });
        try {
          const rows = await m.page.locator('dl.whatlist > *').evaluateAll((els) => els.map((el) => (el.id.startsWith('ls-m-') ? el.id : el.querySelector('dt')?.textContent?.trim() ?? el.id)));
          const want = ['Family', 'Described by', 'Native to', 'Life form', ...(filled ? ['ls-m-traits'] : []), 'Group', 'Ecoregion', ...(filled ? ['ls-m-what'] : [])];
          expect(rows.filter((r) => r !== 'Your plants'), `filled ${filled}`).toEqual(want);
        } finally { await m.close(); }
      }
    }, SLOW);
  }
});
