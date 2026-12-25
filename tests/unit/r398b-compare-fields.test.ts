/**
 * Round 398 (the reviewer's reply 102): every field of a page built again is compared with the page as it was. Proves: 1, a
 * field gone, new, changed, a list longer, shorter or in another order, each its own kind, the build's day left out; 2, the
 * keys from the build's record and from index rows; 3, run over two folders it counts the pages of each kind, names one page
 * each, names a page not in both, and prints no value.
 *
 * On af0df28a: FAILED (no such script).
 */
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { kindsOf, keysOf } from '../../scripts/compare-fields.mjs';

const kinds = (a: unknown, b: unknown) => [...(kindsOf(a, b) as Set<string>)].sort();

describe('r398b: every field', () => {
  it('1. each kind', () => {
    expect(kinds({ occurrences: { sample: { cap: 2000 } }, built: 'a' }, { occurrences: {}, built: 'b' })).toEqual(['.occurrences.sample\tgone']);
    expect(kinds({ a: 1, l: [1, 2], m: [1, 2], n: [{ t: 1 }] }, { b: 1, l: [1, 2, 3], m: [2, 1], n: [{ t: 2 }] })).toEqual(['.a\tgone', '.b\tnew', '.l\tlonger', '.m\torder', '.n[].t\tchanged']);
    expect(kinds({ x: { k12: 1 }, c: null }, { x: { k12: 2 }, c: {} })).toEqual(['.c\tchanged', '.x.#\tchanged']);
    expect(kinds({ a: [1] }, { a: [1] })).toEqual([]);
  });
  it('2. the lists', () => {
    expect(keysOf('k2\t--keys x\nk1\t--keys x\nk2\t--keys y\n')).toEqual(['k1', 'k2']);
    expect(keysOf('[{"key":"k3"},{"key":"k1"}]')).toEqual(['k1', 'k3']);
    expect(keysOf('["k3"]')).toEqual(['k3']);
  });
  it('3. run', () => {
    const dir = mkdtempSync(join(tmpdir(), 'r398b-'));
    try {
      for (const d of ['was', 'now']) mkdirSync(join(dir, d));
      const put = (d: string, k: string, v: unknown) => writeFileSync(join(dir, d, `${k}.json`), JSON.stringify(v));
      for (const k of ['k1', 'k2', 'k3']) put('was', k, { at: { lat: -12.345 }, n: 1 });
      put('now', 'k1', { at: { lat: -54.321 } }); put('now', 'k2', { at: { lat: -54.321 }, n: 1 }); put('now', 'k3', { at: { lat: -12.345 }, n: 1 });
      writeFileSync(join(dir, 'keys.txt'), 'k1\nk2\nk3\nk9\n');
      const out = execFileSync(process.execPath, ['scripts/compare-fields.mjs', '--was', join(dir, 'was'), '--now', join(dir, 'now'), '--keys', join(dir, 'keys.txt')], { encoding: 'utf8' });
      expect(out).toContain('3 pages compared over every field');
      expect(out).toMatch(/2 {2}changed {2}\.at\.lat {2}\(k1\)/);
      expect(out).toMatch(/1 {2}gone {5}\.n {2}\(k1\)/);
      expect(out).toContain('; 1 the same.');
      expect(out).toContain('1 listed and not in both folders: k9');
      expect(out).not.toMatch(/54\.3|12\.3/);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
