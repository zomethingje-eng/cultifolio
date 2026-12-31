/**
 * Whether a quotation from Wikipedia is about the plant it stands under (round 399). The review of 25 December 2026 read
 * every stored quotation against its page and found two kinds that were not:
 *
 *   - "About the genus" asks Wikipedia for an article by the genus's name alone, and a genus often shares its name with
 *     something better known: Dracula's page quoted the novel, Viola's the string instrument, Cola's the soft drink. 128
 *     genera, on about 1,200 species pages.
 *   - An article under the right title can open with another species (Thomasia foliosa's opens "Thomasia discolor is …"),
 *     with a line that points elsewhere, or with words that say nothing.
 *
 * The rule reads the words themselves, never the title. What does not pass is not quoted, by rule 3: matched by rule, or
 * left out. Pure: the pages, the file and the builder's fill all read it.
 */

/** Words an article about a plant or its genus uses of it. */
const PLANT = /\b(plants?|trees?|treelets?|shrubs?|subshrubs?|herbs?|herbaceous|orchids?|cact(?:us|i|uses)|succulents?|grass(?:es)?|seagrass(?:es)?|sedges?|bamboos?|ferns?|flower\w*|vines?|lianas?|palms?|cycads?|conifers?|legumes?|bulb\w*|perennials?|annuals?|gourds?|vegetables?|foxgloves?|horsetails?|quillworts?|clubmoss\w*|lycophytes?|epiphyt\w*|mistletoes?|angiosperms?|botan\w+|[A-Z][a-z]+(?:aceae|oideae)|(?!this |the |its |same |that |a )[a-z]+ family)\b/;
/** Living things that are not plants, as an article names them. */
const OTHER = /\b(moths?|beetles?|butterfl(?:y|ies)|crickets?|spiders?|flies|wasps?|snails?|slugs?|mollus[ck]s?|bivalves?|clams?|fish(?:es)?|birds?|bats?|planarians|flatworms?|worms?|insects?|fung(?:us|i)|sponges?|dinosaurs?|crustaceans?|bacteri\w+)\b/;
const OTHER_GENUS = /\b(?:gastropod|moth|beetle|butterfly|spider|fly|wasp|snail|mollus[ck]|bivalve|clam|fish|bird|bat|worm|insect|fungus|fungal|sponge|dinosaur|crustacean) (?:genus|family)\b|\b(?:genus|group) of (?:[\w-]+,? ){0,4}(?:moths|beetles|butterflies|crickets|spiders|flies|wasps|snails|slugs|mollus[ck]s|bivalves|clams|fishes|fish|birds|bats|planarians|worms|insects|fungi|sponges|dinosaurs|crustaceans|bacteria)\b/;
/** An opening line that is a sign to another article, not an article's words. */
const SIGNPOST = /^(?:For (?:the|other|another|an?)\b|Not to be confused\b|See also\b|This (?:article|page) is about\b)/;
const VERB = /\b(?:is|are|was|were|has|have|refers?|grows?|occurs?|consists?|contains?|includes?|belongs?|comprises?)\b/;
const SYNONYM_LINE = /^[^.]{0,80}(?:\.[^.]{0,20})? is (?:a|an|the) (?:\w+ )?synonym of [^.]*\.?$/;

