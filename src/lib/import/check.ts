/**
 * Each imported name checked against the reference (round sixty; the grower review's 2). First by hash group, the way
 * the plants list asks (no name leaves the device, a few requests for any number of names); a name the groups do not
 * hold is then put to this site's own search, the lookup the add form's species picker makes, which finds an older name
 * or a spelling one letter out. A name the reference does not hold can still be added as typed and is marked "not in the
 * reference"; a search that did not answer leaves the name "not checked", never "not in the reference" (rule 2).
 */
import { holdsTheName } from '$core/search';
import { parseName, speciesOf, speciesSlug, isNamedHybrid, withoutSign, speciesNotStated } from '$core/names';

export type NameCheck =
  /**
   * The reference has the species: its page exists. `key` only when the name is at species rank (a subspecies keeps none
   * rather than its species'): the page's GBIF key, which a plant files (round seventy-eight: never the page's id).
   */
  | { s: 'found'; slug: string; refName: string; key: number | null }
  /** Not under this name; the search offers another, for the grower to take or not: never taken on its own. Its GBIF key, when the reference gives one, and its page's address (round eighty-four, for the plant page's older-name line). */
  /**
   * `infra`: no page holds the name typed, but one holds a name below it (a variety, a form or a subspecies of it) as an
   * older name, which `via` gives (round eighty-five; review-w W2, outside review A11: "Trichocereus pachanoi" was "not in
   * the reference" while Echinopsis macrogona holds "Trichocereus pachanoi f. peruvianus").
   */
  | { s: 'near'; suggestion: string; key: number | null; why: 'older name' | 'infra' | 'spelling' | 'similar'; slug?: string; via?: string; /** the older name is GBIF's name for the page's key (the index's `gname`; round eighty-six, review-w W1) */ gbif?: true }
  | { s: 'missing' }
  /** The reference was not reached, or the search allowance was spent: not checked, which is not "missing". */
  | { s: 'unchecked' }
  /**
   * A cross is filed under its genus, as the add form files it; there is no species to check. A named nothospecies
   * ("Mentha × piperita", "× Gasteraloe beguinii") is not one: it is checked as a species is (round eighty-one, H to S).
   */
  | { s: 'hybrid' }
  /**
   * A cultivar under its genus alone ("Echeveria 'Lola'"): filed under the genus, its species not stated; there is no
   * species to check, and it is no cross (round eighty-four; review-w W5).
   */
  | { s: 'genus' };

/** An entry as the check reads it: `gbif` is the page's GBIF key (round seventy-eight), what a plant files. */
type Entry = { slug: string; name: string; gbif?: number; syn?: string[]; older?: string[]; kew?: string[]; gname?: string; common?: string; commons?: string[] };
export interface Lookup {
  entries(slugs: string[]): Promise<Map<string, Entry> | null>;
  search(q: string): Promise<Entry[] | { limited: number } | null>;
}

/**
 * What the review says of a line's name, one verdict for its row and for the summary above the rows, which disagreed
 * (round sixty-two, second pass; the verification grower review): "Copiapoa sp." was counted "not in the reference,
 * added as typed" while its row said "filed as written, with no reference key", a cf. line was counted as matched, and
 * "Copiapoa cinerea var. albispina" read "matched as Copiapoa cinerea" though it is filed with no key.
 * - `found`: filed with the reference's key;
 * - `keyless`: filed as written, with no reference key: a qualified name ("cf.", "aff.", "sp."), or a rank below the
 *   species, whose species the reference has (the check is then `found` with no key);
 * - `near`, `missing`, `hybrid`, `unchecked` as the check said; `waiting` while it is asked.
 */
export type NameVerdict = 'found' | 'keyless' | 'near' | 'missing' | 'hybrid' | 'genus' | 'unchecked' | 'waiting';
export function nameVerdict(c: NameCheck | undefined, typed: string): NameVerdict {
  if (!c) return 'waiting';
  if (c.s === 'near') return 'near';
  if (parseName(typed).qualifier || (c.s === 'found' && c.key === null)) return 'keyless';
  return c.s;
}

/**
 * What a line's name says of itself, with nothing to ask (round eighty-four): a cross is filed under its genus, and a
 * cultivar under a genus alone is filed there with its species not stated; null for a name the reference is asked about.
 * Read from the line itself, never from the check of its genus, which a cross, a cultivar and the bare genus share
 * (`checkKey` is the genus for all three). A kind the sheet states (`hybrid`, `cultivar`) is the line's.
 */
export function ownVerdict(typed: string, kind?: string | null): NameCheck | null {
  const p = parseName(typed);
  if (kind === 'hybrid' && !p.epithet) return { s: 'hybrid' };
  if (p.kind === 'hybrid' && !isNamedHybrid(p)) return { s: 'hybrid' };
  if (speciesNotStated(p)) return { s: 'genus' };
  return null;
}

/** The part of a typed name the reference is asked about: the scientific name without the cultivar. */
export const checkKey = (typed: string): string => parseName(typed).scientific;

