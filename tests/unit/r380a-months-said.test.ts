/**
 * Round 380 (the reviewer's reply 91): the site never says "your months", or moves or names months by the north, to a
 * reader who has not said where they grow. Proves, through the functions that write the words:
 *
 * 1. With no hemisphere known the season is the habitat's own months with its hemisphere named, in every sentence the
 *    species page and the front page take from the sheet; a reader who has said reads theirs, as before.
 * 2. The figures' line, a label's care line and the chart's shift do the same, and a year the rule cannot move keeps its
 *    own words.
 * 3. Where a list turns on the reader's season the answer is "not known", never the north's: no plant is set apart, and no
 *    rest months are offered; the plant's page says the habitat's and asks.
 * 4. Compare's rows print bare months, for a calendar the page names once.
 *
 * On f5dfdb10: 1, 2 and 3 FAILED ("November to February in the northern hemisphere", "your months", "winter rain Nov–Feb"
 * and an offer to rest it March to October, all for a reader who had said nothing); 4 FAILED (no such input).
 */
import { describe, it, expect } from 'vitest';
import { cultivationSheet, growingYear } from '$core/sheet';
import { careLine } from '$core/note';
import { forReader, outsideGrow, sideUnknown } from '$core/runs';
import { suggestSeason, seasonAsk } from '$core/season';
import { seasonWords, seasonStrip } from '$lib/ui/ref/season';

const mk = (tmax: number[], tmin: number[], pr: number[]) => tmax.map((t, i) => ({ tmax: t, tmin: tmin[i], tmean: (t + tmin[i]) / 2, precipMm: pr[i], dli: 30, rh: 55 }));
/** A southern winter-rain year: May to August. */
const south = mk([26, 26, 25, 23, 20, 18, 17, 18, 20, 22, 24, 26], [14, 14, 13, 11, 9, 7, 6, 7, 8, 10, 12, 13], [3, 4, 8, 15, 28, 40, 38, 30, 14, 7, 4, 3]);
/** The same year in the north. */
const north = [...south.slice(6), ...south.slice(0, 6)];
/** Two rainy spells near the equator, which no reader's hemisphere moves. */
const flat = mk([28, 28, 28, 27, 27, 26, 26, 27, 27, 27, 27, 28], [18, 18, 18, 18, 17, 17, 16, 16, 17, 17, 18, 18], [20, 30, 120, 160, 90, 20, 10, 15, 60, 140, 110, 30]);
const yearRow = (months: typeof south, lat: number, readerLat: number | null, habitatCalendar = false) => cultivationSheet({ scientific: 'Tylecodon pearsonii', months, lat, readerLat, habitatCalendar }).rows.find((r) => r.k === 'Its year')!;

describe('1. the season, with no hemisphere said', () => {
  it("is the habitat's own months with its hemisphere named, in the closed row, the lead and the sentence", () => {
    const r = yearRow(south, -30, null);
    expect(r.plain!.closed).toBe('Wet winters, May to August at the habitat (southern hemisphere)');
    expect(r.plain!.lead).toBe('Wet winters: the rain comes May to August at the habitat (southern hemisphere), cooler than the year.');
    expect(r.short).toBe('Rain rule: wet winters, May to August at the habitat (southern hemisphere).');
    expect(yearRow(north, 30, null).plain!.closed).toBe('Wet winters, November to February at the habitat (northern hemisphere)');
  });
  it('and theirs for a reader who has said, on either side', () => {
    expect(yearRow(south, -30, 51).plain!.closed).toBe('Wet winters, November to February');
    expect(yearRow(south, -30, -1).plain!.closed).toBe('Wet winters, May to August');
  });
});

describe('2. the figures, the label and the strip', () => {
  const ys = growingYear(south, -30)!, yf = growingYear(flat, 1)!;
  it('"your months" is said only to a reader who has said where they grow', () => {
    expect(seasonWords(ys, null).months).toBe('May–Aug, at the habitat (southern hemisphere)');
    expect(seasonWords(ys, 51).months).toBe('Nov–Feb, your months');
    expect(seasonStrip(ys, south, null)!.calendar).toBe("the habitat's months, southern hemisphere");
    expect(seasonStrip(ys, south, null)!.cells.filter((c) => c.on).map((c) => c.m)).toEqual([5, 6, 7, 8]);
  });
  it("a label marks the habitat's months with their side; a year no rule moves keeps its own mark", () => {
    const line = (months: typeof south, lat: number, readerLat: number | null) => careLine({ scientific: 'Tylecodon pearsonii', months, lat }, { readerLat }).split(' · ')[0];
    expect(line(south, -30, null)).toBe('winter rain May–Aug (hab., S)');
    expect(line(north, 30, null)).toBe('winter rain Nov–Feb (hab., N)');
    expect(line(south, -30, 51)).toBe('winter rain Nov–Feb (your months)'); // marked since round 394
    expect(line(flat, 1, null)).toBe('rain Mar–May, Oct–Nov (hab.), flat T');
    expect(line(flat, 1, 51)).toBe('rain Mar–May, Oct–Nov, flat T');
  });
  it('a year the shift rule cannot move waits on nobody', () => {
    expect(sideUnknown(yf, null)).toBe(false);
    expect(seasonWords(yf, null).months).toContain("the habitat's months");
  });
});

describe("3. what turns on the reader's season is not known, never the north's", () => {
  const y = growingYear(south, -30)!;
  it('whether a month is outside the season is not answered where the two sides differ', () => {
    // June: in the rains there, outside them for a northern reader whose months are moved six.
    expect(outsideGrow(y, null, 6)).toBeNull();
    expect(outsideGrow(y, 51, 6)).toBe(true);
    expect(outsideGrow(y, -1, 6)).toBe(false);
    // April: outside the rains whichever side the reader is on.
    expect(outsideGrow(y, null, 4)).toBe(true);
    // A year no rule moves is answered for everyone.
    expect(outsideGrow(growingYear(flat, 1)!, null, 7)).toBe(true);
    expect(forReader(y, null)).toEqual([5, 6, 7, 8]);
  });
  it("no rest months are offered; the habitat's are said and the hemisphere asked", () => {
    expect(suggestSeason(y, null)).toBeNull();
    expect(suggestSeason(y, 51)!.rest).toEqual([3, 4, 5, 6, 7, 8, 9, 10]);
    expect(seasonAsk(y, null)).toBe("At its habitat 70% of the twelve typical months' rain falls in May to August (southern hemisphere): wet winters, by the rain rule of its page. Say which hemisphere you grow in to see these as your months.");
    expect(seasonAsk(y, 51)).toBeNull();
    expect(seasonAsk(growingYear(flat, 1)!, null)).toBeNull(); // nothing would be offered on either side
  });
});

describe('4. one calendar, named by the page', () => {
  it("prints bare months: the habitat's, or a reader's in the other hemisphere where the page gives theirs (round 407)", () => {
    expect(yearRow(south, -30, null, true).short).toBe('Rain rule: wet winters, May to August.');
    expect(yearRow(south, -30, -34, true).short).toBe('Rain rule: wet winters, May to August.');
    expect(yearRow(south, -30, 51, true).short).toBe('Rain rule: wet winters, November to February (May to August there).');
    expect(yearRow(flat, 1, null, true).short).not.toMatch(/habitat|hemisphere/);
    const rain = cultivationSheet({ scientific: 'X y', months: south, lat: -30, habitatCalendar: true }).rows.find((r) => r.k === 'Rain')!;
    expect(rain.short).toMatch(/\(CHELSA\)\.$/);
  });
});
