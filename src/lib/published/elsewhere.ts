/**
 * "More growing guides elsewhere" (round 469; the reviewer's source list of 2 January 2027 and Design's reply 47): good signed
 * guides whose terms do not let the site shorten them, by title, author, site and year, each a link. No row, no word on what one
 * says, and none counted as a guide. The list is elsewhere.json beside this file, kept by hand.
 */
import { esc } from '$lib/ui/ref/server-markup';

export interface Elsewhere {
  title: string;
  author: string;
  /** The society, journal or site it stands on. */
  site: string;
  /** Null where it gives none. */
  year: number | null;
  url: string;
  rank: 'species' | 'genus';
  /** The plant's name as the site files it: a species, or a genus. */
  about: string;
  /** The species' pages it stands on, by slug; a guide to a genus stands on the genus's page too. */
  on: string[];
}

/** What is wrong with one line of the list; none where it holds. */
export function elsewhereFaults(x: Elsewhere): string[] {
  const out: string[] = [], bad = (why: string) => out.push(`${x.title || x.url}: ${why}`);
  for (const k of ['title', 'author', 'site', 'about'] as const) if (typeof x[k] !== 'string' || !x[k].trim()) bad(`${k} is missing`);
  if (x.year !== null && !(Number.isInteger(x.year) && x.year > 1800 && x.year < 2200)) bad('year is a year, or null');
  if (!/^https?:\/\/[^\s"<>]+$/.test(x.url ?? '')) bad('url is not an address');
  if (x.rank !== 'species' && x.rank !== 'genus') bad('rank is species or genus');
  if (!Array.isArray(x.on) || (!x.on.length && x.rank !== 'genus') || x.on.some((s) => !/^[a-z0-9-]+$/.test(s))) bad('on names no page');
  for (const k of Object.keys(x)) if (!['title', 'author', 'site', 'year', 'url', 'rank', 'about', 'on'].includes(k)) bad(`${k} is not a field of this list`);
  return out;
}

/** Newest first, one with no year last, as the guides above them. */
export const linksInOrder = (list: readonly Elsewhere[]): Elsewhere[] => [...list].sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || (a.title < b.title ? -1 : 1));

/** The list under its small head; empty where there is none. */
export function elsewhereHtml(list: readonly Elsewhere[]): string {
  if (!list.length) return '';
  return `<div class="pelse"><h3 class="peh">More growing guides elsewhere</h3><p class="pday">Linked only. This site has not shortened them.</p><ul>${linksInOrder(list).map((x) =>
    `<li><a class="hit" href="${esc(x.url)}" rel="noopener">${esc(x.title)} ›</a><span class="pday">${esc(x.author)} · ${esc(x.site)} · ${x.year ?? 'no date given'}</span></li>`).join('')}</ul></div>`;
}
