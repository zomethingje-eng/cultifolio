/**
 * r179a: Today has something to say each month (round 179; the review hand-off's 74, decision 7, mock 7).
 *
 * What it proves:
 * 1. For a northern reader in December, a southern species' month is June's figures; a northern species' is December's;
 *    a southern reader reads a northern species six months on; a habitat whose year cannot be moved keeps its own months.
 * 2. A species whose driest month this is says so; one whose is not, does not; the first and last month of the rains are
 *    said only where the rain rule reads a rainy season; no line says what to do.
 * 3. Rows: a turn first, then the longest held; four drawn, the rest counted.
 * 4. The cold-night bar is not drawn where every growing plant is indoors, and put away stays away until a colder night.
 * 5. The feed of /changes: one entry a round, newest first, each linking the round and its record, escaped.
 * 6. The manifest: Today, Add a plant, My plants and Photo walk as shortcuts, the launch colour the pages' own; the
 *    installed app opens Today from the front page on a device with a collection, in app.html's first script.
 *
 * On ac7a199: $climate/habitat-month, $lib/changes/atom, frost.outside and frost.putAway did not exist, the manifest had no
 * shortcuts and a theme of #1d5c45, and app.html opened every launch on the front page: every test here FAILED.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { habitatMonth, rowOrder, HABITAT_ROWS } from '$climate/habitat-month';
import { frost } from '$lib/ui/frost.svelte';
import { atomOf } from '$lib/changes/atom';
import type { SheetMonth, Sheet } from '$lib/dossier/sheet';

/** A year from twelve (high, low, rain) triples. */
const year = (rows: Array<[number, number, number]>): SheetMonth[] => rows.map(([tmax, tmin, precipMm]) => ({ tmax, tmin, tmean: (tmax + tmin) / 2, precipMm }));
const sheet = (months: SheetMonth[], lat: number): Pick<Sheet, 'climate' | 'habitatLat'> => ({ habitatLat: lat, climate: { status: 'ok', cells: 10, records: 20, at: { lat }, months, p10: [], p90: [] } });

// A southern winter-rain habitat (Lithops-like): cool June, rain in May to August.
const south = year([[30, 15, 5], [29, 15, 6], [27, 13, 8], [24, 10, 12], [21, 6, 25], [17.2, 3.4, 9], [17, 3, 30], [19, 4, 28], [22, 7, 10], [25, 10, 6], [27, 12, 4], [29, 14, 3]]);
// A northern summer-rain habitat: warm July, rain June to September, December the driest.
const north = year([[8, -2, 10], [10, -1, 12], [14, 2, 20], [18, 6, 30], [23, 11, 60], [27, 15, 110], [29, 17, 140], [28, 16, 120], [24, 12, 80], [18, 7, 30], [12, 2, 15], [9, -1, 8]]);

describe('r179a the habitat month', () => {
  it('a northern reader in December reads a southern habitat\'s June, and a northern one\'s December', () => {
    const s = habitatMonth(sheet(south, -28), 12, 53.8)!;
    expect(s.atName).toBe('June');
    expect(s.moved).toBe(true);
    expect(s.m).toMatchObject({ tmax: 17.2, tmin: 3.4, precipMm: 9 });
    const n = habitatMonth(sheet(north, 30), 12, 53.8)!;
    expect(n.atName).toBe('December');
    expect(n.moved).toBe(false);
  });
  it('a southern reader reads a northern habitat six months on; a reader who has not said where they grow reads the calendar\'s own month there', () => {
    expect(habitatMonth(sheet(north, 30), 12, -33.9)!.atName).toBe('June');
    expect(habitatMonth(sheet(south, -28), 12, null)!.atName).toBe('December'); // 'June', as the north's, until round 380 (the reviewer's reply 91)
  });
  it('a habitat near the equator keeps its own months', () => {
    expect(habitatMonth(sheet(north, 5), 12, -33.9)!.atName).toBe('December');
  });
  it('the driest month says so; another month does not; nothing says what to do', () => {
    const dec = habitatMonth(sheet(north, 30), 12, 53.8)!;
    expect(dec.turn).toBe("Its habitat's driest month.");
    const oct = habitatMonth(sheet(north, 30), 10, 53.8)!;
    expect(oct.turn).toBeNull();
    for (let m = 1; m <= 12; m++) {
      const t = habitatMonth(sheet(north, 30), m, 53.8)!.turn ?? '';
      expect(t).not.toMatch(/water|dry off|rest|keep|give|should/i);
    }
  });
  it('the first and the last month of the rains, by the rain rule', () => {
    const turns = Array.from({ length: 12 }, (_, i) => habitatMonth(sheet(north, 30), i + 1, 53.8)!.turn);
    expect(turns[5]).toBe("The first month of its habitat's rains."); // June
    expect(turns[6]).toBe("Its habitat's wettest month."); // July: the wettest, inside the rains
    expect(turns[8]).toBe("The last month of its habitat's rains."); // September
  });
  it('no rainy season is read under 120 mm a year: no first or last month of rains', () => {
    const fog = year(Array.from({ length: 12 }, (_, i) => [20 + (i < 6 ? i : 12 - i), 10, i === 3 ? 30 : 5] as [number, number, number]));
    const turns = Array.from({ length: 12 }, (_, i) => habitatMonth(sheet(fog, -25), i + 1, -25)!.turn ?? '');
    expect(turns.some((t) => /rains/.test(t))).toBe(false);
  });
  it('no year, no month', () => {
    expect(habitatMonth({ habitatLat: null, climate: { status: 'none' } }, 12, 50)).toBeNull();
  });
});

