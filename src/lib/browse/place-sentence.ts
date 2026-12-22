/**
 * A sentence that names a place (round 366; Design's hand-off of 22 December 2026, stage 6): "plants native to mexico",
 * "what grows in Turkey", "hoodia endemic to Namibia". The species search retried such words on their first two
 * ("plants native") and answered one unrelated species. Read here by rule, for the box, the results page and the search
 * route alike: the place is what follows the joining words, and the search never answers a species for one.
 *
 * Two strengths. "native to", "endemic to", "indigenous to", "grows in", "found in" join a place whatever comes before
 * (`strong`), so an unknown place is said as one. "from", "in" and "of" are words of names too ("bird of paradise"), so
 * they count only after words for plants alone, and only where what follows is a place spelt as the reference spells one
 * (the caller asks `placeSpelt`).
 */
export interface PlaceSentence {
  /** The place's words, as typed; empty while they are still to be typed ("plants native to"). */
  place: string;
  /** Words before it that may name a genus or a family ("hoodia"), or a kind of plant read as its family ("cacti"). */
  taxon: string;
  /** A kind of plant the list cannot be narrowed to ("trees"): said as not read. */
  unread: string;
  strong: boolean;
}

const STRONG = /^(.*?)\b(?:(?:native|endemic|indigenous)\s+(?:to|in|of)|(?:grows?|growing|found|occurs?|occurring)(?:\s+(?:wild|naturally))?\s+in)\b(.*)$/iu;
const WEAK = /^(.+?)\s+(?:from|in|of)\s+(.+)$/iu;
/** Words that say "plants" or join the sentence, and narrow nothing. */
const PLAIN = new Set(['plant', 'plants', 'species', 'flora', 'flower', 'flowers', 'wildflower', 'wildflowers', 'what', 'which', 'the', 'that', 'all', 'some', 'any', 'are', 'is', 'native', 'wild', 'show', 'me', 'list', 'of', 'a', 'an', 'houseplant', 'houseplants', 'things']);
/** Everyday words that are one family, whole. */
const FAMILY: Readonly<Record<string, string>> = { cactus: 'Cactaceae', cacti: 'Cactaceae', cactuses: 'Cactaceae', orchid: 'Orchidaceae', orchids: 'Orchidaceae', palm: 'Arecaceae', palms: 'Arecaceae' };
/** Kinds of plant no list here is narrowed to by this sentence. */
const KINDS = new Set(['tree', 'trees', 'shrub', 'shrubs', 'succulent', 'succulents', 'fern', 'ferns', 'bulb', 'bulbs', 'grass', 'grasses', 'herb', 'herbs', 'vine', 'vines', 'climber', 'climbers', 'annuals', 'perennials']);

export function placeSentence(q: string): PlaceSentence | null {
  const t = q.normalize('NFKC').replace(/[?!.]+\s*$/u, '').replace(/\s+/gu, ' ').trim();
  let m = STRONG.exec(t);
  const strong = !!m;
  if (!m) m = WEAK.exec(t);
  if (!m) return null;
  const place = m[2].trim().replace(/^the\s+/iu, '');
  const plain: string[] = [], taxon: string[] = [], unread: string[] = [];
  for (const w of m[1].split(' ').filter(Boolean)) {
    const f = w.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '');
    if (!f) continue;
    if (PLAIN.has(f)) plain.push(w);
    else if (Object.hasOwn(FAMILY, f)) taxon.push(FAMILY[f]);
    else if (KINDS.has(f)) unread.push(w);
    else taxon.push(w);
  }
  // "in" and "of" only after words for plants: "flowers of Madagascar", never "bird of paradise".
  if (!strong && (!place || (!plain.length && !unread.length) || taxon.some((w) => !Object.values(FAMILY).includes(w)))) return null;
  return { place, taxon: taxon.join(' '), unread: unread.join(' '), strong };
}

/** What the box and the results page say where the sentence's place is none the reference knows. */
export const noPlaceWords = (s: PlaceSentence): string => (s.place
  ? `No country or region here is called “${s.place}”. Type a country, or a region as Kew's checklist names it.`
  : 'Type a country or a region.');
/** What was not read of the sentence, or nothing. */
export const unreadWords = (s: PlaceSentence): string => (s.unread ? `“${s.unread}” was not read: each list holds every plant of the reference native there.` : '');
