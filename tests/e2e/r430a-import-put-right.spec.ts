/**
 * r430a (round 430; an outside review of 27 December 2026): what an import does to the plants a grower already has.
 *
 * 1. A sheet of two like lines imported again: the new plant alone, or with the older plant's space filled, which is
 *    named and has its own tick; Undo then gives back exactly what was there: no space on the older plant, no space here.
 * 2. A run that only fills has an Undo, on My plants too; a field the grower changed since stays, and is named.
 * 3. A later watering in the sheet is said and offered, for plants with a number and without, one with none at all among
 *    them; it is written once, by a tick, and Undo takes it back.
 * 4. An import finished with nothing but dates says what it finished, not "0 plants added"; the note keeps each number
 *    whole and can be put away with plants still missing.
 * 5. The name boxes of the walk, a new batch and a plant's Edit say the words Add a plant says; a cutting from a mother
 *    whose name is matched is added with "Add".
 *
 * On b2741a37: each FAILED, at its first new thing: 1 the plant to be filled was not named ("the space on 1 plant"); 2 the
 * same, and no tick; 3 nothing was said of the later date; 4 a number stood on two lines at 390 px; 5 the walk's box said
 * "Genus species". What follows in each was read in that code; r430a's unit file holds the Undo that left the space.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject, type Row } from './helpers/inject';
import { allowWrites, writeWait } from './helpers/pace';
import { pressOnce, expectOneTap } from './helpers/disclosure';

test.use({ serviceWorkers: 'block' });

type Change = { t: string; kind: string; id: string; field: string; value: unknown };
/** The records as the log leaves them: the last value of every field, the removed ones left out. */
async function records(page: Page, kind: string): Promise<Array<Record<string, unknown> & { id: string }>> {
  const all = await page.evaluate(async () => {
    const d = await new Promise<IDBDatabase>((res) => { const r = indexedDB.open('cultifolio'); r.onsuccess = () => res(r.result); });
    const got = await new Promise<unknown[]>((res) => { const r = d.transaction('changes').objectStore('changes').getAll(); r.onsuccess = () => res(r.result); });
    d.close();
    return got;
  }) as Change[];
  const by = new Map<string, Record<string, unknown> & { id: string }>();
  for (const c of all.filter((x) => x.kind === kind).sort((a, b) => (a.t < b.t ? -1 : 1))) (by.get(c.id) ?? by.set(c.id, { id: c.id }).get(c.id)!)[c.field] = c.value;
  return [...by.values()].filter((r) => !r._deleted);
}
const lines = async (page: Page) => (await records(page, 'event')).filter((e) => e.t === 'water' || e.t === 'repot').map((e) => `${e.t} ${e.d}`).sort();
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

async function open(page: Page, text: string) {
  // Round 458: on GitHub's phone WebKit the file box once never came (test 4, first try). What was pressed, in which load of the page, is
  // said at once, so a press that was lost, a page that opened itself again and a slow machine are told apart.
  await page.addInitScript(() => addEventListener('click', (e) => { const w = window as unknown as { __pressed?: string[] }; (w.__pressed ??= []).push((e.target as Element).id || (e.target as Element).tagName); }, true));
  const from = Date.now();
  await page.goto('/plants/import'); await ready(page);
  const came = Date.now() - from;
  await page.click('#imp-mode-csv');
  await expect.poll(async () => (await page.locator('#imp-mode-csv').getAttribute('aria-pressed')) === 'true' ? 'pressed'
    : `not pressed: the page came in ${came} ms, pressed in this load: ${JSON.stringify(await page.evaluate(() => (window as unknown as { __pressed?: string[] }).__pressed ?? []))}, again: ${await page.evaluate(() => sessionStorage.getItem('cultifolio.again'))}`, { timeout: 20_000 }).toBe('pressed');
  await page.locator('#imp-file').setInputFiles({ name: 'plants.csv', mimeType: 'text/csv', buffer: Buffer.from(text) });
  await page.click('#imp-check');
  await expect(page.locator('#imp-status')).not.toHaveText('', { timeout: 30_000 });
  await expect(page.locator('#imp-check')).toHaveAttribute('aria-disabled', 'false', { timeout: 30_000 });
}
async function add(page: Page) {
  await expect(page.locator('#imp-add')).toHaveAttribute('aria-disabled', 'false', { timeout: 30_000 });
  await page.click('#imp-add');
  await expect(page.locator('#imp-done-h')).toBeFocused({ timeout: writeWait(30_000, 300) });
}
const phone = async (page: Page, name: string) => { if (name.includes('phone')) await page.setViewportSize({ width: 390, height: 844 }); };

