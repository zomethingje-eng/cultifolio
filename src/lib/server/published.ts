/**
 * The published guides (round 462): the files of published/ read into the build, each checked by `faults` as the unit tests
 * check them; one that does not hold is not served. Round 468: the build holds each file as text, and a card is read and
 * checked when a page first asks for it: 892 cards took 90 ms to check at every start of the server, 1,798 took 45 ms to load.
 */
import { faults, inOrder, rowsOf, sectionLine, yearOf, type On, type PublishedGuide } from '$lib/published/guide';
import { pointerHtml, publishedHtml } from '$lib/published/html';

const files = import.meta.glob('/published/*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const held = new Map<string, PublishedGuide | null>();
/** A file's card, read and checked once; null where it does not hold. */
function card(path: string): PublishedGuide | null {
  let g = held.get(path);
  if (g === undefined) {
    const x = JSON.parse(files[path]) as PublishedGuide;
    held.set(path, g = faults(path.split('/')[2].replace(/\.json$/, ''), x).length ? null : x);
  }
  return g;
}
/** The cards a page asks for, of those that hold. Only a file that has the word, in its quotes, is read. */
const those = (word: string, want: (g: PublishedGuide) => boolean): PublishedGuide[] =>
  Object.keys(files).filter((p) => files[p].includes(`"${word}"`)).flatMap((p) => { const g = card(p); return g && want(g) ? [g] : []; });
const onSpecies = (slug: string) => those(slug, (g) => !!g.on?.includes(slug));

/** What a page draws: the section, its closed line, how many, and its name in "On this page". A pointer to the genus's guides is no guide: no line, and none counted. */
export interface Published { html: string; line: string | null; n: number; name: string }
const drawn = (list: PublishedGuide[], on: On): Published | null =>
  list.length ? { html: publishedHtml(list, on), line: sectionLine(list), n: list.length, name: 'Published guides' } : null;

const ofTheGenus = (genus: string) => those(genus, (g) => g.rank === 'genus' && g.about === genus);

/** A species page's, in the order it shows them; null where there is none. */
export const publishedFor = (slug: string, genus: string): Published | null => drawn(inOrder(onSpecies(slug)), { genus, slug });
/**
 * Where a species has none and its genus has (the reviewer's addition to reply 160): the way to those on the genus's page. The
 * genus is the one Kew files the plant in now. `ofGenus` is how many species of it the site holds: a genus of one has no page
 * of its own, its address opens its species'.
 */
export function genusPointer(genus: string, ofGenus: number): Published | null {
  const n = ofGenus > 1 ? ofTheGenus(genus).filter((g) => !g.part).length : 0;
  return n ? { html: pointerHtml(genus, n), line: null, n: 0, name: 'Published guides · genus' } : null;
}
/** One row of the first guide a species page shows, for the front page's example of one (round 463); null where it has none. */
export interface RowExample { label: string; text: string; source: string; year: string; url: string }
export function rowFor(slug: string): RowExample | null {
  const g = inOrder(onSpecies(slug))[0], r = g && rowsOf(g).find((x) => x.k !== 'poison' && x.k !== g.first);
  return g && r ? { label: r.label, text: r.text[0].toUpperCase() + r.text.slice(1), source: g.source, year: yearOf(g), url: g.url } : null;
}
/** A genus page's: the guides to the genus as a whole. */
export const publishedOfGenus = (genus: string): Published | null => drawn(inOrder(ofTheGenus(genus)), { genus, slug: null });
