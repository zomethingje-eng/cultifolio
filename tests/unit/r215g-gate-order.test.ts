/**
 * The gate's order and its early stop (5 December 2026; scripts/predeploy-order.mjs, the owner's two suggestions). A whole
 * app gate said what failed only after two hours; it now prints each failure as it lands (tests/e2e/helpers/now-reporter.ts),
 * stops once enough tests have failed on their retry, and runs first the spec files the round changed and those the last
 * gate failed.
 * Before (dc33561): no stop count, no first files, and the config had no such reporter; every check below FAILED for
 * want of the module.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { specsOf, firstFiles, globsOf, stopAfter } from '../../scripts/predeploy-order.mjs';

describe('r215g 1: which spec files run first', () => {
  it('only spec files directly under tests/e2e, once each, in order', () => {
    expect(specsOf(['src/lib/a.ts', 'tests/e2e/r1-b.spec.ts', 'tests\\e2e\\r1-a.spec.ts', 'tests/e2e/helpers/x.ts', 'tests/e2e/r1-b.spec.ts', 'tests/unit/r1.test.ts'])).toEqual(['tests/e2e/r1-a.spec.ts', 'tests/e2e/r1-b.spec.ts']);
  });
  it('the changed and the last failed together, leaving out a file since deleted', () => {
    const exists = (p: string) => p !== 'tests/e2e/gone.spec.ts';
    expect(firstFiles({ changed: ['tests/e2e/r2.spec.ts', 'tests/e2e/gone.spec.ts'], failed: ['tests/e2e/r1.spec.ts', 'tests/e2e/r2.spec.ts'], exists })).toEqual(['tests/e2e/r1.spec.ts', 'tests/e2e/r2.spec.ts']);
    expect(firstFiles({ changed: [], failed: [], exists })).toEqual([]);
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

describe('r215g 3: the run is wired to them', () => {
  const config = readFileSync('playwright.config.ts', 'utf8');
  const script = readFileSync('scripts/predeploy.mjs', 'utf8');
  it('the config reports failures as they land and reads the two passes\' files', () => {
    expect(config).toMatch(/\['\.\/tests\/e2e\/helpers\/now-reporter\.ts'\]/);
    expect(config).toMatch(/testMatch: FIRST/);
    expect(config).toMatch(/testIgnore: REST/);
    expect(config).toMatch(/PW_SKIP_BUILD \? '' : 'npm run build && '/);
  });
  it('the script passes the stop as its own option and runs the first files before the rest', () => {
    expect(script).toMatch(/--max-failures=\$\{stop\}/);
    expect(script).toMatch(/PW_FIRST_FILES: globsOf\(first\)/);
    expect(script).toMatch(/PW_REST_FILES: globsOf\(first\)\.join\(','\), PW_SKIP_BUILD: '1'/);
  });
});