describe('r179a which rows', () => {
  it('a turn first, then a month to show, then the one added last (round 365; the longest held before); five drawn of twelve', () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({ name: `Sp ${String(i).padStart(2, '0')}`, turn: i === 7, shows: i !== 11, added: `20${String(10 + i)}-01-01` }));
    const o = rowOrder(rows);
    expect(o[0].name).toBe('Sp 07');
    expect(o.slice(1, 4).map((r) => r.name)).toEqual(['Sp 10', 'Sp 09', 'Sp 08']);
    expect(o.at(-1)!.name).toBe('Sp 11');
    expect(HABITAT_ROWS).toBe(5);
    expect(o.length - HABITAT_ROWS).toBe(7);
  });
});

describe('r179a the cold-night bar', () => {
  const day = (date: string, tmin: number) => ({ date, tmin, tmax: tmin + 8, precipMm: 0, steps: 24, tminAt: `${date}T11:00:00Z` });
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(Date.parse('2026-10-23T12:00:00Z'));
    const days = [day('2026-10-24', 3), day('2026-10-25', -1.5)];
    frost.unchecked = null;
    frost.risk = { level: 'frost', text: 'Frost forecast: -1.5 °C around 06:00 Sunday solar time (2026-10-25, MET Norway).' };
    frost.nights = { fetched: '2026-10-23T12:00:00Z', offsetH: -5, days, firstFrost: '2026-10-25', firstCold: '2026-10-24' };
    frost.away = null;
  });
  afterEach(() => { vi.useRealTimers(); frost.outside = null; frost.away = null; vi.unstubAllGlobals(); });
  it('not drawn where every growing plant is indoors; drawn where one is not, or not known', () => {
    frost.outside = false;
    expect(frost.bar([])).toBeNull();
    frost.outside = true;
    expect(frost.bar([])).toMatchObject({ near: true });
    frost.outside = null;
    expect(frost.bar([])).toMatchObject({ near: true });
  });
  it('put away, it stays away until a colder night is forecast', () => {
    const m = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) });
    frost.outside = true;
    frost.putAway();
    expect(frost.away).toBe(-1.5);
    expect(m.get('cultifolio.frostAway')).toBe('-1.5');
    expect(frost.bar([])).toBeNull();
    expect(frost.bar([{ name: 'Cold frame', floorC: 4 }])).toBeNull();
    frost.risk = { level: 'frost', text: 'Frost forecast: -4.0 °C around 06:00 Sunday solar time (2026-10-25, MET Norway).' };
    frost.nights = { ...frost.nights!, days: [day('2026-10-24', 3), day('2026-10-25', -4)] };
    expect(frost.bar([])).toMatchObject({ near: true });
    frost.bringBack();
    expect(m.has('cultifolio.frostAway')).toBe(false);
  });
});

describe('r179a the feed of /changes', () => {
  const rounds = [
    { n: 2, date: '2026-12-04', reader: 'Today says what the <habitat> does & more.', lines: ['One line.', 'Two "lines".'] },
    { n: 1, date: '2026-12-01', reader: 'First.', lines: ['A line.'] }
  ];
  it('one entry a round, newest first, linking the round and its record, escaped', () => {
    const x = atomOf('https://cultifolio.com', rounds);
    expect(x.startsWith('<?xml version="1.0" encoding="utf-8"?>')).toBe(true);
    expect(x.match(/<entry>/g)).toHaveLength(2);
    expect(x.indexOf('Round 2:')).toBeLessThan(x.indexOf('Round 1:'));
    expect(x).toContain('<updated>2026-12-04T00:00:00Z</updated>');
    expect(x).toContain('href="https://cultifolio.com/changes#round-2"');
    expect(x).toContain('docs/REVIEW-ROUND-2.md');
    expect(x).toContain('Today says what the &lt;habitat&gt; does &amp; more.');
    expect(x).not.toContain('<habitat>');
    expect(x).toContain('href="https://cultifolio.com/changes.atom"');
  });
});

describe('r179a the installed app', () => {
  const manifest = JSON.parse(readFileSync('static/app/manifest.webmanifest', 'utf8')) as { id: string; start_url: string; theme_color: string; shortcuts: Array<{ name: string; url: string }> };
  it('shortcuts, the same id, and the pages\' own launch colour', () => {
    expect(manifest.id).toBe('/');
    expect(manifest.shortcuts.map((s) => [s.name, s.url])).toEqual([['Today', '/today'], ['Add a plant', '/plants/new'], ['My plants', '/plants'], ['Photo walk', '/plants/walk']]);
    expect(manifest.theme_color).toBe('#faf8f3'); // round 268 (UX-5 2.1): the page's ground, paper, where it was white
  });
  it('opens Today from the front page on a device with a collection, decided before the page is painted', () => {
    const html = readFileSync('src/app.html', 'utf8');
    const first = /<script>([\s\S]*?)<\/script>/.exec(html)![1];
    expect(first).toContain("location.replace('/today')");
    expect(first).toContain("localStorage.getItem('cultifolio.hasMine')==='1'");
    expect(first).toContain("(display-mode: standalone)");
    expect(first.indexOf("location.replace('/today')")).toBeLessThan(first.indexOf("cultifolio.theme"));
  });
});
