/**
 * Round 360 (Design's hand-off of 22 December 2026, stage 2, with the reviewer's replies 73 and 75): the front page's
 * first visit. Proves:
 *
 * 1. Today's plant is taken by its stated rule: only a species counted in cultivation, with a habitat climate, a record
 *    low, a photograph and an everyday name; the fifty most recorded, then the most photographed, then by name; the UTC
 *    day takes one in turn; the build writes the list from the index it writes. /about/how#today says that rule.
 * 2. What the page says of it is its record's own: the month's high, the lowest night and its year, the mean of the yearly
 *    lows, the rain the tile shows, the count of places; a record without yearly lows, a quotation, a dated photograph or
 *    twelve months is passed over for the next; how many records were read is said only where the page counted them.
 * 3. The line about this month is said only by `habitatMonth`'s rule, in the habitat's own months, never moved.
 * 4. The example of a fixed sentence is the species page's own first sentence, cut into parts and nothing added.
 * 5. The years of nights are NASA POWER's as asked for; no count on the page is typed in its source.
 * 6. The words that must stay true at a phone's width: "for most" (the first paragraph's "when known", round 449), "unless you turn on sync", "not marked cultivated".
 * 7. The footer's sentence on the site's own addresses is left off exactly where Cloudflare's check is asked (`edgeChecked`).
 *
 * On 9874a642: every test FAILED (no $dossier/todays-plant, $lib/server/todays-plant, front/ or footer-own).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import type { Dossier } from '$dossier/schema';
import { todayPool, fromDay, exampleNames, TODAY_POOL, TODAY_FILE } from '$dossier/todays-plant';
import { buildProducts } from '$dossier/products';
import { todayOf, todaysPlant } from '$lib/server/todays-plant';
import { habitatMonth, turnHere } from '$climate/habitat-month';
import { POWER_YEARS } from '$climate/power';
import { yearRain } from '$climate/year-rain';
import { yearLowsOf } from '$lib/ui/ref/cold-words';
import { habitatBrief } from '$lib/ui/ref/brief';
import { sentenceSegs } from '$lib/ui/front/sentence';
import { ownAddresses } from '$lib/ui/footer-own';
import { edgeChecked } from '$lib/server/crawl-limit';
import { METRIC } from '$core/units';

const read = (p: string) => readFileSync(p, 'utf8');
const INDEX = JSON.parse(read('fixtures/dossiers/index.json')) as Array<{ key: string; slug: string }>;
const COPIAPOA = INDEX.find((e) => e.slug === 'copiapoa-cinerea')!;
const rec = () => JSON.parse(read(`fixtures/dossiers/s/v3/${COPIAPOA.key}.json`)) as Dossier;
type E = Record<string, unknown>;
const e = (i: number, x: E = {}): E => ({ key: `k${i}`, gbif: i, slug: `testia-s${i}`, name: `Testia s${String(i).padStart(3, '0')}`, family: 'Cactaceae', origin: ['Mexico'], climate: 'ok', photos: 3, open: 3, thumb: 't', common: `Plant ${i}`, low: 1, grown: 10, ...x });

describe('r360a 1: the rule', () => {
  it('each condition stops a species, and the order is grown, photographs, name', () => {
    const ok = [e(1, { grown: 5 }), e(2, { grown: 50 }), e(3, { grown: 5, photos: 9 }), e(4, { grown: 5 })];
    const out = [e(10, { grown: 0 }), e(11, { grown: undefined }), e(12, { climate: 'none' }), e(13, { low: undefined }), e(14, { thumb: undefined }), e(15, { common: undefined })];
    expect(todayPool([...out, ...ok] as never).map((p) => p.slug)).toEqual(['testia-s2', 'testia-s3', 'testia-s1', 'testia-s4']);
    expect(todayPool([e(5, { low: 0 })] as never)).toHaveLength(1); // a record low of 0 is a figure
  });
  it('fifty at most, the day takes one in turn, and the build writes the list', () => {
    const idx = Array.from({ length: 130 }, (_, i) => e(i + 1, { grown: 1000 - i }));
    const pool = todayPool(idx as never);
    expect([TODAY_POOL, pool.length]).toEqual([50, 50]);
    expect(fromDay(pool, 50)[0].slug).toBe(pool[0].slug);
    expect(fromDay(pool, 53)[0].slug).toBe(pool[3].slug);
    expect(new Set(fromDay(pool, 37).map((p) => p.slug)).size).toBe(50);
    expect(fromDay([], 3)).toEqual([]);
    expect(TODAY_FILE).toBe('todays-plants.json');
    expect(JSON.parse(buildProducts(idx as never, JSON.stringify(idx), () => new Map()).files.get(TODAY_FILE)!)).toEqual(pool);
  });
  it('the search\'s example names: not the day\'s plant, no name twice, no genus said as a name', () => {
    const pool = todayPool([e(1, { grown: 9, common: 'Snake plant' }), e(2, { grown: 8, common: 'testia' }), e(3, { grown: 7, common: 'Aloe' }), e(4, { grown: 6, common: 'aloe' }), e(5, { grown: 5, common: 'Fig' })] as never);
    expect(exampleNames(pool, 0, 'testia-s1').map((x) => x.common)).toEqual(['Aloe', 'Fig']);
  });
  it('/about/how says the rule', () => {
    const how = read('src/routes/about/how/+page.svelte');
    const li = /<li id="today">(.*?)<\/li>/s.exec(how)![1];
    for (const w of ['fifty species most recorded in cultivation', 'a habitat climate read from 12 spots or more, a record low read in a cell of 80% land or more, a photograph and an everyday name', 'The date in UTC', 'the next in the list']) expect(li).toContain(w);
  });
});

describe('r360a 2: what it says is its record\'s', () => {
  it('every figure of a real record', () => {
    const d = rec();
    const c = d.climate as Extract<Dossier['climate'], { status: 'ok' }>;
    const t = todayOf(d, '2026-07-04')!;
    const yl = yearLowsOf(c.extremes!.lows)!;
    expect(t.highC).toBe(c.months[6].tmax);
    expect(t.month).toBe('July');
    expect([t.low.c, t.low.year, t.meanLowC, t.years]).toEqual([c.extremes!.minAbs, yl.low.year, yl.mean, yl.n]);
    expect(t.rainMm).toBe(yearRain(c.months, c.annualRain).mm);
    expect([t.places, t.kept]).toEqual([c.cells, c.records]);
    expect(d.summary!.text.startsWith(t.quote.text)).toBe(true);
    expect(t.photo.src).toMatch(/medium/); // round 371: a larger picture
    expect(t.read).toBeNull(); // the record counts no records read: none is said
    const counted = rec(); (counted.occurrences as { funnel?: unknown }).funnel = { read: 512 };
    expect(todayOf(counted, '2026-07-04')!.read).toBe(512);
  });
  it('a record that lacks a part is passed over for the next; none is no plant', async () => {
    const less: Array<(d: Dossier) => void> = [(d) => { delete (d as { summary?: unknown }).summary; }, (d) => { d.photos = []; }, (d) => { delete (d.climate as { extremes?: { lows?: unknown } }).extremes!.lows; }, (d) => { (d.climate as { months: unknown[] }).months.pop(); }];
    for (const f of less) { const d = rec(); f(d); expect(todayOf(d, '2026-07-04')).toBeNull(); }
    const bad = rec(); less[0](bad);
    const t = await todaysPlant([{ slug: 'gone' }, { slug: 'bad' }, { slug: 'good', common: 'A name' }], '2026-07-04', async (s) => { if (s === 'gone') throw new Error('not read'); return s === 'bad' ? bad : rec(); });
    expect([t!.slug, t!.common]).toEqual(['copiapoa-cinerea', 'A name']);
    expect(await todaysPlant([{ slug: 'bad' }], '2026-07-04', async () => bad)).toBeNull();
  });
});

describe('r360a 3: this month where it grows wild', () => {
  it('the turn is the rule\'s, in the habitat\'s own month, and said without "its habitat\'s"', () => {
    const d = rec();
    const c = d.climate as Extract<Dossier['climate'], { status: 'ok' }>;
    const seen = new Set<string>();
    for (let m = 1; m <= 12; m++) {
      const t = todayOf(d, `2026-${String(m).padStart(2, '0')}-15`)!;
      const h = habitatMonth({ climate: c as never, habitatLat: -25 }, m, -25);
      expect(!!t.turn, String(m)).toBe(!!h?.turn);
      if (t.turn) { seen.add(t.turn); expect(t.turn).toMatch(/^(the|one of the) /); expect(t.turn).not.toMatch(/habitat|\.$/); }
    }
    expect(seen.size).toBeGreaterThan(0);
    expect(turnHere('The last month of its habitat\'s rains.')).toBe('the last month of the rains');
  });
});

describe('r360a 4: the fixed sentence', () => {
  it('its parts joined are the species page\'s first sentence', () => {
    const b = todayOf(rec(), '2026-07-04')!.brief;
    const segs = sentenceSegs(b, METRIC);
    const whole = habitatBrief(b, METRIC)!.runs.map((r) => r.t).join('');
    expect(whole.startsWith(segs.map((s) => s.t).join(''))).toBe(true);
    expect(segs.filter((s) => s.k).map((s) => s.k)).toEqual(expect.arrayContaining(['name', 'fig']));
  });
});

describe('r360a 5 and 6: counts and words', () => {
  const src = ['Pitch', 'Exhibit', 'Doors', 'Below'].map((f) => read(`src/lib/ui/front/${f}.svelte`));
  it('NASA POWER\'s years are the ones asked for, and no count is typed', () => {
    expect(POWER_YEARS).toEqual({ from: 1981, to: 2024, n: 44 });
    const markup = src.join('\n').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, '');
    // the two readings' own periods, the record limit and the positions' limits are the method's; every other number is a value
    const said = markup.replace(/\{[^{}]*\}/g, '').replace(/1981(?: to |–)2010|Up to 2,000|10 km|30 km|30 years/g, '').replace(/<[^>]+>/g, '');
    expect(said.match(/\d[\d,]{2,}/g) ?? []).toEqual([]);
    expect(said).not.toMatch(/\b(44|31|12 plants|4 spaces)\b/);
  });
  it('a phone\'s shorter lines keep what makes them true', () => {
    const doors = src[2];
    expect(doors).toContain('Twelve months of climate and, for most, ${nights} years of coldest nights.');
    expect(doors).toContain('On your device unless you turn on sync.');
    expect(src[0]).toContain('when known'); // round 449: "for most" until then
    expect(src[3]).toContain('not marked cultivated');
    expect(src[3]).toContain('modelled extinction risk');
    expect(src.join('\n')).not.toMatch(/\b(needs|wants|tolerates|prefers) (a (?!look)|an|the|full|some|bright|little|regular)\b/);
  });
});

describe('r360a 7: the footer', () => {
  it('its own addresses are claimed exactly where no check is asked', () => {
    for (const a of ['/', '/?q=x', '/browse', '/browse?f=cactaceae', '/genus', '/genus/aloe', '/genus/aloe?sort=low', '/family/x?a=1', '/region/namibia?view=map', '/group/x?a=1', '/groups?x=1', '/species/aloe-vera?u=us', '/about/how']) {
      const u = new URL(a, 'https://cultifolio.com');
      expect(ownAddresses(u), a).toBe(!edgeChecked(u.pathname + u.search));
    }
  });
});
