/**
 * r423b (round 423; the fourth outside reviews of 26 December 2026): an import whose page was closed, in the browser.
 *
 * 1. Closed before the first plant: the line left out in the review is left out again, with a way back; Undo after the
 *    finish takes the plants and the spaces either press made; the sheet then starts clean.
 * 2. Closed part way: the plants already in get their waterings with the rest, once; a space renamed since stays, said so.
 * 3. Closed after the last plant: the note stands through reloads, the same sheet writes what is missing and nothing
 *    twice, and another sheet is not taken for it.
 * 4. The update box: a group partly ticked says so, and a tick moves nothing under the finger.
 *
 * On 307362af, whose import code is 9b774beb's, each FAILED: 1 the line left out came back as a plant to add (and, by the
 * code, the spaces of the first press stayed after Undo); 2 the plants already in were offered nothing; 3 the note was
 * gone from the second page on; 4 the first tick moved its own box 244 px down on a computer and 356 px on a phone.
 */
import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { ready } from './helpers/smoke';
import { inject, type Row } from './helpers/inject';
import { allowWrites, writeWait } from './helpers/pace';

test.use({ serviceWorkers: 'block' });

type Change = { t: string; kind: string; id: string; field: string; value: unknown };
const changes = (page: Page) => page.evaluate(async () => {
  const d = await new Promise<IDBDatabase>((res) => { const r = indexedDB.open('cultifolio'); r.onsuccess = () => res(r.result); });
  const all = await new Promise<unknown[]>((res) => { const r = d.transaction('changes').objectStore('changes').getAll(); r.onsuccess = () => res(r.result); });
  d.close();
  return all;
}) as Promise<Change[]>;
/** The dated lines, "A1 water 2026-09-01", from the log. */
async function lines(page: Page): Promise<string[]> {
  const all = await changes(page), of = (kind: string, f: string) => new Map(all.filter((c) => c.kind === kind && c.field === f).map((c) => [c.id, String(c.value)]));
  const no = of('accession', 'acc'), acc = of('event', 'acc'), t = of('event', 't'), d = of('event', 'd');
  return [...acc].map(([id, a]) => `${no.get(a)} ${t.get(id)} ${d.get(id)}`).sort();
}
const idOf = async (page: Page, kind: string, field: string, value: string) => (await changes(page)).find((c) => c.kind === kind && c.field === field && c.value === value)!.id;

async function open(page: Page, text: string, name = 'plants.csv') {
  await page.goto('/plants/import'); await ready(page);
  await page.click('#imp-mode-csv');
  await page.locator('#imp-file').setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(text) });
  await page.click('#imp-check');
  await expect(page.locator('#imp-status')).not.toHaveText('', { timeout: 30_000 });
  await expect(page.locator('#imp-check')).toHaveAttribute('aria-disabled', 'false', { timeout: 30_000 });
}
async function add(page: Page, wait = 30_000) {
  await expect(page.locator('#imp-add')).toHaveAttribute('aria-disabled', 'false', { timeout: 30_000 });
  await page.click('#imp-add');
  await expect(page.locator('#imp-done-h')).toBeFocused({ timeout: wait });
}
/**
 * The page closed while the import writes: once its mark names the `spaces` it makes, and `plants` plants are
 * written, the next commit never answers, as a write a closed page had asked for. The page is then closed and another opened.
 */
