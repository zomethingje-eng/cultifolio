/**
 * "Update the plants I have" from a corrected sheet (round 399). A sheet run again leaves out the lines whose plants are
 * here; this reads those lines against their plants and offers what differs, field by field, before anything is written.
 *
 * What it holds to:
 * - a line is matched to a plant by the grower's own collection number and nothing else, one line and one held plant a
 *   number; a number on two lines or on two plants updates nothing, and is said;
 * - a line that names another plant updates nothing: the same accepted name is needed, and where the name says no more
 *   than a genus, the same cultivar or parents too, since every "Echeveria" of a collection has that name;
 * - a blank cell clears nothing unless the grower ticks it, and a cell that was not read changes nothing;
 * - what the grower changed here since the import stays unless they tick the sheet's value (round 403);
 * - the number, the name, the status, the log, the photographs and the papers are never written;
 * - the fields an accession's plants share go to all of them, as the plant's own Edit sends them (`SHARED_FIELDS`);
 * - every plant's fields go in one commit. A plant changed since the review drew it is left out, and said.
 */
import { collection, vault } from '$lib/db/open';
import { PAGE_IN_DEMO } from '$lib/db/demo';
import { LAST_UPDATE_META } from '$lib/db/seal';
import { BLANK_UPDATE, LAST_UPDATE, UNDO_MS, endUpdate, type ImportMark, type TakenBack, type UpdateMark } from './undo';
import { FILL_WORDS, type FillField } from './fill';
import { laterOf, type LaterLine, type Line } from './finish';
import { accNo, kindOf, PROV_LABEL, type Accession, type Provenance } from '$lib/db/types';
import { parseName, speciesOf, tidyName, withoutSign, QUOTES } from '$core/names';
import { SHARED_FIELDS, exChainOf, exChainText, identityOf, isItemLetter, itf2Problem, PROV_TYPE_LABEL, PROP_HISTORY_LABEL, ID_LEVEL_LABEL, DEACC_LABEL, type DeaccReason, type IdentFields, type IdLevel, type PropHistory, type ProvType } from '$core/identity';
import { OWN_KEYS, type OwnField } from '$core/own-fields';
import { checkKey, type NameCheck } from './check';
import { current, lineStamp, oneAtATime, parentsForNotes } from './commit';
import { changedHere, fromSheet } from './sheet-set';
import { numberKey, placesToMake, resolvePlace, splitPath, useSpecies, type ImportRow, type PlaceNode } from './plan';
import { priceKey } from './rows';

/** One field of one plant, as the page says it: what it holds and what the sheet gives. */
export interface FieldChange { field: string; label: string; from: string; to: string }
export interface PlantUpdate {
  id: string;
  no: string;
  name: string;
  /** The sheet's line, or null for a plant that only takes what its accession shares. */
  line: number | null;
  /** The number of the plant whose line it takes them from. */
  via?: string;
  /** The plant holding its accession's number: the plants of one accession are written, left out and undone together. */
  group: string;
  fields: Record<string, unknown>;
  /** What those fields hold now, as the review showed them. */
  was: Record<string, unknown>;
  /** A space by its path, not here yet: made as the update is written. */
  place?: string;
  changes: FieldChange[];
  /** What the line gives that is not applied, and why. */
  notes: string[];
}
/**
 * What the review offers and does not do until it is ticked (round 403; the second outside reviews of 25 December 2026):
 * a value the grower changed here since the import, or one the plant holds where the sheet's cell is blank. `key` is the
 * tick's: fields that go together ("latitude", "longitude") have one.
 */
export interface Choice { key: string; id: string; no: string; name: string; line: number; changes: FieldChange[] }
/** Lines that update nothing, and why. `adding`: they are in the review as new plants. */
export interface LeftLine { lines: number[]; no: string; why: string; adding?: boolean }
/** `whose`: a line with the number of one plant or more here, by its key: a plant the grower has, or another plant's number. */
/** A plant whose line gives a later watering or repotting than it holds (round 430): offered with a tick, and written by the import. */
export interface LaterPlant { id: string; no: string; name: string; r: ImportRow; lines: LaterLine[] }
export interface UpdatePlan { changed: PlantUpdate[]; same: number; later: LaterPlant[]; /** Numbers of plants whose sheet line's day the grower put right here, so the sheet's is said and not offered. */ corrected: string[]; left: LeftLine[]; makes: string[][]; whose: Map<string, 'mine' | 'other'>; /** Changed here since the import, so kept. */ kept: Choice[]; /** Filled at the import, blank in the sheet. */ blanks: Choice[] }

export interface UpdateCtx {
  /** The plants held: removed ones left out. */
  plants: Accession[];
  /** The numbers of plants removed here. */
  removed?: string[];
  checks: Map<string, NameCheck>;
  places: PlaceNode[];
  /** Whether a space not here yet is made (the review's own ticks). */
  makes: (path: string) => boolean;
  placeName: (id: string) => string;
  own: OwnField[];
  today: string;
  /** The lines the grower is adding as new plants, by key. */
  adding?: ReadonlySet<string>;
  /** Whether the grower changed a field here since the import (`changedHere` in ./sheet-set). */
  changedHere?: (a: Accession, field: string) => boolean;
  /** Whether a field's column is in the sheet and its cell on this line is empty. */
  blankCell?: (r: ImportRow, field: string) => boolean;
  /** The plant held that an import key made, for a line with no number. */
  byKey?: (key: string) => Accession | undefined;
  /** The waterings and repottings of plants here (`collection.linesOf`), for the sheet's later ones. */
  lines?: (ids: ReadonlySet<string>) => ReadonlyMap<string, readonly Line[]>;
  /** The choices ticked, by `Choice.key`. */
  take?: ReadonlySet<string>;
}

