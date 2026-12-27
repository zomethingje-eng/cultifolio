import type { PageId } from '../core/page-id';
import { growingYear } from '../core/sheet';
import { habitatLatOf } from '../core/hemisphere';
import { seasonKey, type SeasonKey } from '../core/season-key';
import { yearRain } from '../climate/year-rain';
import { archFor } from '../core/arch';

/** One species as the index lists it: what the catalogue, the search and the bucket files are built from, on the PC and in the Worker alike. */
export interface IndexEntry {
  /** The page's id (round seventy-eight; `$core/page-id`). */
  key: PageId;
  /** The page's GBIF backbone key (its dossier's `ids.gbif`): what a grower's plant records and the name service give, compared with this, never with `key`. Absent in an index built before round seventy-eight. */
  gbif?: number;
  slug: string;
  name: string;
  family?: string;
  common?: string;
  /** Every other English common name the species has (round sixty; the product review, 6), searched as `common` is. Absent in an index built before; none is then searched beyond `common`. */
  commons?: string[];
  /**
   * The other spellings of the shown names, where the search reads their words otherwise ("Blue mink" beside the shown
   * "Bluemink"): searched as a common name is, never shown (round sixty-nine; triage-68 N2, R46-4). Absent in an index
   * built before, and where there is none; the search then reads the shown names alone, as before.
   */
  spellings?: string[];
  origin?: string[];
  thumb?: string;
  /** The thumbnail's credit, licence first, as a tile shows it after "Photo: " (`tileCreditOf`; round sixty-three). Absent in an index built before, or when the credit cannot be said short and true; the tile then names the source. */
  credit?: string;
  photos: number;
  open: number;
  climate: string;
  /** The six species whose habitat climate is nearest (src/lib/core/near.ts), written at index time, by id. */
  near?: PageId[];
  /** Older names for the species, as binomials, written at index time (round thirty-one, 3). */
  syn?: string[];
  /** Every other older name of species rank, past the six of `syn`: searched, never shown (round sixty-seven; triage-66 N1). Absent in an index built before, and where there is none. */
  older?: string[];
  /**
   * Kew's older names for the plant (the dossier's `name.kew.synonyms`) that `syn` and `older` do not hold, written at
   * index time (`kewOlderOf`; round eighty, review-d 5): searched, never shown, never an address and never read by the
   * photograph rules. Absent in an index built before, where Kew was not read, and where there is none.
   */
  kew?: string[];
  /**
   * The record's older names (GBIF's, of `syn` and `older`) spelt as another page's accepted name, by another author than
   * that page's, written at index time (`homonymEntries`; round eighty-two, review 1's 3: 1,691 pages showed one as an
   * older name, "Sempervivum tectorum · older name: Sempervivum montanum", where the record's name is S. montanum Sibth.
   * & Sm. and the page S. montanum is Linnaeus's). Never in `syn` or `older`; searched only as a name typed, and said as
   * another author's name. Absent in an index built before, and where there is none.
   */
  hom?: string[];
  /**
   * For each of `hom`, the authors the record writes after it, as written (none where the record has none); or, since round
   * eighty-seven (review D's D13), Kew's authors for the name in this plant (`name.kew.by`), where the record writes none
   * or Kew's rows file the name here by another author than the other page's.
   */
  homBy?: string[][];
  /**
   * The names of the pages merged into this one by the owner's decision (`scripts/merged-pages.txt`), as binomials: the
   * page reads each one's GBIF key and answers its old address (`occurrences.keys` with a `slug`), written at index time
   * (`mergedNamesOf`; round eighty-three). The search puts this page first among the pages that hold such a name typed
   * as a name (`mergedTyped` of `$core/search`), and its row says why ("Echeveria peacockii is merged into this page"):
   * Kew's file keeps Echeveria peacockii under Dudleya pulverulenta too, and the alphabet put that page first. Each name is
   * also one of `syn`, `older` or `hom`, as the index builder writes them. Absent in an index built before, and where
   * there is none.
   */
  merged?: string[];
  /**
   * GBIF's name for the page's own key, where Kew's name heads the page (`name.gbif.scientific`, species part), when the
   * page answers to it (one of `syn` or `older`), written at index time (round eighty-six; review-w W1, review-p P10):
   * a row found by it says "GBIF's name for this plant", as the species page does, never "older name". Absent in an index
   * built before (the rows then say "older name", as they did), and on a page GBIF's own name heads.
   */
  gname?: string;
  /** The day the species' dossier last changed in substance, as whole days since 1970-01-01 (src/lib/dossier/changed.ts; round sixty-three): the sitemap's lastmod. Absent in an index built before. */
  changed?: number;
  /**
   * Round 311 (the owner's D52): the day or days the species' habitat figures were read, as its own source line gives them
   * (`rdOf`, src/lib/dossier/read-day.ts): days since 1 January 2026, one number, or [earliest, latest] where its sources
   * were read on different days. Absent without an ok habitat climate, and in an index built before (a list then says the
   * day read is not held for its rows).
   */
  rd?: import('./read-day').Rd;
  /**
   * How many of iNaturalist's observations are marked captive or cultivated for the species, as `scripts/species-list.txt`
   * counts them by Kew's plant_name_id (round eighty-five; outside review A14): the search's tie-break before the
   * photographs ("saffron" is Crocus sativus). Absent in an index built before, and for a page the list does not count.
   */
  grown?: number;
  /**
   * The record low at the typical cell, °C to one decimal (round eighty-seven, derived agent; the plan's C5): the dossier's
   * `climate.extremes.minAbs` as the page shows it (NASA POWER's daily series, lapse-corrected; `setAsideExtremes`: none
   * where the extremes were read at sea or beyond a lapse correction). Absent where the page shows no record low, and in
   * an index built before.
   */
  low?: number;
  /** Round 376 (the reviewer's reply 92): 1 where `low` was read in a weather cell part sea (`isPartSea`), which browse counts at the foot of its record-low filter. */
  sea?: 1;
  /** Round 414: 1 where rain gauges show `rain` to be too high (`climate.gauges`), so it is said to read high wherever it is printed. */
  wet?: 1;
  /**
   * Round 412: the state or province and country `low` was read in (`climate.place`, Natural Earth's, the typical cell's), so
   * a list in the order of the record low can say it: first in Angola's list stood a low read in Ontario. Written only with
   * `low`; absent where the dossier names no place, and in an index built before.
   */
  spot?: string;
  /** Round 382: 1 where the page's records are from a download of their own (`occurrences.part`): one of the most recorded species, read again and no longer in part. */
  part?: 1;
  /**
   * The day the page was first seen, as whole days since 1970-01-01 like `changed` (round eighty-seven, derived agent; the
   * plan's C5; `firstSeen`): the earliest day the dossier records (its build, a source's reading, a carried row's build, a
   * photograph's or the summary's reading), or the day an index before gave, whichever is earlier. A dossier keeps no
   * first build of its own, so for a page built before round eighty-seven this is the earliest day it still records, no
   * earlier than the day it was first built and perhaps later (every day a dossier records is a build's or a later
   * reading's; the integration put "no later" right); from round eighty-seven each index carries it to the next. Absent in an index
   * built before.
   */
  first?: number;
  /**
   * The rain a year in mm, rounded to the whole mm, as the species page's rain card shows it (`yearRain`: the median of
   * the cells' yearly totals, or the twelve monthly medians added in a dossier built before round 63), written at index
   * time (round 104; the second hand-off's round 9) for the search's rows and, from round 10, browse's filters. Absent
   * where the page has no habitat climate, and in an index built before.
   */
  rain?: number;
  /** The habitat year's season (`seasonKey` of `growingYear`; `$core/season-key`), written with `rain`. Absent with it. */
  yr?: import('../core/season-key').SeasonKey;
  /**
   * The records the habitat climate rests on (`climate.records`, those placed to within 10 km or 30 km), written at index
   * time (round 180; the review hand-off's 82.2) for the genus sheet and the CSV. Absent where the page has no habitat
   * climate, and in an index built before.
   */
  rec?: number;
  /**
   * The habitat's coldest month's mean nightly low, °C to one decimal (`coldestNightOf`: the lowest of the twelve monthly
   * mean nights of the habitat's median year, CHELSA's, as the species page's chart gives it), written at index time
   * (round 202; the review hand-off's 77.3) for browse's second cold filter and order: the record low is missing where
   * records are placed only to 30 km (every Lithops), this is not. Absent where the page has no habitat climate, and in
   * an index built before.
   */
  night?: number;
  /**
   * The page's care group (`archFor`, `$core/arch`: the reference's list, where Kew's description agrees), written at
   * index time (round 202; 77.2). Absent where the page states no group, and in an index built before.
   */
  group?: import('../core/arch').ArchKey;
  /** Kew's life form, as Kew's file words it (`distribution.kew.lifeform`; round 202, 77.2). Absent where none, and in an index built before. */
  life?: string;
}

/**
 * The three fields round 202 writes for browse (the review hand-off's 77.2 and 77.3), as the species page reads them: the
 * coldest month's mean night (`coldestNightOf`), the care group (`archFor`, the page's own call: the reference's table,
 * where Kew's description agrees) and Kew's life form as Kew's file words it. Each absent where there is none.
 */
export function kindOf(d: { name: { scientific: string; family?: string | null }; distribution: { kew?: { lifeform?: string; climate?: string } | null }; climate: Parameters<typeof coldestNightOf>[0] }): Pick<IndexEntry, 'night' | 'group' | 'life'> {
  const night = coldestNightOf(d.climate);
  const group = archFor(d.name.scientific, d.name.family, d.distribution.kew ?? null)?.arch.key;
  const life = d.distribution.kew?.lifeform?.trim() || undefined;
  return { ...(night !== undefined ? { night } : {}), ...(group ? { group } : {}), ...(life ? { life } : {}) };
}

