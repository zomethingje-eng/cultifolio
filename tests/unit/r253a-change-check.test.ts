/**
 * Round 253 (docs/REVIEW-ROUND-253.md; the owner, 11 December 2026: "a check that flags any figure moving between daily
 * runs when its inputs did not change"): the change check.
 *
 * 1. the comparison: a page no step wrote whose own figures moved is listed with the fields; a page a step wrote is not;
 *    a field another page decides (the nearest habitats) is counted apart; new and gone pages are counted; a change stamp
 *    that moved with no step writing the page is said;
 * 2. the ledger: a dossier written whole is named in it once the builder names one; the index's own stamp, another file,
 *    and a run with no ledger add nothing;
 * 3. --index itself, on the fixture's pages in a folder of its own: the first keeps the figures and compares nothing; a
 *    dossier changed round the builder is caught at the next (its figure and its stamp); one a step wrote is not; an
 *    index from the same dossiers and code says 0 moved; the daily plan's review checks the two counts.
 *
 * On 2fb0cffd: 1 to 3 FAILED (no scripts/index-moves.ts, no ledger, --index printed no change check; the daily plan had no
 * such checks).
 */
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, readdirSync, readFileSync, writeFileSync, existsSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compareFigures, figuresOf, ledgerKeys, movesWords, LEDGER_FILE, MOVES_FILE, FIGURES_FILE } from '../../scripts/index-moves';
import { writeAtomic, setWriteLedger, ledgerHeld } from '../../scripts/write-atomic';
import type { IndexEntry } from '../../src/lib/dossier/index-entry';

const e = (key: string, x: Partial<IndexEntry> = {}) => ({ key, slug: key, name: `Plant ${key}`, photos: 1, open: 3, climate: 'ok', ...x }) as unknown as IndexEntry;