async function closedAfter(page: Page, context: BrowserContext, spaces: number, plants: number, wait = 60_000): Promise<Page> {
  await page.evaluate(({ spaces, plants }) => {
    let made = 0, landed = 0;
    const put = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) {
      put.call(this, k, v);
      if (k === 'cultifolio.importOpen') made = JSON.parse(v).places?.length ?? 0;
    };
    for (const f of ['put', 'add'] as const) {
      const real = IDBObjectStore.prototype[f];
      IDBObjectStore.prototype[f] = function (this: IDBObjectStore, v: { kind?: string; field?: string }, k?: IDBValidKey) {
        if (this.name === 'changes' && v?.kind === 'accession' && v.field === 'importKey') landed++;
        return k === undefined ? real.call(this, v) : real.call(this, v, k);
      };
    }
    const never = new Promise(() => {});
    const store: object = new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : k === 'index' ? () => store : () => never) });
    const dead = new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : k === 'done' ? never : k === 'store' ? store : k === 'objectStore' ? () => store : () => undefined) });
    const real = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (this: IDBDatabase, names: string | string[], mode?: IDBTransactionMode, o?: IDBTransactionOptions) {
      if (mode === 'readwrite' && [names].flat().includes('changes') && made === spaces && landed >= plants) {
        (window as unknown as { cut: boolean }).cut = true;
        return dead as IDBTransaction;
      }
      return real.call(this, names, mode, o);
    } as typeof real;
  }, { spaces, plants });
  await page.click('#imp-add');
  await page.waitForFunction(() => (window as unknown as { cut?: boolean }).cut, null, { timeout: wait });
  const next = await context.newPage(); // before the close: a browser whose last page has just gone may refuse another (r410b 2, one run in ten)
  await page.close();
  await next.goto('/plants'); await ready(next);
  return next;
}

test('r423b 1: closed before the first plant, finished, and undone', async ({ page, context }) => {
  test.setTimeout(120_000);
  allowWrites(60_000);
  const SHEET = 'Number,Name,Space\nA1,Copiapoa cinerea,Bench 1\nA2,Copiapoa cinerea,Bench 2\nA3,Copiapoa cinerea,Bench 2\n';
  await open(page, SHEET);
  await page.getByRole('button', { name: 'Drop line 4' }).click();
  await expect(page.locator('#imp-add')).toContainText('2 plants');
  const next = await closedAfter(page, context, 2, 0);
  await expect(next.locator('#import-cut-short')).toContainText('stopped before any of its 2 plants was added');
  await expect(next.locator('#import-cut-short')).toContainText('2 spaces it made are here');
  await open(next, SHEET);
  await expect(next.locator('#imp-again')).toContainText('One line you left out before the import stopped is left out again: line 4.');
  await expect(next.locator('#imp-add')).toContainText('2 plants');
  await next.click('#imp-again-in');
  await expect(next.locator('#imp-again')).toContainText('One line you had left out is taken in: line 4.');
  await expect(next.locator('#imp-add')).toContainText('3 plants');
  await next.click('#imp-again-in');
  await add(next, writeWait(30_000, 400));
  await expect(next.locator('#imp-done')).toContainText('2 plants added');
  for (let i = 0; i < 2; i++) {
    await next.goto('/plants'); await ready(next);
    await expect(next.locator('a.accrow')).toHaveCount(2);
    await expect(next.locator('#import-cut-short')).toHaveCount(0);
  }
  await next.click('#imported-undo-btn');
  await next.click('#imported-undo-yes');
  await expect(next.locator('#imported-undone')).toContainText('2 plants removed and 2 spaces', { timeout: writeWait(10_000, 200) });
  // An ordinary import after the Undo: the line left out is out again, said with its day, and a press takes it in (round 457). The other two wear the numbers of the plants
  // just removed, so the review leaves them out as it did before this round.
  await open(next, SHEET);
  await expect(next.locator('#imp-again')).toHaveCount(0);
  await expect(next.locator('#imp-left')).toContainText('line 4, Copiapoa cinerea');
  await next.click('#imp-left-in');
  await expect(next.getByRole('button', { name: 'Drop line 4' })).toBeVisible();
  await expect(next.locator('#imp-add')).toContainText('Add 1 plant');
});

