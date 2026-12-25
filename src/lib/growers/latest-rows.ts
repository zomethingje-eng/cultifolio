/**
 * Growers, reading first (round 273; UX-5 5.2): a report as one row of "Latest reports": the species, a tag ("From their
 * record" or "From memory"), the grower's name, where it was grown, the day, and the report's opening line as written.
 * Pure over a card as the registry hands it, so the words are tested apart from the page.
 */
import type { Report } from './report';
import { basisChip, leadWords, settingWords, utcDay } from './card';

export type LatestRow = { rid: string; species: string; tag: string; grower: string; where: string; day: string; opening: string | null };

/** The opening line of a report's own words, as written: the first line, and of a long one its first sentence. */
export function openingLine(words: string | undefined | null): string | null {
  const line = (words ?? '').split(/\r?\n/).map((l) => l.trim()).find(Boolean);
  if (!line) return null;
  if (line.length <= 160) return line;
  const m = /^.{20,160}?[.!?](?=\s|$)/.exec(line);
  return m ? m[0] : `${line.slice(0, 157).replace(/\s+\S*$/, '')}…`;
}

export function latestRow(c: { rid: string; report: unknown; grower: { name: string }; posted: string; updated: string | null }): LatestRow {
  const r = c.report as Report;
  return {
    rid: c.rid,
    species: r.species.name,
    tag: basisChip(r),
    grower: c.grower.name,
    where: `${settingWords(r.setting)}, ${r.hemisphere}ern hemisphere`,
    day: utcDay(c.updated ?? c.posted),
    opening: openingLine(leadWords(r))
  };
}
