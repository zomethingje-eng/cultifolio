/**
 * Round 291 (DATA-1's step 1): a list source on a species page. A list source is a file read whole by a build, matched
 * to pages by the site's name rule and shown as one row with its source (CITES, extinction risk and chromosome counts
 * are three such, written into the species files before this; they need not move here). From this round a list source
 * is not written into a species file and needs no page rebuilt: a build (`scripts/list-build.ts`) writes what each page
 * takes from every source into shards in the bucket, and the species page's server joins them when a page is served
 * (the owner's decision of 15 December 2026, D19).
 *
 * Two sets of shards, never mixed: `open` holds sources whose licence lets the fact be shown and reused; `held` is for
 * sources shown by permission, reached by no file, feed or export. One read per set per page. The held set is the Red
 * List's own shards today (`redlist.ts`, round 276); no list source is held, the build refuses one and the page reads
 * the open set only.
 *
 * A source is a card (`list-cards.ts`: its label, credit, version, licence and files) and a reader in the build. The
 * page draws a source's row only where three things hold: the card is marked shown, the served read names the source,
 * and the read's version of it is the card's. So a source is taken off by leaving it out of a build, and a build of a
 * version this code does not describe shows nothing rather than a credit that is not true (rule 5).
 *
 * The four states of a page for one source (the hand-off's part 1, point 3), as a shard stores them:
 *   taken        the words the source states, as the card's reader words them
 *   none         no entry: the source was read and holds no row of the page's names
 *   not matched  0: a row of the source names this plant by a name the rule does not take; never shown as none (rule 2)
 *   not asked    1: the page is outside what the source covers, or has no Kew name to match by; and every page that is
 *                not in the shard at all (it joined the index after the read)
 * Round 297 adds a fifth, which the first sources needed (the reviewer's reply 12, 1d): not shown. A page the source
 * does hold, of which nothing is drawn: it states only what the card leaves undrawn (the source's default class:
 * "free-standing", "non-geophyte", a plant the list of Brazil gives as exotic there), or its entry holds a term the
 * site has no words for, or the source has it under two names whose entries differ. Drawn as nothing, whatever the
 * card says of none: it is not none (the source lists the plant), not "not matched" (the name was taken) and not "not
 * asked". And a reason: a number from 10 up is a state with why (`LIST_WHY`, or the card's own words), for the page's
 * own list of what was asked.
 *
 * The name rule (the owner's ruling of 17 December 2026, which changes D28 for a list that writes no author): a bare
 * name that fits two species is taken for the page whose own accepted name it is, where every other species holds the
 * words only as a synonym. A page matched that way says so in its line of the closed list, and its entry is marked
 * (`LIST_BY_ACCEPTED`, or a not-shown reason moved up by `LIST_ACCEPTED_SHIFT`).
 *
 * Round 297 also takes the reviewer's reply 11 (17 December 2026) for where a row stands and how it reads. A source
 * that holds no entry of a page, a name not matched and a page not asked draw nothing where the row would be; the
 * states are said once a page, in one closed list at the foot of "The record" (`askedHtml`), drawn from the cards.
 *
 * Pure: the build, the species page's server, the data page and the tests read this.
 */
import { cToF } from '../core/units';
import { esc, termLink } from '../ui/ref/server-markup';
/** A row's label that the Glossary explains (round 457): its words had no way to their meaning. */
const GLOSSED: Readonly<Record<string, string>> = { 'Seed dormancy': 'term-seed-dormancy' };
import { redListShardOf } from './redlist';

export type ListSet = 'open' | 'held';
/** The sets the species page reads. The held set is the Red List's own until a held list source is described. */
export const LIST_SETS_READ: readonly ListSet[] = ['open'];

/**
 * Where a row is drawn: a spot of the species page, each one `{@html}` of what `listSpots` returns for it.
 *   what    rows of the fact list in "What it is", after Ecoregion (round 277's spot)
 *   wild    rows in "Where it grows wild", after "Introduced to" (round 277's spot)
 *   life    inside the Life form row's dd, after Kew's words and their credit; the row itself is drawn where Kew gives
 *           a life form or this is not empty
 *   traits  rows of the fact list between Life form and Group
 *   cold    one line under the four figures of "How cold it gets"
 *   names   a row of "Names & registers"
 *   asked   the closed list "Lists asked for this page" at the foot of "The record": no card's section, drawn from all
 *   ground  the section "What it grows on" (`ListGround`)
 *   brief   directly under "Habitat in brief", outside its "more" (round 425: a published work's words on where the plant grows)
 *   flower  under "Flowering by month", where fewer than ten observations are counted (round 418)
 * Every spot is drawn by the page: `what` and `wild` since round 291; `life`, `traits`, `names`, `asked` and `ground`
 * since round 327 (round 305 put them on the page and tests/e2e/r297s-spots-filled.spec.ts proved each filled on a
 * served page, which is what changes a word here); `cold` since round 315. "How cold it gets" is the one section a
 * page may lack (`LIST_NO_HOME`), and its word waited until the page and its loader read one rule for whether the
 * section is drawn (`coldSectionDrawn`, told to the lists as `ListPage.homes`): before, a cold fact could be said
 * "taken" on a page that draws no such section. A card marked shown in a spot not yet drawn is not sound, so it is
 * on no page and no About page (rule 5) and the closed list never names it. A spot added later starts as 'not yet
 * drawn'.
 *
 * This line is DATA-1's alone (the coordinator's ruling of 18 December 2026): a round that shows a card changes the
 * card's `shown` and never a word here.
 */
export type ListSection = 'what' | 'wild' | 'life' | 'traits' | 'cold' | 'names' | 'asked' | 'ground' | 'flower' | 'brief';
export type ListDrawn = Readonly<Record<ListSection, 'drawn' | 'not yet drawn'>>;
export const LIST_SECTIONS: ListDrawn = { what: 'drawn', wild: 'drawn', life: 'drawn', traits: 'drawn', cold: 'drawn', names: 'drawn', asked: 'drawn', ground: 'drawn', flower: 'drawn', brief: 'drawn' };
/**
 * Whether a table of spots keeps the reviewer's condition for the short credits (reply 12, point 12; the owner's
 * ruling of 17 December 2026): no row is drawn in any spot unless "Lists asked for this page" is drawn with it. A row
 * names its source in a few words; the closed list is where the page says what each list gave and what it did not.
 */
export const sectionsSound = (drawn: ListDrawn): boolean => drawn.asked === 'drawn' || (Object.keys(drawn) as ListSection[]).every((s) => s === 'asked' || drawn[s] !== 'drawn');
/** Every spot drawn: for a test, and for the session that builds a spot before the round that ships it. */
export const LIST_SECTIONS_ALL: ListDrawn = { what: 'drawn', wild: 'drawn', life: 'drawn', traits: 'drawn', cold: 'drawn', names: 'drawn', asked: 'drawn', ground: 'drawn', flower: 'drawn', brief: 'drawn' };
/**
 * The spots that are lists of the page's own: their rows stand in the page's list (`what`: dl.whatlist; `traits` and
 * `names`: the list the page draws there). The rows of any other spot stand in a list `listSpots` writes around them.
 */
const IN_A_LIST: ReadonlySet<ListSection> = new Set(['what', 'traits', 'names']);
/**
 * Round 315 (the reviewer's reply 22): the spots whose section a page may not draw, each with the section's heading
 * as the page writes it. "How cold it gets" is drawn only where the page has cold figures or a zone's reason of its
 * own; every other spot stands in a section every page draws, or opens its own ("What it grows on", the Life form
 * row). The page says which of these it draws (`ListPage.homes`); where it draws none, `listSpots` draws nothing in
 * the spot and the closed list says so (`noHomeWords`).
 */
export const LIST_NO_HOME: Readonly<Partial<Record<ListSection, string>>> = { cold: 'How cold it gets' };
/**
 * What "Lists asked for this page" says, after "not shown: ", of a fact whose section this page does not draw (reply
 * 22, word for word). It is the state "not shown", never "taken": taken means the row is on the page.
 */
