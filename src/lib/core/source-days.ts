/**
 * Round 311 (from round 309's src/lib/ui/ref/source-line.ts): a species' source line's parts and the days they were read,
 * with no import of the page's code, so the index step (`rd`, src/lib/dossier/read-day.ts) and the pages read one
 * function. The words (`sourceLineText`, `readWords`) stay in source-line.ts.
 */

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