test('r430a 1: two like lines, the new plant alone or with the older one filled, and Undo gives back what was there @phone', async ({ page }, info) => {
  test.setTimeout(120_000);
  allowWrites(60_000);
  await phone(page, info.project.name);
  const SHEET = 'Name,Space,Notes\nAloe vera,Blue Bench,Control 27\nAloe vera,Blue Bench,Control 27\n';
  await open(page, SHEET);
  await page.locator('#imp-make-places').uncheck();
  await page.getByRole('button', { name: 'Drop line 3' }).click();
  await add(page);
  const [old] = await records(page, 'accession');
  expect([old.locationId ?? null, old.notes]).toEqual([null, 'Control 27\nSpace in the sheet: Blue Bench']);

  // The fill unticked: the space is made for the new plant, and the older one is as it was. The line left out is taken in (round 457).
  await open(page, SHEET);
  await expect(page.locator('#imp-left')).toContainText('line 3, Aloe vera');
  await page.click('#imp-left-in');
  const fill = page.locator('#imp-fill'), go = page.locator('#imp-add');
  await expect(fill).toContainText(`${old.acc}`);
  await expect(fill).toContainText('Aloe vera: space');
  await expect(page.locator('#imp-fill-on')).toBeChecked();
  await expect(go).toHaveText('Add 1 plant and 1 space, and fill 1 you have');
  if (process.env.R430_SHOT) await page.screenshot({ path: `${process.env.R430_SHOT}-1-${info.project.name}.png`, fullPage: true });
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  await page.locator('#imp-fill-on').uncheck();
  await expect(go).toHaveText('Add 1 plant and 1 space');
  await add(page);
  await expect(page.locator('#imp-done')).toContainText('1 plant added');
  await expect(page.locator('#imp-filled')).toHaveCount(0);
  const now = async () => { const all = await records(page, 'accession'); const a = all.find((x) => x.id === old.id)!; return [all.length, a.locationId ?? null, a.notes, (await records(page, 'location')).length]; };
  expect(await now()).toEqual([2, null, old.notes, 1]);
  await page.click('#imp-undo');
  await expect(page.locator('#imp-undone')).toContainText('Undone: 1 plant removed and 1 space.');
  expect(await now()).toEqual([1, null, old.notes, 0]);

  // Ticked: both are said, and Undo from My plants takes the space off the older plant before it asks whether it is empty.
  await open(page, SHEET);
  await add(page);
  await expect(page.locator('#imp-done')).toContainText('1 plant added');
  await expect(page.locator('#imp-done')).toContainText('1 you have filled');
  expect((await now()).slice(2)).toEqual([old.notes, 1]);
  expect((await now())[1]).not.toBeNull();
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('#imported-undo')).toContainText('Imported 1 plant and 1 space today, and filled 1 plant you had.');
  await page.click('#imported-undo-btn');
  await expect(page.locator('#imported-undo')).toContainText('What it filled or dated on plants you had goes too, where you have not changed it since.');
  await page.click('#imported-undo-yes');
  await expect(page.locator('#imported-undone')).toContainText('1 plant removed and 1 space');
  await expect(page.locator('#imported-undone')).not.toContainText('stays');
  expect(await now()).toEqual([1, null, old.notes, 0]);
  // And the same sheet offers it again: what an Undo blanked is not a blank the grower made.
  await open(page, SHEET);
  await expect(go).toHaveText('Add 1 plant and 1 space, and fill 1 you have');
});

