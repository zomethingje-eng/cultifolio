/**
 * One engine at a time on a species the tests share (round 213).
 *
 * Every engine's run of the browser suite talks to the one test server, so a serial file that walks a species through
 * exact states (no report, one, three) and takes reports down to begin, run in five engines side by side, took the other
 * engines' reports down mid-test (r141b, 5 December). Its engines now take turns: the file takes a named lock in
 * `beforeAll` and gives it back in `afterAll`, which Playwright runs even when a test fails. Every engine still runs
 * every test; each waits for the others' turns.
 *
 * The lock is a file made with O_EXCL (`wx`): only one taker can create it, across worker processes and engines. It lives
 * under the run's output folder (`test-results/.locks/`), which Playwright empties at the start of every run, so no lock
 * outlives the run that took it. A lock older than `staleMs` (longer than the file's worst serial run) is one whose holder
 * died without its afterAll: it is broken, and the breaking is logged with whose it was.
 *
 * The wait has its own time: call `test.setTimeout` in the beforeAll above the call, so a long wait never eats a test's.
 *
 * Round 233 (docs/REVIEW-ROUND-233.md): on Windows, creating the lock while the last holder's copy is still being deleted
 * (its unlink done, a handle still open, a scanner reading it) answers EPERM, or EBUSY, not EEXIST, and the taker threw
 * (r213g 1 in a whole unit run, 7 December). Those two are read as "still being deleted": looked at again every `pollMs`,
 * for at most `busyMs` in a row (2 s), then the taker fails naming the code. Any other error is thrown as it was.
 */
import { open, readFile, unlink, mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

export type Held = { release: () => Promise<void> };
export type ExclusiveOptions = {
  /** The folder the locks live in: the run's output folder's `.locks`. */
  dir: string;
  /** Who is asking, written into the lock and named in any log (the project and file). */
  owner: string;
  /** How long to wait for the lock before failing. */
  waitMs: number;
  /** A lock older than this is broken: longer than the file's worst serial run. */
  staleMs: number;
  /** How often to look again while waiting. */
  pollMs?: number;
  /** Where a broken lock is said. */
  log?: (line: string) => void;
  /** How long in a row the lock's file may answer EPERM or EBUSY (still being deleted) before the taker fails: 2 s. */
  busyMs?: number;
  /** The open the lock is made with (a test's stand-in; by default node's). */
  openFile?: typeof open;
};

/** The codes Windows answers for a file still being deleted, where elsewhere the create would answer EEXIST or succeed. */
const DELETING = new Set(['EPERM', 'EBUSY']);

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Takes the lock `name`, waiting for it; resolves with its release. Throws when `waitMs` passes without it. */
export async function exclusive(name: string, o: ExclusiveOptions): Promise<Held> {
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`a lock's name is lower-case letters, digits and hyphens: ${name}`);
  await mkdir(o.dir, { recursive: true });
  const path = join(o.dir, `${name}.lock`);
  const token = randomUUID();
  const log = o.log ?? ((line: string) => console.warn(line));
  const until = Date.now() + o.waitMs;
  const openFile = o.openFile ?? open;
  let busySince: number | null = null;
  for (;;) {
    try {
      const f = await openFile(path, 'wx');
      try { await f.writeFile(JSON.stringify({ token, owner: o.owner, at: new Date().toISOString(), pid: process.pid })); } finally { await f.close(); }
      return {
        release: async () => {
          // Only one's own: a lock broken as stale and taken by another is theirs now.
          const held = await readFile(path, 'utf8').catch(() => '');
          if (held.includes(token)) await unlink(path).catch(() => undefined);
        }
      };
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code ?? '';
      if (DELETING.has(code)) {
        busySince ??= Date.now();
        const busy = Date.now() - busySince;
        if (busy >= (o.busyMs ?? 2000) || Date.now() >= until) throw new Error(`exclusive: ${o.owner} could not create the lock ${name}: ${code} for ${(busy / 1000).toFixed(1)} s (the file still being deleted, or held open by another program)`, { cause: e });
        await sleep(o.pollMs ?? 250);
        continue;
      }
      if (code !== 'EEXIST') throw e;
      busySince = null;
    }
    const age = await stat(path).then((s) => Date.now() - s.mtimeMs, () => null);
    if (age !== null && age > o.staleMs) {
      const was = await readFile(path, 'utf8').catch(() => '(unreadable)');
      await unlink(path).catch(() => undefined); // another waiter may break it first: either way the next try decides
      log(`exclusive: the lock ${name} was ${Math.round(age / 1000)} s old, past ${Math.round(o.staleMs / 1000)} s, and was broken for ${o.owner}; it was ${was}`);
      continue;
    }
    if (Date.now() >= until) throw new Error(`exclusive: ${o.owner} waited ${Math.round(o.waitMs / 1000)} s for the lock ${name} and did not get it`);
    await sleep(o.pollMs ?? 250);
  }
}