const LABEL: Record<string, string> = {
  cultivar: 'Cultivar', nameKind: 'Kind', fieldNumber: 'Field number', provenance: 'Provenance', acquired: 'Acquired', sourceFrom: 'Source', sourceRef: 'Lot', sourceForm: 'Form', price: 'Price', notes: 'Notes',
  parentage: 'Parentage', nameAsReceived: 'Name as received', medPot: 'Pot', locationId: 'Space', provType: 'Provenance type', propHistory: 'Propagation history', collector: 'Collector', collected: 'Collected', locality: 'Locality',
  collLat: 'Latitude', collLon: 'Longitude', collAltM: 'Altitude (m)', deacc: 'No longer held', deaccOn: 'No longer held since', deaccNote: 'Note on that', idLevel: 'Verification level', idBy: 'Identified by', idOn: 'Identified on', idAgainst: 'Checked against', exChain: 'Earlier holders', clone: 'Clone', motherAcc: 'Taken from', motherHow: 'Taken as'
};
/** The identity fields a sheet may correct. Not its earlier names, which the app keeps itself, nor why a plant is no longer held, which is its status. */
const IDENT = ['provType', 'propHistory', 'collector', 'collected', 'locality', 'collLat', 'collLon', 'collAltM', 'idLevel', 'idBy', 'idOn', 'idAgainst', 'exChain', 'clone'] as const;

/** Fields that say one thing together: left as they are, or taken from the sheet, together. */
const UNITS: readonly (readonly string[])[] = [['provenance', 'provType', 'propHistory'], ['cultivar', 'nameKind'], ['motherAcc', 'motherHow'], ['collLat', 'collLon'], ['deacc', 'deaccOn', 'deaccNote']];
const unitOf = (f: string): string => UNITS.find((u) => u.includes(f))?.[0] ?? f;
/** The fields an import can have filled where a cell is blank: the ones an import before 24 December 2026 copied from another line (round 392). */
const COPIED: readonly string[] = ['medPot', ...IDENT, 'deacc', 'deaccOn', 'deaccNote', ...OWN_KEYS];

const blank = (v: unknown): boolean => v == null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length);
const flat = (s: string) => s.replace(/\s+/g, ' ').trim();
const fold = (s: string | null | undefined) => flat(tidyName(s ?? '').replace(new RegExp(`[${QUOTES}]`, 'g'), '').replace(/\bcv\.?\s+/i, '')).toLowerCase();
/** The two hold the same thing: the same text but for its spaces, the same number, the same list. */
const alike = (field: string, a: unknown, b: unknown): boolean => {
  if (blank(a) && blank(b)) return true;
  if (blank(a) || blank(b)) return false;
  if (field === 'exChain') return JSON.stringify(exChainOf(a)) === JSON.stringify(exChainOf(b));
  if (typeof a === 'number' || typeof b === 'number') return Number(a) === Number(b);
  const x = flat(String(a)), y = flat(String(b));
  if (x === y) return true;
  if (field !== 'price') return false;
  // "12.50" saved again by a spreadsheet is "12.5"; and an amount that has lost its currency corrects nothing.
  const p = priceKey(x), q = priceKey(y);
  return p === q || p.startsWith(`${q} `);
};

/* ---------------------------------------------------------------- the name ---------------------------------------------------------------- */

const plain = (n: string) => withoutSign(parseName(n).scientific).toLowerCase();
/** The line's name as the plant's own is compared: as it stands, and as the reference has it when the line gives an older name. */
function lineNames(r: ImportRow, c: NameCheck | undefined): string[] {
  const out = [plain(r.name)];
  if (c?.s === 'near' && c.why === 'older name') out.push(plain(useSpecies(r.name, c.suggestion)));
  return out;
}
/** The plant's name, and the reference's name for it when it was filed under an older one (`olderOf`, a species' name). */
function plantNames(a: Accession): string[] {
  const out = [plain(a.taxonName)];
  if (a.olderOf && speciesOf(a.taxonName) === a.taxonName) out.push(plain(a.olderOf));
  return out;
}
const said = (name: string, cultivar: string | null | undefined, parents?: string | null) => `${name}${cultivar ? ` '${cultivar}'` : ''}${parents ? ` (${parents})` : ''}`;
/** Why the line is not this plant's by its name, or null when it is. */
function otherPlant(r: ImportRow, a: Accession, checks: Map<string, NameCheck>): string | null {
  const p = parseName(r.name), q = parseName(a.taxonName);
  const c = checks.get(checkKey(r.name));
  const cv = r.cultivar ?? p.cultivar ?? null, parents = r.parentage ?? p.parentage ?? null;
  const names = lineNames(r, c), here = plantNames(a);
  const sameSpecies = tidyName(r.name) === a.taxonName || names.some((n) => here.includes(n));
  const wrong = `names another plant: the sheet says ${said(p.scientific, cv)}, your plant is ${said(a.taxonName, a.cultivar)}`;
  if (!sameSpecies) return c?.s === 'unchecked' ? `the sheet says ${p.scientific}, your plant is ${a.taxonName}, and the reference did not answer whether they are one species` : wrong;
  if (cv && a.cultivar && fold(cv) !== fold(a.cultivar)) return wrong;
  if (!q.epithet && !q.qualifier) {
    // A genus alone is the name of every such plant: the cultivar, or the parents, must be the same too.
    if (fold(cv) !== fold(a.cultivar)) return wrong;
    if (!cv && fold(parents) !== fold(a.parentage)) return `names another plant: the sheet says ${said(p.scientific, null, parents)}, your plant is ${said(a.taxonName, null, a.parentage)}`;
  }
  return null;
}

/* ---------------------------------------------------------------- the notes ---------------------------------------------------------------- */