/** The coldest month's mean night the index carries (`night`): the lowest monthly `tmin` of a climate that is ok with twelve months, one decimal. */
export function coldestNightOf(climate: { status?: string; months?: ReadonlyArray<{ tmin: number }> | null } | null | undefined): number | undefined {
  const months = climate?.status === 'ok' ? climate.months : null;
  if (!months || months.length !== 12 || months.some((m) => !Number.isFinite(m.tmin))) return undefined;
  return Math.round(Math.min(...months.map((m) => m.tmin)) * 10) / 10;
}

/** The records the climate rests on, for the index (`rec`): a whole count, or undefined where there is no habitat climate. */
export function recordsOf(climate: { status?: string; records?: unknown } | null | undefined): number | undefined {
  const n = climate?.status === 'ok' ? climate.records : undefined;
  return typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : undefined;
}

/** One vernacular name as a dossier holds it (src/lib/dossier/schema.ts `Vernacular`); `preferred`, `sources` and `alsoFrom` are absent in a dossier whose names were fetched before, and read as "not preferred" and "one source". */
export type VernacularName = { name: string; lang?: string; source?: string; preferred?: boolean; sources?: number; alsoFrom?: string[]; under?: { name: string; gbif: number } };

/** What `englishNames` needs to know of the corpus to set a name back for naming another genus: the species' own genus, and every genus of the corpus in lower case (`generaOf`). */
export interface NameScope {
  genus?: string;
  genera?: ReadonlySet<string>;
  /**
   * The species' own older names (GBIF's synonyms and Kew's, `name.synonyms` and `name.kew.synonyms`), as binomials
   * with or without an author: a common name that is one of them, or one of them spelt one letter otherwise, is a
   * scientific name and is not shown (round eighty, A; review-d 7).
   */
  older?: readonly string[];
  /**
   * The one-word names this species does not head with (`nameKey`s; round eighty-four, review-d D9): another species'
   * sources give the name more often, or as often (`sharedHeadlines`, which `--index` writes into the dossier as
   * `name.shared`, so the species page reads the same). Such a name is not shown, as a generic noun is not; it stays
   * searchable as a spelling.
   */
  shared?: readonly string[];
  /**
   * The quoted English Wikipedia article's title and lead (round 176; the review hand-off's round 67): where the title is
   * neither the scientific name, the genus nor an older name, it heads the page; else a name a source marks preferred, in
   * any language, that the lead uses. Absent: no article quoted, and the rule runs as before.
   */
  wiki?: { title: string; text?: string };
  /** The page's address after /species/, for a hand-list name entry that holds on one page (`$core/hand-list`). */
  page?: string;
  /**
   * Round 308: filled by `englishNames` for a caller that counts (the index step's line): the name that would have led
   * before the hand list set any back (`first`), and the names it set back (`setBack`).
   */
  report?: { first?: string; setBack?: string[] };
}

import { canonicalSynonym } from '../core/names';
import { authorKey, plainlyAnother } from './authors';
import { words as searchWords } from '../core/postings';
import { GENERIC_NOUNS } from '../core/search';
import { handName } from '../core/hand-list';
import { slurName } from '../core/names-rule';

/**
 * A hybrid formula: a name followed by "×" or a lone "x" and another epithet or name ("Mentha aquatica × spicata",
 * "Fragaria chiloensis (L.) Mill. × F. virginiana Mill."), as GBIF lists one among a hybrid's synonyms (round eighty-two).
 * A nothospecies ("Mentha × piperita", "Mentha xpiperita") is not one: its sign stands before the epithet.
 */
export const isHybridFormula = (s: string) => /^[A-Z][a-z-]+ [a-z][a-z-]+\b.*\s[×x]\s+(?:[A-Z][a-z-]*\.?\s+)?[a-z]/.test(s.trim());

/**
 * A species' older names as the index carries them (round thirty-one, 3): as binomials (or a variety or subspecies), other-genus
 * ones first (the ones a label most often carries), six in `syn`, which the picker shows; and every other one of species rank
 * in `older`, searched and never shown: past the sixth, 13,352 label names such as "Ferocactus glaucescens" found nothing, and
 * "Neolloydia conoidea" answered another species (round sixty-seven; triage-66 N1, S-B1).
 */
export function olderNamesOf(accepted: string, synonyms: readonly string[] = []): { syn: string[]; older: string[] } {
  const genus = accepted.split(' ')[0];
  // The accepted name's own words, the hybrid sign aside: "Mentha xpiperita", GBIF's way of writing Mentha × piperita, is
  // the species' own name, not an older one (round eighty-two, F; review 1's 27).
  const own = accepted.replace(/×\s*/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const isOwn = (x: string) => { const [g, e, ...rest] = x.toLowerCase().split(' '); return !rest.length && `${g} ${e.replace(/^x(?=[a-z])/, '')}` === own; };
  // A hybrid formula ("Mentha aquatica × spicata", "Fragaria chiloensis x virginiana") is two parents, not a name: cut to its
  // first two words it was the first parent, shown as an older name of the hybrid (k125188 "older name: Mentha aquatica").
  const all = [...new Set(synonyms.filter((s) => !isHybridFormula(s)).map(canonicalSynonym).filter((x): x is string => !!x && x !== accepted && !isOwn(x)))].sort((a, b) => Number(a.startsWith(genus + ' ')) - Number(b.startsWith(genus + ' ')));
  return { syn: all.slice(0, 6), older: all.slice(6).filter((x) => x.split(' ').length === 2) };
}

/**
 * A page's own older names for the index (round eighty-five, the owner's decision 6; review-d D1): GBIF's synonyms of
 * the record and the names GBIF files under the species' varieties (`name.infra`), less those Kew's file places only in
 * another plant (`name.kew.elsewhere`, written by `--fill kew-names`). `away` is that set, for the count.
 */
export function keptNames(name: { synonyms?: readonly string[]; infra?: readonly string[]; kew?: { elsewhere?: readonly string[] } | null }): { own: string[]; infra: string[]; away: ReadonlySet<string> } {
  const away = new Set(name.kew?.elsewhere ?? []);
  return { own: (name.synonyms ?? []).filter((s) => !away.has(s)), infra: (Array.isArray(name.infra) ? name.infra : []).filter((s) => typeof s === 'string' && !away.has(s)), away };
}

/**
 * Kew's older names for a plant as the index carries them (round eighty; review-d 5: on 38 of 109 sampled pages, 757 of
 * Kew's older names found nothing, "Echinocactus chrysacanthus" and Aloe framesii's "Aloe amoena" among them): each name
 * of `kew` (`name.kew.synonyms`, species rank, without authors) whose words as the search reads them are neither the
 * accepted name's nor those of a name already `held` (`syn` and `older`), once, in Kew's order. The search reads them as
 * it reads `older`; the shown older names, the addresses and the photograph rules read `syn` and `older` alone, so
 * nothing a page shows changes.
 */
export function kewOlderOf(accepted: string, held: readonly string[], kew: readonly string[] | undefined): string[] {
  const key = (n: string) => searchWords(n).join(' ');
  const seen = new Set([accepted, ...held].map(key));
  const out: string[] = [];
  for (const raw of kew ?? []) {
    if (typeof raw !== 'string') continue;
    const n = raw.trim().replace(/\s+/g, ' ');
    const k = key(n);
    if (!k || k.split(' ').length < 2 || seen.has(k)) continue;
    seen.add(k);
    out.push(n);
  }
  return out;
}

/**
 * The names of the pages merged into a page, as the index carries them (`merged`; round eighty-three): of the other keys
 * the page reads (`occurrences.keys`), each one that came with an old address (`slug`), which only a merge of
 * `scripts/merged-pages.txt` gives (`mergeKeys`), its name as GBIF writes it, without the author (`canonicalSynonym`),
 * once, in the keys' order, never the page's own name. A page not yet built with its merge, or with none, has none.
 */
export function mergedNamesOf(accepted: string, keys: ReadonlyArray<{ name?: unknown; slug?: unknown }> | null | undefined): string[] {
  const out: string[] = [];
  for (const k of keys ?? []) {
    if (typeof k?.slug !== 'string' || !k.slug || typeof k.name !== 'string') continue;
    const n = canonicalSynonym(k.name.trim().replace(/\s+/g, ' '));
    if (n && n !== accepted && !out.includes(n)) out.push(n);
  }
  return out;
}

/** Folded for comparing words: accents off, lower case. */
const foldWord = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** The genus of a scientific name (or a genus name itself), in lower case, past a leading hybrid sign ("× Gasteraloe beguinii" is gasteraloe). */
const genusWord = (name: string) => foldWord(name.trim().replace(/^(?:×\s*|x\s+)/i, '').split(/\s+/)[0] ?? '');
/** Every genus of a list of names (scientific names, or genus names), in lower case: the corpus's genera for `NameScope`. */
export function generaOf(names: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const n of names) { const g = genusWord(n); if (g) out.add(g); }
  return out;
}

/**
 * The first letter as a capital, and nothing else changed: a name listed in lower case ("flooded-gum") reads as a name
 * under the species ("Flooded-gum"). Capitals inside a name are the source's and stay: lowering the one after a hyphen
 * (decided in round sixty-one) made "Apple-of-Peru" "Apple-of-peru" and "Black-eyed-Susan" "Black-eyed-susan", so it
 * was taken out before it shipped (round sixty-one, the first deploy's index).
 */
