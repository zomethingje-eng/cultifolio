/**
 * Round 424 (the fourth outside reviews) in the browser: finding the plant for a report from memory, the reports' order
 * where they are read, and what a writer is told of their own.
 *
 * 1. The box on /growers answers as you type, everyday names too, and Enter goes on only where one species is meant; a
 *    name that finds nothing is said so; a plant number is not sent.
 * 2. On a species page and in its card three growers are read before one grower's second report, each by name, and "All
 *    N reports" opens the list in the order it was pressed in.
 * 3. A writer's report once accepted is said to be up on My plants, once, with one request a visit; sent back for too
 *    little, on Growers, that it needs one more line.
 * 4. A device that posted nothing asks nothing, with plants of its own or with none.
 * 5. A coldest night typed as 6 is previewed as 6 °C; the form asks how you grow it, on a plant with a habitat climate too.
 *
 * On 9b774beb, by its code (not run there): 1 fails ("No species page has this name" for an everyday name that one has; no list); 2 fails (one
 * grower's reports first, unnamed; the list opened newest first); 3 fails (nothing said it); 5 fails ("6.0 °C").
 */
import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import { webcrypto } from 'node:crypto';
import { newVaultKey } from '../../src/lib/sync/crypto';
import { TOO_LITTLE } from '../../src/lib/growers/slip';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { countRequests, idbQuiet } from './helpers/idb-count';
import { chromiumOnly } from './helpers/engines';
import { E2E_EDITOR } from './helpers/editor';
import { openWriting } from './helpers/growers-page';

test.use({ serviceWorkers: 'block' });
const POSTS_WHY = "it posts to the growers' server, which every engine's run shares, so the reports are posted in one engine";
/** Hesperocyparis lusitanica: reports are posted on it by several files and counted by none. */
const SLUG = 'hesperocyparis-lusitanica';
const opened = (page: Page) => page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
const box = (page: Page) => page.locator('#growers-species');
const list = (page: Page) => page.locator('#growers-species-list a');

