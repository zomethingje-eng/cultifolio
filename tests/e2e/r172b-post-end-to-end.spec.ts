/**
 * Round 172 (the review hand-off's round 63; docs/REVIEW-ROUND-172.md): a report can be posted from end to end.
 *
 * - @files, on the second server, whose corpus is read through its lookup files as the live site's is, with the build's
 *   own headers (its content policy, `connect-src 'self'`): "Write from memory" opens and posts; a plant's report with a
 *   photograph chosen reaches the preview and is posted with it, and the page's console holds no refusal by the policy.
 * - On the fixture server: a full load of a plant's report page asks the server nothing for that address once the
 *   worker is in place, and offline it opens; after posting, a full load of the species page shows the author's waiting
 *   report ("Only you can see this.").
 *
 * On fb53d01: 1 FAILED (/guides/write?species= a 404 on a corpus read through its files); 2 FAILED (the photograph
 * "could not be made ready": the policy refused the fetch of its object URL); 3 FAILED (the report page's address asked
 * of the server, and offline "No connection"); 4 FAILED (on a full load the card was not there).
 */
import { test, expect, type Browser, type Page } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { openFold } from './helpers/growers-page';
import { cuttableNetwork, type Cut } from './helpers/cut';
import { controlledBy } from './helpers/controlled';
import { chromiumOnly } from './helpers/engines';

const POSTS_WHY = "it posts to the growers' server, which every engine's run shares, so the reports are posted in one engine";

async function jpeg(p: Page): Promise<Buffer> {
  const b64 = await p.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 640; c.height = 480;
    const g = c.getContext('2d')!; g.fillStyle = '#2a6'; g.fillRect(0, 0, 640, 480);
    return c.toDataURL('image/jpeg', 0.85).split(',')[1];
  });
  return Buffer.from(b64, 'base64');
}
const policyRefusals = (page: Page) => {
  const said: string[] = [];
  page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) said.push(m.text()); });
  return said;
};

const H1 = 'Write a guide'; // round 458