// Past a leading ʻokina, modifier letter or apostrophe: "ʻihi" is "ʻIhi" (round sixty-two; the corpus review, 10a).
const firstUp = (s: string) => { const lead = /^[\p{Lm}'’‘]*/u.exec(s)![0]; const c = [...s.slice(lead.length)][0] ?? ''; return /\p{Ll}/u.test(c) ? lead + c.toLocaleUpperCase('en') + s.slice(lead.length + c.length) : s; };
/** Words a Title Case name leaves in lower case, which say nothing of a source's way with capitals. */
const SMALL_WORDS = new Set(['a', 'an', 'and', 'at', 'by', 'de', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with']);
/**
 * One name whatever its case, hyphens, spacing, apostrophes, accents or a trailing full stop, and written open or closed:
 * "String-of-Pearls" and "String of pearls", "Pig's ear" and "Pigs ear", "Century plant" and "Centuryplant", "Northern
 * Rātā" and "Northern rata", "Spring starflower." and "Spring starflower" are one name given twice. Apostrophes, accents,
 * the full stop and closed compounds were kept apart before, and 302 species showed one name twice under their title,
 * while /about/how said apostrophes were pooled (round sixty-seven; triage-66 N5, S-B6, R45-9).
 */
export const nameKey = (s: string) => s.normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’‘`ʼ]/g, '').replace(/\.+\s*$/, '').replace(/[-\s]+/g, '').trim();

/** The words of a spelling, split on spaces and hyphens, as written. */
const tokensOf = (s: string) => s.split(/[\s-]+/).filter(Boolean);
/**
 * The genus names English uses as nouns of its own, so that a name ending in one is a grower's word and not another
 * genus named as a genus ("Lace aloe" for Aristaloe aristata, "Autumn crocus" for Colchicum, "Zebra haworthia" for
 * Haworthiopsis, "Night-blooming cereus" for Selenicereus, "Peacock iris" for Moraea, "Red yucca" for Hesperaloe). A
 * fixed list, written here and on /about/how; any other genus as a name's last word sets the name back (round sixty-two;
 * the verification review's search 16).
 */
// anemone, aralia, geranium, acacia, verbena and petunia: "Tree anemone", "Ming aralia", "Rose geranium", "Sweet acacia"
// were set back behind a misspelling ("Tree-anomone") or a name no grower uses (round sixty-nine; triage-68 N2, S-F3).
// Chrysanthemum and hibiscus stay off: "Max chrysanthemum" would head Leucanthemum maximum over "Shasta daisy".
export const ENGLISH_USE: ReadonlySet<string> = new Set(['acacia', 'agave', 'aloe', 'amaryllis', 'anemone', 'aralia', 'cereus', 'crocus', 'geranium', 'haworthia', 'iris', 'lotus', 'mimosa', 'petunia', 'verbena', 'yucca']); // lotus and mimosa: Nelumbo nucifera's and Leucaena's English names in the live index (round sixty-two, after --names)
/** An epithet's stem, so a genus transfer that changed its ending ("dichotoma", "dichotomum") still reads as one epithet. */
const stem = (w: string) => foldWord(w).replace(/(?:us|um|a|is|e|es|i)$/, '');
/** Whether two words are one spelling or one letter apart: one added, dropped, changed, or two neighbours swapped. */
export function oneLetterApart(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
/**
 * Whether a common name is the species' own scientific name or one of its older names, written as an English one: two
 * words, the first the genus of the name or older name, the second its epithet or that spelt one letter otherwise, in any
 * case (round eighty, A; review-d 7): "Calathea musaica" on Goeppertia kegeljanii, "Veronica recurva" on Veronica albicans
 * and "Gerbera anandra" (Catalogue of Life's spelling of Gerbera anandria) on Leibnitzia anandria. Such a name is not
 * shown, whether or not another English name is given (before, it was set back and shown when it was the only one).
 */
export function scientificOfOwn(spelling: string, scope: NameScope): boolean {
  const ws = spelling.trim().split(/\s+/);
  if (ws.length !== 2) return false;
  const [g, e] = ws.map(foldWord);
  if (!/^[a-z]+$/.test(g) || !/^[a-z-]+$/.test(e)) return false;
  for (const n of [scope.genus ?? '', ...(scope.older ?? [])]) {
    const w = n.replace(/^(?:×\s*|x\s+)/i, '').trim().split(/\s+/);
    if (w.length < 2 || !/^\p{Ll}/u.test(w[1])) continue;
    if (foldWord(w[0].replace(/^×/, '')) === g && oneLetterApart(foldWord(w[1].replace(/^×/, '')), e)) return true;
  }
  return false;
}

/**
 * The names one vernacular value gives: a value with commas is a list of names (round sixty-three, N1; the lead's count
 * of the live corpus: 1,843 of 103,256 values held a comma, every one read a list of alternatives, "Sago palm, King
 * sago, Sago cycad, Japanese sago palm", and none an inverted form such as "Cactus, barrel"), split on each comma with
 * or without a space after it, each part trimmed with its spaces closed up, empty parts dropped, and a part given twice
 * in one value given once. A value with no comma is one name, as before.
 */
export function namesOf(value: string): string[] {
  // A comma inside brackets does not part names: "Prickly pear (Indian fig, Barbary fig)" is one name, where it was
  // "Prickly pear (Indian fig" and "Barbary fig)" (round sixty-seven; triage-66 N7, R45-9).
  const parts: string[] = [];
  let depth = 0, at = 0;
  for (let i = 0; i < value.length; i++) {
    const c = value[i];
    if (c === '(' || c === '[') depth++;
    else if ((c === ')' || c === ']') && depth > 0) depth--;
    else if (c === ',' && depth === 0) { parts.push(value.slice(at, i)); at = i + 1; }
  }
  parts.push(value.slice(at));
  return [...new Set(parts.map((x) => x.trim().replace(/\s+/g, ' ')).filter(Boolean))];
}

/** A letter of a script other than the Latin alphabet's (the marks, punctuation and modifier letters such as ʻ apart). */
const FOREIGN_LETTER = /(?![\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}])\p{L}/u;
/**
 * An English name as a source wrote it, read in the Latin alphabet (round eighty-four; review-s S12): letters of another
 * script left at its end are taken off ("Asian Indian mallow ا", "Hairy phloxا" are "Asian Indian mallow", "Hairy
 * phlox"), and a name with any inside is not an English name ("アマミナキリスゲ（Amami-nakirisuge）", "Китайски лептопус",
 * "قهوة سنا", 23 of the live index's English names, 29 October 2026). Null for none. The Latin alphabet's own letters stay,
 * whatever their accents ("Northern rātā", "ʻōhiʻa"): which language a name in it is cannot be read from its letters.
 */
export function latinName(name: string): string | null {
  // A modifier letter left at the end is a slip of the source, not a letter of the name ("Wild Bell Appleˌ"; round
  // eighty-five, review-s S12); one at the start stays ("ʻōhiʻa").
  const t = name.trim().replace(/\s*(?:(?![\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}])\p{L}[\p{M}]*)+\s*$/u, '').replace(/[\p{Lm}\p{Sk}]+$/u, '').trim();
  return t && !FOREIGN_LETTER.test(t) && !NOT_ENGLISH.test(t) ? t : null;
}
/**
 * The Latin alphabet's letters that modern English spelling does not use (round eighty-five; review-s S12: Icelandic
 * "Ætihvönn" on Angelica archangelica, "Garðabrúða" on Valeriana officinalis, given as English names): eth, thorn and
 * ash. A name in which one stands is another language's. A Danish ø in a person's name ("Holbøll's Rockcress") stays.
 */
const NOT_ENGLISH = /[ðÐþÞæÆ]/u;

/**
 * Single words that name a kind of plant, not a species: shown only when no source gives a fuller name, as a bare genus
 * word is. One dataset's "Cherry" for Malpighia emarginata and one row's "Cactus" for two Copiapoa species were headlines
 * (round sixty-seven; triage-66 N3, S-B3, S-B11). A fixed list, written here and on /about/how.
 */
export { GENERIC_NOUNS }; // the list is the search's too (round seventy-two; triage F9), so it lives in core
/** Whether a name is one generic noun (`GENERIC_NOUNS`), in any case, hyphens apart, a plural "s" allowed. */
export function genericNoun(spelling: string): boolean {
  const ts = tokensOf(spelling.trim());
  if (ts.length !== 1) return false;
  const w = foldWord(ts[0]).replace(/[^a-z]/g, '');
  return GENERIC_NOUNS.has(w) || (w.endsWith('s') && GENERIC_NOUNS.has(w.slice(0, -1)));
}

/**
 * What the audit flags in a name, never rewritten, since a source spelt it so (round sixty-seven; triage-66 N9, S-B11,
 * IND's "Lady of the night)"): a fragment (a word of one to three letters that a source gives only inside a list, or a word
 * cut by " -", "White -fld"), a
 * trailing full stop, a bracket opened and not closed or closed and not opened.
 */
export function nameFlags(spelling: string, alone = true): Array<'fragment' | 'trailing-dot' | 'bracket'> {
  const out: Array<'fragment' | 'trailing-dot' | 'bracket'> = [];
  const s = spelling.trim();
  const letters = s.replace(/[^\p{L}]/gu, '');
  // A short word is a fragment only as a part of a list ("Pigeo", "Country" from a list cut short): "Fig" and "Tea" given alone are names.
  if ((!alone && tokensOf(s).length === 1 && letters.length > 0 && letters.length < 4) || /\s-\p{L}/u.test(s)) out.push('fragment');
  if (/\.$/.test(s) && !/\b(?:St|Mt|Jr|Sr|Dr)\.$/.test(s)) out.push('trailing-dot');
  let depth = 0, bad = false;
  for (const c of s) {
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') { depth--; if (depth < 0) bad = true; }
  }
  if (bad || depth !== 0) out.push('bracket');
  return out;
}

/**
 * Whether a name is a bare genus word (round sixty-three, N2, the owner's decision): one word, in any case and with any
 * accents, that is the species' own genus ("Aloe" for Aloe vera), another genus of the corpus (`scope.genera`), or a
 * genus English uses as a noun (`ENGLISH_USE`: "Lotus" for Nelumbo nucifera). Such a word names a genus, so it is the
 * headline only when no source gives the species a longer name; it stays among the names.
 */
export function bareGenus(spelling: string, scope: NameScope = {}): boolean {
  const ts = tokensOf(spelling.trim());
  if (ts.length !== 1) return false;
  const w = foldWord(ts[0]).replace(/[^a-z]/g, '');
  return !!w && (ENGLISH_USE.has(w) || (!!scope.genus && w === genusWord(scope.genus)) || !!scope.genera?.has(w));
}

/**
 * A species' English common names as the index and the species page show them (round sixty-one, decision 7; round
 * sixty-two, decision 3). Before, the first name GBIF listed was shown as it was written, so Curio rowleyanus was
 * "String-Of-Beads Senecio" on its tile, its row and its page title, while "String-of-Pearls" sat in `commons`.
 *
 * The rule, with no name picked by hand:
 *   1. English names only (`lang` "eng"). A source's value with commas is a list of names, each its own name, given by
 *      that row's sources (`namesOf`; round sixty-three, N1), a comma inside brackets not parting them. Spellings of
 *      one name (case, hyphens, spaces, apostrophes, accents, a trailing full stop, a compound written open or closed:
 *      `nameKey`) are one name, and it is given by as many sources as give any of its spellings, each source counted
 *      once (round sixty-seven; triage-66 N5).
 *   2. Set back, after every name that is not: a semicolon list of several names; the species' own scientific name
 *      written as an English one ("Podocarpus costalis"; round sixty-seven, N3); and, with `scope`, another genus of the
 *      corpus named alone ("Osteospermum" for a Dimorphotheca), or a name of two words or more whose last word is another genus of the corpus ("Flatleaf Senecio" and "String-of-Beads Senecio" for a
 *      Curio), unless that word is one English uses as a noun of its own (`ENGLISH_USE`: "Lace aloe", "Autumn crocus",
 *      "Zebra haworthia", "Peacock iris"); or that is another genus followed by the species' own epithet (an older name
 *      of it, "Senecio rowleyanus" for Curio rowleyanus). Words are compared in any case: the rule read a source's
 *      capitals, and the same name was set back or shown by how one source happened to write it (round sixty-two; the
 *      verification review's search 16; A34). A genus word that is not the last ("Arum lily") is not read.
 *   2a. A single word that names no species goes after every longer name and before the set-back ones, so it is the
 *      headline only when no source gives a fuller name: a bare genus word that is not set back (the species' own genus,
 *      "Aloe" for Aloe vera, or a genus English uses as a noun, "Lotus" for Nelumbo nucifera; `bareGenus`; round
 *      sixty-three, N2), a generic noun ("Cherry", "Cactus": `GENERIC_NOUNS`), and one word that a source gives only as a
 *      part of a list ("Coral" from "Aloe, Coral") (round sixty-seven; triage-66 N3, N7).
 *   3. Then the name more sources give, each source counted once (round sixty-seven; triage-66 N3: one dataset's
 *      preferred flag made Malpighia emarginata "Cherry" over "Barbados cherry", given by six).
 *   4. Then a name GBIF marks preferred, which only breaks a tie.
 *   5. Then GBIF's order (a list's names in their place in it).
 * Of a name's spellings, one without a trailing full stop is shown before one with it, then the one more sources give,
 * then, on a tie, one a botanical source gives before one only a source outside botany gives (`OUTSIDE_BOTANY`), then
 * the one the species' botanical sources write more often across all its names (round seventy; triage-69 N4), then one
 * written open before one written closed (round sixty-nine; triage-68 N2), then the one GBIF lists first.
 * Its capitals are read word by word across every spelling of the name (`casedSpelling`). Preferred flags and source
 * counts exist only for names fetched since round sixty-two's `--names` step; for the rest, every spelling row counts as
 * one source. The first letter is shown as a capital, and every name stays in the answer, so every alternative stays
 * searchable: `common` is the rule's choice, `commons` every other English name in the rule's order, one spelling each.
 */
type NameGroup = { at: number; spellings: Map<string, { from: Set<string>; at: number }>; from: Set<string>; preferred: boolean; alone: boolean };
/** The English names of a species' rows, one group a name (`nameKey`), each with its spellings and its sources (`englishNames`' rule 1), and every name's words with its sources. */
function nameGroups(vernacular: VernacularName[]): { groups: Map<string, NameGroup>; across: Array<{ words: string[]; from: ReadonlySet<string> }> } {
  type Spelling = { from: Set<string>; at: number };
  const groups = new Map<string, NameGroup>();
  // Every English name the species' sources give, as words, with its sources: how they write a word across all its names
  // decides a tie between spellings of one (round seventy; triage-69 N4).
  const across: Array<{ words: string[]; from: ReadonlySet<string> }> = [];
  let seq = 0; // each name's place in GBIF's order, a list's names each in its own (round sixty-three, N1)
  vernacular.forEach((v, i) => {
    if (v.lang !== 'eng' || typeof v.name !== 'string') return;
    // The row's sources: the named ones by name, so one source giving three spellings is one (the corpus review, 8);
    // the rest (a row with no source, or a count from a dossier fetched before) each its own, the same for every name
    // the row lists, so a source counts once per name and never once per list (round sixty-three, N1).
    const named = [v.source, ...(Array.isArray(v.alsoFrom) ? v.alsoFrom : [])].filter((x): x is string => typeof x === 'string' && !!x.trim()).map((x) => `s:${x.trim()}`);
    const total = Number.isInteger(v.sources) && v.sources! > 0 ? v.sources! : 1;
    const own = new Set(named);
    for (let j = own.size; j < total; j++) own.add(`#${i}:${j}`);
    // Round 308: a name the names rule holds (`$core/names-rule`) is no name of the species here, whatever file it was
    // read from: the second guard, after the builder's.
    const names = namesOf(v.name).flatMap((n) => { const l = latinName(n); return l && !slurName(l) ? [l] : []; });
    for (const name of names) {
      const at = seq++;
      across.push({ words: spellingWords(name), from: own });
      const k = nameKey(name);
      if (!k) continue;
      const g = groups.get(k) ?? { at, spellings: new Map(), from: new Set<string>(), preferred: false, alone: false };
      // A spelling's sources as a set too, so one source giving it in two rows counts once (round sixty-seven; R45-9).
      const sp = g.spellings.get(name) ?? { from: new Set<string>(), at };
      for (const x of own) { sp.from.add(x); g.from.add(x); }
      g.spellings.set(name, sp);
      g.preferred ||= v.preferred === true;
      g.alone ||= names.length === 1;
      groups.set(k, g);
    }
  });
  return { groups, across };
}

/**
 * The one-word English names a species' sources give, by `nameKey`, with how many sources give each (round eighty-four;
 * review-d D9): what `sharedHeadlines` compares across the reference. Generic nouns are left out (they head nothing).
 */
export function oneWordNames(vernacular: VernacularName[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const [k, g] of nameGroups(vernacular).groups) {
    const any = [...g.spellings.keys()][0];
    if (tokensOf(any.trim()).length !== 1 || genericNoun(any)) continue;
    out.set(k, g.from.size);
  }
  return out;
}

/**
 * The one-word names each species does not head with (round eighty-four; review-d D9: "Fig" headed Ficus nymphaeifolia, F.
 * prolixa and F. tinctoria beside Ficus carica, "Ginger" Zingiber collinsii and Z. gramineum beside Z. officinale, "Pepper"
 * Piper ponapense, a page of no photograph, beside Piper nigrum, and "Bamboo" two Phyllostachys). A one-word name two
 * species or more of one genus hold names the one whose sources give it most often; where two give it equally often, it
 * names none of them. Every other holder of the genus does not head with it, nor show it: it stays searchable. Ficus
 * carica keeps "Fig" (six sources against one), Zingiber officinale "Ginger". Holders of other genera are not compared:
 * "Rose" on a Cotoneaster is the search's to set back (`$core/search`), and "Sycamore" names a maple in Britain and a plane
 * in America. By page key, the names lost, sorted; a page that loses none is not listed.
 */
export function sharedHeadlines(pages: Iterable<{ key: string; genus: string; names: ReadonlyMap<string, number>; grown?: number }>): Map<string, string[]> {
  const all = [...pages];
  const by = new Map<string, Array<{ key: string; n: number }>>();
  for (const p of all) for (const [k, n] of p.names) { const id = `${foldWord(p.genus)} ${k}`; const xs = by.get(id); if (xs) xs.push({ key: p.key, n }); else by.set(id, [{ key: p.key, n }]); }
  const out = new Map<string, string[]>();
  const lose = (key: string, k: string) => { const l = out.get(key) ?? []; if (!l.includes(k)) l.push(k); out.set(key, l); };
  for (const [id, xs] of by) {
    if (xs.length < 2) continue;
    const max = Math.max(...xs.map((x) => x.n));
    const winners = xs.filter((x) => x.n === max);
    const k = id.slice(id.indexOf(' ') + 1);
    for (const x of xs) if (winners.length > 1 || x.n < max) lose(x.key, k);
  }
  // Across genera (round eighty-five; review-d D13: "Beet" headed Patellifolia procumbens, once Beta procumbens, beside
  // Beta vulgaris; "Chestnut" Pochota fendleri, where Castanea is the chestnut): a one-word name a species of another
  // genus is given more often, and that growers grow more (`grown`, the species list's count), is that species'; both must
  // say so, so a name each genus has its own claim to ("Sycamore", a maple in Britain and a plane in America; "Pawpaw")
  // is taken from neither on one count alone, and a tie takes nothing away.
  const across = new Map<string, Array<{ key: string; genus: string; n: number; g: number }>>();
  for (const p of all) for (const [k, n] of p.names) { const xs = across.get(k); const x = { key: p.key, genus: foldWord(p.genus), n, g: p.grown ?? 0 }; if (xs) xs.push(x); else across.set(k, [x]); }
  for (const [k, xs] of across) {
    if (new Set(xs.map((x) => x.genus)).size < 2) continue;
    for (const x of xs) if (x.g > 0 && xs.some((y) => y.genus !== x.genus && y.n > x.n && y.g > x.g)) lose(x.key, k);
  }
  for (const l of out.values()) l.sort();
  return out;
}

export function englishNames(vernacular: VernacularName[], scope: NameScope = {}): { common?: string; commons?: string[] } {
  const { groups, across } = nameGroups(vernacular);
  if (!groups.size) return {};
  const ownWords = scope.genus ? scope.genus.trim().replace(/^(?:×\s*|x\s+)/i, '').split(/\s+/) : [];
  const own = ownWords.length ? foldWord(ownWords[0]) : '';
  const epithet = ownWords[1] && /^\p{Ll}/u.test(ownWords[1]) ? ownWords[1] : '';
  const genera = scope.genera;
  const other = (w: string) => { const f = foldWord(w).replace(/[^a-z]/g, ''); return !!f && f !== own && !!genera?.has(f); };
  const setBack = (spelling: string): boolean => {
    if (/;/.test(spelling)) return true; // a comma list is split by `namesOf` and never reaches here (round sixty-three, N1)
    // The species' own scientific name, written as an English one: no common name (round sixty-seven; triage-66 N3, S-B11).
    if (epithet && nameKey(spelling) === nameKey(`${ownWords[0]} ${epithet}`)) return true;
    if (!genera) return false;
    const ts = tokensOf(spelling);
    // Another genus as the last word of a name of two words or more, in any case, unless English uses it as a noun.
    const last = ts[ts.length - 1] ?? '';
    if (ts.length >= 2 && other(last) && !ENGLISH_USE.has(foldWord(last).replace(/[^a-z]/g, ''))) return true;
    // Another genus's name alone ("Osteospermum" for Dimorphotheca jucunda): a genus, not this species' English name,
    // unless English uses it as a noun (round sixty-two, after the --names step: 1,613 shown names changed, and the
    // audit's sample showed one).
    if (ts.length === 1 && other(last) && !ENGLISH_USE.has(foldWord(last).replace(/[^a-z]/g, ''))) return true;
    // Another genus and the species' own epithet, in any case: an older name of it, written as an English one ("Aloe
    // Variegata" escaped as "Aloe variegata" did not).
    const ws = spelling.split(' ');
    return ws.length === 2 && other(ws[0]) && !!epithet && stem(ws[1]) === stem(epithet);
  };
  const named = [...groups.values()].flatMap((g) => {
    const spelling = casedSpelling([...g.spellings].map(([s, c]) => ({ spelling: s, from: c.from, at: c.at })), across);
    // The species' own name or one of its older names, written as an English one, is not a common name (round eighty, A).
    if ([...g.spellings.keys()].some((x) => scientificOfOwn(x, scope))) return [];
    const back = setBack(spelling);
    // A single word that names no species: a bare genus word, a generic noun, or a word only ever given inside a list.
    const single = bareGenus(spelling, scope) || genericNoun(spelling) || (!g.alone && tokensOf(spelling).length === 1);
    // A one-word name another species of its genus is given more often (`scope.shared`; round eighty-four, D9): not shown.
    if (scope.shared?.length && tokensOf(spelling.trim()).length === 1 && scope.shared.includes(nameKey(spelling))) return [];
    // 0 a name; 1 a single word that names no species (rule 2a); 2 set back.
    return [{ spelling, tier: back ? 2 : single ? 1 : 0, at: g.at, sources: g.from.size, preferred: g.preferred, from: g.from as ReadonlySet<string> }];
  });
  // Debris is no name (round 176; finding 67.3): "Species code: Ea", or a name holding brackets or a slash.
  const kept = named.filter((n) => !debrisName(n.spelling));
  // Two names one edit apart are one name misspelt (round 176; finding 67.6: "Clubed begonia" beside "Clubbed begonia"):
  // folded into the one more sources give, on a tie the longer (a dropped letter is the commoner slip), with both
  // spellings' sources.
  const folded = foldSlips(kept);
  // GBIF's order last: each name's place is its first place in GBIF's list, which no two names share, so nothing after it could decide.
  folded.sort((a, b) => a.tier - b.tier || b.sources - a.sources || Number(b.preferred) - Number(a.preferred) || a.at - b.at);
  let names = folded.map((n) => firstUp(n.spelling));
  // The heading (round 176; the review hand-off's round 67): the quoted English Wikipedia article's title where it is a
  // name of the plant and not its scientific name (Peyote, not "Indian-dope"); else a name a source marks preferred, in
  // any language, that the article's lead uses. Either goes first; the rest keep the rule's order.
  // The title must be a name some source gives the plant, in any language or none (rule 3: Wikipedia's title alone names nothing).
  const given = new Set(vernacular.map((v) => nameKey(v.name ?? '')));
  const wt = wikiHeading(scope, ownWords, other);
  const head = (wt && given.has(nameKey(wt)) ? wt : undefined) ?? preferredInLead(vernacular, scope);
  if (head && !genericNoun(head)) names = [firstUp(head), ...names.filter((n) => nameKey(n) !== nameKey(head))];
  // A generic noun is never a headline (round seventy-two; triage F9: Copiapoa cinerascens and C. serpentisulcata were
  // "Cactus", and led the search for "cactus"), and since round eighty-one never one of the names shown either: "Cycad"
  // stood beside "Pago sago" as Cycas bougainvilleana's name (review D5). Where nothing fuller is given, no English name
  // is shown; the noun stays searchable as a spelling (`indexNames`), ranked after every fuller name (`$core/search`).
  names = names.filter((n) => !genericNoun(n));
  if (scope.report) { scope.report.first = names[0]; scope.report.setBack = []; }
  // A name on the hand list heads no page and is not among the first three shown; it stays in the list and the search
  // (round 176; `$core/hand-list`). Round 308: so does a name its rule holds ("Hottentot", the owner's ruling D74).
  const barred = names.filter((n) => handName(n, scope.page));
  if (scope.report) scope.report.setBack = barred;
  if (barred.length) { const rest = names.filter((n) => !barred.includes(n)); names = [...rest.slice(0, 3), ...barred, ...rest.slice(3)]; if (!rest.length) return { commons: barred }; }
  if (!names.length) return {};
  return names.length > 1 ? { common: names[0], commons: names.slice(1) } : { common: names[0] };
}

/**
 * The English names a species page shows by its heading (round 314), from `englishNames`' answer: at most four, the
 * first its lead (the title's, the share text's, the structured data's), three shown and the fourth a tap away.
 *
 * A name the hand list sets back is never the lead and never among the three shown first. `englishNames` puts such a
 * name after the first three others, which holds only where the page has three others: with fewer, the name stood
 * second or third, and where it was the page's only English name the page led with it (Lycium afrum's title and the
 * line under its heading on 17 December 2026, the day its name was set back). Here it is shown only as the fourth, behind
 * three others; where there are not three others it is not shown by the heading at all, and a page left with no
 * other English name shows its scientific name alone. Nothing is removed from the page's own data or from the
 * search (round 176's rule; rule 3).
 */
export function shownNames(names: { common?: string; commons?: string[] }, page?: string): string[] {
  const all = [names.common, ...(names.commons ?? [])].filter((x): x is string => !!x);
  // Round 399: an index written before the rule may hold debris, or the page's own Latin with a word after it ("Hibbertia sericea sericea").
  const open = all.filter((n) => !handName(n, page) && !debrisName(n) && !(page && n.toLowerCase().replace(/\s+/g, '-').startsWith(`${page}-`))).map((n) => n.replace(/\u00AD/g, ''));
  const first = open.slice(0, 3);
  return first.length < 3 ? first : [...first, ...all.filter((n) => !debrisName(n) && !first.includes(n))].slice(0, 4);
}

/** The quoted summary as `englishNames` reads it (`NameScope.wiki`): an English Wikipedia article's title and lead, else undefined. */
export const wikiOf = (s: { title?: string; text?: string; url?: string } | null | undefined): NameScope['wiki'] =>
  s && typeof s.title === 'string' && /^https:\/\/en\.(?:m\.)?wikipedia\.org\//.test(s.url ?? '') ? { title: s.title, text: s.text } : undefined;

/**
 * A name that is debris, not a name (round 176; finding 67.3): a source's code ("Species code: Ea"), or one holding brackets or a slash.
 * Round 399: or a mark-up's or a label's sign ("Cascading Bean<!--", "Mombasa cycadGiryama: Kisapo"), a register's code
 * in capitals ("VIBPRU"), or a family's Latin name ("Acanthaceae").
 */
export const debrisName = (s: string) => /^\s*species\s+code\b/i.test(s) || /[()[\]{}/\\<>=|:]/.test(s) || /^[A-Z]{4,}\d*$/.test(s.trim()) || /^[A-Z][a-z]+aceae$/.test(s.trim());

/** Whether two folded names are one edit apart (one letter added, dropped, changed, or two swapped). */
function oneEditApart(a: string, b: string): boolean {
  if (a === b) return false;
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    const d: number[] = [];
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d.push(i);
    return d.length === 1 || (d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]);
  }
  const [l, sh] = a.length > b.length ? [a, b] : [b, a];
  let i = 0;
  while (i < sh.length && l[i] === sh[i]) i++;
  return l.slice(i + 1) === sh.slice(i);
}

