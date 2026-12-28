/**
 * Round 432 (an outside review), the species page's words. Proves:
 *
 * 1. A light reading set beside the habitat's says that the one is at the plant and the other open sky, under a windowsill
 *    and under a lamp, by one sentence each (both tables' headings: r127b, in the browser).
 * 2. "Set it beside where you grow": the comparison does not count shade, and the sentence points at the flora's words only
 *    where the page quotes one.
 * 3. On a page whose weather cell is part sea, each low in "How cold it gets" carries "reads warm", in the tiles and on the
 *    chart; on a page of a land cell none does. Rain the gauges show too high carries "reads high" in the month table and
 *    in the two halves.
 * 4. Where some records may be of planted plants, "How cold it gets" links to the note; nowhere else.
 * 5. "Kg." and "transl." end no sentence.
 *
 * On b2741a37: every test FAILED (no such words, no such flag, no such link; the sentence ended at "Kg.").
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { render } from 'svelte/server';
import { windowsillLines, lightsLines } from '$climate/lens-spaces';
import { lightBeside } from '$core/beside';
import { firstSentences } from '$core/text';
import { firstSentences as headOf } from '$lib/ui/ref/sentences';
import Hardiness from '$lib/ui/ref/Hardiness.svelte';
import YearPanel from '$lib/ui/ref/YearPanel.svelte';

const COP = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
const c = COP.climate;
const flat = (h: string) => h.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&rsquo;/g, '’').replace(/[\u00a0\s]+/g, ' ');
const sp = (s?: string | null) => (s ?? '').replace(/\u00a0/g, ' ');
const f = { temp: (x: number) => `${x} C`, dtemp: (x: number) => `${x} C` };

describe('1. at the leaf and under open sky', () => {
  it('a windowsill', () => {
    const [l] = windowsillLines({ ppfd: 200, hours: 10, nightC: null, yearLowC: null, habitat: c.months, ...f });
    expect(sp(l.text)).toMatch(/of its brightest \([\d.]+\)\. Your reading is at the leaf; the habitat's figure is open sky, above any shade\.$/);
  });
  it('a lamp', () => {
    const [l] = lightsLines({ ppfd: 200, hours: 12, habitat: c.months, days: [10, 14], ...f });
    expect(sp(l.text)).toMatch(/of its darkest month \([\d.]+\)\. Your lamp's light is at the leaf; the habitat's figure is open sky, above any shade\.$/);
  });
});

describe('2. set beside', () => {
  const say = (o: object) => sp(lightBeside({ flora: false, name: 'Windowsill', yours: { floorC: null, ppfd: 296, lightHours: 8 }, habitat: { darkest: 32.3 } as never, ...o } as never)!.text);
  it('no flora on the page', () => {
    expect(say({})).toMatch(/apart\. This comparison does not count shade; how shaded it stands in the wild is not known here\. One reading can miss changes through the day\.$/);
    expect(say({ lamp: true })).toMatch(/apart\. This comparison does not count shade; how shaded it stands in the wild is not known here\.$/);
  });
  it('a flora quoted on it', () => {
    expect(say({ flora: true, lamp: true })).toMatch(/apart\. This comparison does not count shade; the flora's words on its habitat are on this page\.$/);
  });
});

describe('3. the flags', () => {
  const hard = (land: number | null, over: object = {}) => flat(render(Hardiness as never, { props: { heading: false, hardiness: null, extremesShown: true, units: 'metric', extremes: c.extremes ?? { years: 44, minAbs: 6.7, minP01: 8.9, maxP99: 26.8, frostDaysPerYear: 0, frostNights: 0, lows: { from: 1981, t: [8.7, 9.9, 8.3, 8.6, 8.1, 7.7, 9, 6.7, 8, 9, 9.1, 8.8] } }, land, records: 146, ...over } } as never).body);
  it('every low of "How cold it gets" reads warm where the cell is part sea', () => {
    const t = hard(0.58);
    expect(t).toMatch(/Lowest night on record [−\d.]+ °C in \d{4}, of \d+ years, reads warm/);
    expect(t).toMatch(/Average coldest night of the year [−\d.]+ °C the average of each year’s lowest, \d+ years, reads warm/);
    expect(t).toMatch(/Cold floor [−\d.]+ °C one night in a hundred is colder than this; reads warm/);
    expect(t).toMatch(/their mean [−\d.]+ °C, reads warm\./);
    expect(hard(1)).not.toContain('reads warm');
  });
  it('4. the way to the note on planted records, where there is one', () => {
    const html = (food: boolean) => render(Hardiness as never, { props: { heading: false, hardiness: null, extremesShown: true, units: 'metric', extremes: c.extremes, land: 1, records: 146, food } } as never).body;
    expect(html(true)).toContain('<a href="#food-note">Some wild spots may be of planted ones</a>');
    expect(html(false)).not.toContain('food-note');
  });
  it('rain that reads high, in the month table and the halves', () => {
    const year = (high: boolean) => flat(render(YearPanel as never, { props: { months: c.months, p10: c.p10, p90: c.p90, lat: c.at.lat, units: 'metric', dossierKey: COP.key, name: COP.name.scientific, src: '', high, year: { grow: 'rain', fog: false, frozen: false, growMonths: [5, 6, 7, 8] } } } as never).body);
    const t = year(true);
    expect(t).toMatch(/Rain mm, reads high/);
    expect(t).toMatch(/°C apart; [\d.]+ mm, reads high, \d+% of the twelve typical months' rain/);
    expect(year(false)).not.toContain('reads high');
  });
});

describe('5. sentences', () => {
  it('neither word ends one', () => {
    for (const t of ['It is a species of orchid endemic to northern Sumatra (Kg. Susuk) and its hills. It is a shrub.', 'It was named by Hu (transl. Smith) on hills. It is a shrub.', 'The name is from Greek, transl. Smith, on hills. It is a shrub.', 'It means, transl. "Little star", a plant of hills. It is a shrub.']) {
      expect(firstSentences(t, 1).text).toBe(t.slice(0, t.indexOf('hills.') + 6));
      expect(headOf(t, 1).head).toBe(t.slice(0, t.indexOf('hills.') + 6));
    }
  });
});
