/**
 * The words around a search's first species where an everyday name typed whole put it there (round 355; Design's hand-off
 * of 22 December 2026, stage 0), for the search box and the results page alike. The order itself is the search's
 * (`everydayFirst` in $core/search).
 *
 * Design's heading was "Sold as". No source the site reads says what a plant is sold as, only that the name is one of its
 * English names, so the heading says that (rules 1 and 3).
 */
import { everydayLevel, holdsTheName, ledByEverydayName, searchedName, type Searchable } from '$core/search';

interface Answer { relaxed?: unknown; near?: unknown; narrow?: unknown }
type Row = { kind?: string; label: string; word?: boolean };
const fmt = (n: number) => n.toLocaleString('en-GB');
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * The everyday name the first species is there by, or null: the words typed, or the name they were read as where nothing is
 * spelt as typed (round 412: "pathos" is read as "Pothos", and gave the genus where "pothos" gives the houseplant). Never
 * for a similar spelling of the species' own names, nor for a reading that left a typed word out (an author, a cultivar).
 */
export function everydayWords(typed: string, a: Answer | null | undefined, hits: readonly Searchable[]): string | null {
  const r = a?.relaxed as { query?: unknown; left?: unknown } | null | undefined;
  if (a?.near === true || a?.narrow === true || r?.left) return null;
  const said = r ? (typeof r.query === 'string' && r.query.trim().split(/\s+/).length === typed.trim().split(/\s+/).length ? r.query.trim() : null) : typed.trim();
  return said && ledByEverydayName(said, hits) ? said : null;
}
/** The heading over it, or null. */
export function everydayHeading(typed: string, a: Answer | null | undefined, hits: readonly Searchable[]): string | null {
  const said = everydayWords(typed, a, hits);
  return said ? `Everyday name “${said}”` : null;
}
/** Round 412: the species that stand under the heading: the first, or all that hold the name equally (`everydayLevel`), which Enter then opens none of. */
export function everydayLeads<T extends Searchable>(typed: string, a: Answer | null | undefined, hits: readonly T[]): T[] {
  const said = everydayWords(typed, a, hits);
  if (!said) return [];
  const level = everydayLevel(said, hits);
  return level.length ? level : [hits[0]];
}
/** What the box says where more than one stands there. */
export const levelNote = (name: string): string => `“${name.trim()}” names more than one species here. Choose the one you mean.`;
/** The count that orders everyday names, said as what it is: iNaturalist's observations, never plants grown. Empty where there is none. */
export const everydayCount = (grown: unknown): string =>
  typeof grown === 'number' && grown > 0 ? `${fmt(grown)} observation${grown === 1 ? '' : 's'} marked cultivated on iNaturalist` : '';

/** Under an everyday name, the same count on another species that holds the name, so the order can be read; empty for the rest. */
export const everydayCountOf = (heading: string | null, typed: string, h: Searchable & { grown?: unknown }): string => (heading && holdsTheName(typed, h) ? everydayCount(h.grown) : '');

/** Why a row answers where no name it shows does (round 436): the name it is searched by, said as what was matched and not as the plant's. */
export const searchedWords = (typed: string, h: Searchable): string => { const n = searchedName(typed, h); return n ? `matched “${n}”` : ''; };
/** The heading of the genus's own row under a species of another genus with that everyday name ("pothos"). */
export const GENUS_OF_NAME = 'A genus with that name';
/** Whether the browse rows are the genus typed and nothing else, so `GENUS_OF_NAME` is true of them all. */
export const onlyThatGenus = (typed: string, rows: readonly Row[]): boolean => rows.length === 1 && rows[0].kind === 'genus' && same(rows[0].label, typed);
/**
 * Whether the genus's row goes above the one species an everyday name put first (round 436): where the first row is that species' own genus
 * and another of the genus is recorded in cultivation `GENUS_FIRST` times as often or more. "Roses" opened Rosa mollis, recorded 5 times to
 * the 8,349 of Rosa rugosa, and "willow" Salix schwerinii, 40 to 11,892; "violets" is still Viola sororia (30 times), "oaks" an oak growers know.
 * And the genera of a group with that name (round 457: `word`), above the one species that has it whole.
 */
export const GENUS_FIRST = 100;
export function genusFirst(rows: readonly Row[], hits: ReadonlyArray<{ name: string; grown?: unknown }>): boolean {
  if (rows[0]?.word) return true;
  const g = rows[0]?.kind === 'genus' ? `${rows[0].label} ` : null, n = (h: { grown?: unknown }) => Number(h.grown) || 0;
  return !!g && !!hits[0]?.name.startsWith(g) && hits.some((h) => h.name.startsWith(g) && n(h) >= GENUS_FIRST * Math.max(1, n(hits[0])));
}
/**
 * The species as they stand under a genus that goes first so (round 457; an outside review: "irises" led its species with Iris × fulvala,
 * which has no photograph here and is recorded three times in cultivation, for its name is "Iris" and nothing more): where the first has
 * no photograph, it stands after those shown of its genus that have one and are more recorded. The rest keep the search's order.
 */
export function picturedFirst<T extends { name: string; grown?: unknown; photos?: unknown }>(rows: readonly Row[], hits: T[]): T[] {
  const [first, ...rest] = hits, n = (h: T) => Number(h.grown) || 0;
  if (!first || Number(first.photos) > 0 || rows[0]?.word || !genusFirst(rows, hits)) return hits;
  const g = first.name.split(' ')[0];
  let at = rest.length - 1;
  while (at >= 0 && !(rest[at].name.startsWith(`${g} `) && Number(rest[at].photos) > 0 && n(rest[at]) > n(first))) at--;
  return at < 0 ? hits : [...rest.slice(0, at + 1), first, ...rest.slice(at + 1)];
}
/**
 * Whether the species go above the browse rows (round 442; an outside review): every row there is a genus, a family or a place that only
 * begins with the letters typed, and the first species has the word itself for an everyday name, or at the end of one. "Corn" opened
 * Cornus with Zea mays, called "Corn", seventh; "orange" gave the Orange Free State before any orange.
 */
export function speciesFirst(typed: string, rows: ReadonlyArray<Row & { sub?: string }>, hits: ReadonlyArray<{ common?: string | null; commons?: readonly string[] | null }>): boolean {
  const word = typed.trim().toLowerCase(), h = hits[0];
  if (word.length < 3 || /\s/.test(word) || !rows.length || !h) return false;
  const only = rows.every((r) => ['genus', 'family', 'country', 'region'].includes(r.kind ?? '') && !same(r.label.replace(/^Native to /, ''), typed) && !r.sub?.includes('named “'));
  return only && [h.common, ...(h.commons ?? []).slice(0, 3)].some((n) => { const x = (n ?? '').toLowerCase(); return x === word || (x.endsWith(word) && /[\s-]/.test(x.at(-word.length - 1)!) && !/(?:mock|false)[\s-]?$/.test(x.slice(0, -word.length))); });
}
/** Whether a browse row is a place spelt as typed: it then stays above an everyday name, as it stays above a genus. */
export const placeTyped = (typed: string, rows: readonly Row[]): boolean => rows.some((r) => (r.kind === 'country' || r.kind === 'region') && same(r.label.replace(/^Native to /, ''), typed));
