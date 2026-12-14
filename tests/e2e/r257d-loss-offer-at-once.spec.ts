/**
 * Round 257 (r189b 4's second sighting, round 257's gate b; the first was round 243's gate c): the species page's "Write a
 * report" box offers a dead plant its loss report as soon as the collection is open, whatever the page's chunks loaded
 * on demand are doing. The offer waited on ./moments, loaded on demand for one four-line function, and under the gate's
 * load WebKit drew no offer within 10 s while the box said "You have no plant of it in your record" (rule 2). Here the
 * script holding ./moments is held 20 s: the offer must come within 5 s of the click. On 0606252e (FromGrowers
 * importing ./moments on demand): FAILED in chromium (no #write-gone within 5 s); WebKit and Firefox passed there, the
 * chunk having come before the hold.
 */
import { test, expect } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { allowWrites } from './helpers/pace';

const DAY = 86_400_000;
const plant = (id: string, o: Record<string, unknown>): Row[] => Object.entries({ taxonName: 'Copiapoa cinerea', status: 'growing', nameKind: 'species', ...o }).map(([f, v]) => ['accession', id, f, v] as Row);

test('r257d: the loss offer is drawn without the chunks loaded on demand', async ({ page }) => {
  test.setTimeout(90_000);
  allowWrites(30_000);
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  const death: Row[] = Object.entries({ acc: 'dk7', d: '2026-11-03', t: 'death', cause: 'Rot' }).map(([f, v]) => ['event', 'dk7d', f, v] as Row);
  await inject(page, [...plant('dk7', { acc: '2024-0777', acquired: '2024-01-05', status: 'dead', deacc: 'died', deaccOn: '2026-11-03' }), ...death], Date.now() - 60 * DAY, 'r257ddddddddd001');
  // The script that holds ./moments (known by its key, 'cultifolio.lastRestore') is held 20 s, as WebKit's load held it.
  await page.route(/\/_app\/immutable\/.*\.js(\?|$)/, async (r) => {
    const res = await r.fetch().catch(() => null);
    if (!res) return r.abort().catch(() => {});
    const body = await res.body();
    if (body.includes('cultifolio.lastRestore')) await new Promise((x) => setTimeout(x, 20_000));
    await r.fulfill({ response: res, body }).catch(() => {});
  });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.locator('#write-report').click();
  await expect(page.locator('#write-gone')).toContainText('Your 2024-0777 died on 2026-11-03. Write up what happened?', { timeout: 5_000 });
  await expect(page.locator('#write-ask')).not.toContainText('no plant of it');
  // Round 265: the facts' "Your plants" row stays when the record is read, and says it; it was removed for a reader with the
  // plant about 2.5 s after load, everything below moved up 62 px, and the click above met the section in WebKit (1 in 10).
  await expect(page.locator('#your-plants-row dd')).toContainText('One in your record');
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});
