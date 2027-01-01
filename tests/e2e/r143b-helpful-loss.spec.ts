/**
 * Round 143 (GROWERS rounds 39, 40 and 41; docs/REVIEW-ROUND-143.md):
 *
 * - Helpful: a press marks, a second takes the mark back; the count after it; no button on one's own report.
 * - After a loss: the offer under the plant that died, "Not now" as large as "Write it up", remembered: not offered twice.
 * - /about/how's "From growers" prints the allow-list and the limits from the code; the posting terms page.
 *
 * On ab59c84: FAILED (no Helpful button, no offer, no section).
 */
import { test, expect } from '@playwright/test';
import { webcrypto } from 'node:crypto';
import { newVaultKey } from '../../src/lib/sync/crypto';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { openFold } from './helpers/growers-page';
import { E2E_EDITOR } from './helpers/editor';

test.use({ serviceWorkers: 'block' });

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function grower() {
  const root = await webcrypto.subtle.importKey('raw', enc.encode(newVaultKey().replace(/-/g, '')), 'HKDF', false, ['deriveBits']);
  const token = hex(await webcrypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('cultifolio-grower-v1'), info: enc.encode('auth') }, root, 256));
  const d = new Uint8Array(await webcrypto.subtle.digest('SHA-256', enc.encode('grower-id:' + token)));
  return { gid: 'g' + [...d.subarray(0, 26)].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join(''), token };
}

test('r143b 1: Helpful marks, a second press takes it back, the count follows', async ({ page, request }) => {
  const g = await grower();
  const p = await (await request.post('/api/growers/post', { data: { ...g, name: 'Helped Grower', report: { format: 1, draft: `d${[...crypto.getRandomValues(new Uint8Array(14))].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('')}`, kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Hesperocyparis lusitanica' }, written: '2026-11-29', setting: 'outdoors', hemisphere: 'north', status: { state: 'alive', ageMonths: 60 }, licence: 'CC-BY-4.0', words: 'Hardy here.' } } })).json();
  await request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', act: 'accept', rid: p.rid } });
  await page.goto(`/guides/${p.rid}`); await ready(page);
  const b = page.locator(`#helpful-${p.rid}`);
  await expect(b).toHaveText(/^\s*Helpful\s*$/);
  await b.click();
  await expect(b).toHaveAttribute('aria-pressed', 'true');
  await expect(b).toContainText('Helpful · 1');
  await b.click();
  await expect(b).toHaveAttribute('aria-pressed', 'false');
  await expect(b).not.toContainText('·');
});

test('r143b 2: after a death the offer is made once; Not now is remembered', async ({ page }) => {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, [
    ...Object.entries({ acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'dead', nameKind: 'species', deacc: 'died', deaccOn: '2026-11-20' }).map(([f, v]) => ['accession', 'x1', f, v] as Row),
    ...Object.entries({ acc: 'x1', d: '2026-11-20', t: 'death', cause: 'rot' }).map(([f, v]) => ['event', 'xd', f, v] as Row)
  ], Date.now() - 86_400_000, 'r143bbbbbbbbb001');
  await page.goto('/plants/x1'); await ready(page);
  const offer = page.locator('#loss-offer');
  await expect(offer).toContainText('Write up what happened?');
  await expect(offer).toContainText('Recorded: died 2026-11-20.');
  const [w, n] = [await page.locator('#loss-write').boundingBox(), await page.locator('#loss-not-now').boundingBox()];
  expect(Math.abs(w!.width - n!.width)).toBeLessThan(2); // "Not now" as large as the offer
  await page.locator('#loss-write').click();
  await expect(page).toHaveURL(/\/plants\/x1\/report\?kind=loss/);
  await expect(page.locator('#loss-recorded')).toContainText('In your log: died 2026-11-20, rot.');
  // Round 458 (the reviewer's reply 155): what the log says of how it is now is offered, never filled in unasked.
  for (const k of ['alive', 'lost', 'gone']) await expect(page.locator(`#r-now-${k}`)).not.toBeChecked();
  await expect(page.locator('#r-now-log')).toContainText('Your log says it died on 2026-11-20.');
  await page.locator('[data-chip=now]').click();
  await expect(page.locator('#r-now-lost')).toBeChecked();
  await expect(page.locator('#m-lost')).toHaveValue('2026-11');
  await expect(page.locator('#r-words-note')).toContainText('Your log says it died of rot.');
  await page.locator('[data-chip=died]').click(); // round 458: put in by the grower, not by itself
  await expect(page.getByRole('button', { name: 'Rot', exact: true })).toHaveAttribute('aria-pressed', 'true'); // the death line's cause, exactly a cause
  await page.goto('/plants/x1'); await ready(page);
  await page.locator('#loss-not-now').click();
  await expect(offer).toHaveCount(0);
  await page.reload(); await ready(page);
  await expect(page.locator('#loss-offer')).toHaveCount(0); // asked once
});

test('r143b 3: /about/how prints the allow-list and the limits from the code; the posting terms', async ({ page }) => {
  await page.goto('/about/how'); await ready(page);
  await page.locator('#from-growers ~ details summary, section:has(#from-growers) details summary').first().click();
  const sec = page.locator('section:has(#from-growers)');
  for (const f of ['format', 'draft', 'species', 'medium', 'words', 'licence']) await expect(sec.locator('code', { hasText: new RegExp(`^${f}$`) })).toHaveCount(1);
  await expect(sec).toContainText('10 guides posted or changed a grower a day');
  await page.goto('/about/posting'); await ready(page);
  await expect(page.locator('ol.terms')).toContainText('CC BY 4.0');
  await expect(page.locator('ol.terms')).toContainText('Nobody tests what a guide says.');
});
