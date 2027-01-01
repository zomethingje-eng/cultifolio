/**
 * r193b: the editor's desk, drawn (round 193; the review hand-off's 65.6, 65.13, 65.14). Every test posts to the growers'
 * server, which every engine's run shares, so they run in Chromium only.
 *
 * 1. A card says whether a report is from a record or from memory; a card clicked and "a" pressed accepts it, the card
 *    gone without the desk being read again; an accepted grower's change is under "Since you last looked" with its
 *    earlier words, and "Mark all as read" takes it off.
 * 2. Block offers to take down every report of the grower's: both of their live reports go, from the species' object too,
 *    and the log says "take-down-all · 2 reports" with the reason.
 * 3. A report sent back as "a slip, please correct" is the author's to correct from My reports; posted again, it waits.
 *
 * On 91563a7 + e231f7e: 1 FAILED (no basis on the card; every act read the whole desk again; no such tab); 2 FAILED
 * (Block left the grower's live reports up); 3 FAILED (no such reason, and a report taken down could not be changed).
 */
import { test, expect, type APIRequestContext } from '@playwright/test';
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
const id30 = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => A30[b % 30]).join('');
async function grower() {
  const root = await webcrypto.subtle.importKey('raw', enc.encode(newVaultKey().replace(/-/g, '')), 'HKDF', false, ['deriveBits']);
  const token = hex(await webcrypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('cultifolio-grower-v1'), info: enc.encode('auth') }, root, 256));
  const d = new Uint8Array(await webcrypto.subtle.digest('SHA-256', enc.encode('grower-id:' + token)));
  return { gid: 'g' + [...d.subarray(0, 26)].map((b) => A30[b % 30]).join(''), token };
}
// Hesperocyparis lusitanica: a page of the test corpus whose reports no other test counts.
const report = (o: Record<string, unknown> = {}) => ({ format: 1, draft: `d${id30(20)}`, kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Hesperocyparis lusitanica' }, written: '2026-12-04', setting: 'outdoors', hemisphere: 'north', status: { state: 'alive', ageMonths: 60 }, licence: 'CC-BY-4.0', words: 'Hardy here.', ...o });
const deskAct = (request: APIRequestContext, data: Record<string, unknown>) => request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', ...data } });
async function post(request: APIRequestContext, g: { gid: string; token: string }, name: string, r: Record<string, unknown>) {
  const p = await (await request.post('/api/growers/post', { data: { ...g, ...(name ? { name } : {}), report: r } })).json(); // a later post names no one
  expect(p.rid, JSON.stringify(p)).toBeTruthy();
  return p as { rid: string; key: string; state: string };
}
async function openDesk(page: import('@playwright/test').Page) {
  await page.goto('/desk'); await ready(page);
  await page.locator('#desk-pass').fill(E2E_EDITOR);
  await page.getByRole('button', { name: 'Open the desk' }).click();
  await expect(page.locator('#desk-tab-waiting')).toBeVisible();
}

test('r193b 1: the basis on the card; a to accept, no reload; since you last looked, with the earlier words', chromiumOnly(POSTS_WHY), async ({ page, request }) => {
  const g = await grower();
  const r = report({ words: 'First words, from memory.' });
  const a = await post(request, g, `Desk Grower ${id30(4)}`, r);
  expect(a.state).toBe('waiting');
  const lists: string[] = [];
  page.on('request', (q) => { if (q.url().endsWith('/api/growers/desk') && (q.postData() ?? '').includes('"op":"list"')) lists.push(q.postData()!); });
  await openDesk(page);
  const card = page.locator(`#desk-${a.rid}`);
  await expect(card.locator('.dbasis')).toHaveText('From memory');
  await expect(page.locator('#desk-keys')).toContainText('a to accept');
  const before = lists.length;
  await card.locator('h3').click();
  await expect(card).toBeFocused();
  await page.keyboard.press('a');
  await expect(card).toHaveCount(0);
  expect(lists.length).toBe(before); // the card went; the desk was not read again
  // An accepted grower's change is live at once, unread: it is under Since you last looked, with what it said before.
  const b = await post(request, g, '', { ...r, words: 'Second words, changed.' });
  expect(b).toMatchObject({ rid: a.rid, state: 'live' });
  await page.locator('#desk-tab-since').click();
  await page.reload(); await ready(page);
  await page.locator('#desk-tab-since').click();
  const since = page.locator(`#desk-${a.rid}`);
  await expect(since).toContainText('Second words, changed.');
  await expect(since.locator('.dwas')).toContainText('Before the change');
  await expect(since.locator('.dwas')).toContainText('First words, from memory.');
  await page.locator('#desk-mark-seen').click();
  await expect(page.locator(`#desk-${a.rid}`)).toHaveCount(0);
  await page.locator('#desk-tab-log').click();
  await expect(page.locator('.desklog')).toContainText('seen');
});

test('r193b 2: Block offers to take down every report of the grower\'s', chromiumOnly(POSTS_WHY), async ({ page, request }) => {
  const g = await grower();
  const name = `Block Grower ${id30(6)}`;
  const a = await post(request, g, name, report());
  expect((await deskAct(request, { act: 'accept', rid: a.rid })).status()).toBe(200);
  const b = await post(request, g, '', report({ words: 'A second.' }));
  expect(b.state).toBe('live');
  const cards = async () => ((await (await request.get(`/api/growers/species/${a.key}`)).json()) as { cards: Array<{ rid: string }> }).cards.map((c) => c.rid);
  expect(await cards()).toEqual(expect.arrayContaining([a.rid, b.rid]));
  await openDesk(page);
  await page.locator('#desk-tab-growers').click();
  await page.locator('#desk-q').fill(name);
  await page.getByRole('button', { name: 'Find' }).click();
  await page.locator(`#block-${g.gid}`).click();
  const form = page.locator(`#all-form-${g.gid}`);
  await expect(form).toContainText('Block, and take down every guide of theirs that waits or is live?');
  await form.locator('#all-reason').selectOption('selling something');
  await form.locator('#all-down-go').click();
  await expect(form).toHaveCount(0);
  await expect(page.locator(`#grower-${g.gid}`)).toContainText('blocked');
  const now = await cards();
  expect(now).not.toContain(a.rid);
  expect(now).not.toContain(b.rid);
  await page.locator('#desk-tab-log').click();
  await expect(page.locator('.desklog')).toContainText(`take-down-all · grower ${g.gid} · 2 guides · selling something`);
});

test('r193b 3: a slip sent back is the author\'s to correct from My reports; posted again, it waits', chromiumOnly(POSTS_WHY), async ({ page, request }) => {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await page.goto('/guides/write?species=hesperocyparis-lusitanica'); await ready(page);
  await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
  await page.getByRole('radio', { name: 'Northern' }).click();
  await page.locator('#m-setting').selectOption('outdoors');
  await page.locator('#r-words').fill('Hardy here, with a slip in it.');
  await page.locator('#r-preview').click();
  await expect(page.locator('#g-name, #report-preview').first()).toBeVisible();
  if (await page.locator('#g-name').isVisible()) { await page.locator('#g-name').fill(`Slip Grower ${id30(4)}`); await page.locator('#g-name-go').click(); }
  const sent = page.waitForResponse((r) => r.url().endsWith('/api/growers/post'));
  await page.locator('#r-post').click();
  const rid = ((await (await sent).json()) as { rid: string }).rid;
  await expect(page.locator('#report-posted')).toContainText('Posted.');
  expect((await deskAct(request, { act: 'accept', rid })).status()).toBe(200);
  expect((await deskAct(request, { act: 'take-down', rid, reason: 'a slip, please correct' })).status()).toBe(200);
  await page.goto('/growers/mine'); await ready(page);
  const row = page.locator(`#mine-list li[data-rid="${rid}"]`);
  await expect(row).toContainText('Taken down by the editor: a slip, please correct');
  await row.locator(`#mine-correct-${rid}`).click();
  await expect(page.locator('#r-words')).toHaveValue('Hardy here, with a slip in it.');
  await page.locator('#r-words').fill('Hardy here, corrected.');
  await page.locator('#r-preview').click();
  await expect(page.locator('#report-preview')).toBeVisible();
  const again = page.waitForResponse((r) => r.url().endsWith('/api/growers/post'));
  await page.locator('#r-post').click();
  expect(await (await again).json()).toMatchObject({ state: 'waiting' });
  await expect(page.locator('#report-posted')).toContainText('It is with the editor.');
});
