/**
 * Round 161 (the look hand-off's 55): From growers, seen from the first screen and set beside the habitat.
 *
 * Proves: the head says the site writes none of the growers' words; with no report the chip is absent; with live reports
 * the chip at the end of the trail counts live reports only and goes to the section, and Cultivation's foot points there;
 * from the third report two tiles carry the habitat's own line under a rule (rain, the record low; round 252: the soil not said), and
 * the line under the tiles says neither changes the other; a relative's reports are pointed to, never shown or counted on
 * this page, and the reports list holds them by genus; the reader's own notes are a dashed row at the section's foot,
 * kept on the device and not in the HTML the server sends.
 *
 * On d4e6736: no chip, no habitat lines, no relatives' pointer, and "Your notes" at the top of Cultivation. FAILED.
 */
import { test, expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { allOpen } from './helpers/folds';
import { webcrypto } from 'node:crypto';
import { newVaultKey } from '../../src/lib/sync/crypto';
import { ready } from './helpers/smoke';
import { E2E_EDITOR } from './helpers/editor';

// Round 265: this test reads the long page; every section starts open (helpers/folds.ts).
test.beforeEach(async ({ context }) => allOpen(context));

test.use({ serviceWorkers: 'block' });
test.describe.configure({ mode: 'serial' });
// Every engine's run shares the one server, and these tests post, read and take down reports on the same species: run in
// parallel engines they cleared each other's (the pre-gate run of 2 December). One project runs them; they size the window
// for the phone themselves.
test.beforeEach(() => { test.skip(test.info().project.name !== 'chromium', 'posts to the server every engine shares; run in one project'); });

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function grower() {
  const root = await webcrypto.subtle.importKey('raw', enc.encode(newVaultKey().replace(/-/g, '')), 'HKDF', false, ['deriveBits']);
  const token = hex(await webcrypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('cultifolio-grower-v1'), info: enc.encode('auth') }, root, 256));
  const d = new Uint8Array(await webcrypto.subtle.digest('SHA-256', enc.encode('grower-id:' + token)));
  return { gid: 'g' + [...d.subarray(0, 26)].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join(''), token };
}
const SPECIES = { key: 'k1', name: 'Copiapoa cinerea' };
const SLUG = 'copiapoa-cinerea';
/** The species r161a 1 reads with no report: the fixture's Refusia testii, which no file posts on. */
const EMPTY = { slug: 'refusia-testii', name: 'Refusia testii' };
const report = (o: Record<string, unknown>) => ({ format: 1, draft: `d${[...crypto.getRandomValues(new Uint8Array(14))].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('')}`, kind: 'growing', basis: 'record', subject: 'plant', species: SPECIES, written: '2026-11-29', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 40 }, licence: 'CC-BY-4.0', words: 'Hardy here.', ...o }); // round 431: a report is posted with something said
/** The reports this file posted: its last test takes down these and no other's. Until round 417 it cleared the species, and with it
 * r163a 2's report, which then never reached the front page (four fresh starts of four with the two files side by side). */
const posted: string[] = [];
async function postAccepted(request: APIRequestContext, g: { gid: string; token: string }, name: string, r: Record<string, unknown>) {
  const p = await (await request.post('/api/growers/post', { data: { ...g, name, report: r } })).json();
  expect(p.rid, JSON.stringify(p)).toBeTruthy();
  if (p.state !== 'live') await request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', act: 'accept', rid: p.rid } });
  posted.push(p.rid);
  return p as { rid: string; key: string };
}
async function keyOf(request: APIRequestContext, slug: string, name: string) {
  const hits = (await (await request.get(`/api/search?q=${encodeURIComponent(name)}`)).json()) as Array<{ key: string; slug: string }>;
  return hits.find((h) => h.slug === slug)!.key;
}
/**
 * A read or an act this file depends on, answered. The e2e server keeps the site's limits, and a whole gate from one
 * address can spend the reference's 600 reads in its fixed ten-minute window: on merge5's gate (5 December) the species
 * read answered 429, `cards` was undefined, nothing was taken down, and the page, which reads the object directly, drew
 * a live report's chip on both tries (one window). The e2e servers now raise that limit (REFERENCE_PER_ADDRESS, r213e);
 * a refusal is still never read as an empty list: a 429 is waited out once if it asks for 30 s or less, and any other
 * refusal, or a longer wait, fails here by its status.
 */
