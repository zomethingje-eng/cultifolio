/**
 * r199b: a session of edits is one batch (round 199; the review hand-off's 79.5), on the running Worker.
 *
 * A synced device records a watering, undoes it and records it again: three changes in a few seconds. Nothing is sent while
 * the oldest of them is under a minute old and the page is in view; when the page is hidden, the three go as one batch,
 * and the sync page then has nothing waiting. Each listing says how many batches the vault holds.
 *
 * On 8ad255b + 13fedb8: FAILED (each change was pushed 2.5 s after it: two or three batches in the ten seconds, none of
 * them asked for; the listing said nothing of the vault's size).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { goneQuiet } from './helpers/settled';
import { fromAddress } from './helpers/address';
import { allowWrites } from './helpers/pace';

test.use({ serviceWorkers: 'block' });

test('r199b 1: three edits in a few seconds are sent as one batch, when the page is hidden', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  allowWrites(60_000);
  const A = await browser.newContext({ baseURL, locale: 'en-GB', serviceWorkers: 'block' });
  await fromAddress(A);
  const a = await A.newPage();
  await a.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(a);
  await a.getByRole('button', { name: /^Add/ }).click();
  await expect(a).toHaveURL(/\/plants\/\d{4}-\d{4}$/, { timeout: 20_000 });
  const plant = a.url();
  await a.goto('/sync'); await ready(a);
  await a.click('#sync-start');
  const key = (await a.locator('#vault-key').textContent())!.trim();
  await a.fill('#key-typeback', key.slice(-5).toLowerCase());
  const listed: number[] = [];
  a.on('response', async (r) => { if (r.request().method() === 'GET' && /\/api\/sync\/log\?vault=/.test(r.url()) && r.ok()) { const j = (await r.json().catch(() => null)) as { stored?: number } | null; if (typeof j?.stored === 'number') listed.push(j.stored); } });
  await a.click('#sync-create');
  await expect(a.locator('.card', { hasText: 'Status' })).toContainText('Synced', { timeout: 30_000 });
  await expect(a.locator('.card', { hasText: 'Waiting to send' })).toContainText('0', { timeout: 30_000 });
  expect(listed.length, 'a listing says how many batches the vault holds').toBeGreaterThan(0);
  // Every page load starts a run 1.5 s on (the layout's); a change made before it ends goes with it, as it should. The
  // edits begin once that run has listed and the page is quiet.
  const loaded = a.waitForResponse((r) => r.request().method() === 'GET' && /\/api\/sync\/log\?vault=/.test(r.url()), { timeout: 30_000 });
  await a.goto(plant); await ready(a);
  await loaded; await goneQuiet(a);
  const pushes: string[] = [];
  a.on('request', (q) => { if (q.method() === 'POST' && /\/api\/sync\/log\?vault=/.test(q.url())) pushes.push(q.url()); });
  await a.click('#water-now');
  await expect(a.getByRole('button', { name: 'Undo' })).toBeVisible();
  await a.getByRole('button', { name: 'Undo' }).click();
  await expect(a.getByText('Undone: the watering line removed.')).toBeVisible();
  await a.click('#water-now');
  await expect(a.getByRole('button', { name: 'Undo' })).toBeVisible();
  await a.waitForTimeout(8_000); // the app's own timer: past the 2.5 s each change was sent after before the round, which nothing on the page shows
  expect(pushes, 'nothing sent while the oldest change is under a minute old and the page is in view').toEqual([]);
  // The page hidden, as when the grower switches apps: what waits goes now, as one batch.
  await a.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect.poll(() => pushes.length, { timeout: 15_000 }).toBe(1);
  await goneQuiet(a, 3_000);
  expect(pushes).toHaveLength(1);
  await A.close();
});
