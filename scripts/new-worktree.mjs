// A round's worktree, ready to check and push from the first minute (round 281, 15 December 2026). Every round is built on
// a branch of its own in a worktree beside the project; made by hand, each was made a little differently, and on 15
// December three pushes were refused for it: a worktree with no node_modules (svelte-check could not load the adapter),
// one with no .svelte-kit/ (svelte-check read no tsconfig), and one with a partial node_modules of caches (45 unit test
// files failed on missing modules). This makes all of them the same way.
//
//   node scripts/new-worktree.mjs <round> [<base commit or branch>] [--corpus]
//
// From the project folder. It makes ..\cultifolio-r<round> on a new branch round-<round> from <base> (main if not given),
// links node_modules to this folder's as a junction (read only in use: never npm install inside a worktree), runs
// svelte-kit sync, and with --corpus links static\s to this folder's corpus (for a builder's dry run or a size trial that
// reads real pages; the browser suite needs none, it reads the fixtures). It prints each step and stops at the first that
// fails. It never removes anything: a folder or branch of that name already there stops it.
//
// To remove one: first `cmd /c rmdir <dir>\node_modules` (and static\s with --corpus), which removes the link and not what
// it points to; then `git worktree remove <dir>`. Never a recursive delete through a link.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const round = args.find((a) => /^\d+[a-z]?$/.test(a));
const base = args.filter((a) => !a.startsWith('--') && a !== round)[0] ?? 'main';
if (!round) { console.error('new-worktree: give the round: node scripts/new-worktree.mjs <round> [<base>] [--corpus]'); process.exit(64); }

// The main checkout (the folder that holds .git), wherever this is run from: a worktree's own node_modules is a link.
const root = resolve(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim(), '..');
const dir = resolve(root, '..', `cultifolio-r${round}`);
const branch = `round-${round}`;
const say = (s) => console.log(`new-worktree: ${s}`);
if (existsSync(dir)) { say(`${dir} is already there: nothing done`); process.exit(1); }

const git = spawnSync('git', ['worktree', 'add', '-b', branch, dir, base], { cwd: root, encoding: 'utf8' });
if (git.status !== 0) { say(`git worktree add failed: ${git.stderr.trim()}`); process.exit(1); }
say(`${dir} on ${branch}, from ${base} (${execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim()})`);

symlinkSync(join(root, 'node_modules'), join(dir, 'node_modules'), 'junction');
say(`node_modules -> ${join(root, 'node_modules')}`);

if (args.includes('--corpus')) {
  symlinkSync(join(root, 'static', 's'), join(dir, 'static', 's'), 'junction');
  say(`static\\s -> ${join(root, 'static', 's')} (the corpus: read it, never build into it from here)`);
}

const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const sync = spawnSync(npx, ['svelte-kit', 'sync'], { cwd: dir, encoding: 'utf8', shell: process.platform === 'win32' });
if (sync.status !== 0) { say(`svelte-kit sync failed:\n${sync.stdout}${sync.stderr}`); process.exit(1); }
say('svelte-kit sync: done. Ready: the pre-push hook runs svelte-check and the unit tests from here.');
