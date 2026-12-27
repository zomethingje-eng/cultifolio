/**
 * Round 404 (docs/REVIEW-ROUND-404.md, 2 and 5; the second outside reviews). Proves:
 *
 * 1. On the species page a low from a weather cell part sea says "reads warm" beside the figure in the four places that left
 *    it out: the index of sections, the closed line of "How cold it gets", "Habitat in brief" and the one chart (its label
 *    and its text); a low from few records says so there too. From a cell all land and many records none says either. The
 *    page drawn from its own load, in a browser.
 * 2. The chart's label is the longest form that fits the panel, at a phone's width as at a desktop's, and starts inside it.
 * 3. A half's share of rain is said of the twelve typical months it is worked from, and is that share; so is the Rain
 *    sheet's rule. (A plant's page's season sentence: r257b and r380a.)
 *
 * On a0e3518d, read from its code and not run there: each FAILS ("record 4.0 °C" bare; "59% of the year's rain").
 */
import { describe, it, expect, afterAll } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { render } from 'svelte/server';
import { _forgetIndex } from '$lib/server/dossiers';
import { mount, stopMounting } from './helpers/mount';
import { closedLines, indexFacts, type LineInput } from '$lib/ui/ref/closed-lines';
import { habitatBrief } from '$lib/ui/ref/brief';
import { climograph } from '$climate/climograph';
import HabitatLine from '$lib/ui/ref/HabitatLine.svelte';
import YearPanel from '$lib/ui/ref/YearPanel.svelte';
import { load } from '../../src/routes/species/[slug]/+page.server';

