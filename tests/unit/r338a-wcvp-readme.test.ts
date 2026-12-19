/**
 * Round 338 (the coordinator, 19 December 2026): wcvpFileDay read README_WCVP.xlsx with the tar first on PATH. Under Git
 * Bash that is GNU tar, which reads "C:\..." as a remote host and fails; the day then fell back to wcvp_names.csv's own,
 * without a word, and round 333's licence check never ran. It now reads the workbook in Node (fflate), and a README it
 * cannot read says so in the log.
 *
 * 1. With no Windows tar on PATH (none at all, or GNU tar first where Git's is installed), the README's day and licence
 *    are read. Failed on main: the names file's day.
 * 2. A README that is not a workbook: the loader says it could not be read, that the licence is not checked, and takes
 *    the names file's day. Failed on main: no line.
 * Each on a made-up folder of its own.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { existsSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strToU8, zipSync } from 'fflate';
import { wcvpFileDay } from '../../scripts/bulk-load';

const readme = (licence: string) => `<sst><si><t>Licensed under</t></si><si><t>${licence}</t></si><si><t>Version "16"</t></si><si><t>Extracted: 04/06/2026</t></si></sst>`;

function folder(readmeBytes: Uint8Array) {
  const dir = mkdtempSync(join(tmpdir(), 'r338a-'));
  writeFileSync(join(dir, 'README_WCVP.xlsx'), readmeBytes);
  writeFileSync(join(dir, 'wcvp_names.csv'), 'plant_name_id|taxon_name\n');
  const day = new Date('2026-07-01T12:00:00Z');
  utimesSync(join(dir, 'wcvp_names.csv'), day, day);
  return dir;
}

describe('r338a: Kew\'s README read whatever the shell', () => {
  const PATH = process.env.PATH, Path = process.env.Path;
  afterEach(() => { process.env.PATH = PATH; if (Path !== undefined) process.env.Path = Path; vi.restoreAllMocks(); });

  it('1: with no Windows tar first on PATH, the README\'s day and licence are read', () => {
    const dir = folder(zipSync({ 'xl/sharedStrings.xml': strToU8(readme('http://creativecommons.org/licenses/by/3.0')) }));
    const gnu = 'C:/Program Files/Git/usr/bin';
    const empty = mkdtempSync(join(tmpdir(), 'r338a-path-'));
    const shell = [existsSync(join(gnu, 'tar.exe')) ? gnu : null, empty].filter(Boolean).join(process.platform === 'win32' ? ';' : ':');
    process.env.PATH = shell; if (Path !== undefined) process.env.Path = shell;
    try {
      expect(wcvpFileDay(dir)).toBe('2026-06-04');
      const other = folder(zipSync({ 'xl/sharedStrings.xml': strToU8(readme('http://creativecommons.org/licenses/by/4.0')) }));
      try { expect(() => wcvpFileDay(other)).toThrow(/by\/4\.0/); } finally { rmSync(other, { recursive: true, force: true }); }
    } finally {
      rmSync(dir, { recursive: true, force: true }); rmSync(empty, { recursive: true, force: true });
    }
  });

  it('2: a README that cannot be read says so in the log, and the names file\'s day is taken', () => {
    const dir = folder(strToU8('not a workbook'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      expect(wcvpFileDay(dir)).toBe('2026-07-01');
      const said = warn.mock.calls.map((c) => String(c[0]));
      expect(said).toHaveLength(1);
      expect(said[0]).toContain('README_WCVP.xlsx could not be read');
      expect(said[0]).toContain("Kew's licence is not checked");
      expect(said[0]).toContain("wcvp_names.csv's own day");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
