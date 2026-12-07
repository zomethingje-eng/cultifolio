/**
 * Round 235 (docs/REVIEW-ROUND-235.md): a measurement, not a test. Skipped unless R235_PROBE is set, so no gate runs it.
 * Round 229 found the plant's write after Add (its second read-write transaction) at 1.29 s median in Playwright's WebKit
 * against 56 ms in Chromium. This splits that transaction by store call, cold (the first Add in a new context: the
 * database opened and first written) and warm (a second Add in the same page), and says whether the plant's address is
 * pushed after it (so a grower waits on it) or before.
 *
 * Prints one JSON line per Add, "R235 {…}", for scripts/dev/r235-plant-write.mjs to sum.
 */
import { test, expect, type Page } from '@playwright/test';
import { ready } from './helpers/smoke';

test.skip(!process.env.R235_PROBE, 'a measurement: R235_PROBE=1 to run it');
test.use({ serviceWorkers: 'block' });

type Req = { m: string; s: string; tx: number; at: number; ok: number | null };
type Tx = { n: number; mode: string; stores: string[]; begun: number; done: number | null };
type Probe = { press: number | null; tx: Tx[]; req: Req[]; pushed: number | null };

async function instrument(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __r235: Probe };
    w.__r235 = { press: null, tx: [], req: [], pushed: null };
    document.addEventListener('click', (e) => { if ((e.target as Element | null)?.closest?.('form button.add')) w.__r235.press ??= performance.now(); }, true);
    const txOf = new WeakMap<IDBTransaction, number>();
    const tr = IDBDatabase.prototype.transaction;
    IDBDatabase.prototype.transaction = function (this: IDBDatabase, ...a: Parameters<typeof tr>) {
      const t = tr.apply(this, a);
      if (w.__r235.press != null && t.mode !== 'readonly') {
        const r: Tx = { n: w.__r235.tx.length, mode: t.mode, stores: [...t.objectStoreNames], begun: performance.now(), done: null };
        w.__r235.tx.push(r);
        txOf.set(t, r.n);
        t.addEventListener('complete', () => { r.done = performance.now(); });
      }
      return t;
    } as typeof tr;
    for (const m of ['get', 'getAll', 'getAllKeys', 'put', 'add', 'delete', 'count', 'openCursor', 'openKeyCursor'] as const) {
      for (const P of [IDBObjectStore.prototype, IDBIndex.prototype] as unknown as Record<string, (...a: unknown[]) => IDBRequest>[]) {
        const f = P[m];
        if (!f) continue;
        P[m] = function (this: IDBObjectStore | IDBIndex, ...a: unknown[]) {
          const r = f.apply(this, a);
          const store = (this as IDBIndex).objectStore ?? (this as IDBObjectStore);
          const n = txOf.get(store.transaction);
          if (w.__r235.press != null && n != null) {
            const e: Req = { m, s: (this as IDBIndex).objectStore ? `${store.name}.${this.name}` : this.name, tx: n, at: performance.now(), ok: null };
            w.__r235.req.push(e);
            r.addEventListener('success', () => { e.ok ??= performance.now(); });
          }
          return r;
        };
      }
    }
    for (const k of ['pushState', 'replaceState'] as const) {
      const f = history[k];
      history[k] = function (this: History, ...a: Parameters<typeof f>) {
        const r = f.apply(this, a);
        if (w.__r235.press != null && w.__r235.pushed == null && /\/plants\/\d{4}-\d{4}$/.test(location.pathname)) w.__r235.pushed = performance.now();
        return r;
      } as typeof f;
    }
  });
}

