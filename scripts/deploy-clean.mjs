// Round 286 (the owner's decision D19 of 16 December 2026, item 5): the deploy from a clean copy.
//
//   node scripts/deploy-clean.mjs [<commit>]     from the project folder; <commit> is origin/main's head if not given
//   node scripts/deploy-clean.mjs --dry-run      everything but the deploy: the copy made and checked, then the build alone
//                                              (`npm run build`), to compare with another build of the same commit
//
// Why. `node scripts/deploy.mjs` builds in the project folder, so (a) it cannot run while a corpus step holds
// corpus-step.lock, about five hours of every day, and (b) it refuses on any tracked file the folder holds changed (three
// round records were set aside by hand before every deploy of 15 and 16 December). The Worker's code reads none of that:
// static/s is kept out of the assets (static/.assetsignore), and the corpus is R2's. So the deploy is run from a copy
// that holds the commit and nothing else: a git worktree beside the project (..\cultifolio-deploy), detached at the
// commit, with node_modules linked as new-worktree.mjs links it. scripts/deploy.mjs itself runs there, unchanged: the
// gate's verdict on that very commit, the build, wrangler deploy, the live check.
//
// The one file the copy takes from the project is wrangler.jsonc, which is never committed as the project holds it:
// its `"limits": { "cpu_ms": 10000 }` is the owner's line. This refuses to deploy unless the config it is about to
// send says 10000, and after the deploy asks Cloudflare what the deployed version holds (`wrangler versions view`) and
// fails, loudly, if that is not 10000 (the owner's addition to D19).
//
// It writes nothing in the project folder while the lock is held: the record of what was deployed (.deploy-last.json)
// is kept in the copy and copied back to the project only when the lock is free.
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { existsSync, readFileSync, copyFileSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** The CPU limit the Worker must be deployed with (the owner's line in wrangler.jsonc). */
export const CPU_MS = 10000;

/** wrangler.jsonc's `limits.cpu_ms`, or null: comments and trailing commas are jsonc's, so the line is read by rule. */
export function cpuLimitOf(text) {
  const bare = text.replace(/\/\*[\s\S]*?\*\//g, '').split(/\r?\n/).map((l) => l.replace(/^\s*\/\/.*$/, '').replace(/([^:"'])\/\/.*$/, '$1')).join('\n');
  const m = /"limits"\s*:\s*\{[^{}]*?"cpu_ms"\s*:\s*(\d+)\s*[,}]/.exec(bare);
  return m ? Number(m[1]) : null;
}

/** The version wrangler deploy says it made ("Current Version ID: <uuid>"), or null. */
export function versionIdOf(output) {
  const all = [...output.matchAll(/Current Version ID:\s*([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/g)];
  return all.length ? all[all.length - 1][1] : null;
}

/** The CPU limit of a deployed version, from `wrangler versions view <id> --json`'s output, or null if it says none. */
export function deployedCpuOf(viewText) {
  const at = viewText.indexOf('{');
  if (at < 0) return null;
  try {
    const v = JSON.parse(viewText.slice(at));
    const n = v?.resources?.script_runtime?.limits?.cpu_ms;
    return typeof n === 'number' ? n : null;
  } catch { return null; }
}

const say = (s) => console.log(`deploy-clean: ${s}`);
const stop = (s) => { say(s); process.exit(1); };

async function main() {
  const git = (cwd, args) => execFileSync('git', ['--no-optional-locks', ...args], { cwd, encoding: 'utf8' }).trim();
  const root = resolve(git(process.cwd(), ['rev-parse', '--path-format=absolute', '--git-common-dir']), '..');
  const copy = resolve(root, '..', 'cultifolio-deploy');
  const locked = () => existsSync(join(root, 'corpus-step.lock'));

  // The config, before anything else: the project's, and it must say the owner's limit.
  const cfgPath = join(root, 'wrangler.jsonc');
  if (!existsSync(cfgPath)) stop(`no wrangler.jsonc in ${root}; nothing deployed`);
  const cpu = cpuLimitOf(readFileSync(cfgPath, 'utf8'));
  if (cpu !== CPU_MS) stop(`the project's wrangler.jsonc says cpu_ms ${cpu ?? 'nothing'}, not ${CPU_MS}; nothing deployed`);

  spawnSync('git', ['fetch', '-q', 'origin'], { cwd: root, stdio: 'inherit' });
  const dry = process.argv.includes('--dry-run');
  const want = git(root, ['rev-parse', '--verify', `${process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'origin/main'}^{commit}`]);
  const main = git(root, ['rev-parse', 'origin/main']);
  if (want !== main) stop(`${want.slice(0, 8)} is not origin/main's head (${main.slice(0, 8)}): only main's head is deployed; nothing deployed`);
  say(`the commit: ${want.slice(0, 8)} (origin/main)${locked() ? '; corpus-step.lock is held, so nothing is written in the project folder' : ''}`);

  // The copy: made once, then moved to the commit. Anything left in it from the last build that git tracks is put back.
  if (!existsSync(copy)) {
    say(`making the copy: ${copy}`);
    execFileSync('git', ['worktree', 'add', '--detach', copy, want], { cwd: root, stdio: 'inherit' });
  }
  if (!existsSync(join(copy, 'node_modules'))) symlinkSync(join(root, 'node_modules'), join(copy, 'node_modules'), 'junction');
  execFileSync('git', ['checkout', '-q', '--detach', '--force', want], { cwd: copy, stdio: 'inherit' });
  if (git(copy, ['rev-parse', 'HEAD']) !== want) stop('the copy is not at the commit; nothing deployed');
  copyFileSync(cfgPath, join(copy, 'wrangler.jsonc'));
  const sent = cpuLimitOf(readFileSync(join(copy, 'wrangler.jsonc'), 'utf8'));
  if (sent !== CPU_MS) stop(`the config about to be sent says cpu_ms ${sent ?? 'nothing'}, not ${CPU_MS}; nothing deployed`);
  say(`the config about to be sent: cpu_ms ${sent}`);
  // The tree must be the commit but for wrangler.jsonc (scripts/github-gate.mjs's drift allows that one file).
  const off = git(copy, ['status', '--porcelain']).split(/\r?\n/).filter(Boolean).filter((l) => !/ wrangler\.jsonc$/.test(l));
  if (off.length) stop(`the copy differs from the commit in ${off.length} path(s) (${off.slice(0, 4).join('; ')}); nothing deployed`);
  if (existsSync(join(root, '.deploy-last.json')) && !existsSync(join(copy, '.deploy-last.json'))) copyFileSync(join(root, '.deploy-last.json'), join(copy, '.deploy-last.json'));
  const sync = spawnSync('npx', ['svelte-kit', 'sync'], { cwd: copy, stdio: 'inherit', shell: true });
  if ((sync.status ?? 1) !== 0) stop('svelte-kit sync failed in the copy; nothing deployed');

  if (dry) {
    say('--dry-run: the build alone, in the copy; nothing is deployed');
    const b = spawnSync('npm', ['run', 'build'], { cwd: copy, stdio: 'inherit', shell: true });
    say((b.status ?? 1) === 0 ? `--dry-run: built ${want.slice(0, 8)} in ${copy}; nothing deployed` : '--dry-run: the build failed');
    process.exit(b.status ?? 1);
  }
  // The deploy itself, as it is, in the copy; its output is shown as it comes and kept for the version's id.
  say('node scripts/deploy.mjs, in the copy');
  let out = '';
  const code = await new Promise((done) => {
    const p = spawn('node', ['scripts/deploy.mjs'], { cwd: copy, shell: false });
    for (const s of [p.stdout, p.stderr]) s.on('data', (b) => { out += b; process.stdout.write(b); });
    p.on('close', (c) => done(c ?? 1));
    p.on('error', () => done(1));
  });
  const id = versionIdOf(out);
  if (id) {
    const view = spawnSync('npx', ['wrangler', 'versions', 'view', id, '--json'], { cwd: copy, encoding: 'utf8', shell: true });
    const live = deployedCpuOf(view.stdout ?? '');
    if (live === CPU_MS) say(`Cloudflare says version ${id} runs with cpu_ms ${live}`);
    else { say(`FAILED: Cloudflare says version ${id} runs with cpu_ms ${live ?? 'not stated'}, not ${CPU_MS}. The Worker IS deployed: set the limit and deploy again, or roll back.`); process.exit(code || 1); }
  } else if (code === 0) { say('FAILED: the deploy ended well but printed no version id, so the deployed CPU limit was not confirmed'); process.exit(1); }
  if (code !== 0) stop(`the deploy failed in the copy (exit ${code}); the lines above say where`);
  if (!locked() && existsSync(join(copy, '.deploy-last.json'))) copyFileSync(join(copy, '.deploy-last.json'), join(root, '.deploy-last.json'));
  else if (locked()) say('the lock is held: .deploy-last.json stays in the copy and is copied back by the next deploy with the lock free');
  say(`done: ${want.slice(0, 8)} is live`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
