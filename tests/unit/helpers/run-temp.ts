/**
 * Each unit run's own temporary folder, removed when the run ends (6 December 2026: the PC's disk at 3 GB free).
 * 73 test files make folders under os.tmpdir() and 20 remove them; from 27 November to 6 December the runs left 46,969
 * folders, about 37 GB (built pages from the walk and dry-run tests, the component tests' Vite stubs, the corpus-step
 * runs). Vitest's global setup runs in the main process before any worker starts, so TEMP, TMP and TMPDIR set here are
 * what every worker's os.tmpdir() reads (Node reads them at each call) and what every process a test spawns inherits.
 * The teardown removes the folder with rmSync, which removes a link and never follows it.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Make the run's folder under the machine's temporary folder and point the three variables at it. */
export function enter(env: NodeJS.ProcessEnv = process.env, under = tmpdir()): string {
  const dir = mkdtempSync(join(under, 'cultifolio-unit-'));
  env.TEMP = dir;
  env.TMP = dir;
  env.TMPDIR = dir;
  return dir;
}

/** Remove the run's folder and put the variables back as they were. */
export function leave(dir: string, before: Pick<NodeJS.ProcessEnv, 'TEMP' | 'TMP' | 'TMPDIR'>, env: NodeJS.ProcessEnv = process.env): void {
  for (const k of ['TEMP', 'TMP', 'TMPDIR'] as const) {
    if (before[k] === undefined) delete env[k];
    else env[k] = before[k];
  }
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

/** Vitest's global setup: the returned function is its teardown. */
export default function setup(): () => void {
  const before = { TEMP: process.env.TEMP, TMP: process.env.TMP, TMPDIR: process.env.TMPDIR };
  const dir = enter();
  return () => leave(dir, before);
}