const linesOf = (s: string | null | undefined) => (s ?? '').replace(/\r\n?/g, '\n').split('\n');
/** The label of a line such as "Locality: Totoral", as the import writes a column no field takes; null for a sentence. */
function labelOf(line: string): string | null {
  if (/^Bought with .+ whose record holds the price\.$/.test(line)) return line;
  const m = /^([^\s:.,;][^:.,;]{0,39}): \S/.exec(line);
  return m && m[1].split(' ').length <= 5 ? m[1].toLowerCase() : null;
}
/**
 * The plant's notes with the sheet's in them. The notes cell takes the place of the notes' own text. A line with a label
 * stays unless the sheet gives another for that label: the import wrote it, or the app did ("Taken from: 0012"), from a
 * column that may be blank now or gone. With no notes cell the text stays, and only the labelled lines are put right.
 */
export function mergeNotes(held: string | null | undefined, cell: string | null | undefined, extras: string[]): string | null {
  const old = held ?? '';
  const key = (ls: string[]) => ls.map(flat).filter(Boolean).sort().join('\n');
  let out = linesOf(old);
  if (cell?.trim()) {
    const mine = linesOf(cell.replace(/\s+$/, ''));
    const labels = new Set(mine.map(labelOf).filter(Boolean));
    const stays = (l: string) => { const k = labelOf(l); return !!k && !labels.has(k); };
    if (key(mine) !== key(out.filter((l) => !stays(l)))) out = [...mine, ...out.filter(stays)];
  }
  for (const x of extras) {
    if (`\n${out.map((l) => l.trim()).join('\n')}\n`.includes(`\n${linesOf(x).map((l) => l.trim()).join('\n')}\n`)) continue;
    const k = labelOf(x);
    const i = k && !x.includes('\n') ? out.findIndex((l) => labelOf(l) === k) : -1;
    if (i >= 0) out[i] = x; else if (out.length === 1 && !out[0]) out = [x]; else out.push(x);
  }
  return key(out) === key(linesOf(old)) ? (held ?? null) : out.join('\n');
}

/* ---------------------------------------------------------------- the plan ---------------------------------------------------------------- */

const groupOf = (a: Accession): string => (a.itemOf && isItemLetter(a.item) ? a.itemOf : a.id);
const SHARED = new Set<string>(SHARED_FIELDS);

/** The plants held under each number, its leading zeros and its case set aside, as "already imported" reads a number. */
function byNumber(plants: Accession[]): Map<string, Accession[]> {
  const out = new Map<string, Accession[]>();
  for (const a of plants) { const k = numberKey(accNo(a)); (out.get(k) ?? out.set(k, []).get(k)!).push(a); }
  return out;
}

/** The names the reference must be asked about: those of lines whose number a plant here has under another name. */
export function namesToAsk(rows: ImportRow[], plants: Accession[]): string[] {
  const held = byNumber(plants);
  const out = new Set<string>();
  for (const r of rows) {
    const a = r.number?.trim() ? held.get(numberKey(r.number)) : undefined;
    if (a?.length === 1 && !plantNames(a[0]).includes(plain(r.name))) out.add(r.name);
  }
  return [...out];
}

/** Whose number the line gives (round 402; the reviewer's reply 105). Undefined where the plant was removed, or the reference has not said whether two names are one species. */
function whoseLine(r: ImportRow, here: Accession[], ctx: UpdateCtx): 'mine' | 'other' | undefined {
  if (!here.length) return undefined;
  const byId = r.recordId ? ctx.plants.find((x) => x.id === r.recordId) : undefined;
  const mine = here.filter((a) => otherPlant(r, a, ctx.checks) === null);
  if (mine.length) return byId && !here.some((a) => a.id === byId.id) ? 'other' : 'mine';
  if (here.every((a) => plantNames(a).includes(plain(r.name)))) return 'other'; // one species, another cultivar or cross
  const c = ctx.checks.get(checkKey(r.name));
  return !c || c.s === 'unchecked' ? undefined : 'other';
}

/**
 * What the review says of the lines left out because a plant here holds their number, where the box under it says what
 * differs (round 402; Design's reply 21, the reviewer's reply 105). A line is for a plant, not one itself; a number another
 * plant holds is said apart; `rest` are the lines neither is known of, or that are being added, which the page says as before.
 */
export function alreadySaid<R extends { key: string; line: number; drop?: boolean }>(rows: readonly R[], u: UpdatePlan): { words: string[]; rest: R[] } {
  const by = (w: 'mine' | 'other') => rows.filter((r) => r.drop && u.whose.get(r.key) === w);
  const mine = by('mine'), other = by('other'), words: string[] = [];
  if (mine.length) {
    const one = mine.length === 1, refused = u.left.some((x) => !x.adding && x.lines.some((l) => mine.some((r) => r.line === l)));
    const differs = u.changed.length || u.kept.length || u.blanks.length || u.later.length;
    words.push(`${one ? 'One line is for a plant' : `${mine.length} lines are for plants`} you already have, so ${one ? 'it is' : 'they are'} not added again. ${differs ? 'What differs is below.' : refused ? 'The box says why nothing is updated.' : 'Nothing the sheet gives differs.'}`);
  }
  if (other.length) words.push(other.length === 1 ? 'One line gives a number that another plant here holds, so it is not added. The box says which.' : `${other.length} lines give numbers that other plants here hold, so they are not added. The box says which.`);
  return { words, rest: rows.filter((r) => !mine.includes(r) && !other.includes(r)) };
}

