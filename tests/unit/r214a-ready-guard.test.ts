/**
 * Round 214 (the owner's rule of 6 December 2026, b; docs/REVIEW-ROUND-214.md). Every browser test waits for the page to
 * have started (`ready(page)`, `html[data-ready]`) after a goto and before it taps, fills or checks, unless the test runs
 * with JavaScript off on purpose. Before the page starts a button does nothing and a bound field drops what is typed, so a
 * test that acts too soon passes or fails on how fast the machine is (smoke-3:169 and 1640, round 208's scan).
 *
 * Proves:
 * 1. The scan finds an action after a goto with no wait, accepts one with `ready(…)` or a `data-ready` wait between, and
 *    leaves out a test that turns JavaScript off.
 * 2. No spec file has more such places than it had when the rule came (BASELINE): a new spec has none, and a spec that
 *    gains one fails here. A file that loses some must lower its number here, so the count only falls.
 * 3. (Round 216, docs/REVIEW-ROUND-216.md.) No spec reads the page with a read that does not retry (textContent,
 *    evaluate, boundingBox, count() and their kin) after a goto before the page has started, unless the goto is marked:
 *    the server's HTML read on purpose, or a page that never starts. On c56b2232: 3 FAILED in 16 files, 42 places.
 *
 * On d26afde: FAILED (no such test). The places counted in BASELINE were the backlog, cleared on 7 December (on a7b0df7,
 * the specs as they were and an empty BASELINE, 2 FAILED in each of the ten files that held them).
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

/** An action that needs the page to have started. `.check(` is the checkbox's, not an assertion. */
const ACT = /\.(click|dblclick|fill|check|uncheck|press|pressSequentially|tap|selectOption|type|setInputFiles|dragTo|hover)\(|\.(keyboard|mouse|touchscreen)\./;
/** Round 216: a read that does not retry, and so reads whatever is there at that moment. An `expect(locator)` assertion
 *  retries, but it is not a wait for the start: on smoke-4:133 the tab bar was visible before the page started, and the
 *  read after it met the fallback menu's second Today link. */
const READ = /\.(textContent|innerText|innerHTML|inputValue|getAttribute|boundingBox|isVisible|isHidden|isChecked|isEnabled|isDisabled|isEditable|allTextContents|allInnerTexts|evaluate|evaluateHandle|\$eval|\$\$eval|screenshot|title|content)\(|\.count\(\)/;
/** A wait for the start: ready(), its mark, or another mark the app sets on <html> once it has started (data-collection,
 *  data-worker). */
const WAIT = /ready\(|data-ready|html\[data-/;
const JS_OFF = /javaScriptEnabled:\s*false/;
/** A goto marked so acts before the start on purpose: a page with JavaScript off made by a helper, or a test of the
 *  fallbacks themselves (r214b); or, from round 299, a page whose late parts' code a test holds back on purpose, the page
 *  started and its ready mark waiting for them (r299a). */
const ON_PURPOSE = /\/\/ (JavaScript off|before the start|the server's HTML|the late parts held), on purpose/;
const TEST_START = /^\s*test(\.\w+)?\(/;

/** The lines (1-based, "goto->action") where a goto is followed by an action (or, with 'read', a read that does not
 *  retry) before any wait, in tests that run JavaScript. */
export function unready(src: string, kind: 'act' | 'read' = 'act'): string[] {
  const WHAT = kind === 'act' ? ACT : READ;
  const L = src.split('\n');
  const starts = L.map((l, i) => (TEST_START.test(l) ? i : -1)).filter((i) => i >= 0);
  const fileOff = L.some((l) => /^test\.use\(.*javaScriptEnabled:\s*false/.test(l));
  const out: string[] = [];
  for (let i = 0; i < L.length; i++) {
    const m = L[i].match(/\w+\.goto\(/);
    if (!m) continue;
    const rest = L[i].slice(L[i].indexOf(m[0]));
    if (WAIT.test(rest) || ON_PURPOSE.test(L[i])) continue;
    if (/\.goto\(\s*['"`]about:blank/.test(rest)) continue; // a page away from the app, which never starts (r69x X2)
    let at = 0;
    for (let j = i; j < Math.min(L.length, i + 40); j++) {
      const line = j === i ? rest.replace(/^[^;]*;/, '') : L[j];
      if (j > i && (TEST_START.test(line) || /^\}\);/.test(line))) break;
      if (WAIT.test(line)) break;
      if (j > i && /\.goto\(/.test(line)) break;
      if (WHAT.test(line)) { at = j + 1; break; }
    }
    if (!at) continue;
    const s = [...starts].reverse().find((k) => k <= i) ?? 0;
    const e = starts.find((k) => k > i) ?? L.length;
    if (fileOff || JS_OFF.test(L.slice(s, e).join('\n'))) continue;
    out.push(`${i + 1}->${at}`);
  }
  return out;
}

/** The places each spec held on 6 December 2026, when the rule came: 103 in ten files (smoke-3 49, smoke-1 27, smoke-2
 *  10, smoke-4 8, r60 3, r73p 2, r100c, r64f, r69x and r78i 1 each). Round 214's backlog (7 December) gave every one its wait, and
 *  r69x's was a goto to about:blank, a page away from the app, now left out by the scan. None is allowed now. */
const BASELINE: Record<string, number> = {};

describe('r214a 1: the scan', () => {
  it('finds a tap after a goto with no wait, and accepts one with a wait', () => {
    const bad = "test('a', async ({ page }) => {\n  await page.goto('/plants');\n  await page.getByRole('button').click();\n});\n";
    const good = "test('a', async ({ page }) => {\n  await page.goto('/plants'); await ready(page);\n  await page.getByRole('button').click();\n});\n";
    const waited = "test('a', async ({ page }) => {\n  await page.goto('/plants');\n  await page.locator('html[data-ready]').waitFor({ state: 'attached' });\n  await page.fill('#q', 'x');\n});\n";
    expect(unready(bad)).toEqual(['2->3']);
    expect(unready(good)).toEqual([]);
    expect(unready(waited)).toEqual([]);
  });
  it('leaves out a test with JavaScript off, and only that test', () => {
    const src = "test('off', async ({ browser }) => {\n  const c = await browser.newContext({ javaScriptEnabled: false });\n  const p = await c.newPage();\n  await p.goto('/');\n  await p.locator('a').click();\n});\ntest('on', async ({ page }) => {\n  await page.goto('/');\n  await page.locator('a').click();\n});\n";
    expect(unready(src)).toEqual(['8->9']);
  });
  it('leaves out a goto marked as acting before the start on purpose', () => {
    const src = "test('a', async ({ page }) => {\n  await page.goto('/'); // before the start, on purpose\n  await page.locator('summary').click();\n});\n";
    expect(unready(src)).toEqual([]);
  });
  it('leaves out a goto to about:blank, a page away from the app that never starts', () => {
    const src = "test('a', async ({ page }) => {\n  await second.goto('about:blank');\n  await page.locator('#leave').click();\n});\n";
    expect(unready(src)).toEqual([]);
  });
  it('does not read an assertion as an action', () => {
    const src = "test('a', async ({ page }) => {\n  await page.goto('/');\n  await expect(page.locator('h1')).toBeVisible();\n});\n";
    expect(unready(src)).toEqual([]);
  });
});

describe('r214a 2: no spec gains a tap before the page has started', () => {
  const dir = path.resolve('tests/e2e');
  const specs = fs.readdirSync(dir).filter((f) => f.endsWith('.spec.ts'));
  it('reads the specs', () => expect(specs.length).toBeGreaterThan(100));
  for (const f of specs) {
    it(f, () => {
      const found = unready(fs.readFileSync(path.join(dir, f), 'utf8'));
      const allowed = BASELINE[f] ?? 0;
      expect(found.length, `${f}: a goto followed by an action before ready(page), at ${found.join(', ')}; wait with ready(page) after the goto (the owner's rule of 6 December 2026, b)`).toBeLessThanOrEqual(allowed);
      expect(found.length, `${f} now holds ${found.length}: lower its number in BASELINE to that`).toBe(allowed);
    });
  }
});

describe('r214a 3 (round 216): no spec reads the page before it has started', () => {
  it('finds a read that does not retry after a goto, and not one after a wait or an assertion that waits', () => {
    const bad = "test('a', async ({ page }) => {\n  await page.goto('/plants');\n  await expect(page.locator('#tabbar')).toBeVisible();\n  const b = await page.locator('#tabbar a').boundingBox();\n});\n";
    const good = "test('a', async ({ page }) => {\n  await page.goto('/plants'); await ready(page);\n  const b = await page.locator('#tabbar a').boundingBox();\n});\n";
    const marked = "test('a', async ({ page }) => {\n  await page.locator('html[data-collection=\"open\"]').waitFor({ state: 'attached' });\n  await page.goto('/plants');\n  await page.locator('html[data-worker=\"on\"]').waitFor({ state: 'attached' });\n  await page.evaluate(() => 1);\n});\n";
    const server = "test('a', async ({ page }) => {\n  await page.goto('/'); // the server's HTML, on purpose: a meta tag\n  const d = await page.locator('meta[name=\"description\"]').getAttribute('content');\n});\n";
    const polled = "test('a', async ({ page }) => {\n  await page.goto('/');\n  await expect(page.locator('h1')).toHaveText('x');\n});\n";
    expect(unready(bad, 'read')).toEqual(['2->4']); // smoke-4:133 before round 214's backlog: Today read twice
    expect(unready(good, 'read')).toEqual([]);
    expect(unready(marked, 'read')).toEqual([]);
    expect(unready(server, 'read')).toEqual([]);
    expect(unready(polled, 'read')).toEqual([]);
    expect(unready("test('a', async ({ page }) => {\n  await page.goto('/');\n  expect(await page.locator('a').count()).toBe(2);\n});\n", 'read')).toEqual(['2->3']);
  });
  const dir = path.resolve('tests/e2e');
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.spec.ts'))) {
    it(f, () => {
      const found = unready(fs.readFileSync(path.join(dir, f), 'utf8'), 'read');
      expect(found, `${f}: a goto followed by a read that does not retry before ready(page), at ${found.join(', ')}; wait with ready(page), or mark the goto "// the server's HTML, on purpose: <why>" or "// before the start, on purpose: <why>"`).toEqual([]);
    });
  }
});

