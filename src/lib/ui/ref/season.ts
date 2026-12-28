/**
 * The season card's strip: twelve months in the reader's calendar, the rule's months shaded and the months under 5 mm
 * marked, built only from the rules' outputs (the `Year` the sheet read) and the median year's rain. Nothing is inferred
 * beyond what the rules state: a spread year and a year with no season shade nothing (round sixty; visitor 3, the
 * self-review's experience item 3).
 */
import { forReader, runs, type Year } from '$core/sheet';
import { atHabitat, sideUnknown } from '$core/runs';

export interface SeasonStrip {
  /** January first, in the reader's months. */
  cells: Array<{ m: number; on: boolean; dry: boolean }>;
  /** What the shading is, in the rule's own words; null when nothing is shaded. */
  shadeIs: string | null;
  /** Whose months: the reader's, or the habitat's when the shift rule does not apply. */
  calendar: string;
}

export function seasonStrip(year: Year | null, months: Array<{ precipMm: number }>, readerLat: number | null | undefined): SeasonStrip | null {
  if (!year || months.length !== 12) return null;
  const south = readerLat != null && readerLat < 0;
  const unsaid = sideUnknown(year, readerLat); // the habitat's own months, and said so (round 380)
  // The habitat's months move to the reader's side only where the shift rule applies, as `forReader` decides for the sheet.
  const flip = year.shiftable && !unsaid && south !== year.south;
  const toReader = (m: number) => (flip ? ((m + 5) % 12) + 1 : m);
  const shaded = new Set(!year.none && !year.spread ? forReader(year, readerLat) : []);
  const dry = new Set(months.map((x, i) => (x.precipMm < 5 ? toReader(i + 1) : 0)).filter(Boolean));
  const shadeIs = year.none || year.spread ? null : year.fog ? 'the cooler six months' : year.flat ? 'the rainy season (even temperatures)' : year.frozen ? 'the rainy season (nights below freezing)' : year.grow === 'even' || year.grow === 'rainy' ? 'the rainy season' : `the rainy season: wet ${year.grow === 'winter' ? 'winters' : 'summers'}`;
  return {
    cells: Array.from({ length: 12 }, (_, i) => ({ m: i + 1, on: shaded.has(i + 1), dry: dry.has(i + 1) })),
    shadeIs: shaded.size ? shadeIs : null,
    calendar: !year.shiftable ? "the habitat's months, not shifted" : unsaid ? `the habitat's months, ${year.south ? 'southern' : 'northern'} hemisphere` : `your months, ${south ? 'southern' : 'northern'} hemisphere`
  };
}

/**
 * The season in a few words, for the phone's line of habitat figures (round eighty-four; the owner's decision 3): what the
 * rules read, in the reader's months where the shift rule applies, and which rule read it. Built from the same `Year` as
 * the season card and the sheet, so the three cannot disagree.
 */
export function seasonWords(year: Year, readerLat: number | null | undefined): { head: string; months: string; rule: string } {
  const months = runs(forReader(year, readerLat), 'short');
  // "your months" is said only to a reader who has said where they grow (round 380; the reviewer's reply 91).
  const whose = sideUnknown(year, readerLat) ? atHabitat(year) : year.shiftable ? 'your months' : "the habitat's months";
  if (year.none) return { head: 'No season to read', months: 'little rain, even warmth', rule: 'CHELSA' };
  if (year.fog) return { head: 'Little rain', months: `cooler half ${months}, ${whose}`, rule: 'CHELSA' };
  if (year.spread) return { head: 'Rain spread', months: 'over eight months or more', rule: 'CHELSA' };
  if (year.flat) return { head: 'Rainy season', months: `${months}, ${whose}; even warmth`, rule: 'CHELSA' };
  if (year.grow === 'even' || year.grow === 'rainy') return { head: 'Rainy season', months: `${months}, ${whose}${year.frozen ? '; nights below freezing' : ''}`, rule: 'CHELSA' };
  if (year.frozen) return { head: 'Wet, freezing winters', months: `${months}, ${whose}`, rule: 'CHELSA' };
  return { head: year.grow === 'winter' ? 'Wet winters' : 'Wet summers', months: `${months}, ${whose}`, rule: 'CHELSA' };
}