/** Round 418: a flowering time stands only where the counted months say little; the closed list says why it does not. */
export const FLOWER_COUNTED = 'ten or more flowering observations are counted by month';
/** The count under which a published flowering time is drawn (the reviewer's reply 118). */
export const FLOWER_FEW = 10;
export const noHomeWords = (section: ListSection): string => (section === 'flower' ? FLOWER_COUNTED : LIST_NO_HOME[section] ? `this page has no "${LIST_NO_HOME[section]}" section, where it would stand` : 'this page has no section where it would stand');
/** A spot whose rows are lines, each a paragraph: under the four figures of "How cold it gets" stands a line, not a list. */
const AS_LINES: ReadonlySet<ListSection> = new Set(['cold', 'names']);
/** The spots whose rows are items of a list of the page's own that is no description list: the label in bold over its words. */
const AS_ITEMS: ReadonlySet<ListSection> = new Set(['wild', 'flower', 'brief']);

export interface ListFile { file: string; bytes: number; sha256: string }

/**
 * Round 297: a fixed table of a source's own terms and the words the site says them in (the source's codes, or its terms
 * in another language), which /about/data prints under the sources' rows. The build's reader words a fact by the same
 * table, so the page that explains a word and the row that uses it cannot differ (rule 5).
 */
/** `closed`: drawn in a closed disclosure under the row, for a long list (reply 29, d: a map's cover). */
export interface ListTerms { title: string; head: readonly [string, string]; rows: ReadonlyArray<readonly [string, string]>; closed?: boolean; /** Lines drawn under a closed list's table (reply 34). */ after?: readonly string[] }

/**
 * Round 297 (D19, point 2): what a licence of the open set may read as. A source shown by permission, or under a
 * non-commercial licence, is not of the open set, whose shards are plain files; a card of the open set with any other
 * licence is not sound, so no build takes it and no page draws it.
 */
export const OPEN_LICENCES: readonly string[] = ['CC0 1.0', 'CC BY 4.0', 'public domain', 'no restrictions beyond citation'];

/** A source as the pages state it. Data only: a new source adds a card here and a reader in the build, and no code to the species page. */
export interface ListCard {
  /** Lower-case words joined by hyphens. The row's id on the page is `ls-<id>`. */
  id: string;
  /** False until the round that ships the source: a card not shown is drawn nowhere and listed on no About page. */
  shown: boolean;
  set: ListSet;
  section: ListSection;
  /**
   * Round 297: the row's position among the rows of its section, lowest first; rows of one number, or of none, keep the
   * cards' order after the numbered ones. With `section` this is the whole of where a row is drawn: the board for the
   * rows moves one by changing these two fields, and no code.
   */
  order?: number;
  /** The row's label: "Seed dormancy". */
  label: string;
  /** The source's name as /about's sentence and /about/how's table list it (`src/routes/about/sources.ts`). */
  name: string;
  /** /about/data's table, first column: what of a page comes from this source. */
  part: string;
  /** /about/data's table, second column: the source in full. */
  source: string;
  /** The credit on the row: "Rosbakh et al. 2023". */
  credit: string;
  /** Where the credit leads (https only). */
  url?: string;
  /** The version read, as the credit says it: "version 2". */
  version: string;
  /** The licence in a few words ("CC BY 4.0") and its address; the day it was read at the source. */
  licence: string;
  licenceUrl?: string;
  /** Round 418: who publishes the source, in short, where a row opens the citation of a work it gathered. */
  publisher?: string;
  licenceRead: string;
  /** The files a build reads, with the bytes and sha-256 it refuses to differ from. */
  files: readonly ListFile[];
  /**
   * What the row says on a page the source holds nothing of. Without it (most sources: a list of some plants says
   * nothing of the others) a page that is not taken draws no row. With it, a page not matched or not asked says that,
   * and never these words.
   */
  none?: string;
  /** Round 297: the source's fixed tables of terms, printed on /about/data where the source is shown. */
  terms?: readonly ListTerms[];
  /**
   * Round 297 (reply 11): the rows the source draws, where it draws more than one or draws one in another way than the
   * card's own label and section say: its label, its section and order, which parts of the page's entry it states, how
   * the value is drawn and the words of its credit. Without it the source draws one row: the card's label, the whole
   * entry as words, and the full credit (the source, its version, its licence and the day read).
   */
  rows?: readonly ListRowSpec[];
  /** Round 297: the source's line in "Lists asked for this page". */
  asked?: ListAsked;
  /** Round 297: sentences /about/data prints under the source's row: what is not shown from it and why, where its words come from. */
  notes?: readonly string[];
}

/** One row of a source (reply 11, part 2). Data only: the board moves a row or changes its words here. */
export interface ListRowSpec {
  /** Added to the row's id where a source draws more than one: `ls-<id>-<key>`. */
  key?: string;
  section: ListSection;
  order?: number;
  label: string;
  /** The parts of the page's entry the row states, joined by a space (an entry's parts are its lines). None: the whole entry. A row whose parts are all empty is not drawn. */
  parts?: readonly number[];
  /**
   * How the value is drawn. `words`: as words. `figures`: small figures, the entry's "label=value=note" joined by "|".
   * `under`: the words under another source's words in a row the page draws itself (the Life form row: Kew's words
   * first), and not said twice where each is a whole word of that phrase.
   */
  form?: 'words' | 'figures' | 'under';
  /**
   * The part of the entry that says the row in a few words ("granodiorite under 26 of 41 places"): the closed line and
   * the index's fact of "What it grows on" are the first of its rows that has one (reply 11, part 6). A page whose
   * part is empty has none from this row. Without it: the row's own words.
   */
  fact?: number;
  /**
   * Round 346 (the reviewer's reply 56, 2): a list in the row's words after `after` ("Vegetation: a, b, c."), drawn as
   * its first `at` items and "and N more" that opens the rest in place (a plain details, no script, as the ecoregions'
   * "and N more"), unless the rest is `upTo` or fewer, when every item is listed. The entry holds every item.
   */
  fold?: { after: string; at: number; upTo: number };
  /**
   * The credit after the middle dot, as the reviewer wrote it. `{words}` is linked to the card's address,
   * `{words>/path}` to a page of the site. Without it: the full credit.
   */
  credit?: string;
  /**
   * Another credit for a row whose words are of another form: `words` is a pattern (a regular expression) the row's
   * words are tried against, `credit` the credit where they fit ("by Kew's areas and continents" on a row that counts
   * its areas by continent).
   */
  creditFor?: { words: string; credit: string };
  /**
   * Round 418: the part of the entry that is the citation of the work the words are from, on a source that gathers many
   * works. The row says the work's authors and year after the credit, and opens the whole citation in place (rule 4).
   */
  work?: number;
  /** Round 418: words over this many characters show their first whole sentences up to it, the rest opened in place. */
  sentences?: number;
  /** Round 418: the site's own words after the work's, in the credit's small grey and outside its quotation marks (the months' hemisphere). */
  note?: string;
}

/** A source's words in "Lists asked for this page" (reply 11, part 5). */
export interface ListAsked {
  /** The line's name: "Growth form · Taseski et al. 2019". Without it: the card's label and credit. */
  name?: string;
  /** Why a page outside what the source covers was not asked, after "not asked: ": "the list covers monocots only". */
  covers?: string;
  /**
   * Round 301b: what "no entry" means for this source, after "no entry: " (the reviewer's reply 16, part 2: "mapped
   * ultramafic rock under fewer than a tenth of its records"). Without it the line says "no entry".
   */
  none?: string;
  /**
   * Round 418: the whole line where the page has no entry, in place of "no entry: ...", for a source that leaves texts out by
   * a rule: the line is the same whether there was no text or one was left out.
   */
  noneSays?: string;
  /**
   * Why nothing is drawn on a page the source holds, after "not shown: ": "the list gives it as free-standing". A source
   * with more than one such reason gives them in a list, and its reader says which by its place (`ListReader.quiet`).
   */
  quiet?: string | readonly string[];
}

