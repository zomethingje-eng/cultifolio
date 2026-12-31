/**
 * What the front page says above a catalogue search's rows when the server answered other words than those typed, or
 * answered by a similar spelling. A pure function over the answer, so the words are tested apart from the page.
 *
 * Two kinds of relaxing reach the page under one `relaxed`: the retry on the first two words when nothing matched as
 * written, and a reading that set aside an author, a field number or a quoted cultivar while the name itself matched
 * ("Copiapoa cinerea Phil."). Only the first is "nothing matched": said of the second it was untrue, since the name
 * matched (round sixty-two; the search review's 3). An answer that names the words its reading left out
 * (`relaxed.left`, from the second pass of round sixty-two) is that reading, never a retry; one that marks the retry
 * itself (`relaxed.retry`) is taken at its word; otherwise the page tells the two apart by the server's own rule,
 * `droppedLabel` over the same hits: the reading that set words aside names exactly the words the answer names, and the
 * retry is anything else. `near` is said as a similar spelling,
 * which the front page did not say (round sixty-two; the search review's 18).
 */
import { droppedLabel, rankedWords, homTyped, mergedTyped, RANK_MARKERS, type Searchable } from '$core/search';
import { words as nameWords } from '$core/postings';
import { belowOwn } from '$core/shown-names';
import { genusOf, slugify } from '$core/names';

export interface SearchedAnswer {
  relaxed?: { query?: unknown; left?: unknown; retry?: unknown } | null;
  near?: unknown;
  /** Every word is too common to list what matches them all (round seventy-seven): `narrowSentence` says so. */
  narrow?: unknown;
}

/**
 * What the front page says when the server could not list a query's matches because every word of it is too common
 * ("cape provinces", "a e"; round seventy-seven, `$core/search-files`): never "nothing matches", which would be untrue.
 */
export function narrowSentence(typed: string): string {
  return `Too many species match “${typed.trim()}” to list them all. Type another letter or another word to narrow it.`;
}

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean);
const fold = (w: string) => w.normalize('NFKC').toLowerCase().replace(/^[^\p{L}\p{N}×]+|[^\p{L}\p{N}×]+$/gu, '');

/** The typed words the searched words do not hold, in the order typed, joined as typed. */
export function leftOut(typed: string, searched: string): string {
  const kept = new Set(words(searched).map(fold));
  return words(typed).filter((w) => !kept.has(fold(w))).join(' ');
}

/** The sentence, or null when the answer is to the words as typed, spelt as typed. */
export function searchedSentence(typed: string, a: SearchedAnswer | null | undefined, hits: Searchable[] = []): string | null {
  const t = typed.trim();
  const q = typeof a?.relaxed?.query === 'string' ? a.relaxed.query.trim() : '';
  const near = a?.near === true;
  if (!t || (!q && !near) || a?.narrow === true) return null; // too common to list: `narrowSentence` says it
  if (!q) return `No name in the reference is spelt “${t}”; these are similar spellings.`;
  const named = typeof a?.relaxed?.left === 'string' && a.relaxed.left.trim() ? a.relaxed.left.trim() : null;
  const left = named ?? leftOut(t, q);
  const retry = named ? false : typeof a?.relaxed?.retry === 'boolean' ? a.relaxed.retry : droppedLabel(t, hits) !== q;
  // Round 412: only a genus's spelling was put right, and a half-corrected name was printed as if it were one ("Showing
  // results for “Welwitschia mirablis”"): the name found is said instead, where it is of that genus.
  const found = hits[0]?.name;
  if (near && retry && found && fold(words(found)[0]) === fold(words(q)[0])) return hits.length === 1 ? `Nothing matched “${t}” as written. The nearest spelling is ${found}.` : `Nothing matched “${t}” as written. These are similar spellings, ${found} first.`;
  const lead = retry
    ? `Nothing matched “${t}” as written. Showing results for “${q}”`
    : `Searched for “${q}”${left ? `, leaving out “${left}”` : ''}`;
  return near ? `${lead}; no name is spelt that way, so these are similar spellings.` : `${lead}.`;
}

