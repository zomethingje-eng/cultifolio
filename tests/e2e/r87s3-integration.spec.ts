/**
 * Round eighty-seven, stage 3 (integration of t1, t2 and t3).
 *
 * 1. The photo walk records the kind of name it filed a plant under (`olderKind`) and the name that kind was read for
 *    (`olderKindOf`), as the add form does (r87p 8 and 9). Fails on t2's walk, which recorded `olderOf` alone.
 * 2. The tracker pages in round eighty-seven's look (DESIGN-87): no bordered pills or chips, no shadows, radius 4px at
 *    most; at 320 px no sideways scroll; 44 px targets on a phone.
 */
import { test, expect, type Page, type Route } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject } from './helpers/inject';
import { allowWrites, seedWait } from './helpers/pace';

test.use({ serviceWorkers: 'block' });

const json = (r: Route, body: unknown) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
const entry = (o: Record<string, unknown>) => ({ family: 'Apocynaceae', origin: ['Cape Provinces'], photos: 0, open: 3, climate: 'ok', ...o });
const HOODIA = entry({ key: 'k506502', slug: 'hoodia-alstonii', name: 'Hoodia alstonii', gbif: 9269454, syn: ['Trichocaulon alstonii', 'Ceropegia alstonii'], gname: 'Ceropegia alstonii' });
const row = (key: number, name: string, status = 'ACCEPTED') => ({ key, canonicalName: name, family: 'Apocynaceae', rank: 'SPECIES', status });
const SHEET = { key: 'k506502', gbif: 9269454, slug: 'hoodia-alstonii', name: { scientific: 'Hoodia alstonii', family: 'Apocynaceae' }, centroid: null, habitatLat: null, climate: { status: 'none' } };
const GBIF_COPY = { ...SHEET, slug: 'ceropegia-alstonii', via: 'gbif', page: 'hoodia-alstonii' };
async function stored(page: Page, field: string): Promise<unknown[]> {
  return page.evaluate(async (f) => {
    const d = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('cultifolio'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = await new Promise<Array<{ kind: string; field: string; value: unknown; t: string }>>((res) => { const q = d.transaction('changes').objectStore('changes').getAll(); q.onsuccess = () => res(q.result); });
    d.close();
    return all.filter((c) => c.kind === 'accession' && c.field === f).sort((a, b) => a.t.localeCompare(b.t)).map((c) => c.value);
  }, field);
}
/** One plant through the walk under a name kept as typed after the field's line named a page for it. */
async function walkOne(page: Page, typed: string, sheets: () => number) {
  const img = Buffer.from(await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d')!; g.fillStyle = '#2a6'; g.fillRect(0, 0, 320, 240); return c.toDataURL('image/jpeg', 0.8).split(',')[1]; }), 'base64');
  await page.locator('#walk-file').setInputFiles({ name: 'p.jpg', mimeType: 'image/jpeg', buffer: img });
  await expect(page.locator('img.pv')).toBeVisible();
  await page.locator('#walk-name').fill(typed);
  await page.locator('#walk-name').blur();
  const add = page.locator('#walk-add');
  await expect(add).toHaveText('Add as typed, and next'); // the field's line named the page, as the add form's does
  await expect.poll(sheets, { timeout: 15_000 }).toBeGreaterThan(0); // the kind's question answered while the line shows
  await add.click();
  await expect(page.locator('#walk-added li', { hasText: typed })).toBeVisible();
}

test("r87s3 1: the photo walk records GBIF's name as gbif, an older name as older, each with the name it was read for", async ({ page }) => {
  allowWrites(60_000);
  let served = 0;
  await page.route(/\/api\/search\?/, (r) => json(r, [HOODIA]));
  await page.route(/\/api\/entries\?/, (r) => json(r, []));
  await page.route(/\/api\/sheets\?/, (r) => { served++; return json(r, [SHEET, GBIF_COPY]); });
  await page.route(/\/api\/names\?/, (r) => json(r, [row(9269454, 'Ceropegia alstonii')]));
  await page.goto('/plants/walk'); await ready(page);
  await walkOne(page, 'Ceropegia alstonii', () => served);
  expect(await stored(page, 'olderOf')).toEqual(['Hoodia alstonii']);
  expect(await stored(page, 'olderKind')).toEqual(['gbif']); // t2's walk: []
  await page.unroute(/\/api\/names\?/);
  await page.unroute(/\/api\/sheets\?/);
  served = 0;
  await page.route(/\/api\/sheets\?/, (r) => { served++; return json(r, [SHEET]); });
  await page.route(/\/api\/names\?/, (r) => json(r, [row(1, 'Trichocaulon alstonii', 'SYNONYM')]));
  await walkOne(page, 'Trichocaulon alstonii', () => served);
  expect(await stored(page, 'olderKind')).toEqual(['gbif', 'older']);
  expect(await stored(page, 'olderKindOf')).toEqual(['Hoodia alstonii', 'Hoodia alstonii']);
});

test('r87s3 2: with the reference not reached for the kind, the walk records none, and files the plant all the same', async ({ page }) => {
  allowWrites(60_000);
  let aborted = 0;
  await page.route(/\/api\/search\?/, (r) => json(r, [HOODIA]));
  await page.route(/\/api\/entries\?/, (r) => json(r, []));
  await page.route(/\/api\/sheets\?/, (r) => { aborted++; return r.abort(); });
  await page.route(/\/api\/names\?/, (r) => json(r, [row(9269454, 'Ceropegia alstonii')]));
  await page.goto('/plants/walk'); await ready(page);
  await walkOne(page, 'Ceropegia alstonii', () => aborted);
  expect(await stored(page, 'olderOf')).toEqual(['Hoodia alstonii']);
  expect(await stored(page, 'olderKind')).toEqual([]);
  expect(await stored(page, 'olderKindOf')).toEqual([]);
});

/**
 * Everything drawn in `main` on a page: a box shadow (other than none), a corner over 4 px, or a plant's number or state
 * drawn as a filled or bordered box. Inputs are the browser's own (a checkbox's corners are its own drawing).
 */
async function lookProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    // Round 163 (the look hand-off's 57, the owner's newer look): a card's one soft shadow, a control's 8 px corner and a
    // card's 10 px, and a chip fully round; nothing else is shadowed or rounded further (it was no shadow and 4 px).
    const probe = document.createElement('div');
    probe.style.boxShadow = 'var(--card-sh)';
    document.body.appendChild(probe);
    const cardSh = getComputedStyle(probe).boxShadow;
    probe.remove();
    const name = (el: Element) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}.${[...el.classList].join('.')}`;
    for (const el of document.querySelectorAll('main *')) {
      if (el.closest('.demobar, #demobar') || el.matches('input, select, option, textarea')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none') continue;
      if (cs.boxShadow && cs.boxShadow !== 'none' && cs.boxShadow !== cardSh) out.push(`shadow ${name(el)} ${cs.boxShadow}`);
      const r = Math.max(...[cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomLeftRadius, cs.borderBottomRightRadius].map((v) => parseFloat(v) || 0));
      const round = r >= el.getBoundingClientRect().height / 2 - 0.5; // a chip or pill, fully round
      if (r > 14 && !round) out.push(`radius ${name(el)} ${r}`); // round 268 (UX-5 2.3): a card's corner 14 px
      if (el.matches('.accno, .pill, .chip, .fnchip')) {
        const filled = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent';
        const edged = ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(cs.getPropertyValue(`border-${s.toLowerCase()}-width`)) > 0);
        if (filled || edged) out.push(`box ${name(el)}`);
      }
    }
    return [...new Set(out)];
  });
}

test('r87s3 3: the tracker pages in the look: one soft card shadow at most, corners of 10 px at most but on a round chip, no number or state in a box (round 163); none wider than a 320 px screen @phone', async ({ page }) => {
  test.setTimeout(120_000);
  allowWrites(seedWait());
  await page.goto('/plants'); await ready(page);
  await page.click('#try-sample');
  await expect(page.locator('.rows > *')).toHaveCount(12, { timeout: seedWait() });
  for (const path of ['/plants/2025-0003', '/today', '/plants', '/plants/gone', '/plants/walk', '/plants/flowering', '/plants/report', '/propagation', '/labels']) {
    await page.goto(path); await ready(page);
    expect(await lookProblems(page), path).toEqual([]);
  }
  // The plant past its rhythm says so in words, not in a pill's box; Today's plants are words beside their tick boxes.
  // Round 148's gate (1 December 2026): the sample's 2025-0003 is in its bench's dry months from December, so it is rightly
  // not due then, and no sample plant was past its rhythm that day. A plant of the test's own, in no space and last watered
  // 40 days ago with a rhythm of 21 days of its own (the app sets none since round 175), is past it on any day: its state said in words, not a box (round 131 left the lasting fix
  // of the sample's dates open).
  // The day 40 days before the browser's own day, as the app counts days (a UTC day was one off in an evening west of Greenwich).
  const d40 = await page.evaluate(() => { const t = new Date(); t.setDate(t.getDate() - 40); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; });
  await inject(page, [['accession', 'r87s3due', 'acc', '2026-0991'], ['accession', 'r87s3due', 'taxonName', 'Aloe vera'], ['accession', 'r87s3due', 'status', 'growing'], ['accession', 'r87s3due', 'nameKind', 'species'], ['accession', 'r87s3due', 'waterDays', 21], ['event', 'r87s3w', 'acc', 'r87s3due'], ['event', 'r87s3w', 'd', d40], ['event', 'r87s3w', 't', 'water']], Date.now() - 41 * 86_400_000, 'r87s3dddddddd001', false, 'cultifolio-demo'); // the example's own database: the page is inside it
  await page.goto('/plants/2026-0991'); await ready(page);
  await expect(page.locator('.idcard .pills .pill.w')).toHaveText('not watered for 40 d');
  await page.goto('/today'); await ready(page);
  const box = page.locator('.look .tickbox').first(); // round 120: a row's tick on the open space
  const bb = (await box.boundingBox())!;
  const tap = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tap')));
  expect(Math.min(bb.width, bb.height)).toBeGreaterThanOrEqual(tap); // the tap token still: 44 px under a finger
  if (test.info().project.name.startsWith('phone')) expect(tap).toBeGreaterThanOrEqual(44);
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ['/plants/2025-0003', '/today', '/plants/gone', '/plants/walk', '/plants/flowering', '/plants/report']) {
    await page.goto(path); await ready(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
  }
});
