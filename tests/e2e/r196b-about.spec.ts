/**
 * Round 196 (docs/REVIEW-ROUND-196.md; the review hand-off's round 72, /about; the owner's decisions of 4 December 2026).
 * Proves, on the test corpus (five species; its one door family is Cactaceae, two species):
 *
 * 1. /about names the owner "JF", prints hello@cultifolio.com as a mail link, and says how many pages have no habitat
 *    climate as /api/coverage counts them, which equal /api/counts; /about/posting prints the same address.
 * 2. /about/how's coverage table is /api/coverage's, and a family's row equals its family page's counts; the family page
 *    links the coverage where some of its species have no climate.
 * 3. /about/corrections and /about/how say whether the editor's desk is open as /api/growers/open answers.
 * 4. The Questions page: eight to ten questions, each answered in two sentences said word for word on the page it links.
 *
 * On 737fa36: 1 FAILED ("Made by Jonathan"; no address; no #coverage-now); 2 FAILED (no /api/coverage, no table); 3 FAILED
 * ("Once the editor's desk is open", whatever the flag); 4 FAILED (/about/questions a 404).
 */
import { test, expect, type Page } from '@playwright/test';
import { QUESTIONS } from '../../src/routes/about/questions/questions';

test.use({ locale: 'en-GB' });
async function ready(p: Page) { await p.locator('html[data-ready]').waitFor({ state: 'attached' }); }
const n = (x: number) => x.toLocaleString('en-GB');
type Cover = { species: number; ok: number; none: number; refused: number; pending: number; okNoLow: number | null };

test('r196b 1: JF, the address, and the pages with no climate as the reference counts them @phone', async ({ page, request }) => {
  const cov = (await (await request.get('/api/coverage')).json()) as { all: Cover; families: Array<Cover & { family: string }> };
  const counts = await (await request.get('/api/counts')).json();
  expect([cov.all.species, cov.all.ok]).toEqual([counts.species, counts.withClimate]);
  expect(cov.all.ok + cov.all.none + cov.all.refused + cov.all.pending).toBe(cov.all.species);
  await page.goto('/about'); await ready(page);
  await expect(page.locator('#who + p.owner')).toContainText('Made by JF, who grows');
  await expect(page.locator('main')).not.toContainText('Jonathan');
  const mail = page.locator('#contact-mail');
  await expect(mail).toHaveText('hello@cultifolio.com');
  await expect(mail).toHaveAttribute('href', 'mailto:hello@cultifolio.com');
  const a = cov.all;
  await expect(page.locator('#coverage-now')).toContainText(`Of the reference's ${n(a.species)} species pages, ${n(a.species - a.ok)} have no habitat climate. For ${n(a.none)},`);
  await expect(page.locator('#coverage-now')).toContainText(a.okNoLow === null ? 'is not counted in this build' : `Of the ${n(a.ok)} with a climate, ${n(a.okNoLow)} have no cold figures`);
  await expect(page.locator('#will-not-list li')).toHaveCount(7);
  await expect(page.locator('#pays + p')).toHaveText('The owner pays the running costs. There is no advertising and nothing is sold.');
  await page.goto('/about/posting'); await ready(page);
  await expect(page.locator('#posting-contact a[href="mailto:hello@cultifolio.com"]')).toHaveText('hello@cultifolio.com');
});

test('r196b 2: the coverage table is the reference\'s, a family\'s row its page\'s', async ({ page, request }) => {
  const cov = (await (await request.get('/api/coverage')).json()) as { all: Cover; families: Array<Cover & { family: string; slug: string }> };
  await page.goto('/about/how'); await ready(page);
  const rows = page.locator('#coverage-table tbody tr');
  await expect(rows).toHaveCount(cov.families.length + 1);
  const cacti = cov.families.find((f) => f.family === 'Cactaceae')!;
  expect(cacti.species).toBe(2);
  await expect(rows.first().locator('th')).toHaveText('Cactaceae (Cacti)');
  await expect(rows.first().locator('td').first()).toHaveText(n(cacti.species));
  await expect(rows.last().locator('td').first()).toHaveText(n(cov.all.species));
  await page.goto(`/family/${cacti.slug}`); await ready(page);
  await expect(page.locator('.ehead .sub')).toContainText(`${n(cacti.species)} species in`);
  await expect(page.locator('.ehead .sub')).toContainText(`${n(cacti.ok)} with a habitat climate`);
  if (cacti.ok < cacti.species) await expect(page.locator('#family-coverage')).toHaveAttribute('href', '/about/how#coverage');
  else await expect(page.locator('#family-coverage')).toHaveCount(0);
});

test('r196b 3: the desk said as the flag answers', async ({ page, request }) => {
  const open = ((await (await request.get('/api/growers/open')).json()) as { open: boolean }).open;
  const words = open ? 'The editor\'s desk is open now' : 'The editor\'s desk is not open now';
  await page.goto('/about/corrections'); await ready(page);
  await expect(page.locator('#desk-open')).toContainText(words);
  await expect(page.locator('main')).not.toContainText('Once the editor\'s desk is open');
  await page.goto('/about/how'); await ready(page);
  await expect(page.locator('#from-growers + p.sum')).toContainText(words);
});

test('r196b 4: the Questions page, each answer said on the page it links', async ({ page }) => {
  await page.goto('/about/questions'); await ready(page);
  await expect(page.locator('#questions dt')).toHaveCount(QUESTIONS.length);
  expect(QUESTIONS.length).toBeGreaterThanOrEqual(8);
  expect(QUESTIONS.length).toBeLessThanOrEqual(10);
  await expect(page.locator('nav.aboutnav a[aria-current="page"]')).toHaveText('Questions');
  const ROUTE: Record<string, string> = { 'src/routes/about/+page.svelte': '/about', 'src/routes/about/how/+page.svelte': '/about/how', 'src/routes/about/posting/+page.svelte': '/about/posting' };
  const text: Record<string, string> = {};
  for (const q of QUESTIONS) {
    await expect(page.locator(`#${q.id} + dd a`)).toHaveAttribute('href', q.href);
    const path = ROUTE[q.at];
    if (!(path in text)) {
      const p = await page.context().newPage();
      await p.goto(path); await ready(p);
      text[path] = (await p.locator('main').evaluate((m) => m.textContent ?? '')).replace(/\s+/g, ' ');
      await p.close();
    }
    for (const s of q.a) expect(text[path], `${q.id}: ${s}`).toContain(s.replace(/\.$/, '').replace(/\s+/g, ' ')); // folded as the page's text is (the no-break space of round 246)
  }
});