test('r423b 2: closed part way, the plants already in get their waterings with the rest', async ({ page, context }) => {
  test.setTimeout(150_000);
  allowWrites(200_000);
  const N = 52, SHEET = 'Number,Name,Space,Last watered\n' + Array.from({ length: N }, (_, i) => `B${i + 1},Copiapoa cinerea,${i % 2 ? 'Bench 1' : 'Bench 2'},2026-09-01`).join('\n') + '\n';
  await open(page, SHEET);
  const next = await closedAfter(page, context, 2, 50, writeWait(60_000, 4000));
  await expect(next.locator('#import-cut-short')).toContainText('stopped at 50 of 52 plants');
  expect(await lines(next)).toEqual([]);
  // The grower's own, before the finish: a space renamed.
  await inject(next, [['location', await idOf(next, 'location', 'name', 'Bench 2'), 'name', 'Cold frame'] as Row], Date.now());
  await open(next, SHEET);
  await expect(next.locator('#imp-owed')).toContainText('50 plants already in lack a watering, a repotting or a mother plant this sheet gives');
  await expect(next.locator('#imp-add')).toContainText('2 plants');
  await add(next, writeWait(60_000, 1500));
  await expect(next.locator('#imp-finished')).toHaveText('50 plants already in when the import stopped now have what they lacked from the sheet: 50 dated lines.');
  const all = await lines(next);
  expect([all.length, new Set(all).size]).toEqual([N, N]);
  await open(next, SHEET);
  await expect(next.locator('#imp-owed')).toHaveCount(0);
  await expect(next.locator('#imp-add')).toHaveCount(0);
  await next.goto('/plants'); await ready(next);
  await expect(next.locator('#import-cut-short')).toHaveCount(0);
  await expect(next.locator('#imported-undo-btn')).toContainText(`${N} plants`);
  await next.click('#imported-undo-btn');
  await next.click('#imported-undo-yes');
  await expect(next.locator('#imported-undone')).toContainText('Cold frame stays: you have changed it since.', { timeout: writeWait(20_000, 1500) });
  // Bench 1, and the Bench 2 the finish made anew for the last plants, the first one being the Cold frame now.
  await expect(next.locator('#imported-undone')).toContainText(`${N} plants removed and 2 spaces`);
});

