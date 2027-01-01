/**
 * Failures as they land (5 December 2026; scripts/predeploy-order.mjs says why). Beside the list reporter, which says a
 * failure's error only when the whole run ends, this prints each failed attempt's error the moment it ends, and whether
 * the test then failed on its retry (a real failure) or passed on it (a flake: still a failure of the strict run). Each
 * line goes to test-results/failures-now.txt as well, so a gate in the background can be read while it runs. At the end
 * it writes the files of every test that did not pass first time to .wrangler/gate-last-failed.json, which the next
 * gate in this folder runs first.
 */
import type { Reporter, TestCase, TestResult, TestStep, FullConfig } from '@playwright/test/reporter';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, relative } from 'node:path';

const ANSI = /\u001b\[[0-9;]*m/g;

/**
 * Round 458: where a failed try's time went, each step with when it began and how long it took. Twice on 1 January 2027 a WebKit test
 * ended "waiting for" what a press opens, and the line could not say whether the press was lost or a page before it had taken the whole
 * time; the recording that could is behind a sign-in. The steps of a third of a second or more, and the last four whatever they took.
 */
export function timesOf(result: Pick<TestResult, 'steps' | 'startTime' | 'duration'>): string[] {
  const all: TestStep[] = [];
  const walk = (ss: readonly TestStep[]) => { for (const s of ss) { if (s.category === 'pw:api' || s.category === 'expect') all.push(s); else walk(s.steps); } };
  walk(result.steps);
  const from = result.startTime.getTime(), sec = (ms: number) => (ms / 1000).toFixed(1);
  return all.filter((s, i) => s.duration >= 300 || s.duration < 0 || i >= all.length - 4).slice(-40)
    .map((s) => `${sec(s.startTime.getTime() - from)} s: ${s.duration < 0 ? 'not ended' : `${sec(s.duration)} s`}, ${s.title.replace(ANSI, '').replace(/\s+/g, ' ').slice(0, 110)}${s.location ? ` (line ${s.location.line})` : ''}`);
}

export default class NowReporter implements Reporter {
  private root = process.cwd();
  private out = 'test-results/failures-now.txt';
  private failedFiles = new Set<string>();
  private real = 0;
  private tries = 0;

  onBegin(_config: FullConfig) {
    this.root = process.cwd(); // the repository: Playwright runs from it, and paths are said from it
    mkdirSync(dirname(this.out), { recursive: true });
    writeFileSync(this.out, '');
  }

  onTestEnd(test: TestCase, result: TestResult) {
    const where = `[${test.parent.project()?.name ?? '?'}] ${relative(this.root, test.location.file).replace(/\\/g, '/')}:${test.location.line} ${test.title}`;
    const last = result.retry >= test.retries;
    if (result.status === 'passed' && result.retry > 0) {
      this.say(`FLAKY NOW  ${where}: passed on its retry ${result.retry}, so it fails the strict run`);
      this.failedFiles.add(test.location.file);
      return;
    }
    if (result.status === 'passed' || result.status === 'skipped' || result.status === test.expectedStatus) return;
    this.failedFiles.add(test.location.file);
    const error = (result.errors[0]?.message ?? result.error?.message ?? result.status).replace(ANSI, '').split('\n').filter((l) => l.trim()).slice(0, 8).map((l) => `    ${l}`).join('\n');
    const kind = last ? `A REAL FAILURE (${++this.real}): failed on ${result.retry ? 'its retry' : 'its only try'}` : `failed on try ${result.retry + 1}; its retry follows`;
    this.say(`FAILED NOW ${where} (${result.status}): ${kind}\n${error}`);
    // The gate prints every test-results/notice-*.txt beside the run, where anyone can read it.
    try { writeFileSync(`test-results/notice-steps-${++this.tries}.txt`, [`${where}, try ${result.retry + 1}, ${(result.duration / 1000).toFixed(1)} s in all`, ...timesOf(result)].join('\n').slice(0, 3800)); } catch { /* the error above stands */ }
  }

  onEnd() {
    const files = [...this.failedFiles].map((f) => relative(this.root, f).replace(/\\/g, '/')).sort();
    try {
      mkdirSync('.wrangler', { recursive: true });
      writeFileSync('.wrangler/gate-last-failed.json', JSON.stringify({ at: new Date().toISOString(), files }, null, 1));
    } catch { /* a folder that cannot be written keeps no list: the next gate runs in its usual order */ }
  }

  printsToStdio() { return false; }

  private say(text: string) {
    process.stdout.write(`\n${text}\n`);
    try { appendFileSync(this.out, `${new Date().toISOString().slice(11, 19)} ${text}\n`); } catch { /* the console has it */ }
  }
}
