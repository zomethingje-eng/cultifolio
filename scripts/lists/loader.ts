/**
 * Round 291 (DATA-1's step 1): the list-source loader. A source is a description: its card (src/lib/dossier/list-cards.ts:
 * the file with its bytes and sha-256, the version, the licence, the label and the credit) and its reader here (the
 * columns that hold the name and the fact, and how the fact is worded). The loader does the rest, the same for every
 * source: the checksum guard, the name rule (scripts/lists/list-lib.ts, round 264's `matchName` as it stands), the
 * states, and the shards the species page's server joins when a page is served (src/lib/dossier/lists.ts).
 *
 * Nothing here asks the internet or writes into a species file: a build reads files already on disk (the hand-off's
 * part 1, point 4) and writes shards into a folder of its own, which the coordinator uploads to the bucket's s/lists/.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { cardFaults, LIST_ACCEPTED_SHIFT, LIST_BY_ACCEPTED, LIST_SETS_READ, LIST_SHARDS, NO_ENTRY, NOT_ASKED, NOT_MATCHED, NOT_SHOWN, listMarksPath, listNowPath, listShardOf, listShardPath, type ListCard, type ListEntry, type ListNow, type ListSet, type ListShard } from '../../src/lib/dossier/lists';
import { col, guard, matchRow, parseDelimited, readText, type How, type KewAll, type Places, type Row } from './list-lib';
import { words } from '../select-species-lib';
import { foodNote, UNDER } from '../../src/lib/dossier/food-note';
import { marksOf, type ListMarks, type ListsOf } from '../../src/lib/dossier/list-marks';

/** A page as the loader needs it: its key ("k" and Kew's number where Kew holds the species), and what a scope may read. */
export type PageEntry = { key: string; name?: string; family?: string; origin?: string[] };

export interface ListReader {
  /** The card's id. */
  id: string;
  /** The folder under <bulk>/data1 that holds the card's files. */
  folder: string;
  /**
   * What the source covers, where it says: a page outside it is "not asked", never "none". `strict` (round 297): the
   * source is shown only for the pages it covers, so a page outside is not asked even where the source holds a row of
   * it (EIVE's values, drawn only where Kew gives the plant as native in Europe).
   */
  scope?: { words: string; strict?: boolean; has(e: PageEntry, places: Places | undefined): boolean };
  /** The file as rows: a name, the author or IPNI number where the file gives one, and the fact as the file writes it. */
  rows(dir: string): Row[] | Promise<Row[]>;
  /**
   * The list writes no author beside its names (the owner's ruling of 17 December 2026): a bare name that fits two
   * species is taken for the page whose own accepted name it is, where the other holds it only as a synonym. A list
   * that does write an author leaves this out and keeps the strict rule.
   */
  bare?: boolean;
  /**
   * Round 348b (the reviewer's reply 60, the coordinator's ruling of 20 December 2026): the reader words a page by Kew's
   * places of it too (`ReaderPage`), so the build reads Kew's distribution file for it, and refuses to load it without.
   */
  places?: true;
  /**
   * Round 297: where the source states of a page only what the card leaves undrawn (its default class, such as
   * "free-standing"). True, or the place of the reason among the card's own (`ListAsked.quiet`; true is the first). The
   * page is stored as not shown, with that reason: held by the source, nothing drawn; never as none or not matched.
   */
  quiet?(facts: readonly string[], page?: ReaderPage): boolean | number;
  /** Round 451: the areas of Kew's the source names the plant for, and those where it calls it invasive, for the marks on a list by region (`marksOf`). */
  areas?(facts: readonly string[], page?: ReaderPage): { all: readonly string[]; invasive: readonly string[] };
  /** Round 451 (the reviewer's reply 148): the areas of Kew's the source has a list for, and those where a list names the invasive plants, from its files in `dir`. */
  lists?(dir: string): ListsOf;
  /**
   * How a page's facts are worded. A string: the row's words. Several strings: the parts of the entry, one a row or a
   * part of a row as the card's rows say ('' for a part the page has none of). Null: these facts are not worded (a code
   * the reader has no words for), and the page shows nothing. A number: the page shows nothing, for that reason
   * (`NOT_SHOWN`, src/lib/dossier/lists.ts), or from 50 up has no entry, for that reason (`NO_ENTRY`; round 435).
   */
  word(facts: readonly string[], page?: ReaderPage): string | readonly string[] | number | null;
}
/** What a reader that asks for `places` is told of the page: the level-3 areas Kew gives as native for it (none read: empty). */
export type ReaderPage = { native: ReadonlySet<string> };
const NO_NATIVE: ReadonlySet<string> = new Set();