const fmt = (n: number) => n.toLocaleString('en-GB');
/**
 * How many hits the front page's search asks for first, and how many each "Show more" asks for (round eighty). Each hit
 * shown is one more read of the bucket for the server, six at a time (the Worker's limit on connections waiting at once),
 * and a common word's hits lie all over the index: 60 hits were ten waves of reads, most of a cold search's two seconds.
 * Thirty fill a desktop's screen twice and a phone's five times.
 */
export const SEARCH_PAGE = 30;
export const SEARCH_MORE = 60;
/**
 * The count above a catalogue search's rows (round eighty; review-w 2, review-p 3): "60 matches of 48,361" was said
 * where 60 was the server's cap and Echeveria alone has 220. `loaded` hits are on the page; `total` is how many species
 * answer (undefined where the server did not say); `kept`, how many of them the server can list (undefined when all
 * can); `shown`, the loaded hits a chip leaves (the chip filters what is loaded); `of`, the reference's size.
 */
export function countSentence(o: { loaded: number; shown: number; total?: number; kept?: number; of: number; chip: boolean }): string {
  const { loaded, shown, total, of, chip } = o;
  const word = (n: number) => (n === 1 ? 'match' : 'matches');
  if (chip) {
    const all = total !== undefined && total > loaded ? `, of the first ${fmt(loaded)} of ${fmt(total)} matches` : `, of ${fmt(loaded)} ${word(loaded)}`;
    return `${fmt(shown)} with the chip on${shown === loaded ? '' : all}`;
  }
  if (total === undefined) return loaded >= SEARCH_PAGE ? `The first ${fmt(loaded)} matches of ${fmt(of)}` : `${fmt(loaded)} ${word(loaded)} of ${fmt(of)}`;
  if (total <= loaded) return `${fmt(total)} ${word(total)} of ${fmt(of)}`;
  return `${fmt(loaded)} of ${fmt(total)} matches`;
}
/**
 * What follows the rows when more answer than are loaded: how many "Show more" brings (null when none can be listed),
 * and what to say when the rest cannot be listed (`narrow`: the server keeps the first `kept` of a word too common to
 * list all of; or the count is not known).
 */
export function moreOf(o: { loaded: number; total?: number; kept?: number }): { more: number | null; narrow: string | null } {
  const { loaded, total, kept } = o;
  const listable = kept ?? total;
  const more = listable !== undefined && listable > loaded ? Math.min(SEARCH_MORE, listable - loaded) : null;
  if (more) return { more, narrow: null };
  if (total !== undefined && total <= loaded) return { more: null, narrow: null };
  if (total !== undefined) return { more: null, narrow: `The first ${fmt(loaded)} of ${fmt(total)} are listed: type more of the name, or another word, to narrow it.` };
  return loaded >= SEARCH_PAGE ? { more: null, narrow: 'More match: type more of the name, or another word, to narrow it.' } : { more: null, narrow: null };
}
/**
 * A region of origin a query names (round eighty; review-w 6: "cape provinces" gave no list and no way forward), said
 * before the link to the Origin grouping's row of the broad region it is part of. A species is grouped there by where
 * most of its native regions fall, so the row is the way to the region's neighbours, not a list of the region alone.
 */
export function regionSentence(r: { name: string }): string {
  return `“${r.name}” is a region of origin; in the Origin grouping it is part of`;
}

/**
 * The older name a catalogue hit was found by, when the words typed are not the hit's own name nor one of its common names
 * but one of its older names (round eighty-one; review-w 5: "Sansevieria trifasciata" listed Dracaena trifasciata with
 * nothing to say why, and "Lobivia" thirty species of four other genera). Null when the hit's own name, a common name, its
 * family or its regions take the words. The words are read as the search reads them (`rankedWords`), each the start of
 * a word, every one from the same older name; of two words or more, the first begins the older name's genus. The older
 * names are the hit's own (`syn`, then those searched but not shown, then Kew's), as the search holds them.
 */
