/** Text handling for quoted prose. Nothing here writes; it only decides where a quotation stops. */

/** Abbreviations a botanical text ends words with that are not sentence ends: ranks, citation words, titles, initials. Round 432: "Kg." and "transl.". Round 426: "syns.", "Syn.", "lit.", "viz.", "incl." and six more, each read cutting a quotation of the corpus; "fig", "figs", "comb" and the S of "45°S" are not, since they end sentences there ("a species of climbing fig."), and "fig. 3" is kept by the number after it. */
export const ABBR = /(?:\b(?:subsp|Kg|transl|ssp|var|f|fa|cv|cf|aff|ca|approx|[Ss]yns?|sin|lit|viz|incl|Capt|Gr|Kep|Th|Acad|Canad|sp|spp|nov|sect|ser|subg|subsect|no|vol|ed|eds|pp|i\.e|e\.g|et al|St|Mt|Dr|Mr|Mrs|Ms|Prof|Jr|Sr|Sp|Pl|Syst|Nat|Hort|Bot|Gard|Cact|Succ|J|Bull|Ann|Mem|Contr|Fl|Gen|Hist|Veg|Ind|Enum|Prodr|Icon|Rev|Notul|Kew|z|B|u|a|d|usw|bzw|vgl|ca|env|p\.ex|c\.-à-d|(?<!°)[A-Z\u00C0-\u00DE])\.)$/;

/**
 * The first `n` sentences of a text, and whether more followed. A sentence ends
 * at ". ", "! " or "? " followed by a capital letter (any script's), a quote,
 * a digit or a bracket, unless the word before the stop is an abbreviation
 * (subsp., var., an initial, a citation word like Sp. Pl. or Cact. Succ. J.),
 * or a short capitalised token that another short token or a number follows,
 * which is how a citation reads. Better to under-split than to cut
 * "Copiapoa cinerea subsp. haseltoniana" or "Sp. Pl. 1753" in two.
 */
export function firstSentences(text: string, n: number): { text: string; more: boolean } {
  const t = text.trim();
  if (!t) return { text: '', more: false };
  const ends = sentenceEnds(t, n);
  if (ends.length < n) return { text: t, more: false };
  const cut = ends[n - 1];
  return { text: t.slice(0, cut).trim(), more: cut < t.length };
}

/** Where the sentences of a text end (at most `n`), by `firstSentences`' rule; a stop at the very end of the text counts. */
function sentenceEnds(t: string, n = Infinity): number[] {
  const ends: number[] = [];
  const re = /[.!?]["'\u201D\u2019)\]]*(?=\s+(?:["'\u201C\u2018(\[]?[\p{Lu}0-9])|$)/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    const end = m.index + m[0].length;
    const before = t.slice(0, m.index + 1);
    if (end < t.length && ABBR.test(before)) continue;
    // "Sp. Pl. 1753": a token of at most four letters ending in "." followed by another such token or a digit is a citation, not an end.
    const tail = /(?:^|\s)(\p{L}{1,4})\.$/u.exec(before);
    const next = /^\s+(\p{L}{1,4}\.|\d)/u.exec(t.slice(end));
    if (tail && next) continue;
    ends.push(end);
    if (ends.length >= n) break;
  }
  return ends;
}

/**
 * A quoted text as a page shows it: whole, where it ends a sentence (its last mark a full stop, a question or exclamation
 * mark, or an ellipsis, past any closing quote or bracket); otherwise cut, with an ellipsis put at its end and `cut` set,
 * which the page reads as more following and links the source (round eighty-four; outside review A4: Euphorbia × martini's
 * quoted summary stopped at "…E. characias subsp. characias", the article going on past a line break Wikipedia's extract
 * ends at, with nothing to say so). The same rule at the derivation (`summary`) and when a page is served (`safeUrls`),
 * so a summary stored before is marked too. A text that ends a sentence is returned as it is.
 */
