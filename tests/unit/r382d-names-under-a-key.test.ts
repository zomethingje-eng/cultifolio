/**
 * Round 382 (the reviewer's reply 98): a page that reads a large GBIF name reads only the records filed under names Kew
 * holds as its plant. Proves:
 * 1, GBIF's names under a key are all given to the rule, one that is another page's key among them, and one below that;
 * 2, on the three pages of the most recorded species where such names were read, the list leaves them out.
 * On 63235d95: both FAILED.
 */
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { loadBackbone } from '../../scripts/backbone-load';
import { parseExtraKeys } from '$dossier/extra-keys';

const row = (id: number, parent: number, syn: boolean, rank: string, name: string) => {
  const c = Array(30).fill('\\N');
  c[0] = String(id); c[1] = String(parent); c[3] = syn ? 't' : 'f'; c[4] = syn ? 'SYNONYM' : 'ACCEPTED'; c[5] = rank; c[10] = '6'; c[18] = name; c[19] = name;
  return c.join('\t');
};

describe('r382d', () => {
  it('1. every name under a key, whichever other page reads it', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'r382d-')), 'simple.txt.gz');
    writeFileSync(file, gzipSync([row(1, 0, false, 'SPECIES', 'Testia magna'), row(2, 1, false, 'SUBSPECIES', 'Testia magna alba'), row(3, 2, true, 'SPECIES', 'Testia alba'), row(4, 1, true, 'SPECIES', 'Testia nigra')].join('\n') + '\n'));
    const bb = (await loadBackbone(file, new Set()))!;
    await bb.readUnder(new Set([1, 2, 4])); // 2 and 4 are keys other pages read
    expect(bb.under!(1).map((u) => u.key)).toEqual([2, 3, 4]);
    expect(bb.under!(2).map((u) => u.key)).toEqual([3]);
  });
  it('2. the three pages', () => {
    const keys = parseExtraKeys(readFileSync('scripts/extra-keys-kew.txt', 'utf8'));
    const not = (page: string, key: number) => keys.find((k) => k.pageId === page && k.key === key)!.except;
    expect(not('k2636464', 5341197)).toContain(5662067); // Anchusa ovata
    expect(not('k2938788', 5365013)).toEqual(expect.arrayContaining([3012047, 5365018, 7648045])); // Alchemilla occidentalis
    expect(not('k3137941', 3992189)).toEqual(expect.arrayContaining([2688374, 7936981])); // Lycopodium dubium
  });
});
