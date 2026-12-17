/**
 * Round 145 (GROWERS 44 a and b; docs/REVIEW-ROUND-145.md), on the running Worker:
 *
 * 1. A plant whose key leads to a page Kew heads with another name: the plant's page says "Kew now accepts … as …" with
 *    the two answers; nothing is renamed until one is pressed; "Keep the name on my label" is kept across a reload; "Use
 *    the accepted name" files it there, the name it came under kept as received.
 * 2. Today lists such plants once, each linking its page; "Seen" takes the list away, and it stays away.
 * 3. "Report a problem with this page": the form's parts and limits; what is sent reaches the editor's desk, the source
 *    kept as text; nothing on the page changes.
 * 4. Corrections: linked from the about pages, says when its list starts and that what is not yet checked is not none,
 *    and is in the sitemap. Round 264: with entries listed, each is shown, a withheld figure as the source's figure kept
 *    off the page, and the page still says what is not yet checked is not on the list (cc1a540e's page with round 264's
 *    entry: FAILED, no such sentence beside a list).
 *
 * On 5dd35f4: FAILED (no notice, no list on Today, no form, no Corrections page).
 */
import { test, expect, type Page, type Route } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { injectChanges } from './helpers/inject';
import { ready } from './helpers/smoke';
import { E2E_EDITOR } from './helpers/editor';

test.use({ serviceWorkers: 'block' });
test.afterEach(async ({ page }) => { await page.unrouteAll({ behavior: 'ignoreErrors' }); });

const W = 'abcdefabcdef1450';
const stamp = (wall: number, count = 0) => `${String(wall).padStart(13, '0')}-${count.toString(16).padStart(4, '0')}-${W}`;
const plant = (id: string, wall: number, fields: Record<string, unknown>) => Object.entries(fields).map(([field, value], i) => ({ t: stamp(wall, i), kind: 'accession', id, field, value }));
const json = (r: Route, body: unknown) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
/** Every sheet bucket as the corpus answers it, with a copy of Copiapoa cinerea's sheet under GBIF's name for its key (as r85k-p). */
async function aliasRoute(page: Page) {
  await page.route(/\/api\/sheets\?/, async (r) => {
    const res = await r.fetch();
    const sheets = (await res.json()) as Array<Record<string, unknown>>;
    await json(r, [...sheets, { key: 'k9', gbif: 77001, slug: 'copiapoa-oldname', via: 'gbif', page: 'copiapoa-cinerea', name: { scientific: 'Copiapoa cinerea', family: 'Cactaceae' }, centroid: null, habitatLat: null, climate: { status: 'none' } }]);
  });
}
async function seed(page: Page, plants: Array<[string, Record<string, unknown>]>) {
  await page.goto('/plants'); await ready(page);
  const t0 = Date.now() - 3_600_000; // each plant its own instant: one stamp is one change
  await injectChanges(page, plants.flatMap(([id, f], i) => plant(id, t0 + i * 1000, { status: 'growing', ...f })));
}

