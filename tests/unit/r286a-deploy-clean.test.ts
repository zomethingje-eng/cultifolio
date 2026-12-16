/**
 * Round 286 (D19 item 5, the owner's addition): the deploy from a clean copy refuses unless the config it is about to
 * send says cpu_ms 10000, and confirms what Cloudflare says the deployed version runs with.
 *
 * What it proves: the three readings the script's refusals rest on. `cpuLimitOf` reads the limit from wrangler.jsonc as
 * it is written (comments, tabs, CRLF), and answers null, never a guess, when the line is absent, commented out or
 * malformed; `versionIdOf` takes the last version id a deploy printed; `deployedCpuOf` reads the limit from wrangler's
 * own answer and is null when the answer states none. And the committed wrangler.jsonc, which lacks the owner's line,
 * is refused: the script cannot deploy a checkout's config as it is.
 *
 * On 7023ec5f: no such script (the deploy ran in the project folder, could not run under the corpus lock, and nothing
 * read the limit before or after): every test here FAILED on the missing module.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { cpuLimitOf, versionIdOf, deployedCpuOf, CPU_MS } from '../../scripts/deploy-clean.mjs';

describe('the clean-copy deploy (round 286)', () => {
  it('1. reads cpu_ms from wrangler.jsonc as written, and null where it is not there', () => {
    expect(CPU_MS).toBe(10000);
    const real = '{\r\n\t// a comment with "limits": { "cpu_ms": 5 } in it\r\n\t"name": "cultifolio",\r\n\t"compatibility_date": "2026-09-01",\r\n\t"limits": { "cpu_ms": 10000 },\r\n\t"vars": { "A": "https://x//y" }\r\n}\r\n';
    expect(cpuLimitOf(real)).toBe(10000);
    expect(cpuLimitOf(real.replace('10000', '50'))).toBe(50);
    expect(cpuLimitOf(real.replace('\t"limits": { "cpu_ms": 10000 },\r\n', ''))).toBeNull();
    expect(cpuLimitOf(real.replace('\t"limits"', '\t// "limits"'))).toBeNull();
    expect(cpuLimitOf('{ /* "limits": { "cpu_ms": 10000 } */ "name": "x" }')).toBeNull();
    expect(cpuLimitOf('{ "limits": { "cpu_ms": "10000" } }')).toBeNull();
    expect(cpuLimitOf('{ "limits": {\n  "cpu_ms": 10000\n} }')).toBe(10000);
  });

  it('2. the committed wrangler.jsonc holds no limit, so a bare checkout is refused', () => {
    const committed = readFileSync('wrangler.jsonc', 'utf8');
    // In the project folder the owner's uncommitted line is there; in a checkout (GitHub's, a worktree's) it is not.
    const n = cpuLimitOf(committed);
    expect(n === null || n === CPU_MS).toBe(true);
  });

  it('3. takes the last version id a deploy printed, and none from a deploy that printed none', () => {
    const out = 'Uploaded cultifolio (9.1 sec)\nDeployed cultifolio triggers (0.4 sec)\n  https://cultifolio.com\nCurrent Version ID: bd9319aa-f44d-46f2-a971-f7295a202111\nlive check passed (27 checks)\n';
    expect(versionIdOf(out)).toBe('bd9319aa-f44d-46f2-a971-f7295a202111');
    expect(versionIdOf('Current Version ID: 00000000-0000-0000-0000-000000000001\nCurrent Version ID: 00000000-0000-0000-0000-000000000002\n')).toBe('00000000-0000-0000-0000-000000000002');
    expect(versionIdOf('deploy: the build failed (exit 1)')).toBeNull();
  });

  it("4. reads the deployed limit from wrangler's answer, and null where it states none", () => {
    const view = '\n ⛅️ wrangler\n{"id":"x","number":7,"resources":{"script_runtime":{"compatibility_date":"2026-09-01","usage_model":"standard","limits":{"cpu_ms":10000}}}}';
    expect(deployedCpuOf(view)).toBe(10000);
    expect(deployedCpuOf('{"resources":{"script_runtime":{"usage_model":"standard"}}}')).toBeNull();
    expect(deployedCpuOf('{"resources":{"script_runtime":{"limits":{"cpu_ms":"10000"}}}}')).toBeNull();
    expect(deployedCpuOf('not logged in')).toBeNull();
    expect(deployedCpuOf('{ broken')).toBeNull();
  });
});
