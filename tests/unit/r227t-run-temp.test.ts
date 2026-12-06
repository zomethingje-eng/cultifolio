/**
 * r227t: each unit run's temporary folder is its own and goes when the run ends (tests/unit/helpers/run-temp.ts;
 * 6 December 2026, the PC at 3 GB free with 46,969 folders, about 37 GB, left in %TEMP% by the runs since 27 November).
 * Before (6b516c2): no global setup, so os.tmpdir() in a test was the machine's own temporary folder, and the helper did
 * not exist; checks 1 and 3 FAILED.
 */
import { describe, it, expect } from 'vitest';
import { tmpdir } from 'node:os';
import { basename, dirname } from 'node:path';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync, symlinkSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { enter, leave } from './helpers/run-temp';

describe('r227t: the run\'s own temporary folder', () => {
  it('1: a test\'s os.tmpdir() is this run\'s folder, under the machine\'s', () => {
    expect(basename(tmpdir())).toMatch(/^cultifolio-unit-/);
    expect(process.env.TEMP).toBe(tmpdir());
  });

  it('2: leave removes the folder and its contents and puts the variables back', () => {
    const env: NodeJS.ProcessEnv = { TEMP: 'a', TMP: undefined, TMPDIR: 'c' };
    const before = { TEMP: env.TEMP, TMP: env.TMP, TMPDIR: env.TMPDIR };
    const dir = enter(env, tmpdir());
    expect([env.TEMP, env.TMP, env.TMPDIR]).toEqual([dir, dir, dir]);
    mkdirSync(join(dir, 'pages', 'a'), { recursive: true });
    writeFileSync(join(dir, 'pages', 'a', 'x.json'), '{}');
    leave(dir, before, env);
    expect(existsSync(dir)).toBe(false);
    expect(env).toEqual({ TEMP: 'a', TMPDIR: 'c' });
  });

  it('3: leave removes a link inside the folder, never what it points to', () => {
    const outside = mkdtempSync(join(dirname(tmpdir()), 'r227t-keep-'));
    writeFileSync(join(outside, 'keep.txt'), 'kept');
    const env: NodeJS.ProcessEnv = {};
    const dir = enter(env, tmpdir());
    symlinkSync(outside, join(dir, 'link'), 'junction');
    leave(dir, {}, env);
    expect(existsSync(dir)).toBe(false);
    expect(readFileSync(join(outside, 'keep.txt'), 'utf8')).toBe('kept');
  });
});
