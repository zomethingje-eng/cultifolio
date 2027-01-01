/**
 * Round 173 (the review hand-off's round 64; docs/REVIEW-ROUND-173.md): the first reports are true, in the browser.
 *
 * - Nothing is sent before a post: choosing a name and reaching the preview, then the species page, asks the server for
 *   nothing of the grower's (no request to /api/growers but whether posting is open); after the post, the species page
 *   asks for the grower's own (it has one there to show).
 * - The setting along the space's path: a plant on a bench in a greenhouse reads "Greenhouse"; one with no space asks, and
 *   Preview says so until it is chosen.
 * - A batch with nothing up has no growing report: the form says so, and Preview stops.
 * - "Change it" loads what was posted (the words, the photograph kept), and a change that keeps the photograph sends none
 *   and says so; "Remove it" posts the report without one.
 *
 * r173b 1 and 4 post to the server every engine's run shares, so they run in Chromium alone; 2 and 3 in every engine.
 *
 * On fb53d01: FAILED (the key and a request to /api/growers/mine before any post; the bench read "Outdoors" and no space
 * "Indoors"; the batch's form offered "40 alive"; a change opened an empty form and posted without the photograph).
 */
import { test, expect, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { chromiumOnly } from './helpers/engines';
import { openFold } from './helpers/growers-page';

const POSTS_WHY = "it posts to the growers' server, which every engine's run shares, so the reports are posted in one engine";

test.use({ serviceWorkers: 'block' });

async function open(page: Page) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
}
const acc = (id: string, o: Record<string, unknown>) => Object.entries({ acc: `2026-${id.slice(-4).padStart(4, '0')}`, taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', ...o }).map(([f, v]) => ['accession', id, f, v] as Row);
async function jpeg(p: Page): Promise<Buffer> {
  const b64 = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 640; c.height = 480; const g = c.getContext('2d')!; g.fillStyle = '#284'; g.fillRect(0, 0, 640, 480); return c.toDataURL('image/jpeg', 0.85).split(',')[1]; });
  return Buffer.from(b64, 'base64');
}
async function toPreview(page: Page, name: string) {
  await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
  await page.getByRole('radio', { name: 'Northern' }).click().catch(() => { /* the hemisphere is known from a space's position */ });
  await page.locator('#r-preview').click();
  // The name sheet opens where this device has no name yet, the preview where it has one: wait for whichever comes.
  await expect(page.locator('#g-name, #report-preview').first()).toBeVisible();
  if (await page.locator('#g-name').isVisible()) { await page.locator('#g-name').fill(name); await page.locator('#g-name-go').click(); }
  await expect(page.locator('#report-preview')).toBeVisible();
}

test('r173b 1: nothing of the grower\'s is sent before the first post', chromiumOnly(POSTS_WHY), async ({ page }) => {
  await open(page);
  await inject(page, [['location', 'gh', 'name', 'Greenhouse'], ['location', 'gh', 'type', 'greenhouse'], ...acc('n1', { locationId: 'gh', acquired: '2024-04-01' })], Date.now() - 86_400_000, 'r173bbbbbbbbb001');
  const asked: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/api/growers/') && !r.url().includes('/api/growers/open')) asked.push(`${r.method()} ${new URL(r.url()).pathname} ${r.postData() ?? ''}`); });
  await page.goto('/plants/n1/report'); await ready(page);
  await page.locator('#r-words').fill('Mineral mix, full sun, dry winters.');
  await toPreview(page, 'Quiet Grower');
  expect(await page.evaluate(() => document.documentElement.innerText)).not.toMatch(/\bd[a-z0-9]{20,}\b/); // no draft id drawn
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.waitForLoadState('networkidle');
  expect(asked).toEqual([]);
  await page.goto('/plants/n1/report'); await ready(page);
  await page.locator('#r-words').fill('Mineral mix, full sun, dry winters.');
  await toPreview(page, 'Quiet Grower');
  const sent = page.waitForRequest((r) => r.url().endsWith('/api/growers/post'));
  await page.locator('#r-post').click();
  const body = (await sent).postDataJSON() as { report: { draft: string } };
  expect(body.report.draft).toMatch(/^d[abcdefghjkmnpqrstvwxyz23456789]{20}$/);
  expect(body.report.draft).not.toContain('n1');
  await expect(page.locator('#report-posted')).toContainText('Posted.');
  const mine = page.waitForRequest((r) => r.url().endsWith('/api/growers/mine'));
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await mine; // now there is one of theirs to show
});

