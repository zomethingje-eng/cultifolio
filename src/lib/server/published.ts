/**
 * The published guides (round 462): the files of published/ read into the build, each checked by `faults` as the unit tests
 * check them; one that does not hold is not served.
 */
import { faults, inOrder, rowsOf, sectionLine, yearOf, type On, type PublishedGuide } from '$lib/published/guide';
import { pointerHtml, publishedHtml } from '$lib/published/html';

const files = import.meta.glob('/published/*.json', { import: 'default', eager: true }) as Record<string, unknown>;
const all: PublishedGuide[] = Object.entries(files).flatMap(([path, x]) => (faults(path.split('/')[2].replace(/\.json$/, ''), x).length ? [] : [x as PublishedGuide]));

/** What a page draws: the section, its closed line, how many, and its name in "On this page". A pointer to the genus's guides is no guide: no line, and none counted. */
export interface Published { html: string; line: string | null; n: number; name: string }
const drawn = (list: PublishedGuide[], on: On): Published | null =>
  list.length ? { html: publishedHtml(list, on), line: sectionLine(list), n: list.length, name: 'Published guides' } : null;

const ofTheGenus = (genus: string) => all.filter((g) => g.rank === 'genus' && g.about.toLowerCase() === genus.toLowerCase());

/** A species page's, in the order it shows them; null where there is none. */
export const publishedFor = (slug: string, genus: string): Published | null => drawn(inOrder(all.filter((g) => g.on.includes(slug))), { genus, slug });
/**
 * Where a species has none and its genus has (the reviewer's addition to reply 160): the way to those on the genus's page. The
 * genus is the one Kew files the plant in now. `ofGenus` is how many species of it the site holds: a genus of one has no page
 * of its own, its address opens its species'.
 */
export function genusPointer(genus: string, ofGenus: number): Published | null {
  const n = ofGenus > 1 ? ofTheGenus(genus).length : 0;
  return n ? { html: pointerHtml(genus, n), line: null, n: 0, name: 'Published guides · genus' } : null;
}
/** One row of the first guide a species page shows, for the front page's example of one (round 463); null where it has none. */
export interface RowExample { label: string; text: string; source: string; year: string; url: string }
export function rowFor(slug: string): RowExample | null {
  const g = inOrder(all.filter((x) => x.on.includes(slug)))[0], r = g && rowsOf(g).find((x) => x.k !== 'poison' && x.k !== g.first);
  return g && r ? { label: r.label, text: r.text[0].toUpperCase() + r.text.slice(1), source: g.source, year: yearOf(g), url: g.url } : null;
}
/** A genus page's: the guides to the genus as a whole. */
export const publishedOfGenus = (genus: string): Published | null => drawn(inOrder(ofTheGenus(genus)), { genus, slug: null });
