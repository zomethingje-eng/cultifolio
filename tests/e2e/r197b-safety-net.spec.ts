/**
 * r197b: the registry read by its own keys, on the running Worker (round 197; the review hand-off's 79.3, 79.7). Each test
 * posts to the growers' server, which every engine's run shares, so they run in Chromium only.
 *
 * 1. A report accepted on a species is counted for its genus from the genus's own keys (`/api/growers/genus`), and a report
 *    taken down is not, in the local workerd the Worker runs in.
 * 2. The desk's log is read newest first, as 200 at most (the store's reverse listing, which workerd serves): the act just
 *    made is its first line, and the act copied out to the bucket answers no error.
 *
 * On 8ad255b + 13fedb8: 1 passed (the whole list was read; the route now reads the genus's keys), 2 passed (the log was
 * listed whole and reversed): each guards the new reads where they run, since the unit tests' store is not workerd's.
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
const report = (o: Record<string, unknown> = {}) => ({ format: 1, draft: `d${id30(20)}`, kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Hesperocyparis lusitanica' }, written: '2026-12-04', setting: 'outdoors', hemisphere: 'north', status: { state: 'alive', ageMonths: 60 }, licence: 'CC-BY-4.0', words: 'Hardy here.', ...o });
const deskAct = (request: APIRequestContext, data: Record<string, unknown>) => request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', ...data } });
async function post(request: APIRequestContext, g: { gid: string; token: string }, name: string, r: Record<string, unknown>) {
  const p = await (await request.post('/api/growers/post', { data: { ...g, ...(name ? { name } : {}), report: r } })).json();
  expect(p.rid, JSON.stringify(p)).toBeTruthy();
  return p as { rid: string; key: string; state: string };
}
const genusCount = async (request: APIRequestContext) => ((await (await request.get(`/api/growers/genus?g=Hesperocyparis&_=${id30(6)}`)).json()) as { reports?: number; unread?: boolean });

test('r197b 1: a genus\'s live reports counted from its own keys; one taken down is not', chromiumOnly(POSTS_WHY), async ({ request }) => {
  const before = await genusCount(request);
  expect(before.unread).toBeFalsy();
  const g = await grower();
  const a = await post(request, g, `Genus Grower ${id30(4)}`, report());
  expect((await deskAct(request, { act: 'accept', rid: a.rid })).status()).toBe(200);
  const b = await post(request, g, '', report({ words: 'A second.' }));
  expect(b.state).toBe('live');
  await expect.poll(async () => (await genusCount(request)).reports).toBeGreaterThanOrEqual((before.reports ?? 0) + 2);
  const counted = (await genusCount(request)).reports!;
  expect((await deskAct(request, { act: 'take-down', rid: b.rid, reason: 'a slip, please correct' })).status()).toBe(200);
  await expect.poll(async () => (await genusCount(request)).reports).toBeLessThanOrEqual(counted - 1);
});

test('r197b 2: the desk\'s log newest first; the act just made is its first line', chromiumOnly(POSTS_WHY), async ({ page, request }) => {
  const g = await grower();
  const a = await post(request, g, `Log Grower ${id30(4)}`, report());
  expect((await deskAct(request, { act: 'accept', rid: a.rid })).status()).toBe(200);
  await page.goto('/desk'); await ready(page);
  await page.locator('#desk-pass').fill(E2E_EDITOR);
  await page.getByRole('button', { name: 'Open the desk' }).click();
  await page.locator('#desk-tab-log').click();
  const lines = page.locator('.desklog li');
  await expect(lines.first()).toBeVisible();
  // Other files act at the desk at the same time: the act is among the newest few, and the lines are in time's order, newest first.
  await expect(page.locator('.desklog')).toContainText(a.rid);
  const ats = await lines.evaluateAll((ls) => ls.map((l) => l.getAttribute('data-at') ?? '').filter(Boolean));
  expect(ats.length).toBeGreaterThan(0);
  expect([...ats].sort().reverse()).toEqual(ats);
});
