/**
 * Round 436 (outside reviews), growers' reports through the test's own server and the reference's own names. It posts, so it runs in
 * Chromium alone; its reports are taken down at the end. The species page's card is r141b's (its line with the hemisphere) and
 * tests/unit/r436b-growers-words.test.ts's.
 *
 * 1. Growers and the list of every report name the plant once, by both its names, leading to its own reports.
 * 2. A first report with a photograph: the desk accepts it and keeps the card for the photograph; the same after the desk is read again.
 *
 * On b40a0736: 1 FAILED (no list of plants), 2 FAILED (the card went and the desk said nothing waits).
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
const act = (request: APIRequestContext, a: string, rid: string) => request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', act: a, rid, reason: 'not about this plant' } });
const report = (o: Record<string, unknown>) => ({ format: 5, draft: `d${id30(20)}`, kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k457911', name: 'Hesperocyparis lusitanica' }, written: '2026-12-28', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive' }, licence: 'CC-BY-4.0', ...o });
async function post(request: APIRequestContext, name: string, o: Record<string, unknown>, photo?: string) {
  const p = await (await request.post('/api/growers/post', { data: { ...(await grower()), name: `${name} ${id30(4)}`, report: report(o), ...(photo ? { photo } : {}) } })).json();
  expect(p.rid, JSON.stringify(p)).toBeTruthy();
  return p.rid as string;
}

test('r436b 1: the plants with reports @phone', chromiumOnly(POSTS_WHY), async ({ page, request }) => {
  const rid = await post(request, 'Plant Grower', { words: 'Hardy here.' });
  try {
    expect((await act(request, 'accept', rid)).status()).toBe(200);
    await page.goto('/growers'); await ready(page);
    const row = page.locator('#growers-plants a[href="/growers/reports?species=k457911"]');
    await expect(row).toHaveText(/^\s*Mexican cypress\s+Hesperocyparis lusitanica\s+\d+ reports?\s*$/);
    const tap = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tap'))); // the site's own: 36 px, 40 in a narrow window, 44 for a finger
    expect(tap).toBeGreaterThanOrEqual(36);
    expect((await row.boundingBox())!.height).toBeGreaterThanOrEqual(tap);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto('/growers/reports'); await ready(page);
    await expect(page.locator('#reports-plants h2')).toHaveText(/^Plants with reports · \d+$/);
    await page.locator('#reports-plants a[href="/growers/reports?species=k457911"]').click();
    await expect(page.locator('h1')).toHaveText("Growers' reports on Mexican cypress, Hesperocyparis lusitanica"); // round 442: by its everyday name too
    await expect(page.locator(`#report-${rid}`)).toBeVisible();
    await expect(page.locator('#reports-plants')).toHaveCount(0);
  } finally { await act(request, 'take-down', rid); }
});

test('r436b 2: a report accepted with a photograph waiting keeps its card for the photograph', chromiumOnly(POSTS_WHY), async ({ page, request, browser }) => {
  // A small JPEG with no metadata block, drawn by the browser as the form's own is.
  const c = await browser.newPage();
  const photo = await c.evaluate(() => { const x = document.createElement('canvas'); x.width = 300; x.height = 200; const g = x.getContext('2d')!; g.fillStyle = '#7a8'; g.fillRect(0, 0, 300, 200); return x.toDataURL('image/jpeg', 0.8).split(',')[1]; });
  await c.close();
  const { stripJpegMeta } = await import('../../src/lib/photo/strip');
  const clean = Buffer.from(stripJpegMeta(new Uint8Array(Buffer.from(photo, 'base64')))).toString('base64');
  const rid = await post(request, 'Photograph Grower', { words: 'With a photograph.', photo: { month: '2026-12' } }, clean);
  try {
    await page.goto('/desk'); await ready(page);
    await page.locator('#desk-pass').fill(E2E_EDITOR);
    await page.getByRole('button', { name: 'Open the desk' }).click();
    const card = page.locator(`#desk-${rid}`), photoBtn = card.getByRole('button', { name: 'Accept the photograph' });
    await card.getByRole('button', { name: 'Accept', exact: true }).click();
    await expect(photoBtn).toBeVisible();
    await page.reload(); await ready(page);
    await expect(photoBtn).toBeVisible(); // as the server lists it
    await photoBtn.click();
    await expect(card).toHaveCount(0);
    expect((await request.get(`/api/growers/photo/${rid}`)).status()).toBe(200);
  } finally { await act(request, 'take-down', rid); }
});