test('r145b 1: Kew changed a plant\'s name: said once, two answers, nothing renamed until one is pressed', async ({ page }) => {
  await aliasRoute(page);
  await seed(page, [['n-keep', { acc: '2026-0451', taxonName: 'Copiapoa oldname', taxonKey: 77001 }], ['n-use', { acc: '2026-0452', taxonName: 'Copiapoa oldname', taxonKey: 77001 }]]);
  await page.goto('/plants/2026-0451'); await ready(page);
  const n = page.locator('#name-change');
  await expect(n).toContainText(/Kew now accepts Copiapoa oldname as Copiapoa cinerea \(Kew's file of \d{4}-\d{2}-\d{2}\)\./);
  await expect(n.locator('#name-use')).toHaveText('Use the accepted name');
  await expect(n.locator('#name-keep')).toHaveText('Keep the name on my label');
  await page.reload(); await ready(page);
  await expect(page.locator('h1.sci')).toContainText('Copiapoa oldname'); // nothing renamed without a press
  await page.locator('#name-keep').click();
  await expect(n).toHaveCount(0);
  await page.reload(); await ready(page);
  await expect(page.locator('#found-by')).toHaveText("GBIF's name for Copiapoa cinerea"); // the name's line among the notices under the verbs still says it (round 316)
  await expect(page.locator('#name-change')).toHaveCount(0); // kept
  await expect(page.locator('h1.sci')).toContainText('Copiapoa oldname');
  // The other plant: the accepted name, the old one kept as received.
  await page.goto('/plants/2026-0452'); await ready(page);
  await page.locator('#name-use').click();
  await expect(page.locator('h1.sci')).toContainText('Copiapoa cinerea');
  await expect(page.locator('.idcard .vern').first()).toContainText('received as Copiapoa oldname');
  await expect(page.locator('#name-change')).toHaveCount(0);
});

test('r145b 2: Today lists the plants Kew renamed once; Seen takes the list away', async ({ page }) => {
  await aliasRoute(page);
  await seed(page, [['n-today', { acc: '2026-0453', taxonName: 'Copiapoa oldname', taxonKey: 77001 }], ['n-plain', { acc: '2026-0454', taxonName: 'Copiapoa cinerea', taxonKey: 5383920 }]]);
  await page.goto('/today'); await ready(page);
  const list = page.locator('#name-changes');
  await expect(list).toContainText('Kew changed the name of one of your plants');
  await expect(list.locator('li')).toHaveCount(1); // the plant under the page's own name is not in it
  await expect(list.locator('li a')).toHaveAttribute('href', /\/plants\/.+#name-change$/);
  await expect(list).toContainText('Nothing is renamed until you choose');
  await page.locator('#name-changes-seen').click();
  await expect(list).toHaveCount(0);
  await page.reload(); await ready(page);
  await expect(page.locator('#name-changes')).toHaveCount(0);
});

test('r145b 3: a problem with a page reaches the desk as a lead; the page does not change', async ({ page, request }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const before = await page.locator('section.hline').innerText();
  await page.locator('#problem-open').click();
  await expect(page.locator('#problem-what')).toHaveAttribute('maxlength', '500');
  await expect(page.locator('#problem-where')).toHaveAttribute('maxlength', '200');
  await page.locator('#problem-send').click();
  await expect(page.locator('#page-problem [role=alert]')).toHaveText('Choose the part of the page.');
  await page.locator('label:has(#problem-part-map)').click();
  const what = `A record placed in Peru, sent ${Date.now()}.`;
  await page.locator('#problem-what').fill(what);
  await page.locator('#problem-where').fill('https://example.org/flora-of-chile');
  await page.locator('#problem-send').click();
  await expect(page.locator('#problem-sent')).toContainText('Sent to the editor, who checks it against the source.');
  expect(await page.locator('section.hline').innerText()).toBe(before); // nothing a reader sends changes a figure
  // On the desk: not yet checked, the source as the reader wrote it.
  const d = (await (await request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'list' } })).json()) as { problems: Array<{ slug: string; part: string; what: string; where: string; state: string }> };
  const p = d.problems.find((x) => x.what === what)!;
  expect(p).toMatchObject({ slug: 'copiapoa-cinerea', part: 'map', where: 'https://example.org/flora-of-chile', state: 'new' });
  // The server's own limits: what is wrong in 500 characters at most, a part from the list.
  expect((await request.post('/api/problem', { data: { slug: 'copiapoa-cinerea', part: 'map', what: 'x'.repeat(501) } })).status()).toBe(400);
  expect((await request.post('/api/problem', { data: { slug: 'copiapoa-cinerea', part: 'colour', what: 'x' } })).status()).toBe(400);
  // On the desk's page the source is text, never a link.
  await page.goto('/desk'); await ready(page);
  await page.locator('#desk-pass').fill(E2E_EDITOR);
  await page.getByRole('button', { name: 'Open the desk' }).click();
  await page.locator('#desk-tab-problems').click();
  const card = page.locator('article.deskcard', { hasText: what });
  await expect(card).toContainText('Not yet checked');
  await expect(card).toContainText('https://example.org/flora-of-chile');
  await expect(card.locator('a[href*="example.org"]')).toHaveCount(0);
});

test('r145b 4: Corrections is linked from the about pages, says what it holds, and is in the sitemap', async ({ page, request }) => {
  await page.goto('/about'); await ready(page);
  await page.locator('nav.aboutnav a', { hasText: 'Corrections' }).click();
  await expect(page).toHaveURL(/\/about\/corrections$/);
  await expect(page.locator('h1')).toHaveText('Corrections');
  // Round 264: the list's first entry (a figure withheld, corrections/corrections.json); with entries, the page still says
  // that what is not yet checked is not on it (rule 2).
  const entries = (JSON.parse(readFileSync('corrections/corrections.json', 'utf8')) as { entries: Array<{ done: string; source?: string }> }).entries;
  if (entries.length) {
    await expect(page.locator('#corrections-list > li')).toHaveCount(entries.length);
    await expect(page.locator('#corrections-unchecked')).toContainText('not yet checked, so they are not on this list');
    const w = entries.find((e) => e.done === 'withheld');
    if (w) await expect(page.locator('#corrections-list')).toContainText(`${w.source}'s figure · kept off the page:`);
  } else await expect(page.locator('#corrections-none')).toContainText('not yet checked, which is not the same as none');
  const index = await (await request.get('/sitemap.xml')).text();
  const files = [...index.matchAll(/<loc>[^<]*?(\/sitemap-[^<]+\.xml)<\/loc>/g)].map((m) => m[1]);
  let found = false;
  for (const f of files) if ((await (await request.get(f)).text()).includes('/about/corrections</loc>')) found = true;
  expect(found).toBe(true);
});