export async function checkNames(typed: string[], look: Lookup, concurrency = 4): Promise<Map<string, NameCheck>> {
  const out = new Map<string, NameCheck>();
  const todo = new Map<string, { scientific: string; slug: string; rankSpecies: boolean }>();
  for (const t of typed) {
    const p = parseName(t);
    const k = p.scientific;
    if (!k || out.has(k) || todo.has(k)) continue;
    const own = ownVerdict(t);
    if (own) { out.set(k, own); continue; }
    // A named hybrid's species rank is read past its sign: "Mentha × piperita" is at species rank, as its page is (round eighty-one, H to S).
    const plain = withoutSign(k);
    todo.set(k, { scientific: k, slug: speciesSlug(k), rankSpecies: speciesOf(plain) === plain });
  }
  if (!todo.size) return out;
  const got = await look.entries([...new Set([...todo.values()].map((x) => x.slug))]).catch(() => null);
  const ask: string[] = [];
  for (const [k, x] of todo) {
    const e = got?.get(x.slug);
    if (e) out.set(k, { s: 'found', slug: e.slug, refName: e.name, key: x.rankSpecies ? (e.gbif ?? null) : null });
    else ask.push(k);
  }
  let stopped = false;
  let i = 0;
  const worker = async () => {
    while (i < ask.length) {
      const k = ask[i++];
      if (stopped) { out.set(k, { s: 'unchecked' }); continue; }
      const x = todo.get(k)!;
      let r: Awaited<ReturnType<Lookup['search']>>;
      try { r = await look.search(speciesOf(x.scientific)); } catch { r = null; }
      if (r === null) { out.set(k, { s: 'unchecked' }); continue; }
      if (!Array.isArray(r)) { stopped = true; out.set(k, { s: 'unchecked' }); continue; }
      // Too common for the server to list (round seventy-seven): not checked, never "not in the reference" (rule 2).
      if ((r as { narrow?: unknown }).narrow === true) { out.set(k, { s: 'unchecked' }); continue; }
      out.set(k, readSearch(x.scientific, x.rankSpecies, r));
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, ask.length) }, worker));
  return out;
}

/** What one search answer says about a name the hash group did not hold. */
export function readSearch(scientific: string, rankSpecies: boolean, hits: Entry[]): NameCheck {
  const want = speciesOf(scientific).toLowerCase();
  // The index names a hybrid with its sign (round eighty-one, H); the name asked is compared past it, as the slug is.
  const plain = (n: string) => withoutSign(n).toLowerCase();
  const exact = hits.find((h) => plain(h.name) === want);
  if (exact) return { s: 'found', slug: exact.slug, refName: exact.name, key: rankSpecies ? (exact.gbif ?? null) : null };
  // Every older name the index searches, past the six it shows (round sixty-seven; triage-66 N1): "Ferocactus glaucescens" was filed "not in the reference".
  // And Kew's older names, which the search reads too (round eighty; review-d 5).
  const older = hits.find((h) => [...(h.syn ?? []), ...(h.older ?? []), ...(h.kew ?? [])].some((n) => n.toLowerCase() === want));
  if (older) return { s: 'near', suggestion: older.name, key: older.gbif ?? null, why: 'older name', slug: older.slug, ...(older.gname?.toLowerCase() === want ? { gbif: true as const } : {}) };
  // A name below the species typed, held as an older name: its first two words, past a rank word, are the name typed.
  const binomial = (n: string) => n.toLowerCase().split(/\s+/).filter((w) => w !== '×').slice(0, 2).join(' ');
  const below = (n: string) => n.trim().split(/\s+/).filter((w) => w !== '×').length > 2 && binomial(n) === want;
  for (const h of hits) {
    const via = [...(h.syn ?? []), ...(h.older ?? []), ...(h.kew ?? [])].find(below);
    if (via) return { s: 'near', suggestion: h.name, key: h.gbif ?? null, why: 'infra', slug: h.slug, via };
  }
  const genus = want.split(' ')[0];
  const close = hits.find((h) => plain(h.name).split(' ')[0] === genus && editDistance(plain(h.name), want) <= 2);
  if (close) return { s: 'near', suggestion: close.name, key: close.gbif ?? null, why: 'spelling', slug: close.slug };
  // An older name a letter or two out ("Notocactus leninghausii"), then an everyday name ("Spider plant"), both of which the
  // search box finds (round 396; the outside review's C 10: the import said "not in the reference"). Offered, as every name
  // here is, never taken.
  const closeOlder = hits.find((h) => [...(h.syn ?? []), ...(h.older ?? []), ...(h.kew ?? [])].some((n) => plain(n).split(' ')[0] === genus && editDistance(plain(n), want) <= 2));
  if (closeOlder) return { s: 'near', suggestion: closeOlder.name, key: closeOlder.gbif ?? null, why: 'spelling', slug: closeOlder.slug };
  // The genus a letter or two out and the epithet as the reference has it (round 399): "Astrophitum asterias" and
  // "Sanseveria trifasciata", which the search answers, were "not in the reference". Offered, never taken.
  const epithet = want.split(' ').slice(1).join(' ');
  const outGenus = (n: string) => { const [g, ...rest] = plain(n).split(' '); return !!epithet && rest.join(' ') === epithet && genus.length > 4 && editDistance(g, genus) <= 2; };
  const misspelt = hits.find((h) => outGenus(h.name)) ?? hits.find((h) => [...(h.syn ?? []), ...(h.older ?? []), ...(h.kew ?? [])].some(outGenus));
  if (misspelt) return { s: 'near', suggestion: misspelt.name, key: misspelt.gbif ?? null, why: 'spelling', slug: misspelt.slug };
  if (hits[0] && holdsTheName(scientific, hits[0])) return { s: 'near', suggestion: hits[0].name, key: hits[0].gbif ?? null, why: 'similar', slug: hits[0].slug };
  return { s: 'missing' };
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
