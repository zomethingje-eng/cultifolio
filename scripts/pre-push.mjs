// The checks before a push (the owner's question of 15 December 2026, "how can we do better"): svelte-check, then the
// whole unit suite (about five minutes together), in the tree being pushed. A push that fails either is refused, so a
// type error or a site-wide rule (every key on /about, the cap on fixed waits) is found here, not on GitHub after a
// round has been stacked on it. Two of 15 December's five gate errors were of this kind.
//
// Run by .git/hooks/pre-push (node scripts/install-hooks.mjs writes it). It runs nothing, and says so, while a gate runs
// on this PC (node running predeploy.mjs, in any tree; a run beside a gate caused round 243's retry-passes); then GitHub's checks run is the check, read with node scripts/gh-wait.mjs <commit> before anything is stacked on
// the commit or a gate started on it. CULTIFOLIO_PUSH_UNCHECKED=1 skips it, named in the output, for a push of docs alone.
//
// Round 350t: while corpus-step.lock is held (a daily run's step) it refuses the push (exit 1) and says to push after the
// lock clears. Until then it ran nothing and exited 0, so the push went up with none of its checks run and nothing
// said it but one line. PUSH_UNDER_LOCK=1 lets such a push go unchecked, as before, and the line names it.
//
// Round 287: it holds the PC's lease (scripts/pc-lease.mjs) while it checks, and waits its turn where another run holds
// it: on 16 December two hooks started two seconds apart, each having looked for the other, and a suite beside another
// session's build ran two tests out of time. It waits up to 45 minutes (PC_LEASE_WAIT_MIN), then refuses the push and says
// who holds the PC: it never runs beside, and never passes a push it did not check. Each run's part of the log ends
// with an "=== end" line, so one run's lines are not read as another's.
//
// Round 408: each check has a time limit, 15 minutes (PRE_PUSH_MAX_MIN), three times what the unit suite takes. On 25
// December a test's program hung as it closed and the push waited 46 minutes on it, saying nothing. Past the limit what
// is still running is named, it is stopped, and the push is refused.
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { take } from './pc-lease.mjs';
import { runLimited } from './run-limited.mjs';

const MARK = join(tmpdir(), 'cultifolio-gate-running.json');
// Every run's whole output kept (15 December: the first push through the hook failed one unit test that passed on the
// next run, and which one was not known): <tmp>/cultifolio-pre-push.log, appended, each run headed by its time and tree.
const LOG = join(tmpdir(), 'cultifolio-pre-push.log');
const say = (s) => { console.log(`pre-push: ${s}`); appendFileSync(LOG, `pre-push: ${s}\n`); };
appendFileSync(LOG, `\n=== ${new Date().toISOString()} ${process.cwd()}\n`);

function gateRunning() {
  // A gate on this PC, by its process (any tree, any session's): node running predeploy.mjs.
  if (process.platform === 'win32') {
    const r = spawnSync('powershell', ['-NoProfile', '-Command', "(Get-CimInstance Win32_Process -Filter \"Name='node.exe'\") | Where-Object { $_.CommandLine -match 'predeploy\\.mjs' } | ForEach-Object { \"$($_.ProcessId) $($_.CommandLine)\" }"], { encoding: 'utf8' });
    const line = (r.stdout ?? '').split(/\r?\n/).find((l) => /predeploy\.mjs/.test(l));
    if (line) return { pid: Number(line.split(' ')[0]), cwd: 'a predeploy run', started: 'its start' };
  }
  if (!existsSync(MARK)) return null;
  try {
    const m = JSON.parse(readFileSync(MARK, 'utf8'));
    process.kill(m.pid, 0); // throws if the process is gone: a marker left by a gate that died is not a gate
    return m;
  } catch { return null; }
}

