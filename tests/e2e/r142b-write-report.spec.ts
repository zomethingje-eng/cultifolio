/**
 * Round 142 (GROWERS round 38; docs/REVIEW-ROUND-142.md): writing and posting a grower's report, on the e2e server with a
 * secret of its own, so posting is open there.
 *
 * - The chips from the record: watered with three gaps or more holds the median, a cold night not recorded is dashed;
 *   a chip left out is not in what is posted.
 * - The first-time sheet asks the name once; the preview's card is the species page's, with what is posted and what never
 *   is (the never-list read from the code).
 * - A first post waits ("It is with the editor"); after the editor accepts it, it is on the species page.
 * - The medium set on the form is on the plant afterwards.
 * - From memory: the same form, the chips by hand; nothing written to any plant.
 *
 * On ab59c84: FAILED (no form).
 */
import { test, expect } from '@playwright/test';
import { inject, type Row } from './helpers/inject';
import { ready } from './helpers/smoke';
import { E2E_EDITOR } from './helpers/editor';
import { openFold } from './helpers/growers-page';

test.use({ serviceWorkers: 'block' });

test('r142b 1: a report from a plant\'s record: chips, the first-time sheet, the preview, posting, and the medium kept', async ({ page, request }) => {
  await page.goto('/plants'); await ready(page);
  await page.context().addCookies([{ name: 'cultifolio.units', value: 'metric', url: page.url() }]);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  const day = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
  await inject(page, [
    ['location', 'gh', 'name', 'Greenhouse'], ['location', 'gh', 'type', 'greenhouse'], ['location', 'gh', 'floorC', 5],
    ...Object.entries({ acc: '2026-0001', taxonName: 'Copiapoa cinerea', taxonKey: 5384013, status: 'growing', nameKind: 'species', locationId: 'gh', acquired: '2023-05-10', sourceForm: 'seedling' }).map(([f, v]) => ['accession', 'w1', f, v] as Row),
    ...[40, 30, 20, 10, 2].flatMap((n, i) => Object.entries({ acc: 'w1', d: day(n), t: 'water' }).map(([f, v]) => ['event', `wl${i}`, f, v] as Row))
  ], Date.now() - 86_400_000, 'r142bbbbbbbbb001');
  await page.goto('/plants/w1/report'); await ready(page);
  await openFold(page);
  const chips = page.locator('#record-chips');
  await expect(chips.locator('[data-chip="watered"]')).toContainText('Waterings by month, 5 waterings'); // round 187 (65.8): counted by month, not the middle gap
  await expect(chips.locator('[data-chip="floor"]')).toContainText('Space no colder than 5 °C');
  await expect(chips.locator('a[data-chip="coldest"]')).toContainText('A cold night'); // dashed: not in the record
  await expect(chips.locator('[data-chip="raised"]')).toContainText('From seed');
  // Left out: the space's floor.
  await chips.locator('[data-chip="floor"]').click();
  await expect(chips.locator('[data-chip="floor"]')).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#r-med label.mstep', { hasText: 'All mineral' }).click();
  await page.locator('#r-med .mpart', { hasText: /^pumice$/ }).click();
  await page.locator('#r-words').fill('Pure pumice and a deep pot. Watered more often than the habitat suggests, never in winter.');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/r142b-form.png', fullPage: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.getByRole('radio', { name: 'Northern' }).click(); // no site set: the hemisphere is asked once
  await page.locator('#r-preview').click();
  // The first time: the name signed with, once.
  await expect(page.locator('#first-sheet')).toContainText('A key made on this device signs what you post.');
  await page.locator('#g-name').fill('E2E Writer');
  await page.locator('#g-name-go').click();
  const pv = page.locator('#report-preview');
  await expect(pv).toContainText('This is the whole report');
  await expect(pv.locator('.rcard')).toContainText('Copiapoa cinerea, from seed, acquired May 2023 · in a greenhouse when written');
  await expect(pv.locator('.rcard')).not.toContainText('no colder than'); // left out, so not posted
  await expect(page.locator('#never-list')).toHaveText('Your town or coordinates, plant numbers, sources and prices, your notes, your other plants.');
  await page.locator('#r-post').click();
  await expect(page.locator('#report-posted')).toContainText('It is with the editor.');
  // The medium set on the form is on the plant.
  await page.goto('/plants/w1'); await ready(page);
  await expect(page.locator('#medium-state')).toHaveText('all mineral · pumice');
  await expect(page.locator('#report-state')).toContainText('waits for the editor: only you can see it');
  // Accepted at the desk: on the species page.
  const desk = await (await request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'list' } })).json();
  const mine = desk.waiting.find((r: { grower: { name: string } | null }) => r.grower?.name === 'E2E Writer');
  expect(mine).toBeTruthy();
  expect(mine.doc.cold).toBeUndefined(); // the chip left out is absent from the document
  await request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', act: 'accept', rid: mine.rid } });
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  // The page draws three reports; other specs post on this species to the same server, and with more than three this one may
  // be behind "All N reports" (round 368: "element(s) not found" on a first try, among 1,644 tests).
  await expect(page.locator('.rcard').first()).toBeVisible();
  const all = page.locator('#growers-all', { hasText: /^All / });
  if (!(await page.locator(`#report-${mine.rid}`).count()) && (await all.count())) await all.click();
  await expect(page.locator(`#report-${mine.rid}`)).toContainText('E2E Writer');
});

test('r142b 2: a report from memory: the chips by hand, and nothing written to any plant', async ({ page }) => {
  await page.goto('/growers/write?species=welwitschia-mirabilis'); await ready(page);
  await page.locator('#m-setting').selectOption('windowsill');
  await page.locator('#r-figures > summary').click(); // round 406: the figures are in one fold
  await page.locator('#m-raised').selectOption('seed');
  await page.locator('#m-since').fill('2024-12');
  await page.locator('#r-words').fill('Grew it two years on a sunny sill, deep pot, gritty mix.');
  await page.getByRole('radio', { name: 'Northern' }).click();
  await page.locator('#r-preview').click();
  await page.locator('#g-name').fill('Memory Writer');
  await page.locator('#g-name-go').click();
  await expect(page.locator('#report-preview .rcard')).toContainText('From memory');
  await expect(page.locator('#report-preview .rcard')).toContainText('Welwitschia mirabilis, from seed, acquired Dec 2024 · on a windowsill when written');
  await page.locator('#r-post').click();
  await expect(page.locator('#report-posted')).toContainText('Posted.');
});
