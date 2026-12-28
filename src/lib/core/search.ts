/**
 * Species search over the index. A query is words; each word must begin some
 * word of the entry (its name, common names, family, origins), in any order,
 * so "cop cin", "cinerea copiapoa" and "silver cactus" all find Copiapoa
 * cinerea. When nothing matches at all, each query word of four letters or
 * more is allowed one typing error (a swapped, missing, extra or wrong
 * letter) against the start of a word of a name (never of a family or a
 * place: round sixty-three, N3), so "Conophitum" still finds
 * Conophytum; the relaxed pass is only ever a fallback, so a correct spelling
 * never sees near misses beside its hits. Ranking (`group`, `closeness`):
 * a name typed as a name, the genus first; an older name typed as one; one
 * common name holding every word; then the other matches; within each, the
 * nearest, an exact name, whole words and the headline, and among common
 * names the name's place, its spelling and the photographs, before the
 * alphabet (round sixty-nine; triage-68 N2). Before all of it, one species where an everyday name is typed whole
 * (`everydayFirst`; round 355).
 */
import { originNames } from '$dossier/former-names';

export interface Searchable {
  name: string;
  common?: string;
  /** Every other English common name (round sixty): searched as `common` is. */
  commons?: string[];
  family?: string;
  origin?: string[];
  /** Older names for the same species, as binomials: a label's "Haworthia attenuata" finds Haworthiopsis attenuata (round thirty-one, 3). */
  syn?: string[];
  /** Every other older name of species rank, past the six of `syn`, searched as they are (round sixty-seven; triage-66 N1). */
  older?: string[];
  /**
   * Kew's older names for the plant (its dossier's `name.kew.synonyms`) that `syn` and `older` do not hold, never shown
   * (round eighty; review-d 5: "Echinocactus chrysacanthus" and Aloe framesii's "Aloe amoena" found nothing, "Lavandula
   * officinalis" only Salvia lavandulacea). Read only as a name typed (`kewTyped`): two words or more, the first the
   * name's genus written in full. Absent in an index built before, and where there is none.
   */
  kew?: string[];
  /**
   * The record's older names spelt as another species' accepted name of the reference, by another author (round
   * eighty-two; review 1's 3: "Sempervivum tectorum · older name: Sempervivum montanum", where the record's name is S.
   * montanum Sibth. & Sm. and the page S. montanum is Linnaeus's): never in `syn` or `older`, read only as a name typed,
   * as `kew` is (`homTyped`), after every older name of the species itself, and said as another author's name
   * (`homonymOf` of `$lib/ui/ref/searched`). Absent in an index built before, and where there is none.
   */
  hom?: string[];
  /**
   * The names of the pages merged into this one by the owner's decision (round eighty-three; the index's `merged`): a
   * name typed as a name puts this page first among the pages that hold it (`mergedTyped`, `olderOrder`), and the row
   * says it is merged here. Each is one of the species' older names too, where its words are read. Absent in an index
   * built before, and where there is none.
   */
  merged?: string[];
  /**
   * The other spellings of the shown names, searched as a common name is and never shown (round sixty-nine; triage-68
   * N2): "Bluemink" pooled "Blue mink", and "blue mink" found nothing. Absent in an index built before.
   */
  spellings?: string[];
  /** How many photographs the species has: the last tie-break among common names before the alphabet (round sixty-nine; triage-68 N2). */
  photos?: number;
  /**
   * How many of iNaturalist's observations are marked captive or cultivated for the species (the species list's count; round
   * eighty-five, outside review A14): growers' own measure of which species a name means, a tie-break before the
   * photographs ("saffron" is Crocus sativus, grown 359 times, before Elaeodendron croceum, 65, whose page has more
   * photographs). Absent in an index built before, and for a page the list does not count: then the photographs decide.
   */
  grown?: number;
}

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/**
 * Apostrophes are taken out before the split, as `nameKey` takes them out (round sixty-nine; triage-68 N2, R46-4): split
 * there, "Devil's backbone" was "devil s backbone", and "devils backbone" found it only by a similar spelling, third.
 * `postings.ts` reads words the same way.
 */
export const APOSTROPHES = /['’‘`ʼ]/g;
const words = (s: string) => fold(s).replace(APOSTROPHES, '').split(/[^a-z0-9]+/).filter(Boolean);

/** A word read from its start, as the exact pass reads every word. */
const EXACT = (q: string, w: string) => w.startsWith(q);
/**
 * A typed word's singular, as the start of a word, when it reads as an English plural (round eighty-one; review-c 2:
 * "hens and chicks", the usual American name of Sempervivum, answered two Echeverias and no Sempervivum, whose names are
 * "Hen-and-chicks"): "hens" is "hen", "bushes" "bush", "lilies" "lil" (lily); never a word of under four letters or one
 * ending in -ss, -us or -is ("moss", "cactus", "iris"). "Irises" is "iris" (round 426). Always a start of the word typed, so whatever the word typed
 * begins, its singular begins too, and the key files' candidates for the singular hold every hit
 * (`$core/search-files`). Null when the word reads as no plural.
 */
export function singularStart(w: string): string | null {
  if (w.length < 4 || !w.endsWith('s') || /(?:ss|us|is)$/.test(w)) return null;
  const s = w.endsWith('ies') ? w.slice(0, -3) : /(?:sh|ch|x|z|ss|us|is|o)es$/.test(w) ? w.slice(0, -2) : w.slice(0, -1);
  return s.length >= 3 ? s : null;
}
/**
 * The words a typed word may be the English plural of, the likeliest first (round 426): "lilies" is "lily" ("lilie" next),
 * "strawberries" "strawberry", "roses" "rose", "irises" "iris", "tomatoes" "tomato". Spelling alone decides none of them:
 * `singularRead` takes the first the reference holds. Empty where the word reads as no plural, as in `singularStart`.
 */
export function singulars(w: string): string[] {
  if (w.length < 4 || !w.endsWith('s') || /(?:ss|us|is)$/.test(w)) return [];
  const less = (n: number) => w.slice(0, -n);
  const all = w.endsWith('ies') ? [`${less(3)}y`, less(1)] : /(?:sh|ch|x|z|ss)es$/.test(w) ? [less(2), less(1)] : /[os]es$/.test(w) ? [less(1), less(2)] : [less(1)];
  // The second is a rarer spelling, so never one of three letters ("roses" is no "ros").
  return all.filter((s, i) => s.length >= (i ? 4 : 3));
}
/** Whether `w` is the singular of the plural typed. */
const singularOf = (q: string, w: string) => singulars(q).includes(w);
/**
 * The exact pass's reading of a common name's words for a query of two words or more: a typed plural also begins its
 * singular ("hens and chicks" holds "Hen-and-chicks"). Only for common names, never a scientific name ("Lithops" is no
 * "lithop-"), and only where the query is a phrase: one word alone is read as its singular whole (`singularRead`).
 */
const EXACT_PLURAL = (q: string, w: string) => { if (w.startsWith(q)) return true; const s = singularStart(q); return !!s && w.startsWith(s); };
/** How a common name's words are matched: as `match`, and in the exact pass of a phrase, plurals as their singular too. */
const commonMatch = (match: (q: string, w: string) => boolean, qs: readonly string[]) => (match === EXACT && qs.length > 1 ? EXACT_PLURAL : match);
/** The start a query word's key files are read under (round eighty-one): its singular in a phrase (`commonMatch`), else the word. */
export const readStart = (w: string, qs: readonly string[]): string => (qs.length > 1 ? (singularStart(w) ?? w) : w);

/** Damerau–Levenshtein distance capped at 2, on a prefix of `w` the length of `q` (plus or minus one). */
function nearPrefix(q: string, w: string): boolean {
  if (w.startsWith(q)) return true;
  if (q.length < 4) return false;
  for (const len of [q.length - 1, q.length, q.length + 1]) {
    if (len < 1 || len > w.length) continue;
    if (edit1(q, w.slice(0, len))) return true;
  }
  return false;
}
/** True when a and b are within one edit (insert, delete, replace, or adjacent swap). */
function edit1(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    // one replacement, or one adjacent swap
    if (a.slice(i + 1) === b.slice(i + 1)) return true;
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }
  // one insertion or deletion
  return a.length < b.length ? a.slice(i) === b.slice(i + 1) : a.slice(i + 1) === b.slice(i);
}

export interface Prepared<T> {
  item: T;
  nameWords: string[];
  /**
   * The family's and the places' words: matched only as typed, in either pass, never by a similar spelling (round
   * sixty-three, N3: "aloe" was one letter from the start of "Algeria", and "Aloe Verra" answered Drimia noctiflora).
   */
  placeWords: string[];
  /** The family's own words, matched whole, or from their start by a typed word of `FAMILY_START` letters or more: "plant" is no start of Plantaginaceae (round sixty-eight), "aizoac" is (round sixty-nine). */
  familyWords: string[];
  /**
   * Every genus of the reference, folded, shared by every entry prepared together: a typed word that is one is never the
   * start of a family (round seventy; triage-69 N2, S-F6). The whole index's, from `prepare`'s caller where only some
   * entries are prepared (the server's postings); otherwise the genera of the entries prepared.
   */
  genera: ReadonlySet<string>;
  /** The common names' words alone. */
  commonWords: string[];
  /**
   * Each common name's words, kept apart, the headline's first when there is one: a query's words that fall to the common
   * names must all sit in one of them (round sixty-seven; triage-66 N2: "snake plant" answered Yarrow first, by its
   * "Snake's grass" and its "Nosebleed plant").
   */
  commonNames: string[][];
  /** Whether `commonNames[0]` is the headline (`common`). */
  headed: boolean;
  /** How many of `commonNames` a page shows (`common`, then `commons`); the rest are searched only (`spellings`). */
  shownCommon: number;
  /** Each common name as written, folded, apostrophes out and spaces closed up, in `commonNames`' order: a name written as typed wins a tie ("bleeding heart" is "Bleeding heart" before "Bleeding-heart"). */
  commonTexts: string[];
  /** Every word of the entry (name, common names, places, older names), for the order's whole-word test. */
  wordSet: ReadonlySet<string>;
  /** Each older name's words (`syn`, then `older`), kept apart: the words of a query that fall to the synonyms must all sit in one of them. */
  synWords: string[][];
  /** How many of `synWords` are the shown older names (`syn`); the rest are search-only (`older`). */
  shownSyn: number;
  /**
   * Each of Kew's older names' words (`kew`), kept apart: read only by `kewTyped`, never as words of the entry, so a query
   * reaches the species through one only when it types the whole name, the genus in full first (round eighty).
   */
  kewWords: string[][];
  /** Each of the record's names by another author (`hom`)'s words, kept apart: read only by `homTyped`, as `kewWords` by `kewTyped` (round eighty-two). */
  homWords: string[][];
  /** Each name of a page merged into this one (`merged`)'s words, kept apart: read only by `mergedTyped` (round eighty-three). */
  mergedWords: string[][];
  /** The species' own epithet, folded: a species that keeps the epithet of an older name typed comes first (round sixty-nine; triage-68 N1). */
  epithet: string;
  sortKey: string;
}

/**
 * Words a grower writes between the parts of a name that are not themselves words of it: the rank markers in every
 * spelling growers use (var., v., subsp., ssp., subspecies, variety, f., fo., forma, cv.), and the hybrid sign written
 * "x" (the "×" is not a letter, so the tokeniser drops it already). "Aloe x nobilis" found nothing while "Aloe × nobilis"
 * found the species (round sixty; the corpus review, 3). Like the older ones, a marker is a word while it is the last
 * thing typed ("aloe v" is Aloe variegata on its way). The label qualifiers "cf." and "aff." are skipped as "x" is:
 * "Copiapoa cf. cinerea" found nothing, since "cf" begins no word of any name (round sixty-two; the corpus review, 6).
 */
export const RANK_MARKERS: ReadonlySet<string> = new Set(['var', 'v', 'variety', 'subsp', 'ssp', 'subspecies', 'f', 'fo', 'forma', 'cv', 'x', 'cf', 'aff', 'nr', 'cfr']);
/**
 * The label qualifiers, skipped as "x" is: "cf.", "aff.", and the spellings the name reader knows (`names.ts`), "nr." and
 * "cfr." (round sixty-two; the verification review's search 7: "Copiapoa nr. cinerea" found nothing while "Copiapoa cf.
 * cinerea" found the species). "near" and "vel" ("vel aff.") are English words too, so they are skipped only where they
 * are a qualifier (`looseQualifier`).
 */
const QUALIFIERS: ReadonlySet<string> = new Set(['cf', 'aff', 'nr', 'cfr']);
/** The markers skipped between the words of a name, never ending its species part: the hybrid sign and the qualifiers. */
const SKIPPED: ReadonlySet<string> = new Set(['x', ...QUALIFIERS]);
/** The markers that end a name's species part (all but the skipped ones): what follows one is a variety, a form or a cultivar. */
const RANKS: ReadonlySet<string> = new Set([...RANK_MARKERS].filter((m) => !SKIPPED.has(m)));
/**
 * "sp.", "spp." and "nov." end a name as a rank does, and are no word of it (round sixty-two; the corpus review, 6): "Aloe
 * sp." answered Aloe speciosa, Aloe spicata and Aloe × spinosissima, unlabelled. Dropped once a word precedes them,
 * unless one is the last thing typed with no full stop ("aloe sp" is a speciosa on its way).
 */
const OPEN: ReadonlySet<string> = new Set(['sp', 'spp', 'nov']);

/**
 * A quoted text, single or double, straight or curly ("Echeveria 'Perle von Nurnberg'", "Echeveria elegans ‘Rainbow’",
 * or still being typed with no closing quote): a cultivar, not words of any species' name, so dropped by the retry
 * (round sixty). Not by the first search: a phone writes "Copiapoa ’cinerea’" with curly quotes for no cultivar at all,
 * and found the species that way before. An apostrophe inside a word ("law's") is not a quote: an opening quote follows
 * a space or starts the text.
 */
