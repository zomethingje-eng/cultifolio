/**
 * r191b: after posting, and finding the growers' side, drawn (round 191; the review hand-off's 65.9, 65.11, 65.12,
 * 65.17, 65.18, 65.19, 65.21, 65.22, 65.27).
 *
 * 1. /growers says how to write one: the reader's own plants of a species listed with their report links, and a species
 *    typed for a report from memory opens its form; a name not found says so. My reports with no key says why.
 * 2. A report from memory, posted, is listed on My reports "from memory" with Change it, which opens the form as posted
 *    (it had no plant's page to be changed from). Settings reaches My reports once a key is held.
 * 3. A report's page copies it as text with its credit and address; the genus API counts it on its species; a genus
 *    page names its growers' reports and the species they are on (from a stubbed answer: the corpus's one genus with a
 *    page is Copiapoa, whose reports r161a clears); /guides with no guide says what one is. Reports are posted on
 *    Hesperocyparis lusitanica, which no test counts.
 *
 * On 91563a7 + e231f7e: 1 FAILED (no Write a report on /growers; no /growers/mine); 2 FAILED (a memory report kept
 * nowhere, so nothing could change or withdraw it); 3 FAILED (no Copy as text; nothing on the genus page).
 */
import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import { webcrypto } from 'node:crypto';
import { newVaultKey } from '../../src/lib/sync/crypto';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { chromiumOnly } from './helpers/engines';
import { E2E_EDITOR } from './helpers/editor';
import { openWriting, WRITE_HEADING } from './helpers/growers-page';

test.use({ serviceWorkers: 'block' });
const POSTS_WHY = "it posts to the growers' server, which every engine's run shares, so the reports are posted in one engine";
const DAY = 86_400_000;
async function open(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
}
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const id30 = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('');
async function postAccepted(request: APIRequestContext, words: string) {
  const root = await webcrypto.subtle.importKey('raw', enc.encode(newVaultKey().replace(/-/g, '')), 'HKDF', false, ['deriveBits']);
  const token = hex(await webcrypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('cultifolio-grower-v1'), info: enc.encode('auth') }, root, 256));
  const d = new Uint8Array(await webcrypto.subtle.digest('SHA-256', enc.encode('grower-id:' + token)));
  const gid = 'g' + [...d.subarray(0, 26)].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('');
  const report = { format: 1, draft: `d${id30(20)}`, kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Hesperocyparis lusitanica' }, written: '2026-12-04', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 48 }, licence: 'CC-BY-4.0', words };
  const p = await (await request.post('/api/growers/post', { data: { gid, token, name: 'Copy Grower', report } })).json();
  expect(p.rid, JSON.stringify(p)).toBeTruthy();
  if (p.state !== 'live') await request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', act: 'accept', rid: p.rid } });
  return p.rid as string;
}