/**
 * 0: not matched. 1: not asked. 2: not shown, no reason kept. 10 to 19: not matched, and why; 20 to 29: not asked, and
 * why; 30 to 39: not shown, and why (`LIST_WHY`; 30 to 35 are the card's own reasons, `ListAsked.quiet`, by their
 * place); 40 to 49: 30 to 39 of a page matched by its accepted name (`LIST_ACCEPTED_SHIFT`). A string: taken, the words
 * the source states, a part a line where the source draws more than one row; with `LIST_BY_ACCEPTED` before them
 * where the page was matched by its accepted name.
 */
export type ListEntry = string | number;
/** Why a page is not matched (10, 11), not asked (20 to 29) or not shown (36, 37), as "Lists asked for this page" says it. `{covers}` is the card's. */
export const LIST_WHY: Readonly<Record<number, string>> = {
  10: 'it fits two species in Kew’s list',
  11: 'the list has it under a name Kew gives as a synonym, which the name rule does not take',
  20: '{covers}',
  21: 'the page has no Kew name to match by',
  22: 'its places could not be read again in this pass',
  24: 'its records are not in the download that was read',
  25: 'the page has no habitat climate, so there are no places to read a map at',
  26: 'its climate is read across its native areas, not at recorded places',
  36: 'the list has it under two names whose entries differ',
  37: 'its entry holds a term the site has no words for',
  38: 'every record at its places has rounded coordinates',
  50: 'none of its places lies on a mapped unit',
  // Round 323 (the reviewer's reply 38, part 4, wording A; the owner's yes): the ultramafic map's no entry in three lines.
  // 51 and 52 are two of them; the third, hits under a tenth, is a no entry with no code, in the card's own words.
  51: 'mapped ultramafic rock under none of its records with exact coordinates',
  52: 'mapped ultramafic rock under one of its records only',
  // Round 435 (the reviewer's reply 136): GRIN has the plant's uses under a subspecies or variety alone. Said without "no entry", which stays for a plant GRIN
  // does not have; 54 and 55 are the same words where one of those uses is a human food (food-note.ts).
  53: 'recorded under a subspecies or variety, not the species',
  54: 'recorded under a subspecies or variety, not the species',
  55: 'recorded under a subspecies or variety, not the species'
};
export const NOT_MATCHED = { twoSpecies: 10, synonym: 11 } as const;
/**
 * Round 301b (the reviewer's reply 16, part 3): the maps' pages not asked, each by its reason: 22, the page's derived
 * climate is not its own (cells, records or typical cell differ); 24, its records are not in the download read; 25, it
 * has no habitat climate; 26, its climate is of areas. 23 is not used: round 297 gave it to "every record rounded",
 * which is a page the map was read for and cannot show, so it is not shown (38) and counted so.
 */
export const NOT_ASKED = { outside: 20, noKewName: 21, placesNotRead: 22, notDerived: 24, noClimate: 25, ofAreas: 26 } as const;
/** Not shown: `own` and the five after it are the card's own reasons, in their order; the rest are any source's. */
export const NOT_SHOWN = { own: 30, twoEntries: 36, notWorded: 37, roundedOnly: 38 } as const;
/**
 * Round 301b (the reviewer's reply 26): no entry, and why, 50 to 59. A map asked for a page with places inside its cover,
 * none of them on a mapped unit (a gap, water, a unit with no rock type), has nothing to say: no entry, not "not asked".
 * Stored where the reason must be said; a page with no entry and no reason has none stored, as before.
 */
export const NO_ENTRY = { noUnit: 50, noHit: 51, oneHit: 52, below: 53, belowFood: 54, belowFoodKept: 55 } as const;
/** "What it grows on"'s foot, of the maps: the kind looked for and not found where no map read covers the page's places (reply 11, part 6; reply 26). */
export const GROUND_NO_MAP = 'mapped rock (no map read covers its places)';
/** Before the words of an entry taken by the page's accepted name, where the same words are a synonym of another species. */
export const LIST_BY_ACCEPTED = '\t';
/** Added to a not-shown reason (30 to 39) of a page matched that way. */
export const LIST_ACCEPTED_SHIFT = 10;
/** What the closed list says of such a page (the owner's condition, 17 December 2026). */
export const LIST_ACCEPTED_WORDS = 'matched by its accepted name; the same words are also an older name of another species';

/** The read the site serves for one set: which build, the day it read the files, how many shards, and each source's version. */
/**
 * `notInDownload` (round 326, the reviewer's replies 48 and 49): how many pages of the index the source was not asked
 * for because their GBIF records are not in the download read (code 24); written only where there are some.
 */
export interface ListNow { v: 1; set: ListSet; read: string; day: string; shards: number; sources: Array<{ id: string; version: string; notInDownload?: number }>; /** Round 451: the read holds `marks.json`, and eight letters of its hash. */ marks?: string }

/** One shard of a read: the pages whose key hashes to it; each page's entries by source id. */
export interface ListShard { v: 1; set: ListSet; read: string; pages: Record<string, Record<string, ListEntry>> }

export const LIST_SHARDS = 256;
/** The bucket's paths (R2 only: static/s is kept out of the Worker's assets, so no route serves these as files). */
export const listNowPath = (set: ListSet) => `s/lists/${set}/now.json`;
export const listShardPath = (set: ListSet, read: string, shard: string) => `s/lists/${set}/${read}/${shard}.json`;
/** Round 451: the read's marks (`$dossier/list-marks`), one file beside its shards. */
export const listMarksPath = (set: ListSet, read: string) => `s/lists/${set}/${read}/marks.json`;
/** A page's shard: the Red List's hash of the key, so one rule places a page in both sets. */
export const listShardOf = (key: string, shards = LIST_SHARDS): string => redListShardOf(key, shards);

const ID = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const READ = /^[0-9a-z][0-9a-z-]{5,63}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isSet = (x: unknown): x is ListSet => x === 'open' || x === 'held';

export function isListNow(x: unknown, set: ListSet): x is ListNow {
  const n = x as ListNow;
  return !!x && typeof x === 'object' && n.v === 1 && n.set === set && typeof n.read === 'string' && READ.test(n.read) && typeof n.day === 'string' && DAY.test(n.day)
    && Number.isInteger(n.shards) && n.shards > 0 && n.shards <= 4096 && Array.isArray(n.sources)
    && n.sources.every((s) => !!s && typeof s.id === 'string' && ID.test(s.id) && typeof s.version === 'string');
}

/** A shard of this read and this set, and nothing else: a shard of another build is not read as this one's. */
export function isListShard(x: unknown, now: ListNow): x is ListShard {
  const s = x as ListShard;
  return !!x && typeof x === 'object' && s.v === 1 && s.set === now.set && s.read === now.read && !!s.pages && typeof s.pages === 'object' && !Array.isArray(s.pages);
}

const isEntry = (x: unknown): x is ListEntry => x === 0 || x === 1 || x === 2 || (typeof x === 'number' && Number.isInteger(x) && x >= 10 && x <= 59) || (typeof x === 'string' && x.length > 0 && x !== LIST_BY_ACCEPTED);

