/**
 * Round 229 (docs/REVIEW-ROUND-229.md; docs/GATE-FAILURES.md, "Adding… held past 5 s", seen twice): a measurement, not a
 * test. Skipped unless R229_PROBE is set, so no gate runs it. Times one plant's Add from the press to the plant's address,
 * in the page's own clock, and splits it: the writes to IndexedDB (each read-write transaction, begun and completed), the
 * moment the router pushes the plant's address, and the script files fetched after the press (the next page's code, when
 * the form's early fetch of it had not finished). Prints one JSON line per run, "R229 {…}", for
 * scripts/dev/r229-add-time.mjs to sum. Twice: as a grower adds, and with the reference cut as smoke-2's "not reached"
 * test cuts it (where Firefox was held past 5 s).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test.skip(!process.env.R229_PROBE, 'a measurement: R229_PROBE=1 to run it');
test.use({ serviceWorkers: 'block' });

// R229_N runs of each, made here rather than by --repeat-each, so the files run beside it for load are not repeated too.
for (let n = 1; n <= Number(process.env.R229_N ?? 1); n++) for (const cut of [false, true]) test(`r229m ${n}: Add, from the press to the plant's address${cut ? ', the reference cut (as smoke-2 cuts it)' : ''}`, async ({ page }, info) => {
  if (cut) for (const r of ['**/api/index', '**/api/search**', '**/api/sheets**', '**/api/dossier/**']) await page.route(r, (x) => x.abort());
  await page.addInitScript(() => {
    const w = window as unknown as { __r229: { press: number | null; tx: { mode: string; stores: string[]; begun: number; done: number | null }[]; pushed: number | null } };
    w.__r229 = { press: null, tx: [], pushed: null };
    document.addEventListener('click', (e) => { if ((e.target as Element | null)?.closest?.('form button.add')) w.__r229.press ??= performance.now(); }, true);
    const tr = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (this: IDBDatabase, ...a: Parameters<typeof tr>) {
      const t = tr.apply(this, a);
      if (w.__r229.press != null && t.mode !== 'readonly') {
        const r = { mode: t.mode, stores: [...t.objectStoreNames], begun: performance.now(), done: null as number | null };
        w.__r229.tx.push(r);
        t.addEventListener('complete', () => { r.done = performance.now(); });
      }
      return t;
    } as typeof tr;
    // Every request on a store after the press, its method, store, and when it was made and answered.
    const req: { m: string; s: string; at: number; ok: number | null }[] = ((w.__r229 as unknown as { req: unknown[] }).req = []) as never;
    for (const m of ['get', 'getAll', 'getAllKeys', 'put', 'add', 'delete', 'count', 'openCursor', 'openKeyCursor'] as const) {
      for (const P of [IDBObjectStore.prototype, IDBIndex.prototype] as unknown as Record<string, (...a: unknown[]) => IDBRequest>[]) {
        const f = P[m];
        if (!f) continue;
        P[m] = function (this: IDBObjectStore | IDBIndex, ...a: unknown[]) {
          const r = f.apply(this, a);
          if (w.__r229.press != null) { const e = { m, s: (this as IDBIndex).objectStore ? `${(this as IDBIndex).objectStore.name}.${this.name}` : this.name, at: performance.now(), ok: null as number | null }; req.push(e); r.addEventListener('success', () => { e.ok ??= performance.now(); }); }
          return r;
        };
      }
    }
    for (const k of ['pushState', 'replaceState'] as const) {
      const f = history[k];
      history[k] = function (this: History, ...a: Parameters<typeof f>) {
        const r = f.apply(this, a);
        if (w.__r229.press != null && w.__r229.pushed == null && /\/plants\/\d{4}-\d{4}$/.test(location.pathname)) w.__r229.pushed = performance.now();
        return r;
      } as typeof f;
    }
  });
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(page);
  const add = page.locator('form button.add');
  await expect(add).toBeEnabled();
  const wall0 = Date.now();
  await add.click();
  await page.waitForURL(/\/plants\/\d{4}-\d{4}$/, { timeout: 60_000 });
  const wall = Date.now() - wall0;
  const m = await page.evaluate(() => {
    const w = window as unknown as { __r229: { press: number; tx: { mode: string; stores: string[]; begun: number; done: number | null }[]; pushed: number | null } };
    const p = w.__r229.press;
    const js = performance.getEntriesByType('resource').filter((e) => /\.js(\?|$)/.test(e.name)) as PerformanceResourceTiming[];
    const after = js.filter((e) => e.startTime >= p);
    const pending = js.filter((e) => e.startTime < p && e.responseEnd > p); // begun before the press, still arriving after it
    const rel = (x: number | null) => (x == null ? null : Math.round(x - p));
    return {
      tx: w.__r229.tx.map((t) => ({ stores: t.stores.join('+'), begun: rel(t.begun), done: rel(t.done) })),
      pushed: rel(w.__r229.pushed),
      req: (w.__r229 as unknown as { req: { m: string; s: string; at: number; ok: number | null }[] }).req.map((q) => `${q.m} ${q.s} ${rel(q.at)}→${rel(q.ok)}`),
      codeAfter: after.length,
      codeAfterEnd: after.length ? rel(Math.max(...after.map((e) => e.responseEnd))) : null,
      codeLateEnd: pending.length ? rel(Math.max(...pending.map((e) => e.responseEnd))) : null,
      // Every fetch made after the press or still arriving after it, by path, with when it began and ended.
      net: (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter((e) => e.responseEnd > p).map((e) => `${new URL(e.name).pathname.slice(0, 60)} ${rel(e.startTime)}→${rel(e.responseEnd)}`)
    };
  });
  console.log('R229 ' + JSON.stringify({ engine: info.project.name + (cut ? ' cut' : ''), wall, ...m }));
});
