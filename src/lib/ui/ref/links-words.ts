/**
 * The words and figures of the links agent's three species-page sections (round eighty-seven, stage 2): flowering by month
 * (`Flowering.svelte`), the other registers and the first publication (`Elsewhere.svelte`), a hybrid's parents
 * (`Parents.svelte`). Pure, so each rule is tested without a page.
 */
import type { Dossier, Flowering, Elsewhere, Parents, Cites } from '$dossier/schema';
import { notAskedWords, dayWords } from './source-words';
import { FEW_RECORDS, FEW_CELLS } from '$core/few-records';
import { lowNoteOf } from '$core/low-note';
import { isHigh } from '$core/rain-note';
import { MON3 } from '$core/months';
import { yearRain } from '$climate/year-rain';
import { floweringSearchUrl } from '$dossier/flowering-terms';
import { elsewhereLinks, type ElsewhereLink } from '$dossier/elsewhere-links';
import { bhlAsk } from '$dossier/bhl';
import type { PageId } from '$core/page-id';

/* ---------- Flowering ---------- */

export type FloweringView =
  | { state: 'not-asked'; why: string }
  | { state: 'not-checked'; why: string; read: string }
  | {
      state: 'read';
      /** January first: the month's three letters, its count, and its share of the busiest month (0 to 1). */
      months: Array<{ m: string; n: number; share: number }>;
      total: number;
      read: string;
      /** Under `FEW_RECORDS` observations: marked "from few records", shown as read (`$core/few-records`). */
      few: boolean;
      /** Where the habitat climate is read south of the equator: the strip keeps the calendar months, and says so. */
      south: boolean;
      href: string;
      /**
       * Whose count it is (round ninety-two): GBIF's download of iNaturalist's openly licensed observations (`gbif`, with
       * the day GBIF made it), or iNaturalist's API on the day read (`api`, round eighty-seven).
       */
      source: 'gbif' | 'api';
      made?: string;
      doi?: string;
      /** Round 243: the two sides of the equator counted apart, from a download that holds the side. Absent before it. */
      sides?: FloweringSides;
    };

/** One side of the equator's months (round 243), as the whole's are drawn. */
export interface FloweringSide { months: Array<{ m: string; n: number; share: number }>; total: number; few: boolean }

/**
 * Round 243 (the second review's flowering by hemisphere): the two sides, and which is drawn first: the reader's side
 * where the page knows the reader's latitude; else the habitat's, the side its typical spot is on, so the chart opens on
 * the season the page's climate describes (Hydrangea macrophylla, from Japan, has 153 observations south of the equator
 * and 125 north: by count alone a Japanese plant opened on Australia's season); else the side with more observations
 * (north on a tie). Each only where it holds observations. `why` says which. `unplaced`: observations with no latitude,
 * in the whole only.
 */
export interface FloweringSides { north: FloweringSide; south: FloweringSide; first: 'north' | 'south'; why: 'yours' | 'habitat' | 'range' | 'more'; /** Round 457: all that were placed were seen on the side where Kew gives no native region. */ outside?: boolean; unplaced: number }

/**
 * The sides as a page holds them (`north`, `south`), and the side to draw first for a reader at `readerLat` (null: not
 * known), on a page whose habitat climate is read on `habitat` (null: no climate).
 */
export function floweringSides(north: number[], south: number[], whole: number, readerLat: number | null | undefined, habitat: 'north' | 'south' | null = null, range: 'north' | 'south' | null = null): FloweringSides {
  const side = (months: number[]): FloweringSide => {
    const max = Math.max(...months);
    const total = months.reduce((a, n) => a + n, 0);
    return { months: months.map((n, i) => ({ m: MON3[i], n, share: max ? n / max : 0 })), total, few: total < FEW_RECORDS };
  };
  const n = side(north), s = side(south);
  const yours = readerLat == null ? null : readerLat < 0 ? 'south' : 'north';
  const holds = (x: 'north' | 'south' | null): x is 'north' | 'south' => !!x && (x === 'north' ? n : s).total > 0;
  // Each first only where it holds observations: an empty chart for a southern reader of a northern plant says nothing.
  const [first, why]: ['north' | 'south', FloweringSides['why']] = holds(yours) ? [yours, 'yours'] : holds(habitat) ? [habitat, 'habitat'] : holds(range) ? [range, 'range'] : [s.total > n.total ? 'south' : 'north', 'more'];
  return { north: n, south: s, first, why, ...(range && first !== range && (first === 'south' ? s : n).total > 0 && !holds(range) ? { outside: true } : {}), unplaced: whole - n.total - s.total };
}

