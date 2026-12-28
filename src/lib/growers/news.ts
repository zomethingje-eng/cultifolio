/**
 * What a writer has not been told of their own reports (round 424): that one is up, or that the editor sent one back for
 * a line more or a correction. Until this round only My reports said so, and nobody was told to open it. Pure, but for the
 * record it is kept in: `reports-seen`, a setting record of the collection, the last state each report was said to be in,
 * so what one device has said another that syncs with it does not say again.
 *
 * Round 431 (an outside review): "it is up" is said once; that a report needs a line more, or a correction, or was taken down, was
 * said once too, and a writer who looked away never heard it again. Those are kept in the same record (`back`) and said until
 * the report is posted again, withdrawn or put away by its writer (`away`).
 */
import { SLIP, sentBack } from './slip';

export const SEEN = 'reports-seen';
type Mine = { rid: string; state: string; reason: string | null; posted: string; updated: string | null; report: { species: { name: string } } | null };
export type News = { rid: string; species: string; kind: 'up' | Back; href: string };
/** Sent back for a line more or a correction, or taken down for a reason its author cannot answer. */
export type Back = 'line' | 'slip' | 'down';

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

/** The news said once: a writer's reports that are up, the latest first. */
export function newsOf(mine: readonly Mine[], seen: Record<string, string>): News[] {
  return mine
    .filter((m) => m.report && m.state === 'live' && seen[m.rid] !== 'live')
    .sort((a, b) => ((a.updated ?? a.posted) < (b.updated ?? b.posted) ? 1 : -1))
    .map((m) => ({ rid: m.rid, species: m.report!.species.name, kind: 'up', href: `/growers/report/${m.rid}` }));
}

/** What is kept of a report that came down: its kind and the version of it that did, so one sent back again is said again. */
const backOf = (m: Mine): string => `${m.reason === SLIP ? 'slip' : sentBack(m.reason) ? 'line' : 'down'} ${m.updated ?? m.posted}`;
/** The reports sent back or taken down that the record holds and the writer has not put away, the latest first. */
export const keptOf = (rec: Rec): News[] =>
  Object.entries(words(rec?.back)).filter(([rid, b]) => words(rec?.away)[rid] !== b).map(([rid, b]) => ({ rid, at: b.split(' ')[1] ?? '', kind: b.split(' ')[0] as Back })).sort((a, b) => (a.at < b.at ? 1 : -1))
    .map(({ rid, kind }) => ({ rid, species: namesOf(rec)[rid] ?? '', kind, href: '/growers/mine' }));
/** The writer puts away every one now said. */
export const putAway = (rec: Rec): { away: Record<string, string> } => ({ away: { ...words(rec?.away), ...words(rec?.back) } });

/** The record after the server's answer, or null where it holds all of it: what is up and not yet said is left to be said. */
export function answered(mine: readonly Mine[], rec: Rec): { states: Record<string, string>; names: Record<string, string>; back: Record<string, string> } | null {
  const down = mine.filter((m) => m.report && m.state === 'down');
  const next = {
    states: { ...seenOf(rec), ...settledOf(mine, rec), ...Object.fromEntries(down.map((m) => [m.rid, 'down'])) },
    names: { ...namesOf(rec), ...Object.fromEntries(down.map((m) => [m.rid, m.report!.species.name])) },
    back: Object.fromEntries(down.map((m) => [m.rid, backOf(m)]))
  };
  const same = (a: Record<string, string>, b: Record<string, string>) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => a[k] === b[k]);
  return same(next.states, seenOf(rec)) && same(next.names, namesOf(rec)) && same(next.back, words(rec?.back)) ? null : { ...(rec ?? {}), ...next };
}
/** The record once a report was posted or withdrawn here: its state is said on that screen, and it is no longer one sent back. */
export function seenAs(rec: Rec, rid: string, state: string, name?: string): { states: Record<string, string>; names: Record<string, string>; back: Record<string, string> } {
  const { [rid]: _, ...back } = words(rec?.back);
  return { states: { ...seenOf(rec), [rid]: state }, names: { ...namesOf(rec), ...(name ? { [rid]: name } : {}) }, back };
}
