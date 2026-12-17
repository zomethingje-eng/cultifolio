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
 *
 * Pure: the build, the species page's server, the data page and the tests read this.
 */
import { esc } from '../ui/ref/server-markup';
import { redListShardOf } from './redlist';

export type ListSet = 'open' | 'held';
/** The sets the species page reads. The held set is the Red List's own until a held list source is described. */
export const LIST_SETS_READ: readonly ListSet[] = ['open'];

/**
 * The spots of the species page a list source's markup is put in (round 297's interface; the reviewer's reply 11 of
 * 17 December 2026 says what stands where). `what`: a row of the fact list in "What it is". `wild`: "Where it grows
 * wild". `life`: the inside of the page's own Life form row. `traits`: the rows under it. `cold`: under the four
 * figures of "How cold it gets". `names`: "Names & registers". `ground`: "What it grows on". `asked`: "Lists asked for
 * this page", at the foot of "The record"; no row is drawn there, it is the page's list of what each source gave it.
 */
export type ListSection = 'what' | 'wild' | 'life' | 'traits' | 'cold' | 'names' | 'asked' | 'ground';
/**
 * Whether the page draws each spot. Today it draws two (round 277's two places for server-drawn markup). The round that
 * adds a spot to the page changes that spot's word here, in the same commit, and changes nothing else: a card shown in
 * a spot the page does not draw yet is not sound (`cardFaults`), so no source is named on an About page while its fact
 * is seen nowhere.
 */
export type ListDrawn = Readonly<Record<ListSection, 'drawn' | 'not yet drawn'>>;
export const LIST_SECTIONS: ListDrawn = { what: 'drawn', wild: 'drawn', life: 'not yet drawn', traits: 'not yet drawn', cold: 'not yet drawn', names: 'not yet drawn', asked: 'not yet drawn', ground: 'not yet drawn' };
/** Every spot drawn: for a test, and for the session that builds a spot before the round that ships it. */
export const LIST_SECTIONS_ALL: ListDrawn = { what: 'drawn', wild: 'drawn', life: 'drawn', traits: 'drawn', cold: 'drawn', names: 'drawn', asked: 'drawn', ground: 'drawn' };

export interface ListFile { file: string; bytes: number; sha256: string }

/** A source as the pages state it. Data only: a new source adds a card here and a reader in the build, and no code to the species page. */
export interface ListCard {
  /** Lower-case words joined by hyphens. The row's id on the page is `ls-<id>`. */
  id: string;
  /** False until the round that ships the source: a card not shown is drawn nowhere and listed on no About page. */
  shown: boolean;
  set: ListSet;
  section: ListSection;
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
  licenceRead: string;
  /** The files a build reads, with the bytes and sha-256 it refuses to differ from. */
  files: readonly ListFile[];
  /**
   * What the row says on a page the source holds nothing of. Without it (most sources: a list of some plants says
   * nothing of the others) a page that is not taken draws no row. With it, a page not matched or not asked says that,
   * and never these words.
   */
  none?: string;
}

/**
 * What a shard holds of a page for one source. A string: taken, the words the source states. 0: not matched. 1: not
 * asked. 2: the source holds the plant and states of it only what the card leaves undrawn. 10 to 19: not matched, and
 * why; 20 to 29: not asked, and why (`NOT_MATCHED`, `NOT_ASKED`; the words for each reason come with the round that
 * draws "Lists asked for this page"). None of the numbers draws a row, as none did before they were named: an entry of
 * a shape this code did not know was already read as nothing drawn (tests/unit/r297d).
 */
export type ListEntry = string | number;
export const NOT_MATCHED = { twoSpecies: 10, synonym: 11, notWorded: 12, twoEntries: 13 } as const;
export const NOT_ASKED = { outside: 20, noKewName: 21 } as const;

/** The read the site serves for one set: which build, the day it read the files, how many shards, and each source's version. */
export interface ListNow { v: 1; set: ListSet; read: string; day: string; shards: number; sources: Array<{ id: string; version: string }> }

/** One shard of a read: the pages whose key hashes to it; each page's entries by source id. */
export interface ListShard { v: 1; set: ListSet; read: string; pages: Record<string, Record<string, ListEntry>> }

