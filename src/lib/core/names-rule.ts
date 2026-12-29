/**
 * The names rule (round 308; the owner's decision of 17 December 2026, D43, with the reviewer's replies 12 and 17): a
 * common name that holds a word on one short list of slurs is neither shown nor searched, whatever source gives it and
 * in whatever language. This file is the list and the one function that reads it; every reader asks the function.
 *
 * The list: the "kaffir" spellings, anywhere in a name, since compounds hold them inside (an Afrikaans name ends "-boom"
 * after one); "cafre", the same word in French, Portuguese and Spanish, and the older English "caffre" and "caffer", each
 * as a whole word or its plural, so a longer word that happens to hold the letters is not caught (a surname such as
 * Caffrey or McCafferty, which the re-scan of 20 December found among the corpus's authors and photographers); "squaw"
 * at the start of a word; "black fellow", in one word or two, with its plural and possessive (the owner's decision of 27
 * December 2026, on a name GBIF holds for an Australian plant); "black boy", the same (his decision of 29 December 2026: an old name of the
 * grass trees); "black gin", the two words together and never "gin" alone (the reviewer's reply 140, on the name GRIN gives Kingia australis); and the two forms of the word beginning with "n", anywhere. Any case. Accents are not folded:
 * a German name holding "Käfer" (beetle) is not the word.
 *
 * Where it is asked: the builder, as it gathers a page's common names from GBIF and Wikidata (`leaveOutNames`,
 * `$dossier/names-left-out`; `wikidataNames`); `--fill names-rule`, once over the page files already built; and, as a
 * second guard, wherever English names are picked for the index and the species page (`englishNames`, `pooledSpellings`)
 * and where GRIN's names enter the index (`grinAdds`). A scientific name never passes through it: those readers read
 * common names only, so an older name such as "Erythrina caffra" stays.
 *
 * A quotation is a source's own words, and is not a list of names: there the name alone is taken out, "[…]" stands in its
 * place, and the credit says a name was left out (round 439; `quoteNames`, asked by `cutSummary` at every read of a page).
 *
 * The rule finds the names that hold these words. It is not a claim that no other name could offend (/about/data).
 */

/** Before a word's start, or after its end: no letter or mark. */
const EDGE_BEFORE = '(?<![\\p{L}\\p{M}])';
const EDGE_AFTER = '(?![\\p{L}\\p{M}])';
/** The list, each as the rule reads it. */
const WORDS: readonly RegExp[] = [
  // The "kaffir" spellings, anywhere: kafir, kaffir, kaffer, kaffre and their doubled forms.
  /k+a+f+f*[ie]r|kaffre/iu,
  // "cafre", and the older English "caffre" and "caffer": each a whole word, and its plural.
  new RegExp(`${EDGE_BEFORE}(?:cafre|caffre|caffer)s?${EDGE_AFTER}`, 'iu'),
  // "squaw", at the start of a word.
  new RegExp(`${EDGE_BEFORE}squaw`, 'iu'),
  // "black fellow", one word or two, hyphened or not, with what ends it ("fellow's", "fellows").
  new RegExp(`${EDGE_BEFORE}black[\\s\\p{Pd}]*fellow`, 'iu'),
  // "black boy" and "black gin", the same.
  new RegExp(`${EDGE_BEFORE}black[\\s\\p{Pd}]*(?:boy|gin)s?${EDGE_AFTER}`, 'iu'),
  // The two forms of the word beginning with "n", anywhere.
  /nigg(?:er|a)/iu
];

/** Whether a common name holds a word on the list. A name that is not a string holds none. */
export function slurName(name: unknown): boolean {
  if (typeof name !== 'string' || !name) return false;
  const s = name.normalize('NFKC');
  return WORDS.some((w) => w.test(s));
}

/** Each of the list with the letters, hyphens and apostrophes joined to it: the one word of a name that holds it. */
const JOINED = WORDS.map((w) => new RegExp(`[\\p{L}\\p{M}\\p{Pd}'’]*(?:${w.source})[\\p{L}\\p{M}\\p{Pd}'’]*`, 'giu'));
/** A quotation with each word the list holds taken out, "[…]" in its place, and whether any was (round 439). */
export function quoteNames(text: string): { text: string; left: boolean } {
  if (!slurName(text)) return { text, left: false };
  return { text: JOINED.reduce((t, w) => t.replace(w, '[…]'), text), left: true };
}

/**
 * What a page's record of its sources says of the names the rule left out from that source: how many, never which
 * (D43: the words are not printed). One clause of the source's `detail`, e.g. "2 names left out by the site's rule on
 * slur words".
 */
export const leftOutWords = (n: number) => `${n} name${n === 1 ? '' : 's'} left out by the site's rule on slur words`;
const LEFT_OUT = /(\d+) names? left out by the site's rule on slur words/;
/** How many names a source's `detail` says the rule left out (0 where it says none). */
export const leftOutOf = (detail: string | undefined | null): number => Number(LEFT_OUT.exec(detail ?? '')?.[1] ?? 0);
/** The `detail` saying `n` names left out: the clause replaced where there is one, added where there is none, taken away at 0. */
export function withLeftOut(detail: string | undefined, n: number): string | undefined {
  const rest = (detail ?? '').replace(LEFT_OUT, '').replace(/;\s*;/g, ';').replace(/^\s*;\s*|\s*;\s*$/g, '').trim();
  const out = [rest, n > 0 ? leftOutWords(n) : ''].filter(Boolean).join('; ');
  return out || undefined;
}