export function olderNameOf(typed: string, hit: Searchable): string | null {
  const qs = rankedWords(typed).filter((w) => !RANK_MARKERS.has(w));
  if (!qs.length) return null;
  const begins = (ws: string[]) => qs.every((q) => ws.some((w) => w.startsWith(q)));
  const olderNames = [...(hit.syn ?? []), ...(hit.older ?? []), ...(hit.kew ?? [])];
  // The older name that is the words typed, exactly, before any that only begins with them, and before the hit's own words
  // (round eighty-five; outside review A12): "Trichocereus macrogonus" was labelled "older name: Trichocereus macrogonus
  // subsp. sanpedro", which came first in the list, and "Crassula rubens" not at all on Sedum rubens, whose family,
  // Crassulaceae, begins with "crassula". The add form's line asks for the name itself.
  // Read word for word, a tautonym's repeated word kept ("Opuntia opuntia"), which the search's reading sets as one.
  const typedWords = nameWords(typed).filter((w) => !RANK_MARKERS.has(w));
  const exact = olderNames.find((n) => { const ws = nameWords(n).filter((w) => !RANK_MARKERS.has(w)); return ws.length === typedWords.length && ws.every((w, i) => w === typedWords[i]); });
  if (exact) return exact;
  const own = [hit.name, hit.family ?? '', ...(hit.origin ?? [])].flatMap(nameWords);
  if (begins(own)) return null;
  // A common name takes the words only by itself (round eighty-four, the merge; review-w W4): read with the hit's own
  // words, Dracaena trifasciata's "Snake Sansevieria" and its own epithet took "Sansevieria trifasciata", which is its
  // older name, so the row said nothing of it.
  for (const c of [hit.common, ...(hit.commons ?? []), ...(hit.spellings ?? [])]) if (c && begins(nameWords(c))) return null;
  const found = olderNames.filter((n) => {
    const ws = nameWords(n).filter((w) => !RANK_MARKERS.has(w));
    return ws.length > 0 && begins(ws) && (qs.length === 1 || ws[0].startsWith(qs[0]));
  });
  // Of several, the one with the plant's own epithet, whatever its ending (round 442; an outside review: "notocactus" labelled
  // Parodia ottonis "Notocactus araneolarius", the first by the alphabet, where Notocactus ottonis is in the same list).
  const epithet = (n: string) => stem(nameWords(n).filter((w) => !RANK_MARKERS.has(w))[1] ?? ''), its = epithet(hit.name);
  return found.find((n) => nameWords(n).length === 2 && its && epithet(n) === its) ?? found[0] ?? null;
}
/** An epithet without the ending its genus's gender gives it: truncata, truncatus and truncatum are one. */
const stem = (e: string): string => e.replace(/(?:us|um|is|er|a|e)$/, '');

/**
 * A genus typed whole that every row was found by an older name of, and no row is in now (round 439; outside review of 28
 * December 2026, A: "notocactus" listed Parodia with a row's own label and nothing on the genus): the genus as those names
 * spell it, and the genera the rows are in now, in the rows' order, which is by how many answer. Null for anything else. It
 * is said of the rows and never that the genus is retired: a genus Kew accepts may have no species here yet (rule 3).
 * `kew`: every row is a plant Kew's file accepts, by its page's key, so whose placing it is can be said (the reviewer's reply 140).
 * `other`: one of the names is GBIF's own for its key, which can be the newer one (Avonia, which Kew has in Anacampseros).
 * `aside`: how many rows are there for an epithet spelt so and are not counted in the rest (round 457; an outside review: "sophronitis"
 * said nothing of Cattleya, for Epidendrum sophronitis and Maxillaria sophronitis stand first and have no name in the genus).
 */