test('r430a 2: a run that only fills is undone too, and a field changed since stays, named @phone', async ({ page }, info) => {
  test.setTimeout(120_000);
  allowWrites(60_000);
  await phone(page, info.project.name);
  const sheet = (pot: string) => 'Name,Notes,Pot\n' + Array.from({ length: 7 }, (_, i) => `Copiapoa cinerea,seedling ${i + 1},${pot}`).join('\n') + '\n';
  await open(page, sheet(''));
  await add(page);
  await open(page, sheet('8 cm'));
  await expect(page.locator('#imp-fill')).toContainText(/Fill the empty fields of 7 plants you have \(\d{4}-0001, \d{4}-0002, \d{4}-0003 and 4 more\) from this sheet: the pot on 7 plants/);
  const who = page.locator('#imp-fill details');
  await expect(who.locator('li').first()).toBeHidden(); // a long list is folded
  await expectOneTap(await pressOnce(page, 'details#imp-fill-who'));
  await expect(who.locator('li')).toHaveCount(7);
  await expect(page.locator('#imp-add')).toHaveText('Fill 7 plants imported before');
  await add(page);
  await expect(page.locator('#imp-done')).not.toContainText('0 plants added');
  await expect(page.locator('#imp-done')).toContainText('7 plants you have filled');
  await expect(page.locator('#imp-undo')).toBeVisible();
  const plants = await records(page, 'accession'), third = plants.find((a) => a.notes === 'seedling 3')!;
  expect(plants.every((a) => a.medPot === '8 cm')).toBe(true);
  await inject(page, [['accession', third.id, 'medPot', '10 cm'] as Row], Date.now() + 1000);
  await page.goto('/plants'); await ready(page);
  await expect(page.locator('#imported-undo')).toContainText('Filled 7 plants you had from a sheet today.');
  await page.click('#imported-undo-btn');
  await page.click('#imported-undo-yes');
  await expect(page.locator('#imported-undone')).toHaveText(`The import was undone. What it filled on 6 plants you had is blank again. Changed since, so left as it is: the pot of ${third.acc}.`);
  expect((await records(page, 'accession')).map((a) => a.medPot ?? null).sort()).toEqual(['10 cm', null, null, null, null, null, null]);
  // The import before it is offered again: the run that filled had taken its place.
  await expect(page.locator('#imported-undo-btn')).toHaveText('Undo the import of 7 plants');
});

test('r430a 3: a later watering is said, written once by a tick, and undone @phone', async ({ page }, info) => {
  test.setTimeout(150_000);
  allowWrites(60_000);
  await phone(page, info.project.name);
  for (const no of [false, true]) {
    const base = (await lines(page).catch(() => [])).length;
    const sheet = (a: string, b: string, c: string) => `${no ? 'Number,' : ''}Name,Notes,Last watered\n${no ? 'C-1,' : ''}Copiapoa humilis,one ${no},${a}\n${no ? 'C-2,' : ''}Copiapoa humilis,two ${no},${b}\n${no ? 'C-3,' : ''}Copiapoa humilis,three ${no},${c}\n`;
    await open(page, sheet('2026-09-01', '', '2026-09-03'));
    await add(page);
    const was = await lines(page);
    expect(was).toHaveLength(base + 2);
    const later = sheet('2026-09-20', '2026-09-10', '2026-09-02'); // later, later than nothing, and earlier
    await open(page, later);
    const box = page.locator('#imp-newer');
    await expect(box).toContainText('The sheet gives a later watering for 2 plants.');
    await expect(box).toContainText('watered 2026-09-20, last here 2026-09-01');
    await expect(box).toContainText('watered 2026-09-10, none here');
    await expect(page.locator('#imp-summary')).not.toContainText('Nothing new to add');
    await expect(page.locator('#imp-already')).toHaveCount(0);
    if (no) await expect(page.locator('#imp-update-sum')).toHaveText('1 plant is already the same.');
    await expect(page.locator('#imp-add')).toHaveCount(0);
    await page.locator('#imp-newer-on').check();
    if (process.env.R430_SHOT) await page.screenshot({ path: `${process.env.R430_SHOT}-3-${no}-${info.project.name}.png`, fullPage: true });
    expect(await sideways(page)).toBeLessThanOrEqual(0);
    await expect(page.locator('#imp-add')).toHaveText('Record 2 dates');
    await add(page);
    await expect(page.locator('#imp-done')).toContainText('2 dates recorded on plants you have');
    await expect(page.locator('#imp-done')).not.toContainText('0 plants added');
    expect(await lines(page)).toEqual([...was, 'water 2026-09-10', 'water 2026-09-20'].sort());
    // Said as the sheet's, so no report counts them as the grower's own log.
    expect((await records(page, 'event')).filter((e) => e.d === '2026-09-20').every((e) => e.note === 'as given in the imported sheet')).toBe(true);
    await open(page, later);
    await expect(box).toHaveCount(0);
    await page.goto('/plants'); await ready(page);
    await expect(page.locator('#imported-undo')).toContainText('Recorded 2 dates on plants you had from a sheet today.');
    await page.click('#imported-undo-btn');
    await page.click('#imported-undo-yes');
    await expect(page.locator('#imported-undone')).toContainText('2 dates it recorded on plants you had are taken off.');
    expect(await lines(page)).toEqual(was);
  }
});

