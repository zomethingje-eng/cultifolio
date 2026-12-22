/**
 * Round 355 (stage 0 of the first-visit rework): a species' yearly cold mean is one number wherever it is printed. The mean
 * was rounded to a tenth of a °C and then converted for the sentence and the zone, and converted unrounded for the tile and
 * the chart, so the snake plant read 54.6 °F in one and 54.7 °F in the other. On f5a70d6c all three FAILED: 1 on the 54.7,
 * 2 with no `usdaRead` to call, 3 on four files that converted by themselves. 4 is a guard (`usdaOfMean` is new).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { hardinessOf, usdaOfMean, usdaRange, usdaRead } from '$dossier/hardiness';
import { yearLows } from '$lib/ui/ref/year-lows';
import { yearLowsOf } from '$lib/ui/ref/cold-words';
import { habitatBrief } from '$lib/ui/ref/brief';
import { temp, tempN, type Units } from '$core/units';

/** 44 yearly lows whose mean is `mean`, none of them the mean itself. */
const around = (mean: number) => ({ from: 1981, t: Array.from({ length: 44 }, (_, i) => mean + (i % 2 ? 1.3 : -1.3)) });
const SNAKE = 12.556818; // the snake plant's own mean: 54.60 °F, and 54.68 from 12.6

const said = (lows: ReturnType<typeof around>, u: Units, stored?: number) => {
  const extremes = { years: 44, minAbs: 9.8, minP01: 13.1, maxP99: 29.5, frostDaysPerYear: 0, frostNights: 0, lapseAppliedM: 0, lows };
  const h = hardinessOf({ status: 'ok', extremes })!;
  const hardiness = stored == null ? h : { ...h, usda: { ...h.usda!, meanC: stored } };
  return JSON.stringify(habitatBrief({ name: 'Dracaena trifasciata', extremes, hardiness, src: {} } as never, u)).replace(/\u2212/g, '-');
};

describe('one cold figure', () => {
  it('1. the snake plant reads 54.6 °F in the sentence, as in the tile, also from a record written before', () => {
    const lows = around(SNAKE);
    expect(temp(yearLowsOf(lows)!.mean, 'us', 1)).toBe('54.6\u00a0°F');
    for (const s of [said(lows, 'us'), said(lows, 'us', 12.6)]) { expect(s).toContain('54.6\u00a0°F'); expect(s).not.toContain('54.7'); }
    expect(said(lows, 'metric')).toContain('12.6\u00a0°C');
  });
  it('2. over 2,000 means the tile, the chart, the sentence and the zone line print one figure, in both units', () => {
    for (let i = 0; i < 2000; i++) {
      const lows = around(-55 + i * 0.0397);
      const tile = yearLowsOf(lows)!.mean, chart = yearLows(lows)!.meanC;
      const line = usdaRead(hardinessOf({ status: 'ok', extremes: { years: 44, minAbs: -60, lows } })!.usda!, lows);
      const m = tempN(tile, 'metric', 1), f = tempN(tile, 'us', 1);
      expect([tempN(chart, 'metric', 1), line.c.replace('-', '−')]).toEqual([m, m]);
      expect([tempN(chart, 'us', 1), line.f.replace('-', '−')]).toEqual([f, f]);
      if (i % 20 === 0) { expect(said(lows, 'us')).toContain(`${f.replace('−', '-')}\u00a0°F`); expect(said(lows, 'metric')).toContain(`${m.replace('−', '-')}\u00a0°C`); }
    }
  });
  it('4. the printed zone holds the printed °F, at both edges of every half zone (reviewer reply 72)', () => {
    for (let f = -60; f < 70; f += 5) for (const d of [0, 0.04, 0.06, 2.5, 4.94, 4.96]) {
      const u = usdaOfMean((f + d - 32) * 5 / 9), printed = Number(u.f);
      const [lo, hi] = usdaRange(u.zone)?.match(/−?\d+/g)!.map((x) => Number(x.replace('−', '-'))) ?? [70, Infinity];
      expect(printed >= lo && printed < hi, `${u.f} °F in ${u.zone}`).toBe(true);
    }
    const at = (f: number) => usdaOfMean((f - 32) * 5 / 9).zone;
    expect([49.94, 49.96, 54.6, 54.94, 54.96].map(at)).toEqual(['11b', '12a', '12a', '12a', '12b']);
  });
  it('3. no other file of the app turns °C into °F by itself', () => {
    const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.(ts|svelte)$/.test(e.name) ? [join(dir, e.name)] : []));
    const own = files('src').filter((f) => !/core[\\/]units\.ts$/.test(f)).filter((f) => /(\* ?1\.8|\* ?9\)? ?\/ ?5) ?\+ ?32/.test(readFileSync(f, 'utf8')));
    expect(own).toEqual([]);
  });
});
