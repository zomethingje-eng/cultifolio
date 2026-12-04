/**
 * The hand list (round 176; the review hand-off's round 67): the one short, logged list of exceptions to the rules that
 * choose a page's heading name and its photographs, kept in the repo as `corrections/hand-list.json` and read at every
 * read of a page (`safeUrls`, the Worker's and the builder's) and at `--index`, which prints the entries it applied (rule
 * 6). It removes or reorders and never writes (rule 3): a photograph is taken off every page ("not shown") or put first
 * as the page's lead ("lead"); an English name is kept from heading a page and from the first three names shown, and
 * stays in the full list and in the search. Each entry carries its reason and its day; an entry that does not hold is
 * refused here and by the unit tests, never guessed at.
 *
 * Round 192 (the review hand-off's 67.8; the owner's decision of 4 December 2026): a third kind, `keys`, gives a page
 * without a GBIF key one key to read its records and photographs from where the extra keys' rule reads none (the common
 * dandelion, Kew's Taraxacum sect. Taraxacum, read under GBIF's Taraxacum officinale). It is the list's one entry kind
 * that adds a match, so it is the owner's and says so: the build reads it beside the keys Kew's synonymy gives
 * (`handExtraKeys`, how "hand"), the page says the match is by hand, and /about/corrections lists it.
 */
import raw from '../../../corrections/hand-list.json';

export type HandPhoto = { src: 'inat' | 'gbif' | 'commons'; id: string; do: 'lead' | 'not shown'; page?: string; why: string; day: string };
export type HandName = { name: string; page?: string; why: string; day: string };
export type HandKey = { page: string; pageId: string; key: number; label: string; status: string; except?: number[]; why: string; day: string };
export type HandList = { photos: HandPhoto[]; names: HandName[]; keys: HandKey[] };
type Kind = 'photos' | 'names' | 'keys';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const SLUG = /^[a-z0-9][a-z0-9-]{1,160}$/;

/** Why an entry does not hold, or null. */
export function checkHandEntry(e: unknown, kind: Kind): string | null {
  const x = e as Record<string, unknown> | null;
  if (!x || typeof x !== 'object') return 'not an object';
  if (typeof x.why !== 'string' || !x.why.trim() || x.why.length > 300) return 'why';
  if (typeof x.day !== 'string' || !DAY.test(x.day)) return 'day';
  if (x.page !== undefined && (typeof x.page !== 'string' || !SLUG.test(x.page))) return 'page';
  if (kind === 'keys') {
    if (typeof x.page !== 'string') return 'a key names its page';
    if (typeof x.pageId !== 'string' || !/^k[1-9]\d*$/.test(x.pageId)) return 'pageId';
    if (typeof x.key !== 'number' || !Number.isInteger(x.key) || x.key <= 0) return 'key';
    if (typeof x.label !== 'string' || !x.label.trim()) return 'label';
    if (typeof x.status !== 'string' || !/^[A-Z_]+$/.test(x.status)) return 'status';
    if (x.except !== undefined && (!Array.isArray(x.except) || !x.except.every((k) => Number.isInteger(k) && k > 0 && k !== x.key))) return 'except';
  } else if (kind === 'photos') {
    if (x.src !== 'inat' && x.src !== 'gbif' && x.src !== 'commons') return 'src';
    if (typeof x.id !== 'string' || !x.id.trim()) return 'id';
    if (x.do !== 'lead' && x.do !== 'not shown') return 'do';
    if (x.do === 'lead' && !x.page) return 'a lead names its page';
  } else if (typeof x.name !== 'string' || !x.name.trim() || x.name.length > 120) return 'name';
  return null;
}

export function readHandList(r: unknown): HandList {
  const o = (r ?? {}) as { photos?: unknown; names?: unknown; keys?: unknown };
  const of = <T>(xs: unknown, kind: Kind): T[] => (Array.isArray(xs) ? xs.filter((e) => checkHandEntry(e, kind) === null) as T[] : []);
  return { photos: of<HandPhoto>(o.photos, 'photos'), names: of<HandName>(o.names, 'names'), keys: of<HandKey>(o.keys, 'keys') };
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

/**
 * The key entries as the build reads keys (`ExtraKey` of `extra-keys.ts`, written out here so the app's bundle does not
 * take the builder's module): a page without a GBIF key, named by its id, the key, GBIF's name and status, how "hand",
 * and as Kew's reading the entry's reason and day, which the page shows (`extraWhy`). Kew's row is "-": the match is not
 * Kew's file's.
 */
export function handExtraKeys(list: HandList = HAND): Array<{ page: 0; pageId: string; key: number; label: string; status: string; kew: '-'; kewLabel: string; how: 'hand'; except?: number[] }> {
  return list.keys.map((k) => ({ page: 0, pageId: k.pageId, key: k.key, label: k.label, status: k.status, kew: '-', kewLabel: `${k.why} (the hand list, ${k.day})`, how: 'hand', ...(k.except?.length ? { except: [...k.except] } : {}) }));
}

/** What a build prints of the key entries (rule 6), or null where the list holds none; a plan's stop reads this line. */
export function handKeysLine(list: HandList = HAND): string | null {
  const n = list.keys.length;
  if (!n) return null;
  const each = list.keys.map((k) => `${k.pageId} (/species/${k.page}) reads GBIF's key ${k.key}, ${k.label}${k.except?.length ? `, ${k.except.length} keys under it left out` : ''}`);
  return `  hand list (corrections/hand-list.json): ${n} key entr${n === 1 ? 'y' : 'ies'}, matched by hand: ${each.join('; ')}`;
}

/** The key entry of a page (a slug), or null. */
export const handKeyOf = (page: string, list: HandList = HAND): HandKey | null => list.keys.find((k) => k.page === page) ?? null;