/** One Add from the form, timed in the page's clock, its plant transaction split. */
async function oneAdd(page: Page) {
  await page.goto('/plants/new?species=Copiapoa%20cinerea&key=5384013'); await ready(page);
  await page.evaluate(() => { const w = window as unknown as { __r235: Probe }; w.__r235.press = null; w.__r235.tx = []; w.__r235.req = []; w.__r235.pushed = null; });
  const add = page.locator('form button.add');
  await expect(add).toBeEnabled();
  // The name check (round 229) runs after the press and is its own transaction-free step: the plant's transaction is timed apart.
  await add.click();
  await page.waitForURL(/\/plants\/\d{4}-\d{4}$/, { timeout: 60_000 });
  return page.evaluate(() => {
    const w = window as unknown as { __r235: Probe };
    const p = w.__r235.press!;
    const rel = (x: number | null) => (x == null ? null : Math.round(x - p));
    // The plant's transaction: the read-write one with the most requests.
    const counts = w.__r235.tx.map((t) => w.__r235.req.filter((q) => q.tx === t.n).length);
    const big = counts.indexOf(Math.max(...counts));
    const t = w.__r235.tx[big];
    const rs = w.__r235.req.filter((q) => q.tx === big);
    const reads = rs.filter((q) => /^(get|getAll|getAllKeys|count|openCursor|openKeyCursor)$/.test(q.m));
    const writes = rs.filter((q) => /^(put|add|delete)$/.test(q.m));
    const span = (a: Req[]) => (a.length ? Math.round(Math.max(...a.map((q) => q.ok ?? q.at)) - Math.min(...a.map((q) => q.at))) : 0);
    const by: Record<string, { n: number; answer: number }> = {};
    for (const q of rs) { const k = `${q.m} ${q.s}`; (by[k] ??= { n: 0, answer: 0 }).n++; by[k].answer += (q.ok ?? q.at) - q.at; }
    for (const k in by) by[k].answer = Math.round(by[k].answer / by[k].n);
    const lastOk = Math.max(...rs.map((q) => q.ok ?? q.at));
    return {
      txs: w.__r235.tx.map((x) => ({ stores: x.stores.join('+'), begun: rel(x.begun), done: rel(x.done), requests: w.__r235.req.filter((q) => q.tx === x.n).length })),
      plant: { begun: rel(t.begun), done: rel(t.done), took: t.done == null ? null : Math.round(t.done - t.begun), requests: rs.length, reads: reads.length, readSpan: span(reads), writes: writes.length, writeSpan: span(writes), commit: t.done == null ? null : Math.round(t.done - lastOk), by },
      pushed: rel(w.__r235.pushed),
      pushedAfterPlant: w.__r235.pushed != null && t.done != null ? Math.round(w.__r235.pushed - t.done) : null
    };
  });
}

for (let n = 1; n <= Number(process.env.R235_N ?? 1); n++) test(`r235m ${n}: the plant's write after Add, cold then warm @phone`, async ({ page }, info) => {
  test.setTimeout(180_000);
  await instrument(page);
  const cold = await oneAdd(page);
  console.log('R235 ' + JSON.stringify({ engine: info.project.name, run: 'cold', ...cold }));
  const warm = await oneAdd(page);
  console.log('R235 ' + JSON.stringify({ engine: info.project.name, run: 'warm', ...warm }));
  // The engine's own pace, apart from the app: 20 timers of 1 ms, 20 reads awaited one by one on a scratch database, and
  // 60 puts issued at once in one transaction (as the plant's write issues its writes).
  const pace = await page.evaluate(async () => {
    let t = performance.now();
    for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 1));
    const timer = (performance.now() - t) / 20;
    const db: IDBDatabase = await new Promise((ok, no) => { const r = indexedDB.open('r235-scratch', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    const req = <T,>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    let tx = db.transaction('s', 'readwrite'); // raw-ok: its own scratch database (r235-scratch), never the vault: times the engine
    t = performance.now();
    for (let i = 0; i < 20; i++) await req(tx.objectStore('s').get(String(i)));
    const read = (performance.now() - t) / 20;
    await new Promise((ok) => { tx.oncomplete = ok; });
    tx = db.transaction('s', 'readwrite'); // raw-ok: its own scratch database (r235-scratch), never the vault: times the engine
    t = performance.now();
    await Promise.all(Array.from({ length: 60 }, (_, i) => req(tx.objectStore('s').put({ i }, String(i))))); // raw-ok: its own scratch database (r235-scratch), never the vault: times the engine
    const put = (performance.now() - t) / 60;
    await new Promise((ok) => { tx.oncomplete = ok; });
    db.close();
    return { timer: Math.round(timer * 10) / 10, read: Math.round(read * 10) / 10, put: Math.round(put * 10) / 10 };
  });
  console.log('R235P ' + JSON.stringify({ engine: info.project.name, ...pace }));
});
