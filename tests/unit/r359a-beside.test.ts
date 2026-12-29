/**
 * Round 359 (docs/REVIEW-ROUND-359.md): "Set it beside where you grow". Proves:
 *
 * 1. The coldest at the plant is set beside the average coldest night of the year, the exact mean the Cold card shows; a
 *    room at night beside the coldest month's average nightly low; in °F and °C, warmer, colder and the same.
 * 2. The difference printed is the difference of the two figures printed, in either unit, over every tenth of a degree
 *    from −40 to 40 °C, and nothing says "0.0".
 * 3. A page with no yearly lows gives both figures, no difference, and why.
 * 4. Light: compared only when its hours are given, with the sum shown; a reading alone is shown with what it lacks; a
 *    lamp's hours alone beside the habitat's day.
 * 5. No sentence says what a plant needs, wants or tolerates, and every one is the same on a plant's own page.
 * 6. The mark `floorRoom`: a space saved before without it is the coldest at the plant; a heater's set-point comes first;
 *    it is written only for a windowsill whose figure is the room's; a round eighty-six build folds it and keeps it; a
 *    backup carries it out and back; the fold's rules are the number they were.
 * 7. Every line that shows a room's figure says so (the year's views, the ranges).
 *
 * On 56bb479e every test FAILED: no $core/beside, and no mark. A plant's own page set the coldest beside the cold floor,
 * the species page's year beside the coolest month's nights, and a light with no hours was taken as 12 hours of it.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { besideHabitat, coldBeside, lightBeside, lampBeside, outdoorsBeside, BESIDE_CLOSING, type BesideHabitat, type BesideYours } from '$core/beside';
import { fToC, tempN, temp } from '$core/units';
import { yearLowsOf } from '$lib/ui/ref/cold-words';
import { payoff } from '$lib/ui/grow/payoff';
import { emptyForm, readForm, readPpfd, spaceRecord, savedWords } from '$lib/ui/where/where-save';
import { greenhouseLines, windowsillLines } from '$climate/lens-spaces';
import { materialise, readChanges, FOLD_RULES, FIELD_TYPES, type Change } from '$core/log';
import { buildBackup, readBackup } from '$lib/backup/backup';
import * as old from './r87b-old/log-r86';

const sp = (s: string | undefined) => (s ?? '').replace(/\u00a0/g, ' ');
const yours = (o: Partial<BesideYours> = {}): BesideYours => ({ floorC: null, ppfd: null, lightHours: null, ...o });
// The snake plant's two figures: a mean of 12.557 °C (54.6 °F) and a coldest month of 18.2 °C (64.8 °F).
const SNAKE: BesideHabitat = { yearLowC: 12.557, years: 44, coldMonthC: 18.2, darkest: 30.1 };
const at55 = +fToC(55).toFixed(2); // as the sheet stores 55 °F
const cold = (y: Partial<BesideYours>, h: BesideHabitat = SNAKE, units: 'us' | 'metric' = 'us', name = 'Windowsill') => sp(coldBeside({ name, yours: yours(y), habitat: h, units })?.text);

describe('r359a 1: like beside like', () => {
  it("the reviewer's two sentences, exactly", () => {
    expect(cold({ floorC: at55 })).toBe("Your windowsill's coldest night, 55 °F, is 0.4 °F warmer than the average coldest night of the year where it grows wild (54.6 °F).");
    expect(cold({ floorC: at55, floorRoom: true })).toBe("Your room at night, 55 °F, is 9.8 °F colder than the average nightly low in its habitat's coldest month (64.8 °F).");
  });
  it('in °C; colder; the same', () => {
    expect(cold({ floorC: 8 }, SNAKE, 'metric')).toBe("Your windowsill's coldest night, 8 °C, is 4.6 °C colder than the average coldest night of the year where it grows wild (12.6 °C).");
    expect(cold({ floorC: 12.6 }, SNAKE, 'metric')).toBe("Your windowsill's coldest night, 12.6 °C, is the same as the average coldest night of the year where it grows wild (12.6 °C).");
    expect(cold({ floorC: 18.2, floorRoom: true }, SNAKE, 'metric')).toBe("Your room at night, 18.2 °C, is the same as the average nightly low in its habitat's coldest month (18.2 °C).");
  });
  it("a heater's set-point is what it is held at; a grower's own name stands as they wrote it", () => {
    expect(cold({ floorC: 5, floorHeld: true }, SNAKE, 'metric', 'Greenhouse')).toMatch(/^Your greenhouse, held at 5 °C, is 7\.6 °C colder than the average coldest night/);
    expect(cold({ floorC: 5 }, SNAKE, 'metric', 'East sill')).toMatch(/^Your East sill's coldest night, 5 °C, is /);
    expect(cold({ floorC: 5 }, SNAKE, 'metric', 'Kitchen shelves')).toMatch(/^Your Kitchen shelves' coldest night, /);
  });
  it("the habitat's figure is the Cold card's: the exact mean of the yearly lows, rounded last", () => {
    const lows = { from: 1981, t: [12.1, null, 13.014, 12.557] };
    const h = besideHabitat({ months: [{ tmin: 19 }, { tmin: 18.2 }], extremes: { lows } });
    expect(h).toEqual({ yearLowC: yearLowsOf(lows)!.mean, years: 3, coldMonthC: 18.2, darkest: null });
    for (const u of ['us', 'metric'] as const) expect(sp(coldBeside({ name: 'x', yours: yours({ floorC: 1 }), habitat: h, units: u })!.text)).toContain(`(${sp(temp(yearLowsOf(lows)!.mean, u, 1))})`);
  });
  it('outdoors: average beside average', () => {
    expect(sp(outdoorsBeside({ coldMonthC: 3, habitat: SNAKE, units: 'metric' })!.text)).toBe("Your coldest month's average nightly low, 3.0 °C, is 15.2 °C colder than the average nightly low in its habitat's coldest month (18.2 °C).");
  });
});

describe('r359a 2: the difference is the difference of the figures printed', () => {
  it('in both units, over every tenth, and never "0.0"', () => {
    const off: string[] = [];
    for (const u of ['us', 'metric'] as const) for (let i = -400; i <= 400; i++) for (const its of [12.557, -0.04, 6.179487, -23.945]) {
      const c = i / 10 + 0.03;
      const t = cold({ floorC: c }, { ...SNAKE, yearLowC: its }, u);
      const a = Number(tempN(c, u, 1).replace('−', '-')), b = Number(tempN(its, u, 1).replace('−', '-'));
      const m = /is (?:([\d.]+) °[CF] (warmer|colder) than|the same as)/.exec(t);
      const d = m?.[1] ? (m[2] === 'warmer' ? 1 : -1) * Number(m[1]) : 0;
      if (!m || Math.abs(a - b - d) > 0.001 || m[1] === '0.0') off.push(`${u} ${c} ${its}: ${t}`);
    }
    expect(off).toEqual([]);
  });
});

describe('r359a 3: no yearly lows', () => {
  const H = { ...SNAKE, yearLowC: null, years: 0 };
  it('both figures, no difference, and why', () => {
    expect(cold({ floorC: at55 }, H)).toBe("Your windowsill's coldest night is 55 °F. The average nightly low in its habitat's coldest month is 64.8 °F. This page has no yearly lows, so the nearest figure is an average, not a coldest night.");
    expect(cold({ floorC: 5, floorHeld: true }, H, 'metric', 'Greenhouse')).toMatch(/^Your greenhouse is held at 5 °C\. The average nightly low/);
  });
  it('a room at night has its like there as anywhere', () => {
    expect(cold({ floorC: at55, floorRoom: true }, H)).toMatch(/^Your room at night, 55 °F, is 9\.8 °F colder/);
  });
});

describe('r359a 4: light', () => {
  const say = (y: Partial<BesideYours>, o: { lamp?: boolean; h?: BesideHabitat } = {}) => sp(lightBeside({ name: 'Windowsill', yours: yours(y), habitat: o.h ?? SNAKE, lamp: o.lamp })?.text);
  it('with its hours: a day beside a day, and how the reading became one', () => {
    expect(say({ ppfd: 120, lightHours: 12 })).toBe("Light at your windowsill comes to 5.2 mol/m²/day (120 µmol/m²/s held for 12 h). The open sky over its habitat gives 30.1 mol/m²/day in the darkest month. The two are 24.9 mol/m²/day apart. This comparison does not count shade. One reading can miss changes through the day."); // round 432: the shade is not counted, and more is said only on a species page
    expect(say({ ppfd: 900, lightHours: 14 }, { lamp: true })).toMatch(/^Your lamp's light comes to 45\.4 mol\/m²\/day \(900 µmol\/m²\/s held for 14 h\)\. .* The two are 15\.3 mol\/m²\/day apart\. This comparison does not count shade\.$/);
    expect(say({ ppfd: 100, lightHours: 10 }, { h: { ...SNAKE, darkest: 3.6 } })).toContain('The two are the same.');
  });
  it('without its hours: the reading, and what the comparison needs; no hours are assumed', () => {
    expect(say({ ppfd: 120 })).toBe("Light at your windowsill: 120 µmol/m²/s when it was read. The habitat's figure is for a whole day, so setting the two side by side needs the hours of light a day.");
    expect(say({ ppfd: 120 })).not.toContain('mol/m²/day');
    expect(say({ lightHours: 12 })).toBe('');
  });
  it("where the habitat's light is not held; a lamp's hours alone", () => {
    expect(say({ ppfd: 120, lightHours: 12 }, { h: { ...SNAKE, darkest: null } })).toMatch(/comes to 5\.2 mol\/m²\/day .* so nothing is set beside it\.$/);
    expect(sp(lampBeside(14, [10.4, 12, 13.9])!.text)).toBe('Your lamp is on 14 h a day. Where this plant grows wild, the day is 10.4 to 13.9 h long through the year.');
  });
  it('the sheet: lux by the one factor, out of range refused; a reading is enough to save, and the hours are not made up', () => {
    expect(readPpfd('16000', 'lux').v).toBe(296);
    expect(readPpfd('10', 'lux')).toEqual({ v: null, bad: 'Light in lux is a figure from 28 to 160,000.' });
    expect(readPpfd('28', 'lux').v).toBe(0.5); // to a tenth since round 442; 1 before
    const f = { ...emptyForm(), ppfd: '16000' };
    const r = readForm('windowsill', f, 'metric');
    expect(r).toMatchObject({ ppfd: 296, hours: null, ready: true });
    expect(spaceRecord('windowsill', f, r, 'Windowsill')).toEqual({ name: 'Windowsill', type: 'windowsill', ppfd: 296 });
    // A lamp's reading is never put through sunlight's factor.
    expect(readForm('lights', { ...emptyForm(), hours: '14', ppfd: '200' }, 'metric').ppfd).toBe(200);
  });
});

describe('r359a 5: the words', () => {
  it('never say what a plant needs, and are one set for both pages', () => {
    const all = [cold({ floorC: 1 }), cold({ floorC: 1, floorRoom: true }), cold({ floorC: 1 }, { ...SNAKE, yearLowC: null }), sp(lightBeside({ name: 'x', yours: yours({ ppfd: 9 }), habitat: SNAKE })!.text), sp(lightBeside({ name: 'x', yours: yours({ ppfd: 9, lightHours: 9 }), habitat: SNAKE })!.text), BESIDE_CLOSING];
    for (const t of all) { expect(t).not.toMatch(/\b(plant needs|will|should|wants?|tolerates?|survive|die|safe|too|hardy)\b/i); expect(t).not.toContain('—'); }
    const y = yours({ floorC: at55 });
    expect(payoff({ space: 'Windowsill', yours: y, habitat: SNAKE, units: 'us' })).toMatchObject({ kind: 'cold', src: 'NASA POWER', text: coldBeside({ name: 'Windowsill', yours: y, habitat: SNAKE, units: 'us' })!.text });
  });
});

describe('r359a 6: the mark, saved with the space', () => {
  const W = 'aaaaaaaaaaaa';
  const rows = (f: Record<string, unknown>): Change[] => Object.entries(f).map(([k, v], i) => ({ t: `${1789520000000 + i}-0000-${W}`, kind: 'location', id: 'ws', field: k, value: v }) as Change);
  const NEW = rows({ name: 'Windowsill', type: 'windowsill', floorC: at55, floorRoom: true });
  it('written for a windowsill whose figure is the room\'s, and for nothing else', () => {
    const f = { ...emptyForm(), temp: '55', room: true };
    expect(spaceRecord('windowsill', f, readForm('windowsill', f, 'us'), 'Windowsill')).toEqual({ name: 'Windowsill', type: 'windowsill', floorC: at55, floorRoom: true });
    expect(sp(savedWords('Windowsill', 'windowsill', f, readForm('windowsill', f, 'us'), 'us'))).toBe('Saved: Windowsill, room at night 55.0 °F.');
    const g = { ...f, room: false };
    expect('floorRoom' in spaceRecord('windowsill', g, readForm('windowsill', g, 'us'), 'Windowsill')).toBe(false);
    expect('floorRoom' in spaceRecord('greenhouse', f, readForm('greenhouse', f, 'us'), 'Greenhouse')).toBe(false);
    const l = { ...f, temp: '', ppfd: '16000' };
    expect('floorRoom' in spaceRecord('windowsill', l, readForm('windowsill', l, 'us'), 'Windowsill')).toBe(false); // no figure to mark
  });
  it('a space saved before has none, and is the coldest at the plant; a heater\'s set-point comes first', () => {
    expect(cold({ floorC: at55, floorRoom: undefined })).toMatch(/^Your windowsill's coldest night/);
    expect(cold({ floorC: 5, floorHeld: true, floorRoom: true }, SNAKE, 'metric', 'Greenhouse')).toMatch(/^Your greenhouse, held at/);
  });
  it('an older build folds it, refuses nothing and keeps it; the fold\'s rules are unchanged', () => {
    const was = old.readChanges(NEW);
    expect(was.dropped).toEqual([]);
    expect(old.materialise(was.changes).state.get('location:ws')).toMatchObject({ floorC: at55, floorRoom: true });
    expect(FIELD_TYPES.location.floorRoom).toBe('boolean');
    expect(readChanges(rows({ name: 'x', floorRoom: 'yes' })).dropped).toHaveLength(1);
    expect(FOLD_RULES).toBe(8);
  });
  it('a backup carries it out and back', async () => {
    const b = await buildBackup({ changes: NEW, readPhoto: async () => null });
    const bytes = b instanceof Uint8Array ? b : new Uint8Array(await new Blob([(b as unknown as { blob?: Blob; bytes?: Uint8Array }).blob ?? ((b as unknown as { bytes: Uint8Array }).bytes as BlobPart)]).arrayBuffer());
    const back = await readBackup(bytes);
    expect(materialise(back.changes).state.get('location:ws')).toMatchObject({ floorC: at55, floorRoom: true });
  });
  it('/about/formats describes it', () => {
    const s = readFileSync('src/routes/about/formats/+page.svelte', 'utf8');
    expect(s).toMatch(/<code>floorRoom<\/code>: true when <code>floorC<\/code> is the room's temperature at night/);
  });
});

describe("r359a 7: the year's views say a room's figure is the room's", () => {
  const habitat = Array.from({ length: 12 }, () => ({ tmax: 25, tmin: 12.5, dli: 30 }));
  const fmt = { temp: (c: number) => `${c.toFixed(1)} °C`, dtemp: (c: number) => `${c.toFixed(1)} °C` };
  it('windowsill and greenhouse', () => {
    expect(windowsillLines({ ppfd: null, hours: null, nightC: 15, room: true, yearLowC: 4, habitat, ...fmt })[0].text).toBe("Your room at night, 15.0 °C: 2.5 °C warmer than its coolest month's average night (12.5 °C).");
    expect(windowsillLines({ ppfd: null, hours: null, nightC: 15, yearLowC: null, habitat, ...fmt })[0].text).toMatch(/^Its coldest night, 15\.0 °C\. This page has no yearly lows\./);
    // Round 363: a room at night is set beside a month's average, never beside a coldest night, as the box does.
    expect(greenhouseLines({ heldC: 5, held: false, room: true, yearLowC: 4, habitat, ...fmt }).map((l) => l.text)).toEqual(["Your room at night, 5.0 °C: 7.5 °C under its coolest month's average night (12.5 °C)."]);
  });
});