export const LIST_SHARDS = 256;
/** The bucket's paths (R2 only: static/s is kept out of the Worker's assets, so no route serves these as files). */
export const listNowPath = (set: ListSet) => `s/lists/${set}/now.json`;
export const listShardPath = (set: ListSet, read: string, shard: string) => `s/lists/${set}/${read}/${shard}.json`;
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

const isEntry = (x: unknown): x is ListEntry => x === 0 || x === 1 || x === 2 || (typeof x === 'number' && Number.isInteger(x) && x >= 10 && x <= 29) || (typeof x === 'string' && x.length > 0);

/** What a card must be before a build takes it or a page draws it; the reasons it is not, none where it is. */
export function cardFaults(c: ListCard, drawn: ListDrawn = LIST_SECTIONS): string[] {
  const out: string[] = [];
  if (!ID.test(c.id)) out.push(`id "${c.id}" is not lower-case words joined by hyphens`);
  if (!isSet(c.set)) out.push(`set "${String(c.set)}" is neither open nor held`);
  if (!Object.prototype.hasOwnProperty.call(drawn, c.section) || c.section === 'asked') out.push(`section "${String(c.section)}" is not one a row is drawn in (${Object.keys(drawn).filter((k) => k !== 'asked').join(', ')})`);
  else if (c.shown && drawn[c.section] !== 'drawn') out.push(`shown in "${c.section}", which the page does not draw yet`);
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

/** What the species page's server reads for one set: the cards it may draw, the read, and the page's entries (null: the page is not in the read). */
export interface ListShown { cards: readonly ListCard[]; now: ListNow; entries: Record<string, ListEntry> | null }

export type ListState = 'taken' | 'none' | 'not-matched' | 'not-asked' | 'quiet';
export interface ListRow { id: string; section: ListSection; label: string; state: ListState; text: string; card: ListCard; day: string }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const listDayWords = (iso: string): string => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso); return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : iso; };

/** One page's state for one source, from what the shard holds of it; `why` where the shard says why (`NOT_MATCHED`, `NOT_ASKED`). */
export function listState(entries: Record<string, ListEntry> | null, id: string): { state: ListState; fact?: string; why?: number } {
  if (!entries) return { state: 'not-asked' };
  const e: unknown = Object.prototype.hasOwnProperty.call(entries, id) ? entries[id] : undefined;
  if (e === undefined) return { state: 'none' };
  if (!isEntry(e)) return { state: 'not-asked' }; // an entry of a shape this code does not know: never read as a fact or as none
  if (typeof e === 'string') return { state: 'taken', fact: e };
  if (e === 0) return { state: 'not-matched' };
  if (e === 1) return { state: 'not-asked' };
  if (e === 2) return { state: 'quiet' };
  return e < 20 ? { state: 'not-matched', why: e } : { state: 'not-asked', why: e };
}

/**
 * The rows a page draws, in the cards' order. A page that takes a fact draws it. A page that takes none draws a row
 * only where the card says what none reads as, and then each of the other states in its own words: not matched is
 * never the card's words for none (rule 2). A page the source holds and says nothing drawn of (2) draws no row at all.
 * `drawn`: the spots the page has (`LIST_SECTIONS`).
 */
export function listRows(s: ListShown | null, drawn: ListDrawn = LIST_SECTIONS): ListRow[] {
  if (!s) return [];
  const out: ListRow[] = [];
  for (const card of cardsShown(s.cards, s.now, drawn)) {
    const { state, fact } = listState(s.entries, card.id);
    let text: string;
    if (state === 'taken') text = fact!;
    else if (state === 'quiet' || !card.none) continue;
    else if (state === 'none') text = card.none;
    else if (state === 'not-matched') text = `not matched: ${card.credit} lists this plant under a name the site's name rule does not take, so nothing is read from it here`;
    else text = s.entries ? `not asked: the page is outside what ${card.credit} covers, or has no Kew name to be matched by` : `not asked: the page joined the index after ${card.credit} was read (${listDayWords(s.now.day)})`;
    out.push({ id: card.id, section: card.section, label: card.label, state, text, card, day: s.now.day });
  }
  return out;
}

/** The credit as markup: the source, its version, its licence and the day read. Every word escaped. */
function creditHtml(r: ListRow): string {
  const c = r.card;
  const who = c.url ? `<a href="${esc(c.url)}" rel="noopener">${esc(c.credit)}</a>` : esc(c.credit);
  return `${who}, ${esc(c.version)}, ${esc(c.licence)}; read ${esc(listDayWords(r.day))}`;
}