if (process.env.CULTIFOLIO_PUSH_UNCHECKED === '1') { say('skipped (CULTIFOLIO_PUSH_UNCHECKED=1): read GitHub\'s checks run before stacking on this commit'); process.exit(0); }
const g = gateRunning();
if (g) { say(`a gate is running on this PC (pid ${g.pid}, ${g.cwd}, since ${g.started}): nothing run beside it; read GitHub's checks run (node scripts/gh-wait.mjs <commit>) before stacking on this commit`); process.exit(0); }
for (const lock of ['corpus-step.lock', join('..', 'Cultifolio v3', 'corpus-step.lock')]) {
  if (!existsSync(lock)) continue;
  if (process.env.PUSH_UNDER_LOCK === '1') { say(`corpus-step.lock is held: nothing run (PUSH_UNDER_LOCK=1): pushing unchecked; read GitHub's checks run (node scripts/gh-wait.mjs <commit>) before stacking on this commit`); process.exit(0); }
  say(`push refused: corpus-step.lock is held (${lock}), so nothing could be checked. Push again after the lock clears, or set PUSH_UNDER_LOCK=1 to push unchecked`);
  appendFileSync(LOG, `=== end ${new Date().toISOString()} ${process.cwd()}: refused\n`);
  process.exit(1);
}
const waitMin = Math.max(0.01, Number(process.env.PC_LEASE_WAIT_MIN) || 45);
const lease = await take(`the pre-push checks of ${process.cwd()}`, { say, forMs: waitMin * 60_000, everyMs: Math.min(10_000, waitMin * 60_000) });
const end = (code, line) => { say(line); lease.release(); appendFileSync(LOG, `=== end ${new Date().toISOString()} ${process.cwd()}: ${code === 0 ? 'passed' : 'refused'}\n`); process.exit(code); };
process.on('exit', () => lease.release());
if (!lease.held) end(1, `push refused: the PC was still held after ${waitMin} minutes${lease.by ? ` (pid ${lease.by.pid}, ${lease.by.what})` : ''}; nothing was checked. Push again when it is free (node scripts/pc-lease.mjs who)`);
if (lease.waitedMs > 1000) say(`the PC is free after ${Math.round(lease.waitedMs / 1000)} s`);
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
// Git runs this hook through its own shell, whose PATH puts Git Bash's GNU tar first; GNU tar does not read zips, and 33
// unit tests that read zipped downloads fail (CLAUDE.md: run the gate from PowerShell). Windows' own tar (bsdtar, in
// System32) reads them, so System32 goes first, as it is in PowerShell (15 December: the hook's first two runs).
const env = { ...process.env };
// Git runs a hook with its own variables set (from a linked worktree, GIT_DIR at least), and tests that make a repository
// of their own in a temporary folder (r267a, r89c) would send their git commands to the tree being pushed. UX-4 found it
// on 15 December pushing rounds 277 and 278 from a worktree: "fatal: this operation must be run in a work tree".
for (const k of Object.keys(env)) if (/^GIT_(DIR|WORK_TREE|INDEX_FILE|PREFIX|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|COMMON_DIR|QUARANTINE_PATH)$/i.test(k)) delete env[k];
if (process.platform === 'win32') {
  const key = Object.keys(env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH';
  env[key] = `${join(env.SystemRoot ?? 'C:\\Windows', 'System32')};${env[key] ?? ''}`;
}
const maxMin = Math.max(0.01, Number(process.env.PRE_PUSH_MAX_MIN) || 15);
const run = async (what, args) => {
  say(what);
  const t = Date.now();
  const r = await runLimited(npx, args, { limitMs: maxMin * 60_000, shell: process.platform === 'win32', env });
  const out = r.out;
  appendFileSync(LOG, out);
  if (r.cut) say(`${what}: stopped after ${maxMin} minutes, still running then:\n${r.cut.map((l) => `    ${l.slice(0, 300)}`).join('\n')}`);
  if (r.status !== 0) console.log(out.split(/\r?\n/).filter((l) => /FAIL|✗|×|AssertionError|Error:|❯ tests|Test Files|Tests /.test(l)).slice(0, 40).join('\n'));
  say(`${what}: ${r.status === 0 ? 'passed' : 'FAILED'} (${Math.round((Date.now() - t) / 1000)} s)`);
  return r.status === 0;
};
// As `npm run check` does: a fresh worktree has no .svelte-kit/ until svelte-kit sync writes it, and svelte-check then
// reads no tsconfig (round 281's own first push, 15 December).
if (!await run('svelte-kit sync', ['svelte-kit', 'sync'])) end(1, 'push refused: svelte-kit sync failed');
if (!await run('svelte-check', ['svelte-check', '--tsconfig', './tsconfig.json', '--threshold', 'error'])) end(1, 'push refused: svelte-check has errors');
if (!await run('the unit tests', ['vitest', 'run', '--reporter=dot'])) end(1, 'push refused: a unit test failed');
end(0, `svelte-check and the unit tests passed: pushing (the whole output: ${LOG})`);
