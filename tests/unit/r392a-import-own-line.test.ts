/**
 * Round 392 (the outside reviews of 24 December 2026): what an import writes is what its sheet says, line by line.
 *
 * On b98431b2:
 *   1 to 3 FAILED: every plant after the first in a group of 50 took the first plant's pot, collector, clone, own field and
 *     older name wherever its own cell was empty.
 *   4 FAILED: a sheet with an earlier holder ("ex") stopped at that line, with the lines before it written twice.
 *   the pots' units FAILED for the bare numbers under "(cm)", "(in)" and ", mm" ("8").
 *   5 FAILED: a write the database refuses half way (a value it cannot copy) kept the half before it.
 */
import 'fake-indexeddb/auto';
import { wipeMeta } from './helpers/isolate';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { parseCsv, guessMapping } from '$lib/import/csv';
import { rowsFromSheet } from '$lib/import/rows';
import type { NameCheck } from '$lib/import/check';

async function boot() {
  vi.resetModules();
  const vault = await import('$lib/db/vault');
  const { collection } = await import('$lib/db/collection.svelte');
  const { planNumbers } = await import('$lib/import/plan');
  const { checkKey } = await import('$lib/import/check');
  const { commitImport } = await import('$lib/import/commit');
  return { vault, collection, planNumbers, checkKey, commitImport };
}
beforeEach(async () => {
  const { vault } = await boot();
  await vault.wipeVault();
  await wipeMeta(vault);
  await vault.setMeta('device', 'aaaaaaaaaaaa');
}, 60_000);

function sheet(text: string) {
  const cells = parseCsv(text);
  return rowsFromSheet(cells, guessMapping(cells, true), true, '2026-12-24').rows;
}
async function bring(text: string, checks: Record<string, NameCheck> = {}, touch?: (rows: ReturnType<typeof sheet>) => void) {
  const b = await boot();
  await b.collection.load();
  const rows = sheet(text);
  touch?.(rows);
  const plan = b.planNumbers(rows, [], b.collection.scheme, 2026, (n) => b.collection.isNumberTaken(n));
  const byKey = new Map(Object.entries(checks).map(([n, c]) => [b.checkKey(n), c]));
  const result = await b.commitImport(rows, byKey, plan, { makePlaces: false });
  const again = await boot(); // as the next visit reads it, from the database
  await again.collection.load();
  return { result, kept: [...again.collection.accessions].sort((a, b) => String(a.acc).localeCompare(String(b.acc))) };
}

describe('an empty cell stays empty (round 392)', () => {
  it('1. the pot, the collector and the clone are each line\'s own', async () => {
    const { result, kept } = await bring('species,pot,collector,clone\nCopiapoa cinerea,10 cm,J. Example,Clone A\nWelwitschia mirabilis,,,\nCopiapoa humilis,,,\nLithops lesliei,8,,Clone B\n');
    expect(result.failed).toBeFalsy();
    expect(kept.map((a) => [a.taxonName, a.medPot ?? null, a.collector ?? null, a.clone ?? null])).toEqual([
      ['Copiapoa cinerea', '10 cm', 'J. Example', 'Clone A'],
      ['Welwitschia mirabilis', null, null, null],
      ['Copiapoa humilis', null, null, null],
      ['Lithops lesliei', '8', null, 'Clone B']
    ]);
  });
  it('2. thirty plants with seven pots are thirty plants with seven pots', async () => {
    const pots = Array.from({ length: 30 }, (_, i) => ([0, 3, 9, 12, 18, 21, 29].includes(i) ? String(8 + (i % 4)) : ''));
    const { kept } = await bring(`species,pot,notes\n${pots.map((p, i) => `Copiapoa cinerea,${p},line ${i + 1}`).join('\n')}\n`);
    expect(kept.map((a) => a.medPot ?? '')).toEqual(pots);
    expect(kept.map((a) => a.notes)).toEqual(pots.map((_, i) => `line ${i + 1}`));
  });
  it('3. an older name and a field of the grower\'s own are each line\'s own', async () => {
    const { kept } = await bring(
      'species,notes\nAloe haemanthifolia,a\nWelwitschia mirabilis,b\n',
      { 'Aloe haemanthifolia': { s: 'near', suggestion: 'Kumara haemanthifolia', key: 7, why: 'older name' } as NameCheck },
      (rows) => { rows[0].own = { own1: 'bench 4' } as (typeof rows)[number]['own']; }
    );
    expect(kept.map((a) => [a.olderOf ?? null, (a as unknown as { own1?: string }).own1 ?? null])).toEqual([['Kumara haemanthifolia', 'bench 4'], [null, null]]);
  });
});

describe('a pot keeps the unit its column names (round 392)', () => {
  it.each([['Pot size (cm)', '8', '8 cm'], ['Pot size (in)', '4', '4 in'], ['Pot, mm', '90', '90 mm'], ['Pot', '8', '8'], ['Pot size', '8', '8'], ['Pot size (cm)', '8 cm deep', '8 cm deep'], ['Pot size (cm)', '', null], ['Container', '9', '9']])('%s: "%s" is %s', (col, cell, want) => {
    const cells = parseCsv(`species;${col}\nAloe vera;${cell}\n`, ';');
    expect(rowsFromSheet(cells, { name: 0, pot: 1 }, true, '2026-12-24').rows[0].pot ?? null).toBe(want);
  });
});

describe('a sheet with an earlier holder (round 392)', () => {
  it('4. is imported whole, each plant once, from the page\'s own reactive lines', async () => {
    const { result, kept } = await bring('species,ex,notes\nCopiapoa cinerea,,one\nWelwitschia mirabilis,Old Collection,two\nCopiapoa humilis,,three\n', {}, (rows) => {
      for (const r of rows) if (r.ident?.exChain) r.ident = new Proxy({ ...r.ident, exChain: new Proxy([...r.ident.exChain], {}) }, {});
    });
    expect(result.failed).toBeFalsy();
    expect(kept.map((a) => [a.taxonName, a.exChain ?? null, a.notes]).sort()).toEqual([['Copiapoa cinerea', null, 'one'], ['Copiapoa humilis', null, 'three'], ['Welwitschia mirabilis', ['Old Collection'], 'two']]);
    expect(new Set(kept.map((a) => a.acc)).size).toBe(3);
  });
});

describe('a write lands whole or not at all (round 392)', () => {
  it('5. a value the database cannot copy stores nothing of its write', async () => {
    const b = await boot();
    await b.collection.load();
    const chain = new Proxy(['Old Collection'], {}); // as a page's own reactive list is: structured clone refuses it
    await expect(b.collection.addAccessions(2, { taxonName: 'Copiapoa cinerea' } as never, [{}, { exChain: chain } as never])).rejects.toThrow();
    const again = await boot();
    await again.collection.load();
    expect(again.collection.accessions).toEqual([]);
    // The number was not spent either: the next plant takes the first.
    const a = await again.collection.addAccession({ taxonName: 'Copiapoa humilis' } as never);
    expect(a.acc).toMatch(/-0001$/);
  });
});
