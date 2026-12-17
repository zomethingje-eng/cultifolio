/**
 * Round 306: the gate's "A tar that reads zips" step does not fail on a package source that is not ours.
 *
 * What it proves: in gate.yml and checks.yml the install of libarchive-tools is not chained on `apt-get update`
 * ending clean, so one refused source (the runner image's own extra sources) cannot fail a shard before any test runs;
 * the install is still tried three times and still fails the step if bsdtar cannot be had.
 *
 * On a0491991: FAILED ("apt-get update ... && sudo apt-get install" in both files). Round 301's gate on be189cdf lost
 * Firefox 2/3 so on 17 December 2026 (run 50063683620): packages.microsoft.com answered 403 three times; no test ran.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const wf = (name: string): string => readFileSync(`.github/workflows/${name}`, 'utf8');

describe('r306a: a refused package source does not fail the gate', () => {
  for (const name of ['gate.yml', 'checks.yml']) {
    it(`${name}: the install is not chained on the update, and is still the test`, () => {
      const y = wf(name);
      const step = y.slice(y.indexOf('A tar that reads zips'), y.indexOf('- run: npm ci'));
      expect(step.length).toBeGreaterThan(200);
      expect(step).not.toMatch(/apt-get update[^\n]*&&\s*sudo apt-get install/);
      expect(step).toMatch(/apt-get update[^\n]*\|\| echo/);
      expect(step).toMatch(/sudo apt-get install -y -q -o Acquire::Retries=3 libarchive-tools && break/);
      expect(step).toMatch(/\[ "\$i" = 3 \] && exit 1/);
      expect(step).toMatch(/command -v bsdtar/);
    });
  }
});
