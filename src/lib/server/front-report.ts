/**
 * Round 271 (UX-5 part 3, item 8; amendment 2): the front page's growers' block. How many live reports there are, and
 * the newest report the editor has read, which is the newest first report: a grower's first report waits for the editor
 * and goes live when it is accepted, and a grower not yet accepted cannot post a second until then. Their later reports
 * go live unread, and the desk keeps no mark on each report it has read (only when the editor last looked), so a later
 * report is never shown here (reports\2026-12-16-271-report-card.md).
 *
 * The rule (the reviewer's reply 9): a live report is shown when it is its grower's first report of all (withdrawn and
 * taken-down reports included: their index stays), has not been edited since (an edit by an accepted grower goes live
 * unread), and its grower is still accepted (holding or blocking a grower leaves their reports live, so the list says
 * whether the grower stands). The newest such report is the card; where the newest stops qualifying, the next one is.
 * Read from the list the growers' pages already read, with each grower's first report and standing added there; nothing
 * new is stored. Round 411: of the newest eight that qualify, the card is the one from a record first, then the longest
 * held, then the newest (`sortItems`, 'record'): the newest alone could be the thinnest of them. Null when the list is not read: the block then gives no count and no card, and says nothing it did not
 * read.
 */
import { lists, speciesCards } from './growers-read';
import type { Card } from './growers-do';
import type { Report } from '$lib/growers/report';
import { aboutFacts, cardTitle, utcDay, basisChip, stateChip, evidenceBeside, factsSaid, guideRows, logSaid, plantsWords, cutWords, quoted, wordParts } from '$lib/growers/card';
import { sortItems } from '$lib/growers/sort';
import { FRONT_FROM } from '$lib/growers/limits';
import type { Platform } from './dossiers';

export type ListedReport = { rid: string; gid: string; key: string; posted: string; updated: string | null };
export type ListedGrower = { id: string; firstRid?: string | null; standing?: boolean };

/** The newest first report among live ones, by the rule above; null where there is none. Pure, for the tests. */
export function newestFirst(reports: ReadonlyArray<ListedReport>, growers: ReadonlyArray<ListedGrower>): ListedReport | null {
  return firstReports(reports, growers)[0] ?? null;
}
/** Every report that qualifies, the newest first. */
export function firstReports(reports: ReadonlyArray<ListedReport>, growers: ReadonlyArray<ListedGrower>): ListedReport[] {
  const by = new Map(growers.map((g) => [g.id, g]));
  const firsts = reports.filter((r) => { const g = by.get(r.gid); return !!g && g.standing === true && g.firstRid === r.rid && r.updated == null; });
  return [...firsts].sort((a, b) => (a.posted < b.posted ? 1 : a.posted > b.posted ? -1 : 0));
}

/**
 * The card as the front page prints it (board 26): the report's lines worked out here, by the growers' cards' own rules
 * (`$lib/growers/card`, as `ReportCard` uses them), so the front page's first download carries none of the cards' code
 * (12.9 kB of it, over the page's budget). Only what the report holds; the grower's words are text, cut at a sentence end.
 */
export type FrontCard = {
  rid: string;
  loss: boolean;
  name: string;
  rest: string;
  grower: { id: string; name: string };
  day: string;
  chips: string[];
  where: string;
  evidence: string | null;
  /** Round 458: the guide's labelled rows, each as the card's lines. */
  rows: Array<{ label: string; lines: string[] }>;
  about: string | null;
  words: string | null;
};

export function frontCard(c: Card, temp: (c: number) => string): FrontCard {
  const r = c.report as Report;
  const t = cardTitle(r);
  return {
    rid: c.rid,
    loss: r.kind === 'loss',
    name: t.name,
    rest: t.rest,
    grower: { id: c.grower.id, name: c.grower.name },
    day: utcDay(c.updated ?? c.posted),
    chips: [stateChip(r)],
    // As the cards say it (ReportCard's line of where): the zone or class is the grower's statement of their site.
    where: [plantsWords(r), `${r.hemisphere}ern hemisphere`, r.climate?.usda ? `their zone ${r.climate.usda}` : '', r.climate?.koppen ? `their climate ${r.climate.koppen} (Köppen)` : '', basisChip(r).toLowerCase()].filter(Boolean).join(' · '),
    evidence: evidenceBeside(r),
    rows: guideRows(r, temp).map((x) => ({ label: x.label, lines: [x.text ? quoted(cutWords(x.text).text) : '', x.facts.length ? factsSaid(x.facts) : '', x.log.length ? logSaid(x.log) : ''].filter(Boolean) })),
    about: aboutFacts(r).length ? factsSaid(aboutFacts(r)) : null,
    words: wordParts(r)[0] ? quoted(cutWords(wordParts(r)[0].text).text) : null
  };
}

export type FrontReport = { n: number; card: FrontCard | null };

export async function frontReport(platform: Platform, temp: (c: number) => string): Promise<FrontReport | null> {
  const l = await lists(platform).catch(() => null);
  if (!l) return null;
  const firsts = firstReports(l.reports, l.growers).slice(0, FRONT_FROM);
  if (!firsts.length) return { n: l.reports.length, card: null };
  const read = await Promise.all([...new Set(firsts.map((r) => r.key))].map((k) => speciesCards(platform, k).catch(() => null)));
  const rids = new Set(firsts.map((r) => r.rid));
  const c = sortItems(read.flatMap((x) => x?.cards ?? []).filter((x) => rids.has(x.rid)), 'record')[0] ?? null;
  return { n: l.reports.length, card: c ? frontCard(c, temp) : null };
}
