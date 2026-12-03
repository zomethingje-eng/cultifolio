/**
 * Growers' reports on the server (round 140; GROWERS rounds 34 and 35): what the counter objects hold and decide. On the
 * `Counters` class, which is bound already (`COUNTERS`): no new binding and no new class (the hand-off's call 13). Durable
 * Objects take one request at a time, so every check here is a read, a decision and a write that nothing can cross.
 *
 * The object named "growers" (`registryOp`) holds, by key:
 *
 *   g:<grower id>          the grower: the token's hash, the name, the day of the first post, the state (new,
 *                          accepted, held, blocked), whether photographs are trusted, Recognised and since when
 *   r:<report id>          a report's index: its grower, species, state (waiting, live, held, down, withdrawn), the
 *                          photograph's state, the reason it was taken down, its flags and whether flags hide it
 *   d:<grower id>:<draft>  the report a draft became, so a post of the same draft replaces it
 *   log:<time>-<n>         every act of the editor, with its day and its reason (rule 6); since round 169 every
 *                          rename too, with the old name and the new, and a rename held for the editor
 *   df:<address>:<day>     the times of the day's wrong keys at the desk from one address (round 169), swept as the
 *                          limits' counts are; dft:<day> how many in all that day, which the desk shows
 *   ng:<address>:<day>, nn:<network>:<day>, pd:<grower id>:<day>, fl:<address>:<day>, hp:<address>:<day>   the limits'
 *                          counts, swept after two days as sync's are (since round 169 by a flag and a Helpful press
 *                          too, not only by a post); `all` the reports in all, against the ceiling
 *   kind                   "growers" or "species", written by the class's own doors (`Counters.growers`, `.species`)
 *                          so its midnight sweep, which judges vault keys by their prefixes, never runs here (round 169)
 *
 * An object named "species:<page key>" (`speciesOp`) holds that species' live reports as its page draws them (`c:<id>`)
 * and their Helpful marks, so the species page reads one object, never a listing; it is written only from the registry's
 * answers (the registry decides; the species object shows).
 *
 * The documents themselves, their earlier texts and their photographs are in STORE (`src/lib/server/growers.ts`). No
 * vault id is ever held here, and no grower id is ever written where sync's are: nothing joins the two.
 *
 * Relative imports only: wrangler bundles this class from source after the build, where $lib is not resolved.
 */
import { utcDay } from '../growers/card';
import { GROWER_POSTS_PER_DAY, GROWER_REPORTS_MAX, GROWER_FLAGS_PER_DAY, GROWER_HELPFUL_PER_DAY, NEW_GROWERS_PER_ADDRESS, NET_FACTOR, FLAGS_TO_HIDE, PROBLEMS_PER_DAY, PROBLEMS_WAITING_MAX } from './caps';

export type GrowerState = 'new' | 'accepted' | 'held' | 'blocked';
export type ReportState = 'waiting' | 'live' | 'held' | 'down' | 'withdrawn';
export type PhotoState = 'waiting' | 'live' | 'down';
/** The editor's reasons for taking a report down, which its author is shown (GROWERS 35 b). */
export const DOWN_REASONS = ['not first-hand', 'selling something', 'about a person', 'abusive', 'not about this plant', 'a copyright complaint'] as const;
export const FLAG_REASONS = ['not first-hand', 'selling something', 'about a person', 'abusive', 'wrong plant', 'other'] as const;

export interface Grower { hash: string; name: string; first: string; state: GrowerState; trustPhotos: boolean; recognised: string | null; accepted: boolean; pending?: string | null }
export interface ReportIndex { rid: string; gid: string; key: string; draft: string; state: ReportState; photo: PhotoState | null; reason: string | null; flags: string[]; flagsOther: number; hidden: boolean; posted: string; updated: string | null; held: string | null; said?: FlagSaid[]; purge?: string | null }
export { WITHDRAWN_TEXT_DAYS, REVISIONS_KEPT } from '../growers/limits';
import { WITHDRAWN_TEXT_DAYS } from '../growers/limits';
/** A flag's reason as the reader gave it, with its day (round 169): the last `FLAGS_KEPT` are kept with the report. */
export interface FlagSaid { reason: string; day: string }
export const FLAGS_KEPT = 20;
/** The reasons the desk's Flagged tab puts first: harm to a person before a wrong label (round 169). */
export const FLAGS_FIRST = ['about a person', 'abusive'] as const;
export interface LogEntry { at: string; act: string; rid?: string; gid?: string; reason?: string; pid?: string; from?: string; to?: string }

/**
 * Two names a reader cannot tell apart (round 169): the same after NFKC (which folds look-alike forms such as full-width
 * letters and ligatures) and case folding, spaces collapsed. A rename to another accepted grower's name so read is held
 * for the editor; the name stays as it was until the editor accepts it.
 */
export const nameFold = (n: string) => n.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();

