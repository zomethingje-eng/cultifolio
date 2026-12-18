import { defineConfig, devices, type PlaywrightTestProject } from '@playwright/test';
import { CHROMIUM_ONLY, enginesNamed } from './tests/e2e/helpers/engines';
import { engineWorkers } from './scripts/engine-pace.mjs';
import { E2E_EDITOR_HASH } from './tests/e2e/helpers/editor';
import { ALL_SECTIONS } from './tests/e2e/helpers/folds';
// Offline means offline for the service worker too: without this, a worker's own fetches ignore `context.setOffline` and
// a page that should say "reference not reached" quietly gets its data through the worker.
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1';
// The port is one setting: the server is started on it and every spec reaches it through `baseURL`, so a second copy of
// the app can be tested beside the first (PW_PORT=4196) and no spec names 4173 (round sixty-one; docs/review-60/harness.md 18).
// A server started by hand for PW_REUSE=1 is started as the webServer below is (`--var E2E_OFFLINE:1` and the test editor's hash too, round 140): `node scripts/dev/fresh-state.mjs` first,
// or the last run's vaults and counts are carried into this one (round sixty-two; the harness review's 9; each vault-making spec
// now sends its own documentation address, tests/e2e/helpers/address.ts, so the per-address ceiling is no longer what that meets).
const PORT = Number(process.env.PW_PORT ?? 4173);
// wrangler dev's devtools port is set apart with the server's: left at its default 9229, a second suite on the same
// machine (PW_PORT=4196) or a debugger already there met it, and the second server did not start (round sixty-nine;
// triage-68 P5, R46-31). PW_INSPECTOR_PORT names another; by default it is the server's port plus 5000.
const INSPECTOR_PORT = Number(process.env.PW_INSPECTOR_PORT ?? PORT + 5000);
// Round 172 (the review hand-off's 63): a second server whose corpus is read through its lookup files, as the live site
// reads one (scripts/dev/files-corpus.ts seeds its local bucket). Tests tagged @files run against it alone, in Chromium.
const FILES_PORT = PORT + 2;
const FILES_INSPECTOR_PORT = INSPECTOR_PORT + 2;
const FILES = /@files\b/;
// Round 259 (the owner's trial of 11 December): WebKit's own server, with its own state folder, when PW_WEBKIT_SERVER=1.
// WebKit and the WebKit phone were 54% of a gate's test time on the one wrangler dev, whose workerd runs at about one
// core, its ceiling; a server of their own takes that load off the others' and theirs off WebKit's. During the trial the
// one-server gate stays the gate of record, and the two layouts run on the same commit, one after the other. It serves the
// build the first server made (it starts after it). What a server per engine would make unnecessary, removed only after
// the trial: the turn-taking lock of tests/e2e/helpers/exclusive.ts (round 213), and the eight posting specs held to
// Chromium because every engine's run shared one server's reports.
const WEBKIT_SERVER = process.env.PW_WEBKIT_SERVER === '1';
const WEBKIT_PORT = PORT + 6;
const WEBKIT_INSPECTOR_PORT = INSPECTOR_PORT + 6;
const OPEN_SECTIONS = {
  cookies: [],
  origins: [PORT, PORT + 2, PORT + 6].map((p) => ({ origin: `http://127.0.0.1:${p}`, localStorage: [{ name: 'cultifolio.openSections', value: JSON.stringify(ALL_SECTIONS) }] }))
};
const WEBKIT_BASE = WEBKIT_SERVER ? { baseURL: `http://127.0.0.1:${WEBKIT_PORT}` } : {};
// One mark per run, set here before the workers start (they inherit it): tests/e2e/helpers/address.ts moves the
// documentation addresses that vault-making specs send by it, so a reused server sees new ones next run (round sixty-two second pass).
process.env.CULTIFOLIO_E2E_RUN ??= `${Date.now()}-${process.pid}`;
// WebKit and Firefox run only when named (round sixty-three; the harness brief H2): PW_BROWSERS=webkit,firefox, or `--project
// webkit` on the command line, which is written into PW_BROWSERS here so the workers, which read this file again without
// the command line, build the same projects. Naming webkit builds the phone tests in Safari's engine too (phone-webkit),
// and PW_BROWSERS (predeploy's `--browsers=`) runs them; but `--project` is also Playwright's filter, which runs only the
// projects it names, so `--project webkit` alone runs WebKit's desktop project and nothing else (scripts/predeploy.mjs adds
// `--project=phone-webkit` to it and says what it runs; the server review of round sixty-three, R3 4).
const engines = enginesNamed(process.env.PW_BROWSERS, process.argv);
if (engines.size) process.env.PW_BROWSERS = [...engines].join(',');
// PW_CHROMIUM names a Chromium binary: it goes to the Chromium projects only, never to WebKit or Firefox.
// A test asks nothing of the internet (round 243, after gates d and e; docs/GATE-FAILURES.md, NETWORK): the fixtures'
// photographs are made-up addresses on the real hosts, and a page whose load waited on one the browser never had answered
// timed out (six in Firefox in gate d, r86f U3 1b in Chromium's phone in gate e). Every browser sends every address but
// the test servers' to a stand-in on NO_NET_PORT (scripts/dev/no-internet.mjs) that answers 502 at once; a closed port
// was refused as fast in Chromium and Firefox, but WebKit on Windows took 2 s a refusal, one after another. A test that
// wants an outside answer routes it, as before (routes answer before the proxy is asked). The browser's own newPage and
// newContext inherit it, being the browser's.
const NO_NET_PORT = PORT + 4;
const OFFLINE = { proxy: { server: `http://127.0.0.1:${NO_NET_PORT}`, bypass: '127.0.0.1,localhost' } };
const chromiumLaunch = { ...OFFLINE, ...(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {}) };
const iPhone = devices['iPhone 13'];
// `@phone` runs a test on the phone projects as well as the desktop ones; `@phone-only` on the phone projects alone (a test
// of the phone's own layout). /@phone\b/ matches both tags.
const PHONE = /@phone\b/;
const PHONE_ONLY = /@phone-only\b/;
const projects: PlaywrightTestProject[] = [
  { name: 'chromium', grepInvert: [PHONE_ONLY, FILES], use: { browserName: 'chromium', launchOptions: chromiumLaunch } },
  // The owner's iPhone in Safari, as near as Chromium comes: Safari's page (390 x 664, not the 390 x 844 screen that round
  // sixty-two's first-screen test passed at while the phone failed), touch, the mobile viewport rules and Safari's user agent.
  { name: 'phone', grep: PHONE, grepInvert: FILES, use: { browserName: 'chromium', viewport: iPhone.viewport, deviceScaleFactor: iPhone.deviceScaleFactor, isMobile: true, hasTouch: true, userAgent: iPhone.userAgent, launchOptions: chromiumLaunch } }
];
// Safari's engine as Playwright builds it for Windows answers one IndexedDB request about every 16 ms, where Chromium and
// Firefox answer thousands a second (round sixty-five; the all-engines rerun, tests/e2e/helpers/pace.ts): a plant added is
// about 90 requests, six plants 370, an import of five 310. So an assertion that follows a write waits 10 s there, not
// 5, and a test has 60 s; the writes of hundreds of plants and the example collection say their own (helpers/pace.ts).
// And no more than two WebKit workers at once, whatever the run's count (round seventy-two; the harness review): the
// suite's Chromium projects may take four, but two WebKit pages writing IndexedDB at that pace already fill the PC's
// share of one wrangler dev. PW_WEBKIT_WORKERS names another count.
// The counts are scripts/engine-pace.mjs's, which predeploy prints from (round seventy-five).
const OWN_WORKERS = engineWorkers(process.env);
const WEBKIT_PACE = { timeout: 60_000, expect: { timeout: 10_000 }, workers: OWN_WORKERS.webkit };
// A WebKit test that fails keeps its trace (round seventy; triage-69 P1, IND-8): WebKit runs only on the owner's PC, and
// a failure there that passes on its retry could be read only from its own run. Each action's DOM before and after and
// the point it pressed are kept; the screencast is not, as it slows the engine whose timing is in question. Only a
// failed attempt's trace is kept (test-results/<test>/trace.zip; `npx playwright show-trace` opens it); PW_WEBKIT_TRACE
// names another mode (`on`, `on-first-retry`, `off`).
const WEBKIT_TRACE = { mode: (process.env.PW_WEBKIT_TRACE ?? 'retain-on-failure') as 'on' | 'off' | 'retain-on-failure' | 'on-first-retry', screenshots: false, snapshots: true, sources: false };
// Firefox is held to two workers as well (round seventy-five; the harness, H). In round seventy-four's four strict runs on
// the owner's PC, nine tests were flaky once each, never the same one twice, and five of them were Firefox's, which ran at
// the run's four while WebKit was held to two. Its pace is Chromium's (its assertions keep their 5 s and its tests their
// 30 s); only how many of its pages share the one wrangler dev at once changes. PW_FIREFOX_WORKERS names another count.
const FIREFOX_PACE = { workers: OWN_WORKERS.firefox };
// A Firefox test that fails keeps its trace too (round seventy-five): r60 11's `page.goto: <unknown error>` and smoke-2's
// Water that left no line were each seen once on the owner's PC and never here, where there is no Firefox, and nothing
// of their run was kept but the last page's snapshot. PW_FIREFOX_TRACE names another mode.
const FIREFOX_TRACE = { ...WEBKIT_TRACE, mode: (process.env.PW_FIREFOX_TRACE ?? 'retain-on-failure') as typeof WEBKIT_TRACE.mode };
projects.push({ name: 'files', grep: FILES, use: { browserName: 'chromium', launchOptions: chromiumLaunch, baseURL: `http://127.0.0.1:${FILES_PORT}` } });
if (engines.has('webkit')) projects.push({ name: 'webkit', grepInvert: [PHONE_ONLY, CHROMIUM_ONLY, FILES], use: { browserName: 'webkit', trace: WEBKIT_TRACE, launchOptions: OFFLINE, ...WEBKIT_BASE }, ...WEBKIT_PACE });
if (engines.has('phone-webkit')) projects.push({ name: 'phone-webkit', grep: PHONE, grepInvert: [CHROMIUM_ONLY, FILES], use: { ...iPhone, trace: WEBKIT_TRACE, launchOptions: OFFLINE, ...WEBKIT_BASE }, ...WEBKIT_PACE });
// Round 243's gate d: six Firefox tests timed out on both tries, each with a page whose load waited on the internet. The
// fixture's photographs are made-up addresses on the real hosts; r77c's page with scripts off (not routed) asked
// img.cultifolio.com for nine, and one (inat/900) was never answered in Firefox, though curl had it in 0.1 s, so the
// load never fired. A test asks nothing of the internet: every address but the test server's goes to the stand-in
// (OFFLINE, above), answered at once. A test that wants a photograph answered routes it, as before; the server's own calls are not
// the browser's and are not touched.
const OFFLINE_FIREFOX = { 'network.proxy.type': 1, 'network.proxy.http': '127.0.0.1', 'network.proxy.http_port': NO_NET_PORT, 'network.proxy.ssl': '127.0.0.1', 'network.proxy.ssl_port': NO_NET_PORT, 'network.proxy.share_proxy_settings': true, 'network.proxy.no_proxies_on': '127.0.0.1, localhost', 'network.proxy.allow_hijacking_localhost': false, 'network.http.http3.enable': false };
if (engines.has('firefox')) projects.push({ name: 'firefox', grepInvert: [PHONE_ONLY, CHROMIUM_ONLY, FILES], use: { browserName: 'firefox', trace: FIREFOX_TRACE, launchOptions: { firefoxUserPrefs: OFFLINE_FIREFOX } }, ...FIREFOX_PACE });
// The gate's two passes (5 December 2026; scripts/predeploy-order.mjs): PW_FIRST_FILES names the spec files the first pass
// runs alone (the round's changed specs and the last gate's failed files) and PW_REST_FILES the same files for the second
// pass to leave out; PW_SKIP_BUILD has the second pass's server serve the build the first made (its state is reset all
// the same). Without them, every file in one run, as before.
const FIRST = (process.env.PW_FIRST_FILES ?? '').split(',').filter(Boolean);
const REST = (process.env.PW_REST_FILES ?? '').split(',').filter(Boolean);
const BUILD = process.env.PW_SKIP_BUILD ? '' : 'npm run build && ';