test('r424b 1: the box finds a plant by its everyday name, and Enter goes on with one sure match @phone', async ({ page }) => {
  await page.goto('/growers'); await ready(page); await openWriting(page);
  await opened(page);
  // As typed: rows, each the way to its form.
  await box(page).fill('copiapoa');
  await expect(list(page).first()).toBeVisible();
  expect(await list(page).count()).toBeGreaterThan(1);
  await expect(page.locator('#growers-species-list a[data-slug=copiapoa-cinerea]')).toHaveAttribute('href', '/guides/write?species=copiapoa-cinerea');
  await box(page).press('Enter');
  await expect(page.locator('#growers-species-msg')).toHaveText('More than one plant answers. Choose yours in the list.');
  await expect(page).toHaveURL(/\/growers$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // What was found stands straight under the box, and the button never between the two (Design's reply 30).
  const [foot, top, press] = await Promise.all([box(page).evaluate((e) => e.getBoundingClientRect().bottom), page.locator('#growers-species-msg').evaluate((e) => e.getBoundingClientRect().top), page.locator('#growers-memory button').evaluate((e) => e.getBoundingClientRect().top)]);
  expect(top - foot).toBeLessThan(16);
  expect(press < foot || press > top).toBe(true);
  // Nothing found is said so, with the way to the search.
  await box(page).fill('No such plantname');
  await expect(page.locator('#growers-species-msg')).toHaveText('No name in the reference matches “No such plantname”. Botanical names and English names are searched. Search for it ›');
  await expect(list(page)).toHaveCount(0);
  // An everyday name typed whole that leads to one species: Enter opens its form.
  await box(page).fill('cedar of goa');
  await expect(page.locator('#growers-species-list')).toContainText('Everyday name “cedar of goa”');
  await expect(page.locator(`#growers-species-list a[data-slug=${SLUG}]`)).toContainText('Cedar of Goa');
  await box(page).press('Enter');
  await expect(page).toHaveURL(new RegExp(`/guides/write\\?species=${SLUG}$`));
  await expect(page.locator('#report-form')).toBeVisible();
});

test('r424b 1b: a row chosen by the arrows or a press; a plant number is not sent', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (q) => { if (q.url().includes('/api/search')) sent.push(new URL(q.url()).searchParams.get('q') ?? ''); });
  await page.goto('/growers'); await ready(page); await openWriting(page); await opened(page);
  await box(page).fill('2026-0001');
  await expect(page.locator('#growers-species-msg')).toContainText('which stay on this device');
  await box(page).press('Enter');
  await expect(page).toHaveURL(/\/growers$/);
  expect(sent).toEqual([]);
  await box(page).fill('copiapoa');
  await expect(list(page).first()).toBeVisible();
  await box(page).press('ArrowDown'); await box(page).press('ArrowDown');
  await expect(list(page).nth(1)).toHaveAttribute('aria-selected', 'true');
  const slug = await list(page).nth(1).getAttribute('data-slug');
  await box(page).press('Enter');
  await expect(page).toHaveURL(new RegExp(`species=${slug}$`));
  await page.goBack(); await ready(page); await openWriting(page); await opened(page);
  await box(page).fill('copiapoa');
  await page.locator('#growers-species-list a[data-slug=copiapoa-humilis]').click();
  await expect(page).toHaveURL(/species=copiapoa-humilis$/);
});

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const id30 = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('');
async function grower() {
  const root = await webcrypto.subtle.importKey('raw', enc.encode(newVaultKey().replace(/-/g, '')), 'HKDF', false, ['deriveBits']);
  const token = hex(await webcrypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('cultifolio-grower-v1'), info: enc.encode('auth') }, root, 256));
  const d = new Uint8Array(await webcrypto.subtle.digest('SHA-256', enc.encode('grower-id:' + token)));
  return { gid: 'g' + [...d.subarray(0, 26)].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join(''), token };
}
const desk = (request: APIRequestContext, data: Record<string, unknown>) => request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', ...data } });
async function live(request: APIRequestContext, g: { gid: string; token: string }, name: string, stoodMonths: number, words: string, o: Record<string, unknown> = {}) {
  const report = { format: 5, draft: `d${id30(20)}`, kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Hesperocyparis lusitanica' }, written: '2026-12-04', setting: 'outdoors', hemisphere: 'north', status: { state: 'alive' }, stoodMonths, licence: 'CC-BY-4.0', words, asked: 'how', ...o };
  const p = await (await request.post('/api/growers/post', { data: { ...g, name, report } })).json();
  expect(p.rid, JSON.stringify(p)).toBeTruthy();
  if (p.state !== 'live') await desk(request, { act: 'accept', rid: p.rid });
  return p.rid as string;
}

test('r424b 2: three growers before one grower\'s second, each named; the whole list opens in the same order', chromiumOnly(POSTS_WHY), async ({ page, request }) => {
  test.setTimeout(150_000); // the page cache's minute
  const [a, b, c] = [await grower(), await grower(), await grower()];
  // Longer in one place than any report another file posts here, so these four lead the order.
  const rids = [await live(request, a, 'Sample Grower Ash', 900, 'Sample one.'), await live(request, a, 'Sample Grower Ash', 890, 'Sample two.'), await live(request, a, 'Sample Grower Ash', 880, 'Sample three.'), await live(request, b, 'Sample Grower Beech', 870, 'Sample four.'), await live(request, c, 'Sample Grower Cedar', 860, 'Sample five.')];
  await expect(async () => {
    await page.goto(`/species/${SLUG}`); await ready(page);
    await expect(page.locator('#growers-card .gthree li .gwho')).toHaveText([/^Sample Grower Ash · 75 years outdoors, /, /^Sample Grower Beech · /, /^Sample Grower Cedar · /], { timeout: 3000 });
  }).toPass({ timeout: 90_000, intervals: [1000, 5000] });
  // Round 462: the section opens newest first; the order from logs first is a choice.
  await expect(page.locator('#growers-all')).toHaveAttribute('href', /\?species=[^&]+$/);
  await page.getByRole('group', { name: 'Order the guides' }).getByRole('button', { name: 'From logs first' }).click();
  const shown = () => page.locator('.growers .rc .rcard').evaluateAll((es) => es.map((e) => e.id.replace('report-', '')));
  expect((await shown()).slice(0, 3)).toEqual([rids[0], rids[3], rids[4]]);
  await expect(page.locator('#growers-all')).toHaveAttribute('href', /&sort=record$/);
  await page.getByRole('group', { name: 'Order the guides' }).getByRole('button', { name: 'Oldest' }).click();
  await expect(page.locator('#growers-all')).toHaveAttribute('href', /&sort=oldest$/);
  await page.getByRole('group', { name: 'Order the guides' }).getByRole('button', { name: 'From logs first' }).click();
  await page.locator('#growers-all').click();
  await expect(page.locator('#reports-order')).toContainText("Each grower's first guide before anyone's second.");
  const ids = await page.locator('.rcard').evaluateAll((es) => es.map((e) => e.id.replace('report-', '')));
  expect(ids.filter((x) => rids.includes(x))).toEqual([rids[0], rids[3], rids[4], rids[1], rids[2]]);
  for (const rid of rids) await desk(request, { act: 'take-down', rid, reason: 'not about this plant' });
});

test("r424b 2b (round 431): on a phone the card's lines are ways to their reports, the loss is in the section, and the memory box comes into view", chromiumOnly(POSTS_WHY), async ({ page, request }) => {
  test.setTimeout(150_000); // the page cache's minute
  const by = async (name: string, months: number, o = {}) => live(request, await grower(), name, months, 'Sample words.', o);
  const grow = [await by('Sample Grower Alder', 900), await by('Sample Grower Birch', 890), await by('Sample Grower Cherry', 880)];
  const lost = await by('Sample Grower Dogwood', 1, { kind: 'loss', status: { state: 'lost' } });
  await page.setViewportSize({ width: 390, height: 844 });
  const lines = page.locator('#growers-card .gthree a');
  await expect(async () => {
    await page.goto(`/species/${SLUG}`); await ready(page);
    expect(await lines.evaluateAll((as) => as.map((a) => a.getAttribute('href')))).toEqual([grow[0], grow[1], lost].map((r) => `/guides/${r}`));
  }).toPass({ timeout: 90_000, intervals: [1000, 5000] });
  for (const h of await lines.evaluateAll((as) => as.map((a) => a.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // Round 462: in the section too, newest first, the loss a closed line that says so and the newest living plant's open.
  const loss = page.locator('.growers details.gmore', { has: page.locator(`#report-${lost}`) });
  await expect(loss.locator('summary')).toContainText('The plant died');
  expect(await page.locator('.growers .rc .rcard').evaluateAll((es) => es.map((e) => [e.id.replace('report-', ''), !e.closest('details.gmore:not([open])')]))).toEqual([lost, ...grow.toReversed()].map((r) => [r, r === grow[2]]));
  await page.locator('#growers-card').screenshot({ path: 'test-results/r431-card.png' });
  await lines.last().click();
  await expect(page).toHaveURL(new RegExp(`/guides/${lost}$`));
  await page.goto('/growers'); await ready(page); await opened(page);
  await page.locator('#growers-frommem > summary').click();
  await expect(page.locator('#growers-species')).toBeFocused();
  // Wholly on the screen, and what is drawn there is the box itself, not a bar over it.
  await expect.poll(() => page.locator('#growers-species').evaluate((e) => { const b = e.getBoundingClientRect(); return [b.top + 4, b.bottom - 4].every((y) => document.elementFromPoint(b.left + 20, y) === e); })).toBe(true);
  await page.screenshot({ path: 'test-results/r431-growers.png' });
  for (const rid of [...grow, lost]) await desk(request, { act: 'take-down', rid, reason: 'not about this plant' });
});

test('r424b 3: a writer is told once that a report is up, and until it is put away that one needs a line more', chromiumOnly(POSTS_WHY), async ({ page, context, request }) => {
  const asks: string[] = [];
  context.on('request', (q) => { if (q.url().endsWith('/api/growers/mine')) asks.push(new URL(q.frame().url()).pathname); });
  await page.goto(`/guides/write?species=${SLUG}`); await ready(page); await opened(page);
  await page.locator('#m-setting').selectOption('outdoors');
  await page.locator('#r-words').fill('Sample words for a test of the news.');
  await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
  await page.getByRole('radio', { name: 'Northern' }).click();
  await page.locator('#r-preview').click();
  await page.locator('#g-name').fill('Sample Grower News');
  await page.locator('#g-name-go').click();
  const [res] = await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/growers/post')), page.locator('#r-post').click()]);
  const { rid } = (await res.json()) as { rid: string };
  await expect(page.locator('#report-posted')).toContainText('It is with the editor.');
  await desk(request, { act: 'accept', rid });
  asks.length = 0;
  const line = page.locator('#report-news');
  // The device knows one is with the editor: said from the start; the answer, held here, changes the words and not the height (Design's reply 30).
  let answer = () => {}; const held = new Promise<void>((r) => (answer = r));
  await page.route('**/api/growers/mine', async (r) => { await held; await r.continue(); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/plants'); await ready(page);
  await expect(line).toHaveText('Your guide to Hesperocyparis lusitanica is with the editor.');
  const tall = () => line.evaluate((e) => Math.round(e.getBoundingClientRect().height));
  const before = await tall();
  answer();
  await expect(line).toHaveText('Your guide to Hesperocyparis lusitanica is up. See it');
  expect(await tall()).toBe(before);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(line.locator('a')).toHaveAttribute('href', `/guides/${rid}`);
  // Read, it is not said again on the next page, and the visit asks once.
  await page.getByRole('navigation').getByRole('link', { name: 'Growers', exact: true }).first().click();
  await expect(page.locator('#growers-my-reports')).toBeAttached();
  await expect(line).toHaveCount(0);
  await page.reload(); await ready(page); await opened(page);
  await expect(page.locator('#growers-my-reports')).toBeAttached();
  expect(asks).toEqual(['/plants']);
  // Another visit, with nothing new, says nothing; one sent back for too little says so.
  await desk(request, { act: 'take-down', rid, reason: TOO_LITTLE });
  const next = await context.newPage();
  await next.goto('/growers'); await ready(next); await opened(next);
  await expect(next.locator('#report-news')).toHaveText('Your guide to Hesperocyparis lusitanica needs one more line before it can go up. Add to it Put away');
  await next.locator('#report-news a').click();
  await expect(next.locator(`#mine-correct-${rid}`)).toHaveText('Add to it');
  // Round 431: said on the next visit too, until it is put away; then on none.
  await countRequests(context);
  for (const kept of [true, false]) {
    const visit = await context.newPage();
    const answered = visit.waitForResponse((r) => r.url().endsWith('/api/growers/mine'));
    await visit.goto('/plants'); await ready(visit); await answered;
    if (kept) {
      await expect(visit.locator('#report-news')).toContainText('needs one more line');
      await visit.locator('#report-news').getByRole('button', { name: 'Put away' }).click();
    }
    await expect(visit.locator('#report-news')).toHaveCount(0);
    await idbQuiet(visit); // the record is written
  }
});

test('r424b 3b: My plants says a report is with the editor from the start; Growers, drawn before the collection opens, does not and does not move @phone', async ({ page }) => {
  // Round 436: the italic face comes after the first drawing and moves a list of reports by 3.5 px on a phone (WebKit, 12 of 12
  // probes). That is the face's, not the collection's, which this test is about: so no face is served.
  await page.route(/\.woff2/, (r) => r.abort());
  await page.goto('/growers'); await ready(page); await opened(page);
  await inject(page, [['setting', 'reports-seen', 'states', { r1: 'waiting', r2: 'live' }], ['setting', 'reports-seen', 'names', { r1: 'Aloe ferox' }]], Date.now() - 86_400_000, 'r424cccccccccccc');
  await page.goto('/plants'); await ready(page); await opened(page);
  await expect(page.locator('#report-news')).toHaveText('Your guide to Aloe ferox is with the editor.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  // Round 458: with no face served Firefox still loads a stand-in face after the first drawing (app.html), and on GitHub's Linux the
  // page's words took a line more in it (775 -> 800). A face's again, so the page is in one face the system holds from the start.
  await page.addInitScript(() => {
    const one = new CSSStyleSheet(); one.replaceSync('* { font-family: sans-serif !important; }'); document.adoptedStyleSheets = [one];
    const w = window as unknown as { __tops: number[] }; w.__tops = [];
    const look = () => { const e = document.querySelector('#how-h, #write-h'); if (e) { const t = Math.round(e.getBoundingClientRect().top + scrollY); if (w.__tops.at(-1) !== t) w.__tops.push(t); } requestAnimationFrame(look); };
    look();
  });
  await page.goto('/growers'); await ready(page); await opened(page);
  await expect(page.locator('#report-news')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __tops: number[] }).__tops)).toHaveLength(1);
});

test('r424b 4: a device that never posted asks nothing', async ({ page }) => {
  const asks: string[] = [];
  page.on('request', (q) => { if (q.url().includes('/api/growers/mine')) asks.push(q.url()); });
  await page.goto('/plants'); await ready(page); await opened(page);
  await inject(page, Object.entries({ acc: '2025-0424', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species' }).map(([f, v]) => ['accession', 'n424', f, v] as Row), Date.now() - 86_400_000, 'r424bbbbbbbbb004');
  for (const at of ['/plants', '/growers']) { await page.goto(at); await ready(page); await opened(page); await expect(page.locator('h1')).toBeVisible(); }
  await expect(page.locator('#growers-mine')).toBeAttached();
  expect(asks).toEqual([]);
});

test('r424b 5: how it has gone is asked first of the boxes, and a night typed as 6 is 6 °C @phone', async ({ page }) => {
  await page.goto('/guides/write?species=copiapoa-cinerea'); await ready(page);
  await expect(page.locator('label[class*=words]').first()).toContainText('How has it gone?'); // round 458
  await page.locator('#m-setting').selectOption('greenhouse');
  await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
  await page.locator('#r-hemi').getByRole('radio', { name: 'Northern' }).check();
  await page.locator('#r-words').fill('Dry from October.');
  await page.locator('#r-figures > summary').click();
  await expect(page.locator('#m-age')).toHaveCount(0);
  await page.locator('#m-cold').fill('6');
  await page.locator('#r-preview').click();
  await page.locator('#g-name').fill('Sample Grower Six');
  await page.locator('#g-name-go').click();
  const card = page.locator('#report-preview .rcard');
  await expect(card.locator('.rwords')).toHaveText('“Dry from October.”');
  await expect(card).toContainText(/came through 6\s°[CF]/i);
});