/**
 * A row as markup, drawn by the species page's server and put in place by the page's one `{@html}` of the section, so
 * the page's script carries no source's words and does not grow with a source (the ceiling on its first download).
 * `what`: a row of the fact list, as the list's own rows are (a div of a dt and a dd, which the list styles). `wild`: a
 * line. The credit's and the line's few styles are written on them, from the theme's own variables: the page's
 * stylesheet is scoped to markup the page draws itself, and the board for the rows will give them their classes.
 */
const CREDIT_STYLE = 'color:var(--ink3);font-size:var(--fs-sm)';
const LINE_STYLE = 'margin:6px 0 10px;font-size:var(--fs-sm);line-height:1.5;color:var(--ink2);overflow-wrap:anywhere';
export function listRowHtml(r: ListRow): string {
  const id = `ls-${esc(r.id)}`;
  if (r.section === 'what') return `<div id="${id}" class="lsrow" data-ls="${r.state}"><dt>${esc(r.label)}</dt><dd>${esc(r.text)}<span class="lscr" style="${CREDIT_STYLE}"> · ${creditHtml(r)}</span></dd></div>`;
  return `<p id="${id}" class="lsline" data-ls="${r.state}" style="${LINE_STYLE}"><b>${esc(r.label)}:</b> ${esc(r.text)}. <span class="lscr" style="color:var(--ink3)">${creditHtml(r)}</span></p>`;
}

/** What the page knows that a row needs: Kew's life form as the page draws it, and whether the page has a wild photograph. */
export interface ListPage { lifeform: string | null; wildPhoto: boolean }

/**
 * "What it grows on" as the page draws it: the section's lines, its closed line, the index's fact and its foot. Null:
 * the page has no kind, and draws no section and no row in the index. The page adds only the wild photograph at the
 * section's head.
 */
export interface ListGround { html: string; closed: string; index: string; foot: string }
/**
 * Whether a wild photograph alone opens "What it grows on". False by the coordinator's ruling of 17 December 2026 (a
 * photograph alone opens no section and no index row); the question is with the reviewer.
 */
export const GROUND_PHOTO_ALONE = false;

/**
 * What the species page draws in each of its spots: the markup for the spot's one `{@html}`, '' where the page draws
 * no element there; for "What it grows on" its four parts, or null.
 */
export interface ListSpots { what: string; wild: string; life: string; traits: string; cold: string; names: string; asked: string; ground: ListGround | null }

/**
 * Every spot of a page. This is the interface alone: `what` and `wild` are what the page draws today, and every other
 * spot is empty whatever `page`, `drawn` and `photoAlone` are. Round 297 fills them, by these names and shapes.
 */
export function listSpots(sets: ReadonlyArray<ListShown | null>, page: ListPage, drawn: ListDrawn = LIST_SECTIONS, photoAlone: boolean = GROUND_PHOTO_ALONE): ListSpots {
  void page; void photoAlone;
  const out: ListSpots = { what: '', wild: '', life: '', traits: '', cold: '', names: '', asked: '', ground: null };
  for (const s of sets) for (const r of listRows(s, drawn)) if (r.section === 'what' || r.section === 'wild') out[r.section] += listRowHtml(r);
  return out;
}

/** Round 291's call: the two spots the page draws today; '' where a spot has no row. */
export function listsHtml(sets: ReadonlyArray<ListShown | null>): { what: string; wild: string } {
  const { what, wild } = listSpots(sets, { lifeform: null, wildPhoto: false });
  return { what, wild };
}

/** /about/data's rows for the sources the served read shows: generated from the same cards the page draws by (rule 5). */
export interface ListTableRow { id: string; part: string; source: string; licence: string; licenceUrl: string | null }
export function listTable(sets: ReadonlyArray<{ cards: readonly ListCard[]; now: ListNow } | null>): ListTableRow[] {
  const out: ListTableRow[] = [];
  for (const s of sets) {
    if (!s) continue;
    for (const c of cardsShown(s.cards, s.now)) {
      out.push({ id: c.id, part: `${c.part} (on the species page, joined when the page is served: in no species file)`, source: `${c.source}, ${c.version}; read ${listDayWords(s.now.day)}`, licence: c.licence, licenceUrl: c.licenceUrl ?? null });
    }
  }
  return out;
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
