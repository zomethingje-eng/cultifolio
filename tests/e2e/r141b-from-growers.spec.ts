/**
 * Round 141 (GROWERS rounds 36 and 37; docs/REVIEW-ROUND-141.md): "From growers" on a species page in its three states ("Growers' guides" since round 458),
 * a report's page, a grower's page and the lists, on the running Worker with growers posted and accepted through the API.
 *
 * - Nothing yet: one slim card, no tiles, no list.
 * - One or two live reports: the sentence ("Counts across growers appear here from the third grower", round 411), the cards, the
 *   guide's card and "How this works".
 * - Three or more: the tiles, each saying how many reports it counts; the cards newest first.
 * - A report's page: the words in full, the credit "© name, CC BY 4.0"; a withdrawn report's address says withdrawn.
 * - A grower's page: the five counts, "0 of 3" never blank; no rank.
 * - The section is in the HTML the server sends (a request without script holds it).
 *
 * On ab59c84: FAILED (no section, no pages).
 *
 * Round 213: the engines take turns on the species (see the lock below). On caa347b, across four engines at once: r141b 2
 * FAILED once in WebKit (its report taken down by another engine's r141b 1).
 */
import { test, expect, type APIRequestContext } from '@playwright/test';
import { webcrypto } from 'node:crypto';
import { newVaultKey } from '../../src/lib/sync/crypto';
import { ready } from './helpers/smoke';
import { E2E_EDITOR } from './helpers/editor';
import { exclusive, type Held } from './helpers/exclusive';
import { join } from 'node:path';

test.use({ serviceWorkers: 'block' });
test.describe.configure({ mode: 'serial' });
/**
 * Round 213: the file walks Welwitschia mirabilis through its states (no report, one, three) with exact counts, posting
 * and taking down on the one server every engine's run shares. Run in every engine side by side, the engines took each
 * other's reports down (5 December: r141b 2's report page gone in WebKit while another engine's r141b 1 cleared the
 * species). No other file makes a report on this species live (r142b and r172b post first reports, which wait), so the
 * engines take turns: the species' lock is taken before the first test and given back after the last
 * (tests/e2e/helpers/exclusive.ts). Every engine runs every test.
 */
let held: Held | undefined;
test.beforeAll(async ({}, info) => {
  // The wait is the hook's, not a test's: up to four other engines' turns (a turn has taken under 40 s; the stale time is
  // three minutes, longer than any turn seen).
  test.setTimeout(15 * 60_000);
  held = await exclusive('species-welwitschia', { dir: join(info.project.outputDir, '.locks'), owner: `${info.project.name} r141b`, waitMs: 14 * 60_000, staleMs: 3 * 60_000 });
});
test.afterAll(async () => { await held?.release(); });

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
async function grower() {
  const root = await webcrypto.subtle.importKey('raw', enc.encode(newVaultKey().replace(/-/g, '')), 'HKDF', false, ['deriveBits']);
  const token = hex(await webcrypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('cultifolio-grower-v1'), info: enc.encode('auth') }, root, 256));
  const d = new Uint8Array(await webcrypto.subtle.digest('SHA-256', enc.encode('grower-id:' + token)));
  return { gid: 'g' + [...d.subarray(0, 26)].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join(''), token };
}
const SPECIES = { key: 'k1', name: 'Welwitschia mirabilis' };
const SLUG = 'welwitschia-mirabilis';
const report = (o: Record<string, unknown>) => ({ format: 1, draft: `d${[...crypto.getRandomValues(new Uint8Array(14))].map((b) => 'abcdefghjkmnpqrstvwxyz23456789'[b % 30]).join('')}`, kind: 'growing', basis: 'record', subject: 'plant', species: SPECIES, written: '2026-11-29', setting: 'greenhouse', hemisphere: 'north', status: { state: 'alive', ageMonths: 40 }, licence: 'CC-BY-4.0', ...o });
async function postAccepted(request: APIRequestContext, g: { gid: string; token: string }, name: string, r: Record<string, unknown>) {
  const p = await (await request.post('/api/growers/post', { data: { ...g, name, report: r } })).json();
  expect(p.rid, JSON.stringify(p)).toBeTruthy();
  if (p.state !== 'live') await request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', act: 'accept', rid: p.rid } });
  return p as { rid: string; key: string };
}

/**
 * The species with no live report, whatever ran before: every engine's run of this file shares the one server, and an
 * earlier run's reports are still live there (the gate of rounds 141 to 146: r141b 1 passed in Chromium and failed in
 * WebKit and Firefox, which found Chromium's). Each is taken down at the desk, as the editor would.
 */
