/**
 * Round 273 (UX-5 5.2 to 5.5, amendments 11 and 13). Proves:
 * 1. Growers reads first once a report is live: the lead, "Latest reports" with its count, the newest report's row (the
 *    species, its tag, the grower, where, the day, its opening line), and "Write your own" with its two ways folded, each
 *    opening in place; "How reports work" opens "How this works" and lands on it.
 * 2. On a phone the bar's magnifier opens a sheet on the page being read: "Search the reference", the field with the
 *    cursor, Search, the hint, Cancel; Search goes to the results for the words; Escape closes it, the cursor back on the
 *    magnifier and the page where it was.
 * 3. The desktop bar holds Growers and Compare from 1,200 px, not below; on /compare Compare is lit, not Reference.
 * 4. An empty /compare offers the one pair whose two pages the fixture holds (Two cacti: round 396 added Rhipsalis
 *    baccifera's page, round 415 Opuntia basilaris's) with its figure and its link, draws neither pair whose pages are missing,
 *    and keeps its field and its words; the figures themselves are r273a's.
 * On e24c956b: 1, 2 and 3 FAILED (the page opened on "Write a report"; the magnifier opened the box over the bar with no
 * title, hint or Search; the bar had three places at 1,280 px). On 390b0262 (main) 4 cannot pass: no "Or start with a
 * pair" is drawn. Its first form asked for no pair, which held only while the fixture had no Astrophytum asterias; the
 * gate on 7375ebb8 found the pair drawn once round 271's page came in.
 */
import { test, expect, type APIRequestContext } from '@playwright/test';
import { webcrypto } from 'node:crypto';
import { newVaultKey } from '../../src/lib/sync/crypto';
import { ready } from './helpers/smoke';
import { chromiumOnly } from './helpers/engines';
import { E2E_EDITOR } from './helpers/editor';

test.use({ serviceWorkers: 'block' });
const POSTS_WHY = "it posts to the growers' server, which every engine's run shares, so the report is posted in one engine";
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const id30 = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('');
async function postLive(request: APIRequestContext, words: string) {
  const root = await webcrypto.subtle.importKey('raw', enc.encode(newVaultKey().replace(/-/g, '')), 'HKDF', false, ['deriveBits']);
  const token = hex(await webcrypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('cultifolio-grower-v1'), info: enc.encode('auth') }, root, 256));
  const d = new Uint8Array(await webcrypto.subtle.digest('SHA-256', enc.encode('grower-id:' + token)));
  const gid = 'g' + [...d.subarray(0, 26)].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('');
  const report = { format: 1, draft: `d${id30(20)}`, kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k2735933', name: 'Copiapoa cinerea' }, written: '2026-12-16', setting: 'windowsill', hemisphere: 'north', status: { state: 'alive', ageMonths: 30 }, licence: 'CC-BY-4.0', words };
  const p = await (await request.post('/api/growers/post', { data: { gid, token, name: 'Reading Grower', report } })).json();
  expect(p.rid, JSON.stringify(p)).toBeTruthy();
  if (p.state !== 'live') await request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', act: 'accept', rid: p.rid } });
  return p.rid as string;
}

test('r273b 1: Growers reads first once a report is live @phone', chromiumOnly(POSTS_WHY), async ({ page, request }) => {
  const rid = await postLive(request, `Kept dry from October, ${id30(6)}.\nA second line not shown in the row.`);
  await page.goto('/growers'); await ready(page);
  await expect(page.locator('main')).toContainText('How others grow it: guides by people who grow these plants, signed and dated, with their tips. Any growing advice here comes from growers and named sources, never generated.');
  await expect(page.locator('#latest-h')).toHaveText('Latest guides');
  await expect(page.locator('#growers-latest a[href="/guides"]')).toHaveText(/^All \d+ ›$/);
  // The newest three are shown. Specs beside this one post reports too (r191b, r193b, r197b; and this one repeated), so
  // this report can be pushed out of the three between its post and the page's load (seen on the PC at --repeat-each 3,
  // round 273): every row is held to the row's form (a report may have no words, so no opening line), and this report's own words where it is still one of the three.
  const rows = page.locator('#growers-latest-rows a');
  await expect(rows.first()).toBeVisible();
  const n = await rows.count();
  expect(n).toBeLessThanOrEqual(3);
  for (let i = 0; i < n; i++) {
    await expect(rows.nth(i).locator('.sp')).toHaveText(/\S/);
    await expect(rows.nth(i).locator('.rmeta')).toHaveText(/^\S.* · \d{4}-\d{2}-\d{2}$/);
  }
  const row = page.locator(`#growers-latest-rows a[href="/guides/${rid}"]`);
  if (await row.count()) {
    await expect(row.locator('.sp')).toHaveText('Copiapoa cinerea');
    await expect(row.locator('.tag')).toHaveText('From memory');
    await expect(row.locator('.rmeta')).toHaveText(/^Reading Grower · windowsill, northern hemisphere · \d{4}-\d{2}-\d{2}$/);
    await expect(row.locator('.ropen')).toHaveText(/^Kept dry from October, [a-z0-9]{6}\.$/);
  } else expect(n, 'this report is out of the newest three only if three newer ones fill them').toBe(3);
  // The reading comes before the writing.
  const top = async (sel: string) => (await page.locator(sel).boundingBox())!.y;
  expect(await top('#growers-latest')).toBeLessThan(await top('#growers-write'));
  await expect(page.locator('#write-h')).toHaveText('Write your own');
  await expect(page.locator('#growers-species')).toBeHidden();
  await page.locator('details#growers-frommem > summary').click();
  await expect(page.locator('#growers-species')).toBeVisible();
  await page.locator('details#growers-pick > summary').click();
  await expect(page.locator('details#growers-pick')).toHaveAttribute('open', '');
  await expect(page.locator('details#growers-how')).not.toHaveAttribute('open', '');
  await page.getByRole('link', { name: 'How guides work ›' }).click();
  await expect(page.locator('details#growers-how')).toHaveAttribute('open', '');
  await expect(page.locator('details#growers-how .rules')).toBeInViewport();
});