type Named = { spelling: string; tier: number; at: number; sources: number; preferred: boolean; from?: ReadonlySet<string> };
/**
 * Names one edit apart folded into one (round 176; finding 67.6), each name of five letters or more: the one more sources
 * give stays, on a tie the longer, then the earlier; it takes the other's sources (each source once) and the better tier.
 * A plural is not a slip. Names of different tiers are folded too: a slip of a name is that name.
 */
export function foldSlips<T extends Named>(xs: T[]): T[] {
  const out: T[] = [];
  for (const x of xs) {
    const k = nameKey(x.spelling);
    // A plural is not a slip ("Golden dewdrop", "Golden dewdrops"): the two stay apart, as before.
    const plural = (a: string, b: string) => a === `${b}s` || b === `${a}s`;
    const at = k.length >= 5 ? out.findIndex((y) => { const yk = nameKey(y.spelling); return yk.length >= 5 && oneEditApart(k, yk) && !plural(k, yk); }) : -1;
    if (at < 0) { out.push({ ...x }); continue; }
    const y = out[at];
    // A spelling the hand list bars never wins over its slip ("Clubed begonia" folds into "Clubbed begonia" however many give it).
    const bx = !!handName(x.spelling), by = !!handName(y.spelling);
    const keepX = bx !== by ? by : x.sources > y.sources || (x.sources === y.sources && nameKey(x.spelling).length > nameKey(y.spelling).length);
    const win = keepX ? x : y;
    const from = x.from && y.from ? new Set([...x.from, ...y.from]) : undefined;
    out[at] = { ...win, tier: Math.min(x.tier, y.tier), at: Math.min(x.at, y.at), sources: from ? from.size : x.sources + y.sources, preferred: x.preferred || y.preferred, ...(from ? { from } : {}) };
  }
  return out;
}

