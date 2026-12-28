/**
 * A habitat climate read from few records (round eighty-two; the owner's decision on the independent review's 40 and
 * the audit's 5): marked, never hidden. A page whose climate rests on fewer than `FEW_RECORDS` records, or on fewer
 * than `FEW_CELLS` grid cells, says "from few records" on its at-a-glance figures and in its climate section, with the
 * two counts; every figure stays as it was.
 *
 * Round 428 (the reviewer's replies 132 and 133): what is counted is spots, one a coordinate to three decimals (about 100 m),
 * however many records stand there, so the words say "wild spots"; no count changed. The field is still `climate.records`.
 *
 * Round 395 (the owner's D229) amends it for the zone alone: under `FEW_RECORDS` records a page gives no USDA zone and no
 * RHS band, and where the zone stood it says "3 wild spots: too few for a zone" (`tooFewWords`). The temperatures all stay,
 * and a low printed without the count in sight carries it: "from 3 wild spots" (`fromRecords`). The number is here alone.
 *
 * The line, measured on the live corpus a27e34d376199544 (round eighty-two, agent U): the reviewers' copies of 504 live
 * dossiers with a climate (docs/review-81's walk, /tmp/claude-0/rev81r/D-s and B-s), weighted by the live index's own
 * count of open in-range records over its 37,788 pages with a climate (the index's `open` matched each sampled
 * dossier's `nOpenInRange`, 504 of 504). Pages each candidate marks, of 37,788:
 *
 *   fewer than 5 records     about 1,290      fewer than 5 cells     about 1,500
 *   fewer than 10 records    about 3,890      fewer than 10 cells    about 4,810
 *   fewer than 12 records    about 4,820      12 records or 5 cells  about 4,880
 *   fewer than 20 records    about 6,830      20 records or 10 cells about 7,030
 *
 * At the merge (M), the same line on the larger sample, the 5,825 climate pages of both reviewers' copies, read from each
 * dossier's own `climate.records` and `climate.cells` (the index's `open`, which U weighted by, is the open in-range records,
 * not the climate's own count: they agree on 115 of the 5,825) and weighted by the live index's `open` in powers of two:
 * fewer than 12 records about 4,330, fewer than 5 cells about 1,940, 12 records or 5 cells about 4,390 (11.6%). The page
 * says about 4,400.
 *
 * Twelve records was already the page's line ("under a dozen records behind these figures", since round sixty), and five
 * cells adds the pages whose many records fall in a handful of cells (a cell holds at least one record, so fewer than
 * five cells with twelve records or more is rare: one of the 504). The build reads no climate from fewer than three
 * cells, so the least a marked page has is three records in three cells: Iris zagrica, Haemanthus pumilio's four cells
 * and Peperomia graveolens's four records, the review's examples, are each marked.
 */
import { shownPlace } from './place-words';

export const FEW_RECORDS = 12;
export const FEW_CELLS = 5;

/** The two counts of a climate read from few records, or null when it is not one (or there is no climate). */
export function fewRecords(c: { status: string; records?: number | null; cells?: number | null; place?: string | null } | null | undefined): { records: number; cells: number; place?: string } | null {
  if (!c || c.status !== 'ok' || typeof c.records !== 'number' || typeof c.cells !== 'number') return null;
  // Round eighty-five (G; outside review A5): the typical cell's place, where a build of this round gives it (`climate.place`).
  return c.records < FEW_RECORDS || c.cells < FEW_CELLS ? { records: c.records, cells: c.cells, ...(c.place ? { place: c.place } : {}) } : null;
}

/**
 * "3 wild spots": the climate's count where it stands alone. Round 436: `planted`, on a page that says some of its records may be of planted
 * ones (`$dossier/food-note`), and "3 spots", here and in the words below.
 */
export const wildSpots = (n: number, planted = false) => `${n.toLocaleString('en-GB')} ${planted ? '' : 'wild '}spot${n === 1 ? '' : 's'}`;
/** The records a climate rests on, where they are too few for a zone (round 395); null where they are not, or are not held. */
export const tooFewForZone = (records: number | null | undefined): number | null => (typeof records === 'number' && records > 0 && records < FEW_RECORDS ? records : null);
/** What stands where the zone stood: "3 wild spots: too few for a zone". */
export const tooFewWords = (records: number, planted = false): string => `${wildSpots(records, planted)}: too few for a zone`;
/** What a low carries where the count is not in sight: "from 3 wild spots"; empty from `FEW_RECORDS` on. */
export const fromRecords = (records: number | null | undefined, planted = false): string => (tooFewForZone(records) ? `from ${wildSpots(records!, planted)}` : '');

/**
 * The mark's sentence, with the counts: what the figures rest on, and the line, never advice. Round eighty-six (review D2):
 * with the typical spot, Kew's own words for where the plant grows (`kewArea`, WCVP's geographic_area), where Kew gives
 * them, so a spot Kew's area does not name is seen as such: the Poor Knights lily's spot is in Auckland, and Kew gives its
 * area as "New Zealand (Poor Knights Is., Hen I.)". The site does not judge whether the spot lies in Kew's area: Kew's
 * words name islands and districts no shape here draws.
 */
export function fewRecordsSentence(f: { records: number; cells: number; place?: string }, kewArea?: string | null, planted = false): string {
  const rec = `${f.records} spot${f.records === 1 ? '' : 's'} with a ${planted ? '' : 'wild '}record`;
  const cel = `${f.cells} grid cell${f.cells === 1 ? '' : 's'}`;
  // Round eighty-five (A5): where its cold figures are read, so a grower can see it is one place (Schlumbergera truncata's,
  // São Paulo, though the plant is of Rio de Janeiro's mountains).
  // Round eighty-six (the plan's A13; W14): the place's source said, as every figure's is, and its country in a reader's
  // words, a disputed province's left unsaid (`shownPlace`).
  const area = kewArea?.trim() ? `; Kew gives its area as “${kewArea.trim()}” (WCVP)` : '';
  const at = f.place ? ` The typical spot, where the cold figures are read, is in ${shownPlace(f.place)} (Natural Earth's provinces)${area}.` : '';
  return `From few ${planted ? '' : 'wild '}spots: this habitat climate is read from ${rec}, in ${cel}; a page says so under ${FEW_RECORDS} spots or ${FEW_CELLS} cells, and shows the figures as read${tooFewForZone(f.records) ? ', with no zone' : ''}.${at}`;
}
