/**
 * The day a dossier last changed in substance, for the sitemap's `<lastmod>` (round sixty-three; REVIEW-TRIAGE-61's
 * deferred list). Not `built`: every rederive rewrites `built` and every source's `at`, and a page whose figures are
 * the same is not a changed page; a `lastmod` that moves on every refresh teaches a crawler to discount it (round
 * sixty-one; the corpus review, 15). So the dossier keeps a fingerprint of what its page shows (`changed.h`) beside the
 * day that fingerprint first appeared (`changed.on`); a build or a fill that leaves the fingerprint as it was keeps the
 * day, and one that changes it moves the day to the day of the change.
 *
 * Left out of the fingerprint: `built` and `builtBy` (when, by what), `changed` itself, each photograph's stored
 * judgement (`judged`, round seventy-six), and each source row's `at` and
 * `detail` (when it was asked, and the build's own note, "carried from build of …"): the row's status stays in, since a
 * source that answered where it had refused is a change the page shows. A row carried from a build before counts as the
 * status it carries, which is the status the page shows: left out, every switch between an online build and an offline
 * one (a row asked, then carried) would move the day of every page. The flip that moved days twice was an offline
 * re-derivation writing "refused" for a source it never asked; it writes "skipped" and carries the row now (round
 * sixty-seven; triage-66 N10, N4).
 */
import { md5 } from './md5';
import { byId, isPageId } from '../core/page-id';

export interface Changed {
  /** The day (YYYY-MM-DD, UTC) the fingerprint first appeared. */
  on: string;
  /** The fingerprint: a hash of the dossier's substance, as `substanceOf` gives it. */
  h: string;
}

type Obj = Record<string, unknown>;
const LEFT_OUT = new Set(['built', 'builtBy', 'changed']);

/** The value with every object's keys sorted, so two builds that wrote the same fields in another order agree. */
function canon(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(canon);
  if (x && typeof x === 'object') {
    const o: Obj = {};
    for (const k of Object.keys(x as Obj).sort()) o[k] = canon((x as Obj)[k]);
    return o;
  }
  return x;
}

/**
 * A photograph without the judgement `--index` stores on it (round seventy-six): derived from the whole reference's
 * names, and written on every Commons file the first time, so it moves no page's day; the files it judges are in.
 */
const withoutJudged = (p: unknown) => {
  if (!p || typeof p !== 'object' || !('judged' in p)) return p;
  const { judged: _, ...rest } = p as Obj;
  return rest;
};
/**
 * A list of other pages in one order, whatever order it was written in (round seventy-nine): the order of a photograph's
 * `shared` means nothing, and the index sorts it by id (`byId`), which orders Kew's ids otherwise than GBIF's keys order
 * the same pages. Sorted as the index sorts it (or, in a version 2 dossier, by GBIF key, as round seventy-eight's index
 * did), a list in that order hashes as it always did, so no stored fingerprint moves; a list of the same pages in
 * another order hashes the same. Lists of anything else are left as they are.
 */
const asSet = (xs: unknown[]): unknown[] => {
  if (xs.every(isPageId)) return [...xs].sort(byId);
  if (xs.every((x) => typeof x === 'number')) return [...(xs as number[])].sort((a, b) => a - b);
  return xs;
};
/** A photograph as its fingerprint reads it: without its stored judgement, and its `shared` as a set. */
const photoSubstance = (p: unknown) => {
  const q = withoutJudged(p);
  if (!q || typeof q !== 'object' || !Array.isArray((q as Obj).shared)) return q;
  return { ...(q as Obj), shared: asSet((q as Obj).shared as unknown[]) };
};
/**
 * The name block without Kew's row for the page's entry (`name.kew.accepted`, round eighty-four): stored on every page
 * Kew's file reads, and shown only where it heads the page, when the heading itself changes. Written the first time, it
 * moves no page's day. Nor Kew's authors of each older name (`name.kew.by`, round eighty-seven; review D's D13): the
 * index reads them for its `homBy`, and no species page shows them, so the walk that first writes them on every page
 * with Kew's names moves none of those pages' days (the derived agent's report, checked at the integration).
 */
