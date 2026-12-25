/**
 * Round 399: the tracker's faults the coordinator's own review of 24 December 2026 found, each by what the grower sees.
 * 1. A pot put right to the words of an older Repotted line is shown; it was saved and never drawn.
 * 2. A Died line removed and put back has the plant's note back with it.
 * 3. The earlier of four repots removed relinks the next one after it, not the newest that fits.
 * 4. A Repotted line removed after its pot or its why was corrected says its mix stays.
 * 5. The spreadsheet's pot is the pot the plant's page gives.
 * 6. A backup carries "Botanical names first".
 * On b89f44a2, read from its code and not run there, 1 to 5 fail (now: "11 cm"; no deaccNote; relink D; stays null; pot "9 cm"). 6 is read in the browser's
 * own settings by r399d (tests/e2e).
 */
import { describe, expect, it } from 'vitest';
import { potNow } from '$core/pot-now';
import { removalOf, wasOf, type LogLine } from '$core/line-undo';
import { plantsCsv } from '$lib/backup/backup';
import { materialise } from '$core/log';
import type { Change } from '$core/log';

const mm = (n: number) => `${n} mm`;
const stamp = (day: string, n = 0) => `${String(Date.parse(`${day}T12:00:00Z`) + n).padStart(13, '0')}-0001-devA0001`;

describe('r399c 1: the pot put right to an older line\'s words', () => {
  const lines = [{ id: 'b', t: 'repot', d: '2026-11-01', medPot: '11 cm' }, { id: 'a', t: 'repot', d: '2026-03-01', medPot: '9 cm' }];
  const at = (id: string) => (id === 'a' ? stamp('2026-03-01') : stamp('2026-11-01'));
  it('is the pot now, recorded the day it was corrected', () => {
    expect(potNow({ pot: '9 cm', on: '2026-12-24', at: stamp('2026-12-24') }, lines, mm, at)).toEqual({ now: { text: '9 cm', d: '2026-12-24', repot: false }, before: { text: '11 cm', d: '2026-11-01', repot: true } });
  });
  it('and the plant\'s pot written with its own line is still that line\'s', () => {
    expect(potNow({ pot: '11 cm', on: '2026-11-01', at: stamp('2026-11-01', 3) }, lines, mm, at).now).toEqual({ text: '11 cm', d: '2026-11-01', repot: true });
    // The newer line removed puts "9 cm" back on the plant that day: it is the March repotting's still, not a pot of today.
    expect(potNow({ pot: '9 cm', on: '2026-12-24', at: stamp('2026-12-24') }, [lines[1]], mm, at).now).toEqual({ text: '9 cm', d: '2026-03-01', repot: true });
  });
});

describe('r399c 2 to 4: a line removed', () => {
  it('2: the Died line\'s Undo has the note', () => {
    const set = { status: 'dead', deacc: 'died', deaccOn: '2026-12-05', deaccNote: 'rot after frost' };
    const line = { id: 'd', t: 'death', d: '2026-12-05', note: 'rot after frost', was: wasOf({ status: 'growing' }, set) } as LogLine;
    const r = removalOf(line, { ...set }, [line]);
    expect(r.back).toEqual({ status: 'growing', deacc: null, deaccOn: null, deaccNote: null });
    expect(r.set).toEqual(set);
  });
  const repot = (id: string, d: string, step: number, was: number) => ({ id, t: 'repot', d, medStep: step, was: { medStep: was } }) as unknown as LogLine;
  it('3: the next repot after it is relinked', () => {
    const [a, b, c, d] = [repot('A', '2026-01-01', 1, 0), repot('B', '2026-02-01', 2, 1), repot('C', '2026-03-01', 1, 2), repot('D', '2026-04-01', 3, 1)];
    expect(removalOf(a, { medStep: 3 }, [d, c, b, a]).relink).toMatchObject({ id: 'B', was: { medStep: 0 } });
  });
  it('4: a mix that stays is said, and one changed since is not', () => {
    const line = { id: 'r', t: 'repot', d: '2026-12-01', medStep: 2, medWhy: 'wet', was: { medStep: 0, medWhy: null } } as unknown as LogLine;
    expect(removalOf(line, { medStep: 2, medWhy: 'it held water' }, [line])).toMatchObject({ back: null, relink: null, stays: 'mix' });
    expect(removalOf(line, { medStep: 4, medWhy: 'it held water' }, [line]).stays).toBeNull();
  });
});

describe('r399c 5: the spreadsheet\'s pot', () => {
  const put = (kind: string, id: string, fields: Record<string, unknown>, t: string) => Object.entries(fields).map(([field, value]) => ({ kind, id, field, value, t }) as unknown as Change);
  const pot = (changes: Change[]) => {
    const { state, seen } = materialise(changes);
    const rows = plantsCsv([...state.values()].filter((r) => r.kind === 'accession') as never, state, seen).replace(/^\ufeff/, '').trim().split('\r\n').map((r) => r.split(','));
    return rows[1][rows[0].indexOf('pot')];
  };
  const plant = (t: string) => put('accession', 'p1', { no: '2026-0001', taxonName: 'Copiapoa cinerea', acc: '2026-0001', status: 'growing', createdAt: '2026-01-01', medPot: '9 cm' }, t);
  it('is a later Repotted line\'s size, and a pot said later still is the plant\'s own', () => {
    const line = put('event', 'e1', { acc: 'p1', d: '2026-11-01', t: 'repot', measures: { pot: 110 } }, stamp('2026-11-01'));
    expect(pot([...plant(stamp('2026-01-01')), ...line])).toBe('110 mm');
    expect(pot([...plant(stamp('2026-12-01')), ...line])).toBe('9 cm');
    expect(pot(plant(stamp('2026-01-01')))).toBe('9 cm');
  });
});
