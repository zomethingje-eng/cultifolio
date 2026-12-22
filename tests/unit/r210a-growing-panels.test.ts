/**
 * Round 210 (docs/REVIEW-ROUND-210.md; the review hand-off's 80, "Growing it" as four comparisons). Proves:
 *
 * 1. The habitat's coolest months, by which a windowsill's winter night is drawn and read (80.4): the three with the
 *    lowest average night, never every month. On Welwitschia mirabilis's page data (the fixture of round 114).
 * 2. The reader's site's months are asked once a page and site, whichever of the panel and the year panel asks first; an
 *    answer not given is asked again, never kept.
 * 3. Of several spaces of one kind, the one holding a plant of this species is shown, else the first.
 * 4. No panel's own words say the plant needs, tolerates, is hardy or will do anything (rule 3): the component's text,
 *    and every line the four comparisons write on the fixture.
 * 5. A space's page opened from a species page goes back after Save only to a species page of this site.
 *
 * On 6752374: 1, 2 and 3 FAILED (no coolestMonths, no lens-bus), 4 FAILED (no GrowingPanels.svelte), 5 FAILED (no $lib/ui/back).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';

const asked: string[] = [];
let answer: unknown = [];
vi.mock('$climate/site-climate', () => ({ siteClimate: async (lat: number, lon: number) => { asked.push(`${lat},${lon}`); return answer; } }));

import { coolestMonths, greenhouseLines, windowsillLines, lightsLines } from '../../src/lib/climate/lens-spaces';
import { outdoorsLines } from '../../src/lib/climate/lens-outdoors';
import { dayLengths } from '../../src/lib/climate/day-length';
import { readSite, siteReadNow, spaceFor } from '../../src/lib/ui/ref/lens-bus.svelte';
import { backTo } from '../../src/lib/ui/back';

const F = JSON.parse(readFileSync('tests/unit/fixtures/r114a-k339841.json', 'utf8'));
const habitat = F.climate.months as Array<{ tmax: number; tmin: number; precipMm: number; dli: number }>;
const fmt = { temp: (c: number) => `${c.toFixed(1)} °C`, dtemp: (c: number) => `${c.toFixed(1)} °C` };
const NEVER = /\b(needs?|tolerates?|hardy|will)\b/i;

describe('r210a 1: the coolest months', () => {
  it('are the three with the lowest average night, in calendar order', () => {
    const want = habitat.map((m, i) => ({ i, t: m.tmin })).sort((a, b) => a.t - b.t).slice(0, 3).map((x) => x.i).sort((a, b) => a - b);
    expect(coolestMonths(habitat)).toEqual(want);
    expect(coolestMonths(habitat)).toHaveLength(3);
  });
  it('take the earlier month on a tie, and cross the new year as months do', () => {
    const t = [1, 2, 9, 9, 9, 9, 9, 9, 9, 9, 9, 1].map((tmin) => ({ tmin }));
    expect(coolestMonths(t)).toEqual([0, 1, 11]);
  });
});

describe('r210a 2: the site read once a page', () => {
  beforeEach(() => { asked.length = 0; });
  it('asks once however many ask, and keeps the answer', async () => {
    answer = Array.from({ length: 12 }, () => ({ tmax: 12, tmin: 3, precipMm: 50 }));
    const c = { lat: 51.48, lon: -0.29 };
    const [a, b] = await Promise.all([readSite(c), readSite(c)]);
    expect(a).toBe(b);
    await readSite(c);
    expect(asked).toEqual(['51.48,-0.29']);
    expect(siteReadNow(c)).toBe(a);
  });
  it('asks again after an answer not given, and keeps nothing for it', async () => {
    answer = 'unreached';
    const c = { lat: 10, lon: 10 };
    expect(await readSite(c)).toBe('unreached');
    expect(siteReadNow(c)).toBeNull();
    answer = 'sea';
    expect(await readSite(c)).toBe('sea');
    expect(asked).toEqual(['10,10', '10,10']);
  });
});

describe('r210a 3: which space a panel shows', () => {
  const s = (id: string) => ({ l: { id } });
  it('the one holding a plant of this species, else the first', () => {
    expect(spaceFor([s('a'), s('b'), s('c')], new Set(['b']))!.l.id).toBe('b');
    expect(spaceFor([s('a'), s('b')], new Set(['z']))!.l.id).toBe('a');
    expect(spaceFor([], new Set(['a']))).toBeNull();
  });
});

describe('r210a 4: no verdict in the panels', () => {
  it("the component's own words hold none of the words", () => {
    const src = readFileSync('src/lib/ui/ref/GrowingPanels.svelte', 'utf8');
    const markup = src.slice(src.indexOf('</script>'), src.indexOf('<style>')).replace(/<!--[\s\S]*?-->/g, '').replace(/\{[^{}]*\}/g, ' ').replace(/<[^>]+>/g, ' ');
    expect(markup).not.toMatch(NEVER);
    const strings = [...src.slice(0, src.indexOf('</script>')).matchAll(/'([^'\n]{12,})'|`([^`\n]{12,})`/g)].map((m) => m[1] ?? m[2]).filter((t) => / /.test(t));
    for (const t of strings) expect(t, t).not.toMatch(NEVER);
  });
  it('nor does any line the four comparisons write', () => {
    const site = habitat.map((m) => ({ tmax: m.tmax - 8, tmin: m.tmin - 9, precipMm: m.precipMm + 40 }));
    const lines = [
      ...outdoorsLines({ site, siteLat: 51.5, habitat, habitatLat: -22.6, floorC: 5.5, temp: fmt.temp, mm: (n) => `${Math.round(n)} mm` }),
      ...greenhouseLines({ heldC: 5, held: true, yearLowC: 5.5, habitat, ...fmt }),
      ...windowsillLines({ ppfd: 296, hours: 8, nightC: 15, yearLowC: 5.5, habitat, ...fmt }),
      ...lightsLines({ ppfd: 400, hours: 14, habitat, days: dayLengths(-22.6), ...fmt })
    ];
    expect(lines.length).toBeGreaterThan(6);
    for (const l of lines) expect(l.text, l.text).not.toMatch(NEVER);
  });
});

describe('r210a 5: back after Save, only to a species page', () => {
  it('follows a species page and its anchor, and nothing else', () => {
    expect(backTo('/species/welwitschia-mirabilis#year-panel')).toBe('/species/welwitschia-mirabilis#year-panel');
    expect(backTo('/species/copiapoa-cinerea')).toBe('/species/copiapoa-cinerea');
    for (const bad of [null, undefined, '', 'https://example.com/species/x', '//example.com/species/x', '/species/x/../../plants', '/plants', '/species/x#y z', 'javascript:alert(1)']) expect(backTo(bad), String(bad)).toBeNull();
  });
});