test.describe('on a corpus read through its files', () => {
  test.use({ serviceWorkers: 'block' });

  test('r172b 1: "Write from memory" opens for a species and posts @files', async ({ page }) => {
    const refused = policyRefusals(page);
    const res = await page.goto('/guides/write?species=welwitschia-mirabilis'); await ready(page);
    expect(res!.status()).toBe(200);
    await page.locator('#m-setting').selectOption('windowsill');
    await page.locator('#r-figures > summary').click(); // round 406: the figures are in one fold
    await page.locator('#m-raised').selectOption('seed');
    await page.locator('#m-since').fill('2024-12');
    await page.locator('#r-words').fill('Two years on a sunny sill, deep pot, gritty mix.');
    await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
    await page.getByRole('radio', { name: 'Northern' }).click();
    await page.locator('#r-preview').click();
    await page.locator('#g-name').fill('Files Writer');
    await page.locator('#g-name-go').click();
    await expect(page.locator('#report-preview .rcard')).toContainText('Welwitschia mirabilis');
    await page.locator('#r-post').click();
    await expect(page.locator('#report-posted')).toContainText('Posted.');
    expect(refused).toEqual([]);
  });

  test('r172b 2: a plant\'s report with a photograph chosen reaches the preview and is posted with it @files', async ({ page }) => {
    const refused = policyRefusals(page);
    await page.goto('/plants'); await ready(page);
    await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
    await inject(page, Object.entries({ acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', acquired: '2023-05-10' }).map(([f, v]) => ['accession', 'f1', f, v] as Row), Date.now() - 86_400_000, 'r172bbbbbbbbb001');
    await page.goto('/plants/f1'); await ready(page);
    await page.locator('#acc-photo-file').setInputFiles({ name: 'a.jpg', mimeType: 'image/jpeg', buffer: await jpeg(page) });
    await expect(page.locator('.phgrid .ph')).toHaveCount(1);
    await page.goto('/plants/f1/report'); await ready(page);
    await openFold(page);
    await page.locator('.pchoice').first().click();
    await page.locator('#r-words').fill('Pumice, a deep pot, watered weekly in summer.');
    await page.locator('#r-setting').selectOption('windowsill'); // a plant with no space: the form asks (round 173)
    await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
    await page.getByRole('radio', { name: 'Northern' }).click();
    await page.locator('#r-preview').click();
    await page.locator('#g-name').fill('Photo Writer');
    await page.locator('#g-name-go').click();
    await expect(page.locator('#r-msg')).toHaveCount(0); // not "could not be made ready"
    await expect(page.locator('#report-preview')).toBeVisible();
    const sent = page.waitForRequest((r) => r.url().endsWith('/api/growers/post') && r.method() === 'POST');
    await page.locator('#r-post').click();
    const body = (await sent).postDataJSON() as { photo?: string; report: { photo?: { month: string } } };
    expect(body.report.photo?.month).toMatch(/^\d{4}-\d\d$/);
    expect((body.photo ?? '').length).toBeGreaterThan(1000); // the photograph itself, drawn again on the device
    await expect(page.locator('#report-posted')).toContainText('It is with the editor.');
    expect(refused).toEqual([]);
  });
});

test.describe('the report pages from the device', () => {
  let net: Cut;
  test.beforeEach(async ({ baseURL }) => { net = await cuttableNetwork(baseURL!); });
  test.afterEach(async () => { await net.close(); });
  async function fresh(browser: Browser) {
    const ctx = await browser.newContext({ baseURL: net.origin, locale: 'en-GB' });
    return { ctx, page: await ctx.newPage() };
  }

  test('r172b 3: a full load of a plant\'s report page asks the server nothing for it, and offline it opens', async ({ browser }) => {
    const { ctx, page } = await fresh(browser);
    await page.goto('/plants'); await ready(page);
    await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
    await inject(page, Object.entries({ acc: '2026-0001', taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species' }).map(([f, v]) => ['accession', 'rp1', f, v] as Row), Date.now() - 86_400_000, 'r172bbbbbbbbb003');
    await controlledBy(page);
    await expect.poll(() => page.evaluate(async () => { for (const k of await caches.keys()) if (await (await caches.open(k)).match('/plants')) return true; return false; }), { timeout: 30_000 }).toBe(true);
    const before = net.seen.length;
    await page.goto('/plants/rp1/report'); await ready(page);
    await expect(page.locator('h1')).toHaveText(H1);
    expect(net.seen.slice(before).filter((u) => u.startsWith('/plants/rp1'))).toEqual([]);
    net.cut();
    await page.goto('/plants/rp1/report'); await ready(page);
    await expect(page.locator('h1')).toHaveText(H1);
    await ctx.close();
  });
});

test('r172b 4: after posting, a full load of the species page shows the author\'s waiting report', chromiumOnly(POSTS_WHY), async ({ page }) => {
  await page.goto('/guides/write?species=copiapoa-humilis'); await ready(page);
  await page.locator('#m-setting').selectOption('greenhouse');
  await page.locator('#r-figures > summary').click(); // round 406: the figures are in one fold
  await page.locator('#m-raised').selectOption('seed');
  await page.locator('#m-since').fill('2023-12');
  await page.locator('#r-words').fill('Three years in a cold greenhouse, mineral mix, dry in winter.');
  await page.locator('#r-now-alive').check(); // round 458: nothing stands chosen
  await page.getByRole('radio', { name: 'Southern' }).click();
  await page.locator('#r-preview').click();
  await page.locator('#g-name').fill('Waiting Writer');
  await page.locator('#g-name-go').click();
  await page.locator('#r-post').click();
  await expect(page.locator('#report-posted')).toContainText('It is with the editor.');
  await page.goto('/species/copiapoa-humilis'); await ready(page); // a full load, not a link inside the app
  await expect(page.locator('.ownnote').filter({ hasText: 'Only you can see this.' })).toBeVisible({ timeout: 15_000 });
});
