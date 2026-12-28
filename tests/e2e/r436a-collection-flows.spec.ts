/**
 * Round 436, part A (three outside reviews of 28 December 2026), on the served pages. Proves:
 *
 * 1. A line whose name alone is a plant's here stands beside that plant and is asked about; until it is answered nothing
 *    says "Nothing new to add", other lines go in without it, and the receipt still names it. Each answer does as it says.
 * 2. Under an offer to fill a plant, the review does not end on "Nothing is left to add", and the offer names the plant.
 * 3. A measurement half typed is there after a look at Settings by the form's own link, in the unit it was typed in, and
 *    is stored as that.
 * 4. A form opened with only the name from its link is left with no question; anything the reader changes asks.
 * 5. A batch of spores has no words of pollination or seed treatment, and with no count says so and not 0.
 * 6. Today's total is My plants', with a hemisphere said and without; the line that asks for one says for how many.
 * 7. Growers offers the plants held longest first.
 * 8. The photo round says how many plants held under six months its count leaves out.
 * 9. A page the browser kept whole and shows again on Back reads the units as they are now.
 *
 * On b40a0736: all nine FAILED: 1 "Nothing new to add"; 2 "Nothing is left to add" under the offer; 3 the form was closed
 * and empty; 4 "What you typed here will be lost"; 5 "own pollination" and 0; 6 "2 spaces to look at"; 7 by number;
 * 8 nothing said; 9 the old unit until a reload.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject, type Row } from './helpers/inject';
import { writeWait } from './helpers/pace';

test.use({ locale: 'en-GB', serviceWorkers: 'block' });
const DAY = 86_400_000;
const ago = (n: number) => { const d = new Date(Date.now() - n * DAY); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const plant = (id: string, acc: string, more: Record<string, unknown> = {}): Row[] => Object.entries({ acc, taxonName: 'Refusia testii', status: 'growing', nameKind: 'species', ...more }).map(([f, v]) => ['accession', id, f, v] as Row);
const space = (id: string, name: string, more: Record<string, unknown> = {}): Row[] => Object.entries({ name, type: 'bench', sort: 1, ...more }).map(([f, v]) => ['location', id, f, v] as Row);
async function seed(page: Page, rows: Row[], writer: string) {
  await page.goto('/plants'); await ready(page);
  await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
  await inject(page, rows, Date.now() - 60 * DAY, writer);
}
async function sheet(page: Page, text: string) {
  await page.goto('/plants/import'); await ready(page);
  await page.click('#imp-mode-csv');
  await page.locator('#imp-file').setInputFiles({ name: 'plants.csv', mimeType: 'text/csv', buffer: Buffer.from(text) });
  await page.click('#imp-check');
  await expect(page.locator('#imp-review-h')).toBeFocused({ timeout: 30_000 });
}
async function add(page: Page, words: string) {
  await expect(page.locator('#imp-add')).toHaveText(words);
  await expect(page.locator('#imp-add')).toHaveAttribute('aria-disabled', 'false', { timeout: 30_000 });
  await page.click('#imp-add');
  await expect(page.locator('#imp-done-h')).toBeFocused({ timeout: writeWait(30_000, 300) });
}
const asked = (page: Page) => { const said: string[] = []; page.on('dialog', (d) => { said.push(d.message()); void d.accept(); }); return said; };

test('r436a 1: the same name only is asked about, beside the plant here @phone', async ({ page }, info) => {
  test.setTimeout(150_000);
  if (info.project.name.includes('phone')) await page.setViewportSize({ width: 390, height: 844 });
  await sheet(page, 'Name\nAloe vera\n');
  await add(page, 'Add 1 plant');
  await sheet(page, 'Name,Space,Source,Notes\nAloe vera,Quartz Tray,Ochre Club,Seedling in second batch\n');
  const row = page.locator('.rvrow[data-line="2"]'), sum = page.locator('#imp-summary');
  await expect(sum).toContainText('No new plants to add yet: one line needs your answer below.');
  await expect(page.locator('main')).not.toContainText('Nothing new to add');
  await expect(page.locator('#imp-add')).toHaveCount(0);
  await expect(row).toContainText('Same name only: no date or source in common.');
  const cells = async (k: string) => (await row.getByRole('row', { name: new RegExp(`^${k}`) }).getByRole('cell').allInnerTexts()).map((x) => x.trim());
  expect(await cells('Number')).toEqual([expect.stringMatching(/^\d{4}-0001$/), '–']);
  expect(await cells('Source')).toEqual(['–', 'Ochre Club']);
  expect(await cells('Space')).toEqual(['–', 'Quartz Tray (new)']);
  expect(await cells('Note')).toEqual(['–', 'Seedling in second batch']);
  await row.getByRole('button', { name: 'Same plant' }).click();
  await expect(row).toContainText('left out');
  await expect(page.locator('#imp-add')).toHaveCount(0);
  await expect(page.locator('#imp-maybe')).toContainText('is answered: the same plant');
  await row.getByRole('button', { name: 'Another plant' }).click();
  await expect(page.locator('#imp-add')).toHaveText('Add 1 plant and 1 space');
  await expect(row).toContainText('from Ochre Club');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  // With another line beside it: that one goes in, and the receipt still names this one.
  await sheet(page, 'Name,Source\nAloe vera,Ochre Club\nCopiapoa cinerea,Mesa\n');
  await expect(sum).toContainText('One line needs your answer below');
  await add(page, 'Add 1 plant');
  await expect(page.locator('#imp-done-h')).toHaveText('The import is not finished');
  await expect(page.locator('#imp-undecided')).toContainText('One line is not added');
  await expect(page.locator('.rvrow')).toHaveCount(1);
  await row.getByRole('button', { name: 'Another plant' }).click();
  await expect(page.locator('#imp-undecided')).toHaveCount(0);
  await add(page, 'Add 1 plant');
  await expect(page.locator('#imp-done-h')).toHaveText('The import is done');
  await expect(page.locator('#imp-undo-what')).toContainText('2 plants in all');
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('.rows > *')).toHaveCount(3);
});

test('r436a 2: an offer to fill is not followed by "Nothing is left to add"', async ({ page }) => {
  test.setTimeout(120_000);
  const SHEET = 'Name,Space\nAloe vera,Blue Bench\n';
  await sheet(page, SHEET);
  await page.locator('#imp-make-places').uncheck();
  await add(page, 'Add 1 plant');
  await sheet(page, SHEET);
  await expect(page.locator('#imp-fill')).toContainText(/Fill the empty fields of \d{4}-0001 from this sheet: the space on 1 plant/);
  await expect(page.locator('.rvrow.none')).toHaveText('No new plant in this sheet: every line is a plant you have. What the sheet can still give them is above.');
  await expect(page.locator('main')).not.toContainText('Nothing is left to add');
});

test('r436a 3: a measurement half typed is there after Settings, in its own unit @phone', async ({ page }) => {
  await seed(page, [...plant('m1', '2026-0301')], 'aaaa436a30000000');
  await page.goto('/plants/2026-0301'); await ready(page);
  await page.click('#measure-it');
  const form = page.locator('form.evform'), box = form.locator('.measures input').first();
  await expect(form.locator('#ev-units')).toContainText('Lengths in millimetres');
  await box.fill('25');
  await page.locator('#ev-date').fill(ago(3));
  await page.locator('#ev-note').fill('beside the new one');
  await form.locator('#ev-units a').click();
  await expect(page).toHaveURL(/\/settings#units$/);
  await page.getByRole('radio', { name: 'Inches', exact: true }).or(page.getByRole('button', { name: 'Inches', exact: true })).first().click();
  await page.goBack();
  await expect(page).toHaveURL(/\/plants\/2026-0301$/);
  await expect(box).toHaveValue('25');
  await expect(page.locator('#ev-date')).toHaveValue(ago(3));
  await expect(page.locator('#ev-note')).toHaveValue('beside the new one');
  await expect(form.locator('.measures .lab').first()).toContainText('(mm)');
  await expect(form.locator('#ev-units')).toContainText('What you typed is in millimetres and will be recorded as millimetres.');
  await page.click('#ev-save');
  await expect(form).toHaveCount(0);
  const stored = await page.evaluate(async () => {
    const d = await new Promise<IDBDatabase>((res) => { const r = indexedDB.open('cultifolio'); r.onsuccess = () => res(r.result); });
    const all = await new Promise<Array<{ kind: string; field: string; value: unknown }>>((res) => { const r = d.transaction('changes').objectStore('changes').getAll(); r.onsuccess = () => res(r.result); });
    d.close();
    return all.filter((c) => c.kind === 'event' && c.field === 'measures').map((c) => Object.values(c.value as Record<string, number>));
  });
  expect(stored).toEqual([[25]]);
  // Emptied, the form is in the unit Settings says.
  await page.reload(); await ready(page);
  await page.getByRole('button', { name: 'Record…' }).click();
  await page.locator('#ev-kinds').getByText('Measured', { exact: true }).click();
  await expect(form.locator('.measures .lab').first()).toContainText('(in)');
  await expect(box).toHaveValue('');
});

for (const [n, path, field, value] of [['a batch', '/propagation/new', '#s-treat', 'soaked'], ['a plant', '/plants/new', '#main textarea', 'a note']] as const) {
  test(`r436a 4: ${n} with only the name from its link is left with no question`, async ({ page }) => {
    const said = asked(page);
    await page.goto(`${path}?species=Copiapoa%20cinerea&key=2735933`); await ready(page);
    await expect(page.locator('.picker input').first()).toHaveValue('Copiapoa cinerea');
    await expect(page.locator('form button[type=submit]').first()).toBeEnabled({ timeout: 20_000 });
    await page.locator('header a[href="/"]').first().click();
    await expect(page).toHaveURL(/\/$/);
    expect(said).toEqual([]);
    await page.goto(`${path}?species=Copiapoa%20cinerea&key=2735933`); await ready(page);
    await expect(page.locator('form button[type=submit]').first()).toBeEnabled({ timeout: 20_000 });
    if (n === 'a plant') await page.locator('details').evaluateAll((ds) => ds.forEach((d) => ((d as HTMLDetailsElement).open = true)));
    await page.locator(field).first().fill(value);
    await page.locator('header a[href="/"]').first().click();
    await expect.poll(() => said.length).toBe(1);
    expect(said[0]).toMatch(/^Leave this page\? What you typed .*will be lost\.$/);
  });
}

test('r436a 5: a batch of spores has its own words, and no 0 before a count @phone', async ({ page }) => {
  // The method chosen by hand: one the address gives follows the name's own sheet (round 432), which can answer mid-test.
  await page.goto('/propagation/new?species=Copiapoa%20cinerea&key=2735933'); await ready(page);
  await expect(page.locator('form button[type=submit]').first()).toBeEnabled({ timeout: 20_000 });
  await page.locator('#s-method').selectOption('spore');
  const holders = () => page.locator('form input').evaluateAll((xs) => xs.map((x) => (x as HTMLInputElement).placeholder).join(' | '));
  expect(await holders()).not.toMatch(/pollinat|GA3|scarif|smoke/i);
  await page.locator('#s-count').fill('3');
  await page.getByRole('button', { name: /^Start batch/ }).click();
  await expect(page).toHaveURL(/propagation\/(?!new)/, { timeout: 20_000 });
  const up = page.locator('.cards .card', { hasText: 'Young plants up' });
  await expect(up).toContainText('3 pots · no count of young plants');
  await expect(up).not.toContainText(/\b0\b/);
  await page.locator('#g-n').fill('0');
  await page.locator('#g-n').press('Enter');
  await expect(up).toContainText('from 3 pots');
  await expect(up.locator('.val')).toHaveText('0'); // counted, and none was up
});

test("r436a 6: Today's total is My plants', with a hemisphere and without @phone", async ({ page }) => {
  await seed(page, [
    ...space('t1', 'Bench one', { waterDays: 7 }), ...space('t2', 'Bench two', { waterDays: 7, sort: 2 }),
    ...plant('u1', '2026-0601', { taxonName: 'Copiapoa cinerea', taxonKey: 2735933, locationId: 't1', acquired: '2024-01-01' }),
    ...plant('u2', '2026-0602', { taxonName: 'Unsheeted plantus', locationId: 't1', acquired: '2024-01-01' }),
    ...plant('u3', '2026-0603', { taxonName: 'Unsheeted plantus', locationId: 't2', acquired: '2024-01-01' })
  ], 'aaaa436a60000000');
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('#look-today')).toContainText('3 to look at today');
  await page.goto('/today'); await ready(page);
  const count = page.locator('#today-count');
  await expect(count).toContainText('3 plants to look at in 2 spaces', { timeout: 20_000 });
  await expect(page.locator('#rest-ask')).toContainText("For one of the 3: say which hemisphere you grow in to see it grouped by its habitat's season.");
  for (const side of ['north', 'south']) {
    if (side === 'south') { await page.evaluate(() => localStorage.setItem('cultifolio.hemisphere', 's')); await page.reload(); await ready(page); } else await page.getByRole('button', { name: `I grow in the ${side}` }).first().click();
    await expect(page.locator('#rest-ask')).toHaveCount(0);
    await expect(count).toContainText('3 plants to look at in 2 spaces', { timeout: 20_000 });
  }
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('#look-today')).toContainText('3 to look at today');
});

test('r436a 7: Growers offers the plants held longest first', async ({ page }) => {
  await seed(page, [...plant('g1', '2026-0701', { acquired: '2026-05-01' }), ...plant('g2', '2026-0702'), ...plant('g3', '2026-0703', { acquired: '2015' }), ...plant('g4', '2026-0704', { acquired: '2020-02-02' })], 'aaaa436a70000000');
  await page.goto('/growers'); await ready(page);
  await expect(page.locator('#growers-mine .accno')).toHaveText(['2026-0703', '2026-0704', '2026-0701', '2026-0702'], { timeout: 20_000 });
});

test('r436a 8: the photo round says what its count leaves out', async ({ page }) => {
  await seed(page, [...space('ph', 'Bench P'), ...plant('h1', '2026-0801', { locationId: 'ph', acquired: '2024-01-01' }), ...plant('h2', '2026-0802', { locationId: 'ph', acquired: ago(20) }), ...plant('h3', '2026-0803', { locationId: 'ph', acquired: ago(40) })], 'aaaa436a80000000');
  await page.goto('/plants/round?space=ph'); await ready(page);
  await expect(page.locator('#round-start')).toContainText('3 growing plants here, 1 with no photograph in the last twelve months. 2 plants held under six months are left out of that count.');
});

/** As the browser shows a page it kept whole: Playwright's own browsers keep none, so the event it sends is sent here. */
const shownAgain = (page: Page) => page.evaluate(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
test('r436a 9: a page shown again whole reads the units as they are now, and a figure typed stays in its own @phone', async ({ page, context }) => {
  await seed(page, plant('b1', '2026-0901'), 'aaaa436a90000000');
  await page.goto('/species/copiapoa-cinerea'); await ready(page);
  const main = page.locator('main'), n = async (re: RegExp) => ((await main.innerText()).match(re) ?? []).length;
  const c = await n(/°C/g);
  expect(c).toBeGreaterThan(5);
  const own = await context.newPage();
  await own.goto('/plants/2026-0901'); await ready(own);
  await own.getByRole('button', { name: 'Record…' }).click();
  await own.locator('#ev-kinds').getByText('Cold night', { exact: false }).first().click();
  await own.locator('#ev-low').fill('2');
  const set = await context.newPage();
  await set.goto('/settings'); await ready(set);
  await set.getByText('°F and inches', { exact: true }).click();
  await set.close();
  await shownAgain(page);
  await expect.poll(() => n(/°F/g)).toBeGreaterThan(5);
  expect(await n(/°C/g)).toBeLessThan(c / 2);
  await expect(main).toContainText(/\d in\b/); // the year's rain
  await shownAgain(own);
  await expect(own.locator('.coldrow')).toContainText('Lowest at the plant (°C)');
  await expect(own.locator('#ev-low')).toHaveValue('2');
  await own.locator('#ev-low').fill('');
  await expect(own.locator('.coldrow')).toContainText('Lowest at the plant (°F)');
});
