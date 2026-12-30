/**
 * r446b (round 446; the reviewer, reading round 445 live): the line under the map of the spots gives the reason the climate rests on
 * only some of them in the words used at the top of the page. Rhipsalis baccifera (a real page kept in fixtures/dossiers/layout/)
 * crosses the equator; Copiapoa cinerea leaves nothing out.
 *
 * On 2bbfb3f0: the first FAILED ("the climate rests on the 749 placed to within 10 km").
 */
import { test, expect } from '@playwright/test';

test('r446b 1: across the equator, both lines name it @phone', async ({ page }) => {
  const said = 'the climate rests on 749: those placed to within 10\u00a0km, but for any across the equator or in cells with no land';
  await page.goto('/species/rhipsalis-baccifera');
  await expect(page.locator('#records-line')).toHaveText(`1,225 open records shown of 1,852 in range, one counted at each spot · ${said}`);
  await expect(page.locator('#how-we-know')).toContainText(`1,852 wild spots in Kew's native range; ${said}.`);
});
test('r446b 2: nothing left out, nothing said of it', async ({ page }) => {
  await page.goto('/species/copiapoa-cinerea');
  await expect(page.locator('#records-line')).toHaveText(/· the climate rests on the 352 placed to within 10\u00a0km$/);
});