/** Wrong keys at the desk one address may send in an hour; the next is refused, whatever it is (round 169). */
export const DESK_FAILS_PER_HOUR = 5;
/**
 * A problem a reader reported with a species page (round 145; GROWERS 44 b): a lead for the editor, never data. Nothing a
 * reader sends changes a figure; the editor checks it against the source. `new` until the editor has looked: said as not
 * yet checked, never as no problem (rule 2).
 */
export interface Problem { id: string; slug: string; part: string; what: string; where: string; at: string; state: 'new' | 'checked'; note?: string; checked?: string }
export const PROBLEM_PARTS = ['name', 'climate', 'map', 'photograph', 'literature', 'other'] as const;

interface Storage {
  get<T>(keys: string[]): Promise<Map<string, T>>;
  put(entries: Record<string, unknown>): Promise<void>;
  list<T>(o?: { prefix?: string; limit?: number }): Promise<Map<string, T>>;
  delete(keys: string | string[]): Promise<unknown>;
}
const one = async <T>(s: Storage, k: string): Promise<T | undefined> => (await s.get<T>([k])).get(k);

/** What the species object should show after an act: the report's card in or out (`show`), on the species named. */
export interface ViewChange { key: string; rid: string; show: boolean; was?: boolean }
/** Round 173 (64.9): a report's address is told to search engines only when its card is shown, or was shown before this change. */
export const toAnnounce = (views: readonly ViewChange[]) => [...new Set(views.filter((v) => v.show || v.was).map((v) => v.rid))];

export type PostAnswer =
  | { ok: true; rid: string; state: ReportState; photo: PhotoState | null; photoGone: boolean; replaced: boolean; first: boolean; grower: Grower; views: ViewChange[] }
  | { ok: false; why: 'token' | 'blocked' | 'name' | 'address' | 'network' | 'grower-day' | 'total' | 'not-yours' | 'no-photo'; until?: string };

export type RegistryOp =
  | { op: 'post'; gid: string; hash: string; name: string | null; rid: string; key: string; draft: string; hold: string | null; photo: boolean; keepPhoto?: boolean; day: string; ip: string; net: string | null; now: string; perAddress?: number }
  | { op: 'mine'; gid: string; hash: string }
  | { op: 'rename'; gid: string; hash: string; name: string; now?: string }
  | { op: 'withdraw'; gid: string; hash: string; rid: string; now: string }
  | { op: 'flag'; rid: string; reason: string; ip: string; day: string; gid: string | null; hash: string | null }
  | { op: 'helpful-limit'; ip: string; day: string }
  | { op: 'helpful-own'; rid: string; gid: string | null; hash: string | null }
  | { op: 'report'; rid: string }
  | { op: 'grower'; gid: string }
  | { op: 'desk' ; q?: string; day?: string }
  | { op: 'desk-try'; ip: string; ok: boolean; now: string; limit?: number }
  | { op: 'act'; act: DeskAct; rid?: string; gid?: string; reason?: string; now: string }
  | { op: 'sweep'; day: string }
  | { op: 'purge-due'; day: string }
  | { op: 'problem'; id: string; slug: string; part: string; what: string; where: string; ip: string; day: string; now: string }
  | { op: 'problem-checked'; id: string; note: string; now: string }
  | { op: 'helpful-tally'; gid: string; reader: string; on: boolean }
  | { op: 'tallies'; gids?: string[] }
  | { op: 'guide-helpful'; name: string; reader: string; on: boolean; gid: string | null }
  | { op: 'guide-counts' }
  | { op: 'lists' };

export type DeskAct = 'accept' | 'take-down' | 'restore' | 'photo-accept' | 'photo-down' | 'keep' | 'hold' | 'unhold' | 'block' | 'unblock' | 'trust-photos' | 'untrust-photos' | 'recognise' | 'unrecognise' | 'name-accept' | 'name-refuse';

/** A log entry's key: its time and a sequence within the millisecond. */
async function logKey(s: Storage, now: string): Promise<string> {
  const seq = (await s.list({ prefix: `log:${now}` })).size;
  return `log:${now}-${String(seq).padStart(3, '0')}`;
}

/** Another grower, accepted, whose name reads as `name` (round 169). */
async function nameTaken(s: Storage, gid: string, name: string): Promise<boolean> {
  const f = nameFold(name);
  for (const [k, g] of await s.list<Grower>({ prefix: 'g:' })) if (k.slice(2) !== gid && g.accepted && g.state !== 'blocked' && nameFold(g.name) === f) return true;
  return false;
}

/**
 * A grower's new name (round 169): logged with the old and the new, and held where it reads as another accepted grower's.
 * Changes `g` in place; returns the log entry to write and whether the name was held.
 */
async function renamed(s: Storage, gid: string, g: Grower, name: string, now: string): Promise<{ log: LogEntry; held: boolean }> {
  const from = g.name;
  if (await nameTaken(s, gid, name)) { g.pending = name; return { log: { at: now, act: 'rename-held', gid, from, to: name }, held: true }; }
  g.name = name; g.pending = null;
  return { log: { at: now, act: 'rename', gid, from, to: name }, held: false };
}

