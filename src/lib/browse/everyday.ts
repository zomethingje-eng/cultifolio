/**
 * The words around a search's first species where an everyday name typed whole put it there (round 355; Design's hand-off
 * of 22 December 2026, stage 0), for the search box and the results page alike. The order itself is the search's
 * (`everydayFirst` in $core/search).
 *
 * Design's heading was "Sold as". No source the site reads says what a plant is sold as, only that the name is one of its
 * English names, so the heading says that (rules 1 and 3).
 */
import { holdsTheName, ledByEverydayName, type Searchable } from '$core/search';

interface Answer { relaxed?: unknown; near?: unknown; narrow?: unknown }
type Row = { kind?: string; label: string };
const fmt = (n: number) => n.toLocaleString('en-GB');
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The heading, or null: never for an answer to other words than those typed, or by a similar spelling. */
export function everydayHeading(typed: string, a: Answer | null | undefined, hits: readonly Searchable[]): string | null {
  if (a?.relaxed || a?.near === true || a?.narrow === true || !ledByEverydayName(typed, hits)) return null;
  return `Everyday name “${typed.trim()}”`;
}
/** The count that orders everyday names, said as what it is: iNaturalist's observations, never plants grown. Empty where there is none. */
export const everydayCount = (grown: unknown): string =>
  typeof grown === 'number' && grown > 0 ? `${fmt(grown)} observation${grown === 1 ? '' : 's'} marked cultivated on iNaturalist` : '';

/** Under an everyday name, the same count on another species that holds the name, so the order can be read; empty for the rest. */
export const everydayCountOf = (heading: string | null, typed: string, h: Searchable & { grown?: unknown }): string => (heading && holdsTheName(typed, h) ? everydayCount(h.grown) : '');

/** The heading of the genus's own row under a species of another genus with that everyday name ("pothos"). */
export const GENUS_OF_NAME = 'A genus with that name';
/** Whether the browse rows are the genus typed and nothing else, so `GENUS_OF_NAME` is true of them all. */
export const onlyThatGenus = (typed: string, rows: readonly Row[]): boolean => rows.length === 1 && rows[0].kind === 'genus' && same(rows[0].label, typed);
/** Whether a browse row is a place spelt as typed: it then stays above an everyday name, as it stays above a genus. */
export const placeTyped = (typed: string, rows: readonly Row[]): boolean => rows.some((r) => (r.kind === 'country' || r.kind === 'region') && same(r.label.replace(/^Native to /, ''), typed));