test('r191b 1: /growers says how to write one; My reports with no key says why', async ({ page }) => {
  await open(page);
  await inject(page, Object.entries({ acc: '2025-0191', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', acquired: '2025-01-05' }).map(([f, v]) => ['accession', 'w191', f, v] as Row), Date.now() - 60 * DAY, 'r191bbbbbbbbb001');
  await page.goto('/growers'); await ready(page);
  const w = page.locator('#growers-write');
  await expect(w.getByRole('heading', { name: WRITE_HEADING })).toBeVisible(); // round 273: "Write your own" once a report is live
  await openWriting(page);
  await expect(page.locator('#growers-mine a[href="/plants/w191/report"]')).toBeVisible();
  await page.locator('#growers-species').fill('No such plantname');
  await page.locator('#growers-memory button[type=submit]').click();
  await expect(page.locator('#growers-species-msg')).toHaveText('No name in the reference matches “No such plantname”. Botanical names and English names are searched. Search for it ›');
  await page.locator('#growers-species').fill('Copiapoa cinerea');
  await page.locator('#growers-memory button[type=submit]').click();
  await expect(page).toHaveURL(/\/guides\/write\?species=copiapoa-cinerea$/);
  await expect(page.locator('#report-form')).toBeVisible();
  await page.goto('/growers/mine'); await ready(page);
  await expect(page.locator('#mine-nokey')).toContainText('This device holds no grower\'s key');
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
});

test('r191b 2: a report from memory is listed on My reports and changed from there', chromiumOnly(POSTS_WHY), async ({ page }) => {
  await open(page);
  await page.goto('/guides/write?species=hesperocyparis-lusitanica'); await ready(page); // not Copiapoa, whose reports r161a clears
  await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
  await page.getByRole('radio', { name: 'Northern' }).click();
  await page.locator('#m-setting').selectOption('greenhouse');
  await page.locator('#r-words').fill('Grew it for six years in a cold house, from memory.');
  await page.locator('#r-preview').click();
  await expect(page.locator('#g-name, #report-preview').first()).toBeVisible();
  if (await page.locator('#g-name').isVisible()) { await page.locator('#g-name').fill('Memory Grower'); await page.locator('#g-name-go').click(); }
  await page.locator('#r-post').click();
  await expect(page.locator('#report-posted')).toContainText('Posted.');
  await page.goto('/settings'); await ready(page);
  await expect(page.locator('#settings-my-reports')).toBeVisible();
  await page.goto('/growers/mine'); await ready(page);
  const row = page.locator('#mine-list li').first();
  await expect(row).toContainText('from memory');
  await row.getByRole('link', { name: 'Change it' }).click();
  await expect(page).toHaveURL(/\/guides\/write\?species=hesperocyparis-lusitanica&draft=d/);
  await expect(page.locator('#r-words')).toHaveValue('Grew it for six years in a cold house, from memory.');
  await expect(page.locator('#m-setting')).toHaveValue('greenhouse');
});

test("r191b 3: a report copied as text; a genus page's line; /guides says what a guide is", chromiumOnly(POSTS_WHY), async ({ page, context, request }) => {
  const rid = await postAccepted(request, 'Copied with its credit.');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(`/guides/${rid}`); await ready(page);
  await page.locator('#report-copy').click();
  await expect(page.locator('#report-copy')).toHaveText('Copied as text');
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('Copied with its credit.');
  expect(text).toContain('© Copy Grower, CC BY 4.0 · posted ');
  expect(text.trim().endsWith(`/guides/${rid}`)).toBe(true);
  // The genus API counts the live report on its species, by species.
  const gj = (await (await request.get('/api/growers/genus?g=Hesperocyparis')).json()) as { reports: number; species: Array<{ slug: string; n: number }> };
  expect(gj.species.find((x) => x.slug === 'hesperocyparis-lusitanica')?.n).toBeGreaterThanOrEqual(1);
  expect(gj.reports).toBe(gj.species.reduce((t, x) => t + x.n, 0));
  // The genus line drawn from the server's answer. Stubbed: the corpus's one genus with a page is Copiapoa, whose reports
  // r161a clears while this file may be posting; the answer itself is read in r191a.
  await page.route('**/api/growers/genus?g=Copiapoa', (r) => r.fulfill({ json: { genus: 'Copiapoa', reports: 3, species: [{ name: 'Copiapoa cinerea', slug: 'copiapoa-cinerea', n: 2 }, { name: 'Copiapoa humilis', slug: 'copiapoa-humilis', n: 1 }] } }));
  await page.goto('/genus/copiapoa'); await ready(page);
  const line = page.locator('#genus-growers');
  await expect(line.locator('a[href="/guides?genus=Copiapoa"]')).toHaveText("3 growers' guides to 2 species of Copiapoa ›");
  await expect(page.locator('#genus-growers-species')).toHaveText('Copiapoa cinerea (2), Copiapoa humilis (1)');
  await expect(page.locator('#genus-growers-species a[href="/species/copiapoa-cinerea#s-growers"]')).toBeVisible();
  const g = await (await request.get('/guides')).text();
  if (g.includes('id="guides-none"')) expect(g).toContain('No guide yet.');
});