/** The registry's two-day sweep of the limits' counts, once a UTC day, by whichever door a reader comes through first. */
async function sweepOnce(s: Storage, day: string) {
  if ((await one<string>(s, 'swept')) !== day) { await registryOp(s, { op: 'sweep', day: dayBefore(day) }); await s.put({ swept: day }); }
}

const liveCard = (r: ReportIndex) => r.state === 'live' && !r.hidden;

export async function registryOp(s: Storage, o: RegistryOp): Promise<unknown> {
  switch (o.op) {
    case 'post': return post(s, o);
    case 'mine': {
      const g = await one<Grower>(s, `g:${o.gid}`);
      if (!g || g.hash !== o.hash) return { ok: false, why: 'token' };
      const all = await s.list<ReportIndex>({ prefix: 'r:' });
      return { ok: true, grower: publicGrower(o.gid, g), reports: [...all.values()].filter((r) => r.gid === o.gid) };
    }
    case 'rename': {
      const g = await one<Grower>(s, `g:${o.gid}`);
      if (!g || g.hash !== o.hash) return { ok: false, why: 'token' };
      if (g.state === 'blocked') return { ok: false, why: 'blocked' };
      if (o.name === g.name) { if (g.pending) { g.pending = null; await s.put({ [`g:${o.gid}`]: g }); } return { ok: true, held: false, grower: publicGrower(o.gid, g), views: [] }; }
      const now = o.now ?? new Date().toISOString();
      const { log, held } = await renamed(s, o.gid, g, o.name, now);
      await s.put({ [`g:${o.gid}`]: g, [await logKey(s, now)]: log });
      return { ok: true, held, grower: publicGrower(o.gid, g), views: held ? [] : await liveViews(s, o.gid) };
    }
    case 'withdraw': {
      const g = await one<Grower>(s, `g:${o.gid}`);
      if (!g || g.hash !== o.hash) return { ok: false, why: 'token' };
      const r = await one<ReportIndex>(s, `r:${o.rid}`);
      if (!r || r.gid !== o.gid) return { ok: false, why: 'not-yours' };
      if (r.state === 'down') return { ok: false, why: 'not-yours' }; // the editor's act stands
      // Round 173 (64.8): the photograph goes at once (the Worker deletes it on `photoGone`), the text after
      // WITHDRAWN_TEXT_DAYS (`purge`, read by `purge-due`).
      const was = liveCard(r), photoGone = !!r.photo;
      if (r.state !== 'withdrawn') r.purge = utcDay(new Date(Date.parse(o.now) + WITHDRAWN_TEXT_DAYS * 86_400_000).toISOString());
      r.state = 'withdrawn'; r.updated = o.now; r.photo = null;
      await s.put({ [`r:${o.rid}`]: r });
      return { ok: true, photoGone, views: [{ key: r.key, rid: r.rid, show: false, was }, ...(await liveViews(s, o.gid))] };
    }
    case 'flag': return flag(s, o);
    case 'purge-due': {
      // Round 173 (64.8): the withdrawn reports whose hold has ended, once a UTC day; each marked done, so its text is
      // deleted once (the Worker deletes it). The index stays, and the address goes on saying "withdrawn".
      if ((await one<string>(s, 'purged')) === o.day) return { rids: [] };
      const due = [...(await s.list<ReportIndex>({ prefix: 'r:' })).values()].filter((r) => r.state === 'withdrawn' && r.purge && r.purge <= o.day);
      const puts: Record<string, unknown> = { purged: o.day };
      for (const r of due) puts[`r:${r.rid}`] = { ...r, purge: null };
      await s.put(puts);
      return { rids: due.map((r) => r.rid) };
    }
    case 'helpful-limit': {
      await sweepOnce(s, o.day);
      const k = `hp:${o.ip}:${o.day}`;
      const n = (await one<number>(s, k)) ?? 0;
      if (n >= GROWER_HELPFUL_PER_DAY) return { ok: false, why: 'address' };
      await s.put({ [k]: n + 1 });
      return { ok: true };
    }
    case 'helpful-own': {
      // A grower cannot mark their own report: the page sends the grower's id and token where the device holds one.
      const r = await one<ReportIndex>(s, `r:${o.rid}`);
      if (!r || !liveCard(r)) return { ok: false, why: 'not-live' };
      if (o.gid && o.hash) { const g = await one<Grower>(s, `g:${o.gid}`); if (g && g.hash === o.hash && r.gid === o.gid) return { ok: false, why: 'own' }; }
      return { ok: true, key: r.key, gid: r.gid };
    }
    case 'report': return (await one<ReportIndex>(s, `r:${o.rid}`)) ?? null;
    case 'grower': {
      const g = await one<Grower>(s, `g:${o.gid}`);
      if (!g) return null;
      const all = await s.list<ReportIndex>({ prefix: 'r:' });
      return { grower: publicGrower(o.gid, g), reports: [...all.values()].filter((r) => r.gid === o.gid && liveCard(r)).map((r) => ({ rid: r.rid, key: r.key })) };
    }
    case 'desk': {
      const rs = [...(await s.list<ReportIndex>({ prefix: 'r:' })).values()];
      const raw = [...(await s.list<Grower>({ prefix: 'g:' }))];
      // Round 169: a grower whose name reads as another accepted grower's is marked, so the editor sees it before
      // accepting a first report under it; a rename held for that reason is shown with the name it asked for.
      const accepted = new Map<string, number>();
      for (const [, g] of raw) if (g.accepted && g.state !== 'blocked') accepted.set(nameFold(g.name), (accepted.get(nameFold(g.name)) ?? 0) + 1);
      const gs = raw.map(([k, g]) => ({ ...publicGrower(k.slice(2), g), state: g.state, trustPhotos: g.trustPhotos, pending: g.pending ?? null, sameName: (accepted.get(nameFold(g.name)) ?? 0) - (g.accepted && g.state !== 'blocked' ? 1 : 0) > 0 }));
      const q = o.q?.trim().toLowerCase();
      const log = [...(await s.list<LogEntry>({ prefix: 'log:' })).values()].slice(-200).reverse();
      // Round 145: the problems readers reported, those not yet checked first, then the last fifty the editor checked.
      const ps = [...(await s.list<Problem>({ prefix: 'pr:' })).values()];
      return {
        problems: [...ps.filter((p) => p.state === 'new'), ...ps.filter((p) => p.state === 'checked').slice(-50).reverse()],
        // Round 169: what waits for the editor is a report waiting or held, or a live one's photograph; a report its grower
        // withdrew, or the editor took down, is not (it stayed, with Accept, and Accept published it).
        waiting: rs.filter((r) => r.state === 'waiting' || r.state === 'held' || (r.state === 'live' && r.photo === 'waiting')),
        // Flagged, those with a flag about a person or abuse first (round 169), then as they were.
        flagged: rs.filter((r) => r.flags.length || r.flagsOther).filter((r) => r.state === 'live' || r.state === 'held').map((r, i) => ({ r, i, first: (r.said ?? []).some((x) => (FLAGS_FIRST as readonly string[]).includes(x.reason)) })).sort((a, b) => (a.first === b.first ? a.i - b.i : a.first ? -1 : 1)).map((x) => x.r),
        growers: q ? gs.filter((g) => g.name.toLowerCase().includes(q) || (g.pending ?? '').toLowerCase().includes(q)) : gs,
        // Renames held for the editor, wherever the search is.
        names: gs.filter((g) => g.pending),
        wrongKeys: o.day ? ((await one<number>(s, `dft:${o.day}`)) ?? 0) : 0,
        log
      };
    }
    case 'desk-try': {
      // Round 169: the desk's key from one address, five wrong in an hour and the sixth refused whatever it is, each wrong
      // one counted for the day (the desk shows the count; the Worker counts a fault of the kind 'desk' besides).
      const t = Date.parse(o.now), day = utcDay(o.now), prev = dayBefore(day);
      await sweepOnce(s, day);
      const ks = [`df:${o.ip}:${prev}`, `df:${o.ip}:${day}`, `dft:${day}`];
      const got = await s.get<unknown>(ks);
      const recent = [...((got.get(ks[0]) as number[]) ?? []), ...((got.get(ks[1]) as number[]) ?? [])].filter((x) => t - x < 3_600_000);
      const locked = recent.length >= (o.limit ?? DESK_FAILS_PER_HOUR);
      if (o.ok && !locked) return { ok: true };
      if (!o.ok) {
        const today = ((got.get(ks[1]) as number[]) ?? []).filter((x) => t - x < 3_600_000);
        await s.put({ [ks[1]]: [...today, t], [ks[2]]: ((got.get(ks[2]) as number) ?? 0) + 1 });
      }
      return { ok: false, why: locked ? 'locked' : 'key', fails: recent.length + (o.ok ? 0 : 1) };
    }
    case 'act': return act(s, o);
    case 'helpful-tally': {
      // Round 149: each grower's Helpful marks in all and the distinct readers who gave them, kept as marks change, so a
      // card, their page and the desk read one figure (the owner's decision: a plain count, never a title).
      const kr = `hr:${o.gid}:${o.reader}`;
      const got = await s.get<number>([`ht:${o.gid}`, `hd:${o.gid}`, kr]);
      const total = got.get(`ht:${o.gid}`) ?? 0, readers = got.get(`hd:${o.gid}`) ?? 0, mine = got.get(kr) ?? 0;
      const now = Math.max(0, mine + (o.on ? 1 : -1));
      const puts: Record<string, number> = { [`ht:${o.gid}`]: Math.max(0, total + (o.on ? 1 : -1)), [`hd:${o.gid}`]: Math.max(0, readers + (mine === 0 && now > 0 ? 1 : mine > 0 && now === 0 ? -1 : 0)) };
      if (now) puts[kr] = now;
      await s.put(puts);
      if (!now) await s.delete(kr);
      return { ok: true, total: puts[`ht:${o.gid}`], readers: puts[`hd:${o.gid}`] };
    }
    case 'tallies': {
      const want = o.gids ? new Set(o.gids) : null;
      const out: Record<string, { total: number; readers: number }> = {};
      for (const [k, v] of await s.list<number>({ prefix: 'ht:' })) { const g = k.slice(3); if (!want || want.has(g)) out[g] = { total: v, readers: 0 }; }
      for (const [k, v] of await s.list<number>({ prefix: 'hd:' })) { const g = k.slice(3); if (out[g]) out[g].readers = v; }
      return out;
    }
    case 'guide-helpful': {
      // Round 149: Helpful on a guide, once per reader as on a report, kept here (a guide is a file of the site, not a card).
      const mk = `gm:${o.name}:${o.reader}`;
      const got = await s.get<number>([`gh:${o.name}`, mk]);
      const n = got.get(`gh:${o.name}`) ?? 0, had = !!got.get(mk);
      if (had === o.on) return { ok: true, helpful: n, on: had, changed: false };
      const helpful = Math.max(0, n + (o.on ? 1 : -1));
      await s.put({ [`gh:${o.name}`]: helpful, ...(o.on ? { [mk]: 1 } : {}) });
      if (!o.on) await s.delete(mk);
      if (o.gid) await registryOp(s, { op: 'helpful-tally', gid: o.gid, reader: o.reader, on: o.on });
      return { ok: true, helpful, on: o.on, changed: true };
    }
    case 'guide-counts': {
      const out: Record<string, number> = {};
      for (const [k, v] of await s.list<number>({ prefix: 'gh:' })) out[k.slice(3)] = v;
      return out;
    }
    case 'problem': {
      await sweepOnce(s, o.day);
      const k = `pp:${o.ip}:${o.day}`;
      const got = await s.get<number>([k, 'problems-waiting']);
      const n = got.get(k) ?? 0, waiting = got.get('problems-waiting') ?? 0;
      if (n >= PROBLEMS_PER_DAY) return { ok: false, why: 'address', until: 'midnight UTC' };
      if (waiting >= PROBLEMS_WAITING_MAX) return { ok: false, why: 'total' };
      const p: Problem = { id: o.id, slug: o.slug, part: o.part, what: o.what, where: o.where, at: o.now, state: 'new' };
      await s.put({ [k]: n + 1, 'problems-waiting': waiting + 1, [`pr:${o.now}:${o.id}`]: p });
      return { ok: true, id: o.id };
    }
    case 'problem-checked': {
      const hit = [...(await s.list<Problem>({ prefix: 'pr:' }))].find(([, p]) => p.id === o.id);
      if (!hit) return { ok: false, why: 'no such problem' };
      const [key, p] = hit;
      if (p.state === 'checked') return { ok: true, problem: p };
      const done: Problem = { ...p, state: 'checked', note: o.note, checked: o.now };
      const waiting = (await one<number>(s, 'problems-waiting')) ?? 1;
      await s.put({ [key]: done, 'problems-waiting': Math.max(0, waiting - 1), [await logKey(s, o.now)]: { at: o.now, act: 'problem-checked', pid: o.id, reason: o.note } satisfies LogEntry });
      return { ok: true, problem: done };
    }
    case 'lists': {
      // Round 141: every live report, newest first, and the growers who have one, by their latest report (never by a count).
      const live = [...(await s.list<ReportIndex>({ prefix: 'r:' })).values()].filter(liveCard).sort((a, b) => ((a.updated ?? a.posted) < (b.updated ?? b.posted) ? 1 : -1));
      const gs = await s.list<Grower>({ prefix: 'g:' });
      const latest = new Map<string, string>();
      for (const r of live) if (!latest.has(r.gid)) latest.set(r.gid, r.updated ?? r.posted);
      const growers = [...latest].map(([gid, at]) => { const g = gs.get(`g:${gid}`)!; return { ...publicGrower(gid, g), latest: at, reports: live.filter((r) => r.gid === gid).length }; });
      return { reports: live.map((r) => ({ rid: r.rid, gid: r.gid, key: r.key, posted: r.posted, updated: r.updated, photo: r.photo === 'live' })), growers };
    }
    case 'sweep': {
      const old = (k: string) => { const d = k.split(':').pop()!; return /^\d{4}-\d{2}-\d{2}$/.test(d) && d < o.day; };
      const gone: string[] = [];
      for (const p of ['ng:', 'nn:', 'pd:', 'fl:', 'hp:', 'pp:', 'df:', 'dft:']) for (const k of (await s.list({ prefix: p })).keys()) if (old(k)) gone.push(k);
      if (gone.length) await s.delete(gone);
      return { ok: true, swept: gone.length };
    }
  }
}

