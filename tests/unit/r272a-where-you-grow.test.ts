/**
 * Round 272 (docs/REVIEW-ROUND-272.md; UX-5 5.1 and amendment 8, "Where you grow" set on the plant's page). Proves:
 *
 * 1. Each kind's least: Save waits for it, a figure typed out of range is refused with a reason, and nothing has a
 *    guessed default (an empty field is left out of the record).
 * 2. The space's name is its kind's word, with the first free number when that name is taken; no name is asked.
 * 3. What is saved, and the comparison it lands in: a greenhouse or a cold frame as that kind, with its floor and whether
 *    a heater holds it; a windowsill as a windowsill; Under lights as a shelf with its hours on itself, which the lens
 *    reads as a lamp with the hours alone, and as a windowsill once its hours are cleared (the existing rule).
 * 4. The toast's words: "Saved: {name}, {what was entered}." in the reader's units.
 * 5. The sheet is never in a page's first download: `lens-bus`'s `openWhere` only asks (a dynamic import there put its
 *    list of files in the species page's first download, 378 B past its ceiling); Growing it's panels, loaded after the
 *    page is drawn, load it by a dynamic import; no other file imports anything under $lib/ui/where; and with no host
 *    on the page, `openWhere` says so, so its link goes where it points.
 *
 * On da54ee79: 1 to 4 FAILED (no src/lib/ui/where/where-save.ts); 3's lamp FAILED as well (lens-bus's lampOf asked for a
 * reading of the light beside the hours, so a shelf with hours alone read as a windowsill); 5 FAILED (no openWhere).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { emptyForm, readForm, spaceName, spaceRecord, savedWords, savedPlaceWords, WHERE_KINDS, type WhereForm } from '../../src/lib/ui/where/where-save';
import { viewOfPath, lampAtOf } from '../../src/lib/climate/lens-spaces';
import { lampOf, openWhere, whereBus } from '../../src/lib/ui/ref/lens-bus.svelte';

const form = (f: Partial<WhereForm>): WhereForm => ({ ...emptyForm(), ...f });

describe('r272a 1: each kind asks its least, and refuses what is out of range', () => {
  it('the four kinds, in the sheet\'s order and words', () => {
    expect(WHERE_KINDS.map((k) => [k.label, k.asks])).toEqual([
      ['Outdoors', 'Asks your location'],
      ['A greenhouse or cold frame', 'Asks the lowest temperature inside it'],
      ['A windowsill', 'Asks its coldest temperature, or its light'],
      ['Under lights', 'Asks the hours the lamp is on']
    ]);
  });
  it('greenhouse: the lowest temperature', () => {
    expect(readForm('greenhouse', form({}), 'metric').ready).toBe(false);
    expect(readForm('greenhouse', form({ temp: '2' }), 'metric')).toMatchObject({ temp: 2, ready: true, bad: null });
    expect(readForm('greenhouse', form({ temp: '−3,5' }), 'metric').temp).toBe(-3.5);
    expect(readForm('greenhouse', form({ temp: '41' }), 'us').temp).toBe(5);
    expect(readForm('greenhouse', form({ temp: '60' }), 'metric')).toMatchObject({ ready: false, bad: '−50 to 50 °C is the range a temperature here can be.' });
    expect(readForm('greenhouse', form({ temp: 'cold' }), 'metric').bad).toBe('Type a figure such as 5.');
  });
  // Round 359: a reading alone is enough (its comparison says the day's figure lacks the hours); it was asked with them.
  it('windowsill: the coldest, or its light; the hours alone are not enough', () => {
    expect(readForm('windowsill', form({ temp: '8' }), 'metric').ready).toBe(true);
    expect(readForm('windowsill', form({ unit: 'umol', ppfd: '120', hours: '10' }), 'metric').ready).toBe(true);
    expect(readForm('windowsill', form({ unit: 'umol', ppfd: '120' }), 'metric').ready).toBe(true);
    expect(readForm('windowsill', form({ hours: '10' }), 'metric').ready).toBe(false);
    expect(readForm('windowsill', form({ temp: '8', hours: '30' }), 'metric')).toMatchObject({ ready: false, bad: 'Hours are a figure from 1 to 24.' });
  });
  it('under lights: the hours; the reading is optional', () => {
    expect(readForm('lights', form({ ppfd: '200' }), 'metric').ready).toBe(false);
    expect(readForm('lights', form({ hours: '14' }), 'metric')).toMatchObject({ hours: 14, ppfd: null, ready: true });
    expect(readForm('lights', form({ hours: '14', ppfd: '0' }), 'metric')).toMatchObject({ ready: false, bad: 'Light at the plant is a figure from 1 to 3,000 µmol/m²/s.' });
    // A temperature typed on another kind's view is not read here.
    expect(readForm('lights', form({ hours: '14', temp: 'x' }), 'metric').bad).toBeNull();
  });
});

describe('r272a 2: the name', () => {
  it('is the kind\'s word, numbered when taken', () => {
    expect(spaceName('windowsill', 'greenhouse', [])).toBe('Windowsill');
    expect(spaceName('windowsill', 'greenhouse', ['windowsill ', 'Windowsill 2'])).toBe('Windowsill 3');
    expect(spaceName('greenhouse', 'greenhouse', ['Kitchen'])).toBe('Greenhouse');
    expect(spaceName('greenhouse', 'coldframe', ['Cold frame'])).toBe('Cold frame 2');
    expect(spaceName('lights', 'greenhouse', ['Lights'])).toBe('Lights 2');
  });
});

describe('r272a 3: what is saved, and the comparison it lands in', () => {
  const view = (rec: { type?: string | null; lightHours?: number | null }) => viewOfPath([rec.type], rec.lightHours ?? null, lampAtOf([rec]));
  it('a greenhouse or a cold frame, its floor, and the heater', () => {
    const f = form({ temp: '2' });
    const r = spaceRecord('greenhouse', f, readForm('greenhouse', f, 'metric'), 'Greenhouse');
    expect(r).toEqual({ name: 'Greenhouse', type: 'greenhouse', floorC: 2, floorHeld: false });
    const c = form({ glass: 'coldframe', temp: '5', held: 'heater' });
    expect(spaceRecord('greenhouse', c, readForm('greenhouse', c, 'metric'), 'Cold frame')).toEqual({ name: 'Cold frame', type: 'coldframe', floorC: 5, floorHeld: true });
    expect(view(r)).toBe('greenhouse');
    expect(view({ type: 'coldframe' })).toBe('greenhouse');
  });
  it('a windowsill with only what was entered', () => {
    const f = form({ temp: '8' });
    const r = spaceRecord('windowsill', f, readForm('windowsill', f, 'metric'), 'Windowsill');
    expect(r).toEqual({ name: 'Windowsill', type: 'windowsill', floorC: 8 });
    expect('ppfd' in r || 'lightHours' in r).toBe(false);
    expect(view(r)).toBe('windowsill');
  });
  it('under lights: a shelf with its hours, a lamp with the hours alone, a windowsill with them cleared', () => {
    const f = form({ hours: '14' });
    const r = spaceRecord('lights', f, readForm('lights', f, 'metric'), 'Lights');
    expect(r).toEqual({ name: 'Lights', type: 'shelf', lightHours: 14 });
    expect(view(r)).toBe('lights');
    expect(view({ ...r, lightHours: null })).toBe('windowsill');
    // The year panel and Growing it read a space's lamp through lampOf: the hours alone.
    expect(lampOf({ c: { lightHours: 14, ppfd: null } } as Parameters<typeof lampOf>[0])).toBe(14);
    expect(lampOf({ c: { lightHours: null, ppfd: 300 } } as Parameters<typeof lampOf>[0])).toBeNull();
  });
});

describe('r272a 4: the toast', () => {
  it('says the name and what was entered, in the reader\'s units', () => {
    const w = (k: 'greenhouse' | 'windowsill' | 'lights', f: WhereForm, name: string, u: 'metric' | 'us' = 'metric') => savedWords(name, k, f, readForm(k, f, u), u);
    expect(w('windowsill', form({ temp: '8' }), 'Windowsill')).toBe('Saved: Windowsill, coldest 8.0 °C.');
    expect(w('windowsill', form({ temp: '46.4' }), 'Windowsill', 'us')).toBe('Saved: Windowsill, coldest 46.4 °F.');
    expect(w('windowsill', form({ unit: 'umol', ppfd: '120', hours: '10' }), 'Windowsill 2')).toBe('Saved: Windowsill 2, light 120 µmol/m²/s for 10 h.');
    expect(w('greenhouse', form({ temp: '2' }), 'Greenhouse')).toBe('Saved: Greenhouse, lowest 2.0 °C, unheated.');
    expect(w('greenhouse', form({ temp: '5', held: 'heater' }), 'Greenhouse')).toBe('Saved: Greenhouse, held at 5.0 °C by a heater.');
    expect(w('lights', form({ hours: '14', ppfd: '200' }), 'Lights')).toBe('Saved: Lights, lamp on 14 h, light 200 µmol/m²/s.');
    expect(savedPlaceWords('Kew')).toBe('Saved: your location, Kew.');
  });
});

describe('r272a 5: the sheet loads on demand only', () => {
  const files: string[] = [];
  const walk = (d: string) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (/\.(svelte|ts|js)$/.test(n)) files.push(p.replace(/\\/g, '/')); } };
  walk('src');
  // That the page's first download holds none of the sheet, and the first ask loads it, is r272b 1's (the scripts fetched).
  it('with no host, openWhere says so and asks nothing', () => {
    expect(whereBus.host).toBe(false);
    expect(openWhere('windowsill')).toBe(false);
    expect(whereBus.n).toBe(0);
    whereBus.host = true;
    expect(openWhere('lights')).toBe(true);
    expect([whereBus.n, whereBus.kind]).toEqual([1, 'lights']);
    whereBus.host = false;
  });
  it('no file outside src/lib/ui/where imports it statically', () => {
    const static_ = files.filter((p) => !p.startsWith('src/lib/ui/where/')).filter((p) => /^\s*import[^(]*['"](\$lib\/ui\/where|\.{1,2}\/(\.\.\/)*where)\//m.test(readFileSync(p, 'utf8')));
    expect(static_).toEqual([]);
  });
});