/** What the sheet would change on the plants here. Nothing is written. */
export function planUpdate(rows: ImportRow[], ctx: UpdateCtx): UpdatePlan {
  const held = byNumber(ctx.plants);
  const gone = new Set((ctx.removed ?? []).map(numberKey));
  const lines = new Map<string, ImportRow[]>();
  for (const r of rows) if (r.number?.trim()) { const k = numberKey(r.number); (lines.get(k) ?? lines.set(k, []).get(k)!).push(r); }
  const left: LeftLine[] = [];
  const whose: UpdatePlan['whose'] = new Map();
  /** Each plant matched, with what its line gives and where that differs. */
  const matched: Array<{ r: ImportRow; a: Accession; gives: Record<string, unknown>; u: PlantUpdate; asks: number }> = [];
  const kept: Choice[] = [], blanks: Choice[] = [];
  for (const [k, rs] of lines) {
    const here = held.get(k) ?? [];
    const no = rs[0].number!.trim();
    const adding = rs.every((r) => ctx.adding?.has(r.key));
    const leave = (why: string) => left.push({ lines: rs.map((r) => r.line), no, why, ...(adding ? { adding } : {}) });
    for (const r of rs) { const w = whoseLine(r, here, ctx); if (w) whose.set(r.key, w); }
    if (!here.length) { if (gone.has(k) && !adding) leave('that plant was removed here'); continue; }
    if (here.length > 1) { leave(`${here.length} plants here have that number, so it does not say which`); continue; }
    if (rs.length > 1) { leave('the sheet gives that number more than once, so it does not say which line is right'); continue; }
    const r = rs[0], a = here[0];
    const other = otherPlant(r, a, ctx.checks);
    if (other) { leave(other); continue; }
    const byId = r.recordId ? ctx.plants.find((x) => x.id === r.recordId) : undefined;
    if (byId && byId.id !== a.id) { leave(`names another plant: its id column is that of ${accNo(byId)}`); continue; }
    if (adding) { leave('you are adding it as a new plant'); continue; }
    const one = lineUpdate(r, a, ctx, held);
    kept.push(...one.kept);
    const empty = blanksOf(r, a, one.u, ctx);
    blanks.push(...empty);
    matched.push({ r, a, gives: one.gives, u: one.u, asks: one.kept.length + empty.length });
  }
  // A line with no number is a plant's by the key its import gave it: the line is the one that made the plant, so only what
  // the plant holds where the line is blank is said.
  if (ctx.byKey) for (const r of rows) {
    if (r.number?.trim() && held.has(numberKey(r.number))) continue;
    for (const k of [...(r.importKeys ?? []), ...(r.matchedKeys ?? [])]) {
      const a = ctx.byKey(k);
      if (!a || matched.some((m) => m.a.id === a.id)) continue;
      const u = updateOf(r, a);
      const empty = blanksOf(r, a, u, ctx);
      if (!empty.length) continue;
      blanks.push(...empty);
      matched.push({ r, a, gives: {}, u, asks: empty.length });
    }
  }
  // A later watering or repotting (round 430): of the plants matched by number, and of every plant a line's own import keys made.
  const later: LaterPlant[] = [], corrected: string[] = [], dated = new Set<string>();
  if (ctx.lines) {
    const by = new Map<string, { a: Accession; rs: Set<ImportRow> }>();
    const take = (r: ImportRow, a: Accession | undefined) => { if (a && a.status === 'growing' && (r.watered || r.repotted)) (by.get(a.id) ?? by.set(a.id, { a, rs: new Set() }).get(a.id)!).rs.add(r); };
    for (const m of matched) take(m.r, m.a);
    if (ctx.byKey) for (const r of rows) if (!ctx.adding?.has(r.key)) for (const k of [...(r.importKeys ?? []), ...(r.matchedKeys ?? [])]) take(r, ctx.byKey(k));
    const has = by.size ? ctx.lines(new Set(by.keys())) : new Map<string, readonly Line[]>();
    for (const { a, rs } of by.values()) {
      const got = [...rs].map((r) => ({ r, ...laterOf(r, a, has.get(a.id) ?? []) }));
      if (got.some((x) => x.corrected)) corrected.push(accNo(a));
      const best = got.filter((x) => x.lines.length);
      if (best.length) later.push({ id: a.id, no: accNo(a), name: said(a.taxonName, a.cultivar), r: best[0].r, lines: best[0].lines });
      if (best.length || got.some((x) => x.corrected)) dated.add(a.id);
    }
  }
  // The plants of one accession share where they came from: lines that disagree on it update none of them.
  const groups = new Map<string, typeof matched>();
  for (const m of matched) (groups.get(m.u.group) ?? groups.set(m.u.group, []).get(m.u.group)!).push(m);
  const members = new Map<string, Accession[]>();
  for (const a of ctx.plants) { const g = groupOf(a); if (groups.has(g)) (members.get(g) ?? members.set(g, []).get(g)!).push(a); }
  const changed: PlantUpdate[] = [];
  let same = 0;
  for (const [g, ms] of groups) {
    const plants = members.get(g)!;
    if (plants.length > 1) {
      const clash = [...SHARED].find((f) => { const vs = ms.filter((m) => f in m.gives).map((m) => m.gives[f]); return vs.some((v) => !alike(f, v, vs[0])); });
      if (clash) { left.push({ lines: ms.map((m) => m.r.line), no: ms.map((m) => m.u.no).join(', '), why: `they are plants of one accession, which share their ${(LABEL[clash] ?? clash).toLowerCase()}, and the lines give different ones` }); continue; }
      const shared: Record<string, unknown> = {};
      for (const m of ms) for (const f of Object.keys(m.u.fields)) if (SHARED.has(f)) shared[f] = m.u.fields[f];
      for (const a of plants) {
        const own = ms.find((m) => m.a.id === a.id)?.u;
        const fields = Object.entries(shared).filter(([f, v]) => !(own && f in own.fields) && !alike(f, (a as unknown as Record<string, unknown>)[f], v));
        if (!fields.length) continue;
        const u = own ?? { id: a.id, no: accNo(a), name: said(a.taxonName, a.cultivar), line: null, via: ms.find((m) => fields.some(([f]) => f in m.u.fields))!.u.no, group: g, fields: {}, was: {}, changes: [], notes: [] };
        for (const [f, v] of fields) put(u, a, f, v, ctx);
        if (!own) changed.push(u);
      }
    }
    for (const m of ms) {
      if (m.u.changes.length) changed.push(m.u);
      else if (m.u.notes.length) left.push({ lines: [m.r.line], no: m.u.no, why: m.u.notes.join('; ') });
      else if (!m.asks && !dated.has(m.a.id)) same++;
    }
  }
  changed.sort((x, y) => (x.line ?? Infinity) - (y.line ?? Infinity) || 0);
  left.sort((x, y) => x.lines[0] - y.lines[0]);
  return { changed, same, later, corrected, left, whose, kept, blanks, makes: placesToMake([...new Set(changed.map((u) => u.place).filter((p): p is string => !!p))], ctx.places) };
}