const dayBefore = (d: string) => utcDay(new Date(Date.parse(`${d}T00:00:00Z`) - 86_400_000).toISOString());

export const publicGrower = (gid: string, g: Grower) => ({ id: gid, name: g.name, first: g.first, recognised: g.recognised });

/** Every live report of a grower, to redraw their name and count on its species' cards. */
async function liveViews(s: Storage, gid: string): Promise<ViewChange[]> {
  const all = await s.list<ReportIndex>({ prefix: 'r:' });
  return [...all.values()].filter((r) => r.gid === gid && liveCard(r)).map((r) => ({ key: r.key, rid: r.rid, show: true, was: true }));
}

async function post(s: Storage, o: Extract<RegistryOp, { op: 'post' }>): Promise<PostAnswer> {
  // The limits' counts are kept two days at most, as sync's are: the day's first post sweeps the older ones (and since
  // round 169 the day's first flag, Helpful press or problem, whichever comes first).
  await sweepOnce(s, o.day);
  const keys = [`g:${o.gid}`, `d:${o.gid}:${o.draft}`, `pd:${o.gid}:${o.day}`, `ng:${o.ip}:${o.day}`, 'all', ...(o.net ? [`nn:${o.net}:${o.day}`] : [])];
  const got = await s.get<unknown>(keys);
  let g = got.get(`g:${o.gid}`) as Grower | undefined;
  const first = !g;
  if (g && g.hash !== o.hash) return { ok: false, why: 'token' };
  if (g?.state === 'blocked') return { ok: false, why: 'blocked' };
  const puts: Record<string, unknown> = {};
  if (!g) {
    if (!o.name) return { ok: false, why: 'name' };
    const nIp = (got.get(`ng:${o.ip}:${o.day}`) as number) ?? 0, nNet = o.net ? ((got.get(`nn:${o.net}:${o.day}`) as number) ?? 0) : 0;
    const per = o.perAddress ?? NEW_GROWERS_PER_ADDRESS;
    if (nIp >= per) return { ok: false, why: 'address', until: 'midnight UTC' };
    if (o.net && nNet >= per * NET_FACTOR) return { ok: false, why: 'network', until: 'midnight UTC' };
    g = { hash: o.hash, name: o.name, first: o.day, state: 'new', trustPhotos: false, recognised: null, accepted: false };
    puts[`ng:${o.ip}:${o.day}`] = nIp + 1;
    if (o.net) puts[`nn:${o.net}:${o.day}`] = nNet + 1;
  } else if (o.name && o.name !== g.name && o.name !== g.pending) {
    // A post may carry a new name: logged and held as a rename is (round 169).
    g = { ...g };
    const { log } = await renamed(s, o.gid, g, o.name, o.now);
    puts[await logKey(s, o.now)] = log;
  }
  const nDay = (got.get(`pd:${o.gid}:${o.day}`) as number) ?? 0;
  if (nDay >= GROWER_POSTS_PER_DAY) return { ok: false, why: 'grower-day', until: 'midnight UTC' };
  const was = got.get(`d:${o.gid}:${o.draft}`) as string | undefined;
  const prev = was ? await one<ReportIndex>(s, `r:${was}`) : undefined;
  const replaced = !!prev && prev.state !== 'withdrawn' && prev.state !== 'down';
  const rid = replaced ? prev!.rid : o.rid;
  const all = (got.get('all') as number) ?? 0;
  if (!replaced && all >= GROWER_REPORTS_MAX) return { ok: false, why: 'total' };
  // The rules (GROWERS 35 b): words holding an address, an email or a phone number are held, whoever wrote them; a grower
  // with no accepted report waits; an accepted grower's report, or change, is live at once; a held grower's waits again.
  const state: ReportState = o.hold ? 'held' : g.state === 'accepted' ? 'live' : 'waiting';
  // Round 173 (64.7): a change says what it does with the photograph: a new one replaces it (its object written over),
  // `keepPhoto` keeps it as it stood, and neither removes it (the Worker deletes the object on `photoGone`). A keep with
  // no photograph to keep is refused.
  const had = replaced ? prev!.photo : null;
  if (o.keepPhoto && !o.photo && !had) return { ok: false, why: 'no-photo' };
  const photo: PhotoState | null = o.photo ? (g.trustPhotos && g.state === 'accepted' ? 'live' : 'waiting') : o.keepPhoto ? had : null;
  const photoGone = !!had && !o.photo && !o.keepPhoto;
  const r: ReportIndex = { rid, gid: o.gid, key: o.key, draft: o.draft, state, photo, reason: null, flags: replaced ? prev!.flags : [], flagsOther: replaced ? prev!.flagsOther : 0, hidden: replaced ? prev!.hidden : false, posted: replaced ? prev!.posted : o.now, updated: replaced ? o.now : null, held: o.hold };
  Object.assign(puts, { [`g:${o.gid}`]: g, [`r:${rid}`]: r, [`d:${o.gid}:${o.draft}`]: rid, [`pd:${o.gid}:${o.day}`]: nDay + 1, ...(replaced ? {} : { all: all + 1 }) });
  await s.put(puts);
  const views: ViewChange[] = [];
  const shown = replaced && liveCard(prev!);
  if (replaced && prev!.key !== o.key) views.push({ key: prev!.key, rid, show: false, was: shown });
  views.push({ key: o.key, rid, show: liveCard(r), was: shown && prev!.key === o.key });
  if (liveCard(r)) views.push(...(await liveViews(s, o.gid)).filter((v) => v.rid !== rid));
  return { ok: true, rid, state, photo, photoGone, replaced, first, grower: g, views };
}