async function noReports(request: APIRequestContext) {
  const hits = (await (await request.get(`/api/search?q=${encodeURIComponent(SPECIES.name)}`)).json()) as Array<{ key: string; slug: string }>;
  const key = hits.find((h) => h.slug === SLUG)!.key;
  const r = (await (await request.get(`/api/growers/species/${key}`)).json()) as { cards: Array<{ rid: string }> };
  for (const c of r.cards ?? []) await request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', act: 'take-down', rid: c.rid, reason: 'not about this plant' } });
  expect(((await (await request.get(`/api/growers/species/${key}`)).json()) as { cards: unknown[] }).cards).toHaveLength(0);
}

test('r141b 1: no reports: one slim card, and the section is in the HTML the server sends', async ({ page, request }) => {
  await noReports(request);
  const html = await (await request.get(`/species/${SLUG}`)).text();
  expect(html).toContain('id="s-growers"');
  expect(html).toContain('No guides to this species yet.');
  await page.goto(`/species/${SLUG}`); await ready(page);
  await expect(page.locator('#growers-none')).toBeVisible();
  await expect(page.locator('#growers-tiles')).toHaveCount(0);
  await expect(page.locator('nav.tabs a[href="#s-growers"]')).toHaveText("Growers' guides");
  await page.locator('#s-growers').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'test-results/r141b-state1.png', fullPage: false });
});

test('r141b 2: one report: the sentence, the card, the guide and "How this works"; its page and its grower', async ({ page, request }) => {
  const g = await grower();
  const a = await postAccepted(request, g, 'Sample Grower One', report({ raised: 'seed', since: '2023-05', medium: { step: 'all', parts: ['pumice', 'grit'], pot: '12 cm deep' }, watered: { medianDays: 12, gaps: 6, dryMonths: [11, 12, 1, 2] }, cold: { cameThrough: { lowC: -3, roots: 'dry', outcome: 'unharmed' }, floorC: 2 }, words: 'A deep pot of pumice and grit. Kept bone dry from November to February, it took a night of minus three in the greenhouse without a mark. The habitat figures suggest more summer rain than I give; mine rot when the roots stay wet.' }));
  await page.goto(`/species/${SLUG}`); await ready(page);
  await expect(page.locator('#growers-count')).toContainText("1 grower's guide, from 1 grower.");
  await expect(page.locator('#growers-count')).toContainText('Counts across growers appear here from the third grower.');
  // Round 411: one account is said to be one; the card near the top says what the report does, in the server's page.
  await expect(page.locator('#growers-one')).toHaveText("One grower's account. Another may do otherwise.");
  await expect(page.locator('#growers-card')).toContainText("1 grower's guide.");
  await expect(page.locator('#growers-card .gthree li')).toHaveText(["“A deep pot of pumice and grit.” Sample Grower One, one grower's account · in a greenhouse, northern hemisphere · held 3 years · alive when written · from their log"]);
  expect(await (await request.get(`/species/${SLUG}`)).text()).toContain('“A deep pot of pumice and grit.”</b>');
  const card = page.locator(`#report-${a.rid}`);
  await expect(card).toContainText('Welwitschia mirabilis, in a greenhouse');
  await expect(card).toContainText('Alive when written');
  await expect(card).toContainText('from their log');
  await expect(card).toContainText('From seed · acquired May 2023'); // round 458: facts, not the title
  await expect(page.locator('#growers-guide')).toContainText('None covers this species.');
  await expect(page.locator('#growers-how')).toContainText('There are no comments');
  await page.locator('#s-growers').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'test-results/r141b-state2.png', fullPage: false });
  await card.getByRole('link', { name: 'Read the whole guide ›' }).click();
  await expect(page.locator('#report-credit')).toContainText('© Sample Grower One, CC BY 4.0');
  await expect(page.locator('#report-problem')).toBeVisible();
  await page.screenshot({ path: 'test-results/r141b-report.png', fullPage: true });
  await page.goto(`/growers/${g.gid}`); await ready(page);
  await expect(page.locator('#grower-counts')).toContainText('From their own logs1 of 1');
  await expect(page.getByText('The site does not rank growers or call anyone an expert.')).toBeVisible();
});

