/**
 * The hand list (round 176; the review hand-off's round 67): the one short, logged list of exceptions to the rules that
 * choose a page's heading name and its photographs, kept in the repo as `corrections/hand-list.json` and read at every
 * read of a page (`safeUrls`, the Worker's and the builder's) and at `--index`, which prints the entries it applied (rule
 * 6). It removes or reorders and never writes (rule 3): a photograph is taken off every page ("not shown") or put first
 * as the page's lead ("lead"); an English name is kept from heading a page and from the first three names shown, and
 * stays in the full list and in the search. Each entry carries its reason and its day; an entry that does not hold is
 * refused here and by the unit tests, never guessed at.
 */
import raw from '../../../corrections/hand-list.json';

export type HandPhoto = { src: 'inat' | 'gbif' | 'commons'; id: string; do: 'lead' | 'not shown'; page?: string; why: string; day: string };
export type HandName = { name: string; page?: string; why: string; day: string };
export type HandList = { photos: HandPhoto[]; names: HandName[] };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const SLUG = /^[a-z0-9][a-z0-9-]{1,160}$/;

/** Why an entry does not hold, or null. */
export function checkHandEntry(e: unknown, kind: 'photos' | 'names'): string | null {
  const x = e as Record<string, unknown> | null;
  if (!x || typeof x !== 'object') return 'not an object';
  if (typeof x.why !== 'string' || !x.why.trim() || x.why.length > 300) return 'why';
  if (typeof x.day !== 'string' || !DAY.test(x.day)) return 'day';
  if (x.page !== undefined && (typeof x.page !== 'string' || !SLUG.test(x.page))) return 'page';
  if (kind === 'photos') {
    if (x.src !== 'inat' && x.src !== 'gbif' && x.src !== 'commons') return 'src';
    if (typeof x.id !== 'string' || !x.id.trim()) return 'id';
    if (x.do !== 'lead' && x.do !== 'not shown') return 'do';
    if (x.do === 'lead' && !x.page) return 'a lead names its page';
  } else if (typeof x.name !== 'string' || !x.name.trim() || x.name.length > 120) return 'name';
  return null;
}

export function readHandList(r: unknown): HandList {
  const o = (r ?? {}) as { photos?: unknown; names?: unknown };
  const of = <T>(xs: unknown, kind: 'photos' | 'names'): T[] => (Array.isArray(xs) ? xs.filter((e) => checkHandEntry(e, kind) === null) as T[] : []);
  return { photos: of<HandPhoto>(o.photos, 'photos'), names: of<HandName>(o.names, 'names') };
}

export const HAND: HandList = readHandList(raw);

/** A name folded as the list compares names: case, accents, hyphens, spaces and apostrophes aside. */
export const handFold = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');

const photoKey = (src: string | undefined, id: string) => `${src ?? ''}\u0000${id}`;
function photoIndex(list: HandList) {
  const hidden = new Map<string, HandPhoto>();
  const lead = new Map<string, HandPhoto>();
  for (const p of list.photos) (p.do === 'lead' ? lead : hidden).set(photoKey(p.src, p.id), p);
  return { hidden, lead };
}
const INDEX = photoIndex(HAND);

/** The entry that takes a photograph off the page (`page`, a slug, where the caller knows it; a photograph's id is its source's, so an entry holds wherever the photograph is), or null. */
export function handHidden(p: { src?: string; id: string }, page?: string, list: HandList = HAND): HandPhoto | null {
  const e = (list === HAND ? INDEX : photoIndex(list)).hidden.get(photoKey(p.src, p.id));
  return e && (!e.page || !page || e.page === page) ? e : null;
}

/** The entry that makes a photograph its page's lead, or null. */
export function handLead(p: { src?: string; id: string }, page?: string, list: HandList = HAND): HandPhoto | null {
  const e = (list === HAND ? INDEX : photoIndex(list)).lead.get(photoKey(p.src, p.id));
  return e && (!page || e.page === page) ? e : null;
}

/** The entry that keeps an English name from heading `page` (a slug), or null. */
export function handName(name: string, page?: string, list: HandList = HAND): HandName | null {
  const k = handFold(name);
  return list.names.find((n) => handFold(n.name) === k && (!n.page || n.page === page)) ?? null;
}
