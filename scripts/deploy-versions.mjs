// Round 197 (the review hand-off's 79.2): the three numbers a rollback must not cross, printed by every deploy for the
// build it replaces and the build it deploys, and kept for the next deploy in `.deploy-last.json` (not in git).
//
//   DB_V        the device's storage version (src/lib/db/vault.ts): a build older than the storage cannot open it, and
//               the grower sees "opened by a newer Cultifolio"; a rollback past a raise locks every grower out until the
//               newer build is back
//   FOLD_RULES  the change log's fold rules (src/lib/core/log.ts): an older build reads changes made under newer rules
//               as ones it cannot read and keeps them apart
//   BACKUP_V    the backup file's version (src/lib/backup/format.ts): an older build refuses a newer backup
//
// docs/DEPLOY.md section 6 is the checklist that reads them.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const FILES = { DB_V: ['src/lib/db/vault.ts', /\bconst DB_V = (\d+);/], FOLD_RULES: ['src/lib/core/log.ts', /\bexport const FOLD_RULES = (\d+);/], BACKUP_V: ['src/lib/backup/format.ts', /\bexport const BACKUP_V = (\d+);/] };
export const LAST = '.deploy-last.json';

/** The three numbers of the tree at `root`, each null where its line is not found (said, never guessed). */
export function versionsOf(root = '.', read = (f) => readFileSync(join(root, f), 'utf8')) {
  const out = {};
  for (const [k, [f, re]] of Object.entries(FILES)) { let m = null; try { m = re.exec(read(f)); } catch { /* not found */ } out[k] = m ? Number(m[1]) : null; }
  return out;
}

/** The numbers kept by the last deploy from this folder, or null. */
export function lastDeployed(root = '.') {
  const p = join(root, LAST);
  if (!existsSync(p)) return null;
  try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return null; }
}

/** The lines a deploy prints, and whether a rollback from `now` to `before` would cross a raise. */
export function compare(before, now) {
  const lines = [];
  if (!before) lines.push('deploy: the build it replaces is not known here (no .deploy-last.json); read section 6 of docs/DEPLOY.md before any rollback');
  const raised = [];
  for (const k of Object.keys(FILES)) {
    const b = before?.[k] ?? null, n = now[k];
    lines.push(`deploy: ${k} ${b == null ? '?' : b} -> ${n == null ? '?' : n}`);
    if (b != null && n != null && n > b) raised.push(k);
  }
  if (raised.length) lines.push(`deploy: this build raises ${raised.join(', ')}: a rollback to the build before it is not safe; fix forward (docs/DEPLOY.md section 6)`);
  return { lines, raised };
}

/** Kept after a deploy whose live check passed. */
export function keepDeployed(root, now, commit) {
  writeFileSync(join(root, LAST), JSON.stringify({ ...now, commit, at: new Date().toISOString() }, null, 1) + '\n');
}
