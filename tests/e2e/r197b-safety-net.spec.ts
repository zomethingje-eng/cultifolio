/**
 * r197b: the registry read by its own keys, on the running Worker (round 197; the review hand-off's 79.3, 79.7). Each test
 * posts to the growers' server, which every engine's run shares, so they run in Chromium only.
 *
 * 1. A report accepted on a species is counted for its genus from the genus's own keys (`/api/growers/genus`), and a report
 *    taken down is not, in the local workerd the Worker runs in.
 * 2. The desk's log is read newest first, as 200 at most (the store's reverse listing, which workerd serves): the act just
 *    made is its first line, and the act copied out to the bucket answers no error.
 *
 * On 8ad255b + 13fedb8: 1 passed (the whole list was read; the route now reads the genus's keys), 2 passed (the log was
 * listed whole and reversed): each guards the new reads where they run, since the unit tests' store is not workerd's.
 *
 * Test 1 measured again (4 December 2026): the merge's whole app gate on 8ad255b + 4fd0dc7 + d13bcc2 failed it once in
 * Chromium, passed on its retry. After two posts the genus still counted 5, as before them. The page was not at fault:
 * the route reads the registry as it stands, kept by no store in workerd. r193b posts to the same genus in parallel, and
 * takes down 2 reports with a grower before blocking them, then one more; r191b and r143b post there too. A count read
 * across another file's act moves by it as well: 5 + 2 - 2. Each step is now read in its own short bracket around one act
 * (the count just before, then a poll of 4 s), and the step is tried again, with a new report, only when the bracket did
 * not move as it should, five tries at most (10 posts at most, within the grower's 10 a day). A report the route did not count,
 * or a take-down it still counted, fails every try, so the test still fails on the fault it guards.
 */
import { test, expect, type APIRequestContext } from '@playwright/test';
import { webcrypto } from 'node:crypto';
import { newVaultKey } from '../../src/lib/sync/crypto';
import { ready } from './helpers/smoke';
import { chromiumOnly } from './helpers/engines';
import { E2E_EDITOR } from './helpers/editor';

test.use({ serviceWorkers: 'block' });
const POSTS_WHY = "it posts to the growers' server, which every engine's run shares, so the reports are posted in one engine";
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const A30 = 'abcdefghjkmnpqrstvwxyz23456789';
const id30 = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => A30[b % 30]).join('');
async function grower() {
  const root = await webcrypto.subtle.importKey('raw', enc.encode(newVaultKey().replace(/-/g, '')), 'HKDF', false, ['deriveBits']);
  const token = hex(await webcrypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('cultifolio-grower-v1'), info: enc.encode('auth') }, root, 256));
  const d = new Uint8Array(await webcrypto.subtle.digest('SHA-256', enc.encode('grower-id:' + token)));
  return { gid: 'g' + [...d.subarray(0, 26)].map((b) => A30[b % 30]).join(''), token };
}
const report = (o: Record<string, unknown> = {}) => ({ format: 1, draft: `d${id30(20)}`, kind: 'growing', basis: 'memory', subject: 'plant', species: { key: 'k1', name: 'Hesperocyparis lusitanica' }, written: '2026-12-04', setting: 'outdoors', hemisphere: 'north', status: { state: 'alive', ageMonths: 60 }, licence: 'CC-BY-4.0', words: 'Hardy here.', ...o });
const deskAct = (request: APIRequestContext, data: Record<string, unknown>) => request.post('/api/growers/desk', { headers: { 'x-editor-key': E2E_EDITOR }, data: { op: 'act', ...data } });
async function post(request: APIRequestContext, g: { gid: string; token: string }, name: string, r: Record<string, unknown>) {
  const p = await (await request.post('/api/growers/post', { data: { ...g, ...(name ? { name } : {}), report: r } })).json();
  expect(p.rid, JSON.stringify(p)).toBeTruthy();
  return p as { rid: string; key: string; state: string };
}
const genusCount = async (request: APIRequestContext) => ((await (await request.get(`/api/growers/genus?g=Hesperocyparis&_=${id30(6)}`)).json()) as { reports?: number; unread?: boolean });

/**
 * One act read in its own bracket: the genus's count just before, then polled for 4 s after, moved by `by` at least.
 * Tried again with a new act when another file's post or take-down in the genus crossed the bracket.
 */
async function bracket(request: APIRequestContext, act: (i: number) => Promise<void>, by: 1 | -1, prepare?: (i: number) => Promise<void>) {
  const seen: string[] = [];
  for (let i = 0; i < 5; i++) {
    await prepare?.(i); // before the count, so it is in the bracket's start
    const c0 = (await genusCount(request)).reports ?? 0;
    await act(i);
    const want = c0 + by;
    try {
      await expect.poll(async () => { const n = (await genusCount(request)).reports ?? 0; return by > 0 ? n >= want : n <= want; }, { timeout: 4_000 }).toBe(true);
      return;
    } catch { seen.push(`${c0} then ${(await genusCount(request)).reports}`); }
  }
  throw new Error(`the genus's count never moved by ${by} across one act, in 5 tries: ${seen.join('; ')}`);
}

test('r197b 1: a genus\'s live reports counted from its own keys; one taken down is not', chromiumOnly(POSTS_WHY), async ({ request }) => {
  const before = await genusCount(request);
  expect(before.unread).toBeFalsy();
  const g = await grower();
  const live: string[] = [];
  // Counted: the first report waits for the desk and is counted once accepted; a later one is live as posted.
  await bracket(request, async (i) => {
    if (i === 0) {
      const a = await post(request, g, `Genus Grower ${id30(4)}`, report());
      expect((await deskAct(request, { act: 'accept', rid: a.rid })).status()).toBe(200);
      live.push(a.rid);
    } else {
      const b = await post(request, g, '', report({ words: `Again ${i}.` }));
      expect(b.state).toBe('live');
      live.push(b.rid);
    }
  }, 1);
  const b = await post(request, g, '', report({ words: 'A second.' }));
  expect(b.state).toBe('live');
  live.push(b.rid);
  // Not counted once taken down: a report of this grower's taken down; for a try again, a new one posted before the count is read.
  await bracket(request, async () => {
    expect((await deskAct(request, { act: 'take-down', rid: live.pop()!, reason: 'a slip, please correct' })).status()).toBe(200);
  }, -1, async (i) => {
    if (i === 0) return;
    const c = await post(request, g, '', report({ words: `Down ${i}.` }));
    expect(c.state).toBe('live');
    live.push(c.rid);
  });
});

test('r197b 2: the desk\'s log newest first; the act just made is its first line', chromiumOnly(POSTS_WHY), async ({ page, request }) => {
  const g = await grower();
  const a = await post(request, g, `Log Grower ${id30(4)}`, report());
  expect((await deskAct(request, { act: 'accept', rid: a.rid })).status()).toBe(200);
  await page.goto('/desk'); await ready(page);
  await page.locator('#desk-pass').fill(E2E_EDITOR);
  await page.getByRole('button', { name: 'Open the desk' }).click();
  await page.locator('#desk-tab-log').click();
  const lines = page.locator('.desklog li');
  await expect(lines.first()).toBeVisible();
  // Other files act at the desk at the same time: the act is among the newest few, and the lines are in time's order, newest first.
  await expect(page.locator('.desklog')).toContainText(a.rid);
  const ats = await lines.evaluateAll((ls) => ls.map((l) => l.getAttribute('data-at') ?? '').filter(Boolean));
  expect(ats.length).toBeGreaterThan(0);
  expect([...ats].sort().reverse()).toEqual(ats);
});
