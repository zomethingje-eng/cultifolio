/**
 * Round 309 (the reviewer's reply 15; rule 1: every figure says from where and of what day): one source line for a
 * species' habitat figures, "NASA POWER (MERRA-2) daily 1981–2024 · CHELSA V2.1 1981–2010 climatology · ETOPO 2022 · read
 * 30 November 2026", read from the fields the six cards read (`sixPropsOf(d).src`: the sources' own names and the days
 * the record of sources gives them). The front page's hero card, its pair and /compare draw it from here, so no two of
 * them can name a source or a day otherwise.
 *
 * Several species (the pair, Compare): one line for all where their sources and days agree, else one line a species,
 * named. A list of many species read on different days (round 311) says the span: "read between 19 October and
 * 17 December 2026". `READ_DAY` reads either back (the day-read test, r309b).
 */
import { dayWords } from './lead-figure';

// Round 311: the line's parts and days live in `$core/source-days`, which the index step reads too (`rd`), so the index's
// day and the page's line come from one function.
export { sourceLineOf, type SourceSrc, type SourceLine } from '$core/source-days';
import type { SourceLine, SourceSrc } from '$core/source-days';
import { sourceLineOf } from '$core/source-days';

/** "read 30 November 2026", or "read between 19 October and 17 December 2026" for a span; null where no day is known. */
export function readWords(from: string | null, to: string | null = from): string | null {
  const a = dayWords(from), b = dayWords(to);
  if (!a || !b) return null;
  if (a === b) return `read ${a}`;
  const [fd, fm, fy] = a.split(' '), [, , ty] = b.split(' ');
  return `read between ${fy === ty ? `${fd} ${fm}` : a} and ${b}`;
}

/** The line as text: the sources joined by " · ", each with its day where they differ, and the one day at the end where they agree. */
export function sourceLineText(l: SourceLine): string {
  if (l.day || l.parts.every((p) => !p.day)) return [...l.parts.map((p) => p.name), ...(l.day ? [readWords(l.day)!] : [])].join(' · ');
  return l.parts.map((p) => (p.day ? `${p.name}, ${readWords(p.day)}` : p.name)).join(' · ');
}

/**
 * Several species' lines (the pair, Compare): one line, unnamed, where every species' line is the same text; else one a
 * species, each with its name.
 */
export function sourceLinesOf(rows: Array<{ name: string; src: SourceSrc | null | undefined }>): Array<{ name: string | null; text: string }> {
  const lines = rows.flatMap((r) => { const l = sourceLineOf(r.src); return l ? [{ name: r.name, text: sourceLineText(l) }] : []; });
  if (!lines.length) return [];
  return lines.every((l) => l.text === lines[0].text) ? [{ name: null, text: lines[0].text }] : lines;
}

/** A day read as a page writes it: one day ("read 30 November 2026", or the six panels' "read 2026-11-30"), or a span
 *  (round 311's list pages: "read between 19 October and 17 December 2026"). */
export const READ_DAY = /\bread (?:\d{4}-\d{2}-\d{2}|\d{1,2} [A-Z][a-z]+ \d{4}|between \d{1,2} [A-Z][a-z]+(?: \d{4})? and \d{1,2} [A-Z][a-z]+ \d{4})/;

/** Round 311: the habitat figures' sources a list page names (its rows' nights, rain and record lows). */
export const LIST_SOURCES = ['CHELSA', 'NASA POWER'] as const;
/** Round 311: what a list page's line ends with, after the span or the interim words. */
export const EACH_PAGE = 'each species page says its own day';
/** Round 311 (C4): the interim form, where the rows shown carry no day read (an index written before round 311). */
export const NOT_HELD = 'the day read is not held for these rows';

/**
 * Round 311 (the owner's D52): a list page's one line: the sources by name, the span of days its rows were read (one day
 * where all agree), and "each species page says its own day"; where a shown row with a habitat climate holds no day, the
 * interim words instead of a span, never a made-up one. Null where no row shown has a habitat figure: no line.
 */
export function listReadLine(sources: readonly string[], s: { any: boolean; held: boolean; span: { from: string; to: string } | null } | null): string | null {
  if (!s?.any) return null;
  const when = s.held && s.span ? readWords(s.span.from, s.span.to) : null;
  return `Habitat figures: ${[...sources, when ?? NOT_HELD, EACH_PAGE].join(' · ')}.`;
}
