/**
 * Growers, reading first (round 273; UX-5 5.2): a guide as one row of "Latest guides": the species, a tag ("From their
 * log" or "From memory"), the grower's name, where it was grown, the day, and the report's opening line as written.
 * Pure over a card as the registry hands it, so the words are tested apart from the page.
 */
import type { Report } from './report';
import { ageWords, basisChip, heldWords, lostTo, leadWords, settingWords, sinceWords, stateChip, utcDay } from './card';
import { cardThree, sortItems } from './sort';
import { SETTINGS } from './report-terms';

export type LatestRow = { rid: string; species: string; /** Round 436: the everyday name, where the reference gives one. */ common?: string; tag: string; grower: string; where: string; day: string; opening: string | null };

/** The opening line of a report's own words, as written: the first line, and of a long one its first sentence. */
export function openingLine(words: string | undefined | null, max = 160): string | null {
  const line = (words ?? '').split(/\r?\n/).map((l) => l.trim()).find(Boolean);
  if (!line) return null;
  if (line.length <= max) return line;
  const m = new RegExp(`^.{20,${max}}?[.!?](?=\\s|$)`).exec(line);
  return m ? m[0] : `${line.slice(0, max - 3).replace(/\s+\S*$/, '')}…`;
}

/** Round 436: the guides of "Latest guides": the newest of each grower, the newest three of those; one grower's three filled it. */
export function latestThree<T extends { gid: string; posted: string; updated: string | null }>(reports: readonly T[]): T[] {
  const seen = new Set<string>();
  return sortItems(reports, 'newest').filter((r) => !seen.has(r.gid) && !!seen.add(r.gid)).slice(0, 3);
}

export function latestRow(c: { rid: string; report: unknown; grower: { name: string }; posted: string; updated: string | null }, common?: string | null): LatestRow {
  const r = c.report as Report;
  return {
    rid: c.rid,
    species: r.species.name,
    ...(common ? { common } : {}),
    tag: basisChip(r),
    grower: c.grower.name,
    where: `${settingWords(r.setting)}, ${r.hemisphere}ern hemisphere`,
    day: utcDay(c.updated ?? c.posted),
    opening: openingLine(leadWords(r))
  };
}

/**
 * Round 411: a report as one line of the card in the middle of a species page: where and how long, alive or lost, from
 * what, and its opening words. Round 424: and by whom; where it is the only report, that it is one grower's account.
 * Round 436 (outside reviews): in which hemisphere, since its months are read by it ("Bone dry from May to September" is a
 * southern winter); and what a lost plant was lost to, where its grower said. Round 437 (Design's reply 33): the grower's
 * words first, quoted, and `what` under them as their credit, the name leading it. The basis stays in it (rule 7).
 */
export type GlanceLine = { rid: string; what: string; opening: string | null };
export function glanceLine(c: { rid: string; report: unknown; grower: { name: string } }, alone = false): GlanceLine {
  const r = c.report as Report;
  const place = SETTINGS.find((s) => s.k === r.setting)?.label ?? r.setting;
  const lost = r.status.state === 'lost', m = r.status.ageMonths;
  // The years held and the years in the place are two answers, never joined for the grower (round 406).
  const long = r.stoodMonths || lost ? null : r.subject === 'batch' ? heldWords(r) : m ? `held ${ageWords(m)}` : sinceWords(r);
  // Round 458: "it died after 2 years, of cold"; one they no longer have is said so.
  const to = lost ? lostTo(r) : '', state = stateChip(r).replace(/^[IT]/, (x) => x.toLowerCase()).replace(/^Alive/, 'alive') + to;
  const by = `${c.grower.name}${alone ? ", one grower's account" : ''}`;
  return { rid: c.rid, what: [by, `${r.stoodMonths ? `${ageWords(r.stoodMonths)} ` : ''}${place}, ${r.hemisphere}ern hemisphere`, long, state, basisChip(r).toLowerCase()].filter(Boolean).join(' · '), opening: openingLine(leadWords(r), 110) };
}
/**
 * The card's lines: `cardThree`, the first three in the records-first order, one a grower before anyone has a second, a loss among them.
 */
export function glanceLines(cards: ReadonlyArray<{ rid: string; report: unknown; grower: { id: string; name: string }; posted: string; updated: string | null }>): GlanceLine[] {
  return cardThree(cards).map((c) => glanceLine(c, cards.length === 1));
}
