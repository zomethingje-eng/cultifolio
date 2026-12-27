/**
 * Round 422 (docs/REVIEW-ROUND-422.md): `--fill few-places --from <list>` names the pages it writes in the write ledger, so the next
 * index's change check does not stop on them; a page it leaves is not named, and a second run writes nothing.
 *
 * On 307362af: FAILED (the ledger was off for every fill that derives a page as the dry run does; 1,572 pages were named by hand).
 */
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ledgerKeys, LEDGER_FILE } from '../../scripts/index-moves';

const ROOT = resolve('.'), PAGE = 'static/s/v3/k2735933.json';

describe('r422a: the marks a list writes are named', () => {
  it('one page marked and named, one no longer here, and nothing the second time', () => {
    const dir = mkdtempSync(join(tmpdir(), 'cultifolio-r422a-'));
    mkdirSync(join(dir, 'static/s/v3'), { recursive: true });
    mkdirSync(join(dir, 'scripts'));
    copyFileSync('scripts/tdwg3-shapes.json', join(dir, 'scripts/tdwg3-shapes.json'));
    copyFileSync('fixtures/dossiers/s/v3/k2735933.json', join(dir, PAGE));
    const page = () => JSON.parse(readFileSync(join(dir, PAGE), 'utf8')), was = page();
    writeFileSync(join(dir, 'marks.tsv'), `k2735933\tyes\t${was.occurrences.nOpenInRange}\t${was.occurrences.nRestrictedInRange}\nk1\tyes\t1\t1\n`);
    const run = () => spawnSync(process.execPath, ['--import', pathToFileURL(join(ROOT, 'node_modules/tsx/dist/loader.mjs')).href, join(ROOT, 'scripts/build-dossiers.ts'), '--fill', 'few-places', '--from', 'marks.tsv'], { cwd: dir, encoding: 'utf8', env: { ...process.env, TSX_TSCONFIG_PATH: join(ROOT, 'tsconfig.json') } }).stdout;
    expect(run()).toContain('2 pages listed, 1 written with a mark, 0 as they are, 0 left (their records are no longer those counted), 1 no longer here.');
    expect(page()).toEqual({ ...was, occurrences: { ...was.occurrences, fewPlaces: true } });
    const ledger = readFileSync(join(dir, LEDGER_FILE), 'utf8');
    expect([...ledgerKeys(ledger)]).toEqual(['k2735933']);
    expect(ledger).toContain('--fill few-places --from marks.tsv');
    expect(run()).toContain('0 written with a mark, 1 as they are');
    expect(readFileSync(join(dir, LEDGER_FILE), 'utf8')).toBe(ledger);
  }, 60_000);
});