test('r430a 4: finished with nothing but dates; the note keeps a number whole and can be put away @phone', async ({ page }, info) => {
  test.setTimeout(120_000);
  allowWrites(60_000);
  await phone(page, info.project.name);
  const N = 9, sheet = (d: string) => 'Number,Name,Last watered\n' + Array.from({ length: N }, (_, i) => `C-${i + 1},Copiapoa cinerea,${d}`).join('\n') + '\n';
  await open(page, sheet(''));
  await add(page);
  // As the page closed after the last plant leaves it: every plant in, no watering written.
  const keys = (await records(page, 'accession')).map((a) => String(a.importKey));
  const cut = (extra: string[]) => page.evaluate(([ks, n]) => localStorage.setItem('cultifolio.importOpen', JSON.stringify({ at: new Date().toISOString(), name: 'plants.csv', done: 0, total: ks.length, keys: ks, after: { watered: Array.from({ length: Number(n) }, (_, i) => i), repotted: [], mothers: [] } })), [[...keys, ...extra], String(N)] as [string[], string]);
  await cut(['jnothere#1', 'jnothere#2']);
  await page.goto('/plants'); await ready(page);
  const note = page.locator('#import-cut-short');
  await expect(note).toContainText(`stopped at ${N} of ${N + 2} plants`);
  // Each number on one line, whatever the width.
  for (const w of [390, 360, 330]) {
    await page.setViewportSize({ width: w, height: 844 });
    const broken = await note.evaluate((el) => {
      const out: string[] = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let t = walk.nextNode(); t; t = walk.nextNode()) for (const m of t.textContent!.matchAll(/C-\d+/g)) { const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length); const tops = new Set([...r.getClientRects()].filter((x) => x.width).map((x) => Math.round(x.top))); if (tops.size > 1) out.push(m[0]); }
      return out;
    });
    expect(broken).toEqual([]);
    expect(await sideways(page)).toBeLessThanOrEqual(0);
  }
  await note.getByRole('button', { name: 'Put this away' }).click();
  await expect(note).toHaveCount(0);
  await page.reload(); await ready(page);
  await expect(page.locator('a.accrow').first()).toBeVisible();
  await expect(note).toHaveCount(0);

  await cut([]);
  await open(page, sheet('2026-09-01'));
  await expect(page.locator('#imp-newer')).toHaveCount(0); // what the stopped import owes is written with no tick, once
  await expect(page.locator('#imp-add')).toHaveText(`Finish ${N} plants already in`);
  await add(page);
  await expect(page.locator('#imp-done p').first()).toHaveText(`${N} plants already in when the import stopped now have what they lacked from the sheet: ${N} dated lines.`);
  await expect(page.locator('#imp-done')).not.toContainText('0 plants added');
  expect(await lines(page)).toEqual(Array(N).fill('water 2026-09-01'));
});

test('r430a 5: the name boxes say what they take, and a matched cutting is added with Add @phone', async ({ page }, info) => {
  test.setTimeout(90_000);
  await phone(page, info.project.name);
  await page.goto('/plants'); await ready(page);
  const plant = (id: string, no: string, key: number | null): Row[] => [['accession', id, 'acc', no], ['accession', id, 'taxonName', 'Epipremnum aureum'], ['accession', id, 'taxonKey', key], ['accession', id, 'status', 'growing'], ['accession', id, 'provenance', 'unknown']];
  await inject(page, [...plant('m1', '2026-0301', 2868310), ...plant('m2', '2026-0302', null)], Date.now());
  const WORDS = 'Golden pothos, or Epipremnum aureum';
  await page.goto('/plants/new'); await ready(page);
  await expect(page.locator('#species-name')).toHaveAttribute('placeholder', WORDS);
  await page.goto('/plants/walk'); await ready(page);
  await expect(page.locator('#walk-name')).toHaveAttribute('placeholder', WORDS);
  await page.goto('/propagation/new'); await ready(page);
  await expect(page.locator('#species-name')).toHaveAttribute('placeholder', WORDS);
  await page.goto('/plants/2026-0301'); await ready(page);
  await page.locator('.idcard .cardmenu > button').click();
  await page.locator('#card-menu [role=menuitem]', { hasText: 'Edit' }).click();
  await expect(page.locator('#ed-name')).toHaveAttribute('placeholder', WORDS);
  await page.goto('/plants/new?mother=m1'); await ready(page);
  await expect(page.locator('#species-name')).toHaveValue('Epipremnum aureum');
  await expect(page.locator('.picker .pill.ok')).toContainText('matched to the reference');
  await expect(page.locator('button.add')).toHaveText('Add');
  // A mother whose name has no key keeps the words that say so.
  await page.goto('/plants/new?mother=m2'); await ready(page);
  await expect(page.locator('#species-name')).toHaveValue('Epipremnum aureum');
  await expect(page.locator('button.add')).toHaveText('Add as typed');
});
