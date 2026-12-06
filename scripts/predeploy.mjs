// The strict browser run before a deploy, as one command: `node scripts/predeploy.mjs` (round sixty-two; the
// verification triage-self review N6). It runs the whole Playwright suite with CI_STRICT=1, so playwright.config.ts
// fails the run on a test that passed only on its retry (`failOnFlakyTests`), and passes `--fail-on-flaky-tests` as
// well, so a config that loses that line still cannot let a flake through. It exits with Playwright's status: zero only
// when every test passed first time. Before round sixty-two this run was a sentence in DEPLOY.md, and package.json is
// not changed this round, so the deploy procedure names this script.
//
// It starts its own server (the config's webServer builds, resets the local state with fresh-state.mjs and starts
// wrangler dev), so PW_REUSE is dropped: a server left running from earlier would carry a day's vaults and records
// into the strict run. Anything after the script's name goes to Playwright unchanged (a `--config`, a spec, `-g`),
// for checking the script itself; the deploy runs it bare.
//
// Other engines (round sixty-three; the harness brief H2): `--browsers=webkit,firefox` (or `all`) sets PW_BROWSERS for the
// run, which playwright.config.ts reads to add the WebKit, phone-WebKit and Firefox projects; a PW_BROWSERS already set is
// passed through as it is. `--project` is Playwright's filter: it runs the projects named and no others, so `--project
// webkit` runs no Chromium and no Chromium phone, which this script says rather than naming the strict run; and naming
// `webkit` brings `phone-webkit` with it here, as `--browsers=webkit` does, since the phone tests in Safari's engine are
// the reason to name it (the server review of round sixty-three, R3 4: DEPLOY said so and the filter dropped them). An
// engine named but not installed stops the script before the build, with the one line that installs it, rather than
// after it with Playwright's longer message.
//
// Tiers (round seventy-two; the owner's process change 4): `--tier=` names how much a round needs, so a round that changed
// only the corpus builder does not wait on Safari's engine, and the run before the public launch runs everything.
//   --tier=corpus  the unit tests, then the browser suite in Chromium (desktop and phone), strict
//   --tier=app     the unit tests, then every engine (Chromium, its phone, WebKit, WebKit's phone, Firefox), strict
//   --tier=launch  svelte-check, the unit tests, then every engine, strict, at the two workers every earlier deploy passed at
//   --tier=smoke   svelte-check, the unit tests, then the smoke tier's tests (tests/e2e/smoke-tier.txt) in every engine,
//                  strict: the gate before a deploy since round 174 (the review hand-off's 79a, the owner's yes of
//                  3 December 2026); the whole suite runs every night (.github/workflows/nightly.yml) and reports
// Each step stops the script at its first failure and says which step it was. No `--tier` runs the browser suite alone, as before.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { paceLine } from './engine-pace.mjs';
import { runScope, closingLine } from './predeploy-scope.mjs';
import { treeMark, writeStamp, stampFor } from './deploy-stamp.mjs';
import { readSmoke, smokeGrep } from './smoke-tier.mjs';
import { firstFiles, globsOf, stopAfter } from './predeploy-order.mjs';