/** A field written on a plant's update: its value now, and the two as the page says them. */
function put(u: PlantUpdate, a: Accession, field: string, v: unknown, ctx: UpdateCtx): void {
  u.fields[field] = v;
  u.was[field] = (a as unknown as Record<string, unknown>)[field] ?? null;
  u.changes.push(asSaid(a, field, v, ctx));
}
/** What a field holds and what it would, as the page says them. */
function asSaid(a: Accession, field: string, v: unknown, ctx: UpdateCtx): FieldChange {
  const have = (a as unknown as Record<string, unknown>)[field];
  const words = (x: unknown): string => {
    if (blank(x) || (field === 'provenance' && x === 'unknown')) return 'blank';
    if (field === 'exChain') return exChainText(exChainOf(x));
    if (field === 'provenance') return PROV_LABEL[x as Provenance] ?? String(x);
    if (field === 'provType') return PROV_TYPE_LABEL[x as ProvType] ?? String(x);
    if (field === 'propHistory') return PROP_HISTORY_LABEL[x as PropHistory] ?? String(x);
    if (field === 'idLevel') return ID_LEVEL_LABEL[x as IdLevel] ?? String(x);
    if (field === 'deacc') return DEACC_LABEL[x as DeaccReason] ?? String(x);
    if (field === 'locationId') return ctx.placeName(String(x));
    if (field === 'motherAcc') { const m = ctx.plants.find((p) => p.id === x); return m ? accNo(m) : String(x); }
    return String(x);
  };
  return { field, label: ctx.own.find((o) => o.key === field)?.name ?? LABEL[field] ?? field, from: words(have), to: words(v) };
}
const updateOf = (r: ImportRow, a: Accession): PlantUpdate => ({ id: a.id, no: accNo(a), name: said(a.taxonName, a.cultivar), line: r.line, group: groupOf(a), fields: {}, was: {}, changes: [], notes: [] });

/**
 * What the plant holds where the sheet's cell is blank, and the import put there: the sheet it came from held it then, or
 * an import before 24 December 2026 copied it from another line (round 392). Ticked, it is cleared with the rest.
 */
function blanksOf(r: ImportRow, a: Accession, u: PlantUpdate, ctx: UpdateCtx): Choice[] {
  if (!ctx.blankCell || !(a.importKey || r.recordId)) return [];
  const have = a as unknown as Record<string, unknown>;
  const out = new Map<string, Choice>();
  for (const f of COPIED) {
    if (blank(have[f]) || !ctx.blankCell(r, f) || (f === 'deaccNote' && r.ident?.deaccNote) || (!r.recordId && ctx.changedHere?.(a, f))) continue;
    const key = `blank|${a.id}|${unitOf(f)}`;
    (out.get(key) ?? out.set(key, { key, id: a.id, no: u.no, name: u.name, line: r.line, changes: [] }).get(key)!).changes.push(asSaid(a, f, null, ctx));
    if (ctx.take?.has(key)) put(u, a, f, null, ctx);
  }
  return [...out.values()];
}