export interface Description { card: ListCard; reader: ListReader }

/** A reader for the common shape, a delimited table with one column for the name and one for the fact. */
export function columns(o: { file: string; delimiter?: string; name: string; author?: string; ipni?: string; fact: string }): (dir: string) => Row[] {
  return (dir) => {
    const t = parseDelimited(readText(join(dir, o.file)), o.delimiter ?? ',');
    const head = t[0] ?? [];
    const iName = col(head, o.name), iFact = col(head, o.fact), iAuthor = o.author ? col(head, o.author) : -1, iIpni = o.ipni ? col(head, o.ipni) : -1;
    const rows: Row[] = [];
    for (const r of t.slice(1)) {
      const name = (r[iName] ?? '').trim(), fact = (r[iFact] ?? '').trim();
      if (!name || !fact) continue;
      rows.push({ name, fact, ...(iAuthor >= 0 && r[iAuthor]?.trim() ? { author: r[iAuthor].trim() } : {}), ...(iIpni >= 0 && r[iIpni]?.trim() ? { ipni: r[iIpni].trim() } : {}) });
    }
    return rows;
  };
}

/**
 * The descriptions a build takes for one set. With no ids: every card marked shown. With ids (a trial): those cards,
 * shown or not. It refuses, by name: an id with no card or no reader, a card that is not sound, a card of another set,
 * and the held set whole, which no list source is in (the species page reads the open set only; the Red List's shards
 * are the held set and are built by scripts/redlist-build.ts).
 */
export function describe(cards: readonly ListCard[], readers: readonly ListReader[], set: ListSet, ids: readonly string[] | null = null): Description[] {
  if (!LIST_SETS_READ.includes(set)) throw new Error(`the ${set} set is not built by the loader: no list source is held by permission, and the species page reads ${LIST_SETS_READ.join(', ')} only`);
  const seen = new Set<string>();
  for (const c of cards) { if (seen.has(c.id)) throw new Error(`two cards have the id ${c.id}`); seen.add(c.id); }
  const seenReader = new Set<string>();
  for (const r of readers) { if (seenReader.has(r.id)) throw new Error(`two readers have the id ${r.id}`); seenReader.add(r.id); if (!seen.has(r.id)) throw new Error(`the reader ${r.id} has no card`); }
  const want = ids ? ids.map((id) => { const c = cards.find((x) => x.id === id); if (!c) throw new Error(`no card has the id ${id}`); return c; }) : cards.filter((c) => c.shown);
  return want.map((card) => {
    const faults = cardFaults(card);
    if (faults.length) throw new Error(`the card ${card.id} is not sound: ${faults.join('; ')}`);
    if (card.set !== set) throw new Error(`the card ${card.id} is of the ${card.set} set, not the ${set} set: the two are never built into one`);
    const reader = readers.find((r) => r.id === card.id);
    if (!reader) throw new Error(`the card ${card.id} has no reader`);
    return { card, reader };
  });
}

