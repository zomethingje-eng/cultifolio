/**
 * Round 412 (docs/REVIEW-ROUND-412.md). Proves, through the code that words it:
 *
 * 1. The brief's yearly mean and its lowest night say they read warm where the page marks that figure so, and nothing where not.
 * 2. Where the median year brings under 120 mm, the words give the year's own rain and say 120 is what a rainy season is named
 *    from; "under 120 mm" stands beside no other amount.
 * 3. On Compare, months moved to the reader's calendar carry the habitat's own beside them; the habitat's own stand alone.
 * 4. The light comparison gives both figures, then how far apart they are, then what it cannot know; no "less than".
 * 5. /changes: the entry that sends a reader to check an import links to Import and says it does the check.
 * 6. The front page and About each say in one visit who wrote what.
 *
 * On 92d3cb2f: 1 FAILED (no mark on either), 2 FAILED ("under the rule's 120 mm" beside "72 mm"), 3 FAILED (the moved months
 * alone), 4 FAILED ("is 23.8 mol/m²/day less than the open sky gives"), 5 FAILED (no such field), 6 FAILED (no such sentence).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { cultivationSheet, monthThere } from '../../src/lib/core/sheet';
import { lightBeside } from '../../src/lib/core/beside';
import { habitatBrief } from '../../src/lib/ui/ref/brief';
import { ROUNDS } from '../../src/lib/changes/rounds';

const sp = (s: string | null | undefined) => (s ?? '').replace(/\u00a0/g, ' ');
const year = (rain: number[], mean: number[]) => rain.map((precipMm, i) => ({ precipMm, tmean: mean[i], tmin: mean[i] - 5, tmax: mean[i] + 5 }));
const COLD = [20, 20, 18, 14, 9, 6, 5, 6, 9, 13, 16, 19];
const DRY = [6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 12];
const row = (rain: number[], lat: number, readerLat: number | null, habitatCalendar: boolean) => cultivationSheet({ scientific: 'X y', months: year(rain, COLD), lat, readerLat, habitatCalendar }).rows.find((r) => r.k === 'Its year')!;

it('r412b 1: a low read in a cell part sea says so in the brief', () => {
  const d = JSON.parse(readFileSync('fixtures/dossiers/s/v3/k2735933.json', 'utf8'));
  const c = d.climate;
  const text = (landFraction: number | null) => sp(habitatBrief({ name: 'Copiapoa cinerea', months: c.months, annualRain: c.annualRain, extremes: c.extremes, landFraction }, 'metric')!.runs.map((r) => r.t).join(''));
  expect(text(0.4)).toMatch(/averaging [−\d.]+ °C \(reads warm\)/);
  expect(text(0.4)).toMatch(/The lowest was [−\d.]+ °C \(reads warm\)/);
  expect(text(null)).not.toMatch(/reads warm/);
});

it('r412b 2: 120 mm is said as what a rainy season is named from', () => {
  const r = row(DRY, -26, null, false);
  expect(sp(r.plain!.lead)).toContain('78 mm of rain in the median year, too little for a rainy season to be named (one is named from 120 mm a year)');
  expect(sp(r.s)).toContain('The rain rule names a rainy season only where the median year brings 120 mm or more, so it reads none here.');
  for (const t of [r.s, r.short, r.plain!.lead]) expect(sp(t)).not.toMatch(/under (?:the rule's )?120 mm/);
  for (const f of ['src/lib/ui/front/Exhibit.svelte', 'src/lib/ui/ref/HabitatLine.svelte', 'src/lib/core/season.ts']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/where the year brings under|under the rule's/);
});

describe('r412b 3: the habitat\'s month beside the reader\'s', () => {
  it('in the words', () => {
    expect(monthThere('January', 'July')).toBe('January (July there)');
    expect(monthThere('every month', 'every month')).toBe('every month');
  });
  it('in the season\'s row, only where moved', () => {
    const wet = [6, 7, 9, 20, 61, 90, 80, 60, 20, 10, 8, 5];
    expect(row(wet, -30, 51, true).short).toBe('Rain rule: a rainy season, November to February (May to August there).'.replace('a rainy season', row(wet, -30, 51, true).short!.match(/Rain rule: (.*?), Nov/)![1]));
    expect(row(wet, -30, null, true).short).not.toContain('there');
    expect(row(wet, -30, -34, true).short).not.toContain('there');
  });
});

it('r412b 4: light: both figures, the gap, and what is not known', () => {
  const at = (o: object) => sp(lightBeside({ flora: false, name: 'Windowsill', yours: { floorC: null, ppfd: 296, lightHours: 8 }, habitat: { darkest: 32.3 } as never, ...o })!.text);
  expect(at({})).toBe('Light at your windowsill comes to 8.5 mol/m²/day (296 µmol/m²/s held for 8 h). The open sky over its habitat gives 32.3 mol/m²/day in the darkest month. The two are 23.8 mol/m²/day apart. This comparison does not count shade; how shaded it stands in the wild is not known here. One reading can miss changes through the day.'); // round 432: the shade is not counted
  expect(at({ lamp: true })).toMatch(/how shaded it stands in the wild is not known here\.$/);
});

it('r412b 5: the check an old import needs is a link to Import', () => {
  const r = ROUNDS.find((x) => x.checkAt?.href === '/plants/import')!;
  expect(r.check).toContain('If you imported a spreadsheet before 24 December 2026');
  expect(ROUNDS.find((x) => x.n === 409)!.lines.join(' ')).toContain("each row's warnings stand on a line of their own under its heading");
});

it('r412b 6: who wrote what, in one place on each page', () => {
  for (const f of ['src/lib/ui/front/Below.svelte', 'src/routes/about/+page.svelte']) {
    const t = readFileSync(f, 'utf8');
    expect(t, f).toContain("plant descriptions quote named sources, and the site's own sentences are fixed wording around figures");
    // source-text: not code, the pages' own words
    expect(t, f).toMatch(/Claude, an AI[^<]{0,60}helped build th/);
  }
});