/** The side's name, as the switch and the lines say it. */
export const sideName = (side: 'north' | 'south') => (side === 'north' ? 'North of the equator' : 'South of the equator');

/** Why the side drawn first is drawn first. */
export const sideWhy = (s: FloweringSides) =>
  `Shown first: ${sideName(s.first).toLowerCase()}, ${s.why === 'yours' ? 'your side' : s.why === 'habitat' ? "the typical spot's side" : s.why === 'range' ? 'the side of its native range' : 'where more were seen'}.`;

/** A page all of whose placed observations are on one side: said, with no switch. */
export const oneSideWords = (s: FloweringSides) => {
  const only = s.north.total ? 'north' : 'south', n = s[only].total;
  return `${n === 1 ? 'The one' : `All ${n.toLocaleString('en-GB')}`} with a latitude ${n === 1 ? 'was' : 'were'} seen ${only} of the equator.${s.outside ? ' Kew gives it no native region there.' : ''}`;
};

/** Whose months the strip shows, once the sides are counted apart (round 243). */
export const floweringSidesWords = (s: FloweringSides) =>
  `Calendar months, as each plant was observed, north and south of the equator counted apart; no month is moved${s.unplaced > 0 ? `. ${s.unplaced.toLocaleString('en-GB')} observation${s.unplaced === 1 ? '' : 's'} with no latitude ${s.unplaced === 1 ? 'is' : 'are'} in the total only` : ''}.`;

/**
 * Whether the habitat's typical spot lies south of the equator: the place the page's cold figures and days are read at, so the
 * side shown first is its side. Until round 426 a page with records on both sides took the side most of them come from
 * (`hemispheres.used`), and the strip opened on the other season than the spot's on 421 pages.
 */
export const habitatSouth = (c: Dossier['climate'] | null | undefined): boolean => c?.status === 'ok' && c.at.lat < 0;

/**
 * The side of the equator a plant's native range is wholly on, by the box of each region Kew gives it; null where it is on both, or a region
 * has no box (round 457; the reviewer's outside test of 31 December 2026: Kalanchoe blossfeldiana, of Madagascar, opened on the north).
 */
export function rangeSide(native: ReadonlyArray<{ box?: { s: number; n: number } | null }> | null | undefined): 'north' | 'south' | null {
  if (!native?.length || native.some((r) => !r.box)) return null;
  return native.every((r) => r.box!.s >= 0) ? 'north' : native.every((r) => r.box!.n <= 0) ? 'south' : null;
}

/** Words for "not asked" (round ninety-two): no key to count under, or not counted yet. */
export const FLOWERING_NO_KEY = 'this page has no GBIF key to count its observations under';
export const FLOWERING_NOT_YET = "this page has not been counted from GBIF's download yet";

/**
 * The strip: "not asked" until a fill counts the page (and why: no GBIF key, or not counted yet), "not checked" when
 * iNaturalist's API was asked and did not answer, else the twelve counts, the download's (round ninety-two) or the API's
 * (round eighty-seven, until the download's count replaces it). The months are the calendar's, as observed: never moved
 * to the reader's hemisphere, since an observation is dated where the plant was seen (the climate chart keeps the
 * habitat's months for the same reason).
 */
