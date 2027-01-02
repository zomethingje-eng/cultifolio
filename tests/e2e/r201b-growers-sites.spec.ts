/**
 * r201b: "Where growers write about this species" on the running Worker (round 201; the review hand-off's 81).
 *
 * 1. Welwitschia mirabilis, native to Namibia and with no habitat climate on its page, links a search of PlantZAfrica for
 *    its name, labelled as a search and by who writes it, under Cultivation and outside From growers, with the line saying
 *    what it has not checked; it links no orchid, bulb or carnivore site.
 * 2. A cactus (Copiapoa cinerea) has no such line: no site in the table covers cacti yet, and none of the others is linked.
 *
 * On 8ad255b + d13bcc2: 1 FAILED (no line, no link); 2 passed (it guards the rule's other side).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

test('r201b 1: a southern African plant with no habitat climate links a search of PlantZAfrica, under Cultivation', async ({ page }) => {
  await page.goto('/species/welwitschia-mirabilis'); await ready(page);
  const line = page.locator('#s-act-growing #where-growers-write');
  await expect(line).toBeVisible();
  await expect(line).toContainText('Where growers write about this species:');
  await expect(line).toContainText('What they show is theirs, and this page takes nothing from the searches' /* round 468's words: some of these sites have published guides */);
  const a = line.locator('a[data-site]');
  await expect(a).toHaveCount(1);
  await expect(a).toHaveText(/^search PlantZAfrica/);
  expect(await a.getAttribute('href')).toBe('https://pza.sanbi.org/search?s=Welwitschia+mirabilis');
  await expect(page.locator('a[data-site="aos"], a[data-site="icps"], a[data-site="pbs"], a[data-site="tso"]')).toHaveCount(0);
  await expect(page.locator('#where-growers-write')).toHaveCount(1); // one line, and none inside From growers
  await expect(line.locator('a.help')).toHaveAttribute('href', '/about/how#where-growers-write');
});

test('r201b 2: a cactus has no line: no site in the table covers cacti yet', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await expect(page.locator('#s-cultivation')).toBeVisible();
  await expect(page.locator('#where-growers-write')).toHaveCount(0);
  await expect(page.locator('a[data-site]')).toHaveCount(0);
});
