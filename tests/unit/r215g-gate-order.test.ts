/**
 * The gate's order and its early stop (5 December 2026; scripts/predeploy-order.mjs, the owner's two suggestions). A whole
 * app gate said what failed only after two hours; it now prints each failure as it lands (tests/e2e/helpers/now-reporter.ts),
 * stops once enough tests have failed on their retry, and runs first the spec files the round changed and those the last
 * gate failed.
 * Before (dc33561): no stop count, no first files, and the config had no such reporter; every check below FAILED for
 * want of the module.
 */
import { describe, it, expect, vi } from 'vitest';
import { specsOf, firstFiles, globsOf, stopAfter, BUDGET_SPECS } from '../../scripts/predeploy-order.mjs';
import { existsSync } from 'node:fs';

describe('r215g 1: which spec files run first', () => {
  it('only spec files directly under tests/e2e, once each, in order', () => {
    expect(specsOf(['src/lib/a.ts', 'tests/e2e/r1-b.spec.ts', 'tests\\e2e\\r1-a.spec.ts', 'tests/e2e/helpers/x.ts', 'tests/e2e/r1-b.spec.ts', 'tests/unit/r1.test.ts'])).toEqual(['tests/e2e/r1-a.spec.ts', 'tests/e2e/r1-b.spec.ts']);
  });
  it('the changed and the last failed together, leaving out a file since deleted', () => {
    const exists = (p: string) => p !== 'tests/e2e/gone.spec.ts';
    expect(firstFiles({ changed: ['tests/e2e/r2.spec.ts', 'tests/e2e/gone.spec.ts'], failed: ['tests/e2e/r1.spec.ts', 'tests/e2e/r2.spec.ts'], exists, budget: [] })).toEqual(['tests/e2e/r1.spec.ts', 'tests/e2e/r2.spec.ts']);
    expect(firstFiles({ changed: [], failed: [], exists, budget: [] })).toEqual([]);
  });
  // 6 December 2026 (the owner's rules after merge6): r80u's file count, r62a's shift and r156b's first screen broke in
  // merge6 with none of their files changed, and each was found only in the second pass. Before: firstFiles had no
  // budget list and BUDGET_SPECS did not exist; both checks below FAILED.
  it('the budget specs run first even when nothing changed and nothing failed, each once, and every one exists', () => {
    const all = () => true;
    expect(firstFiles({ changed: [], failed: [], exists: all })).toEqual([...BUDGET_SPECS].sort());
    expect(firstFiles({ changed: ['tests/e2e/r80u-offline.spec.ts'], failed: [], exists: all }).filter((f) => f.endsWith('r80u-offline.spec.ts'))).toHaveLength(1);
    for (const f of ['r62a-interface', 'r80u-offline', 'r156b-first-screen']) expect(BUDGET_SPECS).toContain(`tests/e2e/${f}.spec.ts`);
    for (const f of BUDGET_SPECS) expect(existsSync(f), f).toBe(true);
  });
  it('each file matched by its own name, so the second pass leaves out exactly those', () => {
    expect(globsOf(['tests/e2e/r161a-growers-look.spec.ts'])).toEqual(['**/r161a-growers-look.spec.ts']);
  });
});

describe('r215g 2: when the gate stops early', () => {
  it('the smoke tier at the first real failure, a whole tier at the tenth, a bare run never', () => {
    expect(stopAfter('smoke', [])).toBe(1);
    expect(stopAfter('app', [])).toBe(10);
    expect(stopAfter('launch', [])).toBe(10);
    expect(stopAfter(null, [])).toBe(0);
  });
  it('--stop-after sets another count, 0 none; a bad count is refused; Playwright\'s own option is left to it', () => {
    expect(stopAfter('app', ['--stop-after=3'])).toBe(3);
    expect(stopAfter('smoke', ['--stop-after=0'])).toBe(0);
    expect(() => stopAfter('app', ['--stop-after=x'])).toThrow(/whole number/);
    expect(stopAfter('app', ['--max-failures=2'])).toBeNull();
  });
});

describe('r215g 3: the config as each pass loads it', () => {
  // The config read as Playwright reads it, under each pass's settings: what it does, not how it is spelt.
  async function configWith(vars: Record<string, string | undefined>) {
    const keep = { ...process.env };
    Object.assign(process.env, vars);
    for (const [k, v] of Object.entries(vars)) if (v === undefined) delete process.env[k];
    vi.resetModules();
    try { return (await import('../../playwright.config')).default as { testMatch?: string[]; testIgnore?: string[]; reporter: unknown[]; webServer: Array<{ command: string }> }; }
    finally { process.env = keep; }
  }
  it('a bare run: every file, built first, and failures reported as they land', async () => {
    const c = await configWith({ PW_FIRST_FILES: undefined, PW_REST_FILES: undefined, PW_SKIP_BUILD: undefined });
    expect(c.testMatch).toBeUndefined();
    expect(c.testIgnore).toBeUndefined();
    expect(c.webServer[0].command.startsWith('npm run build && ')).toBe(true);
    expect(c.reporter.map((r) => (r as string[])[0])).toContain('./tests/e2e/helpers/now-reporter.ts');
  });
  it("the first pass runs only its files; the second leaves them out and serves the first pass's build", async () => {
    const first = await configWith({ PW_FIRST_FILES: '**/a.spec.ts,**/b.spec.ts' });
    expect(first.testMatch).toEqual(['**/a.spec.ts', '**/b.spec.ts']);
    const rest = await configWith({ PW_REST_FILES: '**/a.spec.ts,**/b.spec.ts', PW_SKIP_BUILD: '1' });
    expect(rest.testIgnore).toEqual(['**/a.spec.ts', '**/b.spec.ts']);
    expect(rest.testMatch).toBeUndefined();
    expect(rest.webServer[0].command.startsWith('node scripts/dev/fresh-state.mjs')).toBe(true);
  });
});
