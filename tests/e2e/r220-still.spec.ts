/**
 * Round 220 (docs/REVIEW-ROUND-220.md; merge8's gate, docs/GATE-FAILURES.md): the pages of controls hold still when the
 * collection opens. Settings drew "Your own fields" only once the collection had opened, which moved everything under it
 * 109 px, and a press on "Set the passcode" that began before the move and ended after it landed on the form, not the
 * button, in WebKit (r99c 2, seen twice). /backup's count line arrived the same way and moved its buttons 26 px.
 *
 * The browser's database is held 1.5 s past its opening, so the page is measured with the collection not yet open and
 * again once it is: no control on /settings, /backup, /sync or /labels has moved on the page.
 *
 * On 1956816: /settings 13 controls moved (#lock-set 3970 -> 4079 px), /backup 2 (#bk-export 396 -> 422 px); FAILED.
 *
 * Round 280 (the layout-shift audit, tests 3): the browser's storage answers (estimate, persisted) are held with the
 * database, so they land after the first measure, never by chance between the two; and the second measure waits for
 * every read the page says it is doing ("Reading whether…", "Reading what…"). On GitHub's gate for round 279 (a85454c6)
 * this test passed only on its retry in Firefox: "#bk-file 722 -> 746", the storage line arriving between the measures.
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

/** Every visible control in the page's main, by its id or its words, and its top on the page. */
const places = () => {
  const out: Record<string, number> = {};
  const seen: Record<string, number> = {};
  for (const el of document.querySelectorAll('main button, main input, main select, main textarea, main a[href], main summary')) {
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    let k = el.id ? `#${el.id}` : `${el.tagName}:${(el.textContent || (el as HTMLInputElement).type || '').trim().slice(0, 40)}`;
    seen[k] = (seen[k] ?? 0) + 1;
    if (seen[k] > 1) k += ` (${seen[k]})`;
    out[k] = Math.round(r.top + scrollY);
  }
  return out;
};

for (const path of ['/settings', '/backup', '/sync', '/labels']) {
  test(`r220 ${path}: no control moves when the collection opens`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.addInitScript(() => {
      const open = IDBFactory.prototype.open;
      IDBFactory.prototype.open = function (this: IDBFactory, ...a: [string, number?]) {
        const req = open.apply(this, a);
        let held = true;
        req.addEventListener('success', (e) => {
          if (!held) return;
          e.stopImmediatePropagation();
          setTimeout(() => { held = false; req.dispatchEvent(new Event('success')); }, 1500);
        });
        return req;
      };
      // The storage answers, held as long as the database and a little more (round 280).
      const S = (globalThis as unknown as { StorageManager?: { prototype: Record<string, unknown> } }).StorageManager;
      for (const name of ['estimate', 'persisted']) {
        const real = S?.prototype[name] as ((...a: unknown[]) => Promise<unknown>) | undefined;
        if (!S || typeof real !== 'function') continue;
        S.prototype[name] = function (this: unknown, ...a: unknown[]) {
          const answer = real.apply(this, a);
          return new Promise((res, rej) => setTimeout(() => answer.then(res, rej), 1800));
        };
      }
    });
    await page.goto(path); await ready(page);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    expect(await page.evaluate(() => document.documentElement.dataset.collection ?? null), 'measured before the collection opens').toBeNull();
    // /sync draws its body only once sync's key is read (round 280): before, it says it is reading, and holds no control.
    if (path === '/sync') await expect(page.locator('#sync-reading')).toBeVisible();
    const before = await page.evaluate(places);
    await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
    // Every late read done (round 280): the page's own "Reading…" words gone.
    await expect(page.locator('main')).not.toContainText(/Reading (whether|what|this browser)/, { timeout: 20_000 });
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const after = await page.evaluate(places);
    const kept = Object.keys(before).filter((k) => k in after);
    if (path !== '/sync') expect(kept.length, 'controls drawn before the collection opens').toBeGreaterThan(0);
    expect(kept.filter((k) => before[k] !== after[k]).map((k) => `${k} ${before[k]} -> ${after[k]}`)).toEqual([]);
  });
}
