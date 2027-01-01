/**
 * The published guides (round 462): the files of published/ read into the build, each checked by `faults` as the unit tests
 * check them; one that does not hold is not served.
 */
import { faults, inOrder, rowsOf, sectionLine, yearOf, type On, type PublishedGuide } from '$lib/published/guide';
import { publishedHtml } from '$lib/published/html';

const files = import.meta.glob('/published/*.json', { import: 'default', eager: true }) as Record<string, unknown>;
const all: PublishedGuide[] = Object.entries(files).flatMap(([path, x]) => (faults(path.split('/')[2].replace(/\.json$/, ''), x).length ? [] : [x as PublishedGuide]));

/** What a page draws: the section, its closed line, how many. */
export interface Published { html: string; line: string; n: number }
const drawn = (list: PublishedGuide[], on: On): Published | null =>
  list.length ? { html: publishedHtml(list, on), line: sectionLine(list), n: list.length } : null;

/** A species page's, in the order it shows them; null where there is none. */
export const publishedFor = (slug: string, genus: string): Published | null => drawn(inOrder(all.filter((g) => g.on.includes(slug))), { genus, slug });
/** One row of the first guide a species page shows, for the front page's example of one (round 463); null where it has none. */
export interface RowExample { label: string; text: string; source: string; year: string; url: string }
export function rowFor(slug: string): RowExample | null {
  const g = inOrder(all.filter((x) => x.on.includes(slug)))[0], r = g && rowsOf(g).find((x) => x.k !== 'poison');
  return g && r ? { label: r.label, text: r.text[0].toUpperCase() + r.text.slice(1), source: g.source, year: yearOf(g), url: g.url } : null;
}
/** A genus page's: the guides to the genus as a whole. */
export const publishedOfGenus = (genus: string): Published | null => drawn(inOrder(all.filter((g) => g.rank === 'genus' && g.about.toLowerCase() === genus.toLowerCase())), { genus, slug: null });