export function floweringView(d: { ids: { inat?: number; gbif?: number }; flowering?: Flowering; climate?: Dossier['climate']; occurrences?: { keys?: unknown[] }; distribution?: { native?: ReadonlyArray<{ box?: { s: number; n: number } | null }> } | null }, readerLat: number | null = null): FloweringView {
  const f = d.flowering;
  const counted = (months: number[]) => {
    const max = Math.max(...months);
    return { months: months.map((n, i) => ({ m: MON3[i], n, share: max ? n / max : 0 })), total: months.reduce((a, n) => a + n, 0) };
  };
  if (f && 'source' in f) {
    const c = counted(f.months);
    const habitat = d.climate?.status === 'ok' ? (habitatSouth(d.climate) ? 'south' : 'north') : null;
    const sides = f.north && f.south ? floweringSides(f.north, f.south, c.total, readerLat, habitat, rangeSide(d.distribution?.native)) : undefined;
    return { state: 'read', ...c, read: f.read, few: c.total < FEW_RECORDS, south: habitatSouth(d.climate), href: `https://doi.org/${f.doi}`, source: 'gbif', made: f.made, doi: f.doi, ...(sides ? { sides } : {}) };
  }
  const hasKey = typeof d.ids.gbif === 'number' || !!d.occurrences?.keys?.length;
  if (!f || f.taxon !== d.ids.inat) return { state: 'not-asked', why: hasKey ? FLOWERING_NOT_YET : FLOWERING_NO_KEY };
  if (!f.months) return { state: 'not-checked', why: f.unanswered ?? 'iNaturalist did not answer', read: f.read };
  const c = counted(f.months);
  return { state: 'read', ...c, read: f.read, few: c.total < FEW_RECORDS, south: habitatSouth(d.climate), href: floweringSearchUrl(f.taxon), source: 'api' };
}

/** The strip's caption, its source and day: the download's citation as GBIF gives it, or the API and the day read. */
export const floweringCaption = (v: { source: 'gbif' | 'api'; read: string; made?: string }) =>
  v.source === 'gbif'
    ? `Flowering observations not marked cultivated on iNaturalist, as iNaturalist shares them with GBIF: GBIF.org (${v.made}) GBIF Occurrence Download`
    : `Flowering observations not marked cultivated, iNaturalist, read ${v.read}`;

/** What the counted observations are, after the link. */
export const floweringWhat = (source: 'gbif' | 'api') =>
  source === 'gbif' ? "research grade, openly licensed (CC0, CC BY or CC BY-NC), counted under the page's GBIF keys." : 'research grade, not captive.';

/** Twelve months of nothing, said with its source (rule 2: never "does not flower"). */
/** Round 182 (the review hand-off's 68.19): the empty state leads with what it is, a count of none, and its source. */
export const floweringZero = (source: 'gbif' | 'api') =>
  source === 'gbif'
    ? "No flowering observation counted (iNaturalist research grade, via GBIF): not one of iNaturalist's research-grade observations of a wild plant under this page's GBIF keys is annotated flowering, in GBIF's download."
    : "No flowering observation counted (iNaturalist research grade): not one of iNaturalist's research-grade observations of a wild plant is annotated flowering.";

/** Whose months the strip shows. */
export const floweringMonthsWords = (south: boolean) =>
  `Calendar months, as each plant was observed; not moved to your hemisphere${south ? '. The habitat lies south of the equator, where these months fall in the other season' : ''}.`;

/** The few-records mark, as the climate's says it: the count and the line. */
export const floweringFew = (total: number) => `From few records: ${total} observation${total === 1 ? '' : 's'}; under ${FEW_RECORDS} a page names the months in a sentence and draws no chart.`;

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/**
 * Under `FEW_RECORDS` observations, the months in a sentence in place of the chart (round 106; the first hand-off's round
 * 4): "2 flowering records: September and December", each month's count beside it where any month has more than one
 * ("5 flowering records: March (3) and April (2)"). Twelve bars over two observations drew a shape the counts do not hold.
 */
export function floweringFewLine(months: Array<{ n: number }>): string {
  const on = months.map((m, i) => ({ n: m.n, name: MONTH_NAMES[i] })).filter((m) => m.n > 0);
  const total = on.reduce((a, m) => a + m.n, 0);
  const many = on.some((m) => m.n > 1);
  const names = on.map((m) => (many ? `${m.name} (${m.n})` : m.name));
  const list = names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  return `${total} flowering record${total === 1 ? '' : 's'}: ${list}`;
}

