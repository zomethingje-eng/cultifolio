/**
 * Growers, reading first (round 273; UX-5 5.2): a report as one row of "Latest reports": the species, a tag ("From their
 * record" or "From memory"), the grower's name, where it was grown, the day, and the report's opening line as written.
 * Pure over a card as the registry hands it, so the words are tested apart from the page.
 */
import type { Report } from './report';
import { ageWords, basisChip, heldWords, leadWords, settingWords, sinceWords, stateChip, utcDay } from './card';
import { orderReports, sortItems } from './sort';
import { SETTINGS } from './report-terms';

export type LatestRow = { rid: string; species: string; tag: string; grower: string; where: string; day: string; opening: string | null };

/** The opening line of a report's own words, as written: the first line, and of a long one its first sentence. */
export function openingLine(words: string | undefined | null, max = 160): string | null {
  const line = (words ?? '').split(/\r?\n/).map((l) => l.trim()).find(Boolean);
  if (!line) return null;
  if (line.length <= max) return line;
  const m = new RegExp(`^.{20,${max}}?[.!?](?=\\s|$)`).exec(line);
  return m ? m[0] : `${line.slice(0, max - 3).replace(/\s+\S*$/, '')}…`;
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

/**
 * Round 411: a report as one line of the card in the middle of a species page: where and how long, alive or lost, from
 * what, and its opening words. Round 424: and by whom; where it is the only report, that it is one grower's account.
 */
export type GlanceLine = { rid: string; what: string; opening: string | null };
export function glanceLine(c: { rid: string; report: unknown; grower: { name: string } }, alone = false): GlanceLine {
  const r = c.report as Report;
  const place = SETTINGS.find((s) => s.k === r.setting)?.label ?? r.setting;
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  const lost = r.status.state === 'lost', m = r.status.ageMonths;
  // The years held and the years in the place are two answers, never joined for the grower (round 406).
  const long = r.stoodMonths ? null : r.subject === 'batch' || lost ? heldWords(r) : m ? `held ${ageWords(m)}` : sinceWords(r);
  const state = lost && long?.startsWith('lost') ? null : stateChip(r).toLowerCase();
  const by = `by ${c.grower.name}${alone ? ", one grower's account" : ''}`;
  return { rid: c.rid, what: [cap(r.stoodMonths ? `${ageWords(r.stoodMonths)} ${place}` : place), long, state, basisChip(r).toLowerCase(), by].filter(Boolean).join(' · '), opening: openingLine(leadWords(r), 110) };
}
/**
 * The card's lines: the first three in the records-first order, one a grower before anyone has a second. Round 425 (the reviewer's
 * reply 128): where a plant was lost, the newest such report is one of the three, in the third's place if it was not among them.
 */
export function glanceLines(cards: ReadonlyArray<{ rid: string; report: unknown; grower: { id: string; name: string }; posted: string; updated: string | null }>): GlanceLine[] {
  const three = orderReports(cards, 'record').slice(0, 3), lost = sortItems(cards.filter((c) => (c.report as Report).status.state === 'lost'), 'newest')[0];
  if (lost && !three.includes(lost)) three[2] = lost;
  return three.map((c) => glanceLine(c, cards.length === 1));
}