const require = createRequire(import.meta.url);
let cli;
try {
  cli = require.resolve('@playwright/test/cli');
} catch {
  console.error('predeploy: @playwright/test is not installed here; run `npm ci` first');
  process.exit(1);
}
const env = { ...process.env, CI_STRICT: '1' };
if (env.PW_REUSE) {
  console.log('predeploy: PW_REUSE is set; ignoring it, so the run starts its own server from a fresh state');
  delete env.PW_REUSE;
}
// Two workers unless told otherwise (PW_WORKERS, or a --workers argument): the suite shares one wrangler dev, and the first
// strict run on a sixteen-thread PC took Playwright's default of eight, where page loads timed out in nine tests that
// pass alone (round sixty-two, the first deploy).
// PowerShell passes `--browsers=webkit,firefox` as two arguments (`--browsers=webkit` and `firefox`): an engine's bare name
// straight after `--browsers=` is taken as part of it, never handed to Playwright as a spec filter.
const extra = [];
const browsersArg = [];
let inBrowsers = false;
let tier = null;
for (const a of process.argv.slice(2)) {
  if (a.startsWith('--tier=')) { tier = a.slice('--tier='.length).toLowerCase(); inBrowsers = false; }
  else if (a.startsWith('--browsers=')) { browsersArg.push(a.slice('--browsers='.length)); inBrowsers = true; }
  else if (inBrowsers && /^(webkit|firefox|phone-webkit|all)$/i.test(a)) browsersArg.push(a);
  else if (a.startsWith('--stop-after=')) { inBrowsers = false; } // the script's own (predeploy-order.mjs `stopAfter`)
  else { extra.push(a); inBrowsers = false; }
}
const TIERS = { corpus: 'the unit tests, then Chromium (desktop and phone)', app: 'the unit tests, then every engine', launch: 'svelte-check, the unit tests, then every engine at two workers', smoke: "svelte-check, the unit tests, then the smoke tier's tests in every engine" };
if (tier && !(tier in TIERS)) {
  console.error(`predeploy: there is no tier "${tier}". Type one of: ${Object.entries(TIERS).map(([t, w]) => `--tier=${t} (${w})`).join(', ')}`);
  process.exit(1);
}
// A tier sets the engines itself; an engine named beside it as well is a contradiction, said rather than guessed at.
if (tier && (browsersArg.length || extra.some((a) => a.startsWith('--project')))) {
  console.error(`predeploy: --tier=${tier} chooses the engines itself; leave out --browsers= and --project, or leave out --tier`);
  process.exit(1);
}
if (tier === 'app' || tier === 'launch' || tier === 'smoke') browsersArg.push('all');
// The smoke tier's tests, by the start of their titles: the script's own filter, not one handed to it, so the run is the
// tier's whole run (predeploy-scope.mjs, `smoke`) and a name filter typed beside it still makes it a part.
const smoke = tier === 'smoke' ? ['--grep', smokeGrep(readSmoke('.'))] : [];
// Round 172: and the files-read corpus's server (playwright.config.ts, @files), the live site's corpus as it reads it.
if (tier === 'corpus') { extra.push('--project=chromium', '--project=phone', '--project=files'); delete env.PW_BROWSERS; }
if (browsersArg.length) env.PW_BROWSERS = [env.PW_BROWSERS, ...browsersArg].filter(Boolean).join(',');
const INSTALL = 'npx playwright install webkit firefox';
const engines = namedEngines(env.PW_BROWSERS, extra);
const missing = engines.filter((e) => !installed(e));
if (missing.length) {
  console.error(`predeploy: ${missing.join(' and ')} ${missing.length > 1 ? 'are' : 'is'} named but not installed here. Install the engines once (a download of a few hundred MB), then run this again:`);
  console.error(`  ${INSTALL}`);
  process.exit(1);
}
// Four workers for Chromium unless told otherwise (round seventy-two; the harness review). What bounds the count is not the
// PC's sixteen threads but three things: the one wrangler dev every test shares (a single workerd process renders every
// page; eight workers timed page loads out in round sixty-two), the smoke tests, 119 run in order and a quarter of the suite
// (four files since round seventy-three, smoke-1 to smoke-4, each in order in a worker of its own), and Safari's engine, whose
// IndexedDB answers about one request in 16 ms: playwright.config.ts holds WebKit to two workers of its own
// (PW_WEBKIT_WORKERS), and since round seventy-five Firefox to two of its own (PW_FIREFOX_WORKERS; scripts/engine-pace.mjs).
// The launch run keeps the two every earlier deploy passed at.
const workers = extra.some((a) => a.startsWith('--workers') || a === '-j') ? [] : [`--workers=${process.env.PW_WORKERS || (tier === 'launch' ? 2 : 4)}`];
const filtered = projectsNamed(extra);
// Its own option at the end: Playwright gathers every `--project`, and a bare word after one would be read as a project.
const phoneToo = filtered.includes('webkit') && !filtered.includes('phone-webkit') ? ['--project=phone-webkit'] : [];
if (phoneToo.length) filtered.push('phone-webkit');
// The early stop (5 December 2026; predeploy-order.mjs): the script's own, so the run's scope is still the tier's.
let stop;
try { stop = stopAfter(tier, process.argv.slice(2)); } catch (e) { console.error(`predeploy: ${e.message}`); process.exit(1); }
const stopArgs = stop ? [`--max-failures=${stop}`] : [];
const args = [cli, 'test', '--fail-on-flaky-tests', ...workers, ...smoke, ...stopArgs, ...extra, ...phoneToo];
// The code this run runs on (round eighty-nine; `deploy-stamp.mjs`), for the stamp a passing tier writes at the end.
const markBefore = tier ? (() => { try { return treeMark('.'); } catch { return null; } })() : null;
if (tier) {
  console.log(`predeploy: --tier=${tier}: ${TIERS[tier]}`);
  const steps = [];
  if (tier === 'launch' || tier === 'smoke') steps.push(['svelte-check', [binOf('@sveltejs/kit', 'svelte-kit.js'), 'sync'], [binOf('svelte-check', 'bin/svelte-check'), '--tsconfig', './tsconfig.json']]);
  steps.push(['the unit tests', [binOf('vitest', 'vitest.mjs'), 'run']]);
  for (const [what, ...cmds] of steps) {
    console.log(`predeploy: ${what}`);
    for (const c of cmds) {
      const r = spawnSync(process.execPath, c, { stdio: 'inherit', env: { ...process.env } });
      if (r.error || (r.status ?? 1) !== 0) {
        console.log(`predeploy: ${what} failed (exit ${r.status ?? 'none'}); the browser suite was not run. Do not deploy; send back the lines above.`);
        process.exit(r.status || 1);
      }
    }
  }
}
console.log('predeploy: the browser suite, strict (a test that passes only on its retry fails the run)');
// What runs, and at how many workers each engine runs (round seventy-five): Firefox is held to two of its own, as WebKit is.
const runCount = workers.length ? Number(workers[0].slice('--workers='.length)) : null;
const pace = paceLine({ engines, workers: runCount, chromium: !filtered.length || filtered.includes('chromium') || filtered.includes('phone') });
if (tier) console.log(`predeploy: ${tier === 'corpus' ? paceLine({ engines: [], workers: runCount }) : pace}`);
else if (filtered.length) console.log(`predeploy: only the projects named: ${filtered.join(', ')}${filtered.includes('chromium') && filtered.includes('phone') ? '' : '. This is not the whole run before a deploy; for that, name engines with --browsers= instead'}`);
else console.log(engines.length ? `predeploy: ${pace}` : `predeploy: ${pace}; for Safari's engine and Firefox as well, install them once (${INSTALL}) and run node scripts/predeploy.mjs --browsers=webkit,firefox`);
if (stop) console.log(`predeploy: it stops after ${stop} test${stop === 1 ? '' : 's'} failed on ${stop === 1 ? 'its' : 'their'} retry (a flake does not stop it; --stop-after=N for another count, 0 for none); each failure is printed as it lands and kept in test-results/failures-now.txt`);
// The risky tests first (5 December 2026; predeploy-order.mjs): for a tier's whole run, the round's changed specs and the
// last gate's failed files alone, then the rest without them and without building again.
const first = tier && !extra.length ? riskyFirst() : [];
let status;
if (first.length) {
  console.log(`predeploy: first, ${first.length} spec file${first.length === 1 ? '' : 's'} the round changed, the last gate failed or that hold a budget: ${first.join(', ')}`);
  status = playwright([...args, '--pass-with-no-tests'], { ...env, PW_FIRST_FILES: globsOf(first).join(',') });
  if (status === 0) {
    console.log('predeploy: those passed first time; now the rest of the run, without them');
    status = playwright(args, { ...env, PW_REST_FILES: globsOf(first).join(','), PW_SKIP_BUILD: '1' });
  } else console.log('predeploy: the first files failed, so the rest was not run');
} else status = playwright(args, env);
// The last line follows what was run (round eighty-four; outside review B12): only the whole suite in every engine ends
// with the deploy going ahead; a spec, a filter, a repeat or a subset of projects says what it proved and names the gate.
console.log(closingLine(status, runScope({ extra: [...extra, ...phoneToo], filtered, engines, smoke: smoke.length > 0 })));
// What this run proved, for `node scripts/deploy.mjs` (round eighty-nine): a tier's whole run, every test passing, on code
// that did not change while it ran (`stampFor`). A narrowed run proves no gate and writes nothing.
if (tier && markBefore) {
  let markAfter = null;
  try { markAfter = treeMark('.'); } catch { /* not a git folder: no stamp */ }
  const s = stampFor({ tier, status, scope: runScope({ extra: [...extra, ...phoneToo], filtered, engines, smoke: smoke.length > 0 }).scope, markBefore, markAfter });
  if (s.stamp) writeStamp('.', s.stamp);
  if (s.words) console.log(s.words);
}
// A WebKit test that failed kept its trace, and smoke's two traced Saves their record (round seventy; triage-69 P1, IND-8):
// the run is on the owner's PC only, so where to find them is said, for sending back.
if (status !== 0 && engines.includes('webkit')) console.log("predeploy: each failed WebKit test kept its trace (trace.zip) in its folder under test-results/, and smoke's species-change and 400-plant Saves a save-trace.json beside it; npx playwright show-trace <that trace.zip> opens one");
process.exit(status);

