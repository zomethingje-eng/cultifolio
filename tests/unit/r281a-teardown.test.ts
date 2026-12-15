/**
 * Round 281: every unit test file that starts the mount helper's browser gives its teardown a minute. Closing a browser
 * and its Vite server is teardown, and under the whole suite's load it can pass Vitest's ten seconds: round 168 found it
 * so and gave the files of then 60 s; round 268's r268a was written later without it and failed so once on 15 December
 * ("Hook timed out in 10000ms" in its teardown), passing alone and on the next run.
 *
 * On cc49e29f: tests/unit/r268a-kit.test.ts gave its teardown Vitest's default of ten seconds (FAILED).
 */
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('r281a: the mount helper\'s teardown has its minute', () => {
  it('no teardown of the mount helper left at the default timeout', () => {
    const bare: string[] = [];
    for (const f of readdirSync('tests/unit').filter((x) => /\.test\.ts$/.test(x))) {
      const text = readFileSync(join('tests/unit', f), 'utf8');
      if (/afterAll\(\s*stopMounting\s*\)/.test(text)) bare.push(f);
    }
    expect(bare).toEqual([]);
  });
});
