/**
 * Round 358 (stage 1 of the first-visit rework): where a figure on the species page comes from, step by step, as the sheet
 * under each of the six says it, and the "How we know" line over them. Every count is the page's own record.
 *
 * 1. the published records with a position the page read (GBIF), and how many GBIF holds where the page kept that;
 * 2. those kept, and why; then every record left out, by its reason, adding up to those read (`leftOut`, null where they
 *    cannot be made to: a page built before round 356 kept no such counts, and says so);
 * 3. the place or places the figure is read at; 4. the source and its years.
 *
 * A figure read across the range has every cell in step 3; the cold figure one typical spot. No sentence says what the
 * plant needs or stands.
 */
import type { Dossier } from '$dossier/schema';
import type { Chosen } from '$climate/kept-spot';

export type Funnel = { read: number; living: number; introduced: number; notes?: number; gardens: number; defaults: number; outside: number; inRange: number };
export interface SourceIn {
  occurrences: Pick<Dossier['occurrences'], 'nOpenInRange' | 'nRestrictedInRange' | 'nVague' | 'funnel' | 'sample' | 'rangeTested' | 'keys' | 'part' | 'cut'>;
  climate: { records: number; cells: number; coarse?: { km: number } | null; /** The cells the map of heights reads on land. */ elevationRange?: { cells: number } | null; hemispheres?: unknown; place?: string | null; /** Round 376: `climate.readInPart`. */ inPart?: boolean; /** When the typical spot was chosen (round 372, `chosenOf`). */ chosen?: Chosen | null; /** The other places as close to the middle (round 373, `alikeOf`). */ alike?: number; /** The page holds what they read, said on the sheet in its place (round 374). */ spanned?: boolean };
  /** Kew gives a native range the records were tested by, and the plant is no cultigen. */
  wild: boolean;
  /** Round 436: the page says some of them may be of planted ones: tested against the range as any, and counted as spots. */
  planted?: boolean;
  /** Round 442: the page's range note, of the spot the cold is read at or of a share of the records alone. */
  outside?: 'spot' | 'records';
}
const n = (x: number) => x.toLocaleString('en-GB');
const plural = (x: number, one: string, many = `${one}s`) => `${n(x)} ${x === 1 ? one : many}`;

export type Left = { k: string; n: number; words: string };
/** Every record read and not kept, by its reason; null where the page holds no counts, or they do not add up. */
export function leftOut(s: SourceIn): Left[] | null {
  const f = s.occurrences.funnel, o = s.occurrences, c = s.climate;
  if (!f) return null;
  const spots = o.nOpenInRange + o.nRestrictedInRange;
  const merged = f.inRange - spots;
  const rough = c.coarse ? 0 : (o.nVague ?? 0);
  // Round 445: under a climate of roughly placed spots, those placed closely were too few for one; they were counted as placed too roughly.
  const close = c.coarse && o.nVague != null ? spots - o.nVague : 0;
  const unread = spots - rough - close - c.records;
  const km = c.coarse?.km ?? 10;
  const no = c.coarse ? `placed more roughly than ${km}\u00a0km, or in an area with no land to read` : c.hemispheres ? 'in grid cells not read: no land there, or the other side of the equator' : 'in grid cells with no land to read';
  const all: Left[] = [
    { k: 'living', n: f.living, words: 'marked as living in a collection' },
    { k: 'introduced', n: f.introduced, words: 'marked introduced or managed' },
    { k: 'notes', n: f.notes ?? 0, words: 'planted or tended, by their own notes' },
    { k: 'gardens', n: f.gardens, words: 'near a garden, herbarium or zoo' },
    { k: 'defaults', n: f.defaults, words: "at a dataset's default point" },
    { k: 'outside', n: f.outside, words: 'outside the native range' },
    { k: 'merged', n: merged, words: 'at the same spot as another' },
    { k: 'rough', n: rough, words: `placed more roughly than ${km}\u00a0km` },
    { k: 'close', n: close, words: 'placed to within 10\u00a0km, too few for a climate' },
    { k: 'unread', n: unread, words: no }
  ];
  if (all.some((x) => x.n < 0) || all.reduce((t, x) => t + x.n, 0) + c.records !== f.read) return null;
  return all.filter((x) => x.n > 0);
}

/** How many records GBIF holds, where one key's sample tells it whole; null where the page did not keep it. */
export function gbifTotal(o: SourceIn['occurrences']): number | null {
  // Round 382: one in forty of them is no total of GBIF's.
  const k = o.part === 'sample' ? undefined : o.sample?.keys;
  return k?.length === 1 && !o.keys?.length ? k[0].n : null;
}

/** Round 382: the notes file was not read over the two downloads of the most recorded species (the reviewer's replies 96 and 98). */
const notesNotRead = (s: SourceIn) => s.occurrences.keys?.some((k) => k.doi) ? 'Not all were checked for notes that say it was planted.' : 'Not checked for notes that say it was planted.';

