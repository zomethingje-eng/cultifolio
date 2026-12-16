/**
 * What the readers' pages read of growers' reports (round 141; GROWERS rounds 36 and 37): a species' live reports (one
 * object), a report with its document, a grower with their counts, and the lists. A source that does not answer is said
 * as not answered (rule 2): each reader returns null then, and the page says the reports could not be read just now.
 */
import { registry, species, store } from './growers';
import { publicReport, type Card, type ReportIndex } from './growers-do';
import type { Report } from '$lib/growers/report';
import type { Platform } from './dossiers';

export interface SpeciesCards { cards: Card[] }

/** A species' live reports; null when its object did not answer or took longer than `ms` (round 197; 79.3), said as not read. */
export async function speciesCards(platform: Platform, key: string, ms = 2_000): Promise<SpeciesCards | null> {
  if (!platform?.env?.COUNTERS) return { cards: [] };
  return Promise.race([species<SpeciesCards>(platform, key, { op: 'read' }).catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

export type ReportPage =
  | { state: 'live'; rid: string; key: string; report: Report & { writtenAs?: string }; grower: { id: string; name: string; reports: number; recognised: string | null }; photo: string | null; posted: string; updated: string | null; helpful: number }
  | { state: 'withdrawn' | 'down' | 'waiting'; rid: string; key: string; reason: string | null };

export async function reportPage(platform: Platform, rid: string): Promise<ReportPage | null | 'unread'> {
  try {
    const idx = await registry<ReportIndex | null>(platform, { op: 'report', rid });
    if (!idx) return null;
    if (idx.state === 'withdrawn' || idx.state === 'down') return { state: idx.state, rid, key: idx.key, reason: idx.reason };
    if (idx.state !== 'live' || idx.hidden) return { state: 'waiting', rid, key: idx.key, reason: null };
    // The card in the species' object holds the grower's name and count as they are now, and the Helpful count.
    const card = ((await species<SpeciesCards>(platform, idx.key, { op: 'read' })).cards ?? []).find((c) => c.rid === rid);
    const doc = await (await store(platform)?.get(`growers/v1/report/${rid}.json`))?.json().catch(() => null) as { report: Report; writtenAs?: string | null } | null;
    if (!doc || !card) return 'unread';
    return { state: 'live', rid, key: idx.key, report: { ...publicReport(doc.report), ...(doc.writtenAs ? { writtenAs: doc.writtenAs } : {}) }, grower: card.grower, photo: card.photo, posted: idx.posted, updated: idx.updated, helpful: card.helpful };
  } catch {
    return 'unread';
  }
}

export interface GrowerPage {
  grower: { id: string; name: string; first: string; recognised: string | null };
  cards: Array<Card & { key: string }>;
  counts: { reports: number; fromRecord: number; longest: number | null; losses: number; helpful: number };
}

/** A grower's page: their live reports, newest first, and the five counts, which say what was posted and rank no one. */
export async function growerPage(platform: Platform, gid: string): Promise<GrowerPage | null | 'unread'> {
  try {
    const g = await registry<{ grower: GrowerPage['grower']; reports: Array<{ rid: string; key: string }> } | null>(platform, { op: 'grower', gid });
    if (!g) return null;
    const keys = [...new Set(g.reports.map((r) => r.key))];
    const byKey = new Map(await Promise.all(keys.map(async (k) => [k, (await species<SpeciesCards>(platform, k, { op: 'read' })).cards] as const)));
    const cards = g.reports.flatMap((r) => { const c = byKey.get(r.key)?.find((x) => x.rid === r.rid); return c ? [{ ...c, key: r.key }] : []; }).sort((a, b) => (a.posted < b.posted ? 1 : -1));
    const reps = cards.map((c) => c.report as Report);
    const held = reps.filter((r) => r.basis === 'record' && r.status.ageMonths != null).map((r) => r.status.ageMonths!);
    return { grower: g.grower, cards, counts: { reports: cards.length, fromRecord: reps.filter((r) => r.basis === 'record').length, longest: held.length ? Math.max(...held) : null, losses: reps.filter((r) => r.kind === 'loss').length, helpful: cards.reduce((n, c) => n + c.helpful, 0) } };
  } catch {
    return 'unread';
  }
}

/**
 * A genus's live reports by species key (round 197; the review hand-off's 79.3): one registry call that reads the genus's
 * own keys, never the whole table; with `keys`, those species alone. Null when the registry did not answer or took longer
 * than `ms` (rule 2: said as not read, never as none).
 *
 * Round 201b (5 December 2026): null too when the registry answers without `byKey`. An object still running the code of
 * the build before round 197 does not know 'genus-live' and answers undefined; reading `.byKey` of that threw outside the
 * catch, and every species page with another species in its genus answered 500 (version 7d111e66, rolled back).
 */
export async function genusLive(platform: Platform, genus: string, keys?: string[], ms = 2_000): Promise<Record<string, number> | null> {
  if (!platform?.env?.COUNTERS) return {};
  const call = registry<{ byKey: Record<string, number> }>(platform, { op: 'genus-live', genus, ...(keys ? { keys } : {}) }).then((r) => (r && typeof r.byKey === 'object' && r.byKey ? r.byKey : null), () => null);
  return Promise.race([call, new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

export async function lists(platform: Platform) {
  if (!platform?.env?.COUNTERS) return { reports: [], growers: [] };
  return registry<{ reports: Array<{ rid: string; gid: string; key: string; posted: string; updated: string | null; photo: boolean }>; growers: Array<{ id: string; name: string; first: string; recognised: string | null; latest: string; reports: number; firstRid?: string | null; standing?: boolean }> }>(platform, { op: 'lists' }).catch(() => null);
}

/** Round 149: each grower's Helpful marks in all and the distinct readers who gave them; empty when not reached (said as not shown). */
export type Tally = { total: number; readers: number };
export async function tallies(platform: Platform, gids?: string[]): Promise<Record<string, Tally>> {
  if (!platform?.env?.COUNTERS || (gids && !gids.length)) return {};
  return registry<Record<string, Tally>>(platform, { op: 'tallies', ...(gids ? { gids } : {}) }).catch(() => ({}));
}
/** Round 149: each guide's Helpful count by its name. */
export async function guideCounts(platform: Platform): Promise<Record<string, number>> {
  if (!platform?.env?.COUNTERS) return {};
  return registry<Record<string, number>>(platform, { op: 'guide-counts' }).catch(() => ({}));
}
