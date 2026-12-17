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

/** What the line reads of a species' climate: `sixPropsOf(d).src`. */
export type SourceSrc = {
  extremes?: string | null;
  normals?: string | null;
  elevation?: string | null;
  climateDay?: string | null;
  extremesDay?: string | null;
};

/** A source by its name and years alone: the part before its first comma ("CHELSA V2.1 1981–2010 climatology"). */
const nameOf = (x: string | null | undefined, fallback: string) => (x ?? fallback).split(',')[0].trim();
const DAY = /\d{4}-\d{2}-\d{2}/;
const isoDay = (x: string | null | undefined) => DAY.exec(x ?? '')?.[0] ?? null;

export type SourceLine = {
  /** Each source by name, with its own day where the sources were read on different days. */
  parts: Array<{ name: string; day: string | null }>;
  /** The day all were read, where they agree (ISO); null where they differ or none is known. */
  day: string | null;
};

/** The line's parts for one species: NASA POWER where its extremes are shown, CHELSA, and ETOPO. */
export function sourceLineOf(src: SourceSrc | null | undefined): SourceLine | null {
  if (!src) return null;
  const climate = isoDay(src.climateDay);
  const extremes = isoDay(src.extremesDay) ?? climate;
  const parts = [
    ...(src.extremes ? [{ name: nameOf(src.extremes, 'NASA POWER'), day: extremes }] : []),
    { name: nameOf(src.normals, 'CHELSA'), day: climate },
    { name: nameOf(src.elevation, 'ETOPO 2022'), day: climate }
  ];
  const days = new Set(parts.map((p) => p.day));
  const day = days.size === 1 ? [...days][0] : null;
  return { parts, day };
}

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