const firstSentence = (t: string): string => t.split(/(?<=[\p{L}\p{N})])\.\s+(?=[\p{Lu}×"“(])/u)[0];
/** "Stewartia as described by Commerçon is a synonym of Dombeya.", "Encyclia is also a Greek term for …": another use of the name. */
const OTHER_USE = /^[^.]{0,80}(?:\.[^.]{0,20})? is (?:also (?:a|an|the)|a suppressed name)\b[^.]*\.?$/;
/** A line that points to another article, or speaks of another use of the name, by an animal's genus or another author: passed over for the paragraph after it. */
export const pointsAway = (t: string): boolean => SIGNPOST.test(t) || OTHER_GENUS.test(t) || SYNONYM_LINE.test(t) || OTHER_USE.test(t);
/** Round 405, Idesia polycarpa's: "Idesia as established by Scopoli is a suppressed name; see Diospyros." No other species page has one. */
const SUPPRESSED = /^[^.]{0,80}(?:\.[^.]{0,20})? is a suppressed name\b[^.]*\.?$/;
/** Round 457, the e-Flora's of Aloe albida: "Several plants are in cultivation …" is of plants in pots, not of where it grows. */
const ONLY_GROWN = /^Several plants are in cultivation\b/;
/** Words that say nothing of a plant: none, a line that ends before its verb, a sign to another article, a name and "is a synonym of" another, a suppressed name's note. */
const saysNothing = (t: string): boolean => !/\p{L}{3}/u.test(t) || (/…$/.test(t) && !VERB.test(t)) || SIGNPOST.test(t) || SYNONYM_LINE.test(t) || SUPPRESSED.test(t) || ONLY_GROWN.test(t);

const bare = (n: string): string[] => n.replace(/[×]\s*/g, '').trim().split(/\s+/);

/**
 * Whether an article's opening is about this plant genus. `epithets` are those of the genus's species the reference holds:
 * an article on a genus of one species is often the species' ("Tussilago farfara, commonly known as coltsfoot, is …"). With
 * none given, any epithet after the genus's name is taken, in a text that uses a plant's words.
 */
export function aboutGenus(text: string, genus: string, family?: string | null, epithets?: ReadonlySet<string>): boolean {
  const t = text.trim();
  if (saysNothing(t) || OTHER_GENUS.test(t.slice(0, 200))) return false;
  // The genus's own name stands in it, or opens it a letter or two out ("Lorezochloa"): a redirect to its subfamily's or
  // another genus's article (Oroya to Matucana) says nothing of it.
  const own = genus.replace(/^×\s*/, ''), opening = /^(?:The )?(?:genus )?(?:× ?)?(\p{Lu}[\p{Ll}-]+)/u.exec(t)?.[1] ?? '';
  if (!t.includes(own) && !(own.length > 7 && apart(opening, own, 2) <= 2)) return false;
  const first = firstSentence(t);
  if (OTHER.test(first) && !PLANT.test(first)) return false;
  // One of the genus's own species named in full in its first sentence is no other thing (round 400): Cryptocarpus
  // pyriformis, "salt bush". Further on it is no proof: the soft drink's article names Cola acuminata.
  const species = !!epithets && [...epithets].some((e) => first.includes(`${own} ${e}`));
  if (species && !OTHER.test(first)) return true;
  const plant = PLANT.test(t) || /\bnothogenus\b/.test(t) || (!!family && t.includes(family));
  if (/\b(?:genus|genera|nothogenus)\b/.test(t.slice(0, 300))) return plant && (PLANT.test(t.slice(0, 300)) || !!(family && first.includes(family)) || !OTHER.test(t));
  // No word "genus": the article of the genus's one species, or a line that puts it in a plant family.
  const opens = new RegExp(`^(?:The )?(?:× ?)?${genus.replace(/[^\p{L}-]/gu, '')} (?:× ?)?([\\p{Ll}-]{3,})`, 'u').exec(t);
  if (opens && (epithets ? epithets.has(opens[1]) : plant && !NOT_EPITHET.test(opens[1]))) return true;
  return PLANT.test(first) && ((opening === own && /\b(?:only|sole|single|one) (?:\w+ )?species\b/.test(t)) || /[A-Z][a-z]+(?:aceae|oideae)\b|\bin the [a-z]+ family\b/.test(first) || (epithets ? [...epithets].some((e) => first.includes(`${genus} ${e}`)) : first.includes(`${genus} `)));
}

/** Letters to change to make one word the other, up to `max`. */
function apart(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const q = [i];
    for (let j = 1; j <= b.length; j++) q.push(Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
    p = q;
  }
  return p[b.length];
}

/** Second words of an opening that are not a species' epithet ("Paphiopedilum subgenus …", "Mellissia was …"). */
const NOT_EPITHET = /^(?:is|are|was|were|has|had|and|or|the|of|in|subgenus|section|sect|subsection|series|genus|species|hybrids?|cultivars?|commonly|also|sometimes)$/;

/**
 * What is wrong with a species' quotation, or null where it may stand. `names`: the page's name, its older names, and the
 * article's own title. Another species is said only where the opening names one of this genus, no closer than three letters
 * to any of the page's names (a slip of the keyboard is not another plant), and none of the page's names stands anywhere in it.
 */
export function quoteFault(text: string, names: readonly string[]): 'nothing' | { another: string } | null {
  const t = text.trim();
  if (saysNothing(t)) return 'nothing';
  const words = names.map(bare), genera = new Set(words.map((w) => w[0])), own = [...new Set(words.flatMap((w) => w.slice(1)).filter((w) => /^\p{Ll}[\p{Ll}-]{2,}$/u.test(w)))];
  const low = t.toLowerCase();
  if (own.some((e) => e.length > 4 && low.includes(e))) return null;
  const m = /^(?:The )?(\p{Lu}\p{Ll}+) (?:× ?|x )?(\p{Ll}[\p{Ll}-]{2,})/u.exec(t);
  if (m && genera.has(m[1]) && own.length && !NOT_EPITHET.test(m[2]) && own.every((e) => apart(e, m[2], 3) >= 3)) return { another: `${m[1]} ${m[2]}` };
  // "This is in an old memory game": words that got into the article, that name no subject, neither name of the plant and no plant.
  return own.length && /^(?:This|That|These|It|He|She|They|There|I|We|You)\b/.test(t) && !low.includes(bare(names[0])[0].toLowerCase().slice(0, 5)) && !own.some((e) => low.includes(e.slice(0, -2))) && !PLANT.test(t) ? 'nothing' : null;
}