/** One Playwright run; its status, a run stopped by a signal (no status) counted as failed. */
function playwright(argv, runEnv) {
  const run = spawnSync(process.execPath, argv, { stdio: 'inherit', env: runEnv });
  if (run.error) {
    console.error(`predeploy: Playwright did not start: ${run.error.message}`);
    process.exit(1);
  }
  return run.status ?? 1;
}

/** The spec files to run first: those changed against the branch's upstream (or origin/main) and in the working tree,
 *  and the files the last gate here failed (.wrangler/gate-last-failed.json, written by the now-reporter). */
function riskyFirst() {
  const git = (a) => { const r = spawnSync('git', ['--no-optional-locks', ...a], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.split(/\r?\n/).filter(Boolean) : null; };
  const base = (git(['merge-base', 'HEAD', '@{upstream}']) ?? git(['merge-base', 'HEAD', 'origin/main']))?.[0];
  const changed = [...(base ? git(['diff', '--name-only', base, '--', 'tests/e2e']) ?? [] : []), ...(git(['ls-files', '--others', '--exclude-standard', '--', 'tests/e2e']) ?? [])];
  let failed = [];
  try { failed = JSON.parse(readFileSync('.wrangler/gate-last-failed.json', 'utf8')).files ?? []; } catch { /* none kept */ }
  return firstFiles({ changed, failed, exists: (f) => existsSync(f) });
}

/** The engines beyond Chromium a run names, as playwright.config.ts reads them (tests/e2e/helpers/engines.ts `enginesNamed`;
 *  that file is TypeScript, which this script cannot import on every Node the owner may have): PW_BROWSERS and `--project`. */
function namedEngines(setting, argv) {
  const words = (setting ?? '').split(/[\s,]+/).filter(Boolean);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--project=')) words.push(...argv[i].slice('--project='.length).split(','));
    else if (argv[i] === '--project') for (let j = i + 1; j < argv.length && !argv[j].startsWith('-'); j++) words.push(...argv[j].split(','));
  }
  const out = new Set();
  for (const w of words.map((x) => x.trim().toLowerCase())) {
    if (w === 'all') { out.add('webkit'); out.add('firefox'); }
    else if (w === 'webkit' || w === 'phone-webkit') out.add('webkit');
    else if (w === 'firefox') out.add('firefox');
  }
  return [...out];
}

/** The projects a `--project` filter names (`--project webkit`, `--project=webkit,firefox`, `--project webkit firefox`),
 *  as Playwright reads them; a word that is no project of playwright.config.ts (a spec after the names) is left out. */
function projectsNamed(argv) {
  const words = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--project=')) words.push(...argv[i].slice('--project='.length).split(','));
    else if (argv[i] === '--project') for (let j = i + 1; j < argv.length && !argv[j].startsWith('-'); j++) words.push(...argv[j].split(','));
  }
  const known = /^(chromium|phone|webkit|phone-webkit|firefox)$|\*/;
  return [...new Set(words.map((x) => x.trim().toLowerCase()).filter((w) => known.test(w)))];
}

/** A package's command-line script, run with this Node (so `npx` and the shell are not needed, on Windows as elsewhere). */
function binOf(pkg, file) {
  return join(dirname(require.resolve(`${pkg}/package.json`)), file);
}

/** Whether Playwright's own build of an engine is on this machine (where `npx playwright install` puts it). */
function installed(engine) {
  try {
    return existsSync(require('@playwright/test')[engine].executablePath());
  } catch {
    return false;
  }
}