describe('r253a 1: the comparison', () => {
  const before = figuresOf([e('k1', { low: -2.4 }), e('k2', { low: 1 }), e('k3', { near: ['k1' as never] }), e('k4'), e('k9')], '2026-12-11 04:19 UTC');
  const now = figuresOf([e('k1', { low: -3.1 }), e('k2', { low: 5 }), e('k3', { near: ['k2' as never] }), e('k4', { changed: 20799 }), e('k5')], '2026-12-12 04:19 UTC');
  const m = compareFigures(before, now, new Set(['k2']), new Set(['k4']));
  it('lists the unwritten page whose own figure moved, with the field, and not the written one', () => {
    expect(m.moved).toEqual([{ key: 'k1', name: 'Plant k1', fields: ['low'] }, { key: 'k4', name: 'Plant k4', fields: ['changed'] }]);
    expect(m).toMatchObject({ compared: 3, written: 1, newPages: 1, gone: 1, cross: { near: 1 }, unwrittenStamps: ['k4'] });
  });
  it('says the counts in the words the daily plan reads', () => {
    const w = movesWords(m, before.at);
    expect(w[0]).toBe("  the change check: 2 pages' own figures moved with no step writing them, of 3 compared with the index of 2026-12-11 04:19 UTC (1 written by a step since, 1 new, 1 gone): changed 1, low 1; listed in index-moves.txt");
    expect(w[1]).toBe('  the change check: 1 pages whose change stamp moved with no step writing them (k4; listed in index-moves.txt)');
    expect(w[2]).toBe('  the change check: fields another page or a file decides, moved on pages no step wrote: near 1 (counted, not stopped on)');
    const quiet = movesWords(compareFigures(before, before, new Set(), new Set()), before.at);
    expect(quiet[0]).toMatch(/^  the change check: 0 pages' own figures moved with no step writing them, of 5 compared/);
    expect(quiet[1]).toBe('  the change check: 0 pages whose change stamp moved with no step writing them');
  });
});

describe('r253a 2: the ledger', () => {
  it('names a dossier written whole, and nothing else', () => {
    const dir = mkdtempSync(join(tmpdir(), 'r253a-ledger-'));
    const ledger = join(dir, LEDGER_FILE);
    mkdirSync(join(dir, 'v3'));
    writeAtomic(join(dir, 'v3', 'k11.json'), '{}'); // no ledger named: nothing
    expect(existsSync(ledger)).toBe(false);
    setWriteLedger(ledger, '--fill inat');
    try {
      writeAtomic(join(dir, 'v3', 'k12.json'), '{}');
      writeAtomic(join(dir, 'v3', 'g3456.json'), '{}');
      writeAtomic(join(dir, 'v3', 'index.json'), '[]');
      ledgerHeld(() => writeAtomic(join(dir, 'v3', 'k13.json'), '{}'));
    } finally { setWriteLedger(null); }
    writeAtomic(join(dir, 'v3', 'k14.json'), '{}');
    expect(readFileSync(ledger, 'utf8')).toBe('k12\t--fill inat\ng3456\t--fill inat\n');
    expect([...ledgerKeys(readFileSync(ledger, 'utf8'))]).toEqual(['k12', 'g3456']);
  });
});

const ROOT = resolve('.');
const run = (cwd: string, ...more: string[]) => spawnSync(process.execPath, ['--import', pathToFileURL(join(ROOT, 'node_modules/tsx/dist/loader.mjs')).href, join(ROOT, 'scripts/build-dossiers.ts'), '--index', ...more], { cwd, encoding: 'utf8', env: { ...process.env, TSX_TSCONFIG_PATH: join(ROOT, 'tsconfig.json') } });

describe('r253a 3: --index runs the check', () => {
  it('keeps the figures, catches a change round the builder, passes one a step wrote, and says 0 when nothing changed', () => {
    const dir = mkdtempSync(join(tmpdir(), 'r253a-index-'));
    const v3 = join(dir, 'static/s/v3');
    mkdirSync(v3, { recursive: true });
    const files = readdirSync(join(ROOT, 'fixtures/dossiers/s/v3')).filter((f) => /^[kg]\d+\.json$/.test(f)).sort();
    for (const f of files) copyFileSync(join(ROOT, 'fixtures/dossiers/s/v3', f), join(v3, f));
    const first = run(dir);
    expect(first.status, first.stderr).toBe(0);
    expect(first.stdout).toContain(`the change check: not run, no figures kept by an earlier index (${FIGURES_FILE}); this index's are kept for the next`);
    expect(existsSync(join(dir, FIGURES_FILE))).toBe(true);
    // A dossier changed round the builder: its records' count moves, and no step names it.
    const [a, b] = files;
    const da = JSON.parse(readFileSync(join(v3, a), 'utf8'));
    da.occurrences.nOpenInRange += 7;
    writeFileSync(join(v3, a), JSON.stringify(da));
    // Another changed by a step, which the ledger names.
    const db = JSON.parse(readFileSync(join(v3, b), 'utf8'));
    db.occurrences.nOpenInRange += 5;
    writeFileSync(join(v3, b), JSON.stringify(db));
    appendFileSync(join(dir, LEDGER_FILE), `${b.replace('.json', '')}\t--fill test\n`);
    const second = run(dir);
    expect(second.status, second.stderr).toBe(0);
    expect(second.stdout).toMatch(new RegExp(`the change check: 1 pages' own figures moved with no step writing them, of ${files.length - 1} compared with the index of [0-9-]+ [0-9:]+ UTC \\(1 written by a step since, 0 new, 0 gone\\): (changed 1, open 1|open 1, changed 1); listed in index-moves.txt`));
    expect(second.stdout).toContain(`the change check: 1 pages whose change stamp moved with no step writing them (${a.replace('.json', '')}; listed in index-moves.txt)`);
    expect(readFileSync(join(dir, MOVES_FILE), 'utf8')).toContain(`${a.replace('.json', '')}\t`); // source-text: not code, the builder's output in a scratch folder (index-moves.txt)
    // Round 254: a finding is held until it has been read. The figures and the ledger stay, so the next index, the one a
    // plan's review reads, names the same page (on 170ee7bd: FAILED, the figures replaced and the third run said 0).
    expect(second.stdout).toContain('the change check: the figures of ');
    expect(readFileSync(join(dir, LEDGER_FILE), 'utf8')).toBe(`${b.replace('.json', '')}\t--fill test\n`);
    const third = run(dir);
    expect(third.status, third.stderr).toBe(0);
    expect(third.stdout).toMatch(/the change check: 1 pages' own figures moved with no step writing them/);
    // Read, and taken: --accept-moves keeps this index's figures and empties the ledger.
    const taken = run(dir, '--accept-moves');
    expect(taken.status, taken.stderr).toBe(0);
    expect(taken.stdout).toMatch(/the change check: 1 pages' own figures moved with no step writing them/);
    expect(taken.stdout).not.toContain('the change check: the figures of ');
    expect(taken.stdout).toMatch(/the parts check: 0 parts of a page held by fewer pages than at the index of [0-9-]+ [0-9:]+ UTC\n/); // round 385: counted by the index that is written
    expect(readFileSync(join(dir, LEDGER_FILE), 'utf8')).toBe('');
    // Nothing changed since: the same index, said as 0.
    const fourth = run(dir);
    expect(fourth.status, fourth.stderr).toBe(0);
    expect(fourth.stdout).toContain("the change check: 0 pages' own figures moved with no step writing them");
    expect(fourth.stdout).toContain('the change check: 0 pages whose change stamp moved with no step writing them');
    // Round 385: said on the short path too, where no dossier changed: the daily plan's review reads the line on every run.
    expect(fourth.stdout).toContain('the parts check: 0 parts of a page held by fewer pages than at the index of ');
  }, 360_000);

  it('the daily plan\'s review checks both counts', () => {
    const plan = readFileSync('scripts/corpus-plan-daily.txt', 'utf8');
    expect(plan).toContain("expect let MV /the change check: ([\\d,]+) pages' own figures moved with no step writing them/");
    expect(plan).toContain('expect let US /the change check: ([\\d,]+) pages whose change stamp moved with no step writing them/');
    expect(plan).toMatch(/expect MV = 0\r?\nexpect US = 0/);
    // The regexes find the counts in the words the builder prints.
    expect(/the change check: ([\d,]+) pages' own figures moved with no step writing them/.exec(movesWords(compareFigures(figuresOf([], 'x'), figuresOf([], 'y'), new Set(), new Set()), 'x')[0])?.[1]).toBe('0');
  });
});
