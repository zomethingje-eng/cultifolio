/**
 * Round 305 (the reviewer's reply 11, parts 1, 4, 5 and 6; round 297's interface, a92ef4f3): the species page draws
 * every spot lists.ts names (`listSpots`): 'what', 'wild', 'life', 'traits', 'cold', 'names', 'asked', 'ground'. Every
 * source's card ships not shown, so on the live site every new spot is empty: the page must then be what it was.
 *
 * 1. Empty is exact: with no read and with a read that names no source, every fixture page's load carries none of the
 *    new spots' keys (`lifeRow`, `traitRows`, `coldLine`, `namesRow`, `askedHtml`, `ground`) and no `wildRows`; '' and
 *    null from lists.ts add no key either. With the fixture's read (round 297, which turned the six spots' words in
 *    lists.ts and gave the read a card for each spot): a page that takes nothing carries `askedHtml` alone, the closed
 *    list of what each list gave it, and the one page that takes a fact of each (Hesperocyparis lusitanica) all six.
 * 2. Given markup for each spot, the load hands each to its place as given; "What it grows on" gets its photograph
 *    drawn here, before lists.ts's lines and foot, and its closed line and index fact as lists.ts words them. lists.ts
 *    decides whether the section is drawn (null: none), so a photograph alone opening it is lists.ts's switch: when it
 *    hands a 'ground' with no lines, the page draws the photograph and the foot.
 * 2c. The page tells lists.ts what it knows: Kew's life form as the page draws it, and whether it has a photograph for
 *    the section's head.
 * 3. The photograph is one its source does not mark cultivated and never the page's lead; none such, none; it is asked
 *    at a size the image host keeps for the page (pageWanted), and every word in its markup is escaped.
 * 4. The reviewer's budget (part 4): on the fixture's read, no row over 600 B of markup and one page's rows under 3 kB.
 *
 * On 27396b7d, with this file in place: the file FAILED at its import (no ground-photo.ts), so no test ran. 1 would
 * pass there (no spot existed): it guards that an empty spot adds no key. 2 and 3 have nothing to run against there.
 */
import { describe, it, expect, vi } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { _forgetIndex } from '$lib/server/dossiers';
import { pageWanted } from '$dossier/img-wanted';
import { imgUrl } from '$core/img';
import { showable } from '$lib/ui/ref/photos';
import { heroOf } from '$dossier/dedupe';
import { groundPhotoOf, groundPhotoHtml, groundPhotoSrc } from '$lib/ui/ref/ground-photo';
import { coldSectionDrawn } from '$lib/ui/ref/cold-words';
import { fewFlowering } from '$lib/ui/ref/flower-few';
import type { Dossier } from '$dossier/schema';
import { listRows, listRowHtml, rowCeiling, type ListShown, type ListPage } from '$dossier/lists';

const how = vi.hoisted(() => ({ read: 'fixture' as 'fixture' | 'none' | 'names nothing', spots: null as null | Record<string, unknown>, page: null as unknown }));
vi.mock('$lib/server/lists', async (original) => {
  const real = await original<typeof import('$lib/server/lists')>();
  return {
    ...real,
    getLists: async (...a: Parameters<typeof real.getLists>) => {
      const fx = JSON.parse(readFileSync('fixtures/lists.json', 'utf8')) as { cards: never[]; now: { sources: unknown[] }; pages: Record<string, Record<string, string | 0 | 1>> };
      if (how.read === 'none') return [null];
      return [{ cards: fx.cards, now: how.read === 'names nothing' ? { ...fx.now, sources: [] } : fx.now, entries: fx.pages[a[2]] ?? null }] as never;
    }
  };
});
// lists.ts's spots as it hands them, with a test's markup laid over where it sets some; what the page told it is kept.
vi.mock('$dossier/lists', async (original) => {
  const real = await original<typeof import('$dossier/lists')>();
  return { ...real, listSpots: (...a: Parameters<typeof real.listSpots>) => { how.page = a[1]; return { ...real.listSpots(...a), ...(how.spots ?? {}) }; } };
});
const { load } = await import('../../src/routes/species/[slug]/+page.server');