test('r141b 3: three or more: the tiles say what they count; a withdrawn address says withdrawn', async ({ page, request }) => {
  const g2 = await grower(), g3 = await grower();
  await postAccepted(request, g2, 'Sample Grower Two', report({ setting: 'windowsill', raised: 'bought', status: { state: 'alive', ageMonths: 132 }, watered: { medianDays: 20, gaps: 4 }, words: 'A bright sill.' })); // round 431: a report is posted with something said
  const loss = await postAccepted(request, g3, 'Sample Grower Three', report({ kind: 'loss', basis: 'memory', setting: 'windowsill', status: { state: 'lost', ageMonths: 14 }, cause: 'rot', words: 'Lost to rot in its first wet winter.' }));
  await page.goto(`/species/${SLUG}`); await ready(page);
  const tiles = page.locator('#growers-tiles');
  await expect(tiles).toContainText("3 growers' guides, 1 of a plant that died, from 3 growers");
  // Round 187 (65.9): Watered counts living plants, in waterings a year (every 12 and every 20 days: 30 and 18 a year).
  await expect(tiles).toContainText('Watered, living plants');
  // Round 411: the least and the most, and no middle; the reports stand before the counts.
  await expect(page.locator('#tile-watered')).toContainText('18 to 30 times a year');
  await expect(page.locator('#tile-watered')).toContainText('by 2 growers');
  await expect(page.locator('#growers-one')).toHaveCount(0);
  // Round 413: a tile needs two growers; one grower's coldest night stands in that grower's report.
  // Round 424: and is not drawn without them; the one loss is in the line of counts.
  await expect(page.locator('#tile-coldest, #tile-lost, #tile-medium')).toHaveCount(0);
  await expect(page.locator('#growers-tally')).toHaveText("3 growers' guides, 1 of a plant that died, from 3 growers");
  await expect(page.locator('#growers-card .gthree li .gwho')).toHaveText([/^Sample Grower (One|Two) · /, /^Sample Grower (One|Two) · /, /^Sample Grower Three · /]);
  expect(await page.locator('#growers-tiles').evaluate((t) => [...document.querySelectorAll('.growers .rc')].every((c) => !!(c.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING)))).toBe(true);
  await expect(tiles).toContainText('1 from memory'); // the loss, from memory, counted apart under the tiles that hold it
  // Round 462: the newest is the guide of a plant that died, so it is a closed line that says so and the next one stands open.
  const line = page.locator('.growers details.gmore', { has: page.locator(`#report-${loss.rid}`) });
  await expect(line.locator('summary')).toContainText('The plant died');
  await line.locator('summary').click();
  await expect(page.locator(`#report-${loss.rid}`)).toBeVisible();
  await expect(page.locator(`#report-${loss.rid}`)).toContainText('Welwitschia mirabilis, died after 1 year, on a windowsill') // round 458: a loss is in the heading;
  await page.locator('#growers-tiles').scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'test-results/r141b-state3.png', fullPage: false });
  // The loss withdrawn by its grower: its address says so.
  await request.post('/api/growers/withdraw', { data: { ...g3, rid: loss.rid } });
  await page.goto(`/guides/${loss.rid}`);
  await expect(page.locator('#report-gone')).toHaveText('This guide was withdrawn by the grower who wrote it.');
  await page.goto('/growers'); await ready(page);
  await expect(page.locator('.glist')).toContainText('Sample Grower Two');
});

test('r141b 4: the section with its reports: ids once, controls and images named, no heading level skipped', async ({ page }) => {
  await page.goto(`/species/${SLUG}`); await ready(page);
  const r = await page.evaluate(() => {
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    const twice = [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))];
    const sec = document.querySelector('#s-growers')!.closest('section')!;
    const unnamed = [...sec.querySelectorAll('button, a[href]')].filter((e) => !(e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || (e.textContent ?? '').trim())).map((e) => e.outerHTML.slice(0, 80));
    const bareImg = [...sec.querySelectorAll('img')].filter((e) => !e.hasAttribute('alt')).map((e) => e.outerHTML.slice(0, 80));
    const levels = [...document.querySelectorAll('main h1, main h2, main h3, main h4')].map((h) => Number(h.tagName.slice(1)));
    const skips = levels.map((l, i) => (i && l > levels[i - 1] + 1 ? `h${levels[i - 1]} to h${l}` : '')).filter(Boolean);
    return { twice, unnamed, bareImg, skips, bars: sec.querySelectorAll('.rcard .mbar').length };
  });
  // Round 458 (Design's reply 42): the mix is in words on a card, and no bar stands beside them to be read.
  expect(r).toEqual({ twice: [], unnamed: [], bareImg: [], skips: [], bars: 0 });
});