export interface Loaded {
  id: string;
  /**
   * Round 323: what the entries were counted from beside the card's own files, as that file's sha-256 (the ground
   * fill's tally, for a map's card); absent for a list read from its files alone. It is part of the read's name
   * (`readId`), so a tally made again gives a read of another name.
   */
  from?: string;
  /** The pages with an entry: the words taken, or why the page is not matched, not shown or not asked (`LIST_WHY`; 0 where no reason is kept). A page with none has no entry. */
  entries: Map<string, ListEntry>;
  /** Round 451: `ListReader.areas` of each page the source holds. */
  areas?: Map<string, { all: readonly string[]; invasive: readonly string[] }>;
  /** `ListReader.lists`. */
  lists?: ListsOf;
  count: {
    rows: number; names: number; how: Record<How, number>; refused: Record<string, number>;
    taken: number; none: number; notMatched: number; notAsked: number;
    /** Pages the source holds and nothing is drawn of (round 297): `quiet` and `notWorded` together. */
    notShown: number;
    /** Among the not shown: pages whose facts the reader does not word, or holds under two names that differ. Never none. */
    notWorded: number;
    /** Among the not shown: pages of which the source states only what the card leaves undrawn. */
    quiet: number;
    /** Pages, taken or not shown, matched by their accepted name where the words are a synonym of another species (the owner's ruling of 17 December 2026). */
    byAccepted: number;
    /** Pages the source holds and is not asked of, since it is shown only for the pages it covers (a strict scope; round 297). Among the not asked. */
    heldOutside: number;
  };
  /** Each name not taken, once, and why (the build's report; "not matched, and why"). */
  refusedNames: Array<{ name: string; why: string; detail: string }>;
}

/**
 * What Kew counts a synonym as (round 446, the reviewer): "this species", or the part of it Kew files the name under ("this species'
 * variety cambogioides"). The row of the name with the source's author, or else the name's only answer.
 */
const PART: Readonly<Record<string, string>> = { Subspecies: 'subspecies', Variety: 'variety', Form: 'form' };
export function kewCountsAs(k: KewAll, name: string, author?: string): string {
  const key = (a: string) => a.replace(/[\s.]/g, '').toLowerCase();
  const rs = (k.kew.byWords.get(words(name)) ?? []).filter((r) => r.status !== 'Misapplied' && r.status !== 'Accepted');
  const own = author ? rs.filter((r) => key(r.authors) === key(author)) : [];
  const under = new Set((own.length ? own : rs).map((r) => { const a = k.kew.rows.get(r.acc); return a && PART[a.rank] ? `this species' ${PART[a.rank]} ${a.name.split(' ').at(-1)}` : 'this species'; }));
  return under.size === 1 ? [...under][0] : 'this species';
}

/** The pages scripts/species-added.txt says the second list took for a use GRIN records ("; GRIN <day>", round 438), by key. */
export const listedByGrin = (added: string): Set<string> => new Set(added.split(/\r?\n/).filter((l) => /^\d/.test(l) && /; GRIN \d{4}-\d{2}-\d{2}[;\t]/.test(l)).map((l) => `k${l.split('\t')[0]}`));

