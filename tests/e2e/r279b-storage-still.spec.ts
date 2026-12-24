/**
 * Round 279: the browser's storage figures arriving move nothing. StorageFacts (/backup and /settings) drew its second
 * line only once `navigator.storage.persisted()` had answered, and its first changed from a short "Reading…" to the
 * long figure; whatever stood under it moved. On GitHub's gate for round 279 (a85454c6), r220 /backup caught it in
 * Firefox, passing only on its retry: "#bk-file 722 -> 746". The answers here are held until the test lets them go,
 * once the collection is open and the page measured, so the late answer is certain, not a matter of the machine's speed.
 *
 * Proves: on /backup and /settings, at 1280 and 360 px, the facts paragraph's height and the top of every control
 * under it are the same while the answers are awaited and once both have come.
 *
 * On 221d0a7a: FAILED (the paragraph one line taller once persisted() answered; #bk-file moved).
 */
import { test, expect } from '@playwright/test';
import { ready } from './helpers/smoke';

test.use({ serviceWorkers: 'block' });

/** The facts paragraph's height, and the top of every visible control below it in the page's main and its footer (on
 * /settings the facts are the last thing in main, so what they would move is the footer's links). */
const measure = () => {
  const facts = document.getElementById('storage-facts')!;
  const r = facts.getBoundingClientRect();
  const out: Record<string, number> = { 'facts height': Math.round(r.height) };
  const seen: Record<string, number> = {};
  for (const el of document.querySelectorAll(['main', 'footer.credits'].flatMap((w) => ['button', 'input', 'select', 'textarea', 'a[href]', 'summary'].map((c) => `${w} ${c}`)).join(', '))) {
    const b = el.getBoundingClientRect();
    if ((!b.width && !b.height) || b.top < r.bottom) continue;
    let k = el.id ? `#${el.id}` : `${el.tagName}:${(el.textContent || (el as HTMLInputElement).type || '').trim().slice(0, 40)}`;
    seen[k] = (seen[k] ?? 0) + 1;
    if (seen[k] > 1) k += ` (${seen[k]})`;
    out[k] = Math.round(b.top + scrollY);
  }
  return out;
};

for (const width of [1280, 360]) {
  for (const path of ['/backup', '/settings']) {
    test(`r279b ${path} at ${width} px: the storage figures arriving move nothing`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript(() => {
        const S = (globalThis as unknown as { StorageManager?: { prototype: Record<string, unknown> } }).StorageManager;
        if (!S) return;
        for (const name of ['estimate', 'persisted']) {
          const real = S.prototype[name] as ((...a: unknown[]) => Promise<unknown>) | undefined;
          if (typeof real !== 'function') continue;
          S.prototype[name] = function (this: unknown, ...a: unknown[]) {
            const answer = real.apply(this, a);
            if (gone) return answer; // asked again after the test let go: answered as the browser answers
            return new Promise((res, rej) => held.push(() => answer.then(res, rej)));
          };
        }
        const held: (() => void)[] = [];
        let gone = false;
        (globalThis as { r279bLetGo?: () => void }).r279bLetGo = () => { gone = true; for (const go of held.splice(0)) go(); };
      });
      await page.goto(path); await ready(page);
      // The collection open (on /settings the footer waits for it), so the answers are the only thing still to come.
      await page.locator('html[data-collection=open]').waitFor({ state: 'attached', timeout: 20_000 });
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await expect(page.locator('#storage-kept'), 'measured while the answers are awaited').toContainText("Reading this browser's answer"); // round 380's words, under a line that opens: opened below so its line is on the page
      await page.locator('#storage-says > summary').click();
      const before = await page.evaluate(measure);
      await page.evaluate(() => (globalThis as { r279bLetGo?: () => void }).r279bLetGo?.());
      await expect(page.locator('#storage-kept')).not.toContainText('Reading', { timeout: 10_000 });
      await expect(page.locator('#storage-use')).not.toContainText('Reading', { timeout: 10_000 });
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      const after = await page.evaluate(measure);
      const kept = Object.keys(before).filter((k) => k in after);
      expect(kept.length, 'the paragraph and controls under it').toBeGreaterThan(1);
      expect(kept.filter((k) => before[k] !== after[k]).map((k) => `${k} ${before[k]} -> ${after[k]}`)).toEqual([]);
    });
  }
}