/**
 * The quoted Wikipedia article's title as the heading (round 176): only where it is a name of the plant, not a scientific
 * one. Not the species' name, its genus, an older name, another genus of the corpus as its first word, nor one holding a
 * bracket, a digit or a comma; and not a name the hand list bars or a generic noun.
 */
function wikiHeading(scope: NameScope, ownWords: string[], other: (w: string) => boolean): string | undefined {
  const t = scope.wiki?.title?.trim().replace(/_/g, ' ');
  if (!t || /[()[\]\d,:;/]/.test(t) || t.length > 60 || slurName(t)) return undefined;
  const ws = t.split(/\s+/);
  const first = foldWord(ws[0]).replace(/[^a-z]/g, '');
  if (!first || (ownWords[0] && first === foldWord(ownWords[0]).replace(/[^a-z]/g, ''))) return undefined;
  if (other(ws[0]) && !ENGLISH_USE.has(first)) return undefined;
  if (scientificOfOwn(t, scope) || (scope.older ?? []).some((o) => nameKey(o).startsWith(nameKey(t)) || nameKey(t) === nameKey(o.split(/\s+/).slice(0, 2).join(' ')))) return undefined;
  if (genericNoun(t) || handName(t, scope.page)) return undefined;
  // A Latin binomial (a capital, then a lower-case word that ends as epithets do, and no English word): another plant's name.
  if (ws.length === 2 && /^\p{Lu}[a-z]+$/u.test(ws[0]) && /^[a-z]+(?:us|um|a|is|ii|ae|i|ensis|oides|ata|ides|ifolia|iflora|ana|ica)$/.test(ws[1]) && /(?:us|um|a|is|ae|ia|ium)$/.test(ws[0])) return undefined;
  return t;
}