export type Step = { t: string; s: string };
/** Steps 1 and 2: the records, the same under each of the six. */
export function recordSteps(s: SourceIn): { steps: Step[]; left: string } {
  const f = s.occurrences.funnel, all = gbifTotal(s.occurrences), c = s.climate, km = c.coarse?.km ?? 10, part = s.occurrences.part;
  const at = part === 'native' ? ' with a position in its native countries' : ' with a position';
  const cut = s.occurrences.cut, drew = f && cut;
  const one = drew && part === 'all'
    ? `${plural(cut.held, 'published record')} of it${at}, ${n(cut.inside)} inside its native range, ${n(f.read)} read`
    : drew
    ? `${plural(cut.held, 'published record')} of it${at}, ${n(cut.inside)} of them inside its native range; ${n(f.read)} read`
    : f
    ? all != null && all > f.read ? `${n(all)} published records of it${at}; ${n(f.read)} read` : `${plural(f.read, 'published record')} of it${at} read`
    : all != null ? `${n(all)} published records of it${at}; at most ${n(s.occurrences.sample!.cap)} read` : 'Published records of it with a position';
  const steps: Step[] = [
    { t: one, s: part === 'native' ? 'GBIF, asked for its records in the native countries only' : all != null || part === 'all' ? 'GBIF' : f ? "GBIF. GBIF's total is not on this page" : "GBIF. Its total was not kept when this page was built" },
    { t: `${n(c.records)} kept`, s: `${s.wild ? "Inside its native range (Kew's World Checklist), placed " : 'Placed '}to within ${km}\u00a0km${part ? `. ${noStop(notesNotRead(s))}` : ', and not noted as planted'}` }
  ];
  const left = leftOut(s);
  return { steps, left: left ? (left.length ? `Left out: ${left.map((x) => `${n(x.n)} ${x.words}`).join('; ')}.` : 'None was left out.') : 'The full count of what was left out, and why, was not kept when this page was built. The record has the counts that were.' };
}

/** Round 376 (the reviewer's reply 91, 2): said in place of `spotWhy` where the sample is no fair one (`$dossier/read-in-part`). */
export const IN_PART = 'This plant has too many records at GBIF to read them all, and some regions were read far more than others. Its climate is being read again.';

/** Round 382, the reviewer's words (reply 96): said under the six where the page was read from one in forty of GBIF's records. */
export const ONE_IN_FORTY = "GBIF holds more records of this plant than are read here. One in forty was taken, by GBIF's own record number and not by place. Regions where few plants are recorded may count for less than they should.";

/** Round 372, the reviewer's words (reply 83): why this place, and that the page keeps it. Round 395: "of the recorded places read here" on every page, as a sampled page said since round 382: no page reads all the places a plant grows. */
export const spotWhy = () => `Its coldest month is close to the middle of the recorded places read here. The page keeps this place while it still fits, so the figures do not jump when a few records are added.`;
const dayWords = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
/** The day it was chosen and the records then, or how far back it is known to have been read. */
export const chosenWords = (c: Chosen) => c.first ? `This page has read it since ${dayWords(c.on)} or earlier; it then rested on ${plural(c.records, 'record')}.` : `Chosen on ${dayWords(c.on)}, on ${plural(c.records, 'record')}${c.kept ? ', and kept since' : ''}.`;
/** Round 373 (the reviewer's reply 84): the places as close to the middle as the one shown, and that they can read otherwise. */
export const alikeWords = (k: number) => k < 1 ? '' : `${plural(k, 'other place is', 'other places are')} as close to the middle. Unless ${k === 1 ? 'it shares' : 'they share'} its weather cell, ${k === 1 ? 'its' : 'their'} coldest nights can differ from this one by several degrees.`;

/** A step's own line ends without its full stop: the sheet puts one after each (`HabitatLine`). */
const noStop = (x: string) => x.replace(/\.$/, '');