afterAll(stopMounting, 60_000);
const COP = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
const flat = (h: string) => h.replace(/<!--[^]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

/** The page's own data, its dossier's climate changed as `x` says. */
async function page(x: object) {
  _forgetIndex();
  const get = (async (u: string | URL) => {
    const p = new URL(String(u), 'http://x').pathname;
    const f = p === '/s/v3/index.json' ? 'fixtures/dossiers/index.json' : p.startsWith('/s/v3/') ? `fixtures/dossiers${p}` : '';
    if (!f || !existsSync(f)) return new Response('{}', { status: 404 });
    const body = p.endsWith('/k2735933.json') ? JSON.stringify({ ...COP, climate: { ...COP.climate, ...x } }) : readFileSync(f, 'utf8');
    return new Response(body, { headers: { 'content-type': 'application/json' } });
  }) as typeof fetch;
  const url = new URL('http://x/species/copiapoa-cinerea');
  const data = await load({ params: { slug: 'copiapoa-cinerea' }, platform: undefined, fetch: get, setHeaders: () => {}, cookies: { get: () => undefined }, request: new Request(url), url, getClientAddress: () => '192.0.2.1', locals: {} } as never);
  return JSON.parse(JSON.stringify(data));
}

describe('r404b 1: the four places, on the page', () => {
  for (const [what, x, note, index] of [['part sea', { landFraction: 0.58 }, 'reads warm', ', reads warm'], ['few records', { landFraction: 1, records: 5 }, 'from 5 wild spots', ' from 5 wild spots'], ['both', { landFraction: 0.58, records: 5 }, 'from 5 wild spots, reads warm', ' from 5 wild spots, reads warm'], ['neither', { landFraction: 1 }, '', '']] as const) {
    it(what, async () => {
      const m = await mount('src/routes/species/[slug]/+page.svelte', { data: await page(x) }, { answer: (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{}' }) });
      try {
        await m.page.locator('#target h1').first().waitFor();
        const text = async (sel: string) => ((await m.page.locator(sel).first().textContent()) ?? '').replace(/\s+/g, ' ').trim();
        expect(await text('.sindex a[href="#hardiness"] .ixf')).toBe(`record 4.0 °C${index}`);
        const closed = await text('[data-fold="s-cold"]');
        expect(closed).toMatch(note ? new RegExp(`Record low 4\\.0 °C( in \\d{4})?, ${note} ·`) : /Record low 4\.0 °C( in \d{4})? ·/);
        const brief = await text('section.brief .brieftext');
        expect(brief.includes('(reads warm)')).toBe(what === 'part sea' || what === 'both');
        if (what === 'few records' || what === 'both') expect(brief).toMatch(/Read from only 5 wild spots/);
        const chart = m.page.locator('figure.climo').first();
        await chart.waitFor({ state: 'attached' });
        const said = await text('figure.climo > p[hidden]');
        const all = (await m.page.locator('figure.climo .extlab').allTextContents()).join(' | ');
        expect(all).toMatch(note ? new RegExp(`4\\.0° (lowest night[^|]*, )?(NASA POWER, )?${note}`) : /4\.0° lowest night/);
        if (!note) expect(all + said).not.toMatch(/reads warm|from \d+ records?/);
        else expect(said).toContain(`the absolute minimum was 4.0 °C (${note}) and`);
      } finally { await m.close(); }
    }, 240_000);
  }
  it('the lines alone, and the brief in °F', () => {
    const base = { native: [], asCultigen: '', photos: 0, near: 0, siblings: 0, otherNames: 0, registers: 0, works: 0 } as unknown as LineInput;
    const at = (from?: string) => ({ ...base, record: { lowC: 6.7, year: 2007, frost: 'no frost read in this weather cell', from } });
    const t = (c: number) => `${c.toFixed(1)} °C`;
    expect(closedLines(at('reads warm'), t).cold).toBe('Record low 6.7 °C in 2007, reads warm · no frost read in this weather cell');
    expect([indexFacts(at('reads warm'), t).cold, indexFacts(at('from 3 wild spots'), t).cold, indexFacts(at(''), t).cold]).toEqual(['record 6.7 °C, reads warm', 'record 6.7 °C from 3 wild spots', 'record 6.7 °C']);
    const b = (landFraction: number) => habitatBrief({ name: 'A b', months: COP.climate.months, extremes: COP.climate.extremes, landFraction }, 'us')!.text;
    expect(b(0.58)).toMatch(/The lowest was 39\.2\s°F \(reads warm\), in \d{4}/);
    expect(b(0.8)).not.toContain('warm');
  });
});

describe('r404b 2: the chart\'s label', () => {
  const months = Array.from({ length: 12 }, (_, i) => ({ tmax: 20 + 8 * Math.cos(i / 2), tmin: 5 + 6 * Math.cos(i / 2), precipMm: 40 + i }));
  const at = (w: number, lowNote: string) => climograph({ months, p10: months, p90: months, cells: 4, extremes: { minAbs: -24.1, maxP99: 30, years: 44 }, lowNote }, w);
  it('the longest form that fits, inside the panel at every width drawn', () => {
    expect(at(340, 'reads warm').temp.minAbs!.label).toBe('−24.1° lowest night, reads warm');
    expect(at(940, 'reads warm').temp.minAbs!.label).toBe('−24.1° lowest night in 44 years, NASA POWER, reads warm');
    // Round 428: the longest note wraps at its comma where one line is wider than the panel.
    expect(at(268, 'from 11 wild spots, reads warm').temp.minAbs).toMatchObject({ over: '−24.1° from 11 wild spots,', label: 'reads warm' });
    expect(at(390, 'from 11 wild spots, reads warm').temp.minAbs).not.toHaveProperty('over');
    expect(at(340, '').temp.minAbs!.label).toBe('−24.1° lowest night');
    for (let w = 268; w <= 960; w += 4) for (const note of ['reads warm', 'from 11 wild spots', 'from 11 wild spots, reads warm']) {
      const g = at(w, note), { label, over } = g.temp.minAbs!;
      expect([over, label].filter(Boolean).join(' ').endsWith(note)).toBe(true);
      for (const l of [label, over ?? '']) expect(l.length * 6.2, `${w}: ${l}`).toBeLessThanOrEqual(g.plotW - 4);
    }
  });
  it('drawn on a phone 390 px wide it starts inside the panel, and touches no other label', async () => {
    const c = COP.climate;
    const m = await mount('src/lib/ui/Climograph.svelte', { name: 'A b', climate: { months: c.months, p10: c.p10, p90: c.p90, cells: c.cells, extremes: c.extremes, lowNote: 'from 11 wild spots, reads warm' } });
    try {
      await m.page.setViewportSize({ width: 390, height: 844 });
      await expect.poll(() => m.page.locator('figure.climo svg').count()).toBe(1);
      const r = await m.page.evaluate(() => {
        const svg = document.querySelector('figure.climo svg')!, b = svg.getBoundingClientRect();
        const xs = [...svg.querySelectorAll('.extlab, .quarterlab, .tick, .zerolab')].map((t) => ({ t: t.textContent!, r: t.getBoundingClientRect() }));
        const low = xs.find((x) => /reads warm/.test(x.t))!;
        return { left: low.r.left - b.left, right: b.right - low.r.right, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, over: xs.filter((x) => x !== low && x.r.left < low.r.right - 1 && x.r.right > low.r.left + 1 && x.r.top < low.r.bottom - 3 && x.r.bottom > low.r.top + 3).map((x) => x.t) };
      });
      expect(r.left).toBeGreaterThan(0); expect(r.right).toBeGreaterThan(0);
      expect(r.wide).toBeLessThanOrEqual(0);
      expect(r.over).toEqual([]);
    } finally { await m.close(); }
  }, 240_000);
});

describe('r404b 3: a share of the twelve typical months', () => {
  it('each half\'s share is its rain over the months\' own sum, and the two make the whole', () => {
    const c = COP.climate, sum = c.months.reduce((a: number, m: { precipMm: number }) => a + m.precipMm, 0);
    const h = flat(render(YearPanel, { props: { months: c.months, p10: c.p10, p90: c.p90, lat: c.at.lat, annualMm: sum * 3, units: 'metric', dossierKey: COP.key, name: COP.name.scientific, src: 'CHELSA' } }).body);
    const got = [...h.matchAll(/(\d+)% of the twelve typical months' rain/g)].map((m) => Number(m[1]));
    expect(got).toHaveLength(2);
    expect(Math.abs(got[0] + got[1] - 100)).toBeLessThanOrEqual(1);
    expect(h).not.toMatch(/% of the year's rain/);
  });
  it('the Rain sheet gives the rule of the same months', () => {
    const c = COP.climate;
    const h = (year: object) => flat(render(HabitatLine, { props: { months: c.months, p10: c.p10, p90: c.p90, annualRain: c.annualRain, year, units: 'metric', back: '/' } as never }).body);
    const year = { grow: 'winter', growMonths: [6, 7, 8], wetMm: 50, annualMm: 60, south: true, fog: false, frozen: false, flat: false, spread: false };
    expect(h(year)).toContain("The rainy season is the fewest months that hold 70% of the twelve typical months' rain.");
    expect(h({ ...year, spread: true })).toContain("70% of the twelve typical months' rain. Here that takes eight or more, so none is named.");
  });
});
