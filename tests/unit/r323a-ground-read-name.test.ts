/**
 * Round 323 (the coordinator's yes of 18 December 2026, on DATA-1's proposal): a ground read's name holds the tally's
 * hash. A read's name hashed the cards' files only, and the maps' tally is not a card's file, so two tallies of one day
 * gave one name, and the second build would have been uploaded over the first read's folder. Held here:
 *
 * 1. Two tallies of one day give two names; the same tally twice gives the same name. `loadGround` gives every ground
 *    source the tally file's sha-256 as its `from` (the loader's half is r291a 7).
 * 2. Without `from` the name is what the cards and the pages written make it (DATA-1's 47f56a5d: a name takes in
 *    what is written, so it moves with the wording too); with pages the same, the tally's hash alone still moves it.
 *
 * Round 451: what is written takes in the read's marks (`marks.json`), so the name does too.
 *
 * Made-up tallies of three pages, the ultramafic map's alone (its words need no prepared map).
 */
import { describe, it, expect, afterAll } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSet, pagesHash, readId, type Built, type Description, type PageEntry } from '../../scripts/lists/loader';
import { loadGround, GROUND_LIST_READERS } from '../../scripts/ground/shards';
import { LIST_CARDS } from '../../src/lib/dossier/list-cards';

const dir = mkdtempSync(join(tmpdir(), 'r323a-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const ds = GROUND_LIST_READERS.filter((r) => r.id === 'rock-ultramafic').map((reader) => ({ reader, card: LIST_CARDS.find((c) => c.id === reader.id)! })) as unknown as Description[];
const index: PageEntry[] = [{ key: 'k1' }, { key: 'k2' }, { key: 'k3' }] as PageEntry[];
const head = { v: 1, day: '2026-12-17', maps: { 'rock-ultramafic': 'geodatabase_Americas.zip, 1617 polygons' }, rounded: 0 };
function tally(name: string, hitsOnK1: number): string {
  const f = join(dir, name);
  const line = (key: string, hits: number) => JSON.stringify({ key, hit: { 'rock-ultramafic': { records: 10, hits, rounded: 0 } } });
  writeFileSync(f, [JSON.stringify(head), line('k1', hitsOnK1), line('k2', 0), line('k3', 4)].join('\n') + '\n');
  return f;
}
function build(file: string) {
  const g = loadGround(ds, file, join(dir, 'no-data1'), index);
  return { g, file, built: buildSet('open', g.day, ds, g.loaded, index, 4) };
}

const written = (b: Built) => `${pagesHash(b.shards)}\nmarks ${b.now.marks}`;

describe('r323a: a ground read is named by its tally too', () => {
  const a = build(tally('a.jsonl', 5));
  const b = build(tally('b.jsonl', 6));
  const a2 = build(tally('a-again.jsonl', 5));

  it('1. two tallies of one day give two names; the same tally gives the same name', () => {
    expect(a.g.day).toBe(b.g.day);
    for (const x of [a, b]) for (const l of x.g.loaded) expect(l.from).toBe(createHash('sha256').update(readFileSync(x.file)).digest('hex'));
    expect(a.g.loaded[0].from).not.toBe(b.g.loaded[0].from);
    expect(a.built.now.read).not.toBe(b.built.now.read);
    expect(a2.built.now.read).toBe(a.built.now.read);
    for (const x of [a, b]) expect(x.built.now.read).toMatch(/^2026-12-17-[0-9a-f]{8}$/);
  });

  it('2. without `from` the name is the cards\' and the pages\'; with the same pages, the tally\'s hash alone moves it', () => {
    const bare = a.g.loaded.map(({ from: _, ...l }) => l);
    const b2 = buildSet('open', '2026-12-17', ds, bare, index, 4);
    expect(b2.now.read).toBe(readId('2026-12-17', ds, [], written(b2)));
    expect(a.built.now.read).not.toBe(b2.now.read);
    const w = written(a.built);
    expect(readId('2026-12-17', ds, [a.g.loaded[0].from], w)).toBe(a.built.now.read);
    expect(readId('2026-12-17', ds, [b.g.loaded[0].from], w)).not.toBe(a.built.now.read);
  });
});