async function flag(s: Storage, o: Extract<RegistryOp, { op: 'flag' }>) {
  await sweepOnce(s, o.day);
  const lk = `fl:${o.ip}:${o.day}`;
  const n = (await one<number>(s, lk)) ?? 0;
  if (n >= GROWER_FLAGS_PER_DAY) return { ok: false, why: 'address', until: 'midnight UTC' };
  const r = await one<ReportIndex>(s, `r:${o.rid}`);
  if (!r || (r.state !== 'live' && r.state !== 'held')) return { ok: false, why: 'not-live' };
  // A flag from a grower with an accepted report counts towards hiding (three hide it until the editor looks); a flag from
  // anyone else reaches the desk and never hides anything: one person with three browsers cannot take a report down.
  let counted = false;
  if (o.gid && o.hash) {
    const g = await one<Grower>(s, `g:${o.gid}`);
    if (g && g.hash === o.hash && g.accepted && g.state !== 'blocked' && o.gid !== r.gid && !r.flags.includes(o.gid)) { r.flags.push(o.gid); counted = true; }
  }
  if (!counted) r.flagsOther++;
  // The reason, as the reader gave it, kept with the report for the editor (round 169: it was checked and thrown away).
  r.said = [...(r.said ?? []), { reason: o.reason, day: o.day }].slice(-FLAGS_KEPT);
  const wasHidden = r.hidden;
  if (r.flags.length >= FLAGS_TO_HIDE) r.hidden = true;
  await s.put({ [lk]: n + 1, [`r:${o.rid}`]: r });
  return { ok: true, hidden: r.hidden, views: !wasHidden && r.hidden ? [{ key: r.key, rid: r.rid, show: false, was: r.state === 'live' }] : [] };
}

