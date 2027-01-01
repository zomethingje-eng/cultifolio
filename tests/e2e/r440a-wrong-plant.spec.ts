/**
 * Round 440 (Design's reply 36): under a photograph's credit in the sheet, "Is this the wrong plant? Tell us" opens the
 * page's own form for a problem with that photograph picked, so a reader who knows the plant can say so where they see it.
 *
 * 1. The link is on the screen with the photograph and as high as the site's other targets; pressed, the sheet closes, the form is on the
 *    screen with "A photograph" and the very photograph chosen, and what is sent reaches the desk with its source and id.
 * 2. A second photograph told of after the first is the one picked.
 * 3. While the editor's desk is closed the link is not there, as the form is not.
 *
 * On 0d69d1cc: 1 and 2 FAILED (no such link); 3 held.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { E2E_EDITOR } from './helpers/editor';
import { servePhotos } from './r62w-shapes';

test.use({ serviceWorkers: 'block' });
const PAGE = '/species/welwitschia-mirabilis';
const sheet = (p: Page) => p.locator('dialog[open]:has(#photo-sheet-h)');
/** A photograph's own part of its address ("…/inat/1234/medium.jpg"): the sheet, the form and the desk each show it in their own size. */
const idOf = (src: string | null) => /\/(?:photos|inat)\/(\d+)\//.exec(src ?? '')?.[1] ?? 'none';
type DeskProblem = { slug: string; part: string; what: string; photo?: { src: string; id: string } };

test('r440a 1: the link opens the form with this photograph picked, and the desk has it @phone', async ({ page, request }, info) => {
  await servePhotos(page); await page.goto(PAGE); await ready(page);
  await page.locator('.hero a.phlink').click();
  const s = sheet(page), link = s.locator('#photo-tell');
  await expect(link).toHaveText('Is this the wrong plant? Tell us');
  await s.locator('.panel').evaluate((e) => Promise.all(e.getAnimations().map((a) => a.finished)));
  await expect(link).toBeInViewport({ ratio: 0.99 });
  expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(page.viewportSize()!.width < 700 ? 43.5 : 35.5); // the site's own target: 44 px under a finger, 36 under a mouse
  await s.getByRole('button', { name: 'Next' }).click();
  await expect(s.locator('[role=status]')).toHaveText('Photograph 2 of 12');
  const id = idOf(await s.locator('.pic img').getAttribute('src'));
  expect(id).toMatch(/^\d+$/);
  await link.click();
  await expect(s).toHaveCount(0);
  const form = page.locator('#page-problem form');
  await expect(form).toBeInViewport();
  await expect(page.locator('#problem-part-photograph')).toBeChecked();
  expect(idOf(await page.locator('.whichph img.phthumb').getAttribute('src'))).toBe(id); // the photograph itself; that its number is the sheet's is r442c 5's
  expect(new URL(page.url()).pathname).toBe(PAGE);
  if (info.project.name !== 'chromium') return; // one server for every engine's run: one engine sends
  const what = `Another plant, sent ${Date.now()}.`;
  await page.locator('#problem-what').fill(what);
  await page.locator('#problem-send').click();
  await expect(page.locator('#problem-sent')).toContainText('Sent to the editor');
  const list = ((await (await request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'list' } })).json()) as { problems: DeskProblem[] }).problems;
  const got = list.find((x) => x.what === what)!;
  expect(got).toMatchObject({ slug: 'welwitschia-mirabilis', part: 'photograph', photo: { src: 'inat', id } });
});

test('r440a 2: another photograph told of after the first is the one picked', async ({ page }) => {
  await servePhotos(page); await page.goto(PAGE); await ready(page);
  const seen = new Set<string>();
  for (const n of [0, 2]) {
    await page.locator('.hero a.phlink').click();
    for (let i = 0; i < n; i++) await sheet(page).getByRole('button', { name: 'Next' }).click();
    const id = idOf(await sheet(page).locator('.pic img').getAttribute('src'));
    await sheet(page).locator('#photo-tell').click();
    const toldAt = await page.evaluate(() => performance.now());
    await expect(sheet(page)).toHaveCount(0);
    // As in r442c 5: the closed sheet steps back in the history and then to the form, whose title takes the focus last; a photograph
    // opened before that step lands is closed by it (round 460, GitHub's WebKit, both tries).
    await expect(page.locator('#problem-h')).toBeFocused();
    await expect.poll(async () => idOf(await page.locator('.whichph img.phthumb').getAttribute('src'))).toBe(id);
    seen.add(id);
    // And the form's last look at where its title stands, 800 ms after, which moves the page.
    await page.waitForFunction((t) => performance.now() > t + 1000, toldAt);
    await page.evaluate(() => { (document.activeElement as HTMLElement | null)?.blur(); scrollTo(0, 0); });
  }
  expect(seen.size).toBe(2);
});

test('r440a 3: no link while the desk is closed', async ({ page }) => {
  await page.route('**/api/growers/open', (r) => r.fulfill({ json: { open: false } }));
  await servePhotos(page); await page.goto(PAGE); await ready(page);
  await page.locator('.hero a.phlink').click();
  await expect(sheet(page).locator('a.src')).toBeVisible();
  await expect(sheet(page).locator('#photo-tell')).toHaveCount(0);
});
