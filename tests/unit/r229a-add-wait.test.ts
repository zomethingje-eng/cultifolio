/**
 * Round 229 (docs/REVIEW-ROUND-229.md; docs/GATE-FAILURES.md): the guard for "Adding… held past 5 s", seen twice in a whole
 * gate. Proves, by reading the browser tests as r75h's guard reads them:
 *
 * 1. The rule finds a press of the add-plant form's Add followed by a bare wait on the plant's address (Playwright's 5 s),
 *    in each shape the tests press it (a click on the role, the shared `press`, the form's own button, Enter, "Add as
 *    typed"), and lets the helper's wait and a wait that follows no Add pass.
 * 2. No browser test waits on the plant's address after Add except through tests/e2e/helpers/added.ts (`addAndWait`,
 *    `waitAdded`, `ADD_WAIT`, which says what the form was doing when it runs out).
 * 3. The helper's wait is the one limit, set by the measurement (2.3 s on main, 3.4 s on merge7 at the worst under the
 *    gate's load): 10 s, two to four times the worst, so a real slowing still fails; an Add over 5 s is logged.
 *
 * On 580e750 (merge7): 2 FAILED, 87 bare waits after Add in 38 files (its rule run over that commit's tests/e2e); 3
 * FAILED, no helper; 1 is the rule itself.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(__dirname, '../..');
const e2e = join(root, 'tests', 'e2e');

/** A bare wait on the plant's address: `expect(x).toHaveURL(/\/plants\/\d{4}-\d{4}$/…)`. */
const BARE = /await expect\(\w+\)\.toHaveURL\(\/\\\/plants\\\/\\d\{4\}-\\d\{4\}\$\/(?:, \{ timeout: ([\d_]+) \})?\)/;
/** A press of the add-plant form's Add, in the shapes the tests use. */
const ADD = /getByRole\('button', \{ name: (?:\/\^Add\/|'Add as typed') \}\)|press\((?:page, )?add\b|button\[type=submit\]\.add|button\.add|press\('Enter'\)|addPlant\(/;

/** The lines (1-based) of `text` where Add is pressed and the next line waits on the address bare. */
function bareAfterAdd(text: string): number[] {
  const lines = text.split(/\r?\n/);
  const out: number[] = [];
  for (let i = 1; i < lines.length; i++) {
    const m = BARE.exec(lines[i]);
    if (!m) continue;
    if (m[1] && Number(m[1].replace(/_/g, '')) < 5000) continue; // a limit under 5 s is that test's point (r85k: no wait on GBIF)
    if (ADD.test(lines[i - 1])) out.push(i + 1);
  }
  return out;
}

describe('1. the rule', () => {
  it('finds a bare wait after each shape of Add, and passes the helper and a wait after no Add', () => {
    const bad = [
      "  await page.getByRole('button', { name: /^Add/ }).click();\n  await expect(page).toHaveURL(/\\/plants\\/\\d{4}-\\d{4}$/);",
      "  await press(add(page));\n  await expect(page).toHaveURL(/\\/plants\\/\\d{4}-\\d{4}$/); // base",
      "  await press(page, page.locator('form button[type=submit].add'));\n  await expect(page).toHaveURL(/\\/plants\\/\\d{4}-\\d{4}$/, { timeout: 20_000 });",
      "  await page.keyboard.press('Enter');\n  await expect(page).toHaveURL(/\\/plants\\/\\d{4}-\\d{4}$/);",
      "  await page.getByRole('button', { name: 'Add as typed' }).click();\n  await expect(page).toHaveURL(/\\/plants\\/\\d{4}-\\d{4}$/);",
      "  await addPlant(page);\n  await expect(page).toHaveURL(/\\/plants\\/\\d{4}-\\d{4}$/);"
    ];
    for (const t of bad) expect(bareAfterAdd(t), t).toEqual([2]);
    const good = [
      "  await addAndWait(page, () => page.getByRole('button', { name: /^Add/ }).click());",
      "  await page.locator('.rows a.accrow').first().click();\n  await expect(page).toHaveURL(/\\/plants\\/\\d{4}-\\d{4}$/);",
      "  await press(add(page));\n  await expect(page).toHaveURL(/\\/plants\\/\\d{4}-\\d{4}$/, { timeout: 4000 }); // base: Checking the name… until GBIF answers"
    ];
    for (const t of good) expect(bareAfterAdd(t), t).toEqual([]);
  });
});

describe('2. every wait after Add goes through the helper', () => {
  it('no browser test waits on the plant\'s address bare after Add', () => {
    const files = [...readdirSync(e2e).filter((f) => f.endsWith('.ts')).map((f) => join(e2e, f)), ...readdirSync(join(e2e, 'helpers')).filter((f) => f.endsWith('.ts')).map((f) => join(e2e, 'helpers', f))];
    expect(files.length).toBeGreaterThan(100);
    const found = files.flatMap((f) => bareAfterAdd(readFileSync(f, 'utf8')).map((n) => `${f.slice(e2e.length + 1)}:${n}`));
    expect(found).toEqual([]);
  });
});

describe('3. the helper', () => {
  it('waits ADD_WAIT, two to four times the worst measured under the gate\'s load, and logs an Add over 5 s', async () => {
    const f = join(e2e, 'helpers', 'added.ts');
    expect(existsSync(f)).toBe(true);
    const { ADD_WAIT, ADD_SLOW } = await import('../e2e/helpers/added');
    const worstMeasured = 3_419; // merge7, WebKit with the reference cut (docs/REVIEW-ROUND-229.md)
    // Room for the load, and short enough that a real slowing of Add still fails (the coordinator's 10 s).
    expect(ADD_WAIT).toBeGreaterThanOrEqual(2 * worstMeasured);
    expect(ADD_WAIT).toBeLessThanOrEqual(4 * worstMeasured);
    // An Add slower than Playwright's own default, which both sightings passed, is logged before it can fail.
    expect(ADD_SLOW).toBe(5_000);
    expect(ADD_SLOW).toBeLessThan(ADD_WAIT);
  });
});
