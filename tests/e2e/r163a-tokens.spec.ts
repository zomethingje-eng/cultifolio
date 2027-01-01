/**
 * Round 163 (the look hand-off's 57): one look across the site.
 *
 * Proves: a section's title on every page is a real h2 at the section size in the ink, not a label in capitals; a card is
 * the card colour with a 10 px corner and the one soft shadow, a control an 8 px corner, a chip fully round; the front page
 * shows a live growers' report as a card (round 271: the newest first report, from the first report, not the third), with
 * the count, the way to all of them and "Write one".
 *
 * On d4e6736: section titles 13 px capitals in the muted colour, cards ruled and square, controls 4 px, no growers on the
 * front page. FAILED.
 */
import { test, expect, type APIRequestContext } from '@playwright/test';
import { webcrypto } from 'node:crypto';
import { newVaultKey } from '../../src/lib/sync/crypto';
import { ready } from './helpers/smoke';
import { E2E_EDITOR } from './helpers/editor';

test.use({ serviceWorkers: 'block' });

test('r163a 1: a section title is an h2 at the section size; a card, a control and a chip in the one look', async ({ page }) => {
  await page.goto('/region'); await ready(page);
  const h = page.locator('main h2#where-h.sec'); // the page's own section title (Browse's rail keeps its labels)
  await expect(h).toBeVisible();
  const got = await h.evaluate((el) => {
    const cs = getComputedStyle(el);
    const probe = document.createElement('div');
    probe.style.fontSize = 'var(--fs-2xl)'; probe.style.color = 'var(--ink)';
    document.body.appendChild(probe);
    const want = getComputedStyle(probe);
    const out = { tt: cs.textTransform, size: cs.fontSize, wantSize: want.fontSize, color: cs.color, wantColor: want.color };
    probe.remove();
    return out;
  });
  expect(got.tt).toBe('none');
  expect(got.size).toBe(got.wantSize);
  expect(got.color).toBe(got.wantColor);
  // A card, a button and a chip, made on the page so the rule is read from the stylesheet the site serves.
  const look = await page.evaluate(() => {
    const host = document.createElement('div');
    host.innerHTML = '<div class="cards"><div class="card">x</div></div><button class="btn" type="button">b</button><button class="chipbtn" type="button">c</button>';
    document.querySelector("main")!.appendChild(host);
    const card = getComputedStyle(host.querySelector('.card')!);
    const btn = getComputedStyle(host.querySelector('.btn')!);
    const chip = host.querySelector('.chipbtn')!;
    const probe = document.createElement('div'); probe.style.boxShadow = 'var(--card-sh)'; probe.style.background = 'var(--card-bg)';
    document.body.appendChild(probe);
    const want = getComputedStyle(probe);
    const out = { cardR: card.borderTopLeftRadius, cardSh: card.boxShadow === want.boxShadow, cardBg: card.backgroundColor === want.backgroundColor, btnR: btn.borderTopLeftRadius, chipRound: parseFloat(getComputedStyle(chip).borderTopLeftRadius) >= chip.getBoundingClientRect().height / 2 - 0.5 };
    probe.remove(); host.remove();
    return out;
  });
  expect(look).toEqual({ cardR: '14px', cardSh: true, cardBg: true, btnR: '9px', chipRound: true }); // round 268 (UX-5 2.3): cards 14 px with no shadow, buttons 9 px
});

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function grower() {
  const root = await webcrypto.subtle.importKey('raw', enc.encode(newVaultKey().replace(/-/g, '')), 'HKDF', false, ['deriveBits']);
  const token = hex(await webcrypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('cultifolio-grower-v1'), info: enc.encode('auth') }, root, 256));
  const d = new Uint8Array(await webcrypto.subtle.digest('SHA-256', enc.encode('grower-id:' + token)));
  return { gid: 'g' + [...d.subarray(0, 26)].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join(''), token };
}
async function postAccepted(request: APIRequestContext, name: string) {
  const g = await grower();
  const r = { format: 1, draft: `d${[...crypto.getRandomValues(new Uint8Array(14))].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('')}`, kind: 'growing', basis: 'record', subject: 'plant', species: { key: 'k1', name: 'Copiapoa cinerea' }, written: '2026-11-30', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 30 }, licence: 'CC-BY-4.0', words: 'Hardy here.' }; // round 431: a report is posted with something said
  const p = await (await request.post('/api/growers/post', { data: { ...g, name, report: r } })).json();
  expect(p.rid, JSON.stringify(p)).toBeTruthy();
  if (p.state !== 'live') await request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', act: 'accept', rid: p.rid } });
  return p.rid as string;
}

test('r163a 2: the front page shows a live report as a card, with the count, a way to all of them and "Write one"', async ({ page, request }) => {
  // Every engine's run shares the one server and other tests take reports down: one project posts and reads.
  test.skip(test.info().project.name !== 'chromium', 'posts to the server every engine shares; run in one project');
  test.setTimeout(120_000);
  // Round 271 (UX-5 part 3, item 8; the reviewer's reply 9): the block draws from the first report, not from three; the card
  // is the newest first report, which an accepted grower's first report is. Other tests post too, so the card is one such
  // report, not necessarily this one (r271a 1 holds which one, through the registry).
  const rid = await postAccepted(request, 'Sample Grower Front A');
  const sec = page.locator('#front-growers');
  // The front page may be held a minute in the Worker's cache: read again until it shows.
  await expect(async () => { await page.goto('/'); await ready(page); await expect(sec.locator('article.frontcard')).toBeVisible({ timeout: 2000 }); }).toPass({ timeout: 90_000, intervals: [5000] });
  expect(rid).toBeTruthy();
  await expect(sec.locator('h2')).toHaveText("Growers' guides");
  await expect(sec.locator('article.frontcard')).toHaveCount(1);
  await expect(sec.locator('h2 + p')).toHaveText(/^\d[\d,]* guides? so far\. A guide is one grower's experience of growing a plant, signed and dated, with their tips\. .* Any growing advice here comes from growers and named sources, never generated\.$/); // round 360
  await expect(sec.getByRole('link', { name: "Read growers' guides" })).toHaveAttribute('href', '/guides');
  await expect(sec.getByRole('link', { name: 'Write one' })).toHaveAttribute('href', '/guides/write');
});
