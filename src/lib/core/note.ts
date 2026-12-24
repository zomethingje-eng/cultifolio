/**
 * Two condensations of the cultivation sheet, made by rule and not by a person:
 *
 *   generatedNote()  a short paragraph a grower could read in twenty seconds:
 *                    each row's own one-sentence `short`, in card order. The
 *                    sentence is written by the rule that writes the row, at
 *                    the same moment, so the note cannot contradict a card.
 *   careLine()       one line for a plant label: season, cold floor, light.
 *
 * Neither invents anything the sheet does not say; when the sheet has nothing
 * on a topic the sentence is left out rather than filled in. Months on both
 * come from the sheet's own `runs()`, so a label and a sheet agree.
 */
import { cultivationSheet, runs, forReader, coldFloor, type SheetInput } from './sheet';
import { sideUnknown } from './runs';
import { aLabel, type ArchGuess } from './arch';
import { temp, METRIC } from './units';

/** "Nov–Feb" style span for a label; wraps the year and lists a bimodal season as two runs. */
export const span3 = (ms: number[]) => runs(ms, 'short');

export interface Condensed {
  text: string;
  /** The same, line by line in a grower's words: the fact, then the rule and source it rests on (round fifty-eight). */
  items: Array<{ lead: string; rule: string }>;
  /** Rows the sentences came from, by key, in order. */
  from: string[];
  /** True when at least one sentence rests on this species' own habitat figures. */
  hab: boolean;
}

/** Which hemisphere the reader is in decides which months to print. Not known, they are the habitat's own, marked so (round 380). */
export interface NoteOpts {
  /** Latitude of the grower's place, when known; the months are shifted for the reader. */
  readerLat?: number | null;
}

export function generatedNote(input: SheetInput, o: NoteOpts = {}): Condensed | null {
  const { rows, arch, year } = cultivationSheet({ ...input, readerLat: o.readerLat ?? input.readerLat });
  if (!rows.length) return null;
  // The note IS the rows: each row's own one-sentence short, in card order, and nothing else. There is
  // no second rule here that could disagree with the card it summarises.
  const order = ['Its year', 'Rain', 'Light', 'Temperature', 'Humidity'];
  const picked = rows.filter((r) => r.short).sort((a, b) => (order.indexOf(a.k) === -1 ? 99 : order.indexOf(a.k)) - (order.indexOf(b.k) === -1 ? 99 : order.indexOf(b.k)));
  const s: string[] = [];
  const from: string[] = [];
  const items: Array<{ lead: string; rule: string }> = [];
  // Without a habitat climate the sentence says which kind of without: pending, not checked, or none derivable. Three different facts.
  const why = input.climateStatus === 'unchecked' ? "the habitat climate was not asked for (GBIF's records were not asked for this name)" : input.climateStatus === 'pending' ? 'the habitat climate is pending' : input.climateStatus === 'refused' ? 'the habitat climate was not checked (a source refused or did not answer)' : 'no habitat climate could be derived for this species';
  if (arch) s.push(`Grouped as ${aLabel(arch.arch.lab)}, ${arch.why}${year ? '.' : `; ${why}.`}`);
  if (arch) items.push({ lead: `${aLabel(arch.arch.lab)[0].toUpperCase()}${aLabel(arch.arch.lab).slice(1)}, by its ${arch.tier}.${year ? '' : ` ${why[0].toUpperCase()}${why.slice(1)}.`}`, rule: "growers' groups" });
  else if (!year) items.push({ lead: `${why[0].toUpperCase()}${why.slice(1)}.`, rule: 'the dossier' });
  for (const r of picked) {
    s.push(r.short!);
    from.push(r.k);
    items.push(r.plain ?? { lead: r.short!, rule: '' });
  }
  return { text: s.join(' '), items, from, hab: rows.some((r) => r.hab) };
}