async function act(s: Storage, o: Extract<RegistryOp, { op: 'act' }>) {
  const r = o.rid ? await one<ReportIndex>(s, `r:${o.rid}`) : undefined;
  const gid = o.gid ?? r?.gid;
  const g = gid ? await one<Grower>(s, `g:${gid}`) : undefined;
  if (o.rid && !r) return { ok: false, why: 'no such report' };
  if (gid && !g) return { ok: false, why: 'no such grower' };
  if (o.act === 'take-down' && !(DOWN_REASONS as readonly string[]).includes(o.reason ?? '')) return { ok: false, why: 'a reason from the list' };
  // Round 169: each act on a report only from the states it is for. A grower's withdrawal is the grower's word, and the
  // desk cannot undo it (Accept on a withdrawn report published it); a report taken down comes back only by Restore.
  const from: Partial<Record<DeskAct, ReportState[]>> = { accept: ['waiting', 'held'], 'photo-accept': ['waiting', 'held', 'live'], 'photo-down': ['waiting', 'held', 'live'], restore: ['down'], 'take-down': ['waiting', 'held', 'live'], keep: ['live', 'held'] };
  const allowed = from[o.act];
  if (allowed && (!r || !allowed.includes(r.state))) return { ok: false, why: r ? `not done: the report is ${r.state}` : 'which report?' };
  if ((o.act === 'photo-accept' || o.act === 'photo-down') && !r!.photo) return { ok: false, why: 'not done: the report has no photograph' };
  if ((o.act === 'name-accept' || o.act === 'name-refuse') && !g?.pending) return { ok: false, why: 'not done: no name waits for this grower' };
  let named: { from: string; to: string } | null = null;
  const puts: Record<string, unknown> = {};
  const views: ViewChange[] = [];
  const wasLive = r ? liveCard(r) : false;
  const show = (x: ReportIndex) => views.push({ key: x.key, rid: x.rid, show: liveCard(x), was: wasLive });
  switch (o.act) {
    case 'accept':
      // Accepting a first report accepts the grower: their next reports are live at once.
      r!.state = 'live'; r!.held = null;
      if (g!.state === 'new' || !g!.accepted) { g!.accepted = true; if (g!.state === 'new') g!.state = 'accepted'; }
      show(r!); break;
    case 'take-down': r!.state = 'down'; r!.reason = o.reason!; show(r!); break;
    case 'restore': r!.state = 'live'; r!.reason = null; r!.hidden = false; r!.flags = []; r!.flagsOther = 0; show(r!); break;
    case 'keep': r!.hidden = false; r!.flags = []; r!.flagsOther = 0; show(r!); break;
    case 'photo-accept': r!.photo = 'live'; show(r!); break;
    case 'photo-down': r!.photo = 'down'; show(r!); break;
    case 'hold': g!.state = 'held'; break;
    case 'unhold': g!.state = g!.accepted ? 'accepted' : 'new'; break;
    case 'block': g!.state = 'blocked'; break;
    case 'unblock': g!.state = g!.accepted ? 'accepted' : 'new'; break;
    case 'trust-photos': g!.trustPhotos = true; break;
    case 'untrust-photos': g!.trustPhotos = false; break;
    case 'recognise': g!.recognised = utcDay(o.now); break;
    case 'unrecognise': g!.recognised = null; break;
    case 'name-accept': named = { from: g!.name, to: g!.pending! }; g!.name = g!.pending!; g!.pending = null; break;
    case 'name-refuse': named = { from: g!.name, to: g!.pending! }; g!.pending = null; break;
  }
  if (r) puts[`r:${r.rid}`] = r;
  if (g && gid) puts[`g:${gid}`] = g;
  // Every act of the editor is written to the desk's log, with its day and its reason (rule 6).
  puts[await logKey(s, o.now)] = { at: o.now, act: o.act, ...(o.rid ? { rid: o.rid } : {}), ...(gid ? { gid } : {}), ...(o.reason ? { reason: o.reason } : {}), ...(named ?? {}) } satisfies LogEntry;
  await s.put(puts);
  if (gid && ['accept', 'recognise', 'unrecognise', 'take-down', 'restore', 'name-accept'].includes(o.act)) views.push(...(await liveViews(s, gid)).filter((v) => !views.some((x) => x.rid === v.rid)));
  return { ok: true, report: r ?? null, grower: g && gid ? { ...publicGrower(gid, g), state: g.state, trustPhotos: g.trustPhotos } : null, views };
}