test('r423b 3: closed after the last plant, the note stands until the same sheet writes the rest @phone', async ({ page, context }) => {
  test.setTimeout(120_000);
  allowWrites(90_000);
  const SHEET = 'Number,Name,Space,Last watered,Last repotted,Taken from\nC1,Copiapoa cinerea,Bench 1,2026-09-01,2026-03-04,\nC2,Copiapoa cinerea,Bench 1,2026-09-02,,C1\nC3,Copiapoa cinerea,Bench 1,2026-09-03,,C1\n';
  await open(page, SHEET);
  const next = await closedAfter(page, context, 1, 3);
  const note = next.locator('#import-cut-short');
  for (let i = 0; i < 3; i++) {
    await expect(note).toContainText('all 3 plants are in');
    await expect(note).toContainText('Not written, though the sheet gives it: the last watering of 3 plants (C1, C2, C3); the last repotting of 1 plant (C1); the mother plant of 2 plants (C2, C3).');
    await next.reload(); await ready(next);
  }
  // The grower logs a watering of the sheet's own day, and one of another day.
  const [c1, c2] = [await idOf(next, 'accession', 'acc', 'C1'), await idOf(next, 'accession', 'acc', 'C2')];
  await inject(next, [['event', 'e1', 'acc', c1], ['event', 'e1', 't', 'water'], ['event', 'e1', 'd', '2026-09-01'], ['event', 'e2', 'acc', c2], ['event', 'e2', 't', 'water'], ['event', 'e2', 'd', '2026-09-20']] as Row[], Date.now());
  // Another sheet is not taken for this one, and its import leaves the note standing.
  await open(next, 'Number,Name\nZ1,Copiapoa humilis\n', 'other.csv');
  await expect(next.locator('#imp-again')).toHaveCount(0);
  await expect(next.locator('#imp-owed')).toHaveCount(0);
  await add(next, writeWait(30_000, 200));
  await next.goto('/plants'); await ready(next);
  await expect(note).toContainText('Not written, though the sheet gives it');
  await note.getByRole('link', { name: 'Finish it' }).click();
  await expect(next).toHaveURL(/\/plants\/import/);
  await open(next, SHEET);
  await expect(next.locator('#imp-add')).toHaveText('Finish 3 plants already in');
  await add(next, writeWait(30_000, 200));
  await expect(next.locator('#imp-finished')).toHaveText('3 plants already in when the import stopped now have what they lacked from the sheet: 3 dated lines and 2 mother plants.');
  const want = ['C1 repot 2026-03-04', 'C1 water 2026-09-01', 'C2 water 2026-09-02', 'C2 water 2026-09-20', 'C3 water 2026-09-03'];
  expect(await lines(next)).toEqual(want);
  expect((await changes(next)).filter((c) => c.kind === 'accession' && c.field === 'motherAcc' && c.value === c1)).toHaveLength(2);
  for (let i = 0; i < 2; i++) { await next.goto('/plants'); await ready(next); await expect(next.locator('a.accrow')).toHaveCount(4); await expect(note).toHaveCount(0); }
  await open(next, SHEET);
  await expect(next.locator('#imp-add')).toHaveCount(0);
  expect(await lines(next)).toEqual(want);
  expect(await next.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('r423b 4: a group partly ticked says so, and a tick moves nothing under the finger @phone', async ({ page }) => {
  test.setTimeout(120_000);
  allowWrites(60_000);
  const SHEET = 'Number,Name,Space,Pot\n' + Array.from({ length: 12 }, (_, i) => `A${i + 1},Copiapoa cinerea,${i < 8 ? 'Bench 1' : 'Bench 2'},8 cm`).join('\n') + '\n';
  await open(page, SHEET);
  await add(page, writeWait(30_000, 1000));
  const ids = (await changes(page)).filter((c) => c.kind === 'accession' && c.field === 'acc').map((c) => c.id);
  await inject(page, [['location', 'gh', 'name', 'Greenhouse'], ...ids.map((id) => ['accession', id, 'locationId', 'gh'] as Row)], Date.now() + 1000);
  await open(page, SHEET);
  const kept = page.locator('#imp-update-kept'), groups = kept.locator(':scope > li > label input');
  await expect(groups).toHaveCount(2);
  await expect(page.locator('#imp-update-go')).toHaveCount(0);
  const top = (l: ReturnType<Page['locator']>) => l.evaluate(async (e) => { for (let i = 0; i < 3; i++) await new Promise((ok) => requestAnimationFrame(ok)); return e.getBoundingClientRect().top; });
  const first = groups.nth(0), second = groups.nth(1);
  await first.scrollIntoViewIfNeeded();
  const before = await top(first), gap = (await top(second)) - before;
  await first.check();
  await expect(page.locator('#imp-update-go')).toHaveText('Update 8 plants');
  expect(Math.abs((await top(first)) - before)).toBeLessThanOrEqual(2);
  expect(Math.abs((await top(second)) - (await top(first)) - gap)).toBeLessThanOrEqual(2);
  // The count and its button come after the choices, as they were with none ticked.
  expect(await page.locator('#imp-update').evaluate((b) => { const y = (q: string) => b.querySelector(q)!.getBoundingClientRect().y; return y('#imp-update-kept') < y('#imp-update-go'); })).toBe(true);
  await expect(page.locator('#imp-update-over')).toContainText('Choose above.'); // where the choices are
  // One of the eight unticked: the box over them is neither ticked nor clear.
  await kept.locator('details > summary').first().click();
  const one = kept.locator('details li input').first(), was = await top(one);
  await one.uncheck();
  expect(await first.evaluate((e) => [(e as HTMLInputElement).checked, (e as HTMLInputElement).indeterminate])).toEqual([false, true]);
  expect(await second.evaluate((e) => (e as HTMLInputElement).indeterminate)).toBe(false);
  expect(Math.abs((await top(one)) - was)).toBeLessThanOrEqual(2);
  await first.click();
  expect(await first.evaluate((e) => [(e as HTMLInputElement).checked, (e as HTMLInputElement).indeterminate])).toEqual([true, false]);
  await expect(page.locator('#imp-update-go')).toHaveText('Update 8 plants');
});