/** One line for a label: the rain rule's season in the reader's hemisphere, the cold floor, the open-sky light. Empty when nothing is known. */
export function careLine(input: SheetInput, o: NoteOpts = {}): string {
  return careParts(input, o).join(' · ');
}

/**
 * The label's line as its clauses, each a whole figure with its source: a label too small for them all drops the last
 * ones whole rather than cutting one mid-figure ("open sky 30–…" was printed on Avery 5160: round eighty-one, review W6).
 */
export function careParts(input: SheetInput, o: NoteOpts = {}): string[] {
  // A climate that was not checked (the source refused when the page was built) is said so, never printed as the blank a
  // species with no climate gets: the label follows the same refusal rule as the pages (round fifteen, 5).
  if (input.climateStatus === 'refused') return ['climate not checked'];
  if (input.climateStatus === 'unchecked') return ['climate not asked']; // GBIF's records not asked (round eighty-five, S9: the glossary's word)
  if (input.climateStatus === 'pending') return ['climate pending']; // a build still to run is not a refusal (round fifty-two, 6)
  const { rows, year } = cultivationSheet(input);
  if (!rows.length) return [];
  const bits: string[] = [];
  if (year) {
    // Months the shift rule cannot move (a flat curve, or within 10° of the equator) are the habitat's own whichever side of
    // the equator the reader is on, and the label marks them, as the pages say "not shifted" (round fifteen, 15).
    // With no hemisphere said, months that could be moved are printed as the habitat's with its side: "(hab., S)" (round 380).
    const otherSide = o.readerLat == null || (o.readerLat < 0) !== year.south;
    const months = span3(forReader(year, o.readerLat)) + (sideUnknown(year, o.readerLat) ? ` (hab., ${year.south ? 'S' : 'N'})` : !year.shiftable && otherSide ? ' (hab.)' : '');
    if (year.none) bits.push('no season to read');
    else if (year.fog) bits.push(`cooler six months ${months}`);
    else if (year.spread) bits.push('rain spread, no short season');
    else if (year.flat) bits.push(`rain ${months}, flat T`);
    else if (year.grow === 'even') bits.push(`rain ${months}`);
    else bits.push(`${year.grow} rain ${months}`);
  }
  const m = input.months && input.months.length === 12 ? input.months : null;
  const fl = coldFloor(m, input.extremes ?? null, null, input.units ?? METRIC, input.extremesStatus);
  // The habitat night at one decimal, as the page prints it, named as what it is; "floor" alone reads as a thermostat setting.
  // No group's figure is printed: the care groups' indoor conventions were removed in round eighty-one (the owner's decision).
  if (fl) {
    // With the extremes source refused, the habitat figure is the CHELSA mean night, a warmer and different quantity: it is
    // not printed as the night on a label that cannot say so; the labels page counts these (round seventeen, 7).
    // Without a daily extremes series there is no night to print, whatever the reason: the mean night in its place is a
    // different, warmer figure, and a label stays in the pot for years (round seventeen, 7; round eighteen, 8; round
    // thirty-seven, R1-2; round thirty-eight, R1-2, which found `none` still printing the mean as the night).
    const nightUnchecked = !input.extremes;
    // Named as the pages name it, with its rate and source: "hab. night" read as a typical habitat night (round sixty-two;
    // visitor-words 4, outside review A3).
    if (fl.habitat != null && !nightUnchecked) bits.push(`floor ${temp(fl.habitat, input.units ?? METRIC, 1)} (1\u00a0in\u00a0100, NASA POWER)`); // non-breaking: the label's line never breaks inside "1 in 100" (the merge, round eighty-five; review-w W12)
  }
  const dlis = m ? m.map((x) => x.dli).filter((x): x is number => x != null) : [];
  // With its source, as the floor has its own (round sixty-two, second pass; the words review's 27, rule 1).
  if (dlis.length) bits.push(`open sky ${Math.round(Math.min(...dlis))}–${Math.round(Math.max(...dlis))} DLI (CHELSA)`);
  return bits;
}

export type { ArchGuess };
