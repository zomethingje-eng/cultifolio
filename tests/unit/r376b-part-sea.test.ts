/**
 * Round 376 (the reviewer's reply 92, 2): a page whose weather cell is part sea. Proves: 1, no hardiness zone or band, in a page built now or
 * before the rule; 2, every comparison with its nights is still made and ends in the warning, on a species page, a plant's own and in the year
 * panel; 3, its figure on Compare carries the mark; 4, browse counts it at the foot of the record-low filter and still lists it. A cell of 80%
 * land or more changes nothing. On 333681ae: 1 to 4 FAILED.
 */
import { describe, it, expect } from 'vitest';
import { hardinessOf } from '$dossier/hardiness';
import { withoutUnfoundedZone } from '$dossier/read-in-part';
import { besideHabitat, coldBeside } from '$core/beside';
import { greenhouseLines, windowsillLines } from '$climate/lens-spaces';
import { readsWarm, seaWarning } from '$core/extremes';
import { browseTableOf } from '$lib/browse/table';
import { EMPTY, prepared, runQuery } from '$lib/browse/engine';
import { COLD_BANDS, inCold } from '$lib/browse/habitat-filters';
import { pairSide } from '$lib/ui/front-pair';

const lows = { from: 1981, t: Array.from({ length: 44 }, (_, i) => 2 + (i % 5)) };
const months = Array.from({ length: 12 }, (_, i) => ({ tmax: 20, tmin: 8 + (i % 6), tmean: 15, precipMm: 30, dli: 20 }));
const climate = (landFraction?: number) => ({ status: 'ok', months, landFraction, extremes: { years: 44, minAbs: 1.5, minP01: 3, maxP99: 30, frostDaysPerYear: 0, lows } });
const WARN = "This weather cell is 64% land. The sea keeps its nights warmer than the land's, so this figure is likely too mild.";

describe('round 376: a weather cell part sea', () => {
  it('the words, and never "80% land" of a cell that is not', () => {
    expect([readsWarm(0.64), seaWarning(0.64), readsWarm(0.798)]).toEqual(['Reads warm: cell 64% land', WARN, 'Reads warm: cell 79% land']);
  });
  it('1: no zone and no band', () => {
    expect(hardinessOf(climate(0.64))).toBeNull();
    expect(hardinessOf(climate(0.8))?.usda?.zone).toBe(hardinessOf(climate())?.usda?.zone);
    const d = { climate: climate(0.64), hardiness: { rhs: { band: 'H2' } } }, land = { ...d, climate: climate(0.9) };
    expect('hardiness' in withoutUnfoundedZone(d)).toBe(false);
    expect(d.hardiness.rhs.band).toBe('H2');
    expect(withoutUnfoundedZone(land)).toBe(land);
  });
  it('2: the comparisons, made and warned of', () => {
    const say = (l?: number, floorC = 12) => coldBeside({ name: 'Greenhouse', yours: { floorC, floorHeld: true, ppfd: null, lightHours: null }, habitat: besideHabitat(climate(l)), units: 'metric' })!.text;
    expect(say(0.64)).toBe(`${say()} ${WARN}`);
    expect(say(0.8)).toBe(say());
    const f = { temp: (c: number) => `${c} C`, dtemp: (c: number) => `${c} C` } as never as { temp: (c: number) => string; dtemp: (c: number) => string };
    const gh = (land?: number) => greenhouseLines({ heldC: 12, held: true, yearLowC: 4, land, habitat: months, ...f } as never)[0].text;
    const ws = (land?: number) => windowsillLines({ ppfd: null, hours: null, nightC: 12, yearLowC: 4, land, habitat: months, ...f } as never)[0].text;
    for (const line of [gh, ws]) { expect(line(0.64)).toBe(`${line()} ${WARN}`); expect(line(0.8)).toBe(line()); }
  });
  it('3: marked on Compare', () => {
    const six = (landFraction?: number) => ({ ...climate(landFraction), p10: months, p90: months, annualRain: null, elevation: null, elevationRange: null, alike: null, src: {} });
    const side = (l?: number) => pairSide('a-b', 'A b', six(l) as never)!;
    expect([side(0.64).seaLand, side(0.8).seaLand, side().seaLand]).toEqual([0.64, undefined, undefined]);
    expect(side(0.64).coldTypical).toBe(side().coldTypical);
  });
  it('4: counted in browse with a record-low band ticked, and still listed', () => {
    const e = (key: string, low: number, sea?: 1) => ({ key, slug: `a-${key}`, name: `A ${key}`, family: 'Apocynaceae', origin: ['Namibia'], climate: 'ok', low, ...(sea ? { sea } : {}) });
    const t = browseTableOf([e('k1', 1.5, 1), e('k2', 1.6), e('k3', 1.7, 1), e('k4', -20, 1)] as never), p = prepared(t);
    expect(t.sea).toEqual([0, 2, 3]);
    const cold = COLD_BANDS.filter((b) => inCold(b, 1.6)).map((b) => b.id);
    const a = runQuery(p, { ...EMPTY, cold });
    expect([a.total, a.partSea]).toEqual([3, 2]);
    expect(runQuery(p, EMPTY).partSea).toBe(0);
    const { sea: _, ...before } = t;
    expect(runQuery(prepared(before as never), { ...EMPTY, cold }).partSea).toBe(0);
  });
});