/** Written in the Latin script, with its marks and punctuation (round 240). */
const IN_LATIN = /^[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]*$/u;

/** A name a source marks preferred, in any language, that the quoted English article's lead uses as a word (round 176; finding 67.6: Peyote). */
function preferredInLead(vernacular: VernacularName[], scope: NameScope): string | undefined {
  const text = scope.wiki?.text;
  if (!text) return undefined;
  for (const v of vernacular) {
    if (!v.preferred || typeof v.name !== 'string') continue;
    const n = v.name.trim();
    // Round 240 (REVIEW-2's 87): in the Latin script only, as Wikidata's names are (`wikidata-names.ts`). Camellia sasanqua
    // was headed "サザンカ", GreenList's preferred Japanese name, which the article's lead quotes in brackets.
    if (!IN_LATIN.test(n)) continue;
    if (!n || debrisName(n) || n.includes(',') || genericNoun(n) || handName(n, scope.page) || slurName(n) || scientificOfOwn(n, scope)) continue;
    const re = new RegExp(`(^|[^\\p{L}])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^\\p{L}])`, 'iu');
    if (re.test(text)) return n;
  }
  return undefined;
}

/**
 * A species' English names as the index carries them (round sixty-nine; triage-68 N2, R46-4): `englishNames`' choice,
 * and `spellings`, every other spelling a source gives of a shown name whose words the search reads otherwise. Spellings
 * of one name are pooled into the one shown (`nameKey`), so "Blue mink", "Porcelain flower" and "Velvet leaf" were in
 * no field of the index when "Bluemink", "Porcelainflower" and "Velvetleaf" were shown, and the search could not find
 * them. The index builder calls this; the species page calls `englishNames`, and never shows a spelling.
 */
export function indexNames(vernacular: VernacularName[], scope: NameScope = {}): { common?: string; commons?: string[]; spellings?: string[] } {
  const names = englishNames(vernacular, scope);
  const spellings = pooledSpellings(vernacular, [names.common, ...(names.commons ?? [])].filter((x): x is string => !!x));
  return spellings.length ? { ...names, spellings } : names;
}
/**
 * The sources whose rows with no language marked are searched as English, never shown (round eighty-six; review S's S2):
 * NCBI's Taxonomy, whose common names GBIF passes on with no language. Of its 121 such rows on the 788 pages review D and
 * review S read, 114 are English ("peyote" and "mescal buttons" on Lophophora williamsii, "dragon fruit" on Selenicereus
 * undatus, "tomato", "galangal") and 7 are not ("acibar" and "babosa" on Aloe vera, "chatas", "chula", "maranga"), so they
 * find a plant and never name it. Catalogue of Life's rows with no language are in every language ("Cekuh", "Hingstkastanje",
 * "Horse-chestnut (EN)": 465 such rows), and the other sources' are mostly not English (GRIN's "bai mu", TAXREF's
 * Mahorian names): none of them is read. A fixed list, written here and on /about/how.
 */
export const UNMARKED_ENGLISH: ReadonlySet<string> = new Set(['NCBI Taxonomy']);
/** A row searched as English: one a source marks English, or one with no language from a source of `UNMARKED_ENGLISH` (never shown). */
export const searchedAsEnglish = (v: VernacularName) => v.lang === 'eng' || (!v.lang && typeof v.source === 'string' && UNMARKED_ENGLISH.has(v.source));

/** The English spellings of `vernacular` whose search words are those of no name in `shown` nor of an earlier spelling, in GBIF's order. */
export function pooledSpellings(vernacular: VernacularName[], shown: string[]): string[] {
  const seen = new Set(shown.map((n) => searchWords(n).join(' ')));
  const out: string[] = [];
  for (const v of vernacular) {
    if (!searchedAsEnglish(v) || typeof v.name !== 'string') continue;
    for (const name of namesOf(v.name).flatMap((n) => { const l = latinName(n); return l && !slurName(l) ? [l] : []; })) {
      const k = searchWords(name).join(' ');
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push(name);
    }
  }
  return out;
}

/**
 * Sources outside botany, whose spelling of a plant's name never decides a tie (round seventy; triage-69 N4, S-F8): the
 * World Register of Marine Species gave Madia elegans "Showy tar weed". The reference holds land plants. A fixed list,
 * written here and on /about/how.
 */
export const OUTSIDE_BOTANY: ReadonlySet<string> = new Set(['World Register of Marine Species']);
/** How many of a name's sources are botanical: a source `englishNames` names (`s:` and its name) outside botany is not counted. */
const botanicalCount = (from: ReadonlySet<string>) => { let n = 0; for (const x of from) if (!(x.startsWith('s:') && OUTSIDE_BOTANY.has(x.slice(2)))) n++; return n; };
/** A spelling's words for comparing how sources write them: folded, apostrophes off, split on spaces and hyphens. */
const spellingWords = (s: string) => tokensOf(s).map(caseKey).filter(Boolean);
/**
 * For each form of one name (its words), how many botanical sources write its own words, the ones not every form shares,
 * in any of the species' names (round seventy; triage-69 N4): of "showy tarweed" and "showy tar weed", the sources whose
 * names hold "tarweed", against those whose names hold "tar" and "weed". Each source counted once.
 */