const nameSubstance = (n: unknown) => {
  const kew = n && typeof n === 'object' ? (n as Obj).kew : undefined;
  if (!kew || typeof kew !== 'object' || !('accepted' in kew || 'by' in kew)) return n;
  const { accepted: _, by: _by, ...rest } = kew as Obj;
  return { ...(n as Obj), kew: rest };
};
/** The dossier's substance as one string: everything its page shows, without the build's dates and notes. */
export function substanceOf(d: object): string {
  const o: Obj = {};
  for (const [k, v] of Object.entries(d as Obj)) {
    if (LEFT_OUT.has(k)) continue;
    // The records' count by dataset through GBIF's API (round eighty-seven, `occurrences.api`) is for the derived dataset,
    // not shown on the page: left out, so writing it moves no page's day.
    // Nor the day the typical spot was chosen (round 372, `climate.chosen`): a note on how the figures were read, as a source row's `detail` is.
    o[k] = k === 'climate' && v && typeof v === 'object' && 'chosen' in (v as Obj) ? (({ chosen: _, ...rest }) => rest)(v as Obj) : k === 'name' ? nameSubstance(v) : k === 'occurrences' && v && typeof v === 'object' && 'api' in (v as Obj) ? (({ api: _, ...rest }) => rest)(v as Obj) : k === 'upstream' && v && typeof v === 'object' ? Object.fromEntries(Object.entries(v as Obj).map(([s, u]) => [s, (u as { status?: unknown } | null)?.status ?? null])) : k === 'photos' && Array.isArray(v) ? v.map(photoSubstance) : v;
  }
  return JSON.stringify(canon(o));
}

/** The fingerprint, sixteen hex characters. The build passes node's own hash, which is faster on nine thousand files. */
export function substanceHash(d: object, hash: (s: string) => string = md5): string {
  return hash(substanceOf(d)).slice(0, 16);
}

const dayOfIso = (s: unknown): string | null => {
  if (typeof s !== 'string') return null;
  const t = Date.parse(s);
  return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : null;
};

/**
 * The latest day the dossier records reading anything: its build, or a source asked since (a fill stamps the rows it
 * asks). For a dossier with no stamp yet, the day its substance last changed is no later than this, and no earlier day
 * is known.
 */
export function lastReading(d: object): string | null {
  const o = d as { built?: unknown; upstream?: Record<string, { at?: unknown } | null> };
  let best = dayOfIso(o.built);
  for (const u of Object.values(o.upstream ?? {})) {
    const day = dayOfIso(u?.at);
    if (day && (!best || day > best)) best = day;
  }
  return best;
}

/**
 * The stamp for a dossier about to be written by a build, given the file it replaces: the previous day when the
 * substance is unchanged, else the build's day.
 */
export function stampOnBuild(d: object, prev: object | null, hash?: (s: string) => string): Changed {
  const h = substanceHash(d, hash);
  const built = dayOfIso((d as { built?: unknown }).built) ?? new Date().toISOString().slice(0, 10);
  if (prev && substanceHash(prev, hash) === h) {
    const pc = (prev as { changed?: Changed }).changed;
    return { on: pc && pc.h === h && dayOfIso(pc.on) ? pc.on : (lastReading(prev) ?? built), h };
  }
  return { on: built, h };
}

/**
 * The stamp for a dossier read from disk when the index is written, or null when its stamp still holds. A dossier
 * changed since its stamp (by a fill, a prune, or a hand edit) is stamped `today`; one never stamped (built before
 * round sixty-three) is stamped with its last reading, the latest day it can have changed.
 */
export function restamp(d: object, today: string, hash?: (s: string) => string): Changed | null {
  const h = substanceHash(d, hash);
  const pc = (d as { changed?: Changed }).changed;
  if (pc && pc.h === h && dayOfIso(pc.on)) return null;
  return { on: pc ? today : (lastReading(d) ?? today), h };
}

/** A stamp's day as the index carries it: whole days since 1970-01-01, UTC (five digits, against ten for the date). */
export function dayNumber(on: string | null | undefined): number | undefined {
  if (!on) return undefined;
  const t = Date.parse(`${on.slice(0, 10)}T00:00:00Z`);
  return Number.isFinite(t) ? Math.round(t / 86_400_000) : undefined;
}

/** An index day number as a sitemap date (YYYY-MM-DD), or null for none. */
export function dayIso(n: number | null | undefined): string | null {
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? new Date(n * 86_400_000).toISOString().slice(0, 10) : null;
}
