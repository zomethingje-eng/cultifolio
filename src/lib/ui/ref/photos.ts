/**
 * The species page's photographs: which are shown, and what is said of the sources that gave none. Pure functions, so
 * the rules are tested apart from the page (round sixty-two).
 */

/**
 * What iNaturalist's mark on a photograph says, in the page's words (round 176; the review's finding 67.4). The mark is
 * "not captive", so a street tree or a garden escape outside the native range carried it as "in the wild": the tulip's
 * page said "no wild habitat" above "59 in the wild". Until each photograph's place is tested against the range (not built:
 * the photographs' places are not kept), the label says what the mark is.
 */
export const UNMARKED_WORDS = { row: 'Not marked cultivated', credit: 'not marked cultivated (iNaturalist)', count: 'not marked cultivated' } as const;
/** The cultivated side was always iNaturalist's own mark, said as before ("in cultivation"). */
export const CULTIVATED_WORDS = { row: 'In cultivation', credit: 'in cultivation', count: 'in cultivation' } as const;
/** The credit's words for a photograph's mark, or '' for one its source does not mark. */
/** Round 252: the photographs whose source marks neither (GBIF's and Commons' carry no such mark), as Photos' row says. */
export const NONE_WORDS = { row: 'Not marked by their source', count: 'from sources that mark neither' } as const;

/** Round 252: how many photographs each mark holds; the three add up to all of them. */
export const markCounts = (photos: ReadonlyArray<{ captive?: boolean | null }>) => ({
  wild: photos.filter((p) => p.captive === false).length,
  cult: photos.filter((p) => p.captive === true).length,
  none: photos.filter((p) => p.captive == null).length
});

/** The Photographs section's sentence of marks: iNaturalist's two, and since round 252 those whose source marks neither
 *  (Welwitschia mirabilis read "42 …, 31 …" against 93: GBIF's 20 were in no count). '' where iNaturalist marks none. */
export function marksLine(photos: ReadonlyArray<{ captive?: boolean | null }>): string {
  const n = markCounts(photos);
  if (!n.wild && !n.cult) return '';
  return `iNaturalist's mark: ${n.wild} ${UNMARKED_WORDS.count}, ${n.cult} ${CULTIVATED_WORDS.count}${n.none ? `; ${n.none} ${NONE_WORDS.count}` : ''}.`;
}
export const markWords = (p: { captive?: boolean | null }) => (p.captive === true ? CULTIVATED_WORDS.credit : p.captive === false ? UNMARKED_WORDS.credit : '');

const COMMONS = /^https:\/\/upload\.wikimedia\.org\//;
const COMMONS_THUMB = /^https:\/\/upload\.wikimedia\.org\/[^?#]+\/thumb\/[^?#]+\/\d+px-[^/?#]+$/;
const GBIF_CACHE = /^https:\/\/api\.gbif\.org\/v1\/image\/cache\//;

/**
 * A Commons photograph is shown at its thumbnail, never its original (often several megabytes, and dropped by a link
 * preview's crawler). One whose dossier keeps no thumbnail on Commons or GBIF's cache is not shown at all, rather than
 * loading the original (round sixty-two; outside review A35, A7 of the round before).
 */
export function showable(p: { url: string; thumb?: string | null }): boolean {
  if (!COMMONS.test(p.url) || COMMONS_THUMB.test(p.url)) return true;
  return !!p.thumb && (COMMONS.test(p.thumb) || GBIF_CACHE.test(p.thumb));
}

const SOURCE_NAME: Record<string, string> = { 'inat.taxon': 'iNaturalist', 'inat.photos.wild': 'iNaturalist', 'inat.photos.cultivated': 'iNaturalist', commons: 'Wikimedia Commons', 'gbif.media': 'GBIF media' };
const PHOTO_SOURCES = Object.keys(SOURCE_NAME);

type Up = Record<string, { status: string; detail?: string } | undefined>;

/**
 * The photograph sources that gave nothing, each said as what it did (rule 2): "refused" for a refusal, "did not answer"
 * for a failure, "was skipped" for a source this build did not ask. A skipped source is named only when the page has no
 * photographs: beside photographs, its earlier answer was carried over. Before round sixty-two every one of them was
 * said to have "did not answer", which is untrue of a source that was never asked (round sixty-two; outside review A35).
 */
export function photoSourceGaps(upstream: Up, photos: number): { names: string[]; clause: string; allSkipped: boolean; allUncredited: boolean; what: string } | null {
  // iNaturalist's photograph rows answered (by a fill, or a build carried over) settle iNaturalist: a taxon row carried as
  // "not asked" does not make the photographs "not asked" (round seventy-one; S-F5: 8 of 32 live pages sampled said so).
  const inatAnswered = ['inat.photos.wild', 'inat.photos.cultivated'].some((k) => ['ok', 'none'].includes(upstream[k]?.status ?? ''));
  const keys = PHOTO_SOURCES.filter((k) => { if (k === 'inat.taxon' && inatAnswered) return false; const st = upstream[k]?.status ?? ''; return st === 'refused' || st === 'error' || (st === 'skipped' && !photos); });
  if (!keys.length) return null;
  // One word per source name: iNaturalist has three keys, and the strongest of them is said (a refusal over a skip).
  const rank = { refused: 3, error: 2, skipped: 1 } as Record<string, number>;
  const by = new Map<string, string>();
  for (const k of keys) {
    const n = SOURCE_NAME[k], st = upstream[k]!.status;
    if ((rank[st] ?? 0) > (rank[by.get(n) ?? ''] ?? 0)) by.set(n, st);
  }
  // iNaturalist skipped by a build that left it to the daily fill is said as that (round eighty, agent I's need): the rows'
  // reason is the build's own words (`INAT_LEFT_TO_FILL`, `INAT_SETS_LEFT` in `$dossier/build`), read by their opening.
  const leftToFill = by.get('iNaturalist') === 'skipped' && keys.some((k) => SOURCE_NAME[k] === 'iNaturalist' && (upstream[k]?.detail ?? '').startsWith('not asked: this build left iNaturalist to the daily fill'));
  const group = (st: string) => [...by].filter(([n, s]) => s === st && !(leftToFill && n === 'iNaturalist')).map(([n]) => n);
  const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
  const parts = [
    group('refused').length ? `${list(group('refused'))} refused` : '',
    group('error').length ? `${list(group('error'))} did not answer` : '',
    group('skipped').length ? `${list(group('skipped'))} ${group('skipped').length === 1 ? 'was' : 'were'} skipped (not asked)` : '',
    leftToFill ? 'iNaturalist was left to the daily photograph fill (not asked)' : ''
  ].filter(Boolean);
  return {
    names: [...by.keys()],
    clause: list(parts),
    allSkipped: keys.every((k) => upstream[k]?.status === 'skipped'),
    allUncredited: keys.every((k) => (upstream[k]?.detail ?? '').startsWith('no credited photograph')),
    // What the mark under the name names (round eighty-six; review S's S15): "Photographs not asked" on Aria latifolia,
    // where only GBIF's media was not asked and iNaturalist and Commons answered with nothing. Where another photograph
    // source answered, the mark names the sources that did not ("GBIF media not asked"); where none did, "Photographs".
    what: PHOTO_SOURCES.some((k) => k !== 'inat.taxon' && !keys.includes(k) && ['ok', 'none'].includes(upstream[k]?.status ?? '')) ? list([...by.keys()]) : 'Photographs'
  };
}