function commoner(forms: string[][], across: ReadonlyArray<{ words: string[]; from: ReadonlySet<string> }>): number[] {
  const shared = (w: string) => forms.every((f) => f.includes(w));
  return forms.map((f) => {
    const own = f.filter((w) => !shared(w));
    if (!own.length) return 0;
    const by = new Set<string>();
    for (const n of across) if (own.every((w) => n.words.includes(w))) for (const x of n.from) by.add(x);
    return botanicalCount(by);
  });
}
/** A word as the capitals rule compares it: folded, apostrophes off. */
const caseKey = (w: string) => foldWord(w).replace(/['’‘`ʼ]/g, '');
const upperWord = (w: string) => /^[^\p{L}]*\p{Lu}/u.test(w);
/**
 * Which spelling of one name to show, and with which capitals (round sixty-seven; triage-66 N6, S-B7, R45-9). The form
 * (its letters, hyphens and spaces): one without a trailing full stop before one with it, then the one more sources
 * give, then one written open (in more words) before one written closed (round sixty-nine; triage-68 N2), then GBIF's order. Then its capitals, word by word past the first, read
 * across every spelling of the name, whatever its hyphens: a capital a source gave on purpose (one in a spelling that
 * leaves another word in lower case, a word such as "of" or "the" apart, as "star-of-Bethlehem" or "herb Robert") is
 * kept or given; a capital no source meant is taken off where some source writes the word in lower case ("Mexican
 * Orange" beside "Mexican-orange" is "Mexican orange"); anything else stays as the chosen spelling has it. Title Case and
 * all-lower-case spellings say nothing of a word's capital. Before, only spellings with the same hyphens were compared,
 * so "Star of bethlehem" lost the capital "star-of-Bethlehem" gave it, and 71 headlines stayed in Title Case where a
 * lower-case spelling existed.
 */
/** Head nouns English writes apart in a plant's name (round sixty-seven): a closed form ending in one is shown open where a source writes it open. */
const CLOSED_HEADS = ['plant', 'tree', 'lily', 'daisy', 'palm', 'fern', 'cactus', 'orchid'];
export function casedSpelling(spellings: Array<{ spelling: string; from: ReadonlySet<string>; at: number }>, across: ReadonlyArray<{ words: string[]; from: ReadonlySet<string> }> = []): string {
  // The form: written open or closed, then its hyphens, each chosen by its sources (each counted once across the form's
  // spellings), a form without a trailing full stop first, then GBIF's order.
  type S = { spelling: string; from: ReadonlySet<string>; at: number };
  const pick = (key: (s: string) => string, of: S[], openFirst = false) => {
    const forms = new Map<string, { spellings: S[]; from: Set<string>; at: number }>();
    for (const s of of) {
      const k = key(s.spelling);
      const f = forms.get(k) ?? { spellings: [], from: new Set<string>(), at: s.at };
      f.spellings.push(s);
      for (const x of s.from) f.from.add(x);
      f.at = Math.min(f.at, s.at);
      forms.set(k, f);
    }
    const dotted = (f: { spellings: S[] }) => Number(f.spellings.every((s) => /\.\s*$/.test(s.spelling)));
    // A head noun English writes apart is shown apart where some source writes it so: "Zebra plant", "Lawn daisy", "Lily
    // tree", not the closed forms one checklist writes ("Zebraplant", "Lawndaisy", "Lilytree") and the lists that copy it
    // outnumber. Every other closed compound goes by its sources, so "Milkweed", "Velvetleaf" and "Nannyberry" stay whole
    // (round sixty-seven, after the corpus step: preferring every open form made "Giant Milk Weed" and "Velvet Leaf").
    const openExists = forms.size > 1 && [...forms.keys()].some((k) => k.includes(' '));
    const closedHead = (f: { spellings: S[] }) => {
      if (!openExists) return 0;
      const last = f.spellings[0].spelling.trim().split(/[-\s]+/).pop()!.toLowerCase();
      return CLOSED_HEADS.some((h) => last.length > h.length + 1 && last.endsWith(h)) ? 1 : 0;
    };
    // On a tie of sources, the open form before the closed one: "Swamp mahogany", not "Swampmahogany" by GBIF's order
    // (round sixty-nine; triage-68 N2, R46-4). Where the sources differ, they decide, so "Milkweed" stays whole.
    const parts = (f: { spellings: S[] }) => (openFirst ? tokensOf(f.spellings[0].spelling).length : 0);
    // On a tie of sources (round seventy; triage-69 N4, S-F8: "Showy tar weed", the World Register of Marine Species'
    // spelling, headed Madia elegans over Catalogue of Life's "showy tarweed" by the open-on-tie rule):
    //   a source outside botany does not decide: a form only such a source gives comes after one a botanical source gives;
    //   then the form the species' botanical sources write more often across all its names (`commoner`): "tarweed" is
    //   how they write the word in "Elegant Tarweed" and "autumn showy tarweed" too, "Selfheal" in "Common selfheal";
    //   then round sixty-nine's open form before the closed one ("Swamp-mahogany"), then GBIF's order.
    // Measured over the 4,082 headlines of the corpus behind the live index: 11 change, Madia elegans by the first rule
    // and ten by the second. A form some source writes in lower case, as a rule here before the open form, changed 44
    // more, most of them to one checklist's hyphens ("Sand-lettuce", "Coral-bean") and some for the worse ("Northern
    // rata" for "Northern rātā", "Spotted joepyeweed"), so it is not a rule: lower case decides only a word's capitals,
    // where some source writes the word so (below).
    const all = [...forms.values()];
    const support = commoner(all.map((f) => spellingWords(f.spellings[0].spelling)), across);
    const place = new Map(all.map((f, i) => [f, i]));
    const outside = (f: { from: ReadonlySet<string> }) => (botanicalCount(f.from) ? 0 : 1);
    const commonest = (f: (typeof all)[number]) => support[place.get(f)!];
    return all.sort((a, b) => dotted(a) - dotted(b) || closedHead(a) - closedHead(b) || b.from.size - a.from.size || outside(a) - outside(b) || commonest(b) - commonest(a) || parts(b) - parts(a) || a.at - b.at)[0].spellings;
  };
  const open = pick((s) => s.toLowerCase().replace(/[-\s]+/g, ' ').trim(), spellings, true);
  const hyphens = pick((s) => s.toLowerCase(), open);
  const meant = new Set<string>();
  const lower = new Set<string>();
  for (const { spelling } of spellings) {
    const ws = tokensOf(spelling);
    // A word between spaces, so "Red-osier Dogwood" is Title Case and says nothing of "Dogwood".
    const leaves = spelling.split(/\s+/).some((w) => !upperWord(w) && /\p{L}/u.test(w) && !SMALL_WORDS.has(caseKey(w)));
    ws.forEach((w, i) => {
      if (i > 0 && upperWord(w) && leaves) meant.add(caseKey(w));
      if (i > 0 && !upperWord(w)) lower.add(caseKey(w));
    });
  }
  // Of the form's case variants, the one with the fewest capitals no source meant (and none inside a word, "Hawai'I"),
  // then the most sources, one a botanical source gives before one only a source outside botany gives (round seventy;
  // triage-69 N4), then GBIF's order.
  const faults = (s: string) => tokensOf(s).reduce((n, w, i) => n + (i > 0 && upperWord(w) !== meant.has(caseKey(w)) ? 1 : 0) + (/\p{L}[^\s-]*\p{Lu}/u.test(w.replace(/^[^\p{L}]+/u, '')) ? 1 : 0), 0);
  const chosen = [...hyphens].sort((a, b) => faults(a.spelling) - faults(b.spelling) || b.from.size - a.from.size || Number(!botanicalCount(a.from)) - Number(!botanicalCount(b.from)) || a.at - b.at)[0].spelling;
  let i = 0;
  return chosen.replace(/[^\s-]+/g, (w) => {
    if (i++ === 0) return w;
    const k = caseKey(w);
    if (meant.has(k) && !upperWord(w)) return w.replace(/\p{Ll}/u, (c) => c.toLocaleUpperCase('en'));
    if (!meant.has(k) && lower.has(k) && /^[^\p{L}]*\p{Lu}(?:[\p{Ll}\p{M}'’]|$)/u.test(w)) return w.replace(/\p{Lu}/u, (c) => c.toLocaleLowerCase('en'));
    return w;
  });
}

/** A name as an older name is compared with an accepted one: lower case, no hybrid sign, no rank word, spaces closed up. */
const plainOf = (x: string) => x.toLowerCase().replace(/×\s*/g, '').replace(/\b(?:var|subsp|ssp|f)\.? /g, '').replace(/\s+/g, ' ').trim();
/**
 * The texts of a record (`name.synonyms`) that are the name `n` (`canonicalSynonym`), each with what the record writes
 * after the name: its author, or nothing. A hybrid formula ("Mentha aquatica × spicata") is no text of its first parent.
 */
function recordTexts(n: string, synonyms: readonly string[]): { formula: boolean; author: string }[] {
  const want = n.trim().replace(/\s+/g, ' ').toLowerCase();
  const out: { formula: boolean; author: string }[] = [];
  for (const s of synonyms) {
    if (typeof s !== 'string') continue;
    const t = s.trim().replace(/\s+/g, ' ');
    if (canonicalSynonym(t)?.toLowerCase() !== want || t.slice(0, want.length).toLowerCase() !== want) continue;
    const author = t.slice(want.length).trim();
    out.push({ formula: /^(?:×|x\s)/i.test(author), author });
  }
  return out;
}

/**
 * The index's older names, a name spelt as another page's accepted name set apart (round eighty-two; review 1's 3; rule
 * 3). An older name of `syn` or `older` that is another page's accepted name is moved to `hom`, with the authors the
 * record writes after it (`homBy`), unless an author the record gives it is that page's own (`plainlyAnother` says it is
 * not another's): then it is the one name, which GBIF files under both, and it stays. A record that writes the name with
 * no author gives none, and the name is moved, as the species page says it ("with no author in the record"). A name the
 * record holds only as the first parent of a hybrid formula is left to the formula's own rule. `recordOf` gives each
 * page's record: its own author and its older names as GBIF writes them, with their authors. Entries are new objects;
 * the index given is not changed, so the photograph judgement reads the names it read before. `pages`: entries
 * changed; `names`: names moved; `kept`: names the record holds by the other page's own author, left as older names.
 */
export function homonymEntries<E extends Pick<IndexEntry, 'key' | 'name' | 'syn' | 'older' | 'hom' | 'homBy'> & { kew?: string[] }>(index: readonly E[], recordOf: (key: E['key']) => HomonymRecord | undefined): { index: E[]; pages: number; names: number; kept: number; byKew: number } {
  const accepted = new Map<string, E>();
  for (const e of index) { const k = plainOf(e.name); if (!accepted.has(k)) accepted.set(k, e); }
  let pages = 0, names = 0, kept = 0, byKew = 0;
  const out = index.map((e) => {
    const rec = recordOf(e.key);
    const hom: string[] = [], homBy: string[][] = [];
    const moved = (n: string): boolean => {
      const o = accepted.get(plainOf(n));
      if (!o || o.key === e.key) return false;
      const texts = recordTexts(n, rec?.synonyms ?? []);
      if (texts.length && texts.every((t) => t.formula)) return false;
      const authors = [...new Set(texts.filter((t) => !t.formula && t.author).map((t) => t.author))];
      const other = recordOf(o.key)?.authorship ?? undefined;
      // Kew's authors of the name in this page's plant (round eighty-seven; review D's D13: `name.kew.by`, written by
      // `--fill kew-names`), where Kew's rows were read with them.
      const kewBy = kewAuthorsOf(rec, n);
      const another = (a: string) => !!authorKey(a) && !!authorKey(other) && plainlyAnother(other, a);
      if (authors.some((a) => !!authorKey(a) && !!authorKey(other) && !plainlyAnother(other, a))) {
        // GBIF writes it by the other page's own author, so it was kept as an older name (round eighty-two). Kew's rows file
        // it in this plant by another author than that page's (Cordia collococca on Bourreria succulenta): it is that
        // author's name, a homonym, said by Kew's author. Kew decides which plant a name by an author is.
        if (!(kewBy.length && kewBy.every(another))) { kept++; return false; }
        if (!hom.includes(n)) { hom.push(n); homBy.push(kewBy); names++; byKew++; }
        return true;
      }
      if (!hom.includes(n)) { hom.push(n); homBy.push(authors.length ? authors : kewBy); names++; if (!authors.length && kewBy.length) byKew++; }
      return true;
    };
    const syn = (e.syn ?? []).filter((n) => !moved(n));
    const older = (e.older ?? []).filter((n) => !moved(n));
    // Kew's older names spelt as another page's accepted name too (round eighty-five; outside review A9c: Acacia
    // linearifolia's row said "older name: Acacia adunca", Kew's Acacia adunca Maiden, while Acacia adunca A.Cunn. ex G.Don
    // has its page): Kew files the other author's name here, so it is another author's name, said as one. Kew's list
    // carries no author, and Kew never files a name under one entry and accepts it by the same author as another.
    const kewHom = (e.kew ?? []).filter((n) => { const o = accepted.get(plainOf(n)); return !!o && o.key !== e.key && !hom.includes(n); });
    // Said by Kew's authors where Kew's rows were read with them (round eighty-seven; D13), else with none, as before.
    for (const n of kewHom) { const by = kewAuthorsOf(rec, n); hom.push(n); homBy.push(by); names++; if (by.length) byKew++; }
    const kew = (e.kew ?? []).filter((n) => !kewHom.includes(n));
    if (!hom.length) return e;
    pages++;
    // In the entry's own order, `hom` and `homBy` where `older` was (or after `syn`), so a rebuilt index differs only there.
    const o: Record<string, unknown> = {};
    let placed = false;
    const place = () => { if (placed) return; placed = true; o.hom = hom; if (homBy.some((a) => a.length)) o.homBy = homBy; };
    for (const [k, v] of Object.entries(e)) {
      if (k === 'syn') { if (syn.length) o.syn = syn; continue; }
      if (k === 'older') { if (older.length) o.older = older; place(); continue; }
      if (k === 'hom' || k === 'homBy') continue;
      if (k === 'kew' || k === 'merged' || k === 'gname' || k === 'changed' || k === 'near') place();
      if (k === 'kew') { if (kew.length) o.kew = kew; continue; }
      o[k] = v;
    }
    place();
    return o as E;
  });
  return { index: out, pages, names, kept, byKew };
}

/**
 * What `homonymEntries` reads of a page's record: its own author, GBIF's older names as its record writes them, and Kew's
 * names for its plant with each one's authors (`name.kew.synonyms` and `name.kew.by`; round eighty-seven, D13), where
 * Kew's rows were read with them.
 */
export interface HomonymRecord { authorship?: string | null; synonyms?: readonly string[] | null; kew?: { synonyms?: readonly string[] | null; by?: ReadonlyArray<readonly string[]> | null } | null }

/** The authors Kew's rows of a name in the page's plant write (`name.kew.by`), the name compared as `plainOf` reads it; none where not read. */
export function kewAuthorsOf(rec: HomonymRecord | undefined, n: string): string[] {
  const syn = rec?.kew?.synonyms, by = rec?.kew?.by;
  if (!Array.isArray(syn) || !Array.isArray(by) || by.length !== syn.length) return [];
  const want = plainOf(n);
  const out = new Set<string>();
  syn.forEach((s, i) => { if (typeof s === 'string' && plainOf(s) === want) for (const a of by[i] ?? []) if (typeof a === 'string' && a.trim()) out.add(a.trim()); });
  return [...out];
}

/**
 * The record low the index carries (`low`; round eighty-seven, C5): the climate's shown `extremes.minAbs`, one decimal,
 * or undefined. `climate` is the dossier's as shown (`setAsideExtremes` applied by the caller).
 */
export function recordLowOf(climate: { status?: string; extremes?: { minAbs?: unknown } | null } | null | undefined): number | undefined {
  const m = climate?.status === 'ok' ? climate.extremes?.minAbs : undefined;
  return typeof m === 'number' && Number.isFinite(m) ? Math.round(m * 10) / 10 : undefined;
}

/** Where that low was read (`spot`; round 412): the typical cell's place as the dossier holds it, only where there is a low. */
export function lowSpotOf(climate: { status?: string; extremes?: { minAbs?: unknown } | null; place?: unknown } | null | undefined): string | undefined {
  const at = typeof climate?.place === 'string' ? climate.place.trim() : '';
  return at && recordLowOf(climate) !== undefined ? at : undefined;
}

/**
 * The rain a year and the season the index carries (`rain`, `yr`; round 104): read from the habitat's twelve months as
 * the species page reads them (`yearRain` for the rain card, `growingYear` for the season card). Nothing for a page with
 * no habitat climate, or without twelve months. `centroid`: the page's marker, for the latitude where the climate names no
 * typical cell (`habitatLatOf`; round 427: in the tropics the season's word turns on it).
 */
export function habitatYearOf(climate: { status?: string; months?: ReadonlyArray<{ precipMm: number; tmean: number; tmin: number; tmax: number }> | null; annualRain?: { p50?: number | null } | null; at?: { lat: number } | null } | null | undefined, centroid?: { lat: number } | null): { rain?: number; yr?: SeasonKey } {
  const months = climate?.status === 'ok' ? climate.months : null;
  if (!months || months.length !== 12 || months.some((m) => !Number.isFinite(m.precipMm) || !Number.isFinite(m.tmean))) return {};
  const year = growingYear(months as Parameters<typeof growingYear>[0], habitatLatOf({ climate: climate as Parameters<typeof habitatLatOf>[0]['climate'], centroid }));
  const rain = Math.round(yearRain(months, climate!.annualRain).mm);
  return { rain, ...(year ? { yr: seasonKey(year) } : {}) };
}

const ISO_DAY = /^(\d{4}-\d{2}-\d{2})/;
const dayOf = (x: unknown): string | null => {
  if (typeof x !== 'string') return null;
  const m = ISO_DAY.exec(x);
  return m && Number.isFinite(Date.parse(`${m[1]}T00:00:00Z`)) ? m[1] : null;
};
/** The day of the build a carried row names ("carried from build of 2026-09-29 (rederive); that build: …"). */
const CARRIED_DAY = /carried from build of (\d{4}-\d{2}-\d{2})/g;

/**
 * The earliest day a dossier records anything of itself (round eighty-seven, C5): its build, the day its substance last
 * changed, each source's reading (`upstream.*.at`), the build each carried row names, each photograph's credit reading
 * (`read`) and the summary's (`summary.read`). Never a photograph's or a record's own observation day, which is the
 * plant's, not the page's. Null where it records none.
 */
export function earliestDay(d: { built?: unknown; changed?: { on?: unknown } | null; upstream?: Record<string, { at?: unknown; detail?: unknown } | null> | null; photos?: ReadonlyArray<{ read?: unknown }> | null; summary?: { read?: unknown } | null }): string | null {
  const days: string[] = [];
  const add = (x: unknown) => { const t = dayOf(x); if (t) days.push(t); };
  add(d.built);
  add(d.changed?.on);
  for (const u of Object.values(d.upstream ?? {})) {
    add(u?.at);
    if (typeof u?.detail === 'string') for (const m of u.detail.matchAll(CARRIED_DAY)) add(m[1]);
  }
  for (const p of d.photos ?? []) add(p?.read);
  add(d.summary?.read);
  return days.length ? days.sort()[0] : null;
}

/**
 * The index's `first` for a page (round eighty-seven, C5): the earlier of what the index before gave it (`before`, a day
 * number) and the earliest day its dossier records, as a day number; undefined where neither is known.
 */
export function firstSeen(before: number | null | undefined, d: Parameters<typeof earliestDay>[0]): number | undefined {
  const day = earliestDay(d);
  const n = day ? Math.round(Date.parse(`${day}T00:00:00Z`) / 86_400_000) : undefined;
  const b = typeof before === 'number' && Number.isInteger(before) && before > 0 ? before : undefined;
  return n === undefined ? b : b === undefined ? n : Math.min(n, b);
}

/** Each page's `first` in an index read back (an earlier index on disk), by id; an entry with none is left out. */
export function firstsOf(index: unknown): Map<string, number> {
  const out = new Map<string, number>();
  if (!Array.isArray(index)) return out;
  for (const e of index) if (e && typeof e === 'object' && typeof (e as IndexEntry).key === 'string' && Number.isInteger((e as IndexEntry).first) && (e as IndexEntry).first! > 0) out.set((e as IndexEntry).key, (e as IndexEntry).first!);
  return out;
}