function lineUpdate(r: ImportRow, a: Accession, ctx: UpdateCtx, held: Map<string, Accession[]>): { gives: Record<string, unknown>; u: PlantUpdate; kept: Choice[] } {
  const u = updateOf(r, a);
  const have = a as unknown as Record<string, unknown>;
  const gives: Record<string, unknown> = {};
  const give = (f: string, v: unknown) => { if (!blank(v)) gives[f] = v; };
  const hybrid = kindOf(a) === 'hybrid';
  // A cultivar is filled where the plant has none, with the kind it makes it; one that differs is another plant (above).
  const cv = r.cultivar ?? parseName(r.name).cultivar ?? null;
  if (cv && blank(a.cultivar)) { give('cultivar', cv.trim()); if (kindOf(a) === 'species') give('nameKind', 'cultivar'); }
  give('fieldNumber', r.fieldNumber);
  if (r.provenance !== 'unknown') give('provenance', r.provenance); // "unknown" states nothing, so it clears nothing
  give('acquired', r.acquired);
  give('sourceFrom', r.source);
  give('sourceRef', r.lot);
  give('sourceForm', r.form);
  give('price', r.price);
  give('nameAsReceived', r.nameAsReceived);
  give('medPot', r.pot);
  if (hybrid) give('parentage', r.parentage);
  const ident = (r.ident ?? {}) as IdentFields;
  // ITF2's two codes as the app reads them from the plant's provenance where none is stored: its own sheet writes them so,
  // and read back they state nothing new.
  const reads = identityOf(have);
  for (const f of IDENT) if (!((f === 'provType' || f === 'propHistory') && blank(have[f]) && reads[f] === ident[f])) give(f, ident[f]);
  for (const f of ['collected', 'idOn'] as const) if (typeof gives[f] === 'string' && (gives[f] as string) > ctx.today.slice(0, (gives[f] as string).length)) { u.notes.push(`${LABEL[f].toLowerCase()} ${gives[f]} is in the future, so it is not changed`); delete gives[f]; }
  // ITF2's two codes and the provenance go together, as the plant's Edit holds them.
  const after = (f: string) => (f in gives ? gives[f] : have[f]) ?? null;
  if (['provenance', 'provType', 'propHistory'].some((f) => f in gives && !alike(f, have[f], gives[f]))) {
    const bad = itf2Problem(after('provenance') ?? 'unknown', after('provType') as ProvType | null, after('propHistory') as PropHistory | null);
    if (bad) { u.notes.push(`${bad}, so neither is changed`); for (const f of ['provenance', 'provType', 'propHistory']) delete gives[f]; }
  }
  for (const k of OWN_KEYS) give(k, r.own?.[k]);
  if (r.mother?.trim()) {
    const now = typeof a.motherAcc === 'string' ? ctx.plants.find((p) => p.id === a.motherAcc) : undefined;
    const no = numberKey(r.mother);
    if (now ? numberKey(accNo(now)) === no : a.motherAcc === r.mother.trim()) give('motherHow', r.motherHow);
    else {
      const m = held.get(no) ?? [];
      if (m.length === 1 && m[0].id !== a.id) { give('motherAcc', m[0].id); give('motherHow', r.motherHow); }
      else u.notes.push(`taken from ${r.mother.trim()} is not changed, since no single other plant here has that number`);
    }
  }
  const parents = !hybrid && r.parentage ? (parentsForNotes(r) ?? r.parentage.trim()) : null;
  const notes = mergeNotes(a.notes, r.noteCell, [...(parents ? [`Parentage: ${parents}`] : []), ...(r.extraNotes ?? [])]);
  if (notes !== (a.notes ?? null)) give('notes', notes);
  const differ = Object.entries(gives).filter(([f, v]) => f === 'notes' || !alike(f, have[f], v));
  // Changed here since the import: the newer of the two is the grower's, so the sheet's is left out until it is ticked
  // (round 403). A line that names its plant's record is this app's own sheet, which held what the plant did then.
  const mine = new Set(r.recordId ? [] : differ.filter(([f]) => ctx.changedHere?.(a, f)).map(([f]) => unitOf(f)));
  const kept = new Map<string, Choice>();
  const leave = (unit: string, c: FieldChange): boolean => {
    const key = `kept|${a.id}|${unit}`;
    (kept.get(key) ?? kept.set(key, { key, id: a.id, no: u.no, name: u.name, line: r.line, changes: [] }).get(key)!).changes.push(c);
    return !ctx.take?.has(key);
  };
  for (const [f, v] of differ) {
    if (mine.has(unitOf(f)) && leave(unitOf(f), asSaid(a, f, v, ctx))) continue;
    put(u, a, f, typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v, ctx);
  }
  const moved = !r.recordId && !!ctx.changedHere?.(a, 'locationId');
  if (r.placePath) {
    const hit = resolvePlace(r.placePath, ctx.places);
    if ('id' in hit) { if (hit.id !== a.locationId && !(moved && leave('locationId', asSaid(a, 'locationId', hit.id, ctx)))) put(u, a, 'locationId', hit.id, ctx); }
    else if (hit.make.length && ctx.makes(r.placePath)) {
      const c = { field: 'locationId', label: LABEL.locationId, from: a.locationId ? ctx.placeName(a.locationId) : 'blank', to: `${splitPath(r.placePath).join(' › ')} (new)` };
      if (!(moved && leave('locationId', c))) {
        u.place = r.placePath;
        u.was.locationId = a.locationId ?? null;
        u.changes.push(c);
      }
    } else if (hit.make.length) u.notes.push(`its space, ${splitPath(r.placePath).join(' › ')}, is not here and is not made, so it stays where it is`);
  }
  // What was not read is not put in the notes this time: the plant is as it was, and the page says it.
  const unread = (r.unread ?? []).filter((x) => !linesOf(a.notes).some((l) => l.trim() === x.trim()));
  if (unread.length) u.notes.push(`not read, so not changed: ${unread.join(', ')}`);
  const status = ident.deacc ? 'no longer held' : r.status !== 'growing' ? r.status : null;
  if (status && a.status === 'growing') u.notes.push(`the sheet says ${status}: record that on the plant's page`);
  if (r.qty > 1 && u.changes.length) u.notes.push(`the line is ${r.qty} plants, and only ${accNo(a)} is updated`);
  return { gives, u, kept: [...kept.values()] };
}

/* ---------------------------------------------------------------- writing it ---------------------------------------------------------------- */