/* ---- a species' object ---- */

/** A live report as the species page draws it: the document, its grower's name, count and mark, its photograph's address, its Helpful count. */
export interface Card { rid: string; report: unknown; grower: { id: string; name: string; reports: number; recognised: string | null }; photo: string | null; posted: string; updated: string | null; helpful: number }

/**
 * A report as any reader is given it (round 173; the review hand-off's 64.3): without its draft, the grower's own name for
 * the report, which only the device and the registry need. Every public answer reads a report through this.
 */
export function publicReport<T>(report: T): T {
  if (!report || typeof report !== 'object' || !('draft' in report)) return report;
  const { draft: _, ...rest } = report as Record<string, unknown>;
  return rest as T;
}

export type SpeciesOp =
  | { op: 'read' }
  | { op: 'show'; card: Omit<Card, 'helpful'> }
  | { op: 'hide'; rid: string }
  | { op: 'helpful'; rid: string; reader: string; on: boolean };

export async function speciesOp(s: Storage, o: SpeciesOp): Promise<unknown> {
  switch (o.op) {
    case 'read': {
      const cards = [...(await s.list<Card>({ prefix: 'c:' })).values()];
      return { cards: cards.map((c) => ({ ...c, report: publicReport(c.report) })).sort((a, b) => (a.posted < b.posted ? 1 : -1)) };
    }
    case 'show': {
      const prev = await one<Card>(s, `c:${o.card.rid}`);
      await s.put({ [`c:${o.card.rid}`]: { ...o.card, report: publicReport(o.card.report), helpful: prev?.helpful ?? (await one<number>(s, `h:${o.card.rid}`)) ?? 0 } });
      return { ok: true };
    }
    case 'hide': {
      // The card goes; its Helpful count stays under `h:`, so a report hidden by flags and restored keeps its count.
      const prev = await one<Card>(s, `c:${o.rid}`);
      if (prev) await s.put({ [`h:${o.rid}`]: prev.helpful });
      await s.delete(`c:${o.rid}`);
      return { ok: true };
    }
    case 'helpful': {
      // Once per reader: the reader's random id, made on the device, is the key; two presses in the same instant are two
      // requests this object takes one at a time.
      const mk = `m:${o.rid}:${o.reader}`;
      const got = await s.get<unknown>([`c:${o.rid}`, mk]);
      const card = got.get(`c:${o.rid}`) as Card | undefined;
      if (!card) return { ok: false, why: 'not-live' };
      const had = !!got.get(mk);
      if (had === o.on) return { ok: true, helpful: card.helpful, on: had, changed: false };
      card.helpful = Math.max(0, card.helpful + (o.on ? 1 : -1));
      await s.put({ [`c:${o.rid}`]: card, ...(o.on ? { [mk]: 1 } : {}) });
      if (!o.on) await s.delete(mk);
      return { ok: true, helpful: card.helpful, on: o.on, changed: true };
    }
  }
}