const fixtures = (async (u: string | URL) => {
  const p = new URL(String(u), 'http://x').pathname;
  const f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
  return f && existsSync(f) ? new Response(readFileSync(f), { headers: { 'content-type': 'application/json' } }) : new Response('{}', { status: 404 });
}) as typeof fetch;
type Data = Record<string, unknown> & { d: Dossier; ground?: { html: string; photo: boolean; closed: string; index: string } };
async function page(slug: string, read: typeof how.read, spots: Record<string, unknown> | null = null): Promise<Data> {
  how.read = read; how.spots = spots;
  _forgetIndex();
  const url = new URL(`http://x/species/${slug}`);
  return (await load({ params: { slug }, platform: undefined, fetch: fixtures, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.1', locals: {} } as never)) as unknown as Data;
}
const ALL = ['copiapoa-cinerea', 'copiapoa-humilis', 'hesperocyparis-lusitanica', 'refusia-testii', 'welwitschia-mirabilis'];
const KEYS = ['lifeRow', 'traitRows', 'coldLine', 'namesRow', 'askedHtml', 'ground'];
const GROUND = { html: '<p id="ls-x-ground">limestone in 31 of 39 notes</p>', closed: 'limestone in 31 of 39 notes', index: 'limestone, 31 of 39', foot: '<p class="ls-foot">Looked for and not found: mapped rock.</p>' };
const SPOTS = {
  life: '<span class="ls-row" id="ls-x-life">perennial herb <span class="ls-cr">Made-up list 2026</span></span>',
  traits: '<div class="ls-row" id="ls-x-traits"><dt class="ls-lab">Storage organ</dt><dd>tuber</dd></div>',
  cold: '<span id="ls-x-cold">Soil, coldest month: <span class="ls-c">4 °C</span><span class="ls-f">39 °F</span></span>',
  names: '<p class="ls-row" id="ls-x-names"><b>Common names in GRIN</b> made-up name</p>',
  asked: '<ul class="ls-asked"><li>Made-up list: taken</li></ul>',
  ground: GROUND
};

describe('r305a 1: an empty spot is nothing: the load carries no key for it', () => {
  it('no read, and a read naming no source: none of the new spots\' keys on any fixture page', async () => {
    for (const read of ['none', 'names nothing'] as const) for (const slug of ALL) {
      const data = await page(slug, read);
      for (const k of KEYS) expect(k in data, `${slug} (${read}) holds ${k}`).toBe(false);
      expect('wildRows' in data, `${slug} (${read})`).toBe(false);
    }
  });
  it('the fixture\'s read: a page that takes nothing carries the closed list alone, the page that takes a fact of each carries all six', async () => {
    for (const slug of ALL) {
      const data = await page(slug, 'fixture');
      const held = KEYS.filter((k) => k in data);
      // Round 327: every spot but `cold`, which is not drawn yet (round 315 turns it).
      expect(held, slug).toEqual(slug === 'hesperocyparis-lusitanica' ? KEYS.filter((k) => k !== 'coldLine') : ['askedHtml']);
      expect('wildRows' in data, slug).toBe(slug === 'hesperocyparis-lusitanica');
    }
  });
  it('the empty strings and null lists.ts gives draw nothing either', async () => {
    const data = await page('copiapoa-cinerea', 'none', { life: '', traits: '', cold: '', names: '', asked: '', ground: null });
    for (const k of KEYS) expect(k in data, k).toBe(false);
  });
});

describe('r305a 2: given markup, each spot is handed to its place as given', () => {
  it('the lines and rows, and "What it grows on" with its photograph first, its lines, its foot, its closed line and index fact', async () => {
    const data = await page('copiapoa-cinerea', 'none', SPOTS);
    expect(data.lifeRow).toBe(SPOTS.life);
    expect(data.traitRows).toBe(SPOTS.traits);
    expect(data.coldLine).toBe(SPOTS.cold);
    expect(data.namesRow).toBe(SPOTS.names);
    expect(data.askedHtml).toBe(SPOTS.asked);
    expect(data.ground!.closed).toBe(GROUND.closed);
    expect(data.ground!.index).toBe(GROUND.index);
    expect(data.ground!.photo).toBe(true);
    expect(data.ground!.html).toBe(groundPhotoHtml(data.d) + `<div class="glines">${GROUND.html}</div>` + GROUND.foot);
    expect(data.ground!.html.indexOf('<figure class="gphoto">')).toBe(0);
  });
  it('a page with no photograph to show gets the lines and the foot alone', async () => {
    const data = await page('copiapoa-humilis', 'none', SPOTS);
    expect(data.ground!.photo).toBe(false);
    expect(data.ground!.html).toBe(`<div class="glines">${GROUND.html}</div>` + GROUND.foot);
  });
  it('a "What it grows on" lists.ts opens with no lines (its switch on a photograph alone) draws the photograph and the foot', async () => {
    const data = await page('copiapoa-cinerea', 'none', { ground: { ...GROUND, html: '' } });
    expect(data.ground!.html).toBe(groundPhotoHtml(data.d) + GROUND.foot);
  });
  it('the fixture\'s wild row is handed to its place after "Introduced in", and no longer rides with the ecoregion\'s line', async () => {
    const data = await page('hesperocyparis-lusitanica', 'fixture');
    expect(String(data.wildRows)).toContain('id="ls-test-naturalised"');
    expect(String(data.ecoHtml ?? '')).not.toContain('ls-');
  });
});

describe('r305a 2c: what the page tells lists.ts', () => {
  it('Kew\'s life form as the page draws it, whether it has a photograph for the section\'s head, and (round 315) whether it draws "How cold it gets"', async () => {
    for (const slug of ALL) {
      const data = await page(slug, 'none');
      expect(how.page as ListPage, slug).toEqual({ lifeform: data.d.distribution.kew?.lifeform?.trim() || null, wildPhoto: !!groundPhotoOf(data.d), homes: { cold: coldSectionDrawn(data.d.climate), flower: fewFlowering(data.d) } });
    }
    await page('copiapoa-cinerea', 'none');
    expect((how.page as ListPage).wildPhoto).toBe(true);
    await page('copiapoa-humilis', 'none');
    expect((how.page as ListPage).wildPhoto).toBe(false);
  });
});

describe('r305a 3: the photograph', () => {
  const read = (slug: string) => JSON.parse(readFileSync(`fixtures/dossiers/s/v3/${readdir(slug)}`, 'utf8')) as Dossier;
  const readdir = (slug: string) => {
    for (const f of ['k2735933.json', 'k2735990.json', 'k339841.json', 'k457911.json', 'g999.json']) {
      if (!existsSync(`fixtures/dossiers/s/v3/${f}`)) continue;
      if ((JSON.parse(readFileSync(`fixtures/dossiers/s/v3/${f}`, 'utf8')) as Dossier).slug === slug) return f;
    }
    throw new Error(slug);
  };
  it('is not marked cultivated and is never the lead; none such, none', () => {
    for (const slug of ['copiapoa-cinerea', 'welwitschia-mirabilis', 'hesperocyparis-lusitanica']) {
      const d = read(slug);
      const p = groundPhotoOf(d)!;
      expect(p, slug).not.toBeNull();
      expect(p.captive, slug).toBe(false);
      expect(p, slug).not.toBe(heroOf(d.photos.filter(showable)));
    }
    const d = read('welwitschia-mirabilis');
    expect(groundPhotoOf({ photos: d.photos.map((p) => ({ ...p, captive: true })) })).toBeNull();
    expect(groundPhotoOf({ photos: d.photos.map((p) => ({ ...p, captive: undefined })) })).toBeNull();
    const lead = heroOf(d.photos.filter(showable))!;
    expect(groundPhotoOf({ photos: [lead] })).toBeNull();
    expect(groundPhotoHtml({ name: d.name, photos: [] })).toBe('');
  });
  it('is asked at a size the image host keeps for its page', () => {
    for (const slug of ['copiapoa-cinerea', 'welwitschia-mirabilis', 'hesperocyparis-lusitanica']) {
      const d = read(slug);
      expect(pageWanted(d).map(imgUrl), slug).toContain(groundPhotoSrc(groundPhotoOf(d)!));
    }
  });
  it('escapes every word', () => {
    const d = read('copiapoa-cinerea');
    const p = groundPhotoOf(d)!;
    const html = groundPhotoHtml({ name: { ...d.name, scientific: 'A "b" <c>' }, photos: d.photos.map((x) => (x === p ? { ...x, place: '<script>x</script>', attribution: '(c) <b>Me</b> & co' } : x)) });
    expect(html).not.toMatch(/<script>|<b>Me/);
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('Not marked cultivated (iNaturalist).');
  });
});

describe('r305a 4: the reviewer\'s budget for the rows (reply 11, part 4)', () => {
  // No row over 600 B of markup, and one page's new rows together under 3 kB, on every fixture page with the fixture's
  // read, as lists.ts draws them (one row a source). Round 418: a row that quotes a published work opens the work's citation
  // and its licence in place, and is held to the ceiling of the shorter of the two real ones. The rows are HTML, not script: they count toward no other budget.
  it('every row under 600 B, every page\'s rows under 3 kB', () => {
    const fx = JSON.parse(readFileSync('fixtures/lists.json', 'utf8')) as { cards: ListShown['cards']; now: ListShown['now']; pages: Record<string, ListShown['entries']> };
    let rows = 0;
    for (const key of Object.keys(fx.pages)) {
      const bytes = listRows({ cards: fx.cards, now: fx.now, entries: fx.pages[key] }).map((r) => [Buffer.byteLength(listRowHtml(r)), r.work ? rowCeiling('eflora-flowering') : 600]);
      for (const [b, most] of bytes) expect(b, `a row of ${key}`).toBeLessThanOrEqual(most);
      expect(bytes.reduce((a, [b]) => a + b, 0), `the rows of ${key}`).toBeLessThan(3 * 1024);
      rows += bytes.length;
    }
    expect(rows, 'the fixture draws at least one row, so the budget is read on something').toBeGreaterThan(0);
  });
});
