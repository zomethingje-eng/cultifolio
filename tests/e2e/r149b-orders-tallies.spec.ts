/**
 * Round 149 (the owner's decisions of 30 November 2026; docs/REVIEW-ROUND-149.md), on the running Worker:
 *
 * - The reports list reads Newest, Oldest and Most helpful as links (`?sort=`), the order in force marked; Most helpful
 *   puts the marked report first.
 * - A grower's Helpful marks, a plain count: "marked helpful 1 time" beside their name on a card, and on their page the
 *   marks and the readers who gave them.
 * - Helpful on a guide is refused for a guide that does not exist.
 *
 * On 3ca5a0f: FAILED (no orders, no tallies).
 */
import { test, expect, type APIRequestContext } from '@playwright/test';
import { webcrypto } from 'node:crypto';
import { newVaultKey } from '../../src/lib/sync/crypto';
import { ready } from './helpers/smoke';
import { E2E_EDITOR } from './helpers/editor';

test.use({ serviceWorkers: 'block' });
test.describe.configure({ mode: 'serial' });

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function grower() {
  const root = await webcrypto.subtle.importKey('raw', enc.encode(newVaultKey().replace(/-/g, '')), 'HKDF', false, ['deriveBits']);
  const token = hex(await webcrypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('cultifolio-grower-v1'), info: enc.encode('auth') }, root, 256));
  const d = new Uint8Array(await webcrypto.subtle.digest('SHA-256', enc.encode('grower-id:' + token)));
  return { gid: 'g' + [...d.subarray(0, 26)].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join(''), token };
}
const report = (draft: string, words: string) => ({ format: 1, draft, kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Copiapoa cinerea' }, written: '2026-11-30', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 24 }, licence: 'CC-BY-4.0', words });
async function post(request: APIRequestContext, g: { gid: string; token: string }, name: string, draft: string, words: string) {
  const p = await (await request.post('/api/growers/post', { data: { ...g, name, report: report(draft, words) } })).json();
  expect(p.rid, JSON.stringify(p)).toBeTruthy();
  if (p.state !== 'live') await request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', act: 'accept', rid: p.rid } });
  return p as { rid: string; key: string };
}

test('r149b 1: the orders as links; Most helpful puts the marked report first; the grower\'s marks beside their name and on their page', async ({ page, request }) => {
  const g = await grower();
  const stamp = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => 'abcdefghjkmnpqrstvwxyz23456789'[x % 30]).join(''); // a draft in the shape the server takes (round 173)
  const first = await post(request, g, 'Ordered Grower', `da${stamp}`, 'The first of two, never marked.');
  const second = await post(request, g, 'Ordered Grower', `db${stamp}`, 'The second of two, marked helpful once.');
  // A reader marks the second.
  await page.goto(`/growers/report/${second.rid}`); await ready(page);
  await page.locator(`#helpful-${second.rid}`).click();
  await expect(page.locator(`#helpful-${second.rid}`)).toHaveAttribute('aria-pressed', 'true');
  // Most helpful: the marked report before the other of this grower's.
  await page.goto(`/growers/reports?species=${second.key}&sort=helpful`); await ready(page);
  const links = page.locator('#sort-links');
  await expect(links.locator('a[aria-current="true"]')).toHaveText('Most helpful');
  const ids = await page.locator('article[id^="report-"]').evaluateAll((xs) => xs.map((x) => x.id));
  expect(ids.indexOf(`report-${second.rid}`)).toBeLessThan(ids.indexOf(`report-${first.rid}`));
  // Oldest: the first posted before the second.
  await links.getByRole('link', { name: 'Oldest' }).click();
  await expect(page).toHaveURL(/sort=oldest/);
  const old = await page.locator('article[id^="report-"]').evaluateAll((xs) => xs.map((x) => x.id));
  expect(old.indexOf(`report-${first.rid}`)).toBeLessThan(old.indexOf(`report-${second.rid}`));
  // Beside the grower's name, a plain count.
  await expect(page.locator(`#report-${first.rid} .gtally`)).toHaveText('· marked helpful 1 time');
  // Their page: the marks and the readers who gave them.
  await page.goto(`/growers/${g.gid}`); await ready(page);
  await expect(page.locator('#grower-helpful')).toHaveText('1 by 1 reader');
  await expect(page.locator('#grower-counts')).not.toContainText(/expert|top|rank/i);
});

test('r149b 2: Helpful on a guide that does not exist is refused', async ({ request }) => {
  const r = await request.post('/api/growers/helpful', { data: { guide: 'no-such-guide', reader: 'abcdefghjkmnpqrstvwx', on: true } });
  expect(r.status()).toBe(404);
});