type Stamps = Record<string, string | null>;
/** An update as written: what each field it changed held before, and the stamps its fields had before and after, which say whether it was edited since. */
export interface UpdateDone {
  plants: Array<{ id: string; no: string; group: string; before: Record<string, unknown>; from: Stamps; stamps: Stamps }>;
  /** Plants the review showed and this did not write, each with why. */
  left: Array<{ no: string; why: string }>;
  placeIds: string[];
  failed: string | null;
}
const record = (id: string): Record<string, unknown> => JSON.parse(JSON.stringify(collection.accession(id) ?? {})) as Record<string, unknown>;
const here = (id: string) => collection.exists('accession', id) && !collection.isRemoved('accession', id);
/** A field of the record a grower's edit writes: not its identity, nor the stamp the app keeps beside the notes. */
const kept = (k: string) => !k.startsWith('_') && k !== 'id' && k !== 'kind' && k !== 'notesBase' && k !== 'importKeySame';
const stampsOf = (id: string): Stamps => Object.fromEntries(Object.keys(record(id)).filter(kept).map((f) => [f, collection.stampOf('accession', id, f)]));
const sameStamps = (a: Stamps, b: Stamps) => Object.keys({ ...a, ...b }).every((f) => (a[f] ?? null) === (b[f] ?? null));
const reason = (e: unknown) => collection.lastWriteError ?? (e instanceof Error ? e.message : String(e));
const writeAll = async (writes: Array<{ id: string; fields: Record<string, unknown> }>) => {
  const [first, ...rest] = writes.map((w) => ({ kind: 'accession' as const, ...w }));
  await collection.putWith(first.kind, first.id, first.fields, [], [...rest, ...dayless(writes)]);
};
/** The "Acquired" lines of plants whose day an Undo takes back: a plant filed with no day has none (round 442; `collection.putWith` writes it with the day). */
const dayless = (writes: Array<{ id: string; fields: Record<string, unknown> }>) =>
  writes.flatMap((w) => { const line = 'acquired' in w.fields && !w.fields.acquired ? collection.acquireLineOf(w.id) : null; return line ? [{ kind: 'event' as const, id: line, fields: { _deleted: true } }] : []; });
const json = (v: unknown) => JSON.stringify(v ?? null);

/** Writes the plan the review showed: the new spaces first, then every plant's fields in one commit, through the function the plant's own Edit saves with. */
export function commitUpdate(plan: UpdatePlan): Promise<UpdateDone> {
  return oneAtATime(async () => {
    const out: UpdateDone = { plants: [], left: [], placeIds: [], failed: null };
    try {
      await current(); // another tab's writes too, so a plant edited there since the review is seen
      const moved = new Set(plan.changed.filter((u) => {
        if (!here(u.id)) return true;
        const now = record(u.id);
        return accNo(collection.accession(u.id)!) !== u.no || Object.entries(u.was).some(([f, v]) => json(now[f]) !== json(v));
      }).map((u) => u.group));
      const go = plan.changed.filter((u) => !moved.has(u.group));
      out.left = plan.changed.filter((u) => moved.has(u.group)).map((u) => ({ no: u.no, why: here(u.id) ? 'changed since the review was drawn' : 'removed since the review was drawn' }));
      if (!go.length) return out;
      const ids = new Map<string, string>();
      for (const path of new Set(go.map((u) => u.place).filter((p): p is string => !!p))) {
        const hit = resolvePlace(path, collection.locations.map((l) => ({ id: l.id, name: l.name, parentId: collection.locationPath(l.id).at(-2)?.id ?? null })));
        if ('id' in hit) { ids.set(path, hit.id); continue; }
        let parent = hit.under;
        for (const name of hit.make) { parent = (await collection.addLocation({ name, parentId: parent })).id; out.placeIds.push(parent); }
        if (parent) ids.set(path, parent);
      }
      // The values an Undo puts back are the sheet's still, where the grower had not changed them (round 403): said on the plant.
      const vouch = (u: PlantUpdate, before: Record<string, unknown>) => {
        const a = collection.accession(u.id)!;
        return fromSheet(a, Object.fromEntries([...Object.keys(u.fields), ...(u.place ? ['locationId'] : [])].filter((f) => !changedHere(a, f)).map((f) => [f, before[f] ?? null]))).sheetSet ?? null;
      };
      const was = new Map(go.map((u) => { const before = record(u.id); return [u.id, { before, set: vouch(u, before), from: stampsOf(u.id) }]; }));
      await writeAll(go.map((u) => ({ id: u.id, fields: fromSheet(collection.accession(u.id)!, { ...u.fields, ...(u.place && ids.has(u.place) ? { locationId: ids.get(u.place)! } : {}) }) })));
      out.plants = go.map((u) => {
        const { before: held, set, from } = was.get(u.id)!, now = record(u.id), before = set ? { ...held, sheetSet: set } : held;
        return { id: u.id, no: u.no, group: u.group, before: Object.fromEntries([...new Set([...Object.keys(before), ...Object.keys(now)])].filter((k) => kept(k) && json(now[k]) !== json(before[k])).map((k) => [k, before[k] ?? null])), from, stamps: stampsOf(u.id) };
      });
      void collection.saveSnapshot().catch(() => false);
    } catch (e) {
      out.failed = reason(e);
      // The plants are as they were: their fields are one commit. A space made for them goes again.
      if (out.placeIds.length) { try { await collection.undoImport([], out.placeIds); out.placeIds = []; } catch { /* an empty space stays, which a second try finds */ } }
    }
    return out;
  });
}

/**
 * Two updates from one sheet as one, for its Undo (the sheet read again after an answer changed, or taken in parts). A
 * plant both changed goes back to what it held before the first, unless it was edited between the two: then only to that
 * edit, which is the grower's.
 */
export function joinUpdates(first: UpdateDone, next: UpdateDone): UpdateDone {
  const again = new Map(next.plants.map((p) => [p.id, p]));
  const plants = first.plants.filter((p) => !again.has(p.id));
  for (const p of next.plants) {
    const f = first.plants.find((x) => x.id === p.id);
    plants.push(f && sameStamps(f.stamps, p.from) ? { ...p, before: { ...p.before, ...f.before, ...(p.before.sheetSet || f.before.sheetSet ? { sheetSet: { ...(p.before.sheetSet as object), ...(f.before.sheetSet as object) } } : {}) }, from: f.from } : p);
  }
  return { ...next, plants, placeIds: [...new Set([...first.placeIds, ...next.placeIds])] };
}

export interface UpdateUndone { back: number; left: string[]; places: number; kept: string[]; changed?: string[] }
/**
 * The update undone: every value it changed put back as it was, in one commit, and the spaces it made removed when
 * nothing else is in them (`collection.undoImport`, as the import's Undo). A plant edited or removed since is left as it
 * is, with the plants of its accession, and named. It is known by the stamps of its own fields, so a watering or a
 * photograph since, which the Undo does not touch, keeps no plant from going back.
 */