/* ---------- Elsewhere and the first publication ---------- */

export type ElsewhereView = {
  links: ElsewhereLink[];
  /** What the line says of Wikidata: read (the item and day), not checked, or not asked (and why). */
  wikidata: { state: 'read'; item: string; read: string } | { state: 'not-checked'; item: string; read: string; why: string } | { state: 'not-asked'; why: string };
  /** `byIpni` (round ninety): BHL's page was found in the title IPNI links the name's publication to, BHL's title id. */
  /** `asked` (round 332): the day BHL's resolver was last asked for this citation ("30 November 2026"), where it was asked for
   *  the citation as it stands; with no `bhl`, BHL was asked and gave no one page. */
  published: null | { text: string; file?: string; bhl?: string; byIpni?: number; asked?: string };
};

/** Kew's citation as Kew writes it: the place, its volume and page as given, and the year. */
export const citationText = (p: NonNullable<Elsewhere['published']>) => `${p.place.trim()}${p.volPage ? (/^[\s:,]/.test(p.volPage) ? p.volPage : ` ${p.volPage}`) : ''}${p.year ? ` ${p.year.trim()}` : ''}`.replace(/\s+/g, ' ').trim();

/** Species+'s link in Elsewhere, Wikidata's P2040: the CITES species database. */
const SPECIES_PLUS = 'P2040';

/** IUCN's link in Elsewhere, Wikidata's P627: left out where the record's Red List line links the assessment (round 276). */
const IUCN = 'P627';

export function elsewhereView(d: { ids: { wikidata?: string }; links: Record<string, string>; elsewhere?: Elsewhere; cites?: Cites | null }, o: { redListLinked?: boolean } = {}): ElsewhereView {
  const w = d.elsewhere?.wikidata;
  const item = d.ids.wikidata;
  const wikidata: ElsewhereView['wikidata'] = !item
    ? { state: 'not-asked', why: 'this page has no Wikidata item' }
    : !w || w.item !== item
      ? { state: 'not-asked', why: `Wikidata's item ${item} has not been read for them yet` }
      : w.unanswered
        ? { state: 'not-checked', item, read: w.read, why: w.unanswered }
        : { state: 'read', item, read: w.read };
  // Species+ "(CITES)" is left out while the CITES line says "not asked" (the review of stage 2's pages, 7): beside a table
  // never read, a link named for CITES read as a listing. The same signal as the CITES line's own (`notAskedWords`: no
  // CITES field, or one the build skipped); IUCN's link stays, as the risk line does not name it.
  const citesUnchecked = notAskedWords(d.cites) !== null;
  const links = wikidata.state === 'read' ? elsewhereLinks(w, d.links).filter((l) => !(citesUnchecked && l.p === SPECIES_PLUS) && !(o.redListLinked && l.p === IUCN)) : [];
  const p = d.elsewhere?.published;
  // BHL's page only where BHL answered one page for exactly this citation (`bhl.ts`); a citation changed since is not linked.
  const bhl = p?.bhl?.page != null && !('not' in bhlAsk(p)) ? `https://www.biodiversitylibrary.org/page/${p.bhl.page}` : undefined;
  const byIpni = bhl && p?.bhl?.ipni?.title != null && p.bhl.ipni.none == null ? p.bhl.ipni.title : undefined;
  // Round 332: the day BHL was asked. With a page, the day that page was given; with none, the later of the two asks (the
  // second, in the title IPNI links, is made after the first). Not for a citation changed since it was asked (`bhlAsk`).
  const askedIso = p?.bhl && !('not' in bhlAsk(p)) ? (bhl ? p.bhl.read : [p.bhl.read, p.bhl.ipni?.read ?? ''].sort().pop()!) : undefined;
  const asked = askedIso ? dayWords(askedIso) : undefined;
  return { links, wikidata, published: p ? { text: citationText(p), ...(p.file ? { file: p.file } : {}), ...(bhl ? { bhl } : {}), ...(byIpni != null ? { byIpni } : {}), ...(asked ? { asked } : {}) } : null };
}