async function answered(go: () => Promise<APIResponse>): Promise<APIResponse> {
  let r = await go();
  if (r.status() === 429) {
    const wait = Number(((await r.json().catch(() => ({}))) as { retryAfter?: number }).retryAfter ?? Infinity) + 1;
    if (wait <= 31) { test.setTimeout(test.info().timeout + (wait + 10) * 1000); await new Promise((done) => setTimeout(done, wait * 1000)); r = await go(); }
  }
  expect(r.ok(), `${r.url()} answered ${r.status()}`).toBe(true);
  return r;
}
/** The species with no live report, whatever ran before (each engine's run shares the one server): taken down at the desk. */
async function noReports(request: APIRequestContext, slug: string, name: string) {
  const key = await keyOf(request, slug, name);
  const r = (await (await answered(() => request.get(`/api/growers/species/${key}`))).json()) as { cards: Array<{ rid: string }> };
  for (const c of r.cards) await answered(() => request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', act: 'take-down', rid: c.rid, reason: 'not about this plant' } }));
}

test('r161a 1: no report: the head\'s words, no chip, and the notes row at the section\'s foot, on the device only', async ({ page, request }) => {
  // Read on a species no file posts on: taking Copiapoa cinerea's reports down here took r149b's (posted there in the same
  // minutes) away from it, and its posts landed after this take-down and drew the chip (5 December, the posting specs run
  // once each, both failing every time). Refusia testii is the fixture's fifth species, which nothing posts on; it is still
  // taken down first, should one appear. Copiapoa humilis is cleared for r161a 3's relatives' pointer, as before.
  await noReports(request, EMPTY.slug, EMPTY.name);
  await noReports(request, 'copiapoa-humilis', 'Copiapoa humilis');
  const html = await (await request.get(`/species/${EMPTY.slug}`)).text();
  expect(html).toContain('Written by people who grow this plant.');
  expect(html).not.toContain('id="growers-chip"');
  await page.goto(`/species/${EMPTY.slug}`); await ready(page);
  await expect(page.locator('#growers-chip')).toHaveCount(0);
  const notes = page.locator('#your-notes');
  await expect(notes).toContainText('Your own notes');
  await expect(notes).toContainText('only you see these, on this device');
  expect(await notes.evaluate((n) => n.compareDocumentPosition(document.getElementById('s-growers')!) & Node.DOCUMENT_POSITION_PRECEDING)).toBeTruthy();
  await notes.getByRole('button', { name: 'Write a note' }).click();
  await page.locator('#my-notes').fill('R161 a private note');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(notes).toContainText('R161 a private note');
  expect(await (await request.get(`/species/${EMPTY.slug}`)).text()).not.toContain('R161 a private note');
});

test('r161a 2: three live reports: the chip, Cultivation\'s pointer, and three tiles set beside the habitat with no line drawn between', async ({ page, request }) => {
  test.setTimeout(200_000); // two widths, each up to the page cache's minute
  const [g1, g2, g3] = [await grower(), await grower(), await grower()];
  await postAccepted(request, g1, 'Sample Grower One', report({ watered: { medianDays: 12, gaps: 6 }, cold: { cameThrough: { lowC: 2 } } }));
  await postAccepted(request, g2, 'Sample Grower Two', report({ setting: 'windowsill', watered: { medianDays: 20, gaps: 4 }, cold: { cameThrough: { lowC: 5 } } }));
  await postAccepted(request, g3, 'Sample Grower Three', report({ setting: 'windowsill' }));
  // Another engine's run or a parallel test may post on the same species: the count is the server's, three or more.
  const key = await keyOf(request, SLUG, SPECIES.name);
  const count = async () => ((await (await request.get(`/api/growers/species/${key}`)).json()) as { cards: unknown[] }).cards.length;
  let n = await count();
  expect(n).toBeGreaterThanOrEqual(3);
  for (const w of [1280, 390]) {
    await page.setViewportSize({ width: w, height: 900 });
    // The page and the count read again together until they agree: a parallel test posting on the same species between
    // the two once left the page one behind (5 shown, 6 counted; the whole Chromium run of 4 December).
    // A copy in the page cache may live out its minute by design: a render that read the object before an accept and stored
    // its copy after the accept dropped the page left it three behind for 20 s and more (the posting specs once each,
    // 5 December). So the wait is the copy's minute and more.
    await expect(async () => {
      n = await count();
      await page.goto(`/species/${SLUG}`); await ready(page);
      const chip = page.locator('#growers-chip');
      await expect(chip).toBeVisible();
      await expect(chip).toHaveText(w > 700 ? `${n} growers' guides ›` : `${n} guides ›`, { useInnerText: true, timeout: 3000 }); // the words shown at that width
    }).toPass({ timeout: 75_000, intervals: [1000, 5000] });
    await expect(page.locator('#growers-chip')).toHaveAttribute('href', '#s-growers');
  }
  await expect(page.locator('#cultivation-growers')).toContainText(`${n} growers' guides on what they do`);
  const tiles = page.locator('#growers-tiles');
  await expect(tiles.locator('.hab')).toHaveText([/^Habitat: \d+\smm of rain a year; fog and dew are not measured$/, /^Habitat: record low 4\.0\s°C in \d+ years$/]);
  await expect(page.locator('#growers-tally')).toHaveText(new RegExp(`^${n} growers' guides(, \\d+ of (a plant that died|plants that died|a batch that died|batches that died)( and \\d+ of (a batch|batches) that died)?)?, from \\d+ growers$`)); // round 424: the one line of counts
  await expect(page.locator('#growers-beside')).toHaveText(new RegExp(`^Counts of what growers posted, each shown only where two growers or more recorded it, set beside the habitat's figures\\. Neither changes the other\\. The habitat's figures: [^.]+ · read 20 September 2026\\.$`)); // round 311: the species page's own sources and the day read (the fixture's)
  await expect(page.locator('#s-growers')).not.toContainText(/\b(so|therefore|should|needs)\b/);
  // Round 462 (the reviewer's reply 156): the first open, each other one closed line, on a phone as on a wider screen.
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(page.locator('.growers .rc:visible')).toHaveCount(1);
  await expect(page.locator('.growers details.gmore > summary')).toHaveCount(Math.min(n, 4) - 1);
});

test('r161a 3: a relative\'s reports are pointed to, never shown or counted here; the list holds them by genus', async ({ page, request }) => {
  test.setTimeout(120_000);
  // A report clears its own species' page from the Worker's 60 s page cache, not every relative's: the pointer can be a
  // minute behind, so the page is read again until it shows.
  const rel = page.locator('#growers-relatives');
  await expect(async () => { await page.goto('/species/copiapoa-humilis'); await ready(page); await expect(rel).toBeVisible({ timeout: 2000 }); }).toPass({ timeout: 90_000, intervals: [5000] });
  await expect(rel).toContainText(/No guide to this species yet\. \d+ guides? to other Copiapoa, each on its own species' page\./);
  await expect(rel.getByRole('link', { name: 'See them ›' })).toHaveAttribute('href', '/guides?genus=Copiapoa');
  await expect(page.locator('#growers-tiles, #growers-chip')).toHaveCount(0);
  await expect(page.locator('#s-growers')).not.toContainText('Sample Grower');
  await rel.getByRole('link', { name: 'See them ›' }).click();
  await expect(page.locator('h1')).toContainText("Growers' guides: Copiapoa");
  await expect(page.locator('main')).toContainText('Sample Grower One');
  for (const rid of posted) await answered(() => request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', act: 'take-down', rid, reason: 'not about this plant' } }));
});
