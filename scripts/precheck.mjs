// The pre-check before a gate (the owner's speed-up of 15 December 2026): the tests that touch the files a round changed,
// run first, so that a failure costs minutes and not a gate. It is never the gate: it ends "not the gate", and the
// strict gate on the exact commit (GitHub's, and the PC's while the two are compared) is unchanged.
//
//   node scripts/precheck.mjs [--base <ref>] [--list] [--engines=all]
//
// What it picks, from `git diff --name-only <base>` and the working tree's own changes (base: the merge base with main):
//   1. the unit tests vitest finds related to the changed source files (`vitest related`), and every changed unit test;
//   2. every changed spec, in every engine (the gate pre-flight's rule: a changed spec is run in all engines first);
//   3. the specs that name a changed component, module or route: a file named as a file (Lens.svelte, '/lens-bus'),
//      a route's address (src/routes/compare/+page.svelte is '/compare'; a [param] is any segment), in Chromium and the
//      phone, or every engine with --engines=all;
//   4. a change to a file every page reads (theme.css, app.html, a +layout, the service worker, site-words) adds the
//      smoke tier (tests/e2e/smoke-tier.txt), in Chromium and the phone.
// Strict like the gate: no retries. It will not start while corpus-step.lock is held, and like any test run it is not
// run beside a gate (docs/GATE-FAILURES.md: a run beside a gate caused round 243's WebKit retry-passes).
//
// Plain Node; Playwright and vitest from the repository.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readSmoke, smokeGrep } from './smoke-tier.mjs';

/** A route file's address as a pattern: src/routes/species/[slug]/+page.svelte -> /species/[^/"'?#]+ */
export function routePattern(file) {
  const m = file.match(/^src\/routes(\/.*)?\/\+(page|layout|server|error)(\.server)?\.(svelte|ts|js)$/);
  if (!m) return null;
  const path = (m[1] ?? '').split('/').filter((s) => !/^\(.*\)$/.test(s)).map((s) => (/^\[.*\]$/.test(s) ? '[^/"\'`?#]+' : s.replace(/[.*+?^${}()|\\]/g, '\\$&'))).join('/');
  return path ? `['"\`]${path}(?:[/?#'"\`])` : null;
}

const GLOBAL = /^(src\/lib\/ui\/theme\.css|src\/app\.html|src\/routes\/\+layout\.(svelte|ts)|src\/service-worker\.ts|src\/lib\/ui\/site-words\.ts|playwright\.config\.ts)$/;

/**
 * What the pre-check runs for a list of changed files, given each spec's text (a Map of path to text).
 * @param {string[]} changed @param {Map<string, string>} text
 */
export function pick(changed, text) {
  const changedSpecs = changed.filter((f) => /^tests\/e2e\/.*\.spec\.ts$/.test(f));
  const changedUnits = changed.filter((f) => /^tests\/unit\/.*\.test\.ts$/.test(f));
  const sources = changed.filter((f) => /^src\/.*\.(svelte|ts|js|css)$/.test(f));
  /** @type {Map<string, string[]>} */
  const touching = new Map();
  const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const f of sources) {
    const pats = [];
    const name = basename(f, extname(f));
    // A file named as a file (Lens.svelte, '/lens-bus', /sheet.ts), not as a word: "sheet" is in a hundred specs' prose.
    if (!name.startsWith('+')) pats.push(new RegExp(`/${esc(name)}(?:\\.(?:svelte|ts|js|css))?['"\`]|\\b${esc(name)}\\.(?:svelte|ts|js|css)\\b`));
    const r = routePattern(f); if (r) pats.push(new RegExp(r));
    for (const [s, t] of text) if (!changedSpecs.includes(s) && pats.some((p) => p.test(t))) (touching.get(s) ?? touching.set(s, []).get(s)).push(f);
  }
  return { changedSpecs, changedUnits, sources, touching, global: changed.filter((f) => GLOBAL.test(f)) };
}

function main() {
  const args = process.argv.slice(2);
  const opt = (k) => { const i = args.findIndex((a) => a === k || a.startsWith(k + '=')); if (i < 0) return undefined; return args[i].includes('=') ? args[i].split('=')[1] : args[i + 1]; };
  const listOnly = args.includes('--list');
  const allEngines = opt('--engines') === 'all';
  if (existsSync('corpus-step.lock')) { console.error('precheck: corpus-step.lock is held (a corpus or builder step is running); nothing run.'); process.exit(2); }
  const git = (...a) => execFileSync('git', ['--no-optional-locks', ...a], { encoding: 'utf8' }).trim();
  const base = opt('--base') ?? git('merge-base', 'HEAD', 'origin/main');
  const changed = [...new Set([...git('diff', '--name-only', base).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')].filter(Boolean))].filter((f) => existsSync(f));
  console.log(`precheck: ${changed.length} files changed since ${base.slice(0, 8)}`);
  const specs = readdirSync('tests/e2e').filter((f) => f.endsWith('.spec.ts')).map((f) => `tests/e2e/${f}`);
  const { changedSpecs, changedUnits, sources, touching, global } = pick(changed, new Map(specs.map((x) => [x, readFileSync(x, 'utf8')])));
  console.log(`  unit: ${changedUnits.length} changed, and those related to ${sources.length} source files`);
  console.log(`  specs changed (every engine): ${changedSpecs.length ? changedSpecs.join(' ') : 'none'}`);
  console.log(`  specs that name a changed file (${allEngines ? 'every engine' : 'Chromium and the phone'}): ${touching.size}`);
  for (const [s, fs] of touching) console.log(`    ${s}  <- ${fs.slice(0, 3).join(', ')}${fs.length > 3 ? ` and ${fs.length - 3} more` : ''}`);
  console.log(`  smoke tier: ${global.length ? `yes (${global.join(', ')})` : 'no'}`);
  if (listOnly) process.exit(0);

  const run = (what, cmd, a, env = {}) => {
    console.log(`\nprecheck: ${what}`);
    const r = spawnSync(cmd, a, { stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, ...env } });
    if (r.status !== 0) { console.log(`\nprecheck FAILED at: ${what}. Not the gate; fix before the gate.`); process.exit(1); }
  };
  const q = (s) => (process.platform === 'win32' ? `"${s}"` : s);
  const pw = ['playwright', 'test', '--retries=0', '--reporter=line'];
  if (changedUnits.length || sources.length) run('unit tests', 'npx', ['vitest', 'related', '--run', ...[...sources, ...changedUnits].map(q)]);
  if (changedSpecs.length) run('changed specs, every engine', 'npx', [...pw, ...changedSpecs.map(q)], { PW_BROWSERS: 'webkit,firefox' });
  if (touching.size) run('specs that name a changed file', 'npx', [...pw, ...[...touching.keys()].map(q), ...(allEngines ? [] : ['--project=chromium', '--project=phone'])], allEngines ? { PW_BROWSERS: 'webkit,firefox' } : {});
  if (global.length) run('the smoke tier', 'npx', [...pw, '--grep', q(smokeGrep(readSmoke())), '--project=chromium', '--project=phone']);
  console.log('\nprecheck passed. Not the gate: the strict gate on the exact commit decides.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
