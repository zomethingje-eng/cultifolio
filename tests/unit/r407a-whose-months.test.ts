/**
 * Round 407 (docs/REVIEW-ROUND-407.md; Design's reply 22, its fourth item). Proves, through the code that reads and words it:
 *
 * 1. The sheet's bare rows, which Compare prints, are in the reader's months where the page gives their hemisphere: the rainy
 *    season, the wettest and the driest month and the months of frost, all turned together; a year that cannot be moved is not.
 * 2. The months with nights below freezing are named as themselves, not as the month after each.
 * 3. The choice of months is kept on this device, and Compare's copy of the hemisphere cookie is there only while the
 *    reader's own months are chosen, so the server draws the calendar last chosen.
 *
 * On a0e3518d, read from its code and not run there: 1 fails (the bare rows took no reader), 2 fails (`monthNames` counts from 0
 * and was given months counted from 1), 3 fails (there was no such choice, and no cookie for Compare).
 */
import { describe, it, expect, vi } from 'vitest';
import { cultivationSheet } from '../../src/lib/core/sheet';

vi.mock('$app/environment', () => ({ browser: true, dev: false, building: false, version: 'test' }));

/** Twelve months from their rain and mean temperature, the nights 7 °C under the mean. */
const year = (rain: number[], mean: number[]) => rain.map((precipMm, i) => ({ precipMm, tmean: mean[i], tmin: mean[i] - 7, tmax: mean[i] + 7 }));
const RAIN = [6, 7, 9, 20, 61, 90, 80, 60, 20, 10, 8, 5];
const COLD = [20, 20, 18, 14, 9, 6, 5, 6, 9, 13, 16, 19];
const rows = (months: ReturnType<typeof year>, lat: number, readerLat: number | null) => {
  const r = cultivationSheet({ scientific: 'X y', months, lat, readerLat, habitatCalendar: true }).rows;
  return [r.find((x) => x.k === 'Its year')!.short, r.find((x) => x.k === 'Rain')!.short!.replace(/\u00a0/g, ' ')];
};

describe('r407a 1 and 2: the bare rows in the calendar the page is in', () => {
  it("the habitat's own: its winter rain, its wettest month, its months of frost", () => {
    for (const reader of [null, -34]) {
      const [season, rain] = rows(year(RAIN, COLD), -30, reader);
      expect(season).toBe('Rain rule: a rainy season, May to August, with mean nightly lows below freezing in June, July and August.');
      expect(rain).toContain('wettest month June at 90 mm, driest month December at 5 mm');
    }
  });
  it("the reader's, in the other hemisphere: every month named is six on", () => {
    const [season, rain] = rows(year(RAIN, COLD), -30, 51);
    expect(season).toBe('Rain rule: a rainy season, November to February (May to August there), with mean nightly lows below freezing in January, February and December (June, July and August there).');
    expect(rain).toContain('wettest month December (June there) at 90 mm, driest month June (December there) at 5 mm');
    expect(rain).not.toMatch(/hemisphere|calendar/);
  });
  it('a year too near the equator to be moved keeps its months', () => {
    expect(rows(year(RAIN, COLD), -5, 51)).toEqual(rows(year(RAIN, COLD), -5, null));
  });
});

describe('r407a 3: the choice is kept', () => {
  it("on this device, and Compare's cookie goes while each habitat's own months are chosen", async () => {
    const cookies: string[] = [], store = new Map<string, string>();
    vi.stubGlobal('document', { set cookie(v: string) { cookies.push(v); }, get cookie() { return ''; } });
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
    vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    const { site } = await import('../../src/lib/ui/site.svelte');
    const last = (path: string) => cookies.filter((c) => c.includes(`path=${path};`)).at(-1)!;
    expect(site.months).toBe('mine');
    site.setHemi('s');
    expect(last('/compare')).toMatch(/^cultifolio\.hemi=s;.*max-age=31536000/);
    site.setMonths('habitat');
    expect(store.get('cultifolio.months')).toBe('habitat');
    expect(last('/compare')).toMatch(/^cultifolio\.hemi=;.*max-age=0/);
    expect(last('/species')).toMatch(/^cultifolio\.hemi=sh;/); // round 409: a species page opens so too, and still knows the side
    site.setMonths('mine');
    expect(last('/compare')).toMatch(/^cultifolio\.hemi=s;/);
    vi.unstubAllGlobals();
  });
});
