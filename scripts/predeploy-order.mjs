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
 * The files the first pass runs: the changed specs and the last run's failed files, those that still exist.
 * @param {{ changed: string[], failed: string[], exists: (p: string) => boolean }} o
 */
export function firstFiles({ changed, failed, exists }) {
  return specsOf([...changed, ...failed]).filter(exists);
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
