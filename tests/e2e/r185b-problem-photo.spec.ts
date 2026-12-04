/**
 * r185b: a problem with a photograph reaches the editor's desk with the photograph's source and id (round 185; track B's
 * request from round 176, the hand list), on the running Worker.
 *
 * 1. On a species page, "A photograph" lists the page's photographs; the one picked is sent with the problem, and the
 *    desk's list holds its source and id, one the page's own data holds. The desk's page names the source, links the
 *    photograph's page at its source worked out by rule, and gives the hand list's line to finish.
 * 2. The endpoint refuses a pair that does not hold, and keeps none with another part.
 *
 * On 91563a7 + e231f7e: 1 FAILED (no list of photographs on the form; the desk's problem had no photograph); 2 FAILED (a
 * photograph's pair of any form was taken and dropped).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';
import { E2E_EDITOR } from './helpers/editor';

test.use({ serviceWorkers: 'block' });
type DeskProblem = { slug: string; part: string; what: string; photo?: { src: string; id: string } };
const deskList = async (request: import('@playwright/test').APIRequestContext) =>
  ((await (await request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'list' } })).json()) as { problems: DeskProblem[] }).problems;

test('r185b 1: "A photograph" names which one, and the desk has its source and id', async ({ page, request }) => {
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  await page.locator('#problem-open').click();
  await expect(page.locator('#problem-photo')).toHaveCount(0); // asked only for a photograph
  await page.locator('label:has(#problem-part-photograph)').click();
  const sel = page.locator('#problem-photo');
  await expect(sel.locator('option').first()).toHaveText('Not one in particular');
  expect(await sel.locator('option').count()).toBeGreaterThan(1);
  await sel.selectOption({ index: 1 });
  await expect(page.locator('.whichph img.phthumb')).toHaveCount(1);
  const what = `Not this plant, sent ${Date.now()}.`;
  await page.locator('#problem-what').fill(what);
  await page.locator('#problem-send').click();
  await expect(page.locator('#problem-sent')).toContainText('Sent to the editor');
  const p = (await deskList(request)).find((x) => x.what === what)!;
  expect(p).toMatchObject({ slug: 'copiapoa-cinerea', part: 'photograph' });
  expect(p.photo?.src).toMatch(/^(inat|gbif|commons)$/);
  const dossier = (await (await request.get('/api/dossier/5384013')).json()) as { photos: Array<{ src: string; id: string }> };
  expect(dossier.photos.some((x) => x.src === p.photo!.src && x.id === p.photo!.id)).toBe(true); // one the page holds
  await page.goto('/desk'); await ready(page);
  await page.locator('#desk-pass').fill(E2E_EDITOR);
  await page.getByRole('button', { name: 'Open the desk' }).click();
  await page.locator('#desk-tab-problems').click();
  const card = page.locator('article.deskcard', { hasText: what });
  await expect(card).toContainText('The photograph, as the page listed it:');
  await expect(card).toContainText(p.photo!.id);
  await expect(card.locator('a[href^="https://"]').filter({ hasText: 'its page at the source' })).toHaveCount(1);
  await expect(card.locator('code.handline')).toContainText(`"do":"not shown","page":"copiapoa-cinerea"`);
});

test('r185b 2: the endpoint refuses a pair that does not hold, and keeps none with another part', async ({ request }) => {
  const bad = await request.post('/api/problem', { data: { slug: 'copiapoa-cinerea', part: 'photograph', what: 'x', photo: { src: 'inat', id: 'not-a-number' } } });
  expect(bad.status()).toBe(400);
  expect(((await bad.json()) as { field?: string }).field).toBe('photo');
  const what = `The map, sent ${Date.now()}.`;
  expect((await request.post('/api/problem', { data: { slug: 'copiapoa-cinerea', part: 'map', what, photo: { src: 'inat', id: '123' } } })).status()).toBe(200);
  const p = (await deskList(request)).find((x) => x.what === what)!;
  expect(p.photo).toBeUndefined();
});