export function olderGenusOf(typed: string, all: readonly Searchable[]): { genus: string; now: string[]; other: boolean; kew: boolean; aside?: number } | null {
  const qs = nameWords(typed);
  if (qs.length !== 1) return null;
  const its = (n: string) => nameWords(n)[0] === qs[0], inIt = (h: Searchable) => [...(h.syn ?? []), ...(h.older ?? []), ...(h.kew ?? [])].find(its);
  const hits = all.filter((h) => inIt(h) || !nameWords(h.name).slice(1).includes(qs[0])), held = hits.map(inIt);
  if (!hits.length) return null;
  if (!held.every(Boolean) || hits.some((h) => its(h.name))) return null;
  const now = new Map<string, number>();
  for (const h of hits) { const g = genusOf(h.name); now.set(g, (now.get(g) ?? 0) + 1); }
  return { genus: genusOf(held[0]!), ...(all.length > hits.length ? { aside: all.length - hits.length } : {}), kew: hits.every((h) => /^k\d/.test(String((h as { key?: unknown }).key ?? ''))), other: hits.some((h) => !!(h as { gname?: string }).gname && its((h as { gname?: string }).gname!)), now: [...now].sort((a, b) => b[1] - a[1]).map(([g]) => g) };
}
/** The sentence up to the genera they are in: "These plants have older names in Notocactus; Kew places them in Parodia." */
export const olderGenusLead = (o: { genus: string; other: boolean; kew: boolean; aside?: number }, all: number): string => {
  const n = all - (o.aside ?? 0);
  if (o.aside) return `${n === 1 ? 'One' : n.toLocaleString('en-GB')} of these plants ${o.other ? (n === 1 ? 'also has a name' : 'also have names') : n === 1 ? 'has an older name' : 'have older names'} in ${o.genus}; ${o.kew && !o.other ? `Kew places ${n === 1 ? 'it' : 'them'} in ` : n === 1 ? 'here it is in ' : 'here they are in '}`;
  return o.other ? (n === 1 ? `This plant also has a name in ${o.genus}, and here it is in ` : `These plants also have names in ${o.genus}, and here they are in `)
    : `${n === 1 ? 'This plant has an older name' : 'These plants have older names'} in ${o.genus}; ${o.kew ? `Kew places ${n === 1 ? 'it' : 'them'} in ` : n === 1 ? 'here it is in ' : 'here they are in '}`;
};
/** As the box says it, on one line: three genera at most, and how many more. */
export function olderGenusNote(typed: string, hits: readonly Searchable[]): string | null {
  const o = olderGenusOf(typed, hits);
  if (!o) return null;
  const more = o.now.length - 3, few = o.now.slice(0, 3), last = more > 0 ? `${more} more` : few.length > 1 ? few.pop()! : '';
  return `${olderGenusLead(o, hits.length)}${few.join(', ')}${last ? ` and ${last}` : ''}.`;
}

/** The genus's own row where every plant found is in one genus now (round 442): what was meant by the older genus, one press away. */
export function olderGenusRow(typed: string, hits: readonly Searchable[]): { label: string; sub: string; href: string } | null {
  const o = hits.length > 1 ? olderGenusOf(typed, hits) : null;
  return o?.now.length === 1 ? { label: o.now[0], sub: o.aside ? `the genus the plants with older names in ${o.genus} are in now` : `the genus these plants are in now`, href: `/genus/${slugify(o.now[0])}` } : null;
}

/**
 * The name of a page merged into the hit by the owner's decision that a catalogue hit was found by (round eighty-three:
 * "Echeveria peacockii" listed Dudleya pulverulenta first and Echeveria desmetiana second, each "older name: Echeveria
 * peacockii", with nothing to say that the old page went into the second): the name, when the words typed are it typed as
 * a name (`mergedTyped`, the rule that put the hit first), so the row says "Echeveria peacockii is merged into this
 * page". Null otherwise, and for a hit whose own name the words are.
 */
export function mergedOf(typed: string, hit: Searchable): string | null {
  const names = Array.isArray(hit.merged) ? hit.merged.filter((n): n is string => typeof n === 'string') : [];
  if (!names.length) return null;
  const qs = rankedWords(typed).filter((w) => !RANK_MARKERS.has(w));
  const own = nameWords(hit.name).filter((w) => !RANK_MARKERS.has(w));
  if (qs.length === own.length && qs.every((q, i) => own[i] === q)) return null;
  const at = mergedTyped({ mergedWords: names.map((n) => nameWords(n).filter((w) => !RANK_MARKERS.has(w))) }, qs)[0];
  return at === undefined ? null : names[at];
}

/** The words a row says of a hit found by the name of a page merged into it (`mergedOf`). */
export const mergedSentence = (name: string) => `${name} is merged into this page`;