export function undoUpdate(done: UpdateDone): Promise<UpdateUndone> {
  return oneAtATime(async () => {
    await current();
    const stay = new Set(done.plants.filter((p) => !here(p.id) || !sameStamps(p.stamps, stampsOf(p.id))).map((p) => p.group));
    const back = done.plants.filter((p) => !stay.has(p.group));
    const writes = back.map((p) => {
      const now = record(p.id);
      return { id: p.id, fields: Object.fromEntries(Object.entries(p.before).filter(([k, v]) => json(now[k]) !== json(v))) };
    }).filter((w) => Object.keys(w.fields).length);
    if (writes.length) await writeAll(writes);
    const places: { places: number; kept: string[]; changed?: string[] } = done.placeIds.length ? await collection.undoImport([], done.placeIds) : { places: 0, kept: [] };
    return { back: back.length, left: done.plants.filter((p) => stay.has(p.group)).map((p) => p.no), places: places.places, kept: places.kept, ...(places.changed ? { changed: places.changed } : {}) };
  });
}

/**
 * An import undone with what it wrote on plants it did not make (round 430; `ImportMark.fills` and `lines`): each blank it
 * filled is blank again and each line it recorded taken off, in one commit, where nothing has been written over it since,
 * and what the grower changed stays and is named. Before `collection.undoImport`, which then finds a space it made empty
 * when this import alone had filled it. `keep`: plants of the import worked on since, which stay as they are.
 */
export function undoImported(m: ImportMark, keep: readonly string[] = []): Promise<Awaited<ReturnType<typeof collection.undoImport>> & TakenBack> {
  return oneAtATime(async () => {
    await current();
    const made = new Set(m.plants), stay = new Set(keep), left: string[] = [];
    const plants: Array<{ kind: 'accession' | 'event'; id: string; fields: Record<string, unknown> }> = [];
    for (const { id, f } of m.fills ?? []) {
      if (made.has(id) || !here(id)) continue;
      const a = collection.accession(id)!, now = record(id), fields: Record<string, unknown> = {}, mine: string[] = [];
      for (const [k, t] of Object.entries(f)) {
        if (blank(now[k]) || (k === 'provenance' && now[k] === 'unknown')) continue; // blank already: by the grower, or by an Undo that got this far
        if (collection.stampOf('accession', id, k) === t) { fields[k] = k === 'provenance' ? 'unknown' : null; if (k === 'motherAcc') fields.motherHow = null; }
        else mine.push(`the ${FILL_WORDS[k as FillField] ?? 'mother plant'}`);
      }
      if (mine.length) left.push(`${mine.join(' and ')} of ${accNo(a)}`);
      // Written as the sheet's, so the same sheet offers it again: this blank is not one the grower made (`changedHere`).
      if (Object.keys(fields).length) plants.push({ kind: 'accession', id, fields: fromSheet(a, fields) });
    }
    const gone: typeof plants = [];
    for (const l of m.lines ?? []) {
      const e = collection.event(l.id);
      if (!e || made.has(l.acc)) continue;
      const a = collection.accession(l.acc);
      if (lineStamp(l.id) !== l.t) { left.push(`the ${e.t === 'repot' ? 'repotting' : 'watering'} of ${a ? accNo(a) : 'a plant removed since'}`); continue; }
      // Its note goes with it: a line with the sheet's note is one the grower took off, and is not offered again (`laterOf`).
      gone.push({ kind: 'event', id: l.id, fields: { note: null } });
    }
    const writes = [...plants, ...dayless(plants), ...gone, ...gone.map((x) => ({ ...x, fields: { _deleted: true } }))];
    if (writes.length) await collection.putWith(writes[0].kind, writes[0].id, writes[0].fields, [], writes.slice(1));
    const r = await collection.undoImport(m.plants.filter((x) => !stay.has(x)), m.places);
    return { ...r, filled: plants.length, dates: gone.length, left };
  });
}

/* ---------------------------------------------------------------- its Undo, for a day ---------------------------------------------------------------- */

/**
 * The update kept for My plants to undo until a day has passed (round 401): the values in the collection's store, sealed
 * with it, and the mark that says there is one. A later update takes its place, as a later import does an import's. False
 * where this device could not keep it: Undo is then the import page's own, while it is open. The example's is never kept.
 */
export async function keepUpdate(done: UpdateDone): Promise<boolean> {
  if (PAGE_IN_DEMO || !done.plants.length) return false;
  const at = new Date().toISOString();
  try {
    await vault.setMeta(LAST_UPDATE_META, { at, done });
    localStorage.setItem(LAST_UPDATE, JSON.stringify({ at, plants: done.plants.length } satisfies UpdateMark));
    return true;
  } catch { return false; }
}
/** The mark and the values both, once undone, once the grower keeps the update, or once the day has passed. */
export async function forgetUpdate(): Promise<void> {
  endUpdate();
  try {
    await vault.setMeta(LAST_UPDATE_META, null);
    if (localStorage.getItem(LAST_UPDATE) === BLANK_UPDATE) localStorage.removeItem(LAST_UPDATE); // not a newer update's
  } catch { /* the blank mark has the next visit clear the values */ }
}
/** The last update undone from My plants; null where its values are not here any more. */
export async function undoKept(m: UpdateMark): Promise<UpdateUndone | null> {
  const k = await vault.getMeta<{ at: string; done: UpdateDone } | null>(LAST_UPDATE_META);
  const r = k?.at === m.at && Date.now() - Date.parse(k.at) <= UNDO_MS ? await undoUpdate(k.done) : null;
  await forgetUpdate();
  return r;
}
