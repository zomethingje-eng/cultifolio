// Round 265 (UX-3's round 109, item 4): the one line under a closed section's heading on a phone. Each is made by a fixed
// rule from what the section already holds, with the section's own words where a value is missing (rule 2), and never
// from a field a tile, the six figures or a chip on the same page shows (`READS` lists the fields each rule reads; a
// unit test checks none is one of those). Never cut: a long line wraps.

export type LineInput = {
  /** Round 269 (UX-5 4.2): the opening sentence of the Wikipedia quotation "What it is" holds, as quoted there. */
  quote: string | null;
  /** Round 269: Kew's description, its life form and climate in Kew's own words, where there is no quotation. */
  kew: { lifeform?: string | null; climate?: string | null } | null;
  family: string | null;
  native: string[];
  /** Kew's words where it lists the plant only as a cultigen (' (as a cultigen)'), else empty (round 86, D1). */
  asCultigen: string;
  /** The record low, its year where the yearly lows name it, and the frost in the section's own words (frostWording). */
  record: { lowC: number; year: number | null; frost: string | null; /** Round 395, 404: what the low carries, "from 3 records", "reads warm" or both (`lowNoteOf`). */ from?: string } | null;
  seasonLead: string | null;
  site: string | null;
  photos: number;
  near: number;
  genus: string;
  siblings: number;
  otherNames: number;
  registers: number;
  works: number;
  firstDecade: number | null;
};

/** The fields each section's rule reads (the hand-off's "by construction"). */
export const READS = {
  what: ['quote', 'kew', 'family', 'native', 'asCultigen'],
  cold: ['record'],
  year: ['seasonLead'],
  wild: ['native', 'asCultigen'],
  growing: ['site'],
  photos: ['photos'],
  related: ['near', 'genus', 'siblings'],
  registers: ['otherNames', 'registers'],
  literature: ['works', 'firstDecade']
} as const;

/**
 * Where the species page reads each field, as the expression in its `lines` (a unit test checks the page's source holds
 * each, and that none is what a tile's face or a chip shows at a phone's width: `FACES`, `CHIPS`).
 */
export const SOURCES: Record<keyof LineInput, string> = {
  quote: 'excerpt?.text',
  kew: 'd.distribution.kew',
  family: 'd.name.family',
  native: 'd.distribution.native',
  asCultigen: 'asCultigen',
  record: 'd.climate.extremes.minAbs',
  seasonLead: 'seasonRow?.plain?.closed',
  site: 'site.current',
  photos: 'photos.length',
  near: 'data.near.length',
  genus: 'genusName',
  siblings: 'data.siblingCount',
  otherNames: 'synonyms.length',
  registers: 'd.links',
  works: 'd.literatureCounts?.total',
  firstDecade: 'd.literatureCounts?.decades'
};
/** What the six tiles' faces show at a phone's width (HabitatLine's `face`; the lines under them are drawn from 641 px). */
export const FACES = ['extremes.minP01', 'mean of extremes.lows', 'months.tmin', 'months.tmax', 'annualRain', 'months.precipMm', 'months.dli', 'months.rh', 'elevation', 'elevationRange'];
/** What a chip shows (the page's chipList). */
export const CHIPS = ['d.koppen.cls', 'd.hardiness.usda', 'd.cites.appendix'];

const n = (k: number) => k.toLocaleString('en-GB');

/** "Angola and Namibia"; "28 regions" where there are more than two (round 457: the first two of Kew's order by code read as the chief ones). */
export function nativeShort(native: string[]): string | null {
  if (!native.length) return null;
  if (native.length <= 2) return native.join(' and ');
  return `${native.length.toLocaleString('en-GB')} regions`;
}

/** Kew's life form and climate, each quoted, where Kew gives them. */
const kewWords = (k: LineInput['kew']): string | null => [k?.lifeform, k?.climate].map((t) => t?.trim()).filter(Boolean).map((t) => `“${t}”`).join(' · ') || null;

export function closedLines(i: LineInput, temp: (c: number) => string) {
  const places = nativeShort(i.native);
  return {
    // Round 269 (UX-5 4.2): the quotation's opening with its source after it; else Kew's description in Kew's words; else
    // the family and where it is native, as before.
    what: i.quote
      ? `“${i.quote}” Wikipedia`
      : kewWords(i.kew)
        ? `${kewWords(i.kew)}, Kew's description`
        : [i.family, places ? `native to ${places}${i.asCultigen}` : 'native range not recorded by Kew'].filter(Boolean).join(' · ') || null,
    cold: i.record ? [`Record low ${temp(i.record.lowC)}${i.record.year != null ? ` in ${i.record.year}` : ''}${i.record.from ? `, ${i.record.from}` : ''}`, i.record.frost].filter(Boolean).join(' · ') : null,
    year: i.seasonLead,
    wild: places ? `Native to ${places}${i.asCultigen}` : 'Native range not recorded by Kew',
    growing: i.site ? `Compared with ${i.site}` : 'No location set yet', // round 269: UX-5 7.2's name for where the grower is ("your location", no longer "site"); r74 keeps "place" for none of it
    photos: i.photos ? `${n(i.photos)} photograph${i.photos === 1 ? '' : 's'}, each with its credit` : null,
    related: i.near
      ? `${n(i.near)} species with a similar habitat climate`
      : i.siblings
        ? `${n(i.siblings)} other ${i.genus} in the reference`
        : null,
    registers: [i.otherNames ? `${n(i.otherNames)} other name${i.otherNames === 1 ? '' : 's'}` : 'no other name', `${n(i.registers)} register${i.registers === 1 ? '' : 's'}`].join(' · '),
    literature: i.works ? `${n(i.works)} work${i.works === 1 ? '' : 's'}${i.firstDecade != null ? ` since the ${i.firstDecade}s` : ''}` : null
  };
}

/**
 * Round 270 (UX-5 4.3): the desktop's section index, each row's one fact at its right ("record 2.1 °C", "110 works"), by
 * the same input as the closed lines and from the same fields (`READS`), shorter. None where the section holds no such
 * figure: the row is its name alone.
 */
export function indexFacts(i: LineInput, temp: (c: number) => string) {
  const n = (x: number) => x.toLocaleString('en-GB');
  return {
    what: i.family,
    cold: i.record ? `record ${temp(i.record.lowC)}${i.record.from ? `${i.record.from.startsWith('from') ? '' : ','} ${i.record.from}` : ''}` : null,
    year: null,
    wild: i.native.length === 1 ? i.native[0] : i.native.length > 1 ? `${n(i.native.length)} regions` : null,
    growing: i.site ? 'compared' : null,
    photos: i.photos ? n(i.photos) : null,
    related: i.near ? `${n(i.near)} similar` : i.siblings ? `${n(i.siblings)} in the genus` : null,
    registers: i.registers ? `${n(i.registers)} register${i.registers === 1 ? '' : 's'}` : null,
    literature: i.works ? `${n(i.works)} work${i.works === 1 ? '' : 's'}` : null
  } as Record<keyof typeof READS, string | null>;
}
