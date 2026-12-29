/**
 * Round 438: Growers' lists stand as high in the stand-in faces as in the site's own, so nothing under them moves when the italic
 * face comes after the first drawing. The stand-in italic sits a little apart from the site's on the line, and an italic name
 * made its line higher by it: on a phone in WebKit three reports lost 1.5 px each and a plant's line gained 1, 3.5 px in all. An
 * italic name there no longer takes a part in its line's height.
 *
 * Each row's words take two lines on a phone in either face, well clear of the edge.
 *
 * The rows are given to the page as its data, not posted: the growers' server is shared by every engine's run.
 *
 * On 5be58d02: FAILED in WebKit, desktop and phone (the rows' heights differ).
 */
import { test, expect, type BrowserContext } from '@playwright/test';
import { stringify, unflatten } from 'devalue';
import { ready } from './helpers/smoke';
import { webFaces } from './helpers/faces';

test.use({ serviceWorkers: 'block' });
const NAMES = ['Hesperocyparis lusitanica', 'Echeveria agavoides', 'Haworthiopsis attenuata'];

/** The heights of the rows and of the names in them, on a page of its own: with the site's faces, or with none served. */
async function heights(context: BrowserContext, faces: boolean): Promise<number[]> {
  const page = await context.newPage();
  if (!faces) await page.route(/\.woff2/, (r) => r.abort());
  await page.route(/\/growers\/__data\.json/, async (route) => {
    const got = await route.fetch(), body = await got.json();
    const node = body.nodes.find((n: { data?: unknown } | null) => n?.data && 'latestRows' in (unflatten(n.data as never) as object));
    const data = unflatten(node.data) as Record<string, unknown>;
    data.reports = 3;
    data.latestRows = NAMES.map((species, i) => ({ rid: `r${i}`, species, common: 'Mexican cypress, cedar of Goa', tag: 'Growing report', grower: 'Sample Grower', where: 'outdoors, 3 years', day: '28 December 2026', opening: '' }));
    data.plants = { all: 3, rows: NAMES.map((name, i) => ({ key: `k${i}`, name, common: 'Mexican cypress, cedar of Goa', n: 1 })) };
    node.data = JSON.parse(stringify(data));
    await route.fulfill({ response: got, json: body });
  });
  await page.goto('/about'); await ready(page);
  await page.evaluate(() => { const a = document.createElement('a'); a.href = '/growers'; a.textContent = 'to Growers'; a.id = 'go'; const m = document.querySelector('main')!; m.insertBefore(a, m.firstChild); });
  await page.locator('#go').click();
  await expect(page.locator('#growers-latest-rows li')).toHaveCount(3);
  await expect(page.locator('#growers-plants li')).toHaveCount(3);
  if (faces) await webFaces(page);
  const h = await page.evaluate(() => [...document.querySelectorAll('#growers-latest-rows .rtop, #growers-plants .nm, #growers-latest-rows li, #growers-plants li')].map((e) => Math.round(e.getBoundingClientRect().height * 10) / 10));
  await page.close();
  return h;
}

test('r438c: a list of reports is as high before the italic face as with it @phone', async ({ context }) => {
  expect(await heights(context, false)).toEqual(await heights(context, true));
});
