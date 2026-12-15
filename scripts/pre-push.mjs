// The checks before a push (the owner's question of 15 December 2026, "how can we do better"): svelte-check, then the
// whole unit suite (about five minutes together), in the tree being pushed. A push that fails either is refused, so a
// type error or a site-wide rule (every key on /about, the cap on fixed waits) is found here, not on GitHub after a
// round has been stacked on it. Two of 15 December's five gate errors were of this kind.
//
// Run by .git/hooks/pre-push (node scripts/install-hooks.mjs writes it). It runs nothing, and says so, while a gate runs
// on this PC (node running predeploy.mjs, in any tree; a run beside a gate caused round 243's retry-passes) or while corpus-step.lock is
// held; then GitHub's checks run is the check, read with node scripts/gh-wait.mjs <commit> before anything is stacked on
// the commit or a gate started on it. CULTIFOLIO_PUSH_UNCHECKED=1 skips it, named in the output, for a push of docs alone.
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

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
  if (existsSync(lock)) { say(`corpus-step.lock is held: nothing run; read GitHub's checks run before stacking on this commit`); process.exit(0); }
}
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
const run = (what, args) => {
  say(what);
  const t = Date.now();
  const r = spawnSync(npx, args, { encoding: 'utf8', maxBuffer: 1 << 28, shell: process.platform === 'win32', env });
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  appendFileSync(LOG, out);
  if (r.status !== 0) console.log(out.split(/\r?\n/).filter((l) => /FAIL|✗|×|AssertionError|Error:|❯ tests|Test Files|Tests /.test(l)).slice(0, 40).join('\n'));
  say(`${what}: ${r.status === 0 ? 'passed' : 'FAILED'} (${Math.round((Date.now() - t) / 1000)} s)`);
  return r.status === 0;
};
// As `npm run check` does: a fresh worktree has no .svelte-kit/ until svelte-kit sync writes it, and svelte-check then
// reads no tsconfig (round 281's own first push, 15 December).
if (!run('svelte-kit sync', ['svelte-kit', 'sync'])) { say('push refused: svelte-kit sync failed'); process.exit(1); }
if (!run('svelte-check', ['svelte-check', '--tsconfig', './tsconfig.json', '--threshold', 'error'])) { say('push refused: svelte-check has errors'); process.exit(1); }
if (!run('the unit tests', ['vitest', 'run', '--reporter=dot'])) { say('push refused: a unit test failed'); process.exit(1); }
say(`svelte-check and the unit tests passed: pushing (the whole output: ${LOG})`);