export default defineConfig({
  testDir: 'tests/e2e',
  ...(FIRST.length ? { testMatch: FIRST } : {}),
  ...(REST.length ? { testIgnore: REST } : {}),
  // Failures as they land (5 December 2026): beside the usual reporter, each failed attempt's error is printed when it
  // ends and kept in test-results/failures-now.txt (tests/e2e/helpers/now-reporter.ts).
  reporter: [[process.env.CI ? 'dot' : 'list'], ['./tests/e2e/helpers/now-reporter.ts']],
  // wrangler dev's workerd occasionally drops a connection mid-run (a "Broken pipe" in its log; the page sees net::ERR_ABORTED on a
  // navigation). One retry tells that apart from a real failure without hiding one: a test that fails twice is reported.
  retries: 1,
  // A test that passes only on its retry is a flake, and a flake can be a real intermittent fault (smoke 2781's scroll was
  // one): it fails the run. Until round sixty-seven only the run before a deploy was strict (CI_STRICT=1, scripts/predeploy.mjs),
  // so a plain `npx playwright test` that needed a retry exited 0 and read as a pass; now every run is strict, and the retry
  // only says which kind of failure it was (round sixty-seven; triage-66 H10, R45-29). predeploy still sets CI_STRICT and
  // passes --fail-on-flaky-tests, so it stays strict whatever this line says.
  failOnFlakyTests: true,
  // A server already up is reused only when asked (PW_REUSE=1): otherwise its state would not be reset (round twenty-two, 10).
  // Ready means answered, not listening: wrangler dev opens its port before its Worker can answer and holds the first
  // requests until it can. With `port` the run began at the open port, and the first page of a spec with no warm-up of its
  // own paid the server's start inside its 30 s (r61a a11y-perf 2, flaky on the PC, where that start is slow). With `url`
  // Playwright waits for the front page's answer, up to `timeout`, before any worker starts (round sixty-three; harness H3).
  // The budget covers the build too, since the server's command builds first: on the owner's PC the build alone went from
  // under a minute to over two (clearing the old output took 42 to 54 s), and 180 s ran out before the server answered
  // (round sixty-four, the PC's runs). Ten minutes is a budget for a slow disk, not a wait: the run starts the moment the
  // front page answers.
  // The servers start in this order, so the second serves the build the first made; the third is the stand-in for the
  // internet (round 243, OFFLINE), which answers its own front page and nothing else.
  webServer: [
    { command: `${BUILD}node scripts/dev/fresh-state.mjs && npx wrangler dev --port ${PORT} --inspector-port ${INSPECTOR_PORT} --var E2E_OFFLINE:1 --var EDITOR_KEY_HASH:${E2E_EDITOR_HASH} --var GROWERS_PER_ADDRESS:1000 --var DESK_FAILS_PER_HOUR:1000 --var REFERENCE_PER_ADDRESS:100000`, url: `http://127.0.0.1:${PORT}/`, reuseExistingServer: !!process.env.PW_REUSE, timeout: 600000 },
    { command: `npx tsx scripts/dev/files-corpus.ts .wrangler/state-files && npx wrangler dev --port ${FILES_PORT} --inspector-port ${FILES_INSPECTOR_PORT} --persist-to .wrangler/state-files --var E2E_OFFLINE:1 --var EDITOR_KEY_HASH:${E2E_EDITOR_HASH} --var GROWERS_PER_ADDRESS:1000 --var DESK_FAILS_PER_HOUR:1000 --var REFERENCE_PER_ADDRESS:100000`, url: `http://127.0.0.1:${FILES_PORT}/`, reuseExistingServer: !!process.env.PW_REUSE, timeout: 600000 },
    ...(WEBKIT_SERVER && (engines.has('webkit') || engines.has('phone-webkit')) ? [{ command: `node scripts/dev/fresh-state.mjs .wrangler/state-webkit && npx wrangler dev --port ${WEBKIT_PORT} --inspector-port ${WEBKIT_INSPECTOR_PORT} --persist-to .wrangler/state-webkit --var E2E_OFFLINE:1 --var EDITOR_KEY_HASH:${E2E_EDITOR_HASH} --var GROWERS_PER_ADDRESS:1000 --var DESK_FAILS_PER_HOUR:1000 --var REFERENCE_PER_ADDRESS:100000`, url: `http://127.0.0.1:${WEBKIT_PORT}/`, reuseExistingServer: !!process.env.PW_REUSE, timeout: 600000 }] : []),
    { command: `node scripts/dev/no-internet.mjs ${NO_NET_PORT}`, url: `http://127.0.0.1:${NO_NET_PORT}/`, reuseExistingServer: !!process.env.PW_REUSE, timeout: 180000 }
  ],
  // en-GB: the tests read metric figures; an en-US browser would be served Fahrenheit and inches on its first visit (by design).
  // Round 265: a species page's sections fold under 700 px. Every test context starts with them recorded as opened, the
  // page as it was drawn before the folds, at any width a test sets; r265b, which tests the folds, starts with nothing kept.
  // Round 319: the stand-in answers the photograph hosts with one fixed photograph under a certificate it makes at start
  // (scripts/dev/no-internet.mjs), which the browsers take on this setting; no other host is answered.
  use: { baseURL: `http://127.0.0.1:${PORT}`, locale: 'en-GB', storageState: OPEN_SECTIONS, ignoreHTTPSErrors: true },
  projects
});
