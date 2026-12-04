/**
 * Rounds 165 and 166 (the charts hand-off's 59 and 60; docs/REVIEW-ROUND-165.md and 166): the five small charts under
 * "The year at the habitat" as the server draws them, for the pages the hand-off measured on the live site, from their
 * climates as built on 2 December 2026 (tests/unit/fixtures/r165c-climates.json; the browser suite's corpus holds none of
 * them with a climate).
 *
 * - Round 165: Ceropegia sahyadrica's humidity (46 to 82 over the year) was held flat at 75%, the top of the fixed span;
 *   Drosera stenopetala's wind (5.2 to 6.3 m/s) at 6.0. Now every point of a line and of a spread is its own figure.
 * - Round 166: each chart on its measure's minimum span, or its figures with 6% room where wider, said "wider scale"
 *   with the measure's name; Drosera's humidity a near-flat line, Welwitschia mirabilis's day length a gentle curve,
 *   Carex atrofusca's day length (beyond the polar circle) 0 to 24 h.
 *
 * Round 186 (the review hand-off's 71.12): "wider scale" is gone; each chart prints its scale's two ends, read here as the
 * figures its line is drawn on (`data-wider` keeps which scales the span widened, for these tests).
 *
 * On 1fe2aa8: FAILED, every test (no data-lo on a small chart; Ceropegia's humidity flat at 75%).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import YearPanel from '$lib/ui/ref/YearPanel.svelte';
import { MIN_SPAN, ROOM } from '$climate/small-scale';

type M = Record<string, number>;
type C = { key: string; at: { lat: number }; months: M[]; p10: M[]; p90: M[]; minP01: number | null };
const FIX = JSON.parse(readFileSync('tests/unit/fixtures/r165c-climates.json', 'utf8')) as Record<string, C>;
const H = 48, TOP = 6, BOT = 6;
const FIELD: Record<string, string> = { rh: 'rh', vpd: 'vpdKpa', wind: 'windMs', cloud: 'cloudPct' };

type Chart = { k: string; lo: number; hi: number; name: string; wider: boolean; ends: [string, string]; line: number[]; band: number[] };
async function draw(slug: string): Promise<Chart[]> {
  const c = FIX[slug];
  const { render } = await import('svelte/server');
  const h = render(YearPanel, { props: { months: c.months, p10: c.p10, p90: c.p90, lat: c.at.lat, floorC: c.minP01, units: 'metric', dossierKey: c.key, name: slug, src: 'CHELSA V2.1' } as never }).body.replace(/<!--[\s\S]*?-->/g, '');
  const tiles = h.split('<div class="small1').slice(1);
  expect(tiles.length).toBeGreaterThanOrEqual(4);
  return tiles.map((t) => {
    const ys = (cls: string) => [...t.matchAll(new RegExp(`<path d="([^"]*)"[^>]*class="${cls}`, 'g'))].flatMap((m) => [...m[1].matchAll(/[ML](-?[\d.]+),(-?[\d.]+)/g)].map((p) => Number(p[2])));
    const name = /<p class="chartname thin[^"]*">([\s\S]*?)<\/p>/.exec(t)![1].replace(/<[^>]+>/g, '');
    return { k: /data-k="(\w+)"/.exec(t)![1], lo: Number(/data-lo="([^"]+)"/.exec(t)![1]), hi: Number(/data-hi="([^"]+)"/.exec(t)![1]), name, wider: t.includes('data-wider="true"'), ends: [/class="send hi[^"]*"[^>]*>([^<]*)</.exec(t)![1], /class="send lo[^"]*"[^>]*>([^<]*)</.exec(t)![1]], line: ys('linec'), band: ys('bandc') };
  });
}
const figure = (c: Chart, y: number) => c.hi - ((y - TOP) / (H - TOP - BOT)) * (c.hi - c.lo);
const at = (c: Chart, v: number) => TOP + ((c.hi - v) / (c.hi - c.lo)) * (H - TOP - BOT);
const byK = (cs: Chart[], k: string) => cs.find((c) => c.k === k)!;
const figs = (slug: string, k: string, set: 'months' | 'p10' | 'p90') => FIX[slug][set].map((m) => m[FIELD[k]]);

describe('r165c: the small charts as drawn', () => {
  it('1: Ceropegia sahyadrica\'s humidity is drawn to 82%, its months above 75% at their own heights; four charts on a scale wider than their span, each printing its ends', async () => {
    const cs = await draw('ceropegia-sahyadrica');
    const rh = byK(cs, 'rh');
    const top = Math.min(...rh.line);
    expect(figure(rh, top)).toBeCloseTo(82, 1);
    expect(top).toBeLessThan(at(rh, 75) - 1);
    const above = rh.line.filter((y) => figure(rh, y) > 75.5);
    expect(above.length).toBe(3); // 76, 82, 82
    expect(new Set(above.map((y) => y.toFixed(1))).size).toBe(2);
    expect(cs.filter((c) => c.wider).map((c) => c.k).sort()).toEqual(['cloud', 'rh', 'vpd', 'wind']);
    // Round 186: no mark; the chart prints its two ends, the figures its line is drawn on.
    expect(rh.name).toBe('Humidity, %');
    expect(rh.ends).toEqual([rh.hi.toFixed(0), rh.lo.toFixed(0)]);
    expect(byK(cs, 'day').name).toBe('Day length, h');
  });

  it('2: Drosera stenopetala\'s wind is drawn above where 6.0 m/s sits; its humidity uses under a sixth of its chart, with no mark', async () => {
    const cs = await draw('drosera-stenopetala');
    const w = byK(cs, 'wind');
    expect(Math.min(...w.line)).toBeLessThan(at(w, 6.0) - 0.5);
    expect(figure(w, Math.min(...w.line))).toBeCloseTo(6.3, 1);
    const rh = byK(cs, 'rh');
    expect((Math.max(...rh.line) - Math.min(...rh.line)) / (H - TOP - BOT)).toBeLessThan(1 / 6);
    expect(rh.hi - rh.lo).toBeCloseTo(MIN_SPAN.rh, 6);
    expect([rh.wider, rh.name]).toEqual([false, 'Humidity, %']);
  });

  it('3: Welwitschia mirabilis\'s day length uses a quarter to a half of its chart; Carex atrofusca\'s runs 0 to 24 h on 0 to 24', async () => {
    const day = byK(await draw('welwitschia-mirabilis'), 'day');
    const share = (Math.max(...day.line) - Math.min(...day.line)) / (H - TOP - BOT);
    expect(share).toBeGreaterThan(0.25);
    expect(share).toBeLessThan(0.5);
    expect(day.hi - day.lo).toBeCloseTo(MIN_SPAN.day, 6);
    const polar = byK(await draw('carex-atrofusca'), 'day');
    expect([polar.lo, polar.hi, polar.wider]).toEqual([0, 24, true]);
    for (const y of polar.line) { expect(y).toBeGreaterThanOrEqual(TOP - 0.06); expect(y).toBeLessThanOrEqual(H - BOT + 0.06); }
  });

  it('4: on each page every chart\'s span is its minimum or its figures with room, and every point is its own figure', async () => {
    for (const slug of ['ceropegia-sahyadrica', 'drosera-stenopetala', 'welwitschia-mirabilis', 'carex-atrofusca']) {
      for (const c of await draw(slug)) {
        for (const y of [...c.line, ...c.band]) { expect(y, `${slug} ${c.k}`).toBeGreaterThanOrEqual(TOP - 0.06); expect(y, `${slug} ${c.k}`).toBeLessThanOrEqual(H - BOT + 0.06); }
        if (c.k === 'day') continue; // arithmetic on the latitude, not in the record
        const v = figs(slug, c.k, 'months'), all = [...v, ...figs(slug, c.k, 'p10'), ...figs(slug, c.k, 'p90')];
        const room = (Math.max(...all) - Math.min(...all)) * (1 + ROOM);
        const cap = c.k === 'rh' || c.k === 'cloud' ? 100 : Infinity;
        expect(c.hi - c.lo, `${slug} ${c.k}`).toBeCloseTo(Math.min(Math.max(MIN_SPAN[c.k as keyof typeof MIN_SPAN], room), cap), 6);
        expect(c.wider, `${slug} ${c.k}`).toBe(room > MIN_SPAN[c.k as keyof typeof MIN_SPAN]);
        expect(c.lo, `${slug} ${c.k}`).toBeGreaterThanOrEqual(0);
        // The line's twelve points are the twelve months' figures, in order (no shift is given here).
        c.line.forEach((y, i) => expect(Math.abs(figure(c, y) - v[i]), `${slug} ${c.k} ${i}`).toBeLessThan((c.hi - c.lo) * 0.004 + 0.005));
        const spread = c.band.map((y) => figure(c, y));
        const tol = (c.hi - c.lo) * 0.004 + 0.005; // the path is written to a tenth of a unit of the chart's 36
        expect(Math.abs(Math.max(...spread) - Math.max(...figs(slug, c.k, 'p90'))), `${slug} ${c.k}`).toBeLessThan(tol);
        expect(Math.abs(Math.min(...spread) - Math.min(...figs(slug, c.k, 'p10'))), `${slug} ${c.k}`).toBeLessThan(tol);
      }
    }
  });
});
