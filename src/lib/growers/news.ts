/**
 * What a writer has not been told of their own reports (round 424): that one is up, or that the editor sent one back for
 * a line more or a correction. Until this round only My reports said so, and nobody was told to open it. Pure, but for the
 * record it is kept in: `reports-seen`, a setting record of the collection, the last state each report was said to be in,
 * so what one device has said another that syncs with it does not say again.
 */
import { SLIP, sentBack } from './slip';

export const SEEN = 'reports-seen';
type Mine = { rid: string; state: string; reason: string | null; posted: string; updated: string | null; report: { species: { name: string } } | null };
export type News = { rid: string; species: string; kind: 'up' | 'line' | 'slip'; href: string };

type Rec = Record<string, unknown> | null | undefined;
const words = (x: unknown): Record<string, string> => Object.fromEntries(Object.entries((x ?? {}) as Record<string, unknown>).filter((e): e is [string, string] => typeof e[1] === 'string'));
/** The states said so far, by report; an unread or a strange record says none. */
export const seenOf = (rec: Rec): Record<string, string> => words(rec?.states);
/** The plant each report posted from here is on, by report (Design's reply 30). */
export const namesOf = (rec: Rec): Record<string, string> => words(rec?.names);

/**
 * The reports this collection last knew to be with the editor (Design's reply 30): the pages draw their line of news from
 * the start for them, so the server's answer changes its words and moves nothing under it.
 */
export const waitingOf = (rec: Rec): Array<{ rid: string; species: string | null }> =>
  Object.entries(seenOf(rec)).filter(([, s]) => s === 'waiting' || s === 'held').map(([rid]) => ({ rid, species: namesOf(rec)[rid] ?? null }));

/** Of those, the ones the server says are neither waiting nor news: withdrawn, taken down for a reason of the editor's, or gone. */
export const settledOf = (mine: readonly Mine[], rec: Rec): Record<string, string> => {
  const news = new Set(newsOf(mine, seenOf(rec)).map((n) => n.rid));
  return Object.fromEntries(waitingOf(rec).flatMap(({ rid }) => { const s = mine.find((m) => m.rid === rid)?.state ?? 'gone'; return s === 'waiting' || s === 'held' || news.has(rid) ? [] : [[rid, s]]; }));
};

/** The news among a writer's reports, the latest first. A report taken down for a reason its author cannot answer is said on My reports alone. */
export function newsOf(mine: readonly Mine[], seen: Record<string, string>): News[] {
  return mine
    .filter((m) => m.report && seen[m.rid] !== m.state && (m.state === 'live' || (m.state === 'down' && sentBack(m.reason))))
    .sort((a, b) => ((a.updated ?? a.posted) < (b.updated ?? b.posted) ? 1 : -1))
    .map((m) => ({ rid: m.rid, species: m.report!.species.name, kind: m.state === 'live' ? 'up' : m.reason === SLIP ? 'slip' : 'line', href: m.state === 'live' ? `/growers/report/${m.rid}` : '/growers/mine' }));
}