const QUOTED = /(^|\s)['"‘’“”][^'"‘’“”]*(?:['"‘’“”](?=[\s.,;:)]|$)|$)/gu;
/**
 * A quoted text that begins with a capital is a cultivar in the first search too ("Echeveria 'Lola'"): searched as words,
 * its spelling picked a species ("lola" is one edit from "lila", the start of lilacina) and the retry never fired. A
 * phone's quotes around an epithet are lower case ("Copiapoa ’cinerea’"), so that still finds the species (round
 * sixty-one; the corpus review, 3).
 */
const CULTIVAR = /(^|\s)['"‘’“”]\p{Lu}[^'"‘’“”]*(?:['"‘’“”](?=[\s.,;:)]|$)|$)/gu;
/** The first token of a pasted author citation that may follow any complete name: a bracket, "&", "ex", "et" ("et al."). */
const CITES = /^(?:[(&]|ex$|et$|al\.?$)/u;
/** A capitalised abbreviation ("Phil.", "N.E.Br.", "L.", "St."). */
const ABBREVIATION = /^\p{Lu}[\p{L}\p{M}'’-]*\.[\p{L}\p{M}.'’-]*$/u;
/** A word ending in "." ("l.", "mill.", "hort. ex lem." typed on a phone; but also "st." and a sentence's full stop). */
const DOTTED = /^[\p{L}\p{M}.'’-]+\.$/u;
const bare = (t: string) => fold(t).replace(/[^a-z0-9]+/g, '');
/** A token with a letter or digit that is no marker: a word of a name. */
const nameWord = (t: string) => { const b = bare(t); return !!b && !RANK_MARKERS.has(b) && !OPEN.has(b); };
/**
 * "near" after a word of the name and before another ("Copiapoa near cinerea"), and "vel" before "aff." or "cf." ("vel
 * aff."): qualifiers the name reader knows, skipped by the search and never counted as words left out (round sixty-two;
 * the verification review's search 7). Anywhere else they are words.
 */
function looseQualifier(tokens: string[], i: number): boolean {
  const b = bare(tokens[i]);
  if (b === 'vel') return i < tokens.length - 1 && QUALIFIERS.has(bare(tokens[i + 1]));
  return b === 'near' && i < tokens.length - 1 && tokens.slice(0, i).some(nameWord);
}
/** A token with letters of which the search reads none ("вера", "サボテン"): the tokeniser keeps only a to z and digits. */
const unread = (t: string) => /\p{L}/u.test(t) && !words(t).length;

/**
 * A quoted text is a cultivar only after a name word (round sixty-two; the corpus review, 1): `"Aloe vera"`, typed the
 * way a search engine is asked, was dropped whole, and the page said nothing in the reference matches it. Quotes around
 * the whole query are punctuation, and the text inside is searched.
 */
const dropQuoted = (q: string, re: RegExp) => q.replace(re, (m: string, lead: string, at: number) => (q.slice(0, at + lead.length).split(/\s+/).some(nameWord) ? `${lead} ` : m));

/**
 * A query as a grower pastes it, with what is not a word of any name taken out (round sixty; the corpus review, 3; the
 * self-review, 15): an author citation after the epithet ("Copiapoa cinerea (Phil.) Britton & Rose", "Lithops lesliei
 * N.E.Br."), up to the next rank marker, whose epithet may carry its own; a quoted cultivar that begins with a capital,
 * after a name word; "sp.", "spp." and "nov."; and, with `quotes` (the retry), any quoted text after a name word. Tokens,
 * as written.
 */
export function cleanQuery(q: string, quotes = false): string[] {
  const tokens = dropQuoted(q, quotes ? QUOTED : CULTIVAR).split(/\s+/).filter(Boolean);
  const out: string[] = [];
  // `lower`: the word that completed the name was written in lower case, as an epithet is, so a capitalised word after
  // it is an author ("Copiapoa cinerea Britton & Rose"), where after "Cape Provinces" or "Aloe Vera" it is not. Only an
  // epithet of four letters or more: "of", "the" and "and" are not epithets, and "String of Pearls" lost "Pearls" as an
  // author (round sixty-one; the corpus review, 1). Its first letter is read past a leading "×" ("Aloe ×nobilis Baker").
  // `ranked`: a rank marker was read in this name, so the word that completed it is an epithet whatever its length.
  let names = 0, need = 2, author = false, lower = false, ranked = false, word = false, cultivar = false;
  tokens.forEach((t, i) => {
    const b = bare(t);
    if (cultivar) return;
    // What follows "cv." is a cultivar, never words of a species: "Echeveria cv. Lola" was read as "Echeveria lola" and
    // answered Echeveria lilacina by a similar spelling (round sixty-two; the verification review's search 8, A7). Left
    // out as a quoted cultivar is, and said; a trailing "cv" is still a word being typed.
    if (b === 'cv' && word && i < tokens.length - 1) { cultivar = true; return; }
    if (RANKS.has(b)) { author = false; names = 0; need = 1; ranked = true; out.push(t); return; }
    if (OPEN.has(b) && word && (t.endsWith('.') || i < tokens.length - 1)) { author = false; names = 0; need = 1; ranked = true; return; }
    if (author) return;
    if (QUALIFIERS.has(b)) { out.push(t); return; } // skipped as "x" is, and no part of the name's count (round sixty-two; the corpus review, 6)
    if (looseQualifier(tokens, i)) return;
    // A dotted word, or a capitalised abbreviation of four characters or fewer ("St.", "Mt.", "L."), starts a citation
    // only after an epithet or a rank: "Lily of St. James" was searched as "lily of", and "String of pearls." (a
    // phone's double space) as "string of" (round sixty-two; the corpus review, 5; A7). A longer abbreviation ("Phil.",
    // "N.E.Br.") is an author after any complete name, as before.
    const epithet = lower || ranked;
    if (names >= need && (CITES.test(t) || (ABBREVIATION.test(t) && ([...t].length > 4 || epithet)) || (DOTTED.test(t) && epithet) || (lower && /^\p{Lu}/u.test(t)))) { author = true; return; }
    out.push(t);
    // After a hybrid sign ("x", "×") the name starts again: the token after it is the other parent's genus, or its
    // abbreviation ("G."), never an author, and "Aloe vera x G. batesiana" was answered as plain Aloe vera, with no
    // "Showing results for" (round sixty-one; the corpus review, 2; round sixty-two: corpus 4, A7).
    if (!b || b === 'x') { names = 0; need = 1; lower = false; ranked = false; return; }
    names++;
    word = true;
    lower = b.length >= 4 && /^\p{Ll}/u.test(t.replace(/^[^\p{L}]+/u, ''));
  });
  return out;
}

/**
 * A hybrid formula: a hybrid sign with a name word before it and, after it, another parent: a capitalised word or an
 * abbreviation ("Gasteria x Aloe", "Aloe vera x G. batesiana"), or two words ("aloe vera x gasteria batesiana"). It names
 * no one species: "Gasteria x Aloe" matched a Gasteria through its older name Aloe disticha, unlabelled (round sixty-two;
 * the corpus review, 4). The search answers it with the retry on the first parent, labelled. A sign followed by one
 * word in lower case is a named nothospecies ("Aloe x nobilis") and is searched.
 */
function isFormula(tokens: string[]): boolean {
  for (let i = 1; i < tokens.length - 1; i++) {
    const b = bare(tokens[i]);
    if (b && b !== 'x') continue;
    if (!tokens.slice(0, i).some(nameWord)) continue;
    const after = tokens.slice(i + 1).filter(nameWord);
    if (!after.length) continue;
    if (/^\p{Lu}/u.test(after[0].replace(/^[^\p{L}]+/u, '')) || after.length >= 2) return true;
  }
  return false;
}

/** The query's tokens as typed, but a qualifier written "near" or "vel" (`looseQualifier`). */
const typedTokens = (q: string) => { const ts = q.split(/\s+/).filter(Boolean); return ts.filter((_, i) => !looseQualifier(ts, i)); };
/** The query's words as typed, every one (a marker apart): what a reading may have dropped. */
const typedWords = (q: string) => typedTokens(q).flatMap(words).filter((w) => !RANK_MARKERS.has(w));

/** The query's words as the search reads them: cleaned (`cleanQuery`), folded, split on anything but a letter or digit. Shared by the search and its postings, so the two read one query. */
export const queryTokens = (q: string): string[] => {
  const tokens = cleanQuery(q);
  if (isFormula(tokens)) return [];
  const ws = tokens.flatMap(words);
  // A reading that dropped words and left a single letter is no name ("E. 'Perle von Nürnberg'" answered every genus
  // beginning with E, where "E. cv. Perle von Nürnberg" answered nothing): the retry's rule (round sixty-two; corpus 10d).
  if (ws.filter((w) => !RANK_MARKERS.has(w)).join('').length < 2 && droppedWords(q, ws)) return [];
  return ws;
};
// A word in a script the search cannot read is a word left out too, and said (round sixty-two; the verification review's
// search 9: "Aloe вера" answered every Aloe with no "Showing results for").
const droppedWords = (q: string, used: string[]) => { const u = new Set(used); return typedWords(q).some((w) => !u.has(w)) || typedTokens(q).some(unread); };
/** A token shaped like a citation: an abbreviation ("L.", "Haw."), a word ending in a full stop, or a single letter. */
const citationShaped = (t: string) => ABBREVIATION.test(t) || DOTTED.test(t) || bare(t).length === 1;

/**
 * The whole query, when the botanical reading drops some of its words: its words but the markers and "sp.", tried first
 * against the common names alone (round sixty-two; B2). "Black eyed Susan" was read as "Black eyed" with an author, and
 * answered a Black-eyed pea beside the black-eyed Susans, while "black eyed susan" did not. Null when nothing is dropped.
 */
export function wholeReading(q: string): string[] | null {
  const used = new Set(queryTokens(q));
  // Not a citation-shaped token the botanical reading left out: "Aloe vera L." was matched whole by an English name with
  // a word beginning with "l" ("Lily of the desert"), and lost its "Showing results for" (round sixty-two; the
  // verification review's search 18). "sp.", "spp." and "nov." only where the botanical reading kept them as words, so
  // the whole reading's words always include the botanical one's and the postings' candidates hold every hit ("sp.
  // Black eyed Susan" answered nothing through the postings and the Rudbeckia from the whole index; search 15).
  const kept = typedTokens(q).filter((t) => !(citationShaped(t) && words(t).some((w) => !used.has(w))));
  const all = [...new Set(kept.flatMap(words).filter((w) => !RANK_MARKERS.has(w) && (!OPEN.has(w) || used.has(w))))];
  return all.length && all.some((w) => !used.has(w)) ? all : null;
}
/** Whether one common name holds every word, each beginning a word of it (round sixty-seven; triage-66 N2: never words of two names). */
const inCommon = (p: Prepared<unknown>, ws: string[], match: (q: string, w: string) => boolean = commonMatch(EXACT, ws)) => p.commonNames.some((cn) => ws.every((x) => cn.some((w) => match(x, w))));

/**
 * The shape of a genus followed by capitalised words: an unquoted cultivar ("Haworthia Big Band", "Crassula Gollum",
 * "Echeveria Lola"), but also a capitalised epithet ("Aloe Vera", "Aloe Verra") and a common name in title case ("St
 * Johns Wort"). The shape alone decides nothing (round sixty-two; the verification review's search 1 and 2: read as a
 * cultivar, it switched off typo tolerance and answered "St Johns Wort" as "St"). It only makes the similar-spelling pass
 * stricter for the capitalised words (`capitalWords`), and, when nothing answers at all, lets the search route try the
 * first word as a genus (`genusReading`). The first word is written in full, with a capital and no full stop.
 */
export function cultivarShape(q: string): boolean {
  const ts = cleanQuery(q).filter((t) => bare(t));
  return ts.length >= 2 && /^\p{Lu}\p{Ll}+$/u.test(ts[0]) && nameWord(ts[1]) && /^\p{Lu}/u.test(ts[1]) && !RANK_MARKERS.has(bare(ts[1]));
}
/**
 * The words of the capitalised tokens after the first, for a query of `cultivarShape`: in the similar-spelling pass each
 * is matched as a whole word, within one edit, never against the start of a longer one. "Aloe Verra" is Aloe vera and
 * "Crassula Ovatta" Crassula ovata (one edit from the whole epithet), while "Echeveria Lola" is no Echeveria lilacina:
 * "lola" is one edit from "lila", the start of lilacina, not from any whole word (round sixty-two; the verification
 * review's search 1; A7).
 */
function capitalWords(q: string): Set<string> | null {
  if (!cultivarShape(q)) return null;
  const ts = cleanQuery(q).filter((t) => bare(t));
  return new Set(ts.slice(1).filter((t) => /^\p{Lu}/u.test(t.replace(/^[^\p{L}]+/u, ''))).flatMap(words));
}
/**
 * The genus a query of `cultivarShape` is answered by when nothing else answers it, neither the query nor its retry: its
 * first word, which the search route keeps only when it is a genus of the reference, by the answer's own names (round
 * sixty-two; the verification review's search 1 and 2; A7). Null for any other shape.
 */
export function genusReading(q: string): string | null {
  if (!cultivarShape(q)) return null;
  return cleanQuery(q).filter((t) => bare(t))[0] ?? null;
}
/** Whether `genus` (a genus of the reference) is the first word of a `genusReading`: the same word, or one typing error away when it has four letters or more ("Echeverai Lola"). */
export function genusOfReading(typed: string, genus: string): boolean {
  const a = bare(typed), b = bare(genus);
  return a === b || (a.length >= 4 && edit1(a, b));
}

/**
 * The words a query was answered by, when the reading that answered it dropped some of what was typed (an author, a
 * quoted cultivar, "sp."), so the page can say "Showing results for …" (round sixty-two; B2: "whenever words were
 * dropped, the answer carries X-Search-Relaxed naming the words used"). Null when nothing was dropped, or when the
 * whole query answered as a common name. `hits` are the answer's; a whole-reading answer is recognised by its first
 * hit, since every hit of that reading has every typed word in its common names and no hit of the botanical one does.
 */
export function droppedLabel(q: string, hits: Searchable[]): string | null {
  const used = queryTokens(q);
  if (!hits.length || !droppedWords(q, used)) return null;
  const whole = wholeReading(q);
  if (whole && inCommon(prepare([hits[0]])[0], whole)) return null;
  const text = labelTokens(q).map((t) => (t === '×' ? t : t.replace(/^[^\p{L}\p{N}×]+|[^\p{L}\p{N}.]+$/gu, ''))).filter(Boolean).join(' ');
  return text || null;
}
/** The tokens a reading searched, as written: the cleaned query without a word the search cannot read. */
const labelTokens = (q: string) => cleanQuery(q).filter((t) => !unread(t));
/**
 * What a reading left out of the query, as typed: the author, the cultivar, "sp.", a word it cannot read. The front page
 * says "Searched for “Copiapoa cinerea”, leaving out “Phil.”" rather than "Nothing matched “Copiapoa cinerea Phil.” as
 * written", which was untrue: the name matched (round sixty-two; the verification review's search 3). For a label from
 * `droppedLabel` only; a retry (`relaxedQuery`) is a query that matched nothing as written.
 */
export function leftOut(q: string): string | null {
  const kept = labelTokens(q);
  const left: string[] = [];
  let k = 0;
  for (const t of q.split(/\s+/).filter(Boolean)) {
    if (k < kept.length && kept[k] === t) k++;
    else left.push(t);
  }
  return left.join(' ').trim() || null;
}

/**
 * The first reading of `search` alone (round seventy-seven): the whole query against each common name, when the
 * botanical reading would drop words (`wholeReading`); null when the query has no such reading. The key files answer it
 * from a light word's candidates when the query's botanical words are all too common to list ($core/search-files).
 */
export function wholeHits<T extends Searchable>(prepared: Prepared<T>[], q: string, limit = Infinity): T[] | null {
  const whole = wholeReading(q);
  if (!whole) return null;
  return collect(prepared.filter((p) => inCommon(p, whole)), whole, EXACT, false, typedText(q)).slice(0, limit).map((h) => h.p.item);
}
/**
 * The hits of `search`'s first two readings alone (round seventy-seven): the whole query as one common name, then the
 * query's own words as typed, a trailing rank marker kept as a word; never the readings after (the marker dropped, a
 * similar spelling). The key files answer "cape var" from the light word "var" when it finds anything this way.
 */
export function readingHits<T extends Searchable>(prepared: Prepared<T>[], q: string, limit = Infinity): T[] {
  const qs = rankedWords(q);
  if (!qs.length) return [];
  const exact = EXACT;
  const typed = typedText(q);
  const whole = wholeReading(q);
  if (whole) {
    const common = collect(prepared.filter((p) => inCommon(p, whole)), whole, exact, false, typed);
    if (common.length) return common.slice(0, limit).map((h) => h.p.item);
  }
  return collect(prepared, qs, exact, false, typed).slice(0, limit).map((h) => h.p.item);
}
/** The text a query is compared with in the tie-break of a common name written as typed (`commonTie`). */
export const typedOf = (q: string) => typedText(q);

/** Whether an answer's hits came by a similar spelling: the exact pass found none of them (the near pass runs only then). */
export function nearAnswer(q: string, hits: Searchable[]): boolean {
  return hits.length > 0 && !hasExact(prepare(hits), q);
}

/** Small words that never end a name's first two words. */
const RETRY_SMALL: ReadonlySet<string> = new Set(['a', 'an', 'and', 'at', 'by', 'de', 'del', 'des', 'du', 'for', 'in', 'la', 'le', 'of', 'on', 'or', 'the', 'to', 'with']);
/**
 * The words of a sentence that are no word of a name (round eighty-four; review-s S12: a pasted sentence, "this is the
 * one my grandmother grew", was retried as "this is" and answered thistles): a retry made of any of them, or of
 * `RETRY_SMALL`'s, is not made.
 */
const SENTENCE_WORDS: ReadonlySet<string> = new Set(['i', 'me', 'my', 'we', 'us', 'our', 'you', 'your', 'he', 'she', 'his', 'her', 'it', 'its', 'they', 'them', 'their', 'this', 'that', 'these', 'those', 'is', 'are', 'was', 'were', 'be', 'been', 'am', 'has', 'have', 'had', 'do', 'does', 'did', 'can', 'will', 'would', 'what', 'which', 'who', 'how', 'why', 'when', 'where', 'not', 'no', 'so', 'as', 'if', 'but', 'from', 'into', 'just', 'got', 'any', 'some']);
/**
 * The query retried when nothing matches it: its first two words before any rank marker, "sp." or quoted cultivar
 * ("Copiapoa cinerea var. columna-alba" is "Copiapoa cinerea", "Echeveria cv. Perle" and "Echeveria 'Perle von Nurnberg'"
 * are "Echeveria"), as written; the genus alone for a genus followed by capitalised words (`cultivarShape`); the first
 * parent of a hybrid formula. Null when that is the query itself (round sixty; the corpus review, 3: the page then says
 * "Showing results for …").
 */
export function relaxedQuery(q: string): string | null {
  const kept: string[] = [];
  const tokens = cleanQuery(q, true);
  const trim = (t: string) => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  // One token is one word: "victoriae-reginae" was counted as two, and the page said "Showing results for “Agave
  // victoriae”", a species that does not exist (round sixty-one; the corpus review, 6). A genus followed by capitalised
  // words is retried on its first two words like any query, so "Mammillaria Spinosissima Un Pico" is the species; the
  // genus alone is the search route's last reading (`genusReading`; round sixty-two, the verification review's search 1).
  tokens.some((t, i) => {
    const b = bare(t);
    if (RANKS.has(b) || OPEN.has(b)) return true;
    // A hybrid sign with a name word on both sides ends the retry, which is then the first parent: skipping it retried
    // "Gasteria x Aloe" as "Gasteria Aloe", a name nobody wrote (round sixty-two; the corpus review, 4).
    if (!b || SKIPPED.has(b)) return !QUALIFIERS.has(b) && kept.length > 0 && tokens.slice(i + 1).some(nameWord);
    kept.push(trim(t));
    return kept.length >= 2;
  });
  if (!kept.length) return null;
  // Not a common name cut after a small word: "Lily of St. James" was retried as "Lily of" and answered every lily, and
  // "Rose of Jericho" as "Rose of" (round sixty-seven; triage-66 N8, S-B10).
  if (kept.length === 2 && RETRY_SMALL.has(bare(kept[1]))) return null;
  if (kept.some((w) => SENTENCE_WORDS.has(bare(w)))) return null;
  const relaxed = kept.join(' ');
  // Not a single letter ("E. cv. Perle" retried as "E" and answered every genus beginning with it): a genus abbreviation
  // is a name only with its epithet (round sixty-one; the corpus review, 8).
  if (bare(relaxed).length < 2) return null;
  const a = rankedWords(q), b = rankedWords(relaxed);
  return a.length === b.length && a.every((w, i) => w === b[i]) ? null : relaxed;
}

/**
 * The readings a query is tried at when nothing answers it, neither as written, nor by one typing error, nor by its retry
 * (round eighty-four; review-s S10: "lithops lesleyi" and "sansiveria", two letters off, found nothing, not even Lithops or
 * the Sansevieria-named Dracaenas): its last word read from fewer of its letters, as a name still being typed is read, one
 * fewer, two fewer and three fewer, then its first four. A typing error past those letters is then no error: "lithops lesl"
 * is Lithops lesliei, and "sans" the Dracaenas once called Sansevieria. Only a last word of five letters or more, a word
 * of the name as the search reads it (`rankedWords`), and never one of a query the botanical reading drops words from (an
 * author, a cultivar: the retry reads those). The search route asks them in order and keeps the first that answers, and
 * the answer says which letters it read ("Showing results for …").
 */
/*
 * Round eighty-six (review S's S2): a query of two words or more is read from fewer letters only when its first word is a
 * genus of the reference (`isGenus`, where the caller knows them): "false roselle" was read as "false rose" and answered
 * Selaginella lepidophylla, the false rose of Jericho, and the picker asked "Did you mean Selaginella lepidophylla?" for
 * the African rosemallow's English name. A phrase with no word of a scientific name is a common name, not a name being
 * typed; "lithops lesleyi" still reads as "lithops lesl".
 */
export function shorterReadings(q: string, isGenus?: (word: string) => boolean): string[] {
  // Not a nothogenus typed with its sign ("x Gasteraloe", "× Gasteraloe"; round eighty-five, review-s S6): a hybrid genus
  // the reference does not hold is not a typing error, and its first letters answered Solidago and Salvia.
  if (/^\s*(?:×|x\s)/i.test(q)) return [];
  const ws = rankedWords(q);
  if (!ws.length || ws.length > 3 || RANK_MARKERS.has(ws[ws.length - 1]) || wholeReading(q) || ws.some((w) => SENTENCE_WORDS.has(w) || RETRY_SMALL.has(w))) return [];
  const last = ws[ws.length - 1];
  if (last.length < 5) return [];
  if (ws.length >= 2 && isGenus && !isGenus(ws[0])) return [];
  // A plural nothing answers, as its singular first (round 426), so the answer never says letters no one wrote ("blueberr").
  const ones = ws.length === 1 ? singulars(last) : [];
  const lens = [...new Set([last.length - 1, last.length - 2, last.length - 3, 4])].filter((n) => n >= 4 && n < last.length);
  return [...new Set([...ones, ...lens.map((n) => [...ws.slice(0, -1), last.slice(0, n)].join(' '))])];
}

/**
 * The genus a misspelt first word means (round eighty-five; review-s S6: "mamilaria" answered Cocos nucifera and
 * Pelargonium crassicaule, "euforbia obesa" nothing): the one genus of the reference nearest to it, two letters off at
 * most (one for a word of under seven letters), when no other genus is as near. Null for a word that is a genus, of
 * under five letters, or near two genera alike. The search route reads the query again with it, and says so.
 */
export function nearestGenus(word: string, genera: Iterable<string>): string | null {
  const w = fold(word).replace(/[^a-z-]/g, '');
  if (w.length < 5) return null;
  const cap = w.length >= 7 ? 2 : 1;
  let at = cap + 1;
  let near: string[] = [];
  for (const g of genera) {
    const x = fold(g);
    if (x === w) return null;
    if (Math.abs(x.length - w.length) > cap) continue;
    const d = distance(w, x, cap);
    if (d < at) { near = [g]; at = d; } else if (d === at && !near.includes(g)) near.push(g);
  }
  if (at > cap || !near.length) return null;
  if (near.length === 1) return near[0];
  // Of two as near, the one the word typed is with letters left out ("mamilaria" is Mammillaria with two l and m written
  // once, where Maxillaria has another letter), when exactly one is.
  const dropped = near.filter((g) => isSubsequence(w, fold(g)));
  return dropped.length === 1 ? dropped[0] : null;
}
const isSubsequence = (a: string, b: string) => { let i = 0; for (const c of b) if (c === a[i]) i++; return i === a.length; };

/** A name or a query as written, for the tie-break of a name written as typed: folded, apostrophes out, a trailing full stop off, spaces closed up. */
const typedText = (s: string) => fold(s).replace(APOSTROPHES, '').replace(/\.+\s*$/, '').replace(/\s+/g, ' ').trim();
/** An epithet's stem, so a transfer that changed its ending ("variegatus", "variegata") still keeps it, as `index-entry.ts` reads one. */
const epithetStem = (w: string) => w.replace(/(?:us|um|a|is|e|es|i)$/, '');
/**
 * From how many letters a typed word matches a family from its start (round sixty-nine; triage-68 N2, S-F2, R46-4):
 * whole words only, round sixty-eight's rule, left "aizoac", "asparagac" and "cactace" finding nothing; six letters
 * keep "plant" (five) out of Plantaginaceae, so "snake plant" is still Dracaena alone.
 */
export const FAMILY_START = 6;
/**
 * A family is matched from its start only by a word that is neither a genus of the reference nor a whole word of the
 * entry's name (round seventy; triage-69 N2, S-F6): 81 genera of the live index begin their family's name (Crassula,
 * Euphorbia, Protea, Bursera, Strelitzia, Commelina, Dioscorea, Verbena, Zingiber, …), so "Crassula elegans" answered
 * Echeveria elegans, Echeveria harmsii and Sedum acre after the species, "Bursera" three Boswellia, and the headline
 * "Giant Crassula" Aeonium undulatum. Of 1,109 queries made of those genera, their species and their headlines, 73
 * answer otherwise in their first five. Matched whole, a family is a family whatever the word.
 */
const familyMatch = (p: Prepared<unknown>, q: string) => (q.length >= FAMILY_START && !p.genera.has(q) && !p.nameWords.includes(q) ? p.familyWords.some((w) => w.startsWith(q)) : p.familyWords.includes(q));
/** Every genus of a list of entries, folded as the search reads a word: what `prepare` reads a family's start against. Exported for the server, which prepares only some of the index for a request. */
export function searchGenera(items: Iterable<Pick<Searchable, 'name'>>): Set<string> {
  const out = new Set<string>();
  for (const e of items) { const g = words(e.name)[0]; if (g) out.add(g); }
  return out;
}

export function prepare<T extends Searchable>(items: T[], genera: ReadonlySet<string> = searchGenera(items)): Prepared<T>[] {
  return items.map((item) => {
    // The pooled spellings after every shown name, so a shown name's place comes first (round sixty-nine; triage-68 N2).
    const texts = [...(item.common ? [item.common] : []), ...(item.commons ?? []), ...(item.spellings ?? [])].filter((t) => words(t).length);
    const commonNames = texts.map(words);
    const nameWords = words(item.name);
    const familyWords = words(item.family ?? '');
    // An area's former names too (round 313): "turkey" finds a species native to Türkiye.
    const placeWords = originNames(item.origin ?? []).flatMap(words);
    const commonWords = commonNames.flat();
    const synWords = [...(item.syn ?? []), ...(item.older ?? [])].map((x) => words(x).filter((w) => !RANK_MARKERS.has(w)));
    const shownSyn = (item.syn ?? []).length;
    const kewWords = (item.kew ?? []).map((x) => words(x).filter((w) => !RANK_MARKERS.has(w))).filter((g) => g.length >= 2);
    const homWords = (item.hom ?? []).map((x) => words(x).filter((w) => !RANK_MARKERS.has(w))).filter((g) => g.length >= 2);
    const mergedWords = (Array.isArray(item.merged) ? item.merged : []).filter((x) => typeof x === 'string').map((x) => words(x).filter((w) => !RANK_MARKERS.has(w))).filter((g) => g.length >= 2);
    return {
      item,
      nameWords,
      placeWords,
      familyWords,
      genera,
      commonWords,
      commonNames,
      headed: !!item.common && words(item.common).length > 0,
      shownCommon: [item.common ?? '', ...(item.commons ?? [])].filter((t) => words(t).length).length,
      commonTexts: texts.map(typedText),
      synWords,
      shownSyn,
      kewWords,
      homWords,
      mergedWords,
      epithet: nameWords[1] ?? '',
      wordSet: new Set([...nameWords, ...commonWords, ...familyWords, ...placeWords, ...synWords.flat()]),
      // A nothogenus sorts under its genus, past its sign, as the rows do (`withoutSign` of `$core/names`; round eighty-one, H to S).
      sortKey: fold(item.name.replace(/×\s*/g, '').replace(/\s+/g, ' ').trim())
    };
  });
}

/**
 * Rank: 0 every query word starts a name word, the first one the genus; 1 name words only; 2 mixed; 3 other fields
 * only. A query word not in the name or the other fields may come from an older name, but every such word must come
 * from the same older name: "aloe margaritifera" found Tulista pumila through two of its synonyms, Aloe x and
 * Haworthia margaritifera, which is a name nobody wrote (round thirty-three, 13). So too the words that fall to the
 * common names come from one common name, never two (round sixty-seven; triage-66 N2: "natal plum" was answered by a
 * place's "Natal" and Plumbago, "snake plant" by two of Yarrow's names). A family or a place is matched as typed whatever
 * `match` forgives: a similar spelling is a typing error in a name, and read against names only (round sixty-three, N3:
 * "Aloe Verra" answered Drimia noctiflora, "aloe" one letter from its range's "Algeria" and "verra" one from its older
 * name's "Vera-duthiea").
 */
function rank(p: Prepared<unknown>, qs: string[], match: (q: string, w: string) => boolean): number | null {
  // Or one of Kew's older names typed as a name (round eighty): the species is then a hit of the older names' group.
  // Or a name of the record by another author typed as a name (round eighty-two), in the same group, after the rest.
  // Or the name of a page merged into this one typed as a name (round eighty-three), in the same group, before the rest.
  // Or a common name typed closed up, or in parts where the name is one word (round 396).
  return rankWords(p, qs, match) ?? (kewTyped(p, qs).length || homTyped(p, qs).length || mergedTyped(p, qs).length || closedTyped(p, qs) ? 3 : null);
}
/** From how many letters words closed up are read as an everyday name: "zzplant" is seven. */
export const CLOSED_MIN = 6;
/** Whether a name is the words typed with its spaces and hyphens left out, or put in: the whole name and the whole query, never a part of either. */
export const closedName = (cn: readonly string[], qs: readonly string[]): boolean => {
  if (cn.length === qs.length || (cn[0]?.length ?? 0) < 2) return false;
  const joined = qs.join('');
  return joined.length >= CLOSED_MIN && cn.join('') === joined;
};
/**
 * Whether a common name is the words typed closed up, or spaced otherwise (round 396; the outside review of 24 December
 * 2026, C 10: "snakeplant" answered Nassauvia serpens of the Falkland Islands, "Snakeplant", and never Dracaena
 * trifasciata, "Snake plant"). A word that is a genus is the genus. The key files' search reads the candidates for it (`$core/search-files`).
 */
export const closedTyped = (p: Pick<Prepared<unknown>, 'commonNames' | 'genera'>, qs: readonly string[]): boolean => !(qs.length === 1 && p.genera.has(qs[0])) && p.commonNames.some((cn) => closedEnd(cn, qs));
/** Whether the closed-up names a species is found by all begin with a word of two letters ("St John's wort"; round 396). */
const closedShort = (p: Prepared<unknown>, qs: readonly string[]) => !p.commonNames.some((cn) => cn.some((w, i) => w.length > 2 && closedName(cn.slice(i), qs)));
/** The same, or a name that ends with it where one word is typed: "christmascactus" is the end of "False Christmas cactus". */
export const closedEnd = (cn: readonly string[], qs: readonly string[]): boolean => closedName(cn, qs) || (qs.length === 1 && cn.some((_, i) => i > 0 && closedName(cn.slice(i), qs)));
/**
 * Kew's older names (their places in `kewWords`) a query types as a name (round eighty; review-d 5): two words or more,
 * the first the name's genus in full, every word but the last a whole word of the name, the last the start of one ("Aloe
 * amoena", "Lavandula offic"). As typed only, never by a similar spelling, and never by a word alone: a query of one word
 * is no older name typed, as `olderTyped` says. So every name a query can reach this way has the query's first word as
 * its genus, which is how the key files hold them (`$core/search-files`, the `@` keys).
 */
export function kewTyped(p: Pick<Prepared<unknown>, 'kewWords'>, qs: string[]): number[] {
  return typedName(p.kewWords, qs);
}
/**
 * The record's names by another author (their places in `homWords`) a query types as a name, by `kewTyped`'s rule (round
 * eighty-two): never by a word alone or a similar spelling, so "montanum" is no longer Sempervivum tectorum. The key files
 * hold their words where they held them in `syn` and `older` (`$core/postings`), so every candidate is read as before.
 */
export function homTyped(p: Pick<Prepared<unknown>, 'homWords'>, qs: string[]): number[] {
  return typedName(p.homWords, qs);
}
/**
 * The names of the pages merged into this one (their places in `mergedWords`) a query types as a name, by `kewTyped`'s
 * rule (round eighty-three): two words or more, the genus in full first, every word but the last whole, the last the
 * start of one; never by a word alone or a similar spelling. "Echeveria peacockii" and "Echeveria peac" are Echeveria
 * desmetiana's, merged into it, before Dudleya pulverulenta's, which Kew's file holds it under.
 */
export function mergedTyped(p: Pick<Prepared<unknown>, 'mergedWords'>, qs: string[]): number[] {
  return typedName(p.mergedWords ?? [], qs);
}
function typedName(groups: string[][], qs: string[]): number[] {
  const out: number[] = [];
  if (qs.length < 2) return out;
  groups.forEach((g, at) => {
    if (g[0] !== qs[0]) return;
    for (let i = 1; i < qs.length; i++) if (i < qs.length - 1 ? !g.includes(qs[i]) : !g.some((w) => w.startsWith(qs[i]))) return;
    out.push(at);
  });
  return out;
}
function rankWords(p: Prepared<unknown>, qs: string[], match: (q: string, w: string) => boolean): number | null {
  const cm = commonMatch(match, qs);
  let inName = 0, genus = false;
  let left: string[] | null = null; // the words neither the name nor a place takes
  for (const q of qs) {
    let n = false;
    for (const w of p.nameWords) if (match(q, w)) { n = true; break; }
    if (n) {
      inName++;
      if (match(q, p.nameWords[0])) genus = true;
      continue;
    }
    let place = false;
    // A family is matched whole, a place from its start: "snake plant" put Chelone glabra second, "snake" from its
    // "Snakehead" and "plant" from the start of Plantaginaceae (round sixty-eight; the owner's check of round sixty-seven).
    // A family from its start too once the word has six letters (`FAMILY_START`; round sixty-nine; triage-68 N2).
    // Not by a genus of the reference or a word of the entry's own name (`familyMatch`; round seventy, triage-69 N2).
    if (familyMatch(p, q)) place = true;
    else for (const w of p.placeWords) if (w.startsWith(q)) { place = true; break; }
    if (place) continue;
    // No word of the entry can take q: stop here (round fifty-eight).
    if (!someWord(p.commonWords, q, cm) && !p.synWords.some((g) => someWord(g, q, match))) return null;
    (left ??= []).push(q);
  }
  const found = inName === qs.length ? (genus ? 0 : 1) : inName ? 2 : 3;
  if (!left) return found;
  // The words the common names take, all from one of them; what is left, from one older name.
  if (oneOlder(p, left, match)) return found;
  for (const cn of p.commonNames) {
    const rest = left.filter((q) => !someWord(cn, q, cm));
    if (!rest.length || oneOlder(p, rest, match)) return found;
  }
  return null;
}
function someWord(ws: string[], q: string, match: (q: string, w: string) => boolean): boolean {
  for (const w of ws) if (match(q, w)) return true;
  return false;
}
function oneOlder(p: Prepared<unknown>, qs: string[], match: (q: string, w: string) => boolean): boolean {
  for (const g of p.synWords) if (qs.every((q) => someWord(g, q, match))) return true;
  return false;
}

/**
 * The order of a reading's hits (round sixty-seven; triage-66 N2, N8). First the name typed as a name (rank 0: every
 * word in the name, the genus first); then an older name typed as one (every word in one older name, its genus first:
 * "Opuntia longispina" is Airampoa corrugata before the species with a variety of that name); then the common names,
 * each read whole (one name holds every word: "cape aloe" is Aloe ferox, "Cape aloe", before an aloe of the Cape
 * Provinces); then the other ranks. Within a group: a near hit by its distance from what was typed, the nearest first
 * ("Ceropegia pica" is C. picta before C. dicapuae); among older names typed, the page the name's own page was merged
 * into (round eighty-three), then a species that holds the name exactly, then the one that keeps the name's epithet, then
 * one that shows the name itself (`olderOrder`); then a name that is
 * exactly the query, the headline first ("onion" is Allium cepa, "Onion", before Albuca's "Sea-onion"; "fig" is Ficus
 * carica, "Fig"); then a hit whose every word is a whole word typed; then one whose headline holds every word; among
 * the common names' hits, the name's place among the species' names, a name written as typed, more photographs
 * (`commonTie`); then the alphabet.
 */
const Group = { Name: 0, Older: 1, Common: 2, NameWords: 3, Mixed: 4, Other: 5 } as const;
function group(p: Prepared<unknown>, qs: string[], r: number, match: (q: string, w: string) => boolean): number {
  if (r === 0) return Group.Name;
  // A binomial at least, every word but the last written in full: "coco plum" is no older name "Cocos plumosa" typed,
  // and Chrysobalanus icaco, "Coco plum", comes first; one word is no older name typed either ("cactus" is not every
  // species once a Linnaean Cactus, nor "mango" Garcinia mangostana, once Mangostana garcinia).
  if (olderTyped(p, qs, match).length || kewTyped(p, qs).length || homTyped(p, qs).length || mergedTyped(p, qs).length) return Group.Older;
  const cm = commonMatch(match, qs);
  for (const cn of p.commonNames) if (holds(cn, qs, cm)) return Group.Common;
  if (closedTyped(p, qs)) return Group.Common;
  return r === 1 ? Group.NameWords : r === 2 ? Group.Mixed : Group.Other;
}
/** The older names (their places in `synWords`) a query of two words or more is typed as: every word but the last in full, the genus first. */
function olderTyped(p: Prepared<unknown>, qs: string[], match: (q: string, w: string) => boolean): number[] {
  const out: number[] = [];
  if (qs.length < 2) return out;
  p.synWords.forEach((g, at) => {
    if (!g.length || !match(qs[0], g[0])) return;
    let ok = true;
    for (let i = 0; i < qs.length && ok; i++) ok = i < qs.length - 1 ? g.includes(qs[i]) : someWord(g, qs[i], match);
    if (ok) out.push(at);
  });
  return out;
}
/**
 * The order among hits by an older name typed as one (round sixty-nine; triage-68 N1, S-F1, R46-3): first a species
 * that keeps the typed name's epithet, its ending aside ("Aloe variegata" is Gonialoe variegata before Aloe vera, which
 * holds the name among its search-only ones; "Aloe varieg", still being typed, too); then, either way, a species that
 * shows the name before one that holds it only for the search ("Euporteria senilis" is Eriosyce senilis before
 * Cephalocereus senilis). The epithet is the one typed, not a variety's: "Opuntia longispina" is no Opuntia orbiculata
 * for its variety longispina. Since round seventy a name two species hold redirects to neither (`indexMaps`), and the
 * species route's 404 names them in this order.
 */
function olderOrder(p: Prepared<unknown>, qs: string[], match: (q: string, w: string) => boolean): number {
  const t = qs[1], e = p.epithet;
  const keeps = !!e && (epithetStem(e) === epithetStem(t) || (qs.length === 2 && e.startsWith(t)));
  // A species that holds the typed name exactly comes first, and "shows the name" counts only the name itself shown, never
  // a variety of it (round seventy; triage-69 N2, S-F2): "Cornus mascula" put Cornus officinalis, which shows "Cornus
  // mascula var. japonica", before Cornus mas, which holds the name. Of the 37,037 binomial older names of the live index
  // typed exactly, 162 put first a species that holds no such name; 136 now find a holder first, and the other 26 are
  // answered by a name typed as a name ("Nepenthes mira" by Nepenthes mirabilis, "Stramonium datura" by Datura
  // stramonium, the tautonyms by their genus), as they should be. A name still being typed ("Opuntia longisp") is no
  // one's exactly; a shown name of the typed length counts as shown, a shown variety does not.
  // The page a page of that name was merged into, by the owner's decision, comes first of all (round eighty-three): it is
  // where the old name's page went ("Echeveria peacockii" is Echeveria desmetiana, then Dudleya pulverulenta, which Kew's
  // file holds the name under; before, the alphabet put Dudleya first).
  if (mergedTyped(p, qs).length) return -1;
  const typedAt = olderTyped(p, qs, match);
  // A species reached only by a name of its record by another author comes after every species reached by an older name
  // of its own, whatever its epithet (round eighty-two; review 1's 3).
  if (!typedAt.length && !kewTyped(p, qs).length) return 8;
  // Kew's older names typed count as held exactly too (round eighty), and never as shown.
  const exact = typedAt.some((at) => same(p.synWords[at], qs)) || kewTyped(p, qs).some((at) => same(p.kewWords[at], qs));
  const shown = typedAt.some((at) => at < p.shownSyn && p.synWords[at].length === qs.length);
  return (exact ? 0 : 4) + (keeps ? 0 : 2) + (shown ? 0 : 1);
}
/** Whether a name's words hold every query word. */
function holds(ws: string[], qs: string[], match: (q: string, w: string) => boolean): boolean {
  for (const q of qs) if (!someWord(ws, q, match)) return false;
  return true;
}
function same(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
const prefix = (q: string, w: string) => w.startsWith(q);
/**
 * The order within a group, smallest first: an exact name, the headline's first; a hit of whole words; and, among the
 * common names' hits, the headline holding every word. A name typed as a name is never put after another for its
 * common name ("c" is Conophytum before Copiapoa, whatever their headlines).
 */
/**
 * The generic nouns a species is never named by (`englishNames`), as the search reads a word: "bulb", "cactus", "lily" and
 * the rest, a plural "s" allowed; and since round eighty-one the one-word names of a whole genus or family that GBIF's
 * and Wikidata's lists give single species ("Cycad" headed 39 pages of six genera, "Snowdrop" 7 of Galanthus; Wikidata's
 * "Sumac", "Pipevine" and "Flameflower": reviews D5 and the owner's queue). Searched, never shown. "Fig" is not among
 * them: it is Ficus carica's own English name, and "fig" finds it first.
 * Written once, here; /about/how lists them.
 */
export const GENERIC_NOUNS: ReadonlySet<string> = new Set(['bulb', 'buttercup', 'cactus', 'cherry', 'cycad', 'daisy', 'fern', 'flameflower', 'flower', 'grass', 'herb', 'lily', 'orchid', 'palm', 'pipevine', 'plant', 'poppy', 'primrose', 'shrub', 'snowdrop', 'succulent', 'sumac', 'sumach', 'tree', 'vine', 'weed']);
/** A common name that is one generic noun alone, as words (`words`). */
const genericAlone = (cn: string[]) => cn.length === 1 && (GENERIC_NOUNS.has(cn[0]) || (cn[0].endsWith('s') && GENERIC_NOUNS.has(cn[0].slice(0, -1))));
/**
 * How near a hit is. A common name that is one generic noun and nothing more ("Cactus") is no evidence of which species was
 * meant: matched exactly, it comes after every whole-word and headline match, never first (round seventy-two; triage F9:
 * "cactus" answered the two Copiapoa a source calls "Cactus" before every named cactus).
 */
function closeness(p: Prepared<unknown>, qs: string[], g: number): number {
  const c = closenessOf(p, qs, g);
  return c <= 1 && !same(p.nameWords, qs) && !p.synWords.some((s) => same(s, qs)) && !p.kewWords.some((s) => same(s, qs)) && p.commonNames.some((cn) => same(cn, qs)) && p.commonNames.filter((cn) => same(cn, qs)).every(genericAlone) && !headlineHolds(p, qs) ? 3.5 : c;
}
/**
 * Whether the species' own headline holds every word typed as a whole word, within a fuller name (round eighty-four; review-s S2): Galanthus
 * nivalis, "Common snowdrop", which a source also calls plain "Snowdrop", is the snowdrop; Crocus sativus, "Saffron crocus",
 * the saffron; Piper nigrum, "Black pepper", a pepper. Its exact one-word name is then evidence of which species was meant,
 * where for a species whose headline is about something else ("Cape Saffron" for Jamesbrittenia aurantiaca, which no
 * source calls plain "Saffron") a nickname is not.
 */
const headlineHolds = (p: Prepared<unknown>, qs: string[]) => p.headed && p.commonNames[0].length > qs.length && qs.every((q) => p.commonNames[0].includes(q));
/**
 * The singular one typed word is read as, or null (round 426; the outside review: "strawberries" answered Leucadendron
 * modestum alone, "roses" an echeveria, "lilies" an anemone, by one odd name each, where "strawberry", "rose" and "lily"
 * find the plants). It is a genus of the reference ("aloes"), or a whole word of an English name in it. The plural then
 * finds what its singular finds, in its order, and every name that holds the plural itself.
 *
 * Never a word that is itself a genus ("lithops"), or a whole word of a scientific name or a place ("elegans", "Azores").
 * A singular of three letters is read only where no word of the reference goes on past the one typed: "sans" is
 * Sansevieria being typed, and no San Pedro. Every entry it asks holds a word begun by the plural or by the singular, so
 * the key files' candidates decide it as the whole index does (`$core/search-files`).
 */
export function singularRead(prepared: readonly Prepared<unknown>[], qs: readonly string[]): string | null {
  if (qs.length !== 1 || !prepared.length) return null;
  const q = qs[0], ones = singulars(q);
  if (!ones.length || prepared[0].genera.has(q) || prepared.some((p) => ownWord(p, q))) return null;
  const read = ones.find((s) => prepared[0].genera.has(s) || prepared.some((p) => p.commonWords.includes(s))) ?? null;
  return read && read.length < 4 && prepared.some((p) => goesOn(p, q)) ? null : read;
}
/** Whether a word is a whole word of the entry's scientific name, an older one, its family or a place. */
const ownWord = (p: Prepared<unknown>, q: string) => p.nameWords.includes(q) || p.placeWords.includes(q) || p.familyWords.includes(q) || p.synWords.some((g) => g.includes(q));
/** Whether a word of the entry begins with the one typed and goes on past it. */
const goesOn = (p: Prepared<unknown>, q: string) => { for (const w of p.wordSet) if (w.length > q.length && w.startsWith(q)) return true; return false; };
/** The words an answer's names are read by: one plural as the singular its hits hold (`singularRead`), else as typed. */
function askedOf(typed: string, hits: readonly Prepared<unknown>[]): string[] {
  const qs = wholeReading(typed) ?? rankedWords(typed);
  const one = singularRead(hits, qs);
  return one ? [one] : qs;
}
/**
 * Whether a common name is the query itself, a typed plural read as its singular in a phrase (round eighty-four): "hens and
 * chicks" is Sempervivum tectorum's "Hen-and-chicks", exactly, where before it was a name holding the words. Closed up
 * or spaced otherwise, it is the same name (`closedName`; round 396).
 */
function sameName(cn: string[], qs: string[]): boolean {
  if (cn.length !== qs.length) return closedName(cn, qs);
  for (let i = 0; i < cn.length; i++) { if (cn[i] !== qs[i] && !(qs.length > 1 && singularOf(qs[i], cn[i]))) return false; }
  return true;
}
function closenessOf(p: Prepared<unknown>, qs: string[], g: number): number {
  const common = g === Group.Common;
  if (common && p.headed && sameName(p.commonNames[0], qs)) return 0;
  if (same(p.nameWords, qs)) return 1;
  for (const cn of p.commonNames) if (sameName(cn, qs)) return 1;
  for (const s of p.synWords) if (same(s, qs)) return 1;
  for (const s of p.kewWords) if (same(s, qs)) return 1;
  let whole = true;
  // A plural in a phrase is whole as its singular too (round eighty-one; `commonMatch`): "hens" is the "Hen" of "Hen-and-chicks".
  for (const q of qs) if (!p.wordSet.has(q) && !(qs.length > 1 && singulars(q).some((s) => p.wordSet.has(s)))) { whole = false; break; }
  if (whole) return 2;
  if (common && p.headed && holds(p.commonNames[0], qs, prefix)) return 3;
  return 4;
}
/** Edit distance, stopped past `cap`. */
function distance(a: string, b: string, cap = 9): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return Math.min(prev[b.length], cap + 1);
}
/** How far a near hit is from what was typed: per query word, its distance from the nearest whole word of a name (round sixty-seven; triage-66 N8, S-B12). */
function farness(p: Prepared<unknown>, qs: string[]): number {
  const all = [...p.nameWords, ...p.commonWords, ...p.synWords.flat()];
  return qs.reduce((n, q) => n + (all.length ? Math.min(...all.map((w) => distance(q, w))) : 0), 0);
}

/**
 * The words a query is ranked by: a rank marker ("var", "ssp", "f") is not a word unless it is the last, and a repeated
 * word counts once (round fifty-eight). Exported so the server's short path asks exactly what the ranking asks: "f a"
 * and "a a" are ranked as "a", and went the long way while "a" took the short one (round fifty-nine; the corpus reviews).
 */
export function rankedWords(q: string): string[] {
  const all = queryTokens(q);
  return [...new Set(all.filter((w, i) => !(RANK_MARKERS.has(w) && i < all.length - 1)))];
}

/** Whether the exact pass alone finds anything for `q` in `prepared`: a search over the exact candidates that finds nothing exactly asks the near candidates before it trusts a near pass (round fifty-six, 1). */
export function hasExact<T extends Searchable>(prepared: Prepared<T>[], q: string): boolean {
  const qs = rankedWords(q);
  if (!qs.length) return false;
  const whole = wholeReading(q);
  if (whole && prepared.some((p) => inCommon(p, whole))) return true;
  const exact = EXACT;
  if (singularRead(prepared, qs)) return true; // a plural read as its singular is no typing error (round 426)
  for (const p of prepared) if (rank(p, qs, exact) != null) return true;
  if (qs.length > 1 && RANK_MARKERS.has(qs[qs.length - 1])) for (const p of prepared) if (rank(p, qs.slice(0, -1), exact) != null) return true;
  return false;
}

/**
 * The matches for `q`, best first. Empty query: nothing (the caller shows its own default). `typed` stands in for the
 * text as typed in the tie-break of a common name written as typed (`commonTie`); the build passes it for the answers it
 * keeps for a word too common to list (round seventy-seven, `$core/search-files`), and nothing else does.
 */
export function search<T extends Searchable>(prepared: Prepared<T>[], q: string, limit = Infinity, typedAs?: string): T[] {
  // "var." on a label is not a search word either (round thirty-five, R2-3), but only once another word follows it: "f"
  // on its own is Ferocactus being typed, and "aloe var" is a variegata on its way (round thirty-seven, R1-7).
  // A trailing marker is tried as a word first, and dropped when nothing starts with it ("haworthia pumila var" still
  // finds the name the words before it find).
  const qs = rankedWords(q);
  if (!qs.length) return [];
  const exact = EXACT;
  // The whole query against each common name, when the botanical reading would drop words (round sixty-two; B2): every
  // entry it finds has every typed word in one of its common names (round sixty-seven; triage-66 N2). Otherwise the
  // common names are read whole within the one reading, after a name typed as a name (`group`).
  const whole = wholeReading(q);
  const typed = typedAs ?? typedText(q);
  if (whole) {
    const common = collect(prepared.filter((p) => inCommon(p, whole)), whole, exact, false, typed);
    if (common.length) return common.slice(0, limit).map((h) => h.p.item);
  }
  // One plural as its singular (round 426), a name that holds the plural itself among them ("Lilies-of-the-field").
  const one = singularRead(prepared, qs);
  let hits = one ? collect(prepared, [one], (_, w) => w.startsWith(one) || w.startsWith(qs[0]), false, one) : collect(prepared, qs, exact, false, typed);
  const trailingMarker = qs.length > 1 && RANK_MARKERS.has(qs[qs.length - 1]);
  if (!hits.length && trailingMarker) hits = collect(prepared, qs.slice(0, -1), exact, false, typed);
  // A capitalised word after the first of a genus-shaped query is a similar spelling only of a whole word (`capitalWords`).
  const strict = capitalWords(q);
  const loose = strict ? (x: string, w: string) => (strict.has(x) ? w.startsWith(x) || (x.length >= 4 && edit1(x, w)) : nearPrefix(x, w)) : nearPrefix;
  // A word that is a genus of the reference, typed in full, is no typing error: matched as typed in the similar-spelling
  // pass too (round eighty; review-w 11: "Aloe × nobilis", a hybrid the reference does not hold, answered Margaritaria
  // nobilis by "alte-" of an older name and Alocasia sanderiana by "aloc-", each one letter from "aloe"; it now finds
  // nothing as written and is answered by its first parent, Aloe, and says so).
  const genera = prepared[0]?.genera;
  const typedGenus = new Set(genera ? qs.filter((x) => genera.has(x)) : []);
  const near = typedGenus.size ? (x: string, w: string) => (typedGenus.has(x) ? w.startsWith(x) : loose(x, w)) : loose;
  const nearly = (ws: string[]) => byNearestReading(collect(prepared, ws, near, true, typed), ws, near);
  if (!hits.length && qs.some((x) => x.length >= 4)) hits = nearly(qs);
  // The near match too without the marker: "copiapoa cinera var" found the species before the marker was a word (round thirty-eight, R1-10).
  if (!hits.length && trailingMarker && qs.slice(0, -1).some((x) => x.length >= 4)) hits = nearly(qs.slice(0, -1));
  return hits.slice(0, limit).map((h) => h.p.item);
}

type Hits<T> = ReturnType<typeof collect<T>>;
/**
 * The hits of a similar spelling in the order the name meant would give (round 396; the outside review's B 16: "spidr
 * plant" put Chlorophytum krookianum, which a source also calls so, before the spider plant). The name nearest to the words
 * typed is found among the names the hits hold, one letter a word at most, each word of the query a word of that one name;
 * of names as near, the one whose species is most recorded in cultivation. The hits that answer that name as typed then
 * come first, in its own order (`everydayFirst` and the rest), and the others after them as they stood.
 */
function byNearestReading<T>(hits: Hits<T>, qs: string[], match: (q: string, w: string) => boolean): Hits<T> {
  if (hits.length < 2) return hits;
  type Read = { w: string; d: number } | null;
  const read = qs.map(() => new Map<string, Read>());
  /** What a typed word is read as in a name's word: itself where that begins with it, the word one letter off, or as much of it as is typed. */
  const as = (i: number, w: string): Read => {
    let r = read[i].get(w);
    if (r !== undefined) return r;
    const q = qs[i];
    if (w.startsWith(q)) r = { w: q, d: w === q ? 0 : 0.25 };
    else if (!match(q, w)) r = null;
    else if (edit1(q, w)) r = { w, d: 1 };
    else { const part = [q.length, q.length + 1, q.length - 1].map((n) => w.slice(0, n)).find((x) => edit1(q, x)); r = part ? { w: part, d: 1.5 } : null; }
    read[i].set(w, r);
    return r;
  };
  let best: { ws: string[]; d: number; n: number } | null = null;
  for (const h of hits) {
    const n = grownOf(h.p);
    for (const name of [h.p.nameWords, ...h.p.commonNames, ...h.p.synWords]) {
      const ws: string[] = [];
      let d = 0;
      for (let i = 0; i < qs.length; i++) {
        let one: Read = null;
        for (const w of name) { const r = as(i, w); if (r && (!one || r.d < one.d)) one = r; }
        if (!one) break;
        ws.push(one.w); d += one.d;
      }
      if (ws.length === qs.length && (!best || d < best.d || (d === best.d && n > best.n))) best = { ws, d, n };
    }
  }
  if (!best) return hits;
  // A merged page's name is never read by a similar spelling (`mergedTyped`), here as before.
  const was = new Map(hits.map((h) => [h.p.mergedWords?.length ? { ...h.p, mergedWords: [] } : h.p, h.p]));
  const first = collect([...was.keys()], [...new Set(best.ws)], EXACT, false, best.ws.join(' ')).map((h) => ({ ...h, p: was.get(h.p)! }));
  const got = new Set(first.map((h) => h.p));
  return [...first, ...hits.filter((h) => !got.has(h.p))];
}
/**
 * The shown English name of a hit that the words typed are, with one letter wrong a word at most ("peace lilly", "Peace
 * lily"), else null: such words are no misspelt genus, which the search route read them as ("Peuce lilly"; round 396).
 */
export function nearlyNames(typed: string, hit: Searchable): string | null {
  const qs = rankedWords(typed);
  if (!qs.length) return null;
  return [...(hit.common ? [hit.common] : []), ...(hit.commons ?? [])].find((n) => { const ws = words(n); return ws.length === qs.length && ws.every((w, i) => w === qs[i] || (qs[i].length >= 4 && edit1(qs[i], w))); }) ?? null;
}

/**
 * A tie among the common names' hits, broken before the alphabet (round sixty-nine; triage-68 N2, R46-4, S-F4: 70 of the
 * 4,082 headlines, typed as written, answered another species first, "jade plant" Crassula arborescens before C. ovata):
 * the place in `[common, ...commons]` of the name that holds the query, the headline first; then a name written as
 * typed ("bleeding heart" is Lamprocapnos' "Bleeding heart" before Dicentra's "Bleeding-heart", both headlines); then
 * more photographs. Only among the common names' hits: a name typed as a name keeps the alphabet ("c" is Conophytum
 * before Copiapoa, whatever their photographs).
 */
function commonTie(p: Prepared<unknown>, qs: string[], typed: string): [number, number, number, number] {
  let at = p.commonNames.findIndex((cn) => sameName(cn, qs));
  if (at < 0) at = p.commonNames.findIndex((cn) => holds(cn, qs, commonMatch(EXACT, qs)));
  if (at < 0) at = p.commonNames.length;
  const asTyped = p.commonTexts.includes(typed) ? 0 : 1;
  return [at, asTyped, -grownOf(p), -photosOf(p)];
}
/** From how many letters a word typed that several genera answer orders them by their distance from it (`collect`). */
const GENUS_NEAREST = 4;
/** The place of a headline another species of its genus holds with more photographs: after every other holder of the name. */
const SHARED_HEADLINE = 1e6;
const photosOf = (p: Prepared<unknown>) => { const n = (p.item as Searchable).photos; return typeof n === 'number' ? n : 0; };
/** How many times growers record the species (`grown`; round eighty-five), 0 where not counted. */
const grownOf = (p: Prepared<unknown>) => { const n = (p.item as Searchable).grown; return typeof n === 'number' && n > 0 ? n : 0; };
/** Growers' count first, then the photographs, as one number to compare (the larger the better). */
const weightOf = (p: Prepared<unknown>) => grownOf(p) * 1e6 + Math.min(photosOf(p), 999_999);
/** How known a species is, for a genus word's order (`collect`): its English names shown, then its photographs, as one number, the larger the better. */
function known(e: Searchable): number {
  const names = (e.common ? 1 : 0) + (Array.isArray(e.commons) ? e.commons.length : 0);
  const photos = typeof e.photos === 'number' && e.photos > 0 ? Math.min(e.photos, 99_999) : 0;
  // How much growers grow it first (round 176; the review's finding 67.7: "clivia" put Clivia miniata, grown 8,750 times
  // and given no English name, sixth of six, after five species grown 5 to 202 times).
  const grown = typeof e.grown === 'number' && e.grown > 0 ? Math.min(e.grown, 9_999_999) : 0;
  return grown * 1e10 + Math.min(names, 99_999) * 100_000 + photos;
}
/**
 * How many times growers record a species (`grown`) from which a species the query reaches only through its text, an
 * older name's start or a spelling is ranked among the common names' hits, by that count (round 176; the review's finding
 * 67.7: "loquat" put Eriobotrya japonica, grown 18,300 times and given no English name, sixth of six, after "Loquat leaf
 * oak", grown 116 times; "almond" Prunus amygdalus 39th of 40).
 */
export const GROWN_AMONG_NAMES = 1000;
/**
 * A genus's word in its commonest misspelling, two letters out, so past the one letter a similar spelling allows (round 399):
 * "fuschia" answered Halleria lucida, "Tree Fuschia". Only the word typed alone is read so, and the page says which it read.
 */
export const MISSPELT_GENUS: Readonly<Record<string, string>> = { fuschia: 'fuchsia', fuschias: 'fuchsia' };
/* ---------------- an everyday name typed whole (round 355) ---------------- */

/**
 * The rule for a longer name (round 355; Design has yet to confirm it): a species whose shown English name ends with the
 * words typed ("False Christmas cactus", "Golden pothos") comes before the species that hold the words as a whole name,
 * or whose genus the word is, only when it is recorded in cultivation at least `grown` times and `times` as often as the
 * most recorded of those; where a species holds the words whole, the longer name must also be the one its page is headed
 * by. To count whole names alone, make `times` Infinity; nothing else has to change.
 */
export const LONGER_NAME = { grown: 5000, times: 10 } as const;
/**
 * How firmly a page holds a name is its place in the page's own list, which puts the names more sources give first
 * (`englishNames`). Of the species that hold the name typed, one that holds it further down comes before one that holds it
 * higher only when it is recorded in cultivation `times` as often; past the first `first` names it counts only where no
 * species holds it higher, and never for a genus's word. A spelling that is searched and never shown does not count here,
 * unless it is a shown name closed up ("heartleaf philodendron", "Heart-leaf philodendron"). So "sweet william" is Dianthus
 * barbatus, headed "Sweet William", and not the more recorded Phlox paniculata, whose eighth name it is; "japanese laurel"
 * is Aucuba japonica and not Crassula ovata; and "jack in the pulpit", the thirteenth name of Zantedeschia aethiopica, is
 * Arisaema triphyllum.
 *
 * Round 405: a second name, or a page headed by the name's own first word, is nearly as firm, so there `near` times is
 * enough, or `headed` times where the other's page is headed by the name ("old man cactus" stays Cephalocereus senilis):
 * "rose of sharon" is Hibiscus syriacus, whose second name it is (28,017), and not Hypericum calycinum (3,568);
 * "umbrella plant" is Cyperus alternifolius, headed "Umbrella sedge" (3,084), and not Darmera peltata (779). By the count
 * alone "almond" would be Terminalia catappa, "bird cherry" Prunus avium and "japanese laurel" the jade plant.
 */
export const NAME_PLACE = { first: 6, times: 10, near: 3, headed: 5 } as const;
const farMoreGrown = (n: number, than: number) => n >= LONGER_NAME.grown && n >= LONGER_NAME.times * than;

/**
 * How a common name fits the words typed as an everyday name: 'whole', the name itself; 'longer', a shown name that
 * ends with them after a space, since an English name's last words say what the plant is called: "False Christmas
 * cactus" is a Christmas cactus, "Chinese evergreen oak" is no Chinese evergreen, and "Bird-of-paradise tree" no paradise
 * tree. Null for a generic noun ("cactus", "lily"), which names no species.
 *
 * One word is weaker evidence than a phrase, as rounds eighty-one and eighty-four found: it is a species' whole name only
 * where the name its page is headed by holds it too ("honeysuckle" is Lonicera periclymenum, "European honeysuckle", and
 * not the more grown Aquilegia canadensis, "Red columbine", which a source also calls so). For a word that is a genus
 * (`genus`) any shown name of that one word counts: the genus's own species are what it is weighed against.
 */
export function everydayFit(p: Prepared<unknown>, qs: string[], genus = false): 'whole' | 'longer' | null {
  if (!qs.length || genericAlone(qs)) return null;
  // A name of two words or more typed closed up is a phrase, not a word (round 396).
  const counts = (i: number) => qs.length > 1 || closedName(p.commonNames[i], qs) || (genus ? i < p.shownCommon : i === 0 && p.headed) || headlineHolds(p, qs);
  const at = placeOfName(p, qs);
  if (at !== null && !(genus && at >= NAME_PLACE.first) && (counts(at) || p.commonNames.some((cn, i) => sameName(cn, qs) && counts(i)))) return 'whole';
  return p.commonTexts.slice(0, p.shownCommon).some((t) => endsWithWords(t, qs)) ? 'longer' : null;
}
/** The place of the name typed among those the page shows (0 the name it is headed by), closed up or not; null where it shows none. */
function placeOfName(p: Prepared<unknown>, qs: string[]): number | null {
  if (p.headed && commonOf(p.commonNames[0], qs)) return 0;
  const joined = qs.join('');
  const i = p.commonNames.findIndex((cn, k) => k < p.shownCommon && (sameName(cn, qs) || (qs.length > 1 && cn.join('') === joined)));
  return i < 0 ? null : i;
}
/**
 * Whether a page's headline is "Common" and the words typed (round 396; the outside review's A 13 and C 10): "Common lilac"
 * is the lilac, so Syringa vulgaris, recorded in cultivation 31,762 times, comes before Melia azedarach, headed "Lilac",
 * 11,272. Only the headline, and only that word: "Japanese tree lilac" is another plant's name.
 */
const commonOf = (cn: string[], qs: string[]) => cn.length > 1 && cn[0] === 'common' && sameName(cn.slice(1), qs);
/** Whether a name ends with the words typed, begun after a space (never inside a hyphened word). */
function endsWithWords(text: string, qs: string[]): boolean {
  for (let i = text.indexOf(' '); i >= 0; i = text.indexOf(' ', i + 1)) if (sameName(words(text.slice(i + 1)), qs)) return true;
  return false;
}
/**
 * The species an everyday name typed whole puts first (round 355; Design's hand-off of 22 December 2026, stage 0), or null
 * where the order stands as it is. Of the species that hold the name whole, the one most often recorded in cultivation
 * (`grown`, iNaturalist's observations so marked), weighed by how firmly each holds it (`NAME_PLACE`); one that only ends a
 * longer name with it, by `LONGER_NAME`, or where none holds it whole and it is two words or more.
 *
 * A scientific name typed keeps its order: words that are a species' own name with its genus typed whole, or an older name
 * held exactly. A genus typed alone does too, unless a species of another genus is far more grown (`LONGER_NAME`'s
 * figures) and holds the word as its whole English name ("nasturtium" is Tropaeolum majus), or ends a longer one with it
 * and was once named in that genus ("pothos" is Epipremnum aureum, "Golden pothos", once Pothos aureus). The older name
 * is asked because a longer name alone is weak evidence: "Mexican Aster" is Cosmos bipinnatus, which was never an Aster.
 *
 * `today` is the first of the order as it stands without this rule.
 */
function everydayFirst<H extends { p: Prepared<unknown>; g: number; o: number }>(hits: H[], qs: string[], today: H | undefined): H | null {
  const first = everydayHolder(hits, qs, today);
  // Round 426: a name a page holds for the search alone, past those it shows, is thin evidence between two genera, and good
  // evidence between two species of one: "dragon fruit" put four rarely grown Selenicereus before S. undatus, recorded in
  // cultivation 5,847 times to their 242, whose page shows six other names. Nothing is claimed of it: no heading stands over it.
  if (!first || qs.length < 2 || genericAlone(qs)) return first;
  let kept: H | null = null;
  for (const h of hits) if (h.p.nameWords[0] === first.p.nameWords[0] && h.p.commonNames.some((cn, i) => i >= h.p.shownCommon && sameName(cn, qs)) && grownOf(h.p) > (kept ? grownOf(kept.p) : 0)) kept = h;
  return kept && farMoreGrown(grownOf(kept.p), grownOf(first.p)) ? kept : first;
}
function everydayHolder<H extends { p: Prepared<unknown>; g: number; o: number }>(hits: H[], qs: string[], today: H | undefined): H | null {
  const isGenus = qs.length === 1 && !!hits[0]?.p.genera.has(qs[0]);
  if (qs.length > 1 && hits.some((h) => (h.g === Group.Name && h.p.nameWords[0] === qs[0]) || (h.g === Group.Older && h.o < 4))) return null;
  const most = (a: H | null, h: H) => (grownOf(h.p) > (a ? grownOf(a.p) : 0) ? h : a);
  let whole: H | null = null, longer: H | null = null, headedLonger: H | null = null, own: H | null = null;
  const holders: Array<{ h: H; at: number }> = [];
  // One word that is an everyday name of two or more closed up is weighed as that name (round 396).
  const phrase = qs.length > 1 || (!isGenus && hits.some((h) => closedTyped(h.p, qs)));
  for (const h of hits) {
    if (isGenus && h.p.nameWords[0] === qs[0]) { own = most(own, h); continue; }
    const fit = everydayFit(h.p, qs, isGenus);
    if (fit === 'whole') holders.push({ h, at: placeOfName(h.p, qs)! });
    else if (fit === 'longer' && (phrase || (isGenus && h.p.synWords.some((g) => g[0] === qs[0])))) {
      longer = most(longer, h);
      if (h.p.headed && endsWithWords(h.p.commonTexts[0], qs)) headedLonger = most(headedLonger, h);
    }
  }
  const grown = (h: H | null) => (h ? grownOf(h.p) : 0);
  // The firmest holders first, the most recorded of a place before the rest of it; each later place has to be far more recorded.
  let place = -1;
  const firm = (x: { at: number }) => Math.min(x.at, NAME_PLACE.first);
  for (const x of holders.sort((a, b) => firm(a) - firm(b) || grown(b.h) - grown(a.h))) {
    const h = x.h, at = firm(x);
    if (at === place || (at === NAME_PLACE.first && whole)) continue;
    place = at;
    if (!grown(h)) continue;
    if (!whole || grown(h) >= NAME_PLACE.times * grown(whole)) whole = h;
  }
  if (phrase && whole) {
    const enough = (placeOfName(whole.p, qs) === 0 ? NAME_PLACE.headed : NAME_PLACE.near) * grown(whole);
    for (const { h, at } of holders) if ((at === 1 || (at < NAME_PLACE.first && h.p.headed && h.p.commonNames[0][0] === qs[0])) && grown(h) >= Math.max(enough, grown(whole))) whole = h;
  }
  if (isGenus) { const best = grown(longer) > grown(whole) ? longer : whole; return best && farMoreGrown(grown(best), grown(own)) ? best : null; }
  // Never set back what already stands first and is recorded in cultivation as often: "ponytail palm" is Beaucarnea
  // recurvata, whose second name it is, though B. gracilis's page is headed by it. A phrase's first counts only where it holds the name
  // whole; of one word, any does ("houseleek" is Sempervivum tectorum, "House-leek").
  if (today && grown(today) >= grown(whole) && (qs.length === 1 || everydayFit(today.p, qs) === 'whole')) whole = today;
  if (!phrase) return whole;
  // A name spelt as typed before the same one spaced otherwise, where its species is recorded as often (round 396): "money
  // tree" is Pachira aquatica, though P. glabra's page has "Moneytree" higher in its list.
  const asTyped = (h: H) => h.p.commonNames.some((cn) => cn.length === qs.length && sameName(cn, qs));
  // One word a species shows below its headline, where three headlines of another genus end with it as typed, is that genus's
  // word: "airplant" is a Tillandsia ("Upright airplant", "Giant Airplant"), not Kalanchoe pinnata, "Air plant" second.
  if (qs.length === 1 && whole && (placeOfName(whole.p, qs) ?? 0) > 0) {
    const ends = new Map<string, H[]>();
    for (const h of hits) { const cn = h.p.commonNames[0]; if (h.p.headed && cn.length > 1 && cn[cn.length - 1] === qs[0]) ends.set(h.p.nameWords[0], [...(ends.get(h.p.nameWords[0]) ?? []), h]); }
    if ((ends.get(whole.p.nameWords[0])?.length ?? 0) < 3) for (const its of ends.values()) if (its.length >= 3) return its[0];
  }
  if (whole && !asTyped(whole)) { const spelt = holders.reduce<H | null>((a, x) => (asTyped(x.h) ? most(a, x.h) : a), null); if (spelt && grown(spelt) >= grown(whole)) whole = spelt; }
  if (!holders.length) return longer ?? whole;
  return headedLonger && farMoreGrown(grown(headedLonger), grown(whole)) ? headedLonger : whole;
}
/**
 * The English name of a hit that the words typed match, as the page shows it: the name itself, then one that ends with
 * the words, then one that holds them whole, then one whose words they begin. Null where none does, or only a name that is
 * searched and never shown.
 */
export function everydayName(typed: string, hit: Searchable): string | null {
  const qs = askedOf(typed, prepare([hit]));
  if (!qs.length) return null;
  const names = [...(hit.common ? [hit.common] : []), ...(hit.commons ?? [])];
  const begins = commonMatch(EXACT, qs);
  const joined = qs.join('');
  return names.find((n) => sameName(words(n), qs))
    ?? names.find((n) => words(n).join('') === joined)
    ?? names.find((n) => endsWithWords(typedText(n), qs))
    ?? names.find((n) => holds(words(n), qs, (q, w) => q === w || (qs.length > 1 && singularOf(q, w))))
    ?? names.find((n) => holds(words(n), qs, begins))
    ?? null;
}
/** A name a hit is searched by and never shown, where it is the words typed whole ("dragon fruit" of Selenicereus undatus, whose rows said nothing of why it came first; round 436). A name of two words or more: one word is most often a genus's or a generic noun, which names no species. */
export function searchedName(typed: string, hit: Searchable): string | null {
  const qs = askedOf(typed, prepare([hit]));
  return qs.length > 1 ? (hit.spellings ?? []).find((n) => sameName(words(n), qs)) ?? null : null;
}
/**
 * Whether Enter may open a hit's page from the words typed (round 355; Design's amendment of 22 December 2026): the words
 * are one of its shown English names whole, closed up or not, or how its scientific name begins. A page headed "False
 * Christmas cactus" does not say why "christmas cactus" opened it, so there Enter opens the list, which does.
 */
export function namesTheHit(typed: string, hit: Searchable): boolean {
  const qs = wholeReading(typed) ?? rankedWords(typed);
  if (!qs.length) return false;
  return typedText(hit.name).startsWith(typedText(typed)) || holdsTheName(typed, hit);
}
/** Whether the words typed are one of a hit's shown English names whole, closed up or not. */
export function holdsTheName(typed: string, hit: Searchable): boolean {
  const qs = askedOf(typed, prepare([hit]));
  if (!qs.length) return false;
  const joined = qs.join('');
  if (hit.common && commonOf(words(hit.common), qs)) return true;
  return [...(hit.common ? [hit.common] : []), ...(hit.commons ?? [])].some((n) => sameName(words(n), qs) || words(n).join('') === joined);
}
/**
 * Whether an answer's first hit is there by an everyday name typed whole (`everydayFirst`), so the box and the results page
 * set it apart under the name, before the genus of that name: never for words that are its scientific name or an older one.
 * `hits` are the answer's first; an answer by other words than those typed, or by a similar spelling, is the caller's to
 * leave out.
 */
export function ledByEverydayName(typed: string, hits: readonly Searchable[]): boolean {
  if (!hits.length) return false;
  const [p, ...rest] = prepare([...hits]);
  const qs = askedOf(typed, [p, ...rest]);
  if (!qs.length) return false;
  if (p.nameWords[0] === qs[0] || holds(p.nameWords, qs, prefix) || (qs.length > 1 && olderTyped(p, qs, EXACT).length)) return false;
  const genus = rest.some((x) => x.nameWords[0] === qs[0]);
  const fit = everydayFit(p, qs, genus);
  return fit === 'whole' || (fit === 'longer' && (qs.length > 1 || genus));
}

/**
 * When an everyday name of two words or more, shown whole by several species, opens none of them by Enter (round 412):
 *
 * 1. the first species' page is not headed by the name, another's is, and the first is recorded in cultivation fewer than
 *    `small` times and less than `NAME_PLACE.times` as often as that other: a small count is thin evidence against the page
 *    the reference itself heads so ("curry plant" is Bergera koenigii's second name, 2,132, and Helichrysum italicum's
 *    headline, 293; "rose of sharon", 28,017, and "ponytail palm", 4,209, still open);
 * 2. another species holds the name as high in its list, and the first is recorded less than `times` as often ("japanese
 *    rose" heads Rosa rugosa, 8,349, and Kerria japonica, 5,274).
 * 3. the first species shows it below its own headline and is recorded fewer than `small` times, and the headlines of
 *    `headlines` species of one other genus end with it, `times` as many as any third genus's, the most recorded of them
 *    at least one time in `share`: "air plant" is Kalanchoe
 *    pinnata's second name, 2,768, and ends "Giant Airplant", "Upright airplant" and "Fuzzy air plant", all Tillandsia. The
 *    search puts that genus's most recorded after the first (`genusWord`), so the answer holds what the rule was read from.
 *
 * The figures were read off the names shared in the index of 26 December 2026 (docs/REVIEW-ROUND-412.md).
 */
export const LEVEL_NAME = { small: 3000, times: 2, headlines: 3, share: 20 } as const;
/** Whether the name a page is headed by ends with the words typed after another word, closed up or not ("Giant Airplant"). */
const headlineEnds = (p: Prepared<unknown>, qs: string[]): boolean => p.headed && p.commonNames[0].some((_, i) => i > 0 && p.commonNames[0].slice(i).join('') === qs.join(''));
/** Rule 3's species, the most recorded first; none where the rule does not hold. */
function genusWord<P extends Prepared<unknown>>(first: P, others: readonly P[], qs: string[]): P[] {
  if (qs.length < 2 || everydayFit(first, qs) !== 'whole' || placeOfName(first, qs) === 0 || grownOf(first) >= LEVEL_NAME.small) return [];
  const by = new Map<string, P[]>();
  for (const p of others) if (headlineEnds(p, qs)) { const g = p.nameWords[0]; by.set(g, [...(by.get(g) ?? []), p]); }
  const [top, next] = [...by.values()].sort((a, b) => b.length - a.length);
  if (!top || top.length < LEVEL_NAME.headlines || top.length < LEVEL_NAME.times * (next?.length ?? 0) || top[0].nameWords[0] === first.nameWords[0]) return [];
  top.sort((a, b) => grownOf(b) - grownOf(a));
  return grownOf(first) <= LEVEL_NAME.share * grownOf(top[0]) ? top.slice(0, LEVEL_NAME.headlines) : [];
}
/** A word for plants or a part of any, which is the everyday word of no genus: "plant" ends 47 of the 48 headlines of Nepenthes, "pitcher plant" (rounds 426 and 433). */
export const ANY_PLANT = /^(?:plant|wort|weed|root|tree|bush|shrub|grass|flower|leaf|bill|ear|star|glory)s?$/i;
/**
 * The genus one everyday word is the word of (round 433; an outside review: "roses" gave Rosa mollis, then a desert rose, a Lenten rose and
 * a moss rose, before any other Rosa). A genus is the word's where at least `least` of the headlines that end with it are its own, and a
 * third of them all (`share`), or `many` and `some` of them ("lily" is Lilium, "fern" no one genus); of two such genera one with a third as
 * many as the other or more stands beside it ("primrose" is Primula and Oenothera). Its species come next after the first hit and those under
 * it whose own name is the word and nothing more (Crocus sativus, "Saffron", before the saffrons of Colchicum): the `rows` most recorded in
 * cultivation, and of those only the ones no less than a `known`th as recorded as each plant they pass in the first `seen`, and no less than
 * one of their own genus or the first hit's there ("box" is Buxus, "rue" is Ruta), so that a Lilium
 * no one grows does not send the peace lily down, nor a mock orange the oranges. The rows for the genus itself, in the search box, go by the
 * count of all its headlines (`generaNamed`), which one answer's species do not hold.
 */
export const GENUS_OF_WORD = { least: 5, share: 1 / 3, many: 50, some: 0.15, ofMost: 1 / 3, known: 10, rows: 5, seen: 8 } as const;
/** The hits (`hits`, in their order, from `from` on) that come up for it. */
function genusOfWord<P extends Prepared<unknown>>(hits: readonly P[], q: string, from: number): P[] {
  const R = GENUS_OF_WORD;
  if (!hits.length || hits[0].genera.has(q) || ANY_PLANT.test(q)) return [];
  const by = new Map<string, P[]>();
  let all = 0;
  for (const p of hits) if (p.headed && p.commonNames[0].at(-1) === q) { const its = by.get(p.nameWords[0]); if (its) its.push(p); else by.set(p.nameWords[0], [p]); all++; }
  const most = Math.max(0, ...[...by.values()].map((x) => x.length));
  const own = new Set([...by.values()].filter((ps) => ps.length >= R.least && ps.length >= R.ofMost * most && (ps.length >= R.share * all || (ps.length >= R.many && ps.length >= R.some * all))).flat());
  if (!own.size) return [];
  const rest = hits.slice(from), others = rest.slice(0, R.seen).filter((p) => !own.has(p));
  const near = (x: P, p: P) => x.nameWords[0] === p.nameWords[0] || x.nameWords[0] === hits[0].nameWords[0];
  return rest.filter((p) => own.has(p) && others.every((x) => (near(x, p) ? 1 : R.known) * grownOf(p) >= grownOf(x))).sort((x, y) => grownOf(y) - grownOf(x)).slice(0, R.rows);
}
/** The species an everyday name typed whole means equally, the first of the answer among them; none where one stands clear. */
export function everydayLevel<T extends Searchable>(typed: string, hits: readonly T[]): T[] {
  const qs = wholeReading(typed) ?? rankedWords(typed);
  if (qs.length < 2 || !hits.length) return [];
  const [first, ...rest] = prepare([...hits]);
  if (everydayFit(first, qs) !== 'whole') return [];
  const n = grownOf(first), at = placeOfName(first, qs), word = genusWord(first, rest.slice(0, LEVEL_NAME.headlines), qs);
  const level = rest.filter((p) => {
    if (word.includes(p)) return true;
    if (everydayFit(p, qs) !== 'whole') return false;
    const its = placeOfName(p, qs);
    return (at !== 0 && its === 0 && n < LEVEL_NAME.small && n < NAME_PLACE.times * grownOf(p)) || (its === at && n < LEVEL_NAME.times * grownOf(p));
  });
  return level.length ? [first, ...level].map((p) => p.item as T) : [];
}

function collect<T>(prepared: Prepared<T>[], qs: string[], match: (q: string, w: string) => boolean, near = false, typed = '') {
  const hits: Array<{ p: Prepared<T>; g: number; d: number; o: number; c: number; t: [number, number, number, number]; k: number }> = [];
  for (const p of prepared) {
    const r = rank(p, qs, match);
    if (r == null) continue;
    const g = group(p, qs, r, match);
    hits.push({ p, g, d: near ? farness(p, qs) : 0, o: g === Group.Older ? olderOrder(p, qs, match) : 0, c: closeness(p, qs, g), t: g === Group.Common ? commonTie(p, qs, typed) : [0, 0, 0, 0], k: 0 });
  }
  // A name whose first word is two letters is read closed up only where no word begins with what is typed (round 396): the
  // key files read a second file for one, and "lavender" would pay for "La vender".
  if (!near && qs.length === 1 && qs[0].length >= CLOSED_MIN) {
    const short = new Set(hits.filter((h) => rankWords(h.p, qs, match) === null && closedShort(h.p, qs)));
    if (short.size && hits.some((h) => !short.has(h) && rankWords(h.p, qs, match) !== null)) hits.splice(0, hits.length, ...hits.filter((h) => !short.has(h)));
  }
  // An older name typed whole, held exactly, comes before a name reached only by its genus's start (round seventy-one;
  // S-F12: "Tecoma speciosa", Campsis radicans' older name, answered Tecomanthe speciosa first, "tecoma" being the start of
  // "tecomanthe"). A genus typed whole keeps its place: "Nepenthes mira" is Nepenthes mirabilis, a name still being typed;
  // and so do words typed in another order ("Stramonium datura" is Datura stramonium, round seventy's decision).
  if (!near && qs.length > 1 && hits.some((h) => h.g === Group.Older && h.o < 4)) {
    for (const h of hits) if (h.g === Group.Name && h.p.nameWords[0] !== qs[0] && h.p.nameWords[0].startsWith(qs[0])) h.g = Group.Older + 0.5;
  }
  // A word typed whole that is a whole word of a common name comes before a genus that merely begins with it (round
  // eighty-one; review-c 2: "rose" answered Rosenbergiodendron, Roseodendron and Rosettea first, and Rosa canina, the dog
  // rose, was not in the first thirty). A name typed as a name keeps its place where its genus is typed whole ("aloe ver"
  // is Aloe vera) or every word typed is a whole word of it; a genus still being typed with no such common name ("echev")
  // is untouched.
  // A species set back so that holds the words as whole words of a common name of its own is a common names' hit itself,
  // ranked among them (round eighty-five; review-s S5: "tulip" put every Tulipa after 41 other tulips, since its genus
  // begins with the word, and Tulipa gesneriana, which holds "Tulip", was 42nd).
  if (!near && hits.some((h) => h.g === Group.Common && h.p.commonNames.some((cn) => qs.every((q) => cn.includes(q))))) {
    for (const h of hits) if (h.g === Group.Name && h.p.nameWords[0] !== qs[0] && !qs.every((q) => h.p.nameWords.includes(q))) {
      if (h.p.commonNames.some((cn) => qs.every((q) => cn.includes(q)))) { h.g = Group.Common; h.c = closeness(h.p, qs, Group.Common); h.t = commonTie(h.p, qs, typed); }
      else h.g = Group.Common + 0.5;
    }
  }
  // A much-grown species the query reaches only otherwise (its text, an older name's start, a spelling) stands among the
  // common names' hits that hold the words, ordered with them by how much each is grown (`GROWN_AMONG_NAMES`; round 176).
  if (!near && hits.some((h) => h.g === Group.Common)) {
    // Only one whose own English names do not reach the words ("rose" leaves Rosemary where it was).
    for (const h of hits) if (h.g >= Group.Common && h.c > 2 && grownOf(h.p) >= GROWN_AMONG_NAMES && !h.p.commonNames.some((cn) => qs.every((q) => cn.some((w) => w.startsWith(q))))) { h.g = Group.Common; h.c = 2; h.t = commonTie(h.p, qs, typed); }
  }
  // A common name of one word, the query itself, that species of two genera or more are called is no evidence of which
  // was meant, as a generic noun is not (`genericAlone`; round eighty-one, review-c 2: a source calls two Cotoneasters
  // "Rose"): matched exactly, it comes after the whole-word and headline matches. Never the headline (round eighty-two;
  // review 1's 2: "peppermint" put Mentha × piperita, whose headline is "Peppermint", 18th, after eleven Eucalyptus,
  // since one Eucalyptus is called "Peppermint" among its other names): a species whose own headline is the query is
  // the one the reference names so, and comes first.
  // A genus typed whole and a second word begun (round 351; Design's hand-off of 21 December 2026, its amendment): the
  // species whose name beyond the genus holds the words, the most grown first, then the alphabet ("aloe ma" is Aloe
  // maculata, 6,314, before A. macra, 13; the alphabet put uncounted species above grown ones). A word that only begins
  // the genus again ("crassula c" matches every Crassula) is no fit: those come after. A name typed whole keeps its place
  // (`closeness`, compared before this).
  if (!near && qs.length > 1) for (const h of hits) if (h.g === Group.Name) {
    const [first, ...rest] = h.p.nameWords;
    if (first !== qs[0]) h.k = 2e12;
    else h.k = (qs.slice(1).every((q) => rest.some((w) => match(q, w))) ? 0 : 1e12) - grownOf(h.p);
  }
  if (qs.length === 1) {
    const genera = new Set<string>();
    const alone = (p: Prepared<unknown>) => p.commonNames.some((cn) => cn.length === 1 && cn[0] === qs[0]);
    const headline = (p: Prepared<unknown>) => p.headed && same(p.commonNames[0], qs);
    for (const h of hits) if (alone(h.p)) genera.add(h.p.nameWords[0]);
    // Not where the species' own headline holds the word (round eighty-four; review-s S2: Galanthus nivalis, "Common
    // snowdrop", was 24th for "snowdrop", Crocus sativus, "Saffron crocus", 34th for "saffron", behind every name merely
    // holding the word): its exact name is then evidence of which species was meant (`headlineHolds`).
    if (genera.size > 1) for (const h of hits) if (h.c <= 1 && alone(h.p) && !headline(h.p) && !headlineHolds(h.p, qs) && !same(h.p.nameWords, qs) && !h.p.synWords.some((x) => same(x, qs)) && !h.p.kewWords.some((x) => same(x, qs))) h.c = 3.5;
    // A genus word alone (round eighty-two; review 1's 2: "echeveria" listed 259 species in the alphabet, and E. elegans
    // was past the first thirty): the species of the genus typed, or, a genus still being typed or misspelt, of the one
    // genus every name-typed hit belongs to, by how many English names the sources give them (the shown ones, `common`
    // and `commons`), then by how many photographs their pages show, the most first, then the alphabet; the species of
    // another genus that begins with the word after them ("aloe" is Aloe before Aloestrela). Several genera begun and
    // none typed whole ("c", "mam") keep the alphabet, genus by genus. Measured on the live index over 71 species growers
    // keep in 17 genera: 26 were in their genus's first thirty in the alphabet, 45 by photographs alone, 61 by names then
    // photographs (a photograph count is near its cap on most pages).
    const named = hits.filter((h) => h.g === Group.Name);
    const of = new Set(named.map((h) => h.p.nameWords[0]));
    const genus = named[0]?.p.genera.has(qs[0]) && of.has(qs[0]) ? qs[0] : of.size === 1 ? [...of][0] : null;
    if (genus) for (const h of named) h.k = h.p.nameWords[0] === genus ? -known(h.p.item as Searchable) : 1;
    // An older genus typed whole that names none of the reference's (round eighty-four; outside review A8: "Notocactus" and
    // "Neoporteria" answered their species in the alphabet): where every hit holds an older name of that genus, by the genus
    // word's order too, the best known first ("notocactus" is Parodia magnifica, P. leninghausii … before P. alacriportana).
    // The genus most of them belong to first (round eighty-five; outside review A14: "Sulcorebutia" put Copiapoa
    // cinerascens first, which holds one stray Sulcorebutia name and more photographs, before the 29 Weingartia that most
    // of the genus's names now lead to): by how many of the hits each genus holds, then the genus word's order.
    // Its first four letters or more, still being typed, the same ("sans" is every Dracaena once a Sansevieria).
    else if (!named.length && hits.length > 1 && !hits[0].p.genera.has(qs[0]) && hits.every((h) => h.p.synWords.some((g) => g[0] === qs[0] || (qs[0].length >= 4 && g[0].startsWith(qs[0]))))) {
      const size = new Map<string, number>();
      for (const h of hits) size.set(h.p.nameWords[0], (size.get(h.p.nameWords[0]) ?? 0) + 1);
      for (const h of hits) h.k = -size.get(h.p.nameWords[0])! * 1e12 - known(h.p.item as Searchable);
    }
    else if (of.size > 1 && qs[0].length >= GENUS_NEAREST) {
      // A genus of four letters or more still being typed, or misspelt, that several genera answer (round eighty-four;
      // review-s S10: "lithop" listed Lithophragma before Lithops, and "mamillaria", one letter from Mammillaria and from
      // Maxillaria, Mammillaria albicoma first in the alphabet): the genera in the order of their distance from the word
      // typed (the letters a name still being typed lacks, or a typing error), the one with more species answering first on
      // a tie, then the alphabet; each genus's species by the genus word's order (`known`). A word of one to three letters
      // keeps the alphabet, genus by genus ("c" is Conophytum before Copiapoa).
      const size = new Map<string, number>();
      for (const h of named) size.set(h.p.nameWords[0], (size.get(h.p.nameWords[0]) ?? 0) + 1);
      const order = [...of].sort((a, b) => distance(qs[0], a) - distance(qs[0], b) || size.get(b)! - size.get(a)! || (a < b ? -1 : a > b ? 1 : 0));
      const place = new Map(order.map((g, i) => [g, i]));
      for (const h of named) h.k = place.get(h.p.nameWords[0])! * 1e12 - known(h.p.item as Searchable);
    }
  }
  if (!near) {
    // A common name, the query itself, that several species of one genus hold (round eighty-four; review-d D9, review-s
    // S11): a species headed by it is the one the name means only where no other species of its genus that holds the name
    // has more photographs; the rest are as a species holding the name among its others, after them. So Piper ponapense,
    // a page of no photograph whose one name is "Pepper", no longer leads "pepper" before Piper nigrum, which holds the name
    // too; nor Sempervivum marmoreum, "Houseleek", "houseleek" before S. tectorum's "houseleek"; nor four Agaves headed
    // "Century plant" "century plant" before A. americana, headed "Century-plant". Ficus carica, "Fig", leads "fig" as
    // before: no Ficus called so has more photographs.
    // By growers' count first, then the photographs (`weightOf`; round eighty-five, review-s S5: "baobab" put Adansonia
    // gregorii, 84 photographs, before A. digitata, "Baobab", 82, which growers record 1,163 times to its 120).
    const best = new Map<string, number>();
    const holdsIt = (p: Prepared<unknown>) => p.commonNames.some((cn) => sameName(cn, qs));
    for (const h of hits) if (h.g === Group.Common && holdsIt(h.p)) best.set(h.p.nameWords[0], Math.max(best.get(h.p.nameWords[0]) ?? 0, weightOf(h.p)));
    for (const h of hits) if (h.g === Group.Common && h.c === 0 && weightOf(h.p) < (best.get(h.p.nameWords[0]) ?? 0)) { h.c = 1; h.t[0] = SHARED_HEADLINE; }
    // Of the species that hold the name exactly, one whose own headline holds the word too comes before one that holds it
    // only among its other names, whatever the name's place among them (`headlineHolds`; review-s S2): "snowdrop" is
    // Galanthus nivalis, "Common snowdrop", whose plain "Snowdrop" is kept as a spelling only (a generic noun), then the
    // other snowdrops by their photographs.
    // One word only: a phrase typed is a name, and a name's place among a species' names is the evidence ("prickly pear" is
    // Opuntia ficus-indica's second name, before O. stricta's "Erect prickly pear").
    if (qs.length === 1) for (const h of hits) if (h.g === Group.Common && h.c === 1 && h.t[0] !== SHARED_HEADLINE && headlineHolds(h.p, qs)) h.t[0] = 0;
  }
  hits.sort((a, b) => a.g - b.g || a.d - b.d || a.o - b.o || a.c - b.c || a.k - b.k || a.t[0] - b.t[0] || a.t[1] - b.t[1] || a.t[2] - b.t[2] || a.t[3] - b.t[3] || (a.p.sortKey < b.p.sortKey ? -1 : a.p.sortKey > b.p.sortKey ? 1 : 0));
  // An everyday name typed whole puts the species it means before all of them, the rest as they stand (round 355).
  const first = near ? null : everydayFirst(hits, qs, hits[0]);
  // Round 433: after it, the most recorded species of the genus the one word is the everyday word of.
  const next = (hs: typeof hits): typeof hits => {
    if (near || qs.length > 1) return hs;
    let from = 1;
    while (hs[from]?.p.commonNames.some((ws) => ws.length === 1 && ws[0] === qs[0])) from++;
    const its = genusOfWord(hs.map((h) => h.p), qs[0], from);
    return its.length ? [...hs.slice(0, from), ...its.map((p) => hs.find((h) => h.p === p)!), ...hs.slice(from).filter((h) => !its.includes(h.p))] : hs;
  };
  if (!first) return next(hits);
  // The other species that show the name keep the places they hold between them, the most recorded in cultivation first and
  // one with no count last, as their rows say (Design's reply 1, entry 3): Cylindropuntia leptocaulis (383) above
  // Schlumbergera kautskyi (2) under "christmas cactus".
  const rest = hits.filter((h) => h !== first), at = rest.flatMap((h, i) => (placeOfName(h.p, qs) === null ? [] : [i]));
  const by = at.map((i) => rest[i]).sort((a, b) => grownOf(b.p) - grownOf(a.p));
  at.forEach((i, n) => { rest[i] = by[n]; });
  // Round 412: where the phrase is another genus's word too, that genus's own stand next to the first (`everydayLevel`, 3).
  const word = genusWord(first.p, rest.map((h) => h.p), qs);
  return next([first, ...word.map((p) => rest.find((h) => h.p === p)!), ...rest.filter((h) => !word.includes(h.p))]);
}
