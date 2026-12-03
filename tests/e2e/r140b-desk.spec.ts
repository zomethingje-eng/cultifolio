/**
 * Round 140 (GROWERS rounds 34 and 35; docs/REVIEW-ROUND-140.md): posting and the editor's desk on the running Worker,
 * with the e2e server's own editor's secret (tests/e2e/helpers/editor.ts).
 *
 * - A grower's first report waits: the species' object shows nothing; the desk lists it under Waiting.
 * - The desk refuses a wrong passphrase and opens with the right one, kept on the device.
 * - Accept: the report is live in the species' object, and the desk's log says so.
 * - A post with a field outside the allow-list is refused, naming it.
 *
 * On ab59c84: FAILED (no /api/growers, no /desk).
 */
import { test, expect } from '@playwright/test';
import { webcrypto } from 'node:crypto';
import { newVaultKey } from '../../src/lib/sync/crypto';
import { ready } from './helpers/smoke';
import { E2E_EDITOR } from './helpers/editor';

test.use({ serviceWorkers: 'block' });

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
/** The grower's key's derivation, as src/lib/growers/key.ts does it (a test outside the app's aliases). */
async function grower() {
  const key = newVaultKey().replace(/-/g, '');
  const root = await webcrypto.subtle.importKey('raw', enc.encode(key), 'HKDF', false, ['deriveBits']);
  const token = hex(await webcrypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('cultifolio-grower-v1'), info: enc.encode('auth') }, root, 256));
  const d = new Uint8Array(await webcrypto.subtle.digest('SHA-256', enc.encode('grower-id:' + token)));
  const A = 'abcdefghjkmnpqrstvwxyz23456789';
  return { gid: 'g' + [...d.subarray(0, 26)].map((b) => A[b % 30]).join(''), token };
}
const report = (o: Record<string, unknown> = {}) => ({ format: 1, draft: `d${[...crypto.getRandomValues(new Uint8Array(14))].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('')}`, kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Copiapoa cinerea' }, written: '2026-11-29', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 40 }, licence: 'CC-BY-4.0', words: 'Grit and pumice, a deep pot, dry all winter.', ...o });

test('r140b 1: a first report waits; the desk opens with the passphrase and Accept makes it live', async ({ page, request }) => {
  expect(await (await request.get('/api/growers/open')).json()).toEqual({ open: true });
  const g = await grower();
  const bad = await request.post('/api/growers/post', { data: { ...g, name: 'E2E Grower', report: { ...report(), town: 'Somewhere' } } });
  expect(bad.status()).toBe(400);
  expect((await bad.json()).field).toBe('town');
  const r = await request.post('/api/growers/post', { data: { ...g, name: 'E2E Grower', report: report() } });
  expect(r.status()).toBe(200);
  const posted = await r.json();
  expect(posted).toMatchObject({ state: 'waiting', first: true });
  const before = await (await request.get(`/api/growers/species/${posted.key}`)).json();
  expect(before.cards.some((c: { rid: string }) => c.rid === posted.rid)).toBe(false);

  await page.goto('/desk'); await ready(page);
  await page.locator('#desk-pass').fill('not the key');
  await page.getByRole('button', { name: 'Open the desk' }).click();
  await expect(page.getByRole('alert')).toContainText("not the editor's key"); // round 169: a key, not a passphrase
  await page.locator('#desk-pass').fill(E2E_EDITOR);
  await page.getByRole('button', { name: 'Open the desk' }).click();
  const card = page.locator(`#desk-${posted.rid}`);
  await expect(card).toContainText('Copiapoa cinerea');
  await expect(card).toContainText('first report');
  await card.getByRole('button', { name: 'Accept' }).click();
  await expect(card).toHaveCount(0);
  const after = await (await request.get(`/api/growers/species/${posted.key}`)).json();
  expect(after.cards.find((c: { rid: string }) => c.rid === posted.rid)).toMatchObject({ grower: { name: 'E2E Grower' } });
  await page.locator('#desk-tab-log').click();
  await expect(page.locator('.desklog')).toContainText(`accept · report ${posted.rid}`);
  // Kept on this device: the desk opens again without asking.
  await page.reload(); await ready(page);
  await expect(page.locator('#desk-tab-waiting')).toBeVisible();
});