export type Figure = 'cold' | 'heat' | 'rain' | 'light' | 'air' | 'ground';
/** Steps 3 and 4: the places, and the source. `spot`: the cold figure is NASA POWER's, at the typical spot. */
export function placeSteps(k: Figure, s: SourceIn, o: { spot: { from: number; to: number; corrected: boolean } | null; cellGround?: boolean }): Step[] {
  const c = s.climate;
  if (k === 'cold' && o.spot) return [
    { t: `One typical spot${c.place ? `: ${c.place}` : ''}`, s: noStop([c.inPart ? IN_PART : spotWhy(), c.spanned || c.inPart ? '' : alikeWords(c.alike ?? 0), c.chosen ? chosenWords(c.chosen) : ''].filter(Boolean).join(' ')) },
    { t: `Every night there, ${o.spot.from} to ${o.spot.to}`, s: `NASA POWER, a weather model, not a station${o.spot.corrected ? ", corrected for the spot's height" : ''}` }
  ];
  if (k === 'ground' && o.cellGround) return [{ t: `One typical spot${c.place ? `: ${c.place}` : ''}`, s: noStop(c.inPart ? IN_PART : spotWhy()) }, { t: 'Its height above sea level', s: 'ETOPO 2022, a map of heights' }];
  const at: Step = { t: c.coarse ? plural(c.cells, 'area') : `${plural(c.cells, 'grid cell')} of about 5\u00a0km`, s: c.coarse ? 'Each kept record read as an area, since it is placed only roughly' : 'Each cell holding a kept record is read once' };
  if (k === 'ground') {
    // Round 364 (the reviewer's reply 77, 3): a cell the map of heights reads as sea, kept because a native region's own
    // land lies in it (`readCell`, provider.ts: an island narrower than the map's pixels), has no height.
    const have = c.elevationRange?.cells ?? c.cells, none = c.cells - have;
    return [at, none > 0
      ? { t: `The height of those with one, and their median`, s: `ETOPO 2022, a map of heights. ${n(have)} of the ${n(c.cells)} have a height on land; the map reads the other${none === 1 ? '' : ` ${n(none)}`} as sea` }
      : { t: 'The height of each, and their median', s: 'ETOPO 2022, a map of heights' }];
  }
  const what = { cold: "Each cell's average nightly low, month by month", heat: "Each cell's average daily high, month by month", rain: "Each cell's rain in an average year", light: "Each cell's average daily light, month by month", air: "Each cell's average humidity, month by month" }[k];
  return [at, { t: `${c.coarse ? what.replace('cell', 'area') : what}, and the median across them`, s: 'CHELSA V2.1, 1981–2010, a climate map, not a station' }];
}

/**
 * Round 445 (the reviewer): which of the spots in range the climate rests on, and each reason the others are left out: placed
 * more roughly than 10 km (or with no accuracy given), in a cell with no land, or across the equator. The page's record
 * counts the last two together. A climate read from roughly placed spots is made only where too few are placed closer.
 * Round 446: the line under the map of the spots says it in the same words (it gave 10 km as the only reason on 13,463 pages).
 */
export function restsOn(s: { climate: Pick<SourceIn['climate'], 'records' | 'coarse' | 'hemispheres'>; occurrences: Pick<SourceIn['occurrences'], 'nVague'> }, all: number): string {
  const c = s.climate, k = n(c.records), rough = s.occurrences.nVague;
  if (c.coarse) return `the climate rests on the ${k} placed only to within ${c.coarse.km}\u00a0km, as too few are placed closer`;
  if (rough == null) return `the climate rests on ${k} of them`; // the page kept no count of the reason
  if (all - rough === c.records) return `the climate rests on the ${k} placed to within 10\u00a0km`;
  const but = c.hemispheres ? 'any across the equator or in cells with no land' : 'any in cells with no land';
  return rough ? `the climate rests on ${k}: those placed to within 10\u00a0km, but for ${but}` : `the climate rests on ${k}: all but ${but}`;
}

/** "How we know", over the six: the records kept, and the nights behind the cold figure where the page has yearly lows. */
export function howWeKnow(s: SourceIn, years: number | null): string {
  const c = s.climate;
  // Round 395: both counts where fewer than half of the records in range are kept; "of nights" gives it the room.
  const all = s.occurrences.nOpenInRange + s.occurrences.nRestrictedInRange, few = !s.occurrences.part && c.records < all / 2;
  const recs = plural(few ? all : c.records, s.wild && !s.planted ? 'wild spot' : 'spot');
  // Rounds 442 and 445 (the reviewer): "62 of the 188 wild spots in Kew's native range" read as if 126 were outside it. All 188
  // are in range, and the line says why the climate rests on 62 of them (`restsOn`). On a page with the range note the areas
  // are Kew's mapped ones, its words being narrower, and the line says where the cold is read.
  const area = s.outside ? "Kew's mapped native areas" : "Kew's native range";
  return `${recs}${s.wild ? `${few ? ' in' : ', inside'} ${area}` : ''}${few ? `; ${restsOn(s, all)}` : c.coarse ? `, placed only to within ${c.coarse.km}\u00a0km` : ''}.${s.occurrences.part ? ` ${notesNotRead(s)}` : ''}${years ? ` Cold from ${years} years${few ? '' : ' of nights'}${s.outside === 'spot' ? " at one spot outside Kew's words for the range." : ' at one place.'}` : ''}${c.inPart ? ` ${IN_PART}` : s.occurrences.part === 'sample' ? ` ${ONE_IN_FORTY}` : ''}`;
}