/** The state of every page for one source, from the source's rows. Pure. */
export function loadRows(d: Description, rows: readonly Row[], k: KewAll, index: readonly PageEntry[], places: ReadonlyMap<string, Places> = new Map(), listed: ReadonlySet<string> = new Set()): Loaded {
  if (d.reader.places && !places.size) throw new Error(`${d.card.id}: its rows are worded by Kew's places of each page, and none were read`);
  const byKey = new Set(index.map((e) => e.key));
  const site = { byKey };
  const how: Record<How, number> = { ipni: 0, exact: 0, author: 0, homotypic: 0, accepted: 0, listed: 0 };
  // Round 446 (the reviewer): a page the second species list took for what this source records of it (`listed`) was matched there by
  // any synonym of Kew's, and its record says so. Where the source holds it under such a name alone, its facts are read by that name,
  // which the words then give; every other page keeps the rule.
  const under = new Map<string, { names: string[]; facts: string[] }>();
  const asListed = (m: ReturnType<typeof matchRow>) => (m.key === null && m.why === 'a heterotypic synonym' && m.near.length === 1 && listed.has(m.near[0]) ? m.near[0] : null);
  const accepted = new Set<string>();
  const refused: Record<string, number> = {};
  const refusedNames: Loaded['refusedNames'] = [];
  const facts = new Map<string, string[]>();
  const near = new Map<string, number>();
  const seen = new Map<string, ReturnType<typeof matchRow>>();
  for (const r of rows) {
    const nk = `${r.ipni ?? ''}\u0000${r.name}\u0000${r.author ?? ''}`;
    let m = seen.get(nk);
    if (!m) {
      m = matchRow(k, site, r, { bare: d.reader.bare });
      seen.set(nk, m);
      if (m.key !== null) how[m.how]++;
      else if (asListed(m)) how.listed++;
      else {
        refused[m.why] = (refused[m.why] ?? 0) + 1;
        refusedNames.push({ name: `${r.name}${r.author ? ` ${r.author}` : ''}`, why: m.why, detail: m.detail });
        // The pages the name might have meant are not matched.
        const why = m.why === 'the name fits two species' ? NOT_MATCHED.twoSpecies : m.why === 'a heterotypic synonym' ? NOT_MATCHED.synonym : 0;
        for (const p of m.near) if (!near.get(p)) near.set(p, why);
      }
    }
    const page = asListed(m);
    if (page) {
      const u = under.get(page) ?? { names: [], facts: [] };
      const name = `${r.name}, which Kew counts as ${kewCountsAs(k, r.name, r.author)}`;
      if (!u.names.includes(name)) u.names.push(name);
      if (r.fact && !u.facts.includes(r.fact)) u.facts.push(r.fact);
      under.set(page, u);
    }
    if (m.key === null) continue;
    if (m.how === 'accepted') accepted.add(m.key);
    const f = facts.get(m.key) ?? [];
    if (r.fact && !f.includes(r.fact)) f.push(r.fact);
    facts.set(m.key, f);
  }
  const entries = new Map<string, ListEntry>(), areas: Loaded['areas'] = new Map();
  const count = { rows: rows.length, names: seen.size, how, refused, taken: 0, none: 0, notMatched: 0, notAsked: 0, notShown: 0, notWorded: 0, quiet: 0, byAccepted: 0, heldOutside: 0 };
  for (const e of index) {
    const own = facts.get(e.key), by = own?.length ? undefined : under.get(e.key), f = own?.length ? own : by?.facts;
    const outside = !!d.reader.scope && e.key.startsWith('k') && !d.reader.scope.has(e, places.get(e.key.slice(1)));
    // A source shown only for the pages it covers (`strict`) is not asked of another page, whatever it holds of it.
    if (outside && d.reader.scope!.strict) { entries.set(e.key, NOT_ASKED.outside); count.notAsked++; if (f?.length) count.heldOutside++; continue; }
    if (f?.length) {
      // A page any of whose rows was matched by its accepted name says so, whatever it then shows.
      const acc = accepted.has(e.key), shift = acc ? LIST_ACCEPTED_SHIFT : 0;
      if (acc) count.byAccepted++;
      const page: ReaderPage | undefined = d.reader.places ? { native: (e.key.startsWith('k') ? places.get(e.key.slice(1))?.native : undefined) ?? NO_NATIVE } : undefined;
      const named = d.reader.areas?.(f, page);
      if (named?.all.length) areas.set(e.key, named);
      const q = d.reader.quiet?.(f, page);
      if (q !== undefined && q !== false) { entries.set(e.key, NOT_SHOWN.own + (q === true ? 0 : q) + shift); count.quiet++; count.notShown++; continue; }
      const words = d.reader.word(f, page);
      // The source holds the name below the species alone: no entry of the species, with why. The words taken from no accepted name, so none is counted.
      if (typeof words === 'number' && words >= NO_ENTRY.noUnit) { if (acc) count.byAccepted--; entries.set(e.key, words); count.none++; continue; }
      const said = typeof words === 'string' ? words : Array.isArray(words) ? words.join('\n') : '';
      const entry = said && by ? `${UNDER}${by.names.join(', and ')}: ${said}` : said;
      if (entry.replace(/\n/g, '')) { entries.set(e.key, (acc ? LIST_BY_ACCEPTED : '') + entry); count.taken++; }
      else { entries.set(e.key, (typeof words === 'number' ? words : NOT_SHOWN.notWorded) + shift); count.notWorded++; count.notShown++; }
      continue;
    }
    if (near.has(e.key)) { entries.set(e.key, near.get(e.key)!); count.notMatched++; continue; }
    if (!e.key.startsWith('k')) { entries.set(e.key, NOT_ASKED.noKewName); count.notAsked++; continue; }
    if (outside) { entries.set(e.key, NOT_ASKED.outside); count.notAsked++; continue; }
    count.none++;
  }
  return { id: d.card.id, entries, count, refusedNames, ...(d.reader.areas ? { areas } : {}) };
}

