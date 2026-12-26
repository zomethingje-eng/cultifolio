/**
 * Round 410 (docs/REVIEW-ROUND-410.md), the records and the imports as the third outside reviews found them.
 *
 * 1. A figure left as the edit form showed it is the stored one, in inches and in °F. On 92d3cb2f: 4 mm became 5.1 mm by a
 *    Save that touched nothing (0.2 in, turned back).
 * 2. An import whose page closed counts what is in from the collection: none, some, all; its Undo covers exactly those. On
 *    92d3cb2f: "stopped at 0 of 29" with 29 in, beside Undo for the import before.
 * 3. "Sold" and "given away" in a sheet are one reason, and the note keeps which. On 92d3cb2f: the note was empty.
 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { keepStored, inToMm, mmToIn, cToF, fToC, fixed } from '../../src/lib/core/units';
import { readIdentCells } from '../../src/lib/core/identity';
import { markOpen, readOpen, openWords, openDone, readImport, keepImport, undoLabel, OPEN_IMPORT } from '../../src/lib/import/undo';

const lenN = (mm: number) => fixed(mmToIn(mm), 2).replace(/0$/, '');
const toMm = (n: number) => Math.round(inToMm(n) * 10) / 10;

it('1. an untouched length or temperature is not rounded into another', () => {
  for (let mm = 0.5; mm <= 3000; mm = Math.round((mm + 0.5) * 10) / 10) expect(keepStored(mm, Number(lenN(mm)), (v) => Number(lenN(v)), toMm)).toBe(mm);
  const shown = (c: number) => Math.round(cToF(c) * 10) / 10, store = (f: number) => Math.round(fToC(f) * 100) / 100;
  for (let c = -400; c <= 400; c++) expect(keepStored(c / 10, shown(c / 10), shown, store)).toBe(c / 10);
  expect(keepStored(4, 0.25, (v) => Number(lenN(v)), toMm)).toBe(6.4); // typed over: what was typed
  expect(keepStored(undefined, 0.25, (v) => Number(lenN(v)), toMm)).toBe(6.4);
  expect([4, 9, 69.9, 25.4].map(lenN)).toEqual(['0.16', '0.35', '2.75', '1.0']);
  // What is typed in inches is read back as typed.
  for (const t of [0.25, 0.5, 1.75, 2.75, 12.5]) expect(Number(lenN(toMm(t)))).toBe(t);
});

let kept: Map<string, string>;
beforeEach(() => {
  kept = new Map();
  vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v), removeItem: (k: string) => kept.delete(k) });
  vi.stubGlobal('navigator', { locks: { query: async () => ({ held: [] }) } });
});
afterEach(() => vi.unstubAllGlobals());
const at = () => new Date(Date.now() - 60_000).toISOString();
const older = () => keepImport({ at: new Date(Date.now() - 3600_000).toISOString(), plants: ['old1', 'old2'], places: [] });
const here = () => true;

it('2. a page closed before its count was written: what is in is counted, and Undo is for it', async () => {
  const keys = ['k#1', 'k#2', 'k#3'];
  const landed = (n: number, gone = 0) => () => ({ all: n, plants: ['a', 'b', 'c'].slice(0, n - gone), at: Date.now() - 30_000 });
  older(); markOpen({ at: at(), name: 'plants.csv', done: 0, total: 3, keys });
  let m = (await readOpen(landed(3)))!;
  expect([m.done, openDone(m)]).toEqual([3, true]);
  expect(openWords(m)).toBe('The import of plants.csv finished: all 3 plants are in, though its page was closed before it could say so.');
  expect(readImport(Date.now(), here)!.plants).toEqual(['a', 'b', 'c']);
  expect(undoLabel(readImport(Date.now(), here)!, here)).toBe('Undo the import of 3 plants');
  // Offered once: "Keep, and stop offering" is not answered with the same offer.
  kept.delete('cultifolio.lastImport');
  await readOpen(landed(3));
  expect(readImport(Date.now(), here)).toBeNull();
  // Some: a removed one was added too.
  older(); markOpen({ at: at(), name: 'plants.csv', done: 0, total: 3, keys });
  m = (await readOpen(landed(2, 1)))!;
  expect(openWords(m)).toBe('The import of plants.csv stopped at 2 of 3 plants, when its page was closed.');
  expect(readImport(Date.now(), here)!.plants).toEqual(['a']);
  // None: the import before keeps its own Undo, and is not said to be this one.
  older(); markOpen({ at: at(), name: 'plants.csv', done: 0, total: 3, keys, places: ['s1'] });
  m = (await readOpen(landed(0)))!;
  expect(openWords(m)).toBe('The import of plants.csv stopped before any of its 3 plants was added, when its page was closed. One space it made is here.');
  expect(readImport(Date.now(), here)!.plants).toEqual(['old1', 'old2']);
});

it('2. the rest of a sheet: Undo covers the press before it; a finished note goes after a day', async () => {
  markOpen({ at: at(), name: 'plants.csv', done: 0, total: 1, keys: ['k#4'], before: { at: at(), plants: ['a', 'b'], places: ['s'] } });
  await readOpen(() => ({ all: 1, plants: ['d'], at: Date.now() - 30_000 }));
  const mark = readImport(Date.now(), here)!;
  expect([mark.plants, mark.places, mark.parts!.length]).toEqual([['a', 'b', 'd'], ['s'], 2]);
  markOpen({ at: new Date(Date.now() - 2 * 86_400_000).toISOString(), name: 'plants.csv', done: 0, total: 1, keys: ['k'] });
  expect(await readOpen(() => ({ all: 1, plants: ['d'], at: 1 }))).toBeNull();
  expect(kept.has(OPEN_IMPORT)).toBe(false);
});

it('3. sold and given away are told apart', () => {
  const of = (deacc: string, deaccNote?: string) => readIdentCells({ deacc, ...(deaccNote ? { deaccNote } : {}) }, 'unknown').fields;
  expect(of('sold')).toMatchObject({ deacc: 'given', deaccNote: 'Sold.' });
  expect(of('Given away')).toMatchObject({ deacc: 'given', deaccNote: 'Given away.' });
  expect(of('sold', 'to a friend')).toMatchObject({ deacc: 'given', deaccNote: 'to a friend' });
  expect(of('Given away or sold').deaccNote).toBeUndefined();
});
