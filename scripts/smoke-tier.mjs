// The smoke tier's tests (round 174, the review hand-off's 79a): tests/e2e/smoke-tier.txt, one line a test, the start of
// its title. `node scripts/predeploy.mjs --tier=smoke` hands Playwright the expression this makes, which it tests against
// "project file describe title tags" joined by spaces, so each line is matched where a title can start: after a space.
//
// Plain Node, no dependencies.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const SMOKE_LIST = 'tests/e2e/smoke-tier.txt';

/** The list's lines: the starts of titles, notes and blank lines left out. @param {string} text */
export function smokeLines(text) {
  return text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The expression for Playwright's --grep: any title that starts with a line of the list. @param {string[]} lines */
export function smokeGrep(lines) {
  if (!lines.length) throw new Error(`${SMOKE_LIST} names no test`);
  return `(?:^|\\s)(?:${lines.map(escape).join('|')})`;
}

/** The list read from the repository at `root`. @param {string} [root] */
export function readSmoke(root = '.') {
  return smokeLines(readFileSync(join(root, SMOKE_LIST), 'utf8'));
}