/** What a card must be before a build takes it or a page draws it; the reasons it is not, none where it is. */
export function cardFaults(c: ListCard, drawn: ListDrawn = LIST_SECTIONS): string[] {
  const out: string[] = [];
  if (!ID.test(c.id)) out.push(`id "${c.id}" is not lower-case words joined by hyphens`);
  if (!isSet(c.set)) out.push(`set "${String(c.set)}" is neither open nor held`);
  if (c.set === 'open' && !OPEN_LICENCES.some((l) => (c.licence ?? '').startsWith(l))) out.push(`licence "${String(c.licence)}" is not one the open set takes (${OPEN_LICENCES.join('; ')}): a source shown by permission is of the held set`);
  for (const t of c.terms ?? []) if (!t.title?.trim() || t.head?.length !== 2 || !t.rows?.length || t.rows.some((r) => r.length !== 2 || !r[0] || !r[1])) out.push(`a table of terms ("${String(t.title)}") is not a title, two headings and rows of two words`);
  const specs = rowSpecs(c);
  for (const r of specs) {
    if (!Object.prototype.hasOwnProperty.call(drawn, r.section) || r.section === 'asked') out.push(`section "${String(r.section)}" is not one a row is drawn in (${Object.keys(drawn).filter((k) => k !== 'asked').join(', ')})`);
    else if (c.shown && drawn[r.section] !== 'drawn') out.push(`shown in "${r.section}", which the page does not draw yet`);
    if (!r.label?.trim()) out.push('a row with no label');
    if (r.order !== undefined && !Number.isFinite(r.order)) out.push(`order "${String(r.order)}" is not a number`);
    if (r.fact !== undefined && !(Number.isInteger(r.fact) && r.fact >= 0)) out.push(`a row's fact "${String(r.fact)}" is not the number of a part of the entry`);
    // "life" is the inside of the page's own Life form row, and only a row of the form `under` is drawn inside a row.
    if ((r.section === 'life') !== (r.form === 'under')) out.push(`a row of the form "${r.form ?? 'words'}" in "${String(r.section)}": the form "under" and the spot "life" go together`);
    if (AS_LINES.has(r.section) && (r.form ?? 'words') !== 'words') out.push(`a row of the form "${r.form}" in "${r.section}": a line holds words only`);
    if (r.key !== undefined && !ID.test(r.key)) out.push(`a row's key "${r.key}" is not lower-case words joined by hyphens`);
    if (r.credit !== undefined && creditFaults(r.credit)) out.push(`a row's credit "${r.credit}" is not words with {linked words} or {words>/a-page-of-the-site}`);
    if (r.creditFor !== undefined && (creditFaults(r.creditFor.credit) || !patternOf(r.creditFor.words))) out.push(`a row's second credit "${r.creditFor.credit}" for words like "${r.creditFor.words}" is not a credit and a pattern`);
  }
  if (new Set(specs.map((r) => r.key ?? '')).size !== specs.length) out.push('two rows of the source have one id');
  for (const k of ['label', 'name', 'part', 'source', 'credit', 'version', 'licence'] as const) if (!c[k]?.trim()) out.push(`no ${k}`);
  if (!DAY.test(c.licenceRead ?? '')) out.push('no day the licence was read at the source');
  for (const u of [c.url, c.licenceUrl]) if (u !== undefined && !/^https:\/\/[^\s"<>]+$/.test(u)) out.push(`"${u}" is not an https address`);
  if (!c.files?.length) out.push('no file');
  for (const f of c.files ?? []) if (!f.file || !Number.isInteger(f.bytes) || f.bytes <= 0 || !/^[0-9a-f]{64}$/.test(f.sha256)) out.push(`file "${f.file}" has no size or sha-256`);
  return out;
}

/** The cards a read shows: marked shown, sound, of the read's set, named by the read, and of the version it read. In the cards' order. */
export function cardsShown(cards: readonly ListCard[], now: ListNow | null, drawn: ListDrawn = LIST_SECTIONS): ListCard[] {
  if (!now) return [];
  const version = new Map(now.sources.map((s) => [s.id, s.version] as const));
  return cards.filter((c) => c.shown && c.set === now.set && version.get(c.id) === c.version && !cardFaults(c, drawn).length);
}

/** A source's rows: the ones its card writes out, or the one its label and section say. */
export function rowSpecs(c: ListCard): readonly ListRowSpec[] {
  return c.rows?.length ? c.rows : [{ section: c.section, order: c.order, label: c.label }];
}

/** What the species page's server reads for one set: the cards it may draw, the read, and the page's entries (null: the page is not in the read). */
export interface ListShown { cards: readonly ListCard[]; now: ListNow; entries: Record<string, ListEntry> | null }

export type ListState = 'taken' | 'none' | 'not-matched' | 'not-shown' | 'not-asked';
export interface ListRow {
  /** The card's id, with the row's key where the source draws more than one. */
  id: string; section: ListSection; label: string; state: ListState; text: string;
  /** The row in a few words (`ListRowSpec.fact`), '' where the page's entry has none. */
  fact: string;
  form: 'words' | 'figures' | 'under';
  /** The row's own credit words, or null for the full credit. */
  credit: string | null;
  order: number | undefined; card: ListCard; day: string;
  /** The row's list that opens (`ListRowSpec.fold`), or null. */
  fold?: ListRowSpec['fold'] | null;
  /** Round 418: the citation of the work the words are from, and the length past which their later sentences open in place. */
  work?: string; sentences?: number; note?: string;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const listDayWords = (iso: string): string => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso); return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : iso; };

/**
 * One page's state for one source, from what the shard holds of it; `why` where the shard says why (`LIST_WHY`, or the
 * card's own reason); `accepted` where the page was matched by its accepted name, the words being a synonym elsewhere.
 */
export function listState(entries: Record<string, ListEntry> | null, id: string): { state: ListState; fact?: string; why?: number; accepted?: true } {
  if (!entries) return { state: 'not-asked' };
  const e: unknown = Object.prototype.hasOwnProperty.call(entries, id) ? entries[id] : undefined;
  if (e === undefined) return { state: 'none' };
  if (!isEntry(e)) return { state: 'not-asked' }; // an entry of a shape this code does not know: never read as a fact or as none
  if (typeof e === 'string') return e.startsWith(LIST_BY_ACCEPTED) ? { state: 'taken', fact: e.slice(LIST_BY_ACCEPTED.length), accepted: true } : { state: 'taken', fact: e };
  if (e === 0) return { state: 'not-matched' };
  if (e === 1) return { state: 'not-asked' };
  if (e === 2) return { state: 'not-shown' };
  if (e < 20) return { state: 'not-matched', why: e };
  if (e < 30) return { state: 'not-asked', why: e };
  if (e >= 50) return { state: 'none', why: e };
  return e < 40 ? { state: 'not-shown', why: e } : { state: 'not-shown', why: e - LIST_ACCEPTED_SHIFT, accepted: true };
}

/**
 * The rows a taken entry draws: each row of the card that has words, a part a line where the card names its parts;
 * `said` is the row in a few words (`ListRowSpec.fact`). Read by the rows and by the closed list, so the two agree
 * on what an entry would draw.
 */
function takenRows(card: ListCard, fact: string): Array<{ spec: ListRowSpec; text: string; said: string; work: string | null }> {
  const parts = fact.split('\n'), out: Array<{ spec: ListRowSpec; text: string; said: string; work: string | null }> = [];
  for (const spec of rowSpecs(card)) {
    const text = (spec.parts ? spec.parts.map((i) => parts[i] ?? '') : parts).filter(Boolean).join(' ');
    if (text) out.push({ spec, text, said: spec.fact === undefined ? text : parts[spec.fact] ?? '', work: (spec.work === undefined ? '' : parts[spec.work] ?? '') || null });
  }
  return out;
}

/**
 * The rows a page draws, by their `order` and then in the cards' own order. A page that takes a fact draws each row of
 * the source that has words. A page that takes none draws a row only where the card says what none reads as, and then
 * each of the other states in its own words: not matched is never the card's words for none (rule 2). A page the source
 * holds and shows nothing of draws no row at all. `drawn`: the spots the page has (`LIST_SECTIONS`).
 */
export function listRows(s: ListShown | null, drawn: ListDrawn = LIST_SECTIONS): ListRow[] {
  if (!s) return [];
  const out: ListRow[] = [];
  for (const card of cardsShown(s.cards, s.now, drawn)) {
    const { state, fact } = listState(s.entries, card.id);
    const specs = rowSpecs(card);
    const row = (spec: ListRowSpec, text: string, fact = text, work: string | null = null): ListRow => ({ id: card.id + (spec.key ? `-${spec.key}` : ''), section: spec.section, label: spec.label, state, text, fact, form: spec.form ?? 'words', credit: (spec.creditFor && patternOf(spec.creditFor.words)?.test(text) ? spec.creditFor.credit : spec.credit) ?? null, order: spec.order, card, day: s.now.day, fold: spec.fold ?? null, ...(work ? { work } : {}), ...(spec.sentences ? { sentences: spec.sentences } : {}), ...(spec.note ? { note: spec.note } : {}) });
    if (state === 'taken') {
      for (const { spec, text, said, work } of takenRows(card, fact!)) out.push(row(spec, text, said, work));
      continue;
    }
    if (state === 'not-shown' || !card.none) continue;
    let text: string;
    if (state === 'none') text = card.none;
    else if (state === 'not-matched') text = `not matched: ${card.credit} lists this plant under a name the site's name rule does not take, so nothing is read from it here`;
    else text = s.entries ? `not asked: the page is outside what ${card.credit} covers, or has no Kew name to be matched by` : `not asked: the page joined the index after ${card.credit} was read (${listDayWords(s.now.day)})`;
    out.push(row(specs[0], text));
  }
  // Stable: rows of one order, or of none, stay in the cards' order; a row with no order follows the numbered ones.
  const at = (r: ListRow) => r.order ?? Number.POSITIVE_INFINITY;
  return out.map((r, i) => ({ r, i })).sort((a, b) => (at(a.r) === at(b.r) ? a.i - b.i : at(a.r) < at(b.r) ? -1 : 1)).map((x) => x.r);
}

/** `{words}` or `{words>/a-page-of-the-site}` in a row's credit. */
const CREDIT_LINK = /\{([^{}>]+)(?:>(\/[^{}\s"<>]*))?\}/g;
const creditFaults = (t: string): boolean => !t.trim() || /[{}]/.test(t.replace(CREDIT_LINK, ''));
/** A row's pattern of words (`ListRowSpec.creditFor`) as a regular expression; null where it is none. */
function patternOf(words: string): RegExp | null {
  if (typeof words !== 'string' || !words) return null;
  try { return new RegExp(words); } catch { return null; }
}

/**
 * The credit as markup, every word escaped. A row's own credit is the reviewer's words for it, the linked words leading
 * to the source or to a page of the site; the source's version, its licence and the day read are then on /about/data
 * and in "Lists asked for this page". Without one: the source, its version, its licence and the day read.
 */
function creditHtml(r: ListRow): string {
  const c = r.card;
  if (r.credit === null) {
    const who = c.url ? `<a href="${esc(c.url)}" rel="noopener">${esc(c.credit)}</a>` : esc(c.credit);
    return `${who}, ${esc(c.version)}, ${esc(c.licence)}; read ${esc(listDayWords(r.day))}`;
  }
  let out = '', at = 0;
  for (const m of r.credit.matchAll(CREDIT_LINK)) {
    const href = m[2] ?? c.url;
    out += esc(r.credit.slice(at, m.index)) + (href ? `<a href="${esc(href)}"${m[2] ? '' : ' rel="noopener"'}>${esc(m[1])}</a>` : esc(m[1]));
    at = m.index + m[0].length;
  }
  return out + esc(r.credit.slice(at));
}

/**
 * A temperature in a row's words, in both units (the coordinator's ruling of 17 December 2026, for "Soil, coldest
 * month"). A server-drawn row cannot follow a choice the reader makes in the browser, so the markup carries both
 * figures, each made by the build and never by the page: a reader writes `listTemp(4.9)`, the entry holds
 * "{4.9 °C|40.8 °F}", the row draws two spans (`ls-c`, `ls-f`) and the stylesheet shows one, by the unit the page's
 * wrapper of the spot names. A true minus sign in each; a range is "{−2.5 to 10.7 °C|27.5 to 51.3 °F}". Only what
 * `listTemp` writes is read so: any other braces in a source's words are drawn as the words they are.
 */
const TEMP_SPACE = '\u00a0';
export function listTemp(c: number, to?: number, digits = 1): string {
  const n = (x: number): string => { const s = x.toFixed(digits); return /^-0(\.0+)?$/.test(s) ? s.slice(1) : s.replace(/^-/, '\u2212'); };
  const both = (f: (x: number) => number): string => (to === undefined ? n(f(c)) : `${n(f(c))} to ${n(f(to))}`);
  return `{${both((x) => x)}${TEMP_SPACE}°C|${both(cToF)}${TEMP_SPACE}°F}`;
}
const TEMP_N = '\u2212?\\d+(?:\\.\\d+)?';
const TEMP_PAIR = new RegExp(`\\{(${TEMP_N}(?: to ${TEMP_N})?${TEMP_SPACE}°C)\\|(${TEMP_N}(?: to ${TEMP_N})?${TEMP_SPACE}°F)\\}`, 'g');
/** A row's words as markup: escaped, each temperature as its two spans. */
const wordsHtml = (text: string): string => esc(text).replace(TEMP_PAIR, '<span class="ls-c">$1</span><span class="ls-f">$2</span>');

/** A row's words with its list folded (`ListRowSpec.fold`): the first items, then "and N more." opening the rest. */
export function foldedHtml(text: string, fold: ListRowSpec['fold'] | null): string {
  const i = fold ? text.lastIndexOf(fold.after) : -1;
  if (!fold || i < 0 || !text.endsWith('.')) return wordsHtml(text);
  const head = text.slice(0, i + fold.after.length), items = text.slice(i + fold.after.length, -1).split(', ');
  if (items.length <= fold.at + fold.upTo) return wordsHtml(text);
  const rest = items.slice(fold.at).join(', ');
  return `${wordsHtml(head + items.slice(0, fold.at).join(', '))} <details class="ls-more"><summary>and ${items.length - fold.at} more.</summary><span class="ls-rest"> ${esc(rest.charAt(0).toUpperCase() + rest.slice(1))}.</span></details>`;
}
/** An abbreviation's full stop, which ends no sentence: "alt. 50 m", "L. tottum", "Mts. Sandstone". */
const ABBREVIATED = /(?:^|[\s(])(?:alt|subsp|ssp|var|ca?|approx|Mts?|St|cf|e\.g|i\.e|p\.a|spp?|esp|incl|[A-Z])\.$/;
/** A text's first whole sentences up to `max` characters (one at least), and the rest; no rest where it all fits. */
export function firstSentences(text: string, max: number): [string, string] {
  if (text.length <= max) return [text, ''];
  let cut = 0;
  for (const m of text.matchAll(/[.!?][)’”"']*\s+(?=[A-Z(“"'])/g)) {
    const end = m.index + m[0].length;
    if (ABBREVIATED.test(text.slice(0, m.index + 1))) continue;
    if (cut && end > max) break;
    cut = end;
  }
  return cut ? [text.slice(0, cut).trimEnd(), text.slice(cut)] : [text, ''];
}
/** A published work's words, in quotation marks (Design's reply 28), those past the first sentences opened in place as a second quotation (`ListRowSpec.sentences`). */
function quotedHtml(text: string, max: number | undefined): string {
  const [first, rest] = max ? firstSentences(text, max) : [text, ''], q = (t: string) => `“${wordsHtml(t)}”`;
  return rest ? `${q(first)} <details class="ls-more"><summary>The rest of the text</summary><span class="ls-rest"> ${q(rest)}</span></details>` : q(text);
}
/** A work's authors and year in short: one or two by surname, three or more as the first "and N more"; "et al." says no number, so none is given. Null where the citation is not so written. */
export function workShort(cite: string): string | null {
  const m = /^(.{2,300}?)\.?\s+((?:18|19|20)\d\d[a-z]?)\.\s/.exec(cite);
  if (!m) return null;
  const all = m[1].split('; '), names = all.filter((x) => !/^et al$/i.test(x)).map((x) => x.split(',')[0].trim());
  if (!names[0]) return null;
  return `${names.length < all.length ? `${names[0]} and others` : names.length > 2 ? `${names[0]} and ${names.length - 1} more` : names.join(' and ')}, ${m[2]}`;
}
/**
 * The work a row's words are from: its authors and year in short, the whole citation opened in place, and at its end the source
 * that gathered it, linked to its row on /about/data, and the licence by its name with its link (the reviewer's reply 122: rule 4).
 */
function workHtml(cite: string, c: ListCard): string {
  const licence = esc(/^[^,;]+/.exec(c.licence)?.[0] ?? c.licence);
  return `<details class="ls-more"><summary>${esc(workShort(cite) ?? 'The work')}</summary><span class="ls-rest"> ${esc(cite)} <a href="/about/data#ls-row-${esc(c.id)}">${esc(c.credit)} ${esc(c.version)}${c.publisher ? `, ${esc(c.publisher)}` : ''}</a> · ${c.licenceUrl ? `<a href="${esc(c.licenceUrl)}" rel="license noopener">${licence}</a>` : licence}</span></details>`;
}
/** A row's words where no markup is drawn (a section's closed line, the index's fact): each temperature in °C. */
export const listPlain = (text: string): string => text.replace(TEMP_PAIR, '$1');

/**
 * What the page knows that a row needs: Kew's life form as the page draws it, and whether the page has a wild
 * photograph. Round 315: `homes`, whether the page draws the section a spot stands in; absent or true, it does. The
 * page fills it from the same rule that decides whether it draws the section, so the two cannot differ.
 */
export type ListHomes = Partial<Record<ListSection, boolean>>;
/** Round 444: the cards whose fact this page does not show, by id, each with why: no row is drawn, and the closed list says "not shown: " and why. */
export type ListWithheld = Readonly<Record<string, string>>;
export interface ListPage { lifeform: string | null; wildPhoto: boolean; homes?: ListHomes; withheld?: ListWithheld }

const wholeWordOf = (phrase: string, word: string): boolean => new RegExp(`(^|[^\\p{L}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}])`, 'iu').test(phrase);

/**
 * A row as markup, drawn by the species page's server and put in place by the page's one `{@html}` of its spot, so the
 * page's script carries no source's words and does not grow with a source (the ceiling on its first download). Every
 * row is a div of a dt and a dd, as the rows of the page's own fact lists are: the label, the value and the credit as
 * the reviewer's board 31 draws them. In a spot that is one of the page's lists (`IN_A_LIST`) the rows stand in that
 * list; in any other, `listSpots` puts them in a list of their own (`dl.ls`). Their styles are a few rules in a
 * stylesheet the species page alone imports (`[data-ls]`, `.ls`, `.ls-cr`, `.ls-asked`: src/lib/ui/lists.css), since
 * the page's own stylesheet is scoped to markup the page draws, and neither styles nor a class written on each element
 * would fit the reviewer's budget of 600 bytes a row (EIVE's row is 594 to 599 bytes as it is).
 */
export function listRowHtml(r: ListRow, page: ListPage = { lifeform: null, wildPhoto: false }): string {
  const id = `ls-${esc(r.id)}`, credit = creditHtml(r);
  if (r.form === 'under') {
    // Inside a row the page draws itself. Each of the source's words a whole word of the other's phrase: not said twice.
    const kew = page.lifeform?.trim() ?? '';
    const said = `${esc(r.text)}<span class="ls-cr"> · ${credit}</span>`;
    if (!kew) return `<span id="${id}">${said}</span>`;
    const words = r.text.split(/, | and /).filter(Boolean);
    if (words.every((w) => wholeWordOf(kew, w))) return `<span id="${id}" class="ls-cr"> · also ${credit}</span>`;
    return `<br><span id="${id}">${said}</span>`;
  }
  // A line: the label, its words and the credit in one paragraph. The page's wrapper of the spot names the reader's unit.
  // No label is followed by a colon (the reviewer's reply 12, 1c): the label is an element of its own.
  if (r.section === 'names') return `<p id="${id}" class="ls-n" data-ls="${r.state}"><b>${esc(r.label)}</b> ${wordsHtml(r.text)}<span class="ls-cr"> · ${credit}</span></p>`;
  if (AS_LINES.has(r.section)) return `<p id="${id}" data-ls="${r.state}"><b>${esc(r.label)}</b> ${wordsHtml(r.text)}<span class="ls-cr"> · ${credit}</span></p>`;
  // An item of "Where it grows wild"'s own list (round 305 draws the spot inside it, after "Introduced in").
  const item = AS_ITEMS.has(r.section);
  const open = item ? `<div id="${id}" class="ls-w" data-ls="${r.state}"><b>${esc(r.label)}</b>` : `<div id="${id}" data-ls="${r.state}"><dt>${GLOSSED[r.label] ? termLink(GLOSSED[r.label], r.label) : esc(r.label)}</dt><dd>`;
  const close = item ? '</div>' : '</dd></div>';
  if (r.form === 'figures') {
    const figures = r.text.split('|').map((f) => f.split('=')).filter((f) => f.length === 3).map(([name, value, note]) => `<li>${esc(name)}<b>${esc(value)}</b>${esc(note)}</li>`).join('');
    return `${open}<ul>${figures}</ul><span class="ls-cr">${credit}</span>${close}`;
  }
  // A published work's words: quoted, the site's own note after them, and the credit on a line of its own (Design's reply 28).
  if (r.work) return `${open}${quotedHtml(r.text, r.sentences)}${r.note ? `<span class="ls-cr"> · ${esc(r.note)}</span>` : ''}<div class="ls-cr">${credit} · ${workHtml(r.work, r.card)}</div>${close}`;
  return `${open}${foldedHtml(r.text, r.fold)}<span class="ls-cr"> · ${credit}</span>${close}`;
}

/** A spot that is no list of the page's own holds its rows in a list of its own. */
const inList = (rows: string): string => (rows ? `<dl class="ls">${rows}</dl>` : '');

/**
 * "Lists asked for this page" (reply 11, part 5): for every source the read shows, the page's state, said once and in
 * one closed list, so no row says "not listed" on fifty thousand pages and no state is taken for another (rule 2). One
 * line a source, from its card. The page draws the list's wrapper and its heading (a closed `details` at the foot of
 * "The record", only where this is not empty); `askedHtml` is what stands inside it: the lines and the foot line.
 */
export function askedLines(s: ListShown | null, drawn: ListDrawn = LIST_SECTIONS, homes: ListHomes = {}, withheld: ListWithheld = {}): Array<{ id: string; name: string; says: string; state: ListState }> {
  if (!s) return [];
  return cardsShown(s.cards, s.now, drawn).map((card) => {
    const { state: held, fact, why, accepted } = listState(s.entries, card.id);
    // Round 315 (reply 22): a fact whose every row stands in a section this page does not draw is not shown, and the
    // line says so of the page. Five states stay five; "taken" keeps meaning that the row is on the page.
    const spots = held === 'taken' ? takenRows(card, fact!).map((r) => r.spec.section) : [];
    const lost = spots.length > 0 && spots.every((x) => homes[x] === false), kept = held === 'taken' ? withheld[card.id] : undefined;
    const state: ListState = lost || kept ? 'not-shown' : held;
    let says: string;
    if (kept) says = `not shown: ${kept}`;
    else if (lost) says = `not shown: ${noHomeWords(spots[0])}${accepted ? `; ${LIST_ACCEPTED_WORDS}` : ''}`;
    else if (state === 'taken') says = accepted ? `taken: ${LIST_ACCEPTED_WORDS}` : 'taken';
    else if (state === 'none') says = card.asked?.noneSays ?? (why !== undefined && why >= NO_ENTRY.below && LIST_WHY[why] ? LIST_WHY[why] : why !== undefined && LIST_WHY[why] ? `no entry: ${LIST_WHY[why]}` : card.asked?.none ? `no entry: ${card.asked.none}` : 'no entry');
    else if (state === 'not-shown') {
      const q = card.asked?.quiet, own = why === undefined || why < NOT_SHOWN.own || why >= NOT_SHOWN.twoEntries ? undefined : typeof q === 'string' ? (why === NOT_SHOWN.own ? q : undefined) : q?.[why - NOT_SHOWN.own];
      const reason = own ?? (why === undefined ? undefined : LIST_WHY[why]);
      says = `not shown${reason ? `: ${reason}` : ''}${accepted ? `; ${LIST_ACCEPTED_WORDS}` : ''}`;
    } else if (state === 'not-matched') says = `name not matched${why && LIST_WHY[why] ? `: ${LIST_WHY[why]}` : ''}`;
    else if (!s.entries) says = 'not asked: the page joined after the lists were read';
    else if (why === NOT_ASKED.outside) says = `not asked: ${card.asked?.covers ?? 'the page is outside what the list covers'}`;
    else says = `not asked${why && LIST_WHY[why] ? `: ${LIST_WHY[why]}` : ''}`;
    return { id: card.id, name: card.asked?.name ?? `${card.label} · ${card.credit}`, says, state };
  });
}
export function askedHtml(sets: ReadonlyArray<ListShown | null>, drawn: ListDrawn = LIST_SECTIONS, homes: ListHomes = {}, withheld: ListWithheld = {}): string {
  const lines = sets.flatMap((s) => askedLines(s, drawn, homes, withheld));
  if (!lines.length) return '';
  const days = [...new Set(sets.filter((s): s is ListShown => !!s && cardsShown(s.cards, s.now, drawn).length > 0).map((s) => listDayWords(s.now.day)))];
  return `<table class="ls-asked"><tbody>${lines.map((l) => `<tr data-ls="${l.state}"><th scope="row">${esc(l.name)}</th><td>${esc(l.says)}</td></tr>`).join('')}</tbody></table>`
    + `<p class="ls-cr">Read ${esc(days.join(' and '))}. Each list’s version and licence, and what each of these words means, are on <a href="/about/data#lists">the data page</a>.</p>`;
}

/**
 * "What it grows on" as the page draws it (reply 11, part 6): the lines, the closed line, the index's fact and the
 * foot. Null: no section and no row in the index. The page adds only the wild photograph at the section's head.
 */
export interface ListGround { html: string; closed: string; index: string; foot: string }
/**
 * Whether a wild photograph alone opens "What it grows on". False by the coordinator's ruling of 17 December 2026 (a
 * photograph alone opens no section and no index row); the reviewer is asked, since reply 11's part 6 reads either way.
 */
export const GROUND_PHOTO_ALONE = false;

/** What the species page draws in each of its spots: '' or null where it draws no element. */
export interface ListSpots { what: string; wild: string; life: string; traits: string; cold: string; names: string; asked: string; flower: string; brief: string; ground: ListGround | null }

export function listSpots(sets: ReadonlyArray<ListShown | null>, page: ListPage, drawn: ListDrawn = LIST_SECTIONS, photoAlone: boolean = GROUND_PHOTO_ALONE): ListSpots {
  const out: ListSpots = { what: '', wild: '', life: '', traits: '', cold: '', names: '', asked: '', flower: '', brief: '', ground: null };
  const ground: ListRow[] = [];
  // Round 315: a spot whose section this page does not draw holds nothing; the closed list says what was not shown.
  const homes = page.homes ?? {};
  for (const s of sets) for (const r of listRows(s, drawn)) {
    if (homes[r.section] === false || page.withheld?.[r.card.id]) continue;
    if (r.section === 'ground') ground.push(r);
    else if (r.section !== 'asked') out[r.section] += listRowHtml(r, page);
  }
  // The page draws every wrapper and heading; a spot holds whole block elements: bare rows for a description list of
  // the page's own ("What it is"), items of its list in "Where it grows wild", lines in "How cold it gets" and "Names
  // & registers", a list of its own in "What it grows on".
  if (drawn.asked === 'drawn') out.asked = askedHtml(sets, drawn, homes, page.withheld);
  // The kinds of "What it grows on" are the rows of that section and the page's wild photograph. Wave 3 adds the
  // kinds' own closed lines and reasons; a list's row here says itself.
  if (ground.length || (page.wildPhoto && photoAlone)) {
    // The first kind present, in a few words: the first row, in the rows' order, that has them.
    const said = ground.map((r) => listPlain(r.fact)).find(Boolean) ?? '';
    // The kinds looked for and not found (reply 11, part 6): a wild photograph; mapped rock, where every map read and
    // shown says the page's places are outside what it covers (reply 26: said here only, never on a map's line).
    const maps = sets.flatMap((s) => (s ? cardsShown(s.cards, s.now, drawn).filter((c) => c.id.startsWith('rock-') && c.section === 'ground').map((c) => listState(s.entries, c.id)) : []));
    const noMap = maps.length > 0 && maps.every((m) => m.state === 'not-asked' && m.why === NOT_ASKED.outside);
    const notFound = [...(page.wildPhoto ? [] : ['a wild photograph']), ...(noMap ? [GROUND_NO_MAP] : [])];
    out.ground = {
      html: inList(ground.map((r) => listRowHtml(r, page)).join('')),
      closed: said,
      index: said,
      foot: notFound.length ? `Not found for this species: ${notFound.join(', ')}.` : ''
    };
  }
  return out;
}

/** Round 291's call: the two spots the page on main draws. */
export function listsHtml(sets: ReadonlyArray<ListShown | null>): { what: string; wild: string } {
  const { what, wild } = listSpots(sets, { lifeform: null, wildPhoto: false });
  return { what, wild };
}

/**
 * Reply 11's budget: no row over 600 bytes of markup. One page's rows together were to be under 3,000; round 346's
 * first wave put 15 pages over it (3,008 to 3,390 B, seven or eight rows each), and the reviewer's reply 56 let them
 * stand and set the page's ceiling as every other ceiling here was set: the heaviest page plus a margin, 3,450 B. Round
 * 343's sentence on the rock rows then put two pages over it (3,540 and 3,461 B), and the same rule made it 3,600 B (D154).
 * Round 348's GloNAF rows (at most 431 B each, two a page) put 13 pages over it, the heaviest Bolboschoenus maritimus at
 * 4,079 B (3,540 without them).
 *
 * Since round 348 (the reviewer's reply 60, D161) the page's figure is no longer the heaviest page plus a margin: a
 * ceiling that rises with the heaviest page each time a list is added stops nothing. It is 6,000 B, set once as headroom
 * for the lists still planned: a guard against a runaway list, not a measure of the heaviest page. When the planned
 * lists are all in, it is sized against them once. The guards that matter stand beside it: each row's own ceiling
 * (`LIST_BUDGET.row`, `LIST_ROW_CEILING`, still the heaviest plus a margin) and the species page's first download
 * (296,960 B, scripts/check-bundle.mjs). No row is left off a page for its size. The build refuses a read with a page
 * over it (`pagesOverCeiling`).
 */
export const LIST_BUDGET = { row: 600, page: 6000 } as const;

/**
 * Round 346 (D154): a row's own ceiling where the row passes reply 11's 600 B, set as the page's is (the heaviest plus a
 * margin; round 343's GROUND_ROW_BYTES holds the rock rows the same way). The Brazil row holds every vegetation type
 * since reply 56 (2), the rest opened in place: the heaviest 869 B. Round 418: the e-Flora's habitat row holds a work's own
 * words whole and its citation, both opened in place past their first part: the heaviest 1,831 B, and
 * its flowering row the months and the citation, 972 B. The build refuses a read with a row over its ceiling.
 */
export const LIST_ROW_CEILING: Readonly<Record<string, number>> = { 'brazil-flora': 900, 'eflora-habitat': 2000, 'eflora-flowering': 1050 };

/**
 * Round 346: a card's row ceiling, as every check counts it: its own here, else the one its builder holds it to (the
 * rock rows' GROUND_ROW_BYTES, passed in: ground.ts reads this module, so this one does not read it), else reply 11's
 * 600 B. The read-back (scripts/dev/r297-lines.ts) counts a row over this, not over 600, so a read the builds pass
 * reads back clean.
 */
export function rowCeiling(cardId: string, others: Readonly<Record<string, number>> = {}): number {
  return LIST_ROW_CEILING[cardId] ?? others[cardId] ?? LIST_BUDGET.row;
}

/** A page's rows in bytes of markup, every card of the read as shown, the growth form on a line of its own (its longest). */
export function pageRowBytes(s: ListShown): number {
  const enc = new TextEncoder();
  return listRows(s, LIST_SECTIONS_ALL).reduce((n, r) => n + enc.encode(listRowHtml(r, { lifeform: '-', wildPhoto: false })).length, 0);
}

/** Round 346 (D154): the rows over their own ceiling (`LIST_ROW_CEILING`), as `key id bytes`, heaviest first. */
export function rowsOverCeiling(cards: readonly ListCard[], now: ListNow, pages: Iterable<[string, Record<string, ListEntry>]>, ceilings: Readonly<Record<string, number>> = LIST_ROW_CEILING): string[] {
  const asShown = cards.map((c) => (now.sources.some((s) => s.id === c.id) ? { ...c, shown: true } : c));
  const enc = new TextEncoder(), over: Array<[string, number]> = [];
  for (const [key, entries] of pages) {
    for (const r of listRows({ cards: asShown, now, entries }, LIST_SECTIONS_ALL)) {
      const c = ceilings[r.card.id];
      if (c === undefined) continue;
      const b = enc.encode(listRowHtml(r, { lifeform: '-', wildPhoto: false })).length;
      if (b > c) over.push([`${key} ${r.id}`, b]);
    }
  }
  return over.sort((a, b) => b[1] - a[1]).map(([k, b]) => `${k} ${b}`);
}

/** Round 346 (reply 56): the pages whose rows together pass the page's ceiling, as `key bytes`, heaviest first. */
export function pagesOverCeiling(cards: readonly ListCard[], now: ListNow, pages: Iterable<[string, Record<string, ListEntry>]>, ceiling: number = LIST_BUDGET.page): string[] {
  const asShown = cards.map((c) => (now.sources.some((s) => s.id === c.id) ? { ...c, shown: true } : c));
  const over: Array<[string, number]> = [];
  for (const [key, entries] of pages) {
    const b = pageRowBytes({ cards: asShown, now, entries });
    if (b > ceiling) over.push([key, b]);
  }
  return over.sort((a, b) => b[1] - a[1]).map(([k, b]) => `${k} ${b}`);
}

/**
 * /about/data's rows for the list sources: generated from the same cards the page draws by (rule 5).
 *
 * Round 333: one row for every card the site is built to show (`cardsListed`), whether or not its read is served, so a
 * count of the table's rows made when the site is built (the footer's "Sources: n") is never ahead of the table: a
 * deploy comes before its read's upload, and a put-back serves an older read. The card gives the row its part, source,
 * version and licence; the read adds only its day, and `read` says whether it did.
 */
export interface ListTableRow {
  id: string; name: string; part: string; source: string; licence: string; licenceUrl: string | null;
  /** Whether a served read holds this card at its version: only then does a species page draw by it, and only then may
   * /about/data speak of its notes, its terms or the closed list (rule 5). */
  read: boolean;
  /** The source's fixed tables of terms (round 297); none where it has none. */
  terms: readonly ListTerms[];
  /** What is not shown from the source and why, and where its words come from (round 297); none where the card says none. */
  notes: readonly string[];
}
/** The cards /about/data lists: marked shown and sound, in the cards' order. The one rule for the table and for any count of its rows. */
export function cardsListed(cards: readonly ListCard[], drawn: ListDrawn = LIST_SECTIONS): ListCard[] {
  return cards.filter((c) => c.shown && !cardFaults(c, drawn).length);
}
/**
 * The cards the served table lists whatever the reads are: `cardsListed`, of the sets the site reads (`LIST_SETS_READ`).
 * A count of the table's list rows made when the site is built is this list's length, and no other.
 */
export function listTableCards(cards: readonly ListCard[], drawn: ListDrawn = LIST_SECTIONS): ListCard[] {
  return cardsListed(cards, drawn).filter((c) => LIST_SETS_READ.includes(c.set));
}
/** A row's words where no served read holds its card at its version. */
export const LIST_UNREAD = 'not yet read onto the site';
/**
 * One set for the table: its cards with the read the site serves, or with none (`now: null`, and then the set's name,
 * which a read otherwise gives). `failed`: the read could not be asked for just now, so the row says neither a day nor
 * that there is no read.
 */
export type ListTableSet = { cards: readonly ListCard[]; now: ListNow } | { cards: readonly ListCard[]; now: null; set: ListSet; failed?: boolean };
export function listTable(sets: ReadonlyArray<ListTableSet | null>): ListTableRow[] {
  const out: ListTableRow[] = [];
  for (const s of sets) {
    if (!s) continue;
    const set = s.now ? s.now.set : s.set, read = new Set(cardsShown(s.cards, s.now).map((c) => c.id));
    for (const c of cardsListed(s.cards)) {
      if (c.set !== set) continue;
      const on = read.has(c.id);
      const when = on ? `; read ${listDayWords(s.now!.day)}` : !s.now && s.failed ? '' : `; ${LIST_UNREAD}`;
      const where = on ? 'on the species page, joined when the page is served: in no species file' : 'for the species page; in no species file';
      out.push({ id: c.id, name: c.name, part: `${c.part} (${where})`, source: `${c.source}, ${c.version}${when}`, licence: c.licence, licenceUrl: c.licenceUrl ?? null, read: on, terms: c.terms ?? [], notes: c.notes ?? [] });
    }
  }
  return out;
}
/**
 * Whether a list the served read shows states a fact in a spot whose section a page may lack (`LIST_NO_HOME`). Only
 * then can a page hold a list's fact and say "not shown" for want of the section, and only then does /about/data say
 * that "not shown" has that second kind of reason (rule 5: with no such list shown, no page's line can read so).
 * A set with no read shows nothing, whatever its cards are marked (round 333's rows of them are listed, not shown).
 */
export function listNoHomeShown(sets: ReadonlyArray<ListTableSet | null>, drawn: ListDrawn = LIST_SECTIONS): boolean {
  return sets.some((s) => !!s && cardsShown(s.cards, s.now, drawn).some((c) => rowSpecs(c).some((r) => LIST_NO_HOME[r.section] !== undefined)));
}

/**
 * The read of one set, held as an isolate holds it: which build is served for five minutes (an upload of a new build is
 * seen within them), and the shards of it that it has served, at most 64. `read` fetches one path and gives null where
 * it is not there. Null from `page`: no read at all, or a shard that is not there or not of this read; the page then
 * says what it said before, never "none".
 */
export type ListRead = (path: string) => Promise<unknown>;
export function listReader(set: ListSet, clock: () => number = Date.now) {
  let held: { at: number; now: ListNow | null } | null = null;
  const shards = new Map<string, ListShard>();
  const MINUTES5 = 5 * 60_000;
  async function now(read: ListRead): Promise<ListNow | null> {
    if (!held || clock() - held.at > MINUTES5) {
      const n = await read(listNowPath(set));
      held = { at: clock(), now: isListNow(n, set) ? n : null };
    }
    return held.now;
  }
  async function page(read: ListRead, key: string): Promise<{ now: ListNow; entries: Record<string, ListEntry> | null } | null> {
    const n = await now(read);
    if (!n) return null;
    const s = listShardOf(key, n.shards);
    const id = `${n.read}/${s}`;
    let shard = shards.get(id);
    if (!shard) {
      const x = await read(listShardPath(set, n.read, s));
      if (!isListShard(x, n)) return null;
      shard = x;
      if (shards.size >= 64) shards.delete(shards.keys().next().value!);
      shards.set(id, shard);
    }
    const e = Object.prototype.hasOwnProperty.call(shard.pages, key) ? shard.pages[key] : null;
    return { now: n, entries: e && typeof e === 'object' ? e : null };
  }
  return { now, page };
}