/* ---------- A hybrid's parents ---------- */

/** One parent's habitat figures, each with its source, read from the parent's own dossier at render. */
export type ParentFigures = {
  /** The coldest month's mean nightly low and the warmest month's mean daily high, °C (CHELSA's normals). */
  coldLow: number | null;
  warmHigh: number | null;
  /** The year's rain, mm, and whether it is the median of the cells' totals or the monthly medians added. */
  rainMm: number | null;
  rainCells: boolean;
  /** Round 414: stations show that rain far too high. */
  rainHigh?: true;
  /** The lowest night in the daily series, °C, over `years` (NASA POWER), where the page shows one. */
  recordLow: number | null;
  years: number | null;
  /** Round 398: what that low carries away from its own page (`lowNoteOf`); empty where nothing. */
  lowNote?: string;
  /** The sources as the parent's page names them, and the day its climate was derived. */
  normals: string | null;
  extremes: string | null;
  day: string | null;
  /** Read from few records (`$core/few-records`): marked as the parent's own page marks it. */
  few: boolean;
  /** Why there are no figures: the parent's page has no habitat climate (its words). */
  none?: string;
};
export type ParentPage = { key: PageId; slug: string; name: string; figures: ParentFigures };

const DAY = /\d{4}-\d{2}-\d{2}/;

/** A source's short name and years: "CHELSA V2.1 1981–2010", "NASA POWER (MERRA-2) daily 1981–2024". */
const shortSource = (s: string | undefined) => (s ? s.split(/ climatology|, cell /)[0].trim() : null);

/** What the Parents section reads of a parent's dossier (the server reads the dossier; this keeps only these figures). */
export function parentPage(d: Pick<Dossier, 'key' | 'slug' | 'name' | 'climate' | 'upstream'>): ParentPage {
  const c = d.climate;
  const base = { key: d.key, slug: d.slug, name: d.name.scientific };
  if (c.status !== 'ok') return { ...base, figures: { coldLow: null, warmHigh: null, rainMm: null, rainCells: false, recordLow: null, years: null, normals: null, extremes: null, day: null, few: false, none: c.status === 'pending' ? 'its habitat climate is not read yet' : 'its page has no habitat climate' } };
  const yr = yearRain(c.months, c.annualRain);
  return {
    ...base,
    figures: {
      coldLow: Math.min(...c.months.map((m) => m.tmin)),
      warmHigh: Math.max(...c.months.map((m) => m.tmax)),
      rainMm: yr.mm,
      rainCells: yr.cells,
      ...(isHigh(c) ? { rainHigh: true as const } : {}),
      recordLow: c.extremes ? c.extremes.minAbs : null,
      years: c.extremes ? c.extremes.years : null,
      ...(c.extremes && lowNoteOf(c) ? { lowNote: lowNoteOf(c) } : {}),
      normals: shortSource(c.src.normals),
      extremes: c.extremes ? shortSource(c.src.extremes) : null,
      day: DAY.exec(d.upstream?.climate?.at ?? '')?.[0] ?? null,
      few: c.records < FEW_RECORDS || c.cells < FEW_CELLS
    }
  };
}

/** The pages the section needs read: each parent linked to a page here, once, in Kew's order. */
export const parentKeys = (p: Parents | null | undefined): PageId[] => [...new Set((p?.of ?? []).flatMap((x) => (x.page ? [x.page] : [])))];

/** One parent's line: its name, its page (where read), and why it has none. */
export type ParentRow = { name: string; page: ParentPage | null; why: string | null };

export function parentRows(p: Parents, pages: Readonly<Record<string, ParentPage | null | undefined>>): ParentRow[] {
  return p.of.map((x) => {
    const page = x.page ? pages[x.page] ?? null : null;
    const why = x.page ? (page ? null : 'not checked: its page could not be read just now') : x.why ?? (x.entry ? `Kew's entry ${x.entry} has no page in this reference` : 'not matched');
    return { name: x.name, page, why };
  });
}