/**
 * The name of the hit's record by another author that a catalogue hit was found by (round eighty-two; review 1's 3:
 * "Sempervivum montanum" listed "Sempervivum tectorum · older name: Sempervivum montanum", where the record's name is S.
 * montanum Sibth. & Sm., and S. montanum, Linnaeus's, is a page of its own, listed first). The index keeps such names apart
 * (`hom`), and the search reaches the hit by one only as a name typed (`homTyped`), so it is said as what it is: the name
 * with the authors the record writes after it, as the species page's "Under another author" line writes it, or with "no
 * author in the record". `name` is the name alone, for the page's `?was=`. Null when the hit was not found so, or when
 * `olderNameOf` names an older name of its own.
 */
export function homonymOf(typed: string, hit: Searchable & { homBy?: string[][] }): { name: string; text: string } | null {
  const names = hit.hom ?? [];
  if (!names.length || olderNameOf(typed, hit)) return null;
  const qs = rankedWords(typed).filter((w) => !RANK_MARKERS.has(w));
  const at = homTyped({ homWords: names.map((n) => nameWords(n).filter((w) => !RANK_MARKERS.has(w))) }, qs)[0];
  if (at === undefined) return null;
  const name = names[at];
  const by = (hit.homBy?.[at] ?? []).filter((a) => typeof a === 'string' && a.trim());
  return { name, text: by.length ? by.map((a) => `${name} ${a.trim()}`).join(' and ') : `${name}, with no author in the record` };
}

/**
 * A catalogue or picker row found by GBIF's name for the page's own key, where Kew's name heads the page (the index's
 * `gname`), as the row says it (round eighty-six; review-w W1, review-p P10): the species page says "is GBIF's name for
 * this plant", and the row said "older name", which for the stapeliads is false (Ceropegia alstonii is Bruyns's 2017
 * combination, newer than Hoodia alstonii).
 */
export const gbifNameWords = (name: string) => `GBIF's name for this plant: ${name}`;
/** The older name a hit was found by is GBIF's name for its key (`gname`). */
export const isGbifName = (older: string | null | undefined, hit: { gname?: string }) => !!older && !!hit.gname && nameWords(older).join(' ') === nameWords(hit.gname).join(' ');

/**
 * The search limit's one sentence (UX-5 amendment 13; round 273): the front page, the bar's box and /search each said it
 * their own way, two rounding the wait down ("1 minute" for 100 seconds) and one up. One limit (the server's `search`
 * count, which /search asks through /api/search too), one sentence, the wait rounded up to whole minutes, never under one.
 * `wait` is the server's Retry-After in seconds; with none, a minute.
 */
export function limitSentence(wait: number | null | undefined): string {
  const m = Math.max(1, Math.ceil((wait != null && wait > 0 ? wait : 60) / 60));
  return `Too many searches from this network. Try again in ${m} minute${m > 1 ? 's' : ''}.`;
}

/**
 * What a row says of the older name it was found by. A name below the page's own species ("Rubia peregrina subsp.
 * requienii") may be a part Kew accepts within it or a synonym, and a row holds no word on which, so it is said as what it
 * is by its words alone, never as an older name (round 381; the reviewer's reply 91, 5). The page it opens says which.
 */
export const olderRowWords = (older: string, accepted: string): string => (belowOwn(older, accepted) ? `${older}, a subspecies or variety name filed under this species` : `older name: ${older}`);

/**
 * Why a search listed a species whose name is not what was typed (round 370): the older name, GBIF's name, the merged
 * page or another author's name it was found by; empty where the name shown answers the words. The box's row and the
 * results page say it alike: the page listed Onoclea orientalis for "monstra" with nothing to say why.
 */
export function foundBy(typed: string, h: Parameters<typeof homonymOf>[1] & { gname?: string }): string {
  const merged = mergedOf(typed, h);
  if (merged) return mergedSentence(merged);
  const older = olderNameOf(typed, h);
  if (older) return isGbifName(older, h) ? gbifNameWords(older) : olderRowWords(older, h.name);
  const homonym = homonymOf(typed, h);
  return homonym ? `older name under another author: ${homonym.text}` : '';
}
