/**
 * The line above a search's results (round 264; UX-3 round 110, item A; the owner's answer of 14 December 2026: no
 * reorder, one line). Where a species grown many times more than the first result also carries the name typed, the
 * results say so in one line with its link: "Most grown under this name: Epipremnum aureum (Devil's ivy), 25,705
 * observations in cultivation on iNaturalist". The order of the results is not changed. The rule is `mostGrownUnder`
 * ($core/search); the server sends the species with its answer (/api/search's `most`); this module is the words alone, so
 * the search box carries no more code than it draws.
 */
export type MostGrown = { slug: string; name: string; common?: string; grown: number };
/** The label the site gives the index's `grown` figure (src/lib/browse/sources.ts, /about/how's "Popular genera"), never "growers' records". */
export const GROWN_COUNT_WORDS = 'observations in cultivation on iNaturalist';
export const MOST_GROWN_LEAD = 'Most grown under this name: ';
/** "Devil's ivy, 25,705 observations in cultivation on iNaturalist": what follows the name. */
export const mostGrownCount = (m: MostGrown) => `${m.grown.toLocaleString('en-GB')} ${GROWN_COUNT_WORDS}`;
/** The line's words whole, for a page that writes it as text. */
export const mostGrownText = (m: MostGrown) => `${MOST_GROWN_LEAD}${m.name}${m.common ? ` (${m.common})` : ''}, ${mostGrownCount(m)}`;
/**
 * The line as the search box draws it, put together by the server and sent whole in /api/search's x-search-most header,
 * so the box carries no words or counting code of its own: the species page's first download holds the box, and its
 * ceiling (296,960 B) had 198 B of room before this round.
 */
export type MostLine = { slug: string; label: string; sci: string; sub: string };
export const mostLineOf = (m: MostGrown): MostLine => ({ slug: m.slug, label: MOST_GROWN_LEAD + m.name, sci: m.name, sub: [m.common, mostGrownCount(m)].filter(Boolean).join(' · ') });
/** A `most` from an answer or a header, read as it must be or not at all. */
export function readMostGrown(x: unknown): MostGrown | undefined {
  const m = x as Partial<MostGrown> | null;
  return m && typeof m.slug === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(m.slug) && typeof m.name === 'string' && Number.isInteger(m.grown) && m.grown! > 0 ? { slug: m.slug, name: m.name, ...(typeof m.common === 'string' && m.common ? { common: m.common } : {}), grown: m.grown! } : undefined;
}