test('r173b 2: the setting is read along the space\'s path, and asked where the record cannot say', async ({ page }) => {
  await open(page);
  await inject(page, [
    ['location', 'gh2', 'name', 'Greenhouse'], ['location', 'gh2', 'type', 'greenhouse'],
    ['location', 'b2', 'name', 'Bench'], ['location', 'b2', 'type', 'bench'], ['location', 'b2', 'parentId', 'gh2'],
    ...acc('s1', { locationId: 'b2' }), ...acc('s2', {})
  ], Date.now() - 86_400_000, 'r173bbbbbbbbb002');
  await page.goto('/plants/s1/report'); await ready(page);
  await expect(page.locator('#r-setting option:checked')).toHaveText('Greenhouse');
  await page.goto('/plants/s2/report'); await ready(page);
  await expect(page.locator('#r-setting option:checked')).toHaveText('Choose…');
  await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
  await page.getByRole('radio', { name: 'Northern' }).click();
  await page.locator('#r-preview').click();
  await expect(page.locator('#r-msg')).toContainText('Say where it grows');
  await page.locator('#r-setting').selectOption('windowsill');
  await page.locator('#r-words').fill('Kept dry in winter.'); // round 406: this record holds nothing to say, and an empty report is refused
  await page.locator('#r-preview').click();
  await expect(page.locator('#r-msg')).toHaveCount(0);
});

test('r173b 3: a batch with nothing up has no growing report', async ({ page }) => {
  await open(page);
  await inject(page, [['sowing', 'z1', 'no', 'S2026-009'], ['sowing', 'z1', 'taxonName', 'Copiapoa cinerea'], ['sowing', 'z1', 'method', 'seed'], ['sowing', 'z1', 'sown', '2026-10-01'], ['sowing', 'z1', 'count', 40], ['sowing', 'z1', 'status', 'active']], Date.now() - 86_400_000, 'r173bbbbbbbbb003');
  await page.goto('/propagation/z1/report'); await ready(page);
  await expect(page.locator('#r-nothing-up')).toHaveCount(0); // round 458: said once it is said to be growing, which nothing says beforehand
  await expect(page.locator('button[data-chip=count]')).toHaveCount(0); // no count to put in; "how many" leads to where to log it
  await page.locator('#r-setting').selectOption('windowsill');
  await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
  await page.getByRole('radio', { name: 'Northern' }).click();
  await expect(page.locator('#r-nothing-up')).toContainText('Nothing in this batch is logged as up yet');
  await page.locator('#r-preview').click();
  await expect(page.locator('#r-msg')).toContainText('Nothing in this batch is logged as up yet');
});

test('r173b 4: "Change it" loads what was posted; the photograph is kept, then removed', chromiumOnly(POSTS_WHY), async ({ page }) => {
  await open(page);
  await inject(page, [['location', 'gh4', 'name', 'Greenhouse'], ['location', 'gh4', 'type', 'greenhouse'], ...acc('c1', { locationId: 'gh4', acquired: '2023-05-10' })], Date.now() - 86_400_000, 'r173bbbbbbbbb004');
  await page.goto('/plants/c1'); await ready(page);
  await page.locator('#acc-photo-file').setInputFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: await jpeg(page) });
  await expect(page.locator('.phgrid .ph')).toHaveCount(1);
  await page.goto('/plants/c1/report'); await ready(page);
  await openFold(page);
  await page.locator('.pchoice').first().click();
  await page.locator('#r-caption').fill('In its second summer');
  await page.locator('#r-words').fill('First text: pumice and a deep pot.');
  await toPreview(page, 'Changing Grower');
  await page.locator('#r-post').click();
  await expect(page.locator('#report-posted')).toContainText('Posted.');

  await page.goto('/plants/c1/report'); await ready(page);
  await expect(page.locator('#r-changing')).toContainText('You are changing the guide posted on');
  await expect(page.locator('#r-words')).toHaveValue('First text: pumice and a deep pot.');
  await expect(page.locator('#r-photo-was').getByRole('button', { name: 'Keep the one posted' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#r-caption')).toHaveValue('In its second summer');
  await page.locator('#r-words').fill('Second text: the photograph kept.');
  await toPreview(page, 'Changing Grower');
  let sent = page.waitForRequest((r) => r.url().endsWith('/api/growers/post'));
  await page.locator('#r-post').click();
  let body = (await sent).postDataJSON() as { photo?: string; keepPhoto?: boolean; report: { photo?: { caption?: string } } };
  expect(body.photo).toBeUndefined();
  expect(body.keepPhoto).toBe(true);
  expect(body.report.photo?.caption).toBe('In its second summer');
  await expect(page.locator('#report-posted')).toContainText('Posted.');

  await page.goto('/plants/c1/report'); await ready(page);
  await page.locator('#r-photo-was').getByRole('button', { name: 'Remove it' }).click();
  await toPreview(page, 'Changing Grower');
  sent = page.waitForRequest((r) => r.url().endsWith('/api/growers/post'));
  await page.locator('#r-post').click();
  body = (await sent).postDataJSON() as typeof body;
  expect(body.photo).toBeUndefined();
  expect(body.keepPhoto).toBeUndefined();
  expect(body.report.photo).toBeUndefined();
  await expect(page.locator('#report-posted')).toContainText('Posted.');
});