test('r273b 2: on a phone the magnifier opens a search sheet on the page; Search goes to the results; Escape puts the page back @phone-only', async ({ page }) => {
  await page.goto('/browse'); await ready(page);
  // Round 341: tapped before the collection opens, WebKit sent the release to a page link under the sticky bar while
  // /browse drew the collection's late parts, and the magnifier took no click (an engine fault; docs/REVIEW-ROUND-341.md).
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await page.evaluate(() => window.scrollTo(0, 300));
  const y = await page.evaluate(() => window.scrollY);
  const mag = page.locator('#topbar .iconbtn.searchicon');
  // A tap where the magnifier is drawn: Playwright's click() first scrolls its target into view, and for one in the sticky
  // bar that is the top of the page, which would hide whether the sheet keeps the reader's place (seen in this round's probe).
  const tapMag = async () => { const b = (await mag.boundingBox())!; await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); };
  await tapMag();
  const sheet = page.locator('#topbar .site-search.open');
  await expect(sheet).toBeVisible();
  await expect(sheet.locator('.sheeth')).toHaveText('Search the reference');
  await expect(sheet.locator('#search-sheet-hint')).toHaveText('A plant, a genus, a family or a region.');
  await expect(sheet.getByRole('button', { name: 'Search', exact: true })).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Cancel' })).toBeVisible();
  await expect(sheet.locator('input')).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(y); // the sheet opens over the page where it was, not at its top
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(mag).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(y);
  await tapMag();
  await page.locator('#topbar .site-search.open input').fill('copiapoa');
  await page.locator('#search-sheet-go').click();
  await expect(page).toHaveURL(/\/search\?q=copiapoa$/);
  await expect(page.locator('#topbar .site-search.open')).toHaveCount(0);
});

test('r273b 3: Growers and Compare in the desktop bar from 1,200 px; Compare lit on its page', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/compare'); await ready(page);
  const bar = page.locator('#topbar .topseg');
  await expect(bar.locator('a:visible')).toHaveText(['Reference', 'My plants', 'Today', 'Growers', 'Compare']);
  await expect(bar.locator('a[aria-current="page"]')).toHaveText('Compare');
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect(bar.locator('a:visible')).toHaveText(['Reference', 'My plants', 'Today']);
  await page.goto('/browse'); await ready(page);
  await expect(bar.locator('a[aria-current="page"]')).toHaveText('Reference');
});

test('r273b 4: an empty Compare offers the pair whose pages are there, not one whose pages are missing, and keeps its field', async ({ page }) => {
  await page.goto('/compare'); await ready(page);
  await expect(page.locator('#cmp-q')).toBeVisible();
  const pairs = page.locator('#cmp-pairs li');
  await expect(page.locator('#cmp-pairs h2')).toHaveText('Or start with a pair');
  await expect(pairs).toHaveCount(1);
  await expect(pairs.locator('a')).toHaveText('Rhipsalis baccifera and Opuntia basilaris');
  await expect(pairs.locator('a')).toHaveAttribute('href', /rhipsalis-baccifera.*opuntia-basilaris/);
  await expect(pairs.locator('.pline')).toHaveText(/^Two cacti: \S.* of rain a year beside \S.*$/);
  await expect(page.locator('#cmp-pairs')).not.toContainText(/pines|calliandras/i);
  await expect(page.locator('.emptybox')).toContainText('Search for a species above');
});