export function sentenceCut(text: string): { text: string; cut: boolean } {
  const t = text.trim();
  if (/:$/.test(t)) { const l = beforeList(t); if (l) return { text: l, cut: true }; }
  if (!t || /[.!?…]["'\u201D\u2019)\]]*$/u.test(t)) return { text, cut: false };
  return { text: `${t.replace(/[\s,;:(–—-]+$/u, '')}…`, cut: true };
}

/**
 * A text that stops on the colon before a list, which the quotation does not hold (round 401; the reviewer's reply 104): a last
 * sentence that only announces the list is left off ("It contains the following species:"), and one that is whole without it
 * ends with a full stop ("It includes two species native to China:"). Null where it is neither, and an ellipsis then stands.
 */
function beforeList(t: string): string | null {
  const body = t.replace(/[\s:]+$/u, ''), from = sentenceEnds(body).filter((e) => e < body.length).pop() ?? 0, last = body.slice(from).trim();
  const announces = /\b(?:following|these species|as follows|listed below|including these)\b|^(?:Species|They|It|Its species) (?:include|includes|are)$/u.test(last);
  if (announces) return from && last.length <= 130 && !/\b(?:native|endemic|both|found|occur)\b/.test(last) ? body.slice(0, from).trim() : null;
  return /[\p{Ll}\d)]$/u.test(body) && /\b(?:is|are|was|were|has|have|contains?|includes?|comprises?|consists?|accepts?|recogni[sz]es?)\b/.test(last) && !/\b(?:including|includes?|such as|contains?|are|is|by|of|and|or|the|characters)$/.test(body) ? `${body}.` : null;
}

/**
 * A quoted text kept to at most `max` characters, cut at the end of its last whole sentence within them (round eighty-two,
 * F; review 1's 36: Wikipedia's extract was sliced at 1,500 characters before the page's four-sentence cut, so a long first
 * paragraph could end mid-word with no sign of the cut). With no sentence end inside, it is cut at a word with an ellipsis
 * (`clip`). A text within `max` is kept whole.
 */
export function upToSentence(text: string, max: number): string {
  const t = text.trim();
  if (t.length <= max) return t;
  const ends = sentenceEnds(t).filter((e) => e <= max);
  return ends.length ? t.slice(0, ends[ends.length - 1]).trim() : clip(t, max);
}

/**
 * A text cut to at most `max` characters at a word boundary, with an ellipsis when anything was cut: a search result or a
 * link preview that ends "named after the Austrian botanist Friedrich Welwit" reads as broken (round fifty-nine, after
 * the deploy). The ellipsis counts toward `max`. Round sixty (A29): a cut never splits a character written as two
 * UTF-16 units (it left half of one), a word that ends exactly where the room does is kept (it was dropped when the
 * next character was a space), and no full stop is left before the ellipsis.
 */
export function clip(text: string, max: number): string {
  const t = text.trim().replace(/\s+/g, ' ');
  if (t.length <= max) return t;
  let room = t.slice(0, max - 1);
  if (/[\uD800-\uDBFF]$/.test(room)) room = room.slice(0, -1);
  const whole = /\s/.test(t[room.length] ?? '');
  const space = room.lastIndexOf(' ');
  const cut = (whole ? room : space > max * 0.6 ? room.slice(0, space) : room).replace(/[\s,;:.(–—-]+$/u, '');
  return `${cut}…`;
}

/**
 * What a quoted Wikipedia lead carries that is not its prose (round 176; the review's finding 67.11), taken out at every
 * read of a page, and the kinds taken out, which the credit names (CC BY-SA asks that changes be indicated):
 *   - a footnote run on after the last sentence: a quoted title, then "Retrieved …" ("…narrow-leaved lavender."Lavandula
 *     angustifolia Mill". Plants of the World Online. … Retrieved 27 September 2026.");
 *   - a pronunciation in brackets: a bracket whose words start with a space (the respelling's audio link left out), each
 *     part of it up to a semicolon that is a respelling or IPA; a part after it that is prose stays ("(Carnegiea
 *     gigantea)"). Wikipedia's plain text leaves the respellings out as a rule and the words that joined them in ("Camellia
 *     ( or )", "Agave (also UK: ; Anglo-Hispanic, also US: )"): a part of such words alone goes too, in any bracket, but
 *     never a bare "UK" or "US", which says where a name is used (round 426);
 *   - a bracket left empty, and a pointer to a section the quotation does not hold ("(see Taxonomy below)").
 * Nothing else is changed. The kinds, in this order, each once: 'footnote', 'pronunciation', 'empty bracket', 'pointer'.
 */
export function quoteDebris(text: string): { text: string; removed: string[] } {
  const removed = new Set<string>();
  let t = text;
  const foot = /(?<=[.!?])\s*["“][^"”\n]{1,200}["”][.,]?\s[^"“\n]{0,300}?\bRetrieved\b[^\n]*$/u;
  if (foot.test(t)) { t = t.replace(foot, ''); removed.add('footnote'); }
  // Brackets, outermost first, read by hand so a respelling's own brackets ("sə-(G)WAR-oh") stay inside their part.
  // One piece of a pronunciation: IPA in square brackets or slashes, with a language before it or none ("Spanish:
  // [saˈɣwaɾo]"), or a respelling: syllables joined by hyphens, one of them in capitals or the piece led by a hyphen
  // ("sə-(G)WAR-oh", "GINK-oh", "-goh").
  const respelt = (p: string) => p === '-' || (p.length <= 30 && /^-?[\p{L}ˈˌː()]+(?:-[\p{L}ˈˌː()]+)*-?$/u.test(p) && (/^-/.test(p) || /\p{Lu}{2,}/u.test(p)) && (p.includes('-') || /^\p{Lu}+$/u.test(p)));
  const pron1 = (x: string) => {
    const p = x.replace(/⁠/g, '').trim();
    if (!p) return true;
    if (/^(?:\p{Lu}\p{Ll}+(?:\s\p{Lu}\p{Ll}+)?:\s*)?(?:\[[^\]]+\]|\/[^/]+\/)$/u.test(p)) return true;
    // "rarely drə-SOF-il-əm", "US also LEE-chee", "KAIR-ee-ə-FIL-əs": the joining words apart, each word a respelling.
    const words = p.replace(JOIN, ' ').trim().split(/\s+/);
    return (words.length === 1 || words.some((w) => w.includes('-'))) && words.every(respelt);
  };
  /** The words that join one pronunciation to the next, and the names of whose it is. */
  const JOIN = /(?<![\p{L}-])(?:or|and|also|not|rarely|preferably|sometimes|pronounced|IPA|(?:UK|US|Anglo-Hispanic)(?=[\s:,]|$))(?![\p{L}-]):?|[~*]/gu;
  /** A part of such words and nothing else, one of them more than a country's name ("also UK:", "or", "UK also"). */
  const joins = (x: string) => /(?<!\p{L})(?:or|and|also|preferably|pronounced)(?!\p{L})|(?:UK|US):/u.test(x) && !/[^\s,]/u.test(x.replace(JOIN, ''));
  const PRON = { test: (x: string) => x.split(',').every(pron1) || joins(x) };
  let out = '';
  for (let i = 0; i < t.length; i++) {
    if (t[i] !== '(') { out += t[i]; continue; }
    let depth = 0, j = i;
    for (; j < t.length; j++) { if (t[j] === '(') depth++; else if (t[j] === ')' && --depth === 0) break; }
    if (j >= t.length) { out += t.slice(i); break; }
    const inner = t.slice(i + 1, j);
    if (!inner.trim() || /^[\s;,.:–—-]*$/.test(inner)) { removed.add('empty bracket'); i = j; continue; }
    if (/^\s*see\s+[^()]{1,40}\s+(?:below|above)\s*$/i.test(inner)) { removed.add('pointer'); i = j; continue; }
    const parts = inner.split(';');
    const broken = parts.findIndex((p) => joins(p)), bare = (p: string) => /^(?:UK|US)$/.test(p.trim());
    // "(UK; US or; scientific name …)": a bare country's name goes only with a broken part after it.
    if (/^\s/.test(inner) || (broken >= 0 && parts.slice(0, broken).every((p) => bare(p) || !p.trim()))) {
      let k = 0;
      while (k < parts.length && (PRON.test(parts[k].trim()) || !parts[k].trim() || (k < broken && bare(parts[k])))) k++;
      if (k > 0) {
        removed.add('pronunciation');
        const rest = parts.slice(k).join(';').trim();
        if (rest) out += `(${rest})`;
        i = j;
        continue;
      }
    }
    out += t.slice(i, j + 1);
    i = j;
  }
  // The same words gone from the front of a bracket that holds prose, and from between two marks ("(, , , from Ancient Greek", "Epiphyllum, ; from").
  t = out.replace(/\((?:\s*[,;])+\s*/g, '(').replace(/, *;/g, ';').replace(/[ \t]{2,}/g, ' ').replace(/ +([,.;:])/g, '$1').trim();
  const order = ['footnote', 'pronunciation', 'empty bracket', 'pointer'];
  return { text: t, removed: order.filter((x) => removed.has(x)) };
}

/** The credit's words for what `quoteDebris` took out ("a footnote and a pronunciation removed"), or ''. */
export function debrisWords(removed: readonly string[] | undefined): string {
  if (!removed?.length) return '';
  const w: Record<string, string> = { footnote: 'a footnote', pronunciation: 'a pronunciation', 'empty bracket': 'an empty bracket', pointer: 'a pointer to a section not quoted', name: 'a common name' };
  const xs = removed.map((x) => w[x] ?? x);
  return `${xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0]} removed`;
}
