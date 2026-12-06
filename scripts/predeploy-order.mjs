// The gate's order and its early stop (5 December 2026; the owner's two suggestions for finding a fault sooner without a
// longer gate). A whole app gate took two hours and said what failed only at its end: merge4's four failures were known
// at 2 h, and r161a's failure in merge5 was seen in the first ten minutes but read only when the run ended.
//
// 1. Failures as they land: tests/e2e/helpers/now-reporter.ts prints each failed attempt's error when it ends, and says
//    when a test has failed on its retry (a real failure) or passed on it (a flake, which still fails the strict run).
// 2. An early stop: Playwright's --max-failures counts only a test that failed on its last retry (Playwright 1.63,
//    runner/index.js `_reportTestEnd`: `test.outcome() === "unexpected" && test.results.length > test.retries`), so a
//    flake never stops a run. The smoke tier stops at the first such failure. A whole tier stops at the tenth: a merge's
//    failures usually belong to both tracks, and one run that lists them all sends each its faults at once, where a stop
//    at the first would cost a two-hour gate for each; ten stops a run that is failing wholesale (88 failed on
//    4 December). `--stop-after=N` sets another; 0 never stops.
// 3. The risky tests first: the spec files the round changed (against the branch's upstream, and the working tree) and
//    the files of the tests that failed in this folder's last gate run first, alone; a failure there ends the gate before
//    the rest is run. Then the rest, without those files and without building again. Together the two passes run every
//    test once, so the gate's scope and its stamp are the tier's.

/** Spec files under tests/e2e, from paths as git prints them (forward slashes, relative to the repository). */
export function specsOf(paths) {
  return [...new Set(paths.map((p) => p.trim().replace(/\\/g, '/')).filter((p) => /^tests\/e2e\/[^/]+\.spec\.ts$/.test(p)))].sort();
}

/**
 * The budget specs (6 December 2026, the owner's first of five rules after merge6 took three gates): the limits a round
 * can break without touching their tests, so they are never in the changed files: the offline install's file count
 * (r80u, r81u, r67h offline), the bundle and request budgets (r67h budget), layout shift (r62a's 61-5, r85u), and what
 * the first screen holds (r156b, r63v). merge6 broke three of them (262 files against 245, a shift of 0.1009, the six
 * cards at 942 px) and each was found only in the second pass. They take about nine minutes of test time, so the first
 * pass always runs them and a broken budget ends the gate within its first hour.
 */
export const BUDGET_SPECS = [
  'tests/e2e/r62a-interface.spec.ts',
  'tests/e2e/r63v-first-screen.spec.ts',
  'tests/e2e/r67h-budget.spec.ts',
  'tests/e2e/r67h-offline.spec.ts',
  'tests/e2e/r80u-offline.spec.ts',
  'tests/e2e/r81u-offline.spec.ts',
  'tests/e2e/r85u-plants-cls.spec.ts',
  'tests/e2e/r156b-first-screen.spec.ts',
];

/**
 * The files the first pass runs: the changed specs, the last run's failed files and the budget specs, those that still
 * exist.
 * @param {{ changed: string[], failed: string[], exists: (p: string) => boolean, budget?: string[] }} o
 */
export function firstFiles({ changed, failed, exists, budget = BUDGET_SPECS }) {
  return specsOf([...changed, ...failed, ...budget]).filter(exists);
}

/** The glob each file is matched by in playwright.config.ts (testMatch or testIgnore): its own name under any folder. */
export const globsOf = (files) => files.map((f) => `**/${f.split('/').pop()}`);

/**
 * How many real failures stop the run: `--stop-after=N` where given (0: never), else 1 for the smoke tier and 10 for a
 * whole tier; null where Playwright's own --max-failures was handed to the run.
 */
export function stopAfter(tier, argv) {
  const own = argv.find((a) => a.startsWith('--stop-after='));
  if (own) {
    const n = Number(own.slice('--stop-after='.length));
    if (!Number.isInteger(n) || n < 0) throw new Error(`--stop-after takes a whole number (0: never stop early), not "${own.slice(13)}"`);
    return n;
  }
  if (argv.some((a) => a === '--max-failures' || a.startsWith('--max-failures=') || a === '-x')) return null;
  return tier === 'smoke' ? 1 : tier ? 10 : 0;
}
