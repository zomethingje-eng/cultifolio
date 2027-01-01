/**
 * r244b: the growers' private side in the browser (round 244; the second review's private-side findings 3 and 6).
 *
 * 1. The desk with no connection: Accept pressed while the desk cannot be reached says so, and its buttons work again;
 *    pressed once the connection is back, it is done.
 * 3. Reports from memory keep their forms apart: a change of one report left unposted does not come back in a new report
 *    on the same species, and the new report, posted, is a second report beside the first, not a change of it.
 *
 * On 3d019d84: 1 FAILED (the desk stuck busy, Accept disabled, nothing said); 3 FAILED (the new form brought back the
 * change's words and draft, and posting it replaced the first report).
 */
import { test, expect, type Page } from '@playwright/test';
import { webcrypto } from 'node:crypto';
import { newVaultKey } from '../../src/lib/sync/crypto';
import { ready } from './helpers/smoke';
import { chromiumOnly } from './helpers/engines';
import { E2E_EDITOR } from './helpers/editor';

test.use({ serviceWorkers: 'block' });
const POSTS_WHY = "it posts to the growers' server, which every engine's run shares, so the reports are posted in one engine";
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const A30 = 'abcdefghjkmnpqrstvwxyz23456789';
async function grower() {
  const root = await webcrypto.subtle.importKey('raw', enc.encode(newVaultKey().replace(/-/g, '')), 'HKDF', false, ['deriveBits']);
  const token = hex(await webcrypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('cultifolio-grower-v1'), info: enc.encode('auth') }, root, 256));
  const d = new Uint8Array(await webcrypto.subtle.digest('SHA-256', enc.encode('grower-id:' + token)));
  return { gid: 'g' + [...d.subarray(0, 26)].map((b) => A30[b % 30]).join(''), token };
}
async function open(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
}
/** A report from memory on Hesperocyparis lusitanica (which no test counts), posted from the form. */
async function postFromMemory(page: Page, words: string) {
  await page.goto('/guides/write?species=hesperocyparis-lusitanica'); await ready(page);
  await expect(page.locator('#r-draft-back')).toHaveCount(0);
  await expect(page.locator('#r-words')).toHaveValue('');
  await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
  await page.getByRole('radio', { name: 'Northern' }).click();
  await page.locator('#m-setting').selectOption('greenhouse');
  await page.locator('#r-words').fill(words);
  await page.locator('#r-preview').click();
  await expect(page.locator('#g-name, #report-preview').first()).toBeVisible();
  if (await page.locator('#g-name').isVisible()) { await page.locator('#g-name').fill('Memory Grower'); await page.locator('#g-name-go').click(); }
  await page.locator('#r-post').click();
  await expect(page.locator('#report-posted')).toContainText('Posted.');
}

test('r244b 1: Accept pressed with no connection says so, and the desk works again', chromiumOnly(POSTS_WHY), async ({ page, request }) => {
  const g = await grower();
  const draft = `d${[...crypto.getRandomValues(new Uint8Array(14))].map((b) => A30[b % 30]).join('')}`;
  const report = { format: 1, draft, kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Hesperocyparis lusitanica' }, written: '2026-12-09', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 30 }, licence: 'CC-BY-4.0', words: 'Waits for the desk, offline.' };
  const posted = await (await request.post('/api/growers/post', { data: { ...g, name: 'Offline Grower', report } })).json();
  expect(posted.state, JSON.stringify(posted)).toBe('waiting');
  await page.goto('/desk'); await ready(page);
  await page.locator('#desk-pass').fill(E2E_EDITOR);
  await page.getByRole('button', { name: 'Open the desk' }).click();
  const card = page.locator(`#desk-${posted.rid}`);
  const accept = card.getByRole('button', { name: 'Accept' });
  await expect(accept).toBeEnabled();
  await page.route('**/api/growers/desk', (r) => r.abort());
  await accept.click();
  await expect(page.getByRole('alert')).toContainText('No connection: not done.');
  await expect(accept).toBeEnabled();
  await page.unroute('**/api/growers/desk');
  await accept.click();
  await expect(card).toHaveCount(0);
});

test('r244b 3: a change of a report from memory, left unposted, stays its own; a new report is a second', chromiumOnly(POSTS_WHY), async ({ page }) => {
  await open(page);
  await postFromMemory(page, 'The first report, from memory.');
  await page.goto('/growers/mine'); await ready(page);
  await page.locator('#mine-list li').first().getByRole('link', { name: 'Change it' }).click();
  await expect(page).toHaveURL(/draft=d/);
  const changeUrl = page.url();
  await expect(page.locator('#r-words')).toHaveValue('The first report, from memory.');
  await page.locator('#r-words').fill('A change of the first, not posted.');
  // Left by the page's own link: the form is kept as the page is left (round 189).
  await page.locator('a[href="/species/hesperocyparis-lusitanica#s-growers"]').click();
  await expect(page).toHaveURL(/\/species\/hesperocyparis-lusitanica/);
  await page.goto(changeUrl); await ready(page);
  await expect(page.locator('#r-draft-back')).toBeVisible();
  await expect(page.locator('#r-words')).toHaveValue('A change of the first, not posted.'); // kept under its own draft
  // A new report on the same species opens empty, and posts as a second report.
  await postFromMemory(page, 'The second report, from memory.');
  await page.goto('/growers/mine'); await ready(page);
  await expect(page.locator('#mine-list li')).toHaveCount(2);
  await expect(page.locator('#mine-list')).toContainText('from memory');
  // The change is still kept for the first report.
  await page.goto(changeUrl); await ready(page);
  await expect(page.locator('#r-words')).toHaveValue('A change of the first, not posted.');
});
