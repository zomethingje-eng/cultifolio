/**
 * Round 456: the published copy's zip, written one file at a time (`scripts/zip-out.ts`).
 *   1. What goes in comes out, by another program's reader (fflate), names and words past ASCII too.
 *   2. Past 65,535 files the ZIP64 end record says how many there are. December's copy held 73,379 and said 7,843.
 *   3. The species files handed on one by one, and the files returned, are the bundle as it was.
 * On 8e20cde1 (round 455) there is no such module, and `buildBundle` returns every species file: FAILED.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { strFromU8, unzipSync } from 'fflate';
import { zipTo } from '../../scripts/zip-out';
import { buildBundle } from '../../scripts/export-corpus-lib';

const dir = mkdtempSync(join(tmpdir(), 'r456b-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('r456b: the published zip', () => {
  it('gives back what was put in it', () => {
    const f = join(dir, 'a.zip'), z = zipTo(f, '2027-01-01'), long = 'Aloë × hybrida · 12 °C\n'.repeat(5000);
    z.put('species/a.json', '{"n":1}'); z.put('README.md', long); z.put('empty.txt', '');
    expect(() => z.put('README.md', 'again')).toThrow('twice');
    expect(z.end()).toEqual({ files: 3, bytes: readFileSync(f).length });
    const back = Object.fromEntries(Object.entries(unzipSync(readFileSync(f))).map(([k, v]) => [k, strFromU8(v)]));
    expect(back).toEqual({ 'species/a.json': '{"n":1}', 'README.md': long, 'empty.txt': '' });
  });
  it('says how many files it holds past 65,535', () => {
    const f = join(dir, 'b.zip'), z = zipTo(f, '2027-01-01'), N = 65_600;
    for (let i = 0; i < N; i++) z.put(`s/${i}`, 'x');
    z.end();
    const b = readFileSync(f), end = b.length - 22, loc = end - 20;
    expect([b.readUInt32LE(end), b.readUInt16LE(end + 8), b.readUInt16LE(end + 10)], 'the ordinary record: read the other').toEqual([0x06054b50, 0xffff, 0xffff]);
    expect(b.readUInt32LE(loc)).toBe(0x07064b50);
    const wide = Number(b.readBigUInt64LE(loc + 8));
    expect(b.readUInt32LE(wide)).toBe(0x06064b50);
    expect([b.readBigUInt64LE(wide + 24), b.readBigUInt64LE(wide + 32)]).toEqual([BigInt(N), BigInt(N)]);
    expect(Object.keys(unzipSync(b)).length).toBe(N);
  }, 120_000);
  it('holds the same files, handed on one by one', () => {
    const d = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
    const c = { index: [{ key: d.key, slug: d.slug, name: d.name.scientific }] as never, dossiers: new Map([[d.key, d]]) }, o = { version: 't', homepage: 'h', repo: 'r', today: '2026-12-31' };
    const whole = buildBundle(c, o), handed: Record<string, string> = {}, rest = buildBundle(c, { ...o, each: (n, t) => { handed[n] = t; } });
    expect(Object.keys(handed)).toEqual([`species/${d.slug}.json`]);
    expect(Object.keys(rest.files)).not.toContain(`species/${d.slug}.json`);
    expect({ ...handed, ...rest.files }).toEqual(whole.files);
  });
});