/** One source, from its folder: the checksum guard first, and nothing read from a file that is not the one described. */
export async function loadSource(d: Description, bulk: string, k: KewAll, index: readonly PageEntry[], places: ReadonlyMap<string, Places> = new Map(), listed: ReadonlySet<string> = new Set()): Promise<Loaded> {
  const dir = join(bulk, 'data1', d.reader.folder);
  const g = await guard(dir, d.card);
  if (!g.ok) throw new Error(`${d.card.id}: the files are not the ones the card describes, so nothing is read from them:\n  ${g.lines.join('\n  ')}`);
  const l = loadRows(d, await d.reader.rows(dir), k, index, places, listed);
  return d.reader.lists ? { ...l, lists: d.reader.lists(dir) } : l;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * A build's name: the day and eight letters of a hash of what it read (each source's id, version and files' sha-256), so
 * two builds of other files never share a folder.
 *
 * Round 323: and of what else a source's entries were counted from (`from`, one for each description, in their order;
 * `Loaded.from`). A map's card names the map's files, and its entries come from the ground fill's tally: two tallies
 * made on one day from the same maps had one name, and an isolate keeps a shard it has read under its read's name for
 * as long as it lives (`listReader`), so a mended read uploaded under the old name would be served mixed with the old.
 * The day stays the day the read was made, which the page prints.
 *
 * Round 323, later: and of what is written (`written`, `pagesHash` of the shards' pages; `buildSet` always gives it).
 * The files and the tally do not say everything an entry comes from: the code that words an entry or gives it a code,
 * the index and Kew's names change entries too, and a build after such a change had the old name with other shards
 * (seen on 18 December: the ultramafic map's "no entry" was given two codes and the read kept its name, 2,196,438 B
 * of shards before and 2,427,598 B after). With it, two builds of one day share a name only when every page of every
 * shard is the same, whatever changed. No read had been uploaded when this was added, so no served name changed.
 */
export function readId(day: string, ds: readonly Description[], from: ReadonlyArray<string | undefined> = [], written?: string): string {
  const h = createHash('sha256');
  ds.forEach((d, i) => {
    h.update(`${d.card.id}\n${d.card.version}\n${d.card.files.map((f) => f.sha256).join(',')}\n`);
    if (from[i]) h.update(`from ${from[i]}\n`);
  });
  if (written) h.update(`written ${written}\n`);
  return `${day}-${h.digest('hex').slice(0, 8)}`;
}

/**
 * A sha-256 of what a set's shards hold: each shard's letters and its pages as they are written (`writeSet` writes
 * the same JSON), in the shards' order. The read's own name is not in it, since the name is made from it.
 */
export function pagesHash(shards: ReadonlyMap<string, { pages: ListShard['pages'] }>): string {
  const h = createHash('sha256');
  for (const [s, shard] of shards) h.update(`${s}\n${JSON.stringify(shard.pages)}\n`);
  return h.digest('hex');
}

export interface Built { now: ListNow; shards: Map<string, ListShard>; marks: ListMarks }

/**
 * The shards of one set: every page of the index is in its shard, with an entry for each source it has one of, so a
 * page with no entry reads "none" and a page that is not there (it joined the index later) reads "not asked".
 */
export function buildSet(set: ListSet, day: string, ds: readonly Description[], loaded: readonly Loaded[], index: readonly PageEntry[], shards = LIST_SHARDS): Built {
  if (!DAY.test(day)) throw new Error(`the day read is not a day: ${day}`);
  if (ds.length !== loaded.length || ds.some((d, i) => d.card.id !== loaded[i].id)) throw new Error('the descriptions and what was loaded from them are not the same list');
  for (const d of ds) if (d.card.set !== set) throw new Error(`the card ${d.card.id} is of the ${d.card.set} set, not the ${set} set`);
  const pages = new Map<string, { pages: ListShard['pages'] }>();
  for (let i = 0; i < shards; i++) pages.set(i.toString(16).padStart(2, '0'), { pages: {} });
  for (const e of index) {
    const page: Record<string, ListEntry> = {};
    for (const l of loaded) { const x = l.entries.get(e.key); if (x !== undefined) page[l.id] = x; }
    pages.get(listShardOf(e.key, shards))!.pages[e.key] = page;
  }
  // Round 451: what a list of many plants says beside one, from the same entries its page draws: a file of the read's own.
  const cards = ds.map((d) => d.card), nowOf = (r: string): ListNow => ({ v: 1, set, read: r, day, shards, sources: [] });
  const food: string[] = [];
  for (const p of pages.values()) for (const [key, entries] of Object.entries(p.pages)) if (foodNote(true, [{ cards, now: nowOf(''), entries }])) food.push(key);
  const by = loaded.find((l) => l.areas), marks = marksOf(food, by?.areas ?? new Map(), by?.lists), marked = createHash('sha256').update(JSON.stringify(marks)).digest('hex').slice(0, 8);
  // The name last: it takes in what the shards hold (`readId`), and the marks.
  const read = readId(day, ds, loaded.map((l) => l.from), `${pagesHash(pages)}\nmarks ${marked}`);
  const out = new Map<string, ListShard>();
  for (const [s, p] of pages) out.set(s, { v: 1, set, read, pages: p.pages });
  // Round 326 (the reviewer's replies 48 and 49): each source's count of pages not asked for want of their records in
  // the download read (code 24), for /about/data's sentence; none written where there are none.
  const notIn = (l: Loaded) => index.reduce((n, e) => n + (l.entries.get(e.key) === NOT_ASKED.notDerived ? 1 : 0), 0);
  const sources = ds.map((d, i) => { const n = notIn(loaded[i]); return { id: d.card.id, version: d.card.version, ...(n ? { notInDownload: n } : {}) }; });
  return { now: { v: 1, set, read, day, shards, sources, marks: marked }, shards: out, marks };
}

/**
 * Writes a set under <out>/s/lists/: the shards first and now.json last, so a read is named only once it is whole.
 *
 * Round 323: a read is never written over. Where <out> already holds a folder of this read's name it stops and writes
 * nothing: what an isolate has read under a name it keeps. Since the name takes in what is written (`readId`), a
 * folder of this name holds these shards already, unless it was left half written or changed by hand; a build with
 * other entries has another name and goes beside it.
 */
export function writeSet(out: string, b: Built): { files: number; bytes: number; largest: number } {
  const folder = dirname(join(out, listShardPath(b.now.set, b.now.read, '00')));
  if (existsSync(folder)) throw new Error(`${folder} is already there: a read is never written over (an isolate keeps the shards it has read under a read's name). Build into an empty folder`);
  let bytes = 0, largest = 0;
  for (const [s, shard] of b.shards) {
    const p = join(out, listShardPath(b.now.set, b.now.read, s));
    mkdirSync(dirname(p), { recursive: true });
    const text = JSON.stringify(shard) + '\n';
    writeFileSync(p, text);
    bytes += Buffer.byteLength(text); largest = Math.max(largest, Buffer.byteLength(text));
  }
  writeFileSync(join(out, listMarksPath(b.now.set, b.now.read)), JSON.stringify(b.marks) + '\n'); // round 451
  writeFileSync(join(out, listNowPath(b.now.set)), JSON.stringify(b.now) + '\n');
  return { files: b.shards.size + 1, bytes, largest };
}
