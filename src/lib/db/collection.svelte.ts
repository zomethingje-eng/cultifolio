/**
 * The collection as reactive state: a fold over the change log, with the
 * write API every view uses. Loads once per page life; every write goes to
 * IndexedDB first and to the in-memory state only once that has succeeded,
 * so the page never shows an edit the vault does not hold.
 */
import { pottedMedium, type Medium } from '$core/medium';
import { GROWER_SETTING } from '$lib/growers/key';
import { SvelteMap } from 'svelte/reactivity';
import { localDate, madeOn, daysBetween } from '$core/dates';
import { dryHold, wateringGap } from '$core/watering';
import { today as day } from '$lib/ui/day.svelte';

/*
 * No default watering rhythm (round 175; the review hand-off's 66.2): until round 174 every plant was "due" at 21 days
 * unless its space or the plant set another, a figure no source states for any plant (rule 3). A plant or space with no
 * rhythm of the grower's own is never due on that ground; Today lists it by the days since its last watering, as a fact.
 */
/**
 * Whether a space is indoors, from its path, the space first (round 175; the review hand-off's 66.1): the nearest space that
 * says so ("Indoors?" Yes or No) decides; else a windowsill or a room is indoors by its kind, and a shelf is, unless a
 * greenhouse, cold frame, garden bed or outdoor space nearer it says it stands there. A space under one of those four is
 * read only by what a space says. Null when nothing decides. The frost watch leaves an indoor space out: a sill behind
 * glass is not reached by the outdoor forecast's floor. Nothing is rewritten: a record keeps "Inherit".
 */
export function indoorAlong(path: ReadonlyArray<Pick<Location, 'indoor' | 'type' | 'name'>>): { v: boolean | null; byKind: boolean; from: string } {
  let blocked = false;
  let shelf: string | null = null;
  for (const l of path) {
    if (l.indoor != null) return { v: l.indoor, byKind: false, from: l.name };
    if (blocked) continue;
    if (l.type === 'windowsill' || l.type === 'room') return { v: true, byKind: true, from: l.name };
    if (l.type === 'greenhouse' || l.type === 'coldframe' || l.type === 'garden' || l.type === 'outdoor') blocked = true;
    else if (l.type === 'shelf' && shelf == null) shelf = l.name;
  }
  return shelf != null && !blocked ? { v: true, byKind: true, from: shelf } : { v: null, byKind: false, from: '' };
}
/** What a page says when this device's storage was opened by a newer version of the app (round 177). */
export const VERSION_WORDS = "This device's storage was opened by a newer version of Cultifolio than this page. Your collection is safe and unchanged. Reload the page in a minute, once the newer version has reached it.";
/** A load that folded this many changes on top of the snapshot writes a fresh one, so the next load reads little again (round fifty-three, 1). */
export const FOLD_REFRESH = 1000;
import { yearOf } from '$core/year';
import { Clock, hlcDecode, hlcEncode, hlcCompare, hlcAfter, hlcPast, isPastStamp, nowMs, latestNowMs, clockStored, clockChecked, MAX_AHEAD_MS, PAST_BIT } from '$core/hlc';

/**
 * A failed write as a sentence the pages can show. Chromium's QuotaExceededError has an empty message, and the pages
 * show the notice only when there is text: a full device refused every write with nothing said (round sixty; the data
 * review's 5). Never empty.
 */
async function writeErrorText(e: unknown): Promise<string> {
  return (await storageErrorText(e)) ?? (e instanceof Error ? e.message || e.name || 'The change could not be saved.' : String(e) || 'The change could not be saved.');
}
/**
 * What `putWith` did (round sixty-nine, for triage-68 X6): written, or refused because a meta record was not as
 * `requireMeta` required (`refused`, its key), with nothing written and nothing shown.
 */
export type PutResult = { ok: true } | { ok: false; refused: string };
/** The vault's `MetaRefusedError`, told by its name: a test that stands the vault in has no such class. */
const metaRefused = (e: unknown): e is Error & { key: string } => e instanceof Error && e.name === 'MetaRefusedError' && typeof (e as { key?: unknown }).key === 'string';
/** How far ahead of the corrected clock a held stamp may be for a local edit to its field to be stamped just past it (round fifty-one, 1). */
export const FOLLOW_HELD_MS = 86_400_000;
import { tag36, tagIs } from '$core/tag'; // and a label's identity tag (round eighty-seven, the stage 3 fixes)
import { isRecordedTime } from '$core/when';
import { ownFieldsOf, ownSettingId, ownKeyOf, ownValue, foldName, OWN_PREFIX, type OwnField } from '$core/own-fields';
import { byNumberNewest } from './number-order';
import { storageErrorText } from './storage-error';
import { replacedNotes as replacedNotesIn, type ReplacedNotes } from '$core/notes';
import { seasonOf, restsIn, type PlantSeason } from '$core/season';
import { attachmentOf, isAttachmentRecord, wrap, unwrap, ENVELOPE, sniff, cleanName, fileError, MAX_PER_PLANT, CAPTION_MAX, papersFullError, type Attachment, type Doc } from '$lib/attach/attach';
import { apply, diff, readChanges, changeError, isComplete, isHeld, REQUIRED_FIELDS, FIELD_TYPES, KINDS, FOLD_RULES, key as recKey, type Change, type Kind, type Record_, type State, type Hold, hlcWall } from '$core/log';
import { nextAccession, plantNumberProblem, isScheme, DEFAULT_SCHEME, type NumberingScheme } from '$core/accession';
import { allChanges, appendChanges, appendChangesClaiming, onOtherTabWrite, deviceId, requestPersistence, getMeta, putPhotoBlobs, getPhotoBlobs, deletePhotoBlobs, holdVault, readFold, writeFold, touchFold, updateMeta, parkStamps, foldGen, lastArrival, arrivalsAfter, arrivalsOf, changesByKeys, changesOf, type MetaCondition, type FoldSnapshot, type NumberKind, type VaultNotice } from './vault';
import { version as buildVersion } from '$app/environment';
import { askToKeep } from '$lib/ui/keep-ask';
import type { Accession, PlantEvent, Taxon, Location, Sowing, Provenance, Photo } from './types';
import { inPots, PROP_METHODS, accNo, sowNo, NUMBERING_SETTING, EVENT_LABEL, KEPT_NUMBERS, keptNumbers } from './types';
import { SHEET_LINE } from './sheet-line';
import { PIN_PREFIX } from '$lib/browse/pins';
import { fieldWords } from '$lib/ui/held-words';
import { mySpeciesOf, type MySpecies } from './species-list';
import { withKindOf } from '$lib/ui/ref/older-kind';
import { DEACC_LABEL, NOTE_MAX, deaccOf, deaccStatus, isItemLetter, itemNumber, nextItem, pickShared, splitItemNumber, withRenameLines, type DeaccReason, type EarlierName } from '$core/identity'; // round eighty-seven, t1
import { parentsOf as parentsIn, childrenOf as childrenIn, crossesOf as crossesIn, crossOf, type Parent, type Child, type Cross } from './lineage';
/** How long after a load the pixels nothing names are swept (`sweepPixels`): off the page's first moments. */
export const PIXEL_SWEEP_MS = 5000;

export { NUMBERING_SETTING };
/** A pinned view's record id begins so (round eighty-seven, C6; $lib/browse/pins): the parked list names it. */
const PIN_RECORD = PIN_PREFIX;


/** A short, deterministic tag for a string: two 32-bit FNV-1a hashes in base 36 (up to 14 characters, [a-z0-9]). */

const byDay = (a: { d: string; id: string }, b: { d: string; id: string }) => b.d.localeCompare(a.d) || b.id.localeCompare(a.id);
const numberField = (c: Change): NumberKind | null => (c.kind === 'accession' && c.field === 'acc' ? 'accession' : c.kind === 'sowing' && c.field === 'no' ? 'sowing' : null);

/** The records whose notes carry a base, and the two field names: a plant's and a batch's notes, a species' own notes. */
type NotesKind = 'accession' | 'sowing' | 'taxon';
const NOTES_PAIR: Record<string, [string, string]> = { accession: ['notes', 'notesBase'], sowing: ['notes', 'notesBase'], taxon: ['myNotes', 'myNotesBase'] };

class Collection {
  ready = $state(false);
  /**
   * When this device's last change is dated past its clock (the clock was set back): that change's time, for a line
   * under the top bar; null otherwise (round fifty-nine). Its own changes are all shown whatever the clock says, and a
   * peer's dated after the clock waits for it, so the line says to set the clock right and that nothing is lost.
   */
  clockBehindAt = $state<number | null>(null);
  /** Whether a sync server's reading has confirmed this device's clock lately (`clockChecked()`), for the clock line's wording (round sixty). */
  clockTrusted = $state(false);
  /** Read the clock line afresh: after a load, a catch-up or a rebuild. */
  private checkClock(): void {
    const t = this.ownLatest();
    const at = t ? hlcWall(t) : 0;
    this.clockBehindAt = at > nowMs() + MAX_AHEAD_MS ? at : null;
    this.clockTrusted = clockChecked();
  }
  persisted = $state<boolean | null>(null);
  /** The last vault write that failed, as a sentence, or null once a write has succeeded again. Pages show it; the edit it describes was not stored and is not shown. */
  lastWriteError = $state<string | null>(null);
  /** The scheme this device kept in `meta` before the scheme was a synced setting; read only when the log has no setting record. */
  private state: State = new SvelteMap<string, Record_>();
  /**
   * The same records by kind, so a list of plants is built from the plants and not from a scan of every record, and a
   * watering written does not rebuild the plant list: a derived that reads one kind's map re-runs only when that kind
   * changes (round fifty-three, 1; the first reviewer's finding 26). `state` stays the map a page reads one record from.
   */
  private kinds: Record<Kind, SvelteMap<string, Record_>> = Object.fromEntries(KINDS.map((k) => [k, new SvelteMap<string, Record_>()])) as Record<Kind, SvelteMap<string, Record_>>;
  private seen = new Map<string, string>();
  /** What the last load read: the snapshot's records and the changes folded after it, or the whole log. For the sync page and the tests. */
  loaded = $state<{ from: 'log' | 'snapshot'; changes: number; snapshot?: number }>({ from: 'log', changes: 0 });
  private clock: Clock | null = null;
  private loading: Promise<void> | null = null;
  /** Every `parentId` a place has had, by HLC, so a loop can be cut back to where the place was before the move. */
  private parentHist = new Map<string, Map<string, string | null>>();

  /**
   * Changes parked by the fold: stamped more than two days (PARK_MS) past their arrival (a broken clock's), kept in the log and never
   * folded on their own, listed on their record with Apply (round fifty-two, 1). The stamps are kept in meta so a parked
   * change stays parked at every later load, whatever the clock then says; the changes themselves are gathered per fold.
   */
  parkedStamps = new Set<string>();
  private parkedByRecord = $state(new Map<string, Change[]>());
  /** Stamps the person applied or dismissed here: not listed again. */
  private parkedDone = new Set<string>();
  private hold(arrival?: number): Hold {
    return { now: nowMs(), except: this.device, arrival, parked: this.parkedStamps, onParked: (c) => this.notePark(c), clockChecked: clockChecked() };
  }
  private notePark(c: Change): void {
    this.parkedStamps.add(c.t);
    const k = recKey(c.kind, c.id);
    const list = this.parkedByRecord.get(k) ?? [];
    if (!list.some((x) => x.t === c.t)) { list.push(c); this.parkedByRecord.set(k, list); this.parkedByRecord = new Map(this.parkedByRecord); }
  }
  /**
   * Whether a parked change is still one to offer: not applied or dismissed here, and not replaced since by an edit
   * stamped past it (round sixty-one). An edit made in sight of the field after the clock was put right is stamped past
   * the field's stamp (`hlcPast`) and folds; offering the parked text it replaced with "Apply" would offer to write the
   * grower's old text over what they have just written (the clock review's 6). Read from the record, so a list on screen
   * follows each fold of it.
   */
  private stillParked(c: Change): boolean {
    if (this.parkedDone.has(c.t)) return false;
    void this.state.get(recKey(c.kind, c.id)); // the record's reactive entry: a fold of it re-runs the lists that read this
    const cur = this.seen.get(recKey(c.kind, c.id) + '\0' + c.field);
    return cur === undefined || hlcCompare(cur, c.t) < 0;
  }
  /** Parked changes for one record, latest per field, not yet applied or dismissed here; with `own`, this device's alone. */
  parkedFor(kind: Kind, id: string, own = false): Change[] {
    const list = (this.parkedByRecord.get(recKey(kind, id)) ?? []).filter((c) => this.stillParked(c) && (!own || this.isOwnStamp(c.t)));
    const latest = new Map<string, Change>();
    for (const c of list) { const h = latest.get(c.field); if (!h || hlcCompare(c.t, h.t) > 0) latest.set(c.field, c); }
    return [...latest.values()];
  }
  /** Every record with parked changes still listed, named as well as the parked values allow: the sync page lists them, since a record created under a wrong clock has no page of its own to list them on (round fifty-two, 1). */
  parkedList(): Array<{ kind: Kind; id: string; label: string; fields: string[] }> {
    const out: Array<{ kind: Kind; id: string; label: string; fields: string[] }> = [];
    for (const [k, list] of this.parkedByRecord) {
      const live = list.filter((c) => this.stillParked(c));
      if (!live.length) continue;
      const kind = live[0].kind, id = live[0].id;
      const v = (f: string) => { const c = live.filter((x) => x.field === f).sort((a, b) => hlcCompare(b.t, a.t))[0]; return c ? String(c.value ?? '') : ''; };
      const rec = this.state.get(k);
      const f = (name: string) => v(name) || (rec?.[name] != null ? String(rec[name]) : '');
      // Said as the grower knows the record, never by its internal id or its field keys (round sixty-one; the grower
      // review's 9): a photograph or a log line by its plant, a species' notes by the species.
      const plantWords = (accId: string) => { const r = accId ? this.state.get(recKey('accession', accId)) ?? this.state.get(recKey('sowing', accId)) : undefined; return r ? [r.kind === 'sowing' ? sowNo(r as unknown as Sowing) : accNo(r as unknown as Accession), String(r.taxonName ?? '')].filter(Boolean).join(' ') : ''; };
      const named = (pre: string, who: string, when: string) => `${pre}${who ? ` of ${who}` : ''}${when ? `, ${when}` : ''}`;
      const label = kind === 'accession' ? [f('acc'), f('taxonName')].filter(Boolean).join(' ') || 'A plant'
        : kind === 'sowing' ? [f('no'), f('taxonName')].filter(Boolean).join(' ') || 'A batch'
        : kind === 'location' ? f('name') || 'A space'
        : kind === 'event' ? named(`A log line (${EVENT_LABEL[f('t') as keyof typeof EVENT_LABEL] ?? (f('t') || 'an entry')})`, plantWords(f('acc')), f('d'))
        : kind === 'photo' ? named('A photograph', plantWords(f('acc') || f('sowing')), f('d') ? `taken ${f('d')}` : '')
        : kind === 'taxon' ? `Your notes on ${f('name') || 'a species'}`
        : kind === 'setting' ? (id.startsWith(KEPT_NUMBERS) ? 'The numbers kept from a replacement' : id.startsWith(PIN_RECORD) ? `A pinned view${f('label') ? ` (${f('label')})` : ''}` : id === GROWER_SETTING ? "Your grower's key and the name you sign with" : id.startsWith(OWN_PREFIX) ? `A field of your own${f('name') ? ` (${f('name')})` : ''}` : 'The numbering scheme') : 'A record';
      out.push({ kind, id, label, fields: fieldWords(kind, live) });
    }
    return out;
  }
  /** Records with parked changes still listed, for the sync page's count. */
  get parkedRecords(): number {
    let n = 0;
    for (const list of this.parkedByRecord.values()) if (list.some((c) => this.stillParked(c))) n++;
    return n;
  }
  /** Records with parked changes of this device's own still listed: what "Apply all from this device" on the Sync page applies (round sixty-two; the clock review's suggestion). */
  parkedOwn(): Array<{ kind: Kind; id: string }> {
    const out: Array<{ kind: Kind; id: string }> = [];
    for (const list of this.parkedByRecord.values()) if (list.length && list.some((c) => this.stillParked(c) && this.isOwnStamp(c.t))) out.push({ kind: list[0].kind, id: list[0].id });
    return out;
  }
  /**
   * "Apply all from this device": every record's parked changes made on this device, applied as `applyParked` applies
   * them, a peer's left as they are (round sixty-two; the clock review's suggestion: a month offline at a wrong clock meant
   * one Apply per record). Returns how many records it applied.
   */
  async applyAllOwnParked(): Promise<number> {
    let n = 0;
    for (const r of this.parkedOwn()) { await this.applyParked(r.kind, r.id, true); n++; }
    return n;
  }
  /**
   * Apply a record's parked changes as edits made now: the same values, stamped by the corrected clock, so every device
   * takes them; the parked stamps stay parked. With `own`, only this device's. A removal and a restore are one field: the
   * latest of the two by stamp is the one applied (round sixty-two; A26).
   */
  async applyParked(kind: Kind, id: string, own = false): Promise<void> {
    const list = this.parkedFor(kind, id, own);
    if (!list.length) return;
    const fields: Record<string, unknown> = {};
    for (const c of list) if (c.field !== '_deleted') fields[c.field] = c.value;
    // Applying a parked notes text is an edit made from the text on screen: its base is that text's stamp, not the base
    // the parked change carried, which the reading would take as an edit made blind (round sixty; the data review's 13).
    const pair = NOTES_PAIR[kind];
    if (pair) { delete fields[pair[1]]; if (pair[0] in fields) fields[pair[1]] = this.notesStamp(kind as NotesKind, id); }
    const del = list.filter((c) => c.field === '_deleted').sort((x, y) => hlcCompare(y.t, x.t))[0];
    if (Object.keys(fields).length) await this.put(kind, id, fields);
    if (del?.value === true) await this.remove(kind, id);
    // A parked restore is applied as a restore made now: Apply wrote nothing for it and dismissed it, and the plant stayed
    // removed on every peer while its writer showed it (round sixty-one; the clock review's 4, fuzz seed 1012).
    else if (del && this.state.get(recKey(kind, id))?._deleted) await this.restore(kind, id);
    await this.dismissParked(kind, id, own);
  }
  async dismissParked(kind: Kind, id: string, own = false): Promise<void> {
    const done = (this.parkedByRecord.get(recKey(kind, id)) ?? []).filter((c) => !own || this.isOwnStamp(c.t)).map((c) => c.t);
    for (const t of done) this.parkedDone.add(t);
    this.parkedByRecord = new Map(this.parkedByRecord);
    // Added to what is stored, not written over it: another tab's dismissals stand (round fifty-eight).
    const all = await updateMeta<string[]>('parkedDone', (had) => [...new Set([...(had ?? []), ...done])]);
    for (const t of all) this.parkedDone.add(t);
  }
  /**
   * The engine parks changes by their batch's arrival before they reach the fold: noted here so the fold never folds them
   * later. True when one of them was already folded in this tab as an ordinary change (a push whose answer was lost, a
   * change read from a file before its batch arrived): the caller folds again, as the other tabs are told to (round
   * sixty-two; the clock review's 9). A marked stamp is never parked (`isParked`), and is not stored as one.
   */
  async markParked(changes: Change[]): Promise<boolean> {
    changes = changes.filter((c) => !isPastStamp(c.t));
    if (!changes.length) return false;
    const folded = changes.some((c) => this.applied.has(c.t) && !this.heldStamps.has(c.t) && !this.parkedStamps.has(c.t));
    for (const c of changes) this.notePark(c);
    // The parked set is an input to the fold: the stamps are stored and the snapshot dropped in one transaction, and the
    // other tabs are told to fold again, since one of them may have folded the change as ordinary a moment before
    // (round fifty-four, 2; round fifty-five, 2; the first reviewer's findings 6 and 7).
    // None of them folded yet (a Merge parks the file's before it takes them in): this fold already reads them as parked,
    // so when nothing else moved the counter since it was built, it is the fold of the counter the park moved to, and its
    // snapshot can be written (round eighty-two; the independent review's 38: the Merge's snapshot was refused).
    let moved: [number, number] | null = null;
    const all = await parkStamps(changes.map((c) => c.t), true, (from, to) => { moved = [from, to]; });
    for (const t of all) if (!isPastStamp(t)) { this.parkedStamps.add(t); this.storedParked.add(t); }
    const m = moved as [number, number] | null;
    if (!folded && m && this.builtGen === m[0]) this.builtGen = m[1];
    return folded;
  }
  /**
   * The parks that are stored: verdicts by arrival (a listing's, a batch's, a file's), the same on every fold of the log.
   * A park the fold judged by this device's clock alone is a reading of the log, not a fact about it, and is not stored
   * (rule 5; round sixty-one, the clock review's 8, open since round fifty-nine): it is kept for this load, carried in the
   * snapshot's inventory with the held changes, and judged again at the next load, so a clock found wrong later parks
   * nothing for good.
   */
  private storedParked = new Set<string>();
  /**
   * The stored parks alone, never this load's clock-only ones: what the engine judges a batch's changes against, what its
   * re-fetch of this device's own batches skips, and what a backup lists as parked (round sixty-two; the clock review's 1
   * and 2, the records review's 7, A14, A16, B7). Given the in-memory set, a clock-only park reached the stored set through
   * the engine and through a file, and the writer of a far change never stored the verdict its peers stored.
   */
  get storedParks(): ReadonlySet<string> {
    return this.storedParked;
  }
  /**
   * The parked set as stored, merged into this tab's: another tab may have parked since this one read it (round fifty-five,
   * 2). A marked stamp an older build stored is not read (round sixty-two; the clock review's 8).
   */
  private async rereadParked(): Promise<void> {
    for (const t of (await getMeta<string[]>('parked')) ?? []) if (!isPastStamp(t)) { this.parkedStamps.add(t); this.storedParked.add(t); }
    for (const t of (await getMeta<string[]>('parkedDone')) ?? []) this.parkedDone.add(t);
  }
  /** Photographs whose removal this device has seen: their upload record is not trusted until the server is asked (round fifty-two, 2). */
  private photosUnverified = new Set<string>();
  private async noteUnverified(ids: string[]): Promise<void> {
    for (const id of ids) this.photosUnverified.add(id);
    const all = await updateMeta<string[]>('photosUnverified', (had) => [...new Set([...(had ?? []), ...ids])]); // another tab's notes stand (round fifty-eight)
    for (const id of all) this.photosUnverified.add(id);
  }
  unverifiedPhotos(): string[] {
    return [...this.photosUnverified];
  }
  async verifiedPhotos(ids: string[]): Promise<void> {
    if (!ids.length) return;
    for (const id of ids) this.photosUnverified.delete(id);
    const gone = new Set(ids);
    this.photosUnverified = new Set(await updateMeta<string[]>('photosUnverified', (had) => (had ?? []).filter((x) => !gone.has(x))));
  }

  /**
   * Why the collection could not be opened, as a sentence, or null (round sixty-seven; triage-66 R10, the outside
   * review's 23): with the browser's storage refused (a private window that keeps nothing, site data blocked), the load
   * rejected and Today and the example's offer stayed at "Opening…" for good. They show this instead.
   */
  failed = $state<string | null>(null);
  /**
   * A change another tab made that this tab could not read in, as a sentence, or null (round eighty-four; outside review
   * A16): the rebuild and catch-up that follow another tab's notice failed without a word, and the tab went on showing
   * the collection as it was. The layout says it, with a reload; a later reading that works puts it away.
   */
  readBehind = $state<string | null>(null);
  /** Another tab's write followed here: said when it fails, put away when one works. */
  private followOther(p: Promise<unknown>): void {
    void p.then(() => { this.readBehind = null; }, (e: unknown) => {
      console.warn('another tab\'s change could not be read here', e);
      this.readBehind = `This tab could not read a change made in another tab (${e instanceof Error ? e.message || e.name : String(e)}). Reload the page to see it.`;
    });
  }
  load(): Promise<void> {
    if (!this.loading)
      this.loading = this.loadNow().catch(async (e) => {
        // A storage opened by a newer build (a rollback, or a tab of the older build left open) is not a blocked one: the
        // collection is safe, and the newer build reaches this page soon (round 177; the review hand-off's 70, the
        // version error filed with 79's findings): it said storage "may be blocked".
        if (e instanceof Error && e.name === 'VersionError') { this.failed = VERSION_WORDS; throw e; }
        this.failed = (await storageErrorText(e).catch(() => null)) ?? `This browser refused to open the storage the collection is kept in, so it cannot be shown or changed here. Storage may be blocked for this site, or this window may keep nothing (${e instanceof Error ? e.message || e.name : String(e)}).`;
        throw e;
      });
    return this.loading;
  }
  private loadNow(): Promise<void> {
    return (async () => {
        const dev = await deviceId();
        this.deviceId = dev;
        // Each tab is its own writer: two tabs of one browser share the device but not a clock, and two clocks stamping the
        // same millisecond under one name would give two records one identity (round eight, 1). The tag is four base-36
        // characters on top of the twelve-character device, within the HLC's sixteen; the device alone still names this
        // machine to sync and to the hold rule (which matches the writer by that prefix).
        this.clock = new Clock(dev + Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => (b % 36).toString(36)).join(''));
        this.photosUnverified = new Set((await getMeta<string[]>('photosUnverified')) ?? []);
        // The fold: from the snapshot of the last one and the changes that arrived since, or, without a snapshot this
        // build can use, from the whole log (round fifty-three, 1). Either way a change stamped far ahead of this clock
        // is held, not applied (round five, 4); one two days past it is parked (round fifty-two, 1).
        // The other tabs' notices are listened for before anything is read: a replace announced during the load must not
        // be missed by the tab that is loading (round fifty-four, 2). A notice that lands before `ready` is acted on after.
        let heard: VaultNotice | null = null;
        onOtherTabWrite((what) => {
          // Another tab began or ended encrypting the collection: this tab writes in the old form, so it reloads, and takes
          // the key from that tab (round ninety-nine; docs/REVIEW-ROUND-99.md, D6).
          if (what === 'sealed') { if (typeof location !== 'undefined') location.reload(); return; }
          if (!this.ready) { if (what === 'replaced' || what === 'refold' || !heard) heard = what; return; }
          // Another tab replaced the whole collection from a file: this tab's fold is of a log that no longer exists, and a
          // note saved here would be diffed against records the new log does not have. The page reloads onto the new one.
          if (what === 'replaced') { if (typeof location !== 'undefined') location.reload(); return; }
          if (what === 'refold') { this.followOther(this.rebuild()); return; }
          if (what === 'written') this.followOther(this.catchUp());
        });
        const changes = await this.foldFromVault();
        await this.readLedger();
        // No reading of the log writes to it (round fifty-six, 3). Two records under one number are repaired where the log is
        // written anyway: after a merge (an import, a pull), when a removed plant comes back, and when the grower asks on the
        // record's page, which says the number is shared until then. A load used to write the repair (round thirty-eight,
        // R2-1); the page that answered to the first of the two for good now says so and offers the repair.
        this.ready = true;
        this.checkClock();
        void changes;
        // Changes kept apart because an older version could not read them, now read: put in the outbox for sync to send
        // (round seventy-one; the self-review's D3). The outbox only: the log is not written.
        // Read through the module, not a named import: a test's stand-in for the vault that lacks it then queues nothing.
        void import('./vault').then((v) => v.queueReadable()).then((q) => { if (q.length) for (const fn of this.listeners) fn(q); }, () => {});
        // Pixels nothing names, swept off the page's path, sync or not (round eighty-two; the independent review's 38).
        if (typeof window !== 'undefined') setTimeout(() => void this.sweepPixels().catch(() => 0), PIXEL_SWEEP_MS);
        // A plant or batch of the oldest shape has its number as its id and no `acc`/`no` field; `accNo`/`sowNo` read either,
        // which they must for files in flight. A load wrote the number as a field (round forty-one, R4); a reading of the log
        // does not write to it (round fifty-six, 3), and the reading rule is the one every page already used.
        if (heard === 'replaced') { if (typeof location !== 'undefined') location.reload(); }
        else if (heard === 'refold') this.followOther(this.rebuild());
        else if (heard === 'written') this.followOther(this.catchUp());
        // Asked, not waited for: Firefox puts the question to the person and answers only when they do, and every page that
        // waits for the load (the add form's species, a place's edit form, the example, sync, the frost watch) waited with
        // it, for good if the question was dismissed (round sixty-four; the Firefox run). Until the answer, `persisted` is
        // what the browser has already promised, read without asking. Asked only when there is something to keep: in Firefox
        // the question came to a visitor on an empty Today or My plants, and in the example, before anything was theirs to
        // keep (the first plant is asked for by GrowLayer, once).
        let answered = false;
        // And at most once a month, through the one door every ask goes through (round sixty-seven; contract C4, triage-66
        // P1): Firefox puts the question to the person every time it is asked, and the load's ask and the first plant's
        // each kept their own rule, so a grower who let it stand was asked on every page. The door writes the time before
        // the browser is asked and asks nothing in the example; null is "not asked".
        void requestPersistence(undefined, false).then((now) => { if (!answered) this.persisted = now; }, () => {});
        if (this.state.size > 0) void askToKeep('load').then((ok) => { if (ok !== null) { answered = true; this.persisted = ok; } }, () => {});
      })();
  }

  /**
   * The accession numbering scheme: a synced setting record (so every device
   * mints and repairs numbers the same way), else the default.
   */
  /**
   * Round 140 (GROWERS 34 a): the grower's key and the name they sign with, a synced setting record, so it is in the
   * backup and one person on two synced devices is one grower. Null until the first post makes one.
   */
  /** A setting record's fields as folded, or null (round 142: a report's draft and address, kept by the plant's id). */
  settingRecord(id: string): Record<string, unknown> | null {
    const r = this.state.get(recKey('setting', id));
    return r && !r._deleted ? (r as unknown as Record<string, unknown>) : null;
  }
  /** Round 207 (85.2): the grower's own fields, named, in slot order ($core/own-fields). */
  get ownFields(): OwnField[] { return ownFieldsOf((id) => this.settingRecord(id)); }
  /**
   * The slot a new field of this name takes, or null: a removed field of the same name takes its own slot back, with its
   * values; otherwise the first slot no field is named in and no plant holds a value in, so a new field never shows a
   * removed one's values under its name.
   */
  ownSlotFor(name: string): number | null {
    const named = new Set(this.ownFields.map((o) => o.slot));
    const free = [1, 2, 3, 4, 5].filter((s) => !named.has(s));
    const back = free.find((s) => { const r = this.state.get(recKey('setting', ownSettingId(s))); return !!r && !!r._deleted && typeof r.name === 'string' && foldName(r.name) === foldName(name); });
    if (back != null) return back;
    const held = (s: number) => { const k = ownKeyOf(s); for (const r of this.state.values()) if (r.kind === 'accession' && !r._deleted && ownValue(r as unknown as Record<string, unknown>, k)) return true; return false; };
    return free.find((s) => !held(s)) ?? null;
  }
  /** Names a field in its slot, or renames it: the values on the plants stay with the slot. */
  async nameOwnField(slot: number, name: string): Promise<void> {
    const id = ownSettingId(slot);
    if (this.settingRemoved(id)) await this.restore('setting', id);
    await this.put('setting', id, { name: name.trim() });
  }
  /** Removes a field's name; the plants keep their values, unshown, until a field is named in the slot again. */
  async removeOwnField(slot: number): Promise<void> { await this.remove('setting', ownSettingId(slot)); }
  get grower(): { key: string; name: string | null; usda?: string | null; koppen?: string | null } | null {
    const r = this.state.get(recKey('setting', GROWER_SETTING));
    return r && !r._deleted && typeof r.key === 'string' ? { key: r.key, name: typeof r.name === 'string' ? r.name : null, usda: typeof r.usda === 'string' ? r.usda : null, koppen: typeof r.koppen === 'string' ? r.koppen : null } : null;
  }
  /** Round 411: the name the grower signs with, read before a key is made too: until the first post the preview said "You" and "Signed null". */
  get growerName(): string | null {
    const r = this.state.get(recKey('setting', GROWER_SETTING));
    return r && !r._deleted && typeof r.name === 'string' && r.name ? r.name : null;
  }
  /** Round 187 (65.2): the zone or climate class the grower states for their site, kept with their name, read before a key is made too. */
  get growerClimate(): { usda: string | null; koppen: string | null } {
    const r = this.state.get(recKey('setting', GROWER_SETTING));
    return { usda: r && !r._deleted && typeof r.usda === 'string' && r.usda ? r.usda : null, koppen: r && !r._deleted && typeof r.koppen === 'string' && r.koppen ? r.koppen : null };
  }
  /** Round 189 (65.23): the hemisphere the grower chose on a report, kept with their name, so it is not asked again. */
  get growerHemisphere(): 'north' | 'south' | null {
    const r = this.state.get(recKey('setting', GROWER_SETTING));
    return r && !r._deleted && (r.hemisphere === 'north' || r.hemisphere === 'south') ? r.hemisphere : null;
  }
  async setGrower(fields: { key?: string; name?: string; usda?: string | null; koppen?: string | null; hemisphere?: 'north' | 'south' | null }): Promise<void> {
    await this.put('setting', GROWER_SETTING, fields);
  }
  get scheme(): NumberingScheme {
    const r = this.state.get(recKey('setting', NUMBERING_SETTING));
    const s = r && !r._deleted ? r.scheme : null;
    return isScheme(s) ? s : DEFAULT_SCHEME;
  }

  /**
   * The setting records not removed whose id begins with `prefix` (round eighty-seven, C6: the pinned views, `pin-…`,
   * $lib/browse/pins, which validates each on read). Read from the setting records' own map, so a page that lists them
   * follows each fold of them and nothing else.
   */
  settingsWith(prefix: string): Record_[] {
    const out: Record_[] = [];
    for (const r of this.kinds.setting.values()) if (!r._deleted && r.id.startsWith(prefix)) out.push(r);
    return out;
  }
  /** Whether the setting record with this id is in the log and removed: a pin unpinned, which pinning again brings back. */
  settingRemoved(id: string): boolean {
    return this.kinds.setting.get(id)?._deleted === true;
  }

  /** How many records the fold holds, removed ones included: the example's "empty" test (round sixty-seven; triage-66 V4). */
  get recordCount(): number {
    return this.state.size;
  }
  /** Whether the log holds a record with this identity, live or deleted. */
  exists(kind: Kind, id: string): boolean {
    return this.state.has(recKey(kind, id));
  }

  /** Whether the log holds this record removed (a log line removed, a plant removed): kept, and one Restore from back. */
  isRemoved(kind: Kind, id: string): boolean {
    return this.state.get(recKey(kind, id))?._deleted === true;
  }
  /** The batches that name this Pollinated line as the cross their seed came from (round eighty-seven, the stage 3 fixes; review M4). */
  batchesOfCross(eventId: string): Sowing[] {
    return this.sowings.filter((s) => s.cross === eventId);
  }

  /* ---- reads ---- */
  /**
   * The sorted lists, built once per change to the state rather than on every read (round forty-nine, 1): the plants
   * list, Today and the search each read `accessions` several times a keystroke, and each read scanned and sorted every
   * record. The arrays are shared: a reader that wants its own order copies first.
   */
  private accessionsSorted = $derived.by(() => this.live<Accession>('accession').sort((a, b) => byNumberNewest(accNo(a), accNo(b)))); // digit runs as numbers: A95, A94, A77, A9 (round sixty-three; the round-sixty grower review, 10)
  get accessions(): Accession[] {
    return this.accessionsSorted;
  }
  /**
   * Every plant record here, removed ones included: what an import asks of "already here", since a plant removed after an
   * import was added back by the next run (round sixty-seven; triage-66 R3, the outside review's 15).
   */
  allAccessions(): Accession[] {
    const out: Accession[] = [];
    for (const r of this.kinds.accession.values()) if (isComplete(r)) out.push(r as unknown as Accession);
    return out;
  }
  /** By identity, or, failing that, by the number people see (URLs and QR codes carry the identity; people type numbers). */
  accession(idOrNo: string): Accession | undefined {
    const r = this.state.get(recKey('accession', idOrNo));
    if (r && !r._deleted && isComplete(r)) return r as unknown as Accession;
    return this.live<Accession>('accession').find((a) => accNo(a) === idOrNo);
  }
  /** The vault's ledger of every number ever written on this device, read at load and after another tab writes: a replace from an older backup does not bring those numbers back into play. */
  private ledger: Record<NumberKind, Set<string>> = { accession: new Set(), sowing: new Set() };
  /** Every number ever given to a plant on this device, live, dead or replaced away: a number is never reused. */
  private takenNumbers(kind: NumberKind, withLedger = true): Set<string> {
    const out = new Set(withLedger ? this.ledger[kind] : []);
    for (const r of this.state.values()) if (r.kind === kind) out.add(kind === 'accession' ? accNo(r as unknown as Accession) : sowNo(r as unknown as Sowing));
    // The numbers a Replace kept (`KEPT_NUMBERS`), read from the log as the ledger's own: `meta['issued:…']` may then be
    // dropped and nothing given here comes back into play (round eighty-four; outside review B5). With the ledger only:
    // the repair reads the log's own numbers, the same on every device and every version (round eight, 5).
    if (withLedger) for (const r of this.kinds.setting.values()) for (const n of keptNumbers(r, kind)) out.add(n);
    return out;
  }
  /**
   * The record a Replace writes into the file's log before the switch (round eighty-four; outside review B5): every number
   * this device has given (its ledger, its records and earlier kept numbers) that the file does not carry, so a number
   * given after the file was taken stays given with the ledger in `meta` dropped. None when the file carries them all.
   */
  async keptNumbersFor(file: Change[]): Promise<Change[]> {
    if (!this.ready) await this.untilOpen();
    await this.readLedger(); // another tab may have given a number since this one read it
    const inFile: Record<NumberKind, Set<string>> = { accession: new Set(), sowing: new Set() };
    const kept: Record<NumberKind, Set<string>> = { accession: new Set(), sowing: new Set() };
    for (const c of file) {
      const k = numberField(c);
      if (k && typeof c.value === 'string') inFile[k].add(c.value);
      if (c.kind === 'setting' && c.id.startsWith(KEPT_NUMBERS) && (c.field === 'accession' || c.field === 'sowing') && Array.isArray(c.value)) for (const n of c.value) if (typeof n === 'string') kept[c.field].add(n);
    }
    const fields: Record<string, string[]> = {};
    for (const k of ['accession', 'sowing'] as NumberKind[]) {
      // Numbers given: the ledger, the numbers records carry in their field, and the numbers kept before. A record of the
      // oldest shape has its number as its id and no field; the file carries such a record whole or not at all.
      const field = k === 'accession' ? 'acc' : 'no';
      const given = new Set(this.ledger[k]);
      for (const r of this.kinds[k].values()) if (typeof r[field] === 'string') given.add(r[field] as string);
      for (const r of this.kinds.setting.values()) for (const n of keptNumbers(r, k)) given.add(n);
      const left = [...given].filter((n) => n && !inFile[k].has(n) && !kept[k].has(n)).sort();
      if (left.length) fields[k] = left;
    }
    if (!Object.keys(fields).length) return [];
    const id = `${KEPT_NUMBERS}-${this.eventId().slice(1)}`;
    return diff('setting', id, fields, undefined, this.tick);
  }
  private async readLedger(): Promise<void> {
    for (const k of ['accession', 'sowing'] as NumberKind[]) {
      const v = await getMeta<string[]>(`issued:${k}`);
      this.ledger[k] = new Set(Array.isArray(v) ? v : []);
    }
  }
  /** Another tab of this browser wrote: fold in what this tab has not seen, so its list and its next number are current. */
  /** The fold, again, from the whole log: for the rare change the vault displaced under its stamp, which the incremental fold cannot undo. */
  /** Bumped by every rebuild: a catch-up that began before one must not apply what it read over the rebuilt fold (round eighteen, 3). */
  private foldGen = 0;
  async rebuild(): Promise<void> {
    this.foldGen++;
    const gen = await foldGen();
    // The parks as stored, and nothing this tab judged by its clock before: a rebuild follows a change of the clock in
    // force, and those are judged again by the fold below (round sixty-one; rule 5).
    this.parkedStamps = new Set();
    this.storedParked = new Set();
    await this.rereadParked(); // after the counter: a park since then moves it, and the snapshot this rebuild writes is refused
    const seq = await lastArrival();
    const changes = await allChanges();
    this.foldAll(changes);
    await this.readParked();
    this.loaded = { from: 'log', changes: changes.length };
    this.lastSeq = seq;
    this.builtGen = gen;
    await this.readLedger();
    this.checkClock();
    this.foldWrite = this.saveFold(seq, gen);
  }

  /* ---- the fold and its snapshot ----
   * The fold is from the whole log once; after that it is kept as a snapshot
   * in the vault and brought up to date from the changes that arrived after
   * it, in arrival order (round fifty-three, 1; the reviewers' finding 25).
   * The snapshot is wrong, and the log folded again, when: the fold's rules
   * are not this one's (a deploy that leaves them as they were keeps the
   * snapshot; a test holds the fold's source to the rules number, round
   * fifty-seven); it is another device's; the clock
   * correction has changed since (every hold was judged by the old clock);
   * it folded a change the clock in force now would hold (`foldReach`: a
   * load that waits for a reading holds by the raw clock; round seventy,
   * triage-69 R1, IND-5);
   * the log was replaced, or a stored change displaced, or a stamp parked
   * (the vault drops it in that very transaction, and refuses a snapshot that
   * began before, and a load that finds the counter moved under it folds the
   * log instead; round fifty-four, 2). What the snapshot did not fold is
   * carried as an inventory, every stamp, not one per field: the held changes
   * are re-judged on each load and folded as they come due, and the parked
   * ones are read back so their Apply stands (round fifty-four, 2; both
   * reviewers). The snapshot is written after a load and after a rebuild, off
   * the page's path, against the counter it was read at.
   */
  /** Every stamp the fold holds (stamped too far ahead, not parked): re-judged at each load, folded when due. */
  private heldStamps = new Set<string>();
  /**
   * How many changes the fold is holding, for the pages that list records: a record that came from a device whose clock
   * runs ahead is in the log and not yet on screen, and the plants list, Today and a restore's report say so rather than
   * showing an empty list as if nothing were there (round sixty; the data review's 6, the second outside review's 3).
   */
  heldWaiting = $state(0);
  /** The field each held stamp would change (the fold's own key: record, NUL, field), so the count leaves out one an edit here has since been stamped past. */
  private heldField = new Map<string, string>();
  /**
   * The held changes still waiting to change something: not those a later edit has been stamped past (`FOLLOW_HELD_MS`),
   * which will never show, though they come due (round sixty-one; the clock review's 9: the notice said "it appears when
   * this device's date reaches it" of a change the grower had already overridden). One whose field is not known yet is
   * counted.
   */
  private stillWaiting(t: string): boolean {
    const fk = this.heldField.get(t);
    const cur = fk ? this.seen.get(fk) : undefined;
    return !cur || hlcCompare(cur, t) < 0;
  }
  /** Of these held stamps, the ones still waiting to change something: for the sync page's count, which keeps its own list. */
  stillHeld(stamps: string[]): string[] {
    return stamps.filter((t) => !this.parkedStamps.has(t) && this.stillWaiting(t));
  }
  private countHeld(): void {
    let n = 0;
    for (const t of this.heldStamps) if (this.stillWaiting(t)) n++;
    this.heldWaiting = n;
  }
  private clearFold(): void {
    this.malformedSeen = new Set();
    this.malformed = 0;
    this.state.clear();
    for (const m of Object.values(this.kinds)) m.clear();
    this.seen = new Map();
    this.applied = new Set();
    this.parentHist = new Map();
    this.born = new Map();
    this.parkedByRecord = new Map();
    this.heldStamps = new Set();
    this.heldField = new Map();
    this.heldWaiting = 0;
  }
  /**
   * Changes in the log this build cannot fold at all (no kind it knows, a reserved field, no stamp), skipped and counted
   * (round sixty-seven; triage-66 R10, the self-review's E15): one such change, put there by a bug or by hand, threw in
   * the fold, and every page stayed at "Opening your collection…" for good. Every intake (sync, a backup, a merge, a
   * local write) refuses one before it is stored; this is the log as it is. By the change's own text, so a fold read
   * twice counts it once. While there are any, no snapshot is written, so every load reads and counts them.
   */
  private malformedSeen = new Set<string>();
  malformed = $state(0);
  /** Fold `changes` onto the state that is: what comes back held goes in the inventory; what was held and is applied leaves it. */
  private applyHere(changes: Change[]): void {
    for (const c of changes) {
      if (!changeError(c, true)) continue;
      changes = changes.filter((x) => {
        if (!changeError(x, true)) return true;
        try { this.malformedSeen.add(JSON.stringify(x)); } catch { this.malformedSeen.add(String(this.malformedSeen.size)); }
        return false;
      });
      this.malformed = this.malformedSeen.size;
      console.warn(`${this.malformed} change${this.malformed === 1 ? '' : 's'} in the log could not be read and ${this.malformed === 1 ? 'was' : 'were'} skipped`);
      break;
    }
    const held = apply(this.state, changes, this.seen, this.hold());
    for (const c of changes) { this.heldStamps.delete(c.t); this.heldField.delete(c.t); }
    for (const c of held) { this.heldStamps.add(c.t); this.heldField.set(c.t, recKey(c.kind, c.id) + '\0' + c.field); }
    this.countHeld();
    for (const c of changes) { this.applied.add(c.t); this.clock?.observe(c.t); }
    this.noteParents(changes);
  }
  /** The whole log, folded from nothing. */
  private foldAll(changes: Change[]): void {
    this.clearFold();
    this.applyHere(changes);
    for (const r of this.state.values()) this.kinds[r.kind].set(r.id, r);
    this.indexAll();
  }
  /** A few changes folded onto the fold that is: the records they touch are re-set as copies, so the reactive maps notice. */
  private foldSome(changes: Change[]): void {
    if (!changes.length) return;
    this.applyHere(changes);
    this.touched(changes);
  }
  /** After apply() mutated records in place: a copy of each touched record goes into both maps, so the reactive maps notice; the indexes follow. */
  private touched(changes: Change[]): void {
    const keys = new Set(changes.map((c) => recKey(c.kind, c.id)));
    for (const k of keys) {
      const r = this.state.get(k);
      if (!r) continue;
      const copy = { ...r };
      this.state.set(k, copy);
      this.kinds[r.kind].set(r.id, copy);
    }
    this.reindex(keys);
  }
  /** The held stamps now due (not parked, not already folded past), to be fetched and folded. */
  private dueNow(): string[] {
    const hold = this.hold();
    const out: string[] = [];
    for (const t of this.heldStamps) if (!isHeld(t, hold) && !this.parkedStamps.has(t)) out.push(t);
    return out;
  }
  /** The fold at load: from the snapshot and what arrived after it, or from the whole log. Returns the changes read, for the passes that look at them. */
  private async foldFromVault(): Promise<Change[]> {
    const gen = await foldGen();
    // The parked set after the counter: a park between the two moves the counter, and whatever this load builds is then refused as a snapshot (round fifty-five, 2; the first reviewer's finding 7).
    this.parkedStamps = new Set();
    this.storedParked = new Set();
    this.parkedDone = new Set();
    await this.rereadParked();
    const seq = await lastArrival(); // before anything is read: a change stored after this number is folded again next time, which is harmless; one stored before it is in what is read
    const had = await readFold().catch(() => undefined /* a snapshot that cannot be read is no snapshot: the whole log is folded instead */);
    const f = had?.fold;
    // Keyed by the stored correction and whether a reading confirms it, not by the clock in force (round sixty-nine;
    // triage-68 R2, R46-17): a load waits for a reading before a large correction is in force, and a snapshot keyed by
    // the clock in force was never read on a device still days slow, so every load folded the whole log.
    // And by the clock the fold holds by now (round seventy; triage-69 R1, IND-5): a snapshot holds what its fold did not
    // hold, and a clock in force since put back (a load that waits for a reading, which stamps and holds by the raw clock)
    // would hold some of it. Such a snapshot is not read: the log is folded, so dropping it never changes the collection.
    const clock = clockStored();
    const usable = !!f && f.rules === FOLD_RULES && f.device === this.deviceId && f.offset === clock.offset && (f.checked ?? false) === clock.checked && typeof f.reach === 'number' && f.reach <= nowMs() + MAX_AHEAD_MS && had.gen === gen && Array.isArray(f.records) && Array.isArray(f.seen) && Array.isArray(f.born) && Array.isArray(f.parents) && Array.isArray(f.held);
    if (f && usable) {
      try {
        const got = await this.fromFold(f, gen);
        if (got) return got;
      } catch (e) {
        console.warn('the fold snapshot could not be read; folding the log', e); // a damaged snapshot is a slower load, never a lost collection
      }
    }
    const changes = await allChanges();
    this.foldAll(changes);
    await this.readParked();
    this.loaded = { from: 'log', changes: changes.length };
    this.lastSeq = seq;
    this.builtGen = gen;
    this.foldWrite = this.saveFold(seq, gen);
    return changes;
  }
  /** The snapshot restored and brought up to date; null when the log changed under it (the counter moved), in which case nothing of it is kept. */
  private async fromFold(f: FoldSnapshot, gen: number): Promise<Change[] | null> {
    this.clearFold();
    for (const r of f.records as Record_[]) {
      // A record of a kind this build does not know, or one that is not a record, makes the snapshot unreadable as a whole:
      // the log is folded instead. Skipping it left the record out of a snapshot load and in a whole-log one (round fifty-five, 2; the second reviewer's finding 3).
      if (!r || typeof r !== 'object' || typeof r.id !== 'string' || typeof r._t !== 'string' || !(r.kind in this.kinds)) throw new Error(`the snapshot holds a record this build cannot read (${String(r?.kind)})`);
      this.state.set(recKey(r.kind, r.id), r);
      this.kinds[r.kind].set(r.id, r);
    }
    if (f.seen.length % 2 || f.born.length % 2 || f.seen.some((x) => typeof x !== 'string')) throw new Error('the snapshot\'s stamp map is not pairs of strings');
    for (let i = 0; i + 1 < f.seen.length; i += 2) this.seen.set(f.seen[i], f.seen[i + 1]);
    for (let i = 0; i + 1 < f.born.length; i += 2) this.born.set(f.born[i], f.born[i + 1]);
    for (const [id, hist] of f.parents) this.parentHist.set(id, new Map(hist));
    for (const t of f.held) this.heldStamps.add(t);
    if (f.last) this.clock?.observe(f.last);
    // The tail, with the counter as it is in the same transaction: a replace or a displaced change since the counter was
    // read means the rows after `seq` are another log's, and the snapshot is dropped on the floor (round fifty-four, 2).
    const tail = await arrivalsAfter(f.seq);
    if (tail.gen !== gen) { this.clearFold(); return null; }
    const due = this.dueNow();
    const changes = [...(due.length ? await changesByKeys(due) : []), ...tail.changes];
    this.indexAll();
    this.foldSome(changes);
    // The fields of the held changes the snapshot named, read back, so the count leaves out those already overridden
    // (round sixty-one): few, and read only when there are any.
    const unknown = [...this.heldStamps].filter((t) => !this.heldField.has(t));
    if (unknown.length) for (const c of await changesByKeys(unknown)) this.heldField.set(c.t, recKey(c.kind, c.id) + '\0' + c.field);
    this.countHeld();
    await this.readParked();
    this.loaded = { from: 'snapshot', changes: tail.changes.length, snapshot: f.changes };
    this.lastSeq = tail.seq;
    this.builtGen = gen;
    // A tail that has grown long is folded into a fresh snapshot, under the number of the tail it folded: written under the
    // old one, every later load folded the same tail again and rewrote the whole snapshot (round fifty-five, 2; both reviewers).
    if (tail.changes.length >= FOLD_REFRESH) this.foldWrite = this.saveFold(tail.seq, gen, f.changes + tail.changes.length);
    else void touchFold(FOLD_RULES); // this shell is open and reads these rules: an older one must not take the snapshot over (round fifty-nine)
    return changes;
  }
  /** The parked changes, read back by their stamps so each record's Apply stands after any load (round fifty-four, 2): few, and never in the snapshot's records. */
  private async readParked(): Promise<void> {
    // Every parked stamp, dismissed ones too: the record's parked list is read whole, and the lists filter the dismissed
    // out themselves (round fifty-five, 2; the first reviewer's finding 9).
    const want = [...this.parkedStamps];
    if (!want.length) return;
    for (const c of await changesByKeys(want)) this.notePark(c);
  }
  /** The last snapshot write, for the sync page's account and the tests; resolves false when the vault refused it or there was nothing to write. */
  private foldWrite: Promise<boolean> | null = null;
  /** The vault's fold counter the fold in memory was built against (at the load, or the last rebuild): a snapshot is written only against it. */
  private builtGen = 0;
  /**
   * Write the fold as it is now as the snapshot, off the page's path (round sixty-seven; triage-66 R13, V5): after an
   * import, a merge from a backup and the example's seed, so the next load reads the snapshot and the few changes after
   * it, not every change since the last snapshot one by one (a load wrote a fresh one only past 1,000). Refused, and
   * false, when the log changed under the fold since it was built (the vault's counter moved).
   */
  saveSnapshot(): Promise<boolean> {
    if (!this.ready) return Promise.resolve(false);
    return (this.foldWrite = this.saveFold(this.lastSeq, this.builtGen));
  }
  get snapshotWritten(): Promise<boolean> {
    return this.foldWrite ?? Promise.resolve(false);
  }
  /**
   * The wall of the latest stamp the fold took that a clock could hold (round seventy; triage-69 R1, IND-5): a peer's, not
   * one made past another (`isPastStamp`), which are never held, and not this device's, which the hold excepts. A
   * snapshot is read only by a clock that holds none of what it folded (`foldFromVault`), so a load from it and a fold of
   * the whole log come out the same under any clock: a stamp the snapshot holds is judged again at each load. Only the
   * stamps each field and the record's removal came to count: one that lost its field to a later stamp changes nothing,
   * held or not. 0 when there is none.
   */
  private foldReach(): number {
    let reach = 0;
    for (const [k, t] of this.seen) {
      if (k.includes('\0held\0') || typeof t !== 'string' || t.length <= 18 || t[13] !== '-') continue; // a removal's '1' and '0' sit beside the stamps
      if (isPastStamp(t) || t.slice(t.lastIndexOf('-') + 1).startsWith(this.deviceId)) continue; // this device's: as `isHeld` reads the writer
      const w = hlcWall(t);
      if (w > reach) reach = w;
    }
    return reach;
  }
  /** Write the fold as it is to the vault, against the arrival number and the counter read before it was built; refused by the vault if the log changed under it. */
  private async saveFold(seq: number, gen: number, folded = this.applied.size): Promise<boolean> {
    if (this.malformedSeen.size) return false; // every load reads the log, and counts what it skipped (round sixty-seven; triage-66 R10)
    try {
      // Copies: the store clones at its put, after an await, and a fold in between mutates records in place (the second reviewer's finding 15).
      const records = [...this.state.values()].map((r) => ({ ...r }));
      const seen: string[] = [];
      for (const [k, v] of this.seen) seen.push(k, v);
      const born: string[] = [];
      for (const [k, v] of this.born) born.push(k, v);
      const parents: FoldSnapshot['parents'] = [...this.parentHist].map(([id, m]) => [id, [...m]]);
      // The newest stamp folded, not held: the clock observes it at the next load (a held stamp is far ahead and would be ignored).
      let last = '';
      for (const [k, v] of this.seen) if (!k.includes('\0held\0') && hlcCompare(v, last) > 0) last = v;
      // The inventory: the held stamps, and the ones this fold parked by its clock alone, which are not stored (rule 5) and
      // are judged again at the next load (round sixty-one).
      const held = [...this.heldStamps, ...[...this.parkedStamps].filter((t) => !this.storedParked.has(t))];
      const clock = clockStored(); // the snapshot's key (`foldFromVault`)
      return await writeFold({ rules: FOLD_RULES, build: buildVersion, device: this.deviceId, offset: clock.offset, checked: clock.checked, reach: this.foldReach(), seq, records, seen, born, parents, held, last, changes: folded }, gen);
    } catch {
      return false; // a snapshot that could not be written is a slower load next time, nothing more
    }
  }

  /**
   * Another tab of this browser wrote: the changes that arrived after the last this tab folded, in arrival order, so its
   * list and its next number are current. This tab's own writes move the frontier as they are stored (round fifty-four, 2),
   * so no set of every stamp in the log is needed to tell them apart.
   */
  private lastSeq = 0;
  private async catchUp(): Promise<void> {
    if (!this.ready) return;
    const gen = this.foldGen;
    const got = await arrivalsAfter(this.lastSeq);
    await this.readLedger();
    if (gen !== this.foldGen) return; // a rebuild landed meanwhile: it read the same log and more; what was read here would put a displaced change back
    this.lastSeq = Math.max(this.lastSeq, got.seq);
    const changes = got.changes.filter((c) => !this.applied.has(c.t));
    if (!changes.length) return;
    this.foldSome(changes);
    this.checkClock();
  }
  isNumberTaken(no: string): boolean {
    return this.takenNumbers('accession').has(no.trim());
  }
  /**
   * A record that is here, not removed, and not whole, by its number or id: which required fields it waits for (round
   * thirty-seven, R1-4). By `accNo`/`sowNo`, so a plant whose number is its id (the oldest shape) is found too; batches and
   * places as well as plants (round thirty-eight, R1-3).
   */
  waiting(kind: 'accession' | 'sowing' | 'location', idOrNo: string): { id: string; missing: string[]; parked: boolean } | undefined {
    const want = idOrNo.trim();
    for (const r of this.state.values()) {
      if (r.kind !== kind || r._deleted || isComplete(r)) continue;
      const no = kind === 'accession' ? accNo(r as unknown as Accession) : kind === 'sowing' ? sowNo(r as unknown as Sowing) : null;
      if (r.id === want || no === want) return { id: r.id, missing: REQUIRED_FIELDS[kind].filter((f) => r[f] == null), parked: this.missingParked(r) };
    }
    return undefined;
  }
  /**
   * Whether every field a record waits for has a parked change still offered: the record was made while this device's
   * clock was wrong, and Apply brings it back. It is not waiting for a newer version of the app, and is not counted or
   * said as one (round sixty-two; the clock review's 3: a plant made while a year fast and edited after the clock was put
   * right was said to "wait for a field from a newer version of the app").
   */
  private missingParked(r: Record_): boolean {
    const missing = (REQUIRED_FIELDS[r.kind] ?? []).filter((f) => r[f] == null);
    if (!missing.length) return false;
    const parked = new Set(this.parkedFor(r.kind, r.id).map((c) => c.field));
    return missing.every((f) => parked.has(f));
  }
  /**
   * A removed plant, by its identity first, then by its number: its record stays in the log, and it can be brought back
   * (round twenty-six, 4). By identity first since round sixty-one (the records review's 2): a label's code carries the
   * identity, and looked up by number alone, the grower's own removed plant read as a stranger's label, and one whose
   * number another plant has since taken could not be brought back at all once the Undo had gone.
   */
  removedAccession(idOrNo: string): Accession | undefined {
    const x = idOrNo.trim();
    const own = this.state.get(recKey('accession', x));
    if (own && own._deleted) return own as unknown as Accession;
    for (const r of this.state.values()) if (r.kind === 'accession' && r._deleted && accNo(r as unknown as Accession) === x) return r as unknown as Accession;
    return undefined;
  }
  /** An identity for a new record: unique per change on every device (wall time, counter, device tag), never shown. */
  private newId(prefix: 'r' | 's'): string {
    return prefix + this.eventId().slice(1);
  }
  /**
   * Events and photographs grouped by plant, built once per change to the
   * state rather than once per plant per render: a list of a thousand plants
   * asks for each plant's last watering several times a keystroke, and a
   * scan of every record each time is seconds on a phone.
   */
  // Kept up to date per record touched rather than rebuilt from every event on every write (round fifty-three, 1): a
  // watering re-sorts one plant's lines, not a hundred thousand. The map is replaced (a shallow copy) so a derived that
  // reads it re-runs; the lists of plants not touched are shared with the map before.
  private eventsByAcc = $state.raw(new Map<string, PlantEvent[]>());
  private photosByAcc = $state.raw(new Map<string, Photo[]>());
  /** Which plant each event's and photo's record was filed under, so an edit that moves it is taken out of the old list. */
  private filedUnder = new Map<string, string>();
  private indexAll(): void {
    const ev = new Map<string, PlantEvent[]>();
    for (const e of this.live<PlantEvent>('event')) (ev.get(e.acc) ?? ev.set(e.acc, []).get(e.acc)!).push(e);
    for (const list of ev.values()) list.sort(byDay);
    const ph = new Map<string, Photo[]>();
    for (const p of this.live<Photo>('photo')) { const k = p.acc ?? ''; (ph.get(k) ?? ph.set(k, []).get(k)!).push(p); }
    for (const list of ph.values()) list.sort(byDay);
    this.filedUnder = new Map();
    for (const [acc, list] of ev) for (const e of list) this.filedUnder.set(recKey('event', e.id), acc);
    for (const [acc, list] of ph) for (const p of list) this.filedUnder.set(recKey('photo', p.id), acc);
    this.eventsByAcc = ev;
    this.photosByAcc = ph;
  }
  private reindex(keys: Set<string>): void {
    let ev: Map<string, PlantEvent[]> | null = null, ph: Map<string, Photo[]> | null = null;
    for (const k of keys) {
      const r = this.state.get(k);
      if (!r || (r.kind !== 'event' && r.kind !== 'photo')) continue;
      const map = r.kind === 'event' ? (ev ??= new Map(this.eventsByAcc)) : (ph ??= new Map(this.photosByAcc));
      const was = this.filedUnder.get(k);
      if (was !== undefined) {
        const list = (map.get(was) ?? []).filter((x) => x.id !== r.id);
        if (list.length) map.set(was, list as never); else map.delete(was);
        this.filedUnder.delete(k);
      }
      if (r._deleted || !isComplete(r)) continue;
      const acc = r.kind === 'event' ? String(r.acc) : String(r.acc ?? '');
      const list = [...(map.get(acc) ?? []), r as never];
      list.sort(byDay);
      map.set(acc, list as never);
      this.filedUnder.set(k, acc);
    }
    if (ev) this.eventsByAcc = ev;
    if (ph) this.photosByAcc = ph;
  }
  /** A plant's (or batch's) events, newest first, one number repair said once (`onceEach`; round sixty-three). */
  events(acc: string): PlantEvent[] {
    const list = this.eventsByAcc.get(acc);
    if (!list) return [];
    const once = onceEach(list);
    const sib = renumberSiblings(once);
    if (!sib) return once;
    const r = this.state.get(recKey('accession', acc)) ?? this.state.get(recKey('sowing', acc));
    const now = r ? (r.kind === 'sowing' ? sowNo(r as unknown as Sowing) : accNo(r as unknown as Accession)) : null;
    if (now === null) return once;
    const shown = new Set<PlantEvent>();
    const groups = new Map<string, PlantEvent[]>();
    for (const [e, x] of sib) (groups.get(x.from) ?? groups.set(x.from, []).get(x.from)!).push(e);
    for (const list of groups.values()) {
      const current = list.filter((e) => sib.get(e)!.to === now);
      // The number changed by hand since, no repair's "to" is the number now, and every note was hidden (round sixty-nine;
      // triage-68 R6, the self-review's D5). The repair that happened is the one whose number change won the field
      // before the hand change: the latest, which its note's first stamp says (`born`), as it sits beside that change.
      for (const e of current.length ? current : [this.latestRepair(list)]) shown.add(e);
    }
    return once.filter((e) => !sib.has(e) || shown.has(e) || sib.get(e)!.chained);
  }
  /**
   * Of repair notes sharing a "from", the one whose repair's number change was the latest. A repair writes its number
   * change and its note in one commit, under one writer and one wall, the change first (`repairNumbers`), so their order
   * is their notes' first stamps' order.
   */
  private latestRepair(list: PlantEvent[]): PlantEvent {
    const first = (e: PlantEvent) => this.born.get(recKey('event', e.id)) ?? '';
    return list.reduce((a, b) => (hlcCompare(first(b), first(a)) > 0 ? b : a));
  }
  /**
   * The other lines saying the same number repair as the event `id` (`onceEach`), removed or not as asked: a line shown
   * once is removed and brought back with its twins, or removing it showed the twin it stood for (round sixty-three).
   */
  private renumberTwins(id: string, removed: boolean): string[] {
    const e = this.state.get(recKey('event', id)) as unknown as PlantEvent | undefined;
    if (!e || !isRenumberNote(e)) return [];
    const out: string[] = [];
    for (const r of this.kinds.event.values()) {
      const x = r as unknown as PlantEvent;
      if (r.id !== id && !!r._deleted === removed && x.acc === e.acc && isRenumberNote(x) && x.note === e.note) out.push(r.id);
    }
    return out;
  }
  /**
   * The day to show for each line of a record whose date the app took from a stamp placed past another (`isPastStamp`):
   * the number repair's note on a record whose latest stamp is marked is dated by that record's clock-read stamps, and its
   * stamp says only where it sits. Such a line written since round sixty-three carries its recorded time (`w`), and the
   * day shown is that time's: the day the repair was written (round sixty-three; outside review B9). A line without one
   * reads as before; a date the grower gave is never replaced. By event id.
   */
  async recordedLineDates(acc: string): Promise<Map<string, string>> {
    const want = new Map<string, string>(); // stamp of the line's date -> the line
    for (const e of this.events(acc)) {
      const t = this.seen.get(recKey('event', e.id) + '\0d');
      // Only the repair writes a date it derived from stamps, under its own writer tag ('zz', which no device id starts with).
      if (t && isPastStamp(t) && hlcDecode(t).device.startsWith('zz')) want.set(t, e.id);
    }
    const out = new Map<string, string>();
    if (!want.size) return out;
    for (const [t, w] of await this.recordedTimes([...want.keys()])) out.set(want.get(t)!, localDate(new Date(w)));
    return out;
  }
  /** The recorded times (`w`) of those of `stamps` that are marked and carry one, read from the log: what the app shows for a marked change's time (round sixty-three). */
  async recordedTimes(stamps: string[]): Promise<Map<string, number>> {
    const marked = stamps.filter(isPastStamp);
    if (!marked.length) return new Map();
    return new Map((await changesByKeys(marked)).filter((c) => isRecordedTime(c.w, c.t)).map((c) => [c.t, c.w as number])); // within sane bounds (round sixty-seven; triage-66 R9)
  }
  private taxaLive = $derived.by(() => this.live<Taxon>('taxon'));
  get taxa(): Taxon[] {
    return this.taxaLive;
  }
  taxon(id: string): Taxon | undefined {
    const r = this.state.get(recKey('taxon', id));
    return r && !r._deleted && isComplete(r) ? (r as unknown as Taxon) : undefined;
  }
  /** Keep a species on your list without a plant of it (or stop). Diffed like any other write, so sync carries it unchanged. */
  async follow(slug: string, name: string, gbifKey: number | null | undefined, on: boolean): Promise<void> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    await this.put('taxon', slug, { name, gbifKey: gbifKey ?? null, followed: on || null });
  }
  /** Your species: every kind you grow or follow, by slug. */
  get mySpecies(): Map<string, MySpecies> {
    return mySpeciesOf(this.live<Accession>('accession'), this.live<Taxon>('taxon'));
  }
  /* ---- locations ---- */
  private locationsSorted = $derived.by(() => this.live<Location>('location').sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0) || a.name.localeCompare(b.name)));
  get locations(): Location[] {
    return this.locationsSorted;
  }
  location(id: string): Location | undefined {
    const r = this.state.get(recKey('location', id));
    return r && !r._deleted && isComplete(r) ? (r as unknown as Location) : undefined;
  }
  /**
   * The tree as it is shown, derived from the log so every device draws the
   * same one: each live node's effective parent. A parent that was removed is
   * skipped to the nearest live ancestor. A loop (two devices moving places
   * into each other while offline, or a place whose parent is itself) is cut
   * at its lowest id: that node goes back under the parent it had before the
   * move when that place is still live and outside the loop; otherwise it
   * becomes a root and is flagged as needing a home, so the person can move it.
   */
  /** The shown tree, built once per change to the state: every place name on a list of plants walked it afresh (round forty-nine, 1). */
  private shownTree = $derived.by(() => this.buildTree());
  private tree(): { parent: Map<string, string | null>; needsHome: Set<string> } {
    return this.shownTree;
  }
  private buildTree(): { parent: Map<string, string | null>; needsHome: Set<string> } {
    const parent = new Map<string, string | null>();
    const needsHome = new Set<string>();
    const live = this.live<Location>('location');
    const liveIds = new Set(live.map((l) => l.id));
    const selfLoops: string[] = [];
    for (const l of live) {
      const r = this.rawParent(l);
      parent.set(l.id, r.parent);
      if (r.loop) selfLoops.push(l.id);
    }
    /** Does walking up from `from` reach `target`? (Bounded: a damaged chain cannot spin.) */
    const reaches = (from: string, target: string): boolean => {
      const seen = new Set<string>();
      let cur: string | null = from;
      while (cur && !seen.has(cur)) {
        if (cur === target) return true;
        seen.add(cur);
        cur = parent.get(cur) ?? null;
      }
      return false;
    };
    const cut = (root: string, loop: string[]) => {
      parent.set(root, null);
      const back = this.prevParent(root);
      if (back && liveIds.has(back) && !loop.includes(back) && !reaches(back, root)) parent.set(root, back);
      else needsHome.add(root);
    };
    for (const id of [...selfLoops].sort()) cut(id, [id]);
    const done = new Set<string>();
    // Walked in id order, so two interlocking loops are found and cut the same way on every device, whatever order the records entered memory (round fifty-two, 4; the first reviewer's finding 12).
    for (const l of [...live].sort((a, b) => a.id.localeCompare(b.id))) {
      if (done.has(l.id)) continue;
      const path: string[] = [];
      let cur: string | null = l.id;
      while (cur && !done.has(cur) && !path.includes(cur)) {
        path.push(cur);
        cur = parent.get(cur) ?? null;
      }
      if (cur && !done.has(cur)) {
        const loop = path.slice(path.indexOf(cur));
        cut([...loop].sort()[0], loop);
      }
      for (const p of path) done.add(p);
    }
    return { parent, needsHome };
  }
  /** A live node's parent by the raw chain (through removed nodes), and whether that chain comes back to the node itself. */
  private rawParent(l: Location): { parent: string | null; loop: boolean } {
    const seen = new Set<string>([l.id]);
    let cur = l.parentId ?? null;
    while (cur) {
      if (cur === l.id) return { parent: null, loop: true };
      const r = this.state.get(recKey('location', cur));
      if (!r) return { parent: null, loop: false };
      if (!r._deleted && isComplete(r)) return { parent: cur, loop: false }; // an incomplete place is walked past like a removed one (round thirty-five, R1-2)
      if (seen.has(cur)) return { parent: null, loop: false };
      seen.add(cur);
      cur = (r.parentId as string | null | undefined) ?? null;
    }
    return { parent: null, loop: false };
  }
  /** Remember every parentId a place has been given, so a cut loop can fall back to the previous one. Same on every device: it is read from the log, not from arrival order. */
  /** The earliest stamp seen for each record: the day it was made, for an id that does not carry it. */
  private born = new Map<string, string>();
  /**
   * Photographs (not papers) made after an instant, in ms (round 177; the review hand-off's 70.1 and 70.4): "4 photographs
   * since" the last backup. A photograph's moment is its id's, else its first change's; a removed one is not counted.
   */
  photosSince(ms: number): number {
    let n = 0;
    for (const r of this.kinds.photo.values()) {
      if (r._deleted || attachmentOf(r)) continue;
      const fromId = parseInt(r.id.slice(1, 9), 36);
      const t = Number.isFinite(fromId) && fromId > 1_000_000_000_000 && fromId < 4_000_000_000_000 ? fromId : (() => { const b = this.born.get(recKey('photo', r.id)); return b ? hlcWall(b) : 0; })();
      if (t > ms) n++;
    }
    return n;
  }
  /** The local day a record was made: the day in its id, else its first change. */
  madeOn(kind: Kind, id: string): string | null {
    const k = recKey(kind, id);
    const fromId = madeOn(id);
    if (fromId) return fromId;
    const t = this.born.get(k);
    return t ? localDate(new Date(hlcWall(t))) : null;
  }
  /** The local day a field was last set, from its own change (round 378); null where the log holds none, or where its stamp was placed past another and says no day (`isPastStamp`). */
  setOn(kind: Kind, id: string, field: string): string | null {
    void this.state.get(recKey(kind, id)); // reactive on the record, as `stillParked`
    const t = this.seen.get(recKey(kind, id) + '\0' + field);
    return t && !isPastStamp(t) ? localDate(new Date(hlcWall(t))) : null;
  }
  /** The stamp of a field's last change, to order two statements of one day (round 394: the pot on a line, the pot on the plant). */
  stampOf(kind: Kind, id: string, field: string): string | null {
    void this.state.get(recKey(kind, id));
    return this.seen.get(recKey(kind, id) + '\0' + field) ?? null;
  }
  private noteParents(changes: Iterable<Change>): void {
    for (const c of changes) {
      const k = recKey(c.kind, c.id);
      const b = this.born.get(k);
      if (!b || hlcCompare(c.t, b) < 0) this.born.set(k, c.t);
      if (c.kind !== 'location' || c.field !== 'parentId') continue;
      let m = this.parentHist.get(c.id);
      if (!m) this.parentHist.set(c.id, (m = new Map()));
      m.set(c.t, typeof c.value === 'string' ? c.value : null);
    }
  }
  /** The parent a place had before its latest move, or undefined when it has had only one. */
  private prevParent(id: string): string | null | undefined {
    const m = this.parentHist.get(id);
    if (!m || m.size < 2) return undefined;
    const ts = [...m.keys()].sort(hlcCompare);
    return m.get(ts[ts.length - 2]);
  }
  /** `id` itself when it is a live place, else its nearest live ancestor by the raw parent chain (through removed nodes), else null. */
  private nearestLive(id: string | null | undefined, from?: string): string | null {
    const seen = new Set<string>(from ? [from] : []);
    let cur = id ?? null;
    while (cur && !seen.has(cur)) {
      const r = this.state.get(recKey('location', cur));
      if (!r) return null;
      if (!r._deleted && isComplete(r)) return cur;
      seen.add(cur);
      cur = (r.parentId as string | null | undefined) ?? null;
    }
    return null;
  }
  /** Where a plant or sowing with this locationId is shown: the place itself, or, if it was removed, the nearest place above it. */
  placeOf(locationId: string | null | undefined): string | null {
    return this.nearestLive(locationId);
  }
  /** A place cut free from a loop, waiting to be put somewhere. */
  needsHome(id: string): boolean {
    return this.tree().needsHome.has(id);
  }
  children(parentId: string | null): Location[] {
    const { parent } = this.tree();
    return this.locations.filter((l) => (parent.get(l.id) ?? null) === parentId);
  }
  /** Root → node, along the shown tree; a removed node's path is that of the nearest place above it. */
  locationPath(id: string): Location[] {
    const { parent } = this.tree();
    const out: Location[] = [];
    let cur = this.location(this.placeOf(id) ?? '');
    const seen = new Set<string>();
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      out.unshift(cur);
      const p = parent.get(cur.id);
      cur = p ? this.location(p) : undefined;
    }
    return out;
  }
  locationName(id: string): string {
    return this.locationPath(id).map((l) => l.name).join(' › ');
  }
  /** Every node under `id`, including itself. Cycle-safe: a damaged log cannot make this spin. */
  subtree(id: string): string[] {
    const out = [id];
    const seen = new Set(out);
    for (let i = 0; i < out.length; i++)
      for (const c of this.children(out[i]))
        if (!seen.has(c.id)) {
          seen.add(c.id);
          out.push(c.id);
        }
    return out;
  }
  /** Would putting `id` under `parentId` make a loop? (Its own descendant, or itself.) */
  wouldCycle(id: string, parentId: string | null | undefined): boolean {
    if (!parentId) return false;
    if (parentId === id) return true;
    return this.subtree(id).includes(parentId);
  }
  /** Move a node; refused when it would make a loop. */
  async moveLocation(id: string, parentId: string | null): Promise<void> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    this.checkMove(id, parentId);
    await this.put('location', id, { parentId });
  }
  /** What a move must satisfy, for a caller that writes the new parent with the rest of an edit in one commit (round fifty-one, 3). */
  checkMove(id: string, parentId: string | null): void {
    if (this.wouldCycle(id, parentId)) throw new Error('A space cannot be put inside itself.');
    if (parentId && !this.location(parentId)) throw new Error('That parent space does not exist.');
  }
  /** Conditions as they apply at a node: the nearest ancestor's value wins for anything the node leaves null. */
  conditions(id: string): { indoor: boolean | null; indoorByKind: boolean; floorC: number | null; floorHeld: boolean; floorRoom: boolean; ppfd: number | null; lightHours: number | null; lat: number | null; lon: number | null; altM: number | null; waterDays: number | null; dryMonths: number[] | null; from: Record<string, string> } {
    const path = this.locationPath(id).reverse(); // node first
    const pick = <K extends keyof Location>(k: K): { v: Location[K] | null; from: string } => {
      for (const l of path) if (l[k] != null) return { v: l[k], from: l.name };
      return { v: null, from: '' };
    };
    const from: Record<string, string> = {};
    const g = <K extends keyof Location>(k: K) => {
      const r = pick(k);
      if (r.from) from[k as string] = r.from;
      return r.v as Location[K] | null;
    };
    // The floor's kind comes from the place that supplied the floor, not from a nearer one that set only the kind.
    const floorFrom = path.find((l) => l.floorC != null);
    const ind = indoorAlong(path);
    if (ind.from) from.indoor = ind.from;
    return { indoor: ind.v, indoorByKind: ind.byKind, floorC: g('floorC') as number | null, floorHeld: !!floorFrom?.floorHeld, floorRoom: !!floorFrom?.floorRoom && !floorFrom.floorHeld, ppfd: g('ppfd') as number | null, lightHours: g('lightHours') as number | null, lat: g('lat') as number | null, lon: g('lon') as number | null, altM: g('altM') as number | null, waterDays: g('waterDays') as number | null, dryMonths: g('dryMonths') as number[] | null, from };
  }
  /** Growing plants at a node (deep: including every node beneath it). A plant whose own place was removed counts at the nearest place above it. */
  plantsAt(id: string, deep = true): Accession[] {
    const ids = new Set(deep ? this.subtree(id) : [id]);
    return this.accessions.filter((a) => a.status === 'growing' && a.locationId && ids.has(this.placeOf(a.locationId) ?? ''));
  }
  /** A new place. Its identity is minted, never derived from the name: two shelves called "Shelf 1" in different rooms are two places. */
  async addLocation(l: Omit<Location, 'id'> & { id?: string }): Promise<Location> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    if (l.parentId && !this.location(l.parentId)) throw new Error('The space it was to go inside is no longer here (removed in another tab, or by sync). Choose another.'); // said in the picker (round sixty-seven; triage-66 R12)
    const id = l.id ?? 'l' + this.eventId().slice(1);
    const rec: Location = { ...l, id };
    await this.put('location', id, rec as unknown as Record<string, unknown>);
    return rec;
  }
  /** Removing a node moves its plants, sowings and children up to its parent as shown (never the raw `parentId`, which in a cut loop points back into it); nothing is orphaned. */
  async removeLocation(id: string): Promise<{ plants: number; batches: number; places: number; to: string | null }> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    const node = this.location(id);
    if (!node) return { plants: 0, batches: 0, places: 0, to: null };
    const parent = this.tree().parent.get(id) ?? null;
    const toName = parent ? this.locationName(parent) : null;
    const changes: Change[] = [];
    const out = { plants: 0, batches: 0, places: 0, to: toName };
    for (const c of this.children(id)) { changes.push({ t: this.tick(), kind: 'location', id: c.id, field: 'parentId', value: parent }); out.places++; }
    // Each growing plant moved up gets a Move line, so its timeline says where it went and why (round twenty-three, 2);
    // a dead or archived plant is refiled without a line. A plant is found through `placeOf`, so one filed under a place
    // already removed elsewhere (an offline move on another device) is carried up too, not left pointing at nothing
    // (round twenty-four, 4).
    const when = localDate();
    for (const a of this.accessions) if (a.locationId && this.placeOf(a.locationId) === id) {
      changes.push({ t: this.tick(), kind: 'accession', id: a.id, field: 'locationId', value: parent });
      if (a.status !== 'growing') continue;
      const eid = this.eventId();
      changes.push(...diff('event', eid, { id: eid, acc: a.id, d: when, t: 'move', note: parent ? `to ${toName} (${node.name} was removed)` : `${node.name} was removed; no space now`, auto: true } as unknown as Record<string, unknown>, undefined, this.tick));
      out.plants++;
    }
    for (const s of this.sowings) if (s.locationId && this.placeOf(s.locationId) === id) { changes.push({ t: this.tick(), kind: 'sowing', id: s.id, field: 'locationId', value: parent }); out.batches++; }
    changes.push({ t: this.tick(), kind: 'location', id, field: '_deleted', value: true });
    await this.commit(changes);
    return out;
  }

  /** Plants removed together, as Remove removes one, in one commit (round 181; the review hand-off's 75.6: select mode's Remove). */
  async removeMany(ids: string[]): Promise<number> {
    if (!this.ready) await this.untilOpen();
    const live = ids.filter((id) => this.exists('accession', id) && !this.isRemoved('accession', id)); // `exists` counts a removed record too
    if (live.length) await this.commit(live.map((id) => ({ t: this.tick(), kind: 'accession' as const, id, field: '_deleted', value: true })));
    return live.length;
  }
  /**
   * The newest stamp on some plants, their log lines and their photographs (round 393): kept with an import's mark once
   * the import is done, so `touchedSince` can tell what was written after it.
   */
  newestStamp(ids: string[]): string | undefined {
    let last: string | undefined;
    this.eachStampOf(new Set(ids), (_, t) => { if (last === undefined || hlcCompare(t, last) > 0) last = t; });
    return last;
  }
  /**
   * Which of an import's plants have been worked on since (round 393; the outside reviews of 24 December 2026): a log
   * line, a photograph or a paper added, changed or taken off, or the plant's own record edited, here or on another
   * device. Undo removed them with the rest and said nothing. A mark kept before this round has no stamp: its hour is used.
   */
  async touchedSince(ids: string[], mark: { at: string; until?: string }): Promise<string[]> {
    if (!this.ready) await this.untilOpen();
    await this.catchUp(); // what another tab wrote a moment ago is work done since too
    const at = Date.parse(mark.at);
    const out = new Set<string>();
    this.eachStampOf(new Set(ids), (id, t) => { if (mark.until ? hlcCompare(t, mark.until) > 0 : hlcWall(t) > at) out.add(id); });
    return ids.filter((id) => out.has(id) && this.exists('accession', id) && !this.isRemoved('accession', id));
  }
  /**
   * The plants an import's keys made (round 410): how many, a removed one among them; those still here; and when the last
   * was written. For an import whose page was closed before it could say so.
   */
  madeByKeys(keys: string[]): { all: number; plants: string[]; at: number } {
    const want = new Set(keys), plants: string[] = [];
    let all = 0, at = 0;
    for (const a of this.allAccessions()) {
      if (!a.importKey || !want.has(a.importKey)) continue;
      all++;
      const t = this.seen.get(`${recKey('accession', a.id)}\0importKey`);
      if (t) at = Math.max(at, hlcWall(t));
      if (!this.isRemoved('accession', a.id)) plants.push(a.id);
    }
    return { all, plants, at };
  }
  /** Changes stored and not applied here (held for the clock, or parked): a reading of the log leaves them out (round 413). */
  get unapplied(): ReadonlySet<string> { return new Set([...this.heldStamps, ...this.parkedStamps]); }
  /** The plant here an import's line made, and which of the things an import writes after its plants it has (round 413). */
  heldByKey(key: string): { no: string; watered: boolean; repotted: boolean; mother: boolean } | null {
    const a = this.accessions.find((x) => x.importKey === key);
    if (!a) return null;
    const ev = this.events(a.id);
    // The sheet's own line, by its note, and not any watering (round 423): one the grower logged since is not the sheet's.
    const has = (t: string) => ev.some((e) => e.t === t && SHEET_LINE.test(e.note ?? ''));
    return { no: accNo(a), watered: has('water'), repotted: has('repot'), mother: !!a.motherAcc || /^Taken from: /m.test(a.notes ?? '') };
  }
  /** The waterings and repottings of these plants, one taken off among them: what says a sheet's line is not owed (round 423; `owedTo` in `$lib/import/finish`). */
  linesOf(ids: ReadonlySet<string>): Map<string, Array<{ t: string; d: string; note?: string | null; gone?: boolean; moved?: boolean }>> {
    const out = new Map<string, Array<{ t: string; d: string; note?: string | null; gone?: boolean; moved?: boolean }>>();
    for (const r of this.state.values()) {
      const e = r as unknown as { kind: string; id: string; acc?: string; t: string; d: string; note?: string | null; _deleted?: boolean };
      if (e.kind !== 'event' || !e.acc || !ids.has(e.acc) || (e.t !== 'water' && e.t !== 'repot')) continue;
      // Taken off, or its day changed since it was written (a line is one commit): round 430, a sheet's later watering.
      const at = (f: string) => { const t = this.seen.get(`${recKey('event', e.id)}\0${f}`); return t ? hlcWall(t) : 0; };
      (out.get(e.acc) ?? out.set(e.acc, []).get(e.acc)!).push({ t: e.t, d: e.d, note: e.note, ...(e._deleted ? { gone: true } : {}), ...(at('d') > at('acc') + 100 ? { moved: true } : {}) });
    }
    return out;
  }
  /** Every stamp on these plants' records and on the lines and photographs filed under them. */
  private eachStampOf(ids: Set<string>, f: (id: string, stamp: string) => void): void {
    for (const [k, t] of this.seen) {
      if (k.includes('\0held\0') || typeof t !== 'string' || t.length <= 18 || t[13] !== '-') continue; // as `foldReach` reads them
      const rec = k.slice(0, k.lastIndexOf('\0'));
      const cut = rec.search(/[^a-z]/i);
      const kind = rec.slice(0, cut);
      const id = kind === 'accession' ? rec.slice(cut + 1) : kind === 'event' || kind === 'photo' ? (this.state.get(rec) as { acc?: string } | undefined)?.acc : undefined;
      if (id && ids.has(id)) f(id, t);
    }
  }
  /**
   * An import undone (round 181; the review hand-off's 75.6): its plants removed as Remove removes them (each can be
   * brought back from No longer held), their import keys cleared so the same sheet imports them again, and each space it
   * made removed when nothing else is in it now (a plant not of the import, a batch, a space inside) and the grower has
   * not changed it since (round 423): its name, its light, where it stands, are theirs (`changed`). One commit.
   */
  async undoImport(plants: string[], places: string[]): Promise<{ plants: number; places: number; kept: string[]; changed?: string[] }> {
    if (!this.ready) await this.untilOpen();
    const mine = new Set(plants);
    const changes: Change[] = [];
    let n = 0;
    for (const id of plants) {
      if (!this.exists('accession', id) || this.isRemoved('accession', id)) continue;
      for (const field of ['importKey', 'importKeyBare', ...(this.accession(id)?.importKeySame ? ['importKeySame'] : [])]) changes.push({ t: this.tick(), kind: 'accession', id, field, value: null });
      changes.push({ t: this.tick(), kind: 'accession', id, field: '_deleted', value: true });
      n++;
    }
    const gone = new Set<string>();
    const kept: string[] = [], changed: string[] = [];
    const edited = this.placesEdited(new Set(places));
    for (const id of [...places].reverse()) {
      const l = this.location(id);
      if (!l) continue;
      const busy = this.allAccessions().some((a) => !mine.has(a.id) && a.locationId === id && !this.isRemoved('accession', a.id)) || this.sowings.some((s) => s.locationId === id) || this.children(id).some((c) => !gone.has(c.id));
      if (busy) { kept.push(l.name); continue; }
      if (edited.has(id)) { changed.push(l.name); continue; }
      changes.push({ t: this.tick(), kind: 'location', id, field: '_deleted', value: true });
      gone.add(id);
    }
    if (changes.length) await this.commit(changes);
    return { plants: n, places: gone.size, kept, ...(changed.length ? { changed } : {}) };
  }
  /** Of these spaces, those changed since they were made: a space is written in one commit, its fields within a moment of each other. */
  private placesEdited(ids: Set<string>): Set<string> {
    const span = new Map<string, [number, number]>();
    if (ids.size) for (const [k, t] of this.seen) {
      if (!k.startsWith('location:') || typeof t !== 'string' || k.includes('\0held\0')) continue;
      const id = k.slice('location'.length + 1, k.lastIndexOf('\0'));
      if (!ids.has(id)) continue;
      const at = hlcWall(t), s = span.get(id);
      span.set(id, s ? [Math.min(s[0], at), Math.max(s[1], at)] : [at, at]);
    }
    return new Set([...span].filter(([, [a, b]]) => b > a + 100).map(([id]) => id));
  }

  /* ---- sowings ---- */
  private sowingsSorted = $derived.by(() => this.live<Sowing>('sowing').sort((a, b) => b.sown.localeCompare(a.sown) || b.id.localeCompare(a.id)));
  get sowings(): Sowing[] {
    return this.sowingsSorted;
  }
  sowing(idOrNo: string): Sowing | undefined {
    const r = this.state.get(recKey('sowing', idOrNo));
    if (r && !r._deleted && isComplete(r)) return r as unknown as Sowing;
    return this.live<Sowing>('sowing').find((x) => sowNo(x) === idOrNo);
  }
  /**
   * A line by its record id, live and whole: a batch's `cross` names one (round eighty-seven, F4). Lines are filed by
   * their record, so this reads the state directly rather than every plant's list.
   */
  event(id: string): PlantEvent | undefined {
    const r = this.state.get(recKey('event', id));
    return r && !r._deleted && isComplete(r) ? (r as unknown as PlantEvent) : undefined;
  }
  /** A plant's record by its identity, removed or not, when it is whole: what a parent or child link is shown by once the plant is gone (round eighty-seven, F4). */
  anyAccession(id: string): (Accession & { _deleted?: boolean }) | undefined {
    const r = this.state.get(recKey('accession', id));
    return r && isComplete(r) ? (r as unknown as Accession & { _deleted?: boolean }) : undefined;
  }
  /** Every live line that may link two plants: a pollinate line naming a pollen parent, a graft line naming a scion's or a stock's plant (round eighty-seven, F4). */
  private linkLines = $derived.by(() => {
    const out: PlantEvent[] = [];
    for (const list of this.eventsByAcc.values()) for (const e of list) if ((e.t === 'pollinate' && e.pollen != null) || (e.t === 'graft' && (e.scion != null || e.stock != null))) out.push(e);
    return out;
  });
  /** The plant's parents, one step up (`parentsOf`). */
  parentsOf(a: Accession): Parent[] {
    return parentsIn(a, this);
  }
  /**
   * The plant's children, one step down, among the plants that are not removed (`childrenOf`). Only the plants that could
   * name it are read through: those whose `motherAcc` is it, those raised in a batch it is a parent of, and those on a
   * graft line that names it; a plant's page does not read every plant's log.
   */
  childrenOf(id: string): Child[] {
    const batches = new Set(this.sowings.filter((s) => s.parentAcc === id || s.stockAcc === id || (!!s.cross && ((c) => !!c && (c.seed === id || c.pollen === id))(crossOf(this.event(s.cross))))).map((s) => s.id));
    const grafted = new Set(this.linkLines.filter((e) => e.t === 'graft' && (e.scion === id || e.stock === id)).map((e) => e.acc));
    return childrenIn(id, this.accessions.filter((a) => a.motherAcc === id || (!!a.sowingId && batches.has(a.sowingId)) || grafted.has(a.id)), this);
  }
  /** The crosses the plant took part in, as seed or pollen parent, newest first (`crossesOf`). */
  crossesOf(id: string): Array<Cross & { as: 'seed' | 'pollen' }> {
    return crossesIn(id, this.linkLines);
  }
  /** Every cross recorded here, newest first: what a new seed batch can be sown from (round eighty-seven, F4). */
  allCrosses(): Cross[] {
    const out: Cross[] = [];
    for (const e of this.linkLines) { const c = crossOf(e); if (c) out.push(c); }
    return out.sort((a, b) => (b.d ?? '').localeCompare(a.d ?? '') || b.id.localeCompare(a.id));
  }
  /** The batches sown from a cross. */
  sownFrom(crossId: string): Sowing[] {
    return this.sowings.filter((s) => s.cross === crossId);
  }
  /** Plants that were potted up from a sowing. */
  raisedFrom(sowingId: string): Accession[] {
    return this.accessions.filter((a) => a.sowingId === sowingId);
  }
  /** Sowings taken from a parent plant (cuttings, offsets…). */
  propagationsOf(acc: string): Sowing[] {
    return this.sowings.filter((s) => s.parentAcc === acc);
  }
  /** Derived counts for a sowing. Germination counts are cumulative ("seedlings up so far"), so the latest wins. */
  sowingStats(id: string): { germinated: number; potted: number; lost: number; remaining: number; overdrawn: number; rate: number | null; firstUp: string | null; daysToFirst: number | null; days: number } {
    const s = this.sowing(id);
    const ev = this.events(id); // newest first
    const germ = ev.filter((e) => e.t === 'germinate');
    const germinated = germ.length ? Math.max(...germ.map((e) => e.n ?? 0)) : 0;
    const potted = ev.filter((e) => e.t === 'potup').reduce((n, e) => n + (e.n ?? 0), 0);
    const lost = ev.filter((e) => e.t === 'loss').reduce((n, e) => n + (e.n ?? 0), 0);
    const up = germ.filter((e) => (e.n ?? 0) > 0); // a recorded 0 is a count, not a first strike (round twenty-five, 5)
    const firstUp = up.length ? up[up.length - 1].d : null;
    const dayMs = 86_400_000;
    const since = (a: string, b: string) => Math.floor((Date.parse(b) - Date.parse(a)) / dayMs);
    return {
      germinated,
      potted,
      lost,
      remaining: Math.max(0, germinated - potted - lost),
      // Below zero after a merge: two devices potted the same last seedlings offline. Said on the page, not clamped away (round fifty-two, 3; the second reviewer's finding 1).
      overdrawn: Math.max(0, potted + lost - germinated),
      rate: s && s.count > 0 && germ.length && !inPots(s.method) ? germinated / s.count : null, // no count yet is not 0% (round twenty-eight, 3)
      firstUp,
      daysToFirst: s && firstUp ? since(s.sown, firstUp) : null,
      days: s ? since(s.sown, localDate()) : 0
    };
  }
  nextSowingNumber(year = new Date(nowMs()).getFullYear()): string {
    return nextAccession(this.takenNumbers('sowing'), { mode: 'prefix', prefix: `S${year}`, width: 3 });
  }
  async addSowing(sw: Omit<Sowing, 'id' | 'status'> & { id?: string; status?: Sowing['status'] }): Promise<Sowing> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    const wanted = sw.no?.trim() || null;
    const id = sw.id ?? this.newId('s');
    const rec = await this.claim('sowing', (issued) => {
      const year = Number(sw.sown.slice(0, 4)) || new Date(nowMs()).getFullYear();
      const no = wanted ?? nextAccession(issued, { mode: 'prefix', prefix: `S${year}`, width: 3 });
      if (wanted && issued.has(no)) throw new Error(`Batch number ${no} is already used.`);
      const r: Sowing = { status: 'active', ...sw, id, no };
      const changes = diff('sowing', id, r as unknown as Record<string, unknown>, undefined, this.tick);
      // The parent plant's timeline records that material was taken, in the same commit as the batch: a page closed
      // between two commits left a batch with no line on its parent, or the line with no batch (round forty-nine, 1).
      if (r.parentAcc && this.accession(r.parentAcc)) {
        const m = PROP_METHODS.find((x) => x.k === r.method);
        changes.push(...diff('event', this.eventId(), { acc: r.parentAcc, d: r.sown, t: 'propagate', n: r.count, note: `${r.count} ${m?.unit ?? 'pieces'} → ${r.no}` }, undefined, this.tick));
      }
      return { changes, result: r };
    });
    return rec;
  }
  /**
   * Pot up n plants from a sowing: n new accessions carrying the batch as provenance, one potup
   * event on the sowing naming them, one acquire event each. All in one commit.
   */
  async potUp(sowingId: string, n: number, opts: { date?: string; locationId?: string | null; note?: string | null; medium?: Medium | null } = {}): Promise<Accession[]> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    const s = this.sowing(sowingId);
    if (!s || n < 1) return [];
    const date = opts.date ?? localDate();
    const m = PROP_METHODS.find((x) => x.k === s.method);
    // A method this build does not know says nothing about what the plant is: not seed, so not a claim that the plant
    // was raised from the batch's seed (an offset batch from an old import potted up as "F1 from wild-collected seed":
    // round thirty-five, R1-1). Its plants carry an unknown provenance and no source form until a build that knows the word.
    const known = !!m;
    const veg = m?.veg ?? false;
    const parent = s.parentAcc ? this.accession(s.parentAcc) : undefined;
    // Seed keeps the provenance the seed carried; a wild-collected seed lot raises F1 plants. Vegetative material is 'veg'.
    const provenance: Provenance = !known ? 'unknown' : veg ? 'veg' : s.provenance === 'wild' ? 'f1' : s.provenance === 'f1' ? 'fn' : (s.provenance ?? 'unknown');
    return this.claim('accession', (taken) => {
    // The pot is read inside the claim, not before it: two submits in flight each saw the full pot and together potted twice (round fifty-two, 3).
    const room = this.sowingStats(sowingId).remaining;
    if (room < 1) throw new Error('Nothing left in the pot to pot up.');
    if (n > room) n = room;
    const changes: Change[] = [];
    const made: Accession[] = [];
    for (let i = 0; i < n; i++) {
      const no = nextAccession(taken, this.scheme, Number(date.slice(0, 4)) || undefined);
      taken.add(no);
      const id = this.newId('r');
      const rec: Accession = {
        id,
        acc: no,
        taxonName: s.taxonName,
        taxonKey: s.taxonKey ?? null,
        cultivar: s.cultivar ?? parent?.cultivar ?? null,
        nameKind: s.nameKind ?? parent?.nameKind ?? null,
        parentage: s.parentage ?? parent?.parentage ?? null,
        fieldNumber: veg ? (parent?.fieldNumber ?? null) : (s.fieldNumber ?? null), // the lot is not a field number: it stays in sourceRef below (round twenty-eight, 4)
        provenance,
        status: 'growing',
        acquired: date,
        sourceFrom: veg ? (parent ? `own plant ${accNo(parent)}` : null) : (s.sourceFrom ?? null),
        sourceRef: s.sourceRef ?? null,
        sourceForm: !known ? null : veg ? (m.k === 'graft' ? 'graft' : 'cutting') : inPots(s.method) ? 'sporeling' : 'seedling',
        locationId: opts.locationId ?? s.locationId ?? null,
        sowingId: s.id,
        notes: null,
        // Round 138 (GROWERS 32 a): the batch's medium, its container the pot, unless the pot-up sets its own.
        ...pottedMedium(s, opts.medium)
      };
      changes.push(...diff('accession', id, rec as unknown as Record<string, unknown>, undefined, this.tick));
      const eid = this.eventId();
      changes.push(...diff('event', eid, { acc: id, d: date, t: 'acquire', note: `potted up from ${sowNo(s)}` }, undefined, this.tick));
      made.push(rec);
    }
    const pid = this.eventId();
    changes.push(...diff('event', pid, { acc: s.id, d: date, t: 'potup', n, plants: made.map((a) => a.id), note: opts.note?.trim() || null }, undefined, this.tick));
    return { changes, result: made };
    });
  }

  /* ---- photos ---- */
  /** Photos of a plant, newest first. */
  photos(acc: string): Photo[] {
    return this.photosByAcc.get(acc) ?? [];
  }
  photosOfSowing(id: string): Photo[] {
    return this.live<Photo>('photo')
      .filter((p) => p.sowing === id)
      .sort((a, b) => b.d.localeCompare(a.d) || b.id.localeCompare(a.id));
  }
  /** Whether a photograph's record is here and removed: its pixels are bytes nothing names. */
  photoRemoved(id: string): boolean {
    const r = this.state.get(recKey('photo', id));
    return !!r && !!r._deleted;
  }
  /**
   * Photographs whose records are removed, with the wall-clock millisecond of the removal: their pixels are bytes nothing
   * names, here and on the server (round forty-nine, 1). `marked` when the removal's stamp was placed past another
   * (`isPastStamp`): its wall is that stamp's, which may be a year ahead, and says nothing of when the removal was made, so
   * the engine takes the earlier of it and when this device first saw the removal (round sixty-two; the clock review's 15).
   */
  removedPhotos(): Array<{ id: string; at: number; marked?: boolean; t?: string }> {
    const out: Array<{ id: string; at: number; marked?: boolean; t?: string }> = [];
    for (const r of this.state.values()) {
      if (r.kind !== 'photo' || !r._deleted) continue;
      const t = this.seen.get(recKey('photo', r.id) + '\0_deleted');
      out.push(t && isPastStamp(t) ? { id: r.id, at: hlcWall(t), marked: true, t } : { id: r.id, at: t ? hlcWall(t) : 0 });
    }
    return out;
  }
  /** Whether a photograph's record is here at all, whole or waiting for a field: its pixels have a record to belong to. */
  photoKnown(id: string): boolean {
    const r = this.state.get(recKey('photo', id));
    return !!r && !r._deleted;
  }
  /** Every photograph with a record here that is not removed, whole or waiting: the pixels sync carries (round thirty-seven, 1). */
  knownPhotos(): Array<{ id: string; sha?: string }> {
    const out: Array<{ id: string; sha?: string }> = [];
    for (const r of this.state.values()) if (r.kind === 'photo' && !r._deleted) out.push({ id: r.id, sha: typeof r.sha === 'string' ? r.sha : undefined });
    return out;
  }
  photo(id: string): Photo | undefined {
    const r = this.state.get(recKey('photo', id));
    return r && !r._deleted && isComplete(r) ? (r as unknown as Photo) : undefined;
  }
  /** The plant's face: its chosen cover, else its newest photo. */
  cover(acc: string): Photo | undefined {
    const a = this.accession(acc);
    if (a?.cover) {
      const p = this.photo(a.cover);
      if (p) return p;
    }
    return this.photos(acc)[0];
  }
  /** Photos of every plant of a species you own, newest first, each tagged with its plant. */
  photosOfTaxon(taxonName: string): Array<Photo & { plant: Accession }> {
    const mine = this.accessions.filter((a) => a.taxonName === taxonName);
    const out: Array<Photo & { plant: Accession }> = [];
    for (const a of mine) for (const p of this.photos(a.id)) out.push({ ...p, plant: a });
    return out.sort((a, b) => b.d.localeCompare(a.d));
  }
  /** Store the pixels first, then the record: a record without pixels is worse than pixels without a record. */
  async addPhoto(p: Omit<Photo, 'id'> & { blob: Blob; thumb: Blob }): Promise<Photo> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    // The time it was made, then 16 random base-36 characters, never the counter and the device (round sixty-seven;
    // triage-66 S10, S-D10): a holder of the vault's token reads every batch's device and hour from the listing, and could
    // guess an id of time and device, which made the server's two photograph faults of round sixty-six practical. The
    // time stays first, so `madeOn` still reads the day from it; the server takes the old ids as before.
    const id = 'p' + hlcDecode(this.tick()).wall.toString(36) + Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => (b % 36).toString(36)).join('');
    const { blob, thumb, ...meta } = p;
    const rec: Photo = { ...meta, id };
    // Held as one unit: a vault reload between the pixels and the record would leave pixels no record names.
    await holdVault(async () => {
      await putPhotoBlobs({ id, blob, thumb });
      try {
        await this.put('photo', id, rec as unknown as Record<string, unknown>);
      } catch (e) {
        // The pixels went in and the record did not (a full device): without the record nothing could name or remove
        // them, so they come out again. The id is fresh, so this cannot touch an earlier photograph (round thirty, R1-2).
        await deletePhotoBlobs(id).catch(() => {});
        throw e;
      }
    });
    return rec;
  }
  /**
   * Remove a photograph and return the way back: the pixels are read before they are deleted and held by the returned
   * function, so an Undo within the toast's life puts the record, the cover and the pixels back (round twenty-nine, 1).
   */
  async removePhoto(id: string): Promise<() => Promise<void>> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    const p = this.photo(id);
    const wasCover = !!p?.acc && this.accession(p.acc)?.cover === id;
    const blobs = await getPhotoBlobs(id);
    // The removal and the cover's clearing are one commit: between two, a plant could keep a removed photograph as its cover (round forty-nine, 1).
    const changes: Change[] = [{ t: this.tick(), kind: 'photo', id, field: '_deleted', value: true }];
    if (p?.acc && wasCover) changes.push(...diff('accession', p.acc, { cover: null }, this.state.get(recKey('accession', p.acc)), this.tick));
    await this.commit(changes);
    await deletePhotoBlobs(id);
    this.urls.delete(id);
    return async () => {
      if (blobs) await putPhotoBlobs(blobs);
      await this.restore('photo', id);
      // The cover goes back only if nothing has been chosen since: a cover picked between the removal and the Undo stands (round thirty, R2-3).
      if (p?.acc && wasCover && !this.accession(p.acc)?.cover) await this.put('accession', p.acc, { cover: id });
    };
  }
  /* ---- attachments (round eighty-seven, t3; plan F9): see $lib/attach/attach ---- */
  /** Every attachment by plant, newest first: photo records of an attachment's shape, read through `attachmentOf`. */
  private attachByAcc = $derived.by(() => {
    const m = new Map<string, Attachment[]>();
    for (const r of this.kinds.photo.values()) { const x = attachmentOf(r); if (x) (m.get(x.acc) ?? m.set(x.acc, []).get(x.acc)!).push(x); }
    for (const l of m.values()) l.sort((a, b) => b.d.localeCompare(a.d) || b.id.localeCompare(a.id));
    return m;
  });
  /** A plant's attachments, newest first. */
  attachments(acc: string): Attachment[] {
    return this.attachByAcc.get(acc) ?? [];
  }
  /**
   * Every number a renumbering moved a plant off, with the plants it moved, read from the notes the renumberings wrote
   * ("Renumbered from 2026-0012 to 2026-0019…", the repair's and a restore's): a label printed before carries the old
   * number in its code (round eighty-seven, t3; plan F10). Kept as one map, since `plantHref` asks it for every row.
   */
  private renumberedIndex = $derived.by(() => {
    const m = new Map<string, string[]>();
    for (const r of this.kinds.event.values()) {
      if (r._deleted || r.t !== 'note' || typeof r.note !== 'string' || typeof r.acc !== 'string' || !r.note.startsWith('Renumbered from ')) continue;
      const x = /^Renumbered from (.+?) to /.exec(r.note);
      if (x) (m.get(x[1]) ?? m.set(x[1], []).get(x[1])!).push(r.acc);
    }
    return m;
  });
  /**
   * The live plants a renumbering moved off this number and that hold another now, first made first: the page a label of
   * the old number opens shows them beside the plant holding the number, if one does, and opens neither by itself (round
   * eighty-seven, the stage 3 fixes; review B1).
   */
  renumberedAway(no: string): Accession[] {
    const ids = this.renumberedIndex.get(no);
    if (!ids) return [];
    const head = `Renumbered from ${no} to `;
    const out: Accession[] = [];
    for (const id of new Set(ids)) {
      const a = this.accession(id);
      if (a && a.id === id && accNo(a) !== no && this.events(id).some((e) => e.t === 'note' && typeof e.note === 'string' && e.note.startsWith(head))) out.push(a);
    }
    return out.sort((x, y) => this.keeperOrder('accession', x, y));
  }
  /** The first of `renumberedAway`, or undefined. */
  renumberedFrom(no: string): Accession | undefined {
    return this.renumberedAway(no)[0];
  }
  /**
   * The plants whose identity tag (`idTag`, from a label's code) is this one: the live ones, and apart the removed ones.
   * A tag is six characters of a hash of the identity, so two plants of one collection all but never share one; both are
   * returned if they do, for the page to list rather than pick (round eighty-seven, the stage 3 fixes; review B1).
   */
  byTag(tag: string): { live: Accession[]; removed: Accession[] } {
    const live: Accession[] = [], removed: Accession[] = [];
    for (const r of this.kinds.accession.values()) {
      if (!isComplete(r) || !tagIs(tag, r.id)) continue;
      (r._deleted ? removed : live).push(r as unknown as Accession);
    }
    return { live, removed };
  }
  /** Every attachment in the collection. */
  get allAttachments(): Attachment[] {
    return [...this.attachByAcc.values()].flat();
  }
  /** What the collection's papers hold, as their files: what `PAPERS_MAX_BYTES` bounds. */
  get papersBytes(): number {
    let n = 0;
    for (const l of this.attachByAcc.values()) for (const x of l) n += x.bytes;
    return n;
  }
  /**
   * File a paper with a plant: the file is checked by its own first bytes and its size, stored behind the envelope in the
   * photo store, and its record written, as a photograph is added (`addPhoto`: the bytes first, the record after, held as
   * one unit). Throws a sentence when the file is not taken.
   */
  async addAttachment(acc: string, file: Uint8Array, name: string, doc: Doc, caption: string | null): Promise<Attachment> {
    const fileName = cleanName(name);
    const err = fileError(file, fileName);
    if (err) throw new Error(err);
    if (this.attachments(acc).length >= MAX_PER_PLANT) throw new Error(`A plant keeps at most ${MAX_PER_PLANT} attachments; remove one first.`);
    const full = papersFullError(this.papersBytes, file.length); // the collection's papers in all (round eighty-seven, the stage 3 fixes; S2)
    if (full) throw new Error(full);
    const mime = sniff(file)!;
    const stored = wrap(file);
    const { sha256hex } = await import('$lib/sync/crypto');
    const sha = await sha256hex(stored);
    const cap = caption?.trim() ? Array.from(caption.trim()).slice(0, CAPTION_MAX).join('') : null;
    const rec = await this.addPhoto({ acc, d: localDate(), mime, fileName, doc, caption: cap, bytes: file.length, sha, blob: new Blob([stored as BlobPart], { type: 'image/jpeg' }), thumb: new Blob([ENVELOPE as BlobPart], { type: 'image/jpeg' }) } as never);
    return attachmentOf({ ...(rec as unknown as Record<string, unknown>), kind: 'photo', id: rec.id })!;
  }
  /** The attachment's own file, with its own type, or null when its bytes are not on this device (not yet synced) or are not an attachment's. */
  async attachmentFile(id: string): Promise<Blob | null> {
    const x = attachmentOf(this.state.get(recKey('photo', id)));
    if (!x) return null;
    const b = await getPhotoBlobs(id);
    if (!b) return null;
    const file = unwrap(new Uint8Array(await b.blob.arrayBuffer()));
    return file ? new Blob([file as BlobPart], { type: x.mime }) : null;
  }
  /** Remove an attachment, with the way back, as a photograph is removed. */
  async removeAttachment(id: string): Promise<() => Promise<void>> {
    if (!this.ready) await this.untilOpen();
    const blobs = await getPhotoBlobs(id);
    await this.commit([{ t: this.tick(), kind: 'photo', id, field: '_deleted', value: true }]);
    await deletePhotoBlobs(id);
    this.urls.delete(id);
    return async () => {
      if (blobs) await putPhotoBlobs(blobs);
      await this.restore('photo', id);
    };
  }
  async setCover(acc: string, photoId: string | null): Promise<void> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    await this.put('accession', acc, { cover: photoId });
  }
  /**
   * Pixels nothing names, taken off this device (round eighty-two; the independent review's 38: they were reclaimed only by
   * sync's run, so without sync a removal cut off between its record and its pixels, a photograph a Merge's file had
   * removed, or an add cut off between its pixels and its record left bytes on the device for good). Two kinds go: the
   * pixels of a photograph whose record is removed (an Undo still in its toast holds its own copy and puts them back), and
   * pixels with no change at all in the log under their id, made two days ago or more by the time in the id (so no add
   * under way in another tab, and no photograph whose record waits held, parked or unread, is touched). Nothing else is.
   * Not while a replacement from a backup is being copied. The count taken away.
   */
  async sweepPixels(): Promise<number> {
    if (!this.ready) return 0;
    const v = await import('./vault');
    if (v.replaceWaiting() || (await v.replacePending())) return 0;
    let n = 0;
    for (const id of await v.photoBlobIds()) {
      if (this.photoKnown(id)) continue;
      // Read from the log itself, not this tab's fold alone, which another tab's Undo may have overtaken a moment ago.
      const log = await changesOf('photo', id);
      if (this.photoRemoved(id)) {
        const last = log.filter((c) => c.field === '_deleted').sort((a, b) => hlcCompare(b.t, a.t))[0];
        if (!last || last.value !== true) continue;
      } else {
        const made = madeOn(id);
        if (!made || daysBetween(made) < 2 || log.length) continue;
      }
      if (this.photoKnown(id)) continue; // brought back meanwhile
      await deletePhotoBlobs(id);
      this.urls.delete(id);
      n++;
    }
    return n;
  }
  /** The pixels went (a removal folded from another device): the cached URLs would show them still (round forty-nine, 1). */
  forgetPhotoUrls(id: string): void {
    this.urls.delete(id);
  }
  /** Round 316b: per photograph, a count of the times sync wrote its pixels here; PhotoImg reads its own id's, so a room that
   *  said the photograph is not on this device asks again when it arrives, and no other room is touched. Not stored. */
  photoArrivals = $state<Record<string, number>>({});
  /** Sync wrote a photograph's pixels: the cached answer (null, if it was asked before) goes, and its rooms ask again. */
  photoArrived(id: string): void {
    this.urls.delete(id);
    this.photoArrivals[id] = (this.photoArrivals[id] ?? 0) + 1;
  }
  /**
   * A photo's stored pixels as they are, for work on the device (round 172: the report form fetched the object URL, which
   * the site's own content policy, `connect-src 'self'`, forbids, so every report photograph failed at Preview).
   */
  async photoBlob(id: string): Promise<Blob | null> {
    return (await getPhotoBlobs(id))?.blob ?? null;
  }
  /** Object URLs for a photo's pixels, cached for the page's life. */
  private urls = new Map<string, Promise<{ full: string; thumb: string } | null>>();
  photoUrls(id: string): Promise<{ full: string; thumb: string } | null> {
    let p = this.urls.get(id);
    if (!p) {
      p = getPhotoBlobs(id).then((b) => (b ? { full: URL.createObjectURL(b.blob), thumb: URL.createObjectURL(b.thumb) } : null));
      this.urls.set(id, p);
    }
    return p;
  }

  /**
   * The one watering figure every surface reads (the plant page, the plants list and its Due chip, the place card,
   * Today), so they cannot disagree (round twenty-five, R1-1): the last watering dated today or earlier (a future-dated
   * line is a typo, not a watering; round twenty-five, 1), as days ago; when nothing is logged, the days since the
   * record was made (not the acquisition date, which for a collection entered late is years back), so a plant entered
   * this week is not overdue. `lastWatered` is the date itself, null when none.
   */
  /** The day of a plant's latest line of a kind dated today or before, from its own log; null when none is recorded (round 203; the review hand-off's 85.6). */
  lastLine(acc: string, t: PlantEvent['t']): string | null {
    const today = localDate();
    return this.events(acc).find((e) => e.t === t && e.d <= today)?.d ?? null;
  }
  lastWatered(acc: string): string | null {
    const today = localDate();
    return this.events(acc).find((e) => e.t === 'water' && e.d <= today)?.d ?? null;
  }
  /** A watering dated after today (a line typed ahead): not the last watering, and not "none recorded" either; said on its own (round fifty-four, 4). The earliest such date. */
  wateringAhead(acc: string): string | null {
    const today = localDate();
    let out: string | null = null;
    for (const e of this.events(acc)) if (e.t === 'water' && e.d > today && (!out || e.d < out)) out = e.d;
    return out;
  }
  careDays(a: Accession): number {
    const w = this.lastWatered(a.id);
    return daysBetween(w ?? this.madeOn('accession', a.id) ?? a.acquired ?? localDate());
  }
  /** Growing plants not watered, or not recorded as watered, for the rhythm the grower set (`rhythm`; none when none is set, round 175) or more, outside a month their place is kept dry. Derived once per change and per day, not scanned on every read: Today, the chip and the list each read it per render (round fifty-two, 5). */
  // A plant whose watering is dated ahead of today is not due: one reading of it on every surface (round fifty-five, 5; the first reviewer's finding 5).
  private dueList = $derived.by(() => { void this.eventsByAcc; void day.current; return this.accessions.filter((a) => { if (a.status !== 'growing' || this.keptDry(a)) return false; const r = this.rhythm(a); return r != null && this.careDays(a) >= r && !this.wateringAhead(a.id) && !this.leftDry(a); }); });
  /**
   * A "looked at, left dry" still in force (round 120; MYPLANTS 28): the latest such entry dated today or earlier and after
   * the last watering, fewer days ago than half the rhythm in force (at least three). Its date and the day it lapses; null
   * when none holds. It keeps the plant off Today; "since watered" is unchanged.
   */
  leftDry(a: Accession): { d: string; days: number } | null {
    const today = localDate();
    const w = this.lastWatered(a.id);
    const e = this.events(a.id).find((x) => x.t === 'dry' && x.d <= today);
    const r = this.rhythm(a);
    if (!e || (w && e.d < w) || r == null) return null; // with no rhythm set, nothing is due to be held off (round 175)
    const hold = dryHold(r);
    return daysBetween(e.d, today) < hold ? { d: e.d, days: hold } : null;
  }
  /** "You have watered it about every N days": the median of its last waterings' gaps, with three gaps or more (round 120). */
  wateringGap(acc: string): number | null {
    const today = localDate();
    return wateringGap(this.events(acc).filter((e) => e.t === 'water' && e.d <= today).map((e) => e.d));
  }
  /**
   * How often a plant is watered, in days, by the grower's own rule (round fifty-eight; the grower review): the plant's own
   * rhythm, else its place's, inherited down the tree, else none (null): no default since round 175 (66.2). A fact about
   * the grower's rhythm, not advice.
   */
  rhythm(a: Accession): number | null {
    if (typeof a.waterDays === 'number' && a.waterDays > 0) return a.waterDays;
    const c = a.locationId ? this.conditions(a.locationId) : null;
    return c && typeof c.waterDays === 'number' && c.waterDays > 0 ? c.waterDays : null;
  }
  /**
   * Growing plants with no rhythm of the grower's own, longest since watered first (round 175; 66.2): Today lists them as
   * a fact, "watered N days ago", never as due. A plant with no watering recorded is counted from the day its record was
   * made, as everywhere, and kept dry or dated ahead it is left out, as a due plant would be.
   */
  private noRhythmList = $derived.by(() => { void this.eventsByAcc; void day.current; return this.accessions.filter((a) => a.status === 'growing' && this.rhythm(a) == null && !this.keptDry(a) && !this.wateringAhead(a.id)).map((a) => ({ a, days: this.careDays(a) })).sort((x, y) => y.days - x.days || x.a.id.localeCompare(y.a.id)).map((x) => x.a); });
  get noRhythm(): Accession[] {
    return this.noRhythmList;
  }
  /**
   * Whether the plant is kept dry this month by the grower's rule: its place's dry months, or its own growing season's
   * rest months (round eighty-seven, t3; plan F7). Either way it is not due, and Today says why in one line. One reading
   * of "dry on purpose", extended rather than doubled: the plant's own months add to its place's, as its own rhythm does
   * not take it out of its place's dry months (round fifty-eight), so a plant set to "no rest" in a space kept dry in
   * winter is still kept dry there.
   */
  keptDry(a: Accession): boolean {
    return this.placeDry(a) || this.resting(a) != null;
  }
  /** Whether the plant's place is kept dry this month by the grower's rule (round fifty-eight). */
  placeDry(a: Accession): boolean {
    const c = a.locationId ? this.conditions(a.locationId) : null;
    return !!c?.dryMonths?.includes(Number(day.current.slice(5, 7)));
  }
  /** The plant's own growing season when it rests this month by it, else null (round eighty-seven, t3): the season as stored, read through `seasonOf`, which reads a word or a month it does not know as not set. */
  resting(a: Accession): PlantSeason | null {
    const s = seasonOf(a);
    return s && restsIn(s, Number(day.current.slice(5, 7))) ? s : null;
  }
  /** The words for a plant's watering, the same on the plant page, the plants list and Today: watered N days ago, dated ahead of today, or none recorded. */
  wateringWords(a: Accession): string {
    const w = this.lastWatered(a.id);
    const ahead = this.wateringAhead(a.id);
    if (w == null && ahead) return `watering dated ${ahead}, ahead of today`;
    if (w == null) return 'no watering recorded';
    const d = daysBetween(w);
    return d === 0 ? 'watered today' : `watered ${d} d ago`;
  }
  get due(): Accession[] {
    return this.dueList;
  }
  private dueIds = $derived(new Set(this.dueList.map((a) => a.id)));
  /** Whether a plant is due by its rhythm: the one reading Today, the lists, the place page and the plant page use (round fifty-eight). */
  isDue(a: Accession): boolean {
    return this.dueIds.has(a.id);
  }
  /** Last time each plant was marked present at an audit (or acquired), for "not seen since". */
  /** The last day the plant was in front of the grower: its last audit, else the day its record was made (not the acquisition date it was given, which may be years back for a collection entered late). */
  lastSeen(acc: string): string | null {
    return this.sighting(acc).seen;
  }
  /** The last audit at which the plant was looked for and not found, if nothing since has put it in front of the grower. */
  missedAt(acc: string): string | null {
    return this.sighting(acc).missed;
  }
  /** The places with an audit behind them: a plant there has an audit line (round fifty-eight). */
  private auditedPlaces = $derived.by(() => {
    const out = new Set<string | null>();
    for (const a of this.accessionsSorted) if (this.events(a.id).some((e) => e.t === 'audit')) out.add(a.locationId ?? null);
    return out;
  });
  /**
   * Why a growing plant is "unseen", or null: missed at the last audit, or not in front of the grower for ninety days in a
   * place that has been audited. Before a place's first audit the ninety days say nothing (every plant entered a season
   * ago would be flagged, and the line named an audit that never happened: round fifty-eight; the grower review). One
   * reading for Today, the front page and the place page.
   */
  unseenWhy(acc: string): 'missed' | 'stale' | null {
    if (this.missedAt(acc)) return 'missed';
    const a = this.accession(acc);
    if (!a || !this.auditedPlaces.has(a.locationId ?? null)) return null;
    const s = this.lastSeen(acc);
    return s != null && daysBetween(s) > 90 ? 'stale' : null;
  }
  /**
   * What the log says last about the plant being in front of the grower, read in the log's own order (date, then id,
   * newest first) rather than by comparing dates: a watering at 09:00 and an audit miss at 17:00 the same day are two
   * lines, and the later one is the answer (round twenty-four, 3). A line the grower did not write about this plant
   * (`auto`: a place removed, a rename, the number repair) is not a sighting, nor is an event
   * dated after today; the acquisition counts by the day its record was made, not the date it was given.
   */
  private sighting(acc: string): { seen: string | null; missed: string | null } {
    const today = localDate();
    let seen: string | null = null, missed: string | null = null;
    for (const e of this.events(acc)) {
      if (e.auto || (e.t === 'note' && e.note?.startsWith('Renumbered from '))) continue;
      const d = e.t === 'acquire' ? (this.madeOn('event', e.id) ?? e.d) : e.d;
      if (!d || d > today) continue;
      if (e.t === 'audit' && e.note === 'not seen') {
        if (!seen && !missed) missed = d;
        continue;
      }
      if (!seen) seen = d;
      if (missed) break;
    }
    return { seen, missed };
  }

  private live<T>(kind: Kind): T[] {
    const out: T[] = [];
    for (const r of this.kinds[kind].values()) if (!r._deleted && isComplete(r)) out.push(r as unknown as T);
    return out;
  }

  /** Records here that lack a field their kind cannot be shown without: made by a batch this build could not read, touched by a later one (round thirty-three, 1). */
  private incompleteN = $derived.by(() => { let n = 0; for (const m of Object.values(this.kinds)) for (const r of m.values()) if (!r._deleted && !isComplete(r) && !this.missingParked(r) && !isAttachmentRecord(r)) n++; return n; }); // an attachment is a photo record with no picture, read whole here (round eighty-seven, t3) // a record whose missing fields are all parked is listed on Sync with Apply, not counted here (round sixty-two; the clock review's 3)
  get incomplete(): number {
    return this.incompleteN; // derived, not a scan of every record on every render (round fifty-four, 2; the second reviewer's finding 27)
  }

  /* ---- writes ---- */
  /**
   * A write pressed while the collection is still opening waits for the opening, rather than being refused with
   * "collection not loaded": in Firefox on the owner's PC, a space named and added in the first moments of /places was
   * refused so (round seventy-four). Only a write made while not ready waits, so a loaded collection's writes run as before;
   * with no opening begun, the write is refused as before.
   */
  private async untilOpen(): Promise<void> {
    if (this.loading) await this.loading;
  }
  private tick = () => {
    if (!this.clock) throw new Error('collection not loaded');
    return this.clock.tick();
  };
  /** A short id that is unique per change on every device: wall time and counter in base 36 plus the whole device id (older ids carried its first four characters, which two devices could share). */
  private eventId(): string {
    const h = hlcDecode(this.tick());
    return 'e' + h.wall.toString(36) + h.count.toString(36).padStart(2, '0') + h.device;
  }

  /**
   * `source`: 'local' (an edit here; listeners are told, sync will push),
   * 'import' (a backup file: not an edit, but the server has never seen
   * it, so it is pushed too), 'server' (came down through sync: already there).
   */
  private async commit(changes: Change[], source: 'local' | 'import' | 'server' = 'local', requireKey?: string, opts: { meta?: Record<string, unknown>; markLast?: string; requireMeta?: MetaCondition[]; requireEmpty?: boolean } = {}): Promise<void> {
    if (!changes.length && !opts.meta && !opts.markLast) return;
    const own = source !== 'server';
    // The grower's own writes are checked as a pull or a file is: a value of a type its field never takes (a form's
    // "1e999", which is Infinity) is refused here, with the reason, rather than stored and refused by every other device
    // (round fifty-eight; the client review).
    if (source === 'local') {
      const bad = changes.map((c) => changeError(c)).find((e) => e);
      if (bad) { this.lastWriteError = bad; throw new Error(bad); }
      this.stampPast(changes);
    }
    // The vault first. If it refuses (a full phone), nothing is applied, the page keeps showing what is stored, and the error is kept for the page to show.
    let advance = () => {};
    try {
      // Only what the vault kept is applied: a change it declined (another under the same stamp already stored and ranking
      // higher) is not shown here either, so the screen and the disk agree without a reload (round sixteen, 4).
      const stored = await appendChanges(changes, source === 'server', source === 'local', requireKey, opts);
      changes = stored.kept;
      advance = () => this.advanceOver(stored);
      // A photograph's removal seen from anywhere (here, a pull, a file) is noted at once, whatever the record folds to:
      // the server may drop the bytes on a peer's say-so, and a later revival (an Undo, an edit made offline elsewhere)
      // then needs the pixels sent again from whoever kept them. The engine checks each noted photograph against the
      // server before trusting its upload record (round fifty-two, 2).
      const removedIds = changes.filter((c) => c.kind === 'photo' && c.field === '_deleted' && c.value === true).map((c) => c.id);
      if (removedIds.length) await this.noteUnverified(removedIds);
      // A stored change displaced under its stamp (a higher-ranking one arrived) has no inverse in the incremental fold:
      // the fold is rebuilt from the log, so the displaced record leaves the screen and cannot be edited into a fragment
      // the disk does not have (round seventeen, 3). Other tabs rebuild on the 'refold' notice.
      if (stored.replaced.length) {
        if (own) this.lastWriteError = null;
        await this.rebuild();
        if (source !== 'server') for (const fn of this.listeners) fn(changes);
        return;
      }
    } catch (e) {
      // Said on the record pages as "this change was not saved" only when it was the grower's change, or their file's: a
      // batch from sync that could not be stored is the sync page's to report, and it is fetched again (round fifty-eight).
      // A write its caller made conditional, and refused for it, is the caller's to read (`putWith`), not a failure.
      if (own && !metaRefused(e)) this.lastWriteError = await writeErrorText(e);
      throw e;
    }
    if (own) this.lastWriteError = null;
    this.foldSome(changes);
    advance(); // after the fold, so a snapshot written meanwhile never claims a row its records do not hold yet (round sixty-seven)
    if (!changes.length) return;
    this.checkClock(); // the line under the top bar follows a write, not only a load (round sixty; the first outside review's 17)
    if (source !== 'server') for (const fn of this.listeners) fn(changes);
  }
  /**
   * The frontier moves over a write of this tab's only when its rows follow the frontier with no gap: a gap is another
   * tab's row this tab has not folded, and moving past it lost that row until a reload (round fifty-five, 1; both
   * reviewers' first finding). Otherwise the catch-up reads from the frontier, folds the other tab's rows and skips this
   * tab's own. A claim (a write that mints numbers) moves it too since round sixty-seven (triage-66 R13): it did not, and
   * the next write re-read every change since the load.
   */
  private advanceOver(stored: { seq: number; first: number }): void {
    if (stored.first && stored.first === this.lastSeq + 1) this.lastSeq = stored.seq;
    else if (stored.first > this.lastSeq + 1) queueMicrotask(() => this.followOther(this.catchUp()));
  }

  /** Called after every write the server has not seen (local edits and imports, not pulls); sync uses it to schedule a push. */
  private listeners = new Set<(changes: Change[]) => void>();
  onLocalChange(fn: (changes: Change[]) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  /** This machine: what sync names batches by and the hold rule matches; the same in every tab. */
  private deviceId = '';
  get device(): string {
    return this.deviceId;
  }
  /** This tab's writer id: the device plus a tag, what stamps carry. */
  get writer(): string {
    return this.clock?.device ?? '';
  }
  /** Every HLC folded into this tab's state, so a write announced by another tab is read once, not the whole log. */
  private applied = new Set<string>();
  /**
   * A local change to a field is stamped past the field's current stamp, so the edit always wins the field (round eight,
   * 4; round sixty), however far ahead that stamp is, and flagged as made past it (`hlcPast`, round sixty-one).
   *
   * The rule that makes the writer and its peers agree (round sixty-one, decision 1). A field's stamp far ahead is either
   * right (this clock was set back) or a fast clock's (this device's, or a peer's folded before its arrival was known).
   * This clock cannot tell which, so the edit is placed just past it and shows here at once. Every device then judges
   * every stamp by the same facts: a stamp read from a clock is parked when it is more than two days past the arrival of
   * the batch that carried it, on every device, this one included (the engine learns its own batches' arrivals from the
   * listing); a stamp made past another carries the flag in its counter and is never held or parked, since it says only
   * that the edit came after what it replaced, not what any clock read (`isPastStamp`). So the fast clock's old stamp
   * is parked everywhere alike, and the edit made after the clock was put right shows everywhere alike, though its stamp
   * is as far ahead as the one it was placed after; a later edit on any device is placed past it in turn. The edit-time
   * rebase of round sixty (`staleOwn`) is gone: it parked one stamp before the write, in its own transaction, and its
   * three faults went with it (the clock review's 1, 2, 5 and 6).
   */
  private stampPast(changes: Change[]): Change[] {
    const given = new Set<string>(); // the stamps given out in this commit: two fields bumped past stamps that differ only by writer must not land on one stamp (round twelve, 4)
    // Beside each stamp, the corrected clock at writing (round sixty-three; outside review B9): a stamp placed past another
    // says only where the change sits in the order, and this says when it was made. Information only: no fold reads it.
    const at = nowMs();
    for (const c of changes) {
      c.w = at;
      const k = recKey(c.kind, c.id);
      let prev = this.seen.get(k + '\0' + c.field); // the fold's own key: record, NUL, field
      // Whether a record is deleted is decided against its latest edit to any field, so a removal must clear that too.
      if (c.field === '_deleted') { const e = this.seen.get(k + '\0*'); if (e !== undefined && (prev === undefined || hlcCompare(e, prev) > 0)) prev = e; }
      // A peer's change to this field that the fold is holding (stamped far ahead by a wrong clock) would take the field
      // when it comes due; an edit made here in the meantime is stamped past it instead, since the person saw the field as it is (round forty-nine, 1).
      // But only past one within a day of the corrected clock (a clock a few hours wrong): a stamp years ahead is a broken
      // clock's, not an edit to defer to, and stamping past it would carry the bad clock to this device and to every
      // device that then held this edit too (round fifty-one, 1). Such an edit is stamped at real time and shows
      // everywhere at once; the held change, when it comes due, is the last word then. The day is counted from the
      // latest the real time may be (`latestNowMs`): while a large correction waits for a reading, a peer's change from
      // twelve hours ago is days past the raw clock, and the grower's later edit lost to it once the correction came into
      // force (round sixty-nine; triage-68 R2, R46-17).
      // Every held stamp of the record the change could lose to, not of its own field alone (round seventy; triage-69 R2,
      // the self-review's D2): whether a record is removed is decided against the latest edit to any of its fields, so a
      // removal follows a held edit to any of them, each within the day, and an edit follows a held removal, which would
      // otherwise take the edit with the plant once it folded.
      const reach = latestNowMs() + FOLLOW_HELD_MS;
      for (const f of c.field === '_deleted' ? fieldsOf(c.kind, this.state.get(k)) : [c.field, '_deleted']) {
        const heldT = this.seen.get(k + '\0held\0' + f);
        if (heldT !== undefined && hlcWall(heldT) <= reach && (prev === undefined || hlcCompare(heldT, prev) > 0)) prev = heldT;
      }
      // The edit always takes the field (round sixty; three reviews: an edit stored and never shown). Rounds fifty-one and
      // fifty-two stamped at real time when the field's stamp was a day or more ahead, so that a corrected device would
      // not carry its old fast clock on; but a clock set BACK makes a right stamp look ahead too, and the edit was stored
      // under it and lost, silently, on every device. The two cannot be told apart by this clock alone, so the edit is
      // stamped just past the field's stamp, flagged (see above).
      if (prev !== undefined && hlcCompare(c.t, prev) <= 0) c.t = hlcPast(prev, this.writer);
      // A field left at real time keeps its stamp; only an actual collision moves: with a stamp given out in this commit, or with
      // one already in the fold (two commits bumped past the same held stamp, round thirteen, 7), since the store refuses a repeat.
      while (given.has(c.t) || this.applied.has(c.t)) c.t = hlcAfter(c.t, this.writer);
      given.add(c.t);
    }
    return changes;
  }

  /** Upsert any record kind from a plain object. Only changed fields are written. */
  async put(kind: Kind, id: string, fields: Record<string, unknown>): Promise<void> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    await this.commit(this.putChanges(kind, id, fields));
  }
  /**
   * A record edit, the lines it stands for and the other records it touches, in one commit (round fifty-one, 3): the
   * plant edit form wrote the place, then the move line, then the rename note, then the acquired line, and a page closed
   * between any two left a move with no line or a line with no move. Each entry of `also` is another record's fields;
   * each of `events` a line on the timeline. With `opts.requireMeta` the write is made only while those meta records
   * are as given, read in its own transaction, and it resolves to a `PutResult` (round sixty-nine, for triage-68 X6).
   */
  putWith(kind: Kind, id: string, fields: Record<string, unknown>, events?: Array<Omit<PlantEvent, 'id'>>, also?: Array<{ kind: Kind; id: string; fields: Record<string, unknown> }>, opts?: { meta?: Record<string, unknown>; markLast?: string }): Promise<void>;
  putWith(kind: Kind, id: string, fields: Record<string, unknown>, events: Array<Omit<PlantEvent, 'id'>>, also: Array<{ kind: Kind; id: string; fields: Record<string, unknown> }>, opts: { meta?: Record<string, unknown>; markLast?: string; requireMeta: MetaCondition[]; requireEmpty?: boolean }): Promise<PutResult>;
  async putWith(kind: Kind, id: string, fields: Record<string, unknown>, events: Array<Omit<PlantEvent, 'id'>> = [], also: Array<{ kind: Kind; id: string; fields: Record<string, unknown> }> = [], opts: { meta?: Record<string, unknown>; markLast?: string; requireMeta?: MetaCondition[]; requireEmpty?: boolean } = {}): Promise<PutResult | void> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    const said = this.acquireLines([{ kind, id, fields }, ...also], events);
    const changes = this.putChanges(kind, id, fields);
    for (const o of [...also, ...said.also]) {
      // A record removed in the same commit, as `remove` and `removeEvents` write it: `diff` passes over `_` fields, so
      // `{ _deleted: true }` is written here (round sixty-two; Archive's Undo in one commit, outside review A25).
      if (o.fields._deleted === true && Object.keys(o.fields).length === 1) {
        if (this.state.get(recKey(o.kind, o.id))?._deleted !== true) changes.push({ t: this.tick(), kind: o.kind, id: o.id, field: '_deleted', value: true });
        continue;
      }
      // A line brought back in the same commit as what it set (round 394: the Undo of a removed Repotted or Died line). A plant or a batch comes back through `restore`, which minds its number.
      if (o.kind === 'event' && o.fields._deleted === false && Object.keys(o.fields).length === 1) {
        if (this.state.get(recKey(o.kind, o.id))?._deleted === true) changes.push({ t: this.tick(), kind: o.kind, id: o.id, field: '_deleted', value: false });
        continue;
      }
      changes.push(...this.putChanges(o.kind, o.id, o.fields));
    }
    for (const e of [...events, ...said.events]) {
      const eid = this.eventId();
      changes.push(...diff('event', eid, { ...e, id: eid } as unknown as Record<string, unknown>, undefined, this.tick));
    }
    // Contract C1 (round sixty-seven): `opts.meta` and `opts.markLast` are written in the vault's transaction with the
    // changes, so the example's seed and its marks land together or not at all (triage-66 V5). `opts.requireMeta` is read
    // in that transaction too (round sixty-nine, for triage-68 X6): when one is not as required, nothing is written or
    // shown, and the result says which.
    try {
      await this.commit(changes, 'local', undefined, opts);
    } catch (e) {
      if (metaRefused(e)) return { ok: false, refused: e.key };
      throw e;
    }
    return { ok: true };
  }
  /**
   * The log's "Acquired" line says the plant's own date and source, so a write of either says it again (round 442; the
   * outside reviews of 29 December 2026): the plant's edit form did, and My plants' "Set" on many, a corrected sheet's
   * update, an import's fill and the Undo of each left the old source in the log. By the form's rule: with a date; a
   * plant filed with none gets its line with the day. A line the caller writes itself is the caller's, and a note that
   * is not a source ("potted up from S-0004") stays.
   */
  private acquireLines(writes: Array<{ kind: Kind; id: string; fields: Record<string, unknown> }>, events: Array<Omit<PlantEvent, 'id'>>): { also: Array<{ kind: Kind; id: string; fields: Record<string, unknown> }>; events: Array<Omit<PlantEvent, 'id'>> } {
    const out: ReturnType<typeof this.acquireLines> = { also: [], events: [] };
    const own = new Set(writes.filter((w) => w.kind === 'event').map((w) => w.id));
    for (const { kind, id, fields } of writes) {
      if (kind !== 'accession' || !('sourceFrom' in fields || 'acquired' in fields)) continue;
      const was = this.accession(id);
      if (!was) continue;
      const now = { acquired: was.acquired, sourceFrom: was.sourceFrom, ...fields } as Pick<Accession, 'acquired' | 'sourceFrom'>;
      const d = now.acquired || null, src = (now.sourceFrom ?? '').trim();
      if (!d || (d === (was.acquired || null) && src === (was.sourceFrom ?? '').trim())) continue;
      const line = this.events(id).find((e) => e.t === 'acquire'), note = src ? `from ${src}` : null;
      if (!line) { if (!was.acquired && !events.some((e) => e.acc === id && e.t === 'acquire')) out.events.push({ acc: id, d, t: 'acquire', note }); continue; }
      if (own.has(line.id)) continue;
      const keep = line.note != null && !line.note.startsWith('from ');
      if (line.d !== d || (!keep && (line.note ?? null) !== note)) out.also.push({ kind: 'event', id: line.id, fields: keep ? { d } : { d, note } });
    }
    return out;
  }
  /** The "Acquired" line that came with a plant's day, for an Undo that takes the day back: null where the line says another day or another thing. */
  acquireLineOf(id: string): string | null {
    const day = this.accession(id)?.acquired, line = this.events(id).find((e) => e.t === 'acquire');
    return day && line && line.d === day && (line.note == null || line.note.startsWith('from ')) ? line.id : null;
  }
  private putChanges(kind: Kind, id: string, fields: Record<string, unknown>): Change[] {
    const current = this.state.get(recKey(kind, id));
    // A plant growing that still carries a deaccession (round eighty-six's "Mark growing" set the status alone) is held,
    // and its next edit clears the stale reason, day and note with it (round eighty-seven, the stage 3 fixes; review M3).
    if (kind === 'accession' && current && !('deacc' in fields) && current.deacc != null && (('status' in fields ? fields.status : current.status) === 'growing')) fields = { ...fields, deacc: null, deaccOn: null, deaccNote: null };
    // An earlier name the log's rename line records and the plant's identification history does not (a rename made on
    // round eighty-six, which wrote the line alone) is added by the plant's next edit (review M2): `earlierNames`.
    if (kind === 'accession' && current && !('idHistory' in fields)) { const h = this.earlierNames(id); if (h.added) fields = { ...fields, idHistory: h.list }; }
    // A notes edit says which text it was based on (the stamp of the notes it saw), so a device that receives it can tell
    // an edit made in sight of its text from one made blind to it, and log only the second (round twenty-five, 2). The
    // caller may say the base itself (an editor opened before a pull); otherwise it is the text on screen now.
    let changes = diff(kind, id, fields, current, this.tick);
    const pair = NOTES_PAIR[kind];
    if (pair) {
      // The base goes out exactly when the notes do (round twenty-six, 2): a save that re-sends unchanged notes must not
      // record a base, and a real edit must carry one even when it equals the last one `diff` would have dropped. The base
      // is stamped right after the notes, by the same writer, which is how a reader pairs the two. A species' own notes
      // carry one too since round fifty-nine (`myNotesBase`), so its replaced texts are read from the log as a plant's are.
      const [notesField, baseField] = pair;
      const notesChange = changes.find((c) => c.field === notesField);
      changes = changes.filter((c) => c.field !== baseField);
      if (notesChange) {
        const base = baseField in fields ? (fields[baseField] as string | null) : this.notesStamp(kind as NotesKind, id);
        const at = changes.indexOf(notesChange);
        changes.splice(at + 1, 0, { t: this.tick(), kind, id, field: baseField, value: base ?? null });
      }
    }
    return changes;
  }
  /** The stamp of a record's current notes (a species' `myNotes`), null when none: what an edit to them is based on. */
  notesStamp(kind: NotesKind, id: string): string | null {
    return this.seen.get(recKey(kind, id) + '\0' + NOTES_PAIR[kind][0]) ?? null;
  }
  /** The stamps the fold is holding now: a peer's changes, stamped ahead of this clock, in the log and not yet in the state. */
  heldList(): string[] {
    return [...this.heldStamps];
  }
  /** This device's latest stamp among the fields' current values, read from the fold, not the log: the clock check's reading (round fifty-eight; it read the whole log on every open). */
  ownLatest(): string {
    let best = '';
    const followed = this.heldWalls();
    // A stamp made past another's (`isPastStamp`) says nothing of this clock: it is as far ahead as the field it was placed after (round sixty-one).
    for (const t of this.seen.values()) if (typeof t === 'string' && t.length > 18 && t[13] === '-' && this.isOwnStamp(t) && !followed.has(hlcWall(t)) && !isPastStamp(t) && hlcCompare(t, best) > 0) best = t; // the map holds a removal's '1' and '0' beside the stamps
    return best;
  }
  /** The wall times of the stamps held now: an own stamp on one of them was given just past a held change (stampPast), and is not this clock running ahead. */
  heldWalls(): Set<number> {
    return new Set([...this.heldStamps].map(hlcWall));
  }
  /** Whether a stamp was written by this device (any of its tabs). */
  isOwnStamp(t: string | null | undefined): boolean {
    return !!t && hlcDecode(t).device.startsWith(this.deviceId);
  }

  async remove(kind: Kind, id: string): Promise<void> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    const ids = [id, ...(kind === 'event' ? this.renumberTwins(id, false) : [])]; // a repair's note shown once goes with its twins (round sixty-three)
    await this.commit(ids.map((x) => ({ t: this.tick(), kind, id: x, field: '_deleted', value: true })));
  }

  /**
   * Bring a removed record back. A plant or batch may come back to a number another one took while it was removed (a
   * peer minted it offline; the repair skips removed records): the one coming back yields, and takes the next free number
   * with a line on its page saying so, since the one that held the number on, live, may already have its label printed
   * (round fifty-nine; the round forty-one review, 5). Returns the change of number, if there was one, for the page to say.
   */
  async restore(kind: Kind, id: string): Promise<{ from: string; to: string; unknown?: boolean } | null> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    const back: Change = { t: this.tick(), kind, id, field: '_deleted', value: false };
    const rec = this.state.get(recKey(kind, id));
    if ((kind !== 'accession' && kind !== 'sowing') || !rec) {
      // A repair's note shown once comes back with the twins it was removed with (round sixty-three).
      const twins = kind === 'event' ? this.renumberTwins(id, true).map((x): Change => ({ t: this.tick(), kind, id: x, field: '_deleted', value: false })) : [];
      await this.commit([back, ...twins]);
      return null;
    }
    // A record coming back yields its number only to a record made while it was away: one that held the number before
    // the removal (two devices gave it out offline) is the duplicate the grower already had, which the record pages offer
    // to renumber with the keeper chosen by first stamp; renumbering the restored one here reversed that choice, without
    // being asked (round sixty; the first outside review's 14). One commit: the return, the number and its line.
    const from = kind === 'accession' ? accNo(rec as unknown as Accession) : sowNo(rec as unknown as Sowing);
    const removedAt = this.seen.get(recKey(kind, id) + '\0_deleted');
    // Whether the other record came while this one was removed is read from the order in which the two reached this
    // device: the removal's row and the other record's first change's (round sixty-one; the records review's 12). The
    // stamps of a peer's first change and of this device's removal are two clocks: a peer four minutes fast was judged to
    // have made its plant after the removal when it made it before, and the note said so. The order of arrival is one
    // device's and says what this device saw: the number was another plant's here while this one was away. A change stored
    // before the order was kept (before round sixty-one) has no place in it. Such a removal is still before any change that
    // has one; when the other record has none either, which came first is not known (round sixty-two; A22), as after a
    // replace from a backup, which carries no order of arrival (the second pass; the data review's 6, N3). Then the
    // record that stayed live keeps the number, since its label is the one likely printed, and the one coming back takes
    // the next, with a note saying the order is not known: renumbering the live one ("Renumber now" by first stamp) was
    // the wrong way round, and the pages said the number was shared because two devices gave it out, which they had not.
    const others = this.withNumber(kind, from).filter((o) => o.id !== id);
    let madeSince = false, unknown = false;
    if (removedAt && others.length) {
      const firsts = others.map((o) => this.born.get(recKey(kind, o.id))).filter((b): b is string => !!b);
      try {
        const at = await arrivalsOf([removedAt, ...firsts]);
        const gone = at.get(removedAt);
        if (gone === undefined) { madeSince = firsts.some((b) => at.has(b)); unknown = !madeSince; }
        else madeSince = firsts.some((b) => (at.get(b) ?? -1) > gone);
      } catch {
        unknown = true; // the order could not be read: not known, and the live record keeps the number
      }
    }
    if (!madeSince && !unknown) { await this.commit([back]); return null; }
    const yearIn = /^(\d{4})-/.exec(from)?.[1];
    const taken = this.takenNumbers(kind);
    // An item comes back as the accession's next free item, its letter written with its number; a plant holding the bare
    // number comes back with its items moved to its new number, each with its line, in the same commit (round
    // eighty-seven, the stage 3 fixes; review S1).
    const holder = kind === 'accession' && asItem(rec) ? this.state.get(recKey('accession', rec.itemOf as string)) : undefined;
    const base = holder && isComplete(holder) ? accNo(holder as unknown as Accession) : null;
    const letter = base ? nextItem(base, (n) => taken.has(n)) : null;
    const to = base && letter ? itemNumber(base, letter) : kind === 'accession' ? nextAccession(taken, this.scheme, yearIn ? Number(yearIn) : new Date(nowMs()).getFullYear()) : nextAccession(taken, { mode: 'prefix', prefix: `S${(rec as unknown as Sowing).sown.slice(0, 4)}`, width: 3 });
    taken.add(to);
    const what = kind === 'accession' ? 'plant' : 'batch';
    const eid = this.eventId();
    const why = unknown ? `another ${what} numbered ${from} is on this device, and which of the two this device received first is not known, so the ${what} that stayed keeps the number.` : `another ${what} numbered ${from} reached this device while this one was removed.`;
    const ev: PlantEvent = { id: eid, acc: id, d: localDate(), t: 'note', note: `Renumbered from ${from} to ${to} when it was brought back: ${why}` };
    const fields = kind === 'sowing' ? { no: to } : base && letter ? { acc: to, item: letter } : holder ? { acc: to, item: null, itemOf: null } : { acc: to };
    const changes = [back, ...diff(kind, id, fields, rec, this.tick), ...diff('event', eid, ev as unknown as Record<string, unknown>, undefined, this.tick)];
    if (kind === 'accession' && !holder) for (const it of this.itemsOf(id)) {
      const l = taken.has(itemNumber(to, it.item!)) ? nextItem(to, (n) => taken.has(n)) : it.item!;
      if (!l) continue;
      const now = itemNumber(to, l);
      taken.add(now);
      const ie = this.eventId();
      changes.push(...diff('accession', it.id, l === it.item ? { acc: now } : { acc: now, item: l }, this.state.get(recKey('accession', it.id)), this.tick));
      changes.push(...diff('event', ie, { id: ie, acc: it.id, d: localDate(), t: 'note', note: `Renumbered from ${accNo(it)} to ${now}: the plant it was split from, ${from}, was brought back as ${to}.` }, undefined, this.tick));
    }
    await this.commit(changes);
    return unknown ? { from, to, unknown } : { from, to };
  }

  /* ---- items and deaccession (round eighty-seven, t1; $core/identity) ---- */

  /**
   * The record that holds an accession's bare number, for a plant of it: the plant itself, or the one its `itemOf` names
   * (removed or not: an item outlives the plant first filed under the number, whose number it still carries).
   */
  accessionHolder(id: string): Accession | undefined {
    const r = this.state.get(recKey('accession', id));
    if (!r || !isComplete(r)) return undefined;
    const of = asItem(r) ? this.state.get(recKey('accession', r.itemOf as string)) : undefined;
    return (of && isComplete(of) ? of : r) as unknown as Accession;
  }
  /**
   * A plant's earlier names: its identification history, with those its own rename lines record and the history does not
   * (a rename made on round eighty-six; review M2). Read, never written by the reading: the plant's next edit writes them.
   */
  earlierNames(id: string): { list: EarlierName[]; added: boolean } {
    return withRenameLines(this.state.get(recKey('accession', id))?.idHistory, this.events(id));
  }
  /** The live items split off this plant (its `itemOf`), by letter. */
  itemsOf(id: string): Accession[] {
    return this.accessions.filter((a) => a.itemOf === id && asItem(a)).sort((a, b) => (a.item!.length - b.item!.length) || a.item!.localeCompare(b.item!));
  }
  /** The live plants of an accession: the plant holding the number first, then its items by letter. */
  accessionPlants(id: string): Accession[] {
    const holder = this.accessionHolder(id);
    if (!holder) return [];
    const items = this.accessions.filter((a) => a.itemOf === holder.id && asItem(a)).sort((a, b) => (a.item!.length - b.item!.length) || a.item!.localeCompare(b.item!));
    const h = this.state.get(recKey('accession', holder.id));
    return [...(h && !h._deleted ? [holder] : []), ...items];
  }
  /**
   * The changes that carry an edit of shared fields (`SHARED_FIELDS`) to the other plants of an accession, as `putWith`'s
   * `also`: one commit, so the plants of one accession never differ in their name or provenance by a page closed midway.
   */
  sharedWith(id: string, fields: Record<string, unknown>): Array<{ kind: Kind; id: string; fields: Record<string, unknown> }> {
    const shared = pickShared(fields);
    if (!Object.keys(shared).length) return [];
    return this.accessionPlants(id).filter((a) => a.id !== id).map((a) => ({ kind: 'accession' as const, id: a.id, fields: shared }));
  }
  /**
   * Split an item off a plant (round eighty-seven; F1): a new plant record under the accession's number and the next free
   * letter, "2026-0012/A", with the accession's shared fields as they stand, its own place, and a line on each plant. The
   * letter is chosen inside the vault's own transaction against every number ever given here, as a new plant's number
   * is, so two tabs never give one letter twice. Returns the item.
   */
  async splitItem(fromId: string, o: { how: string; d: string; locationId?: string | null }): Promise<Accession> {
    if (!this.ready) await this.untilOpen();
    const from = this.state.get(recKey('accession', fromId));
    if (!from || !isComplete(from)) throw new Error('That plant is not on this device.');
    const holder = this.accessionHolder(fromId)!;
    const base = accNo(holder);
    const id = this.newId('r');
    return this.claim('accession', (issued) => {
      const taken = this.takenNumbers('accession');
      const letter = nextItem(base, (no) => issued.has(no) || taken.has(no));
      if (!letter) throw new Error(`${base} has no free item letter left (A to ZZ).`);
      const no = itemNumber(base, letter);
      const shared = pickShared(from as unknown as Record<string, unknown>);
      const rec: Record<string, unknown> = { ...shared, id, acc: no, item: letter, itemOf: holder.id, status: 'growing', locationId: o.locationId === undefined ? (from.locationId ?? null) : o.locationId };
      const changes: Change[] = [...diff('accession', id, rec, undefined, this.tick)];
      const fromNo = accNo(from as unknown as Accession);
      changes.push(...diff('event', this.eventId(), { acc: id, d: o.d, t: 'note', note: `Split off ${fromNo} as item ${letter} of ${base} (${o.how})` }, undefined, this.tick));
      changes.push(...diff('event', this.eventId(), { acc: fromId, d: o.d, t: 'note', note: `Item ${no} split off (${o.how})` }, undefined, this.tick));
      return { changes, result: rec as unknown as Accession };
    });
  }
  /**
   * A plant no longer held (round eighty-seven; F1), with its reason, day and note: the record stays, with its log and its
   * photographs, and is listed under "No longer held". Its status follows (dead for died and propagation failed, archived
   * otherwise), so a version that does not read the reason still takes it off the growing list. One commit with its line.
   */
  async deaccession(id: string, o: { reason: DeaccReason; on: string; note?: string | null }): Promise<PlantEvent> {
    const note = o.note?.trim().slice(0, NOTE_MAX) || null;
    return this.addEventWith({ acc: id, d: o.on, t: 'note', note: `No longer held: ${DEACC_LABEL[o.reason].toLowerCase()}${note ? `; ${note}` : ''}` }, 'accession', id, { deacc: o.reason, deaccOn: o.on, deaccNote: note, status: deaccStatus(o.reason) });
  }
  /** Back in the collection: the deaccession cleared and the plant growing, with a line saying what it had been. */
  async reaccession(id: string): Promise<void> {
    const r = this.state.get(recKey('accession', id));
    const why = r ? deaccOf(r) : null;
    const on = r && typeof r.deaccOn === 'string' ? r.deaccOn : null;
    await this.addEventWith({ acc: id, d: localDate(), t: 'note', note: `Held again${why ? ` (it was recorded as ${DEACC_LABEL[why].toLowerCase()}${on ? ` on ${on}` : ''})` : ''}` }, 'accession', id, { deacc: null, deaccOn: null, deaccNote: null, status: 'growing' });
  }
  /**
   * What "No longer held" lists: plants deaccessioned, plants marked dead before deaccession had a reason, and plants
   * removed, whose records stay in the log. Each kind apart, newest number first.
   */
  noLongerHeld(): { deaccessioned: Accession[]; dead: Accession[]; removed: Accession[] } {
    const deaccessioned: Accession[] = [], dead: Accession[] = [], removed: Accession[] = [];
    for (const a of this.accessions) { if (deaccOf(a)) deaccessioned.push(a); else if (a.status === 'dead') dead.push(a); }
    for (const r of this.kinds.accession.values()) if (r._deleted && isComplete(r)) removed.push(r as unknown as Accession);
    removed.sort((a, b) => byNumberNewest(accNo(a), accNo(b)));
    return { deaccessioned, dead, removed };
  }

  /** The next number, for the year of `acquired` when given: a plant acquired on 31 December filed at 00:05 is a 2026 plant, and the form's preview and the number it gets agree (round twenty-five, 4). */
  nextAccessionNumber(scheme: NumberingScheme = this.scheme, acquired?: string | null): string {
    return nextAccession(this.takenNumbers('accession'), scheme, yearOf(acquired));
  }
  /** How many plant numbers this device has ever given, removed plants included: a number is never reused. */
  get numbersIssued(): number {
    return this.takenNumbers('accession').size;
  }

  /** A new plant. Its number is minted, or taken from `acc` when the grower brings one; a number already in use is refused, never overwritten. */
  async addAccession(a: Omit<Accession, 'id' | 'status'> & { id?: string; status?: Accession['status'] }): Promise<Accession> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    return (await this.addAccessions(1, a))[0];
  }

  /**
   * Several plants of one kind in one commit: all land, with consecutive numbers, or none does, so a full phone partway
   * through cannot leave two of five saved under a notice that says nothing was (round sixteen, 14; the eighth
   * reviewer's atomic fix). The number is chosen inside the vault's own transaction (see `appendChangesClaiming`): two
   * tabs adding at once get two runs of numbers. A number the grower brings goes on the first plant only; the rest are minted
   * as usual, and the form says so (round seventeen, 12).
   *
   * `each` gives a plant its own fields over `a`, by its place in the batch (round sixty-two; the grower review, 2): the
   * import passes every number its review showed, with each plant's import key, so the collection never mints inside an
   * import and the numbers given are the numbers shown. A number given here that is already issued is refused, as the
   * first one is.
   */
  async addAccessions(n: number, a: Omit<Accession, 'id' | 'status'> & { id?: string; status?: Accession['status'] }, each?: Array<Partial<Omit<Accession, 'id' | 'status'>>>): Promise<Accession[]> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    const wanted = a.acc?.trim() || null;
    const ids = Array.from({ length: Math.max(1, n) }, (_, i) => (i === 0 && a.id ? a.id : this.newId('r')));
    const given = ids.map((_, i) => each?.[i]?.acc?.trim() || (i === 0 ? wanted : null));
    return this.claim('accession', (issued) => {
      const taken = new Set(issued); // grows as each number is minted, so the next is chosen against the batch so far
      for (const g of given) if (g) taken.add(g); // a minted number never takes one given later in the batch
      const changes: Change[] = [];
      const result: Accession[] = [];
      for (const [i, id] of ids.entries()) {
        const no = given[i] ?? nextAccession(taken, this.scheme, yearOf(each?.[i]?.acquired ?? a.acquired));
        // A number given is one this app keeps (round eighty-five; outside review A10): one of 309 digits hung the form.
        const bad = given[i] ? plantNumberProblem(no) : null;
        if (bad) throw new Error(`Plant number ${no.length > 40 ? `${no.slice(0, 40)}…` : no} cannot be used: ${bad}. Pick another.`);
        if (given[i] && issued.has(no)) throw new Error(`Plant number ${no} is already used. A number is never reused. Pick another.`);
        taken.add(no);
        // The kind of name filed with the name it describes (round eighty-seven, M1; `withKindOf`).
        const r: Accession = withKindOf({ status: 'growing', ...a, ...each?.[i], id, acc: no });
        changes.push(...diff('accession', id, r as unknown as Record<string, unknown>, undefined, this.tick));
        if (r.acquired) changes.push(...diff('event', this.eventId(), { acc: id, d: r.acquired, t: 'acquire', note: r.sourceFrom ? `from ${r.sourceFrom}` : null }, undefined, this.tick));
        result.push(r);
      }
      return { changes, result };
    });
  }

  /** A write that mints numbers: the vault hands `build` every number ever issued here, `build` chooses outside it, and the changes are stored and applied as one commit. */
  /** Claims run one at a time in this tab: the build reads the fold, and a second claim must see the first's result (a pot-up reading the pot) before it builds (round fifty-two, 3). */
  private claimChain: Promise<unknown> = Promise.resolve();
  private claim<T>(kind: NumberKind, build: (issued: Set<string>) => { changes: Change[]; result: T }): Promise<T> {
    const run = this.claimChain.then(() => this.claimNow(kind, build));
    this.claimChain = run.catch(() => undefined /* the chain only orders the claims; each caller awaits its own run and meets its own failure */);
    return run;
  }
  private async claimNow<T>(kind: NumberKind, build: (issued: Set<string>) => { changes: Change[]; result: T }): Promise<T> {
    let made: Change[] = [];
    let out: T;
    let stored: { seq: number; first: number } | null = null;
    try {
      out = await appendChangesClaiming(kind, this.takenNumbers(kind), (issued) => {
        const b = build(issued);
        const bad = b.changes.map((c) => changeError(c)).find((e) => e); // checked as every local write is (round fifty-eight)
        if (bad) throw new Error(bad);
        made = this.stampPast(b.changes);
        return b;
      }, (s) => (stored = s));
    } catch (e) {
      this.lastWriteError = await writeErrorText(e);
      throw e;
    }
    this.lastWriteError = null;
    for (const c of made) { const k = numberField(c); if (k && typeof c.value === 'string') this.ledger[k].add(c.value); }
    this.foldSome(made);
    const st = stored as { seq: number; first: number } | null; // set in the vault's callback, which the narrowing does not see
    if (st) this.advanceOver(st); // as `commit` does (round sixty-seven; triage-66 R13)
    for (const fn of this.listeners) fn(made);
    return out;
  }

  async addEvent(e: Omit<PlantEvent, 'id'> & { id?: string }): Promise<PlantEvent> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    const id = e.id ?? this.eventId();
    const rec: PlantEvent = { ...e, id };
    await this.put('event', id, rec as unknown as Record<string, unknown>);
    return rec;
  }

  /**
   * An event and the record change it stands for, in one commit: a death is the event and the status, an archive is the
   * status and its line, and a page closed between two commits left one without the other (round forty-nine, 1).
   */
  async addEventWith(e: Omit<PlantEvent, 'id'>, kind: 'accession' | 'sowing', id: string, fields: Record<string, unknown>): Promise<PlantEvent> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    const eid = this.eventId();
    const rec: PlantEvent = { ...e, id: eid };
    const changes = diff(kind, id, fields, this.state.get(recKey(kind, id)), this.tick);
    changes.push(...diff('event', eid, rec as unknown as Record<string, unknown>, undefined, this.tick));
    await this.commit(changes);
    return rec;
  }

  /**
   * Move plants to a place (or to none), each with its line on the timeline, in one commit (round forty-nine, 1 and 3):
   * a place's "Move plants here" moves a benchful at once, and a plant's own Move was two commits.
   */
  async movePlants(ids: string[], locationId: string | null): Promise<number> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    return (await this.movePlantsUndoable(ids, locationId)).n;
  }
  /**
   * The same, with the way back: each plant's place as it was and the lines written, so one Undo puts the plants back
   * and removes exactly those lines, in one commit (round fifty-one, 4). A plant moved on since the move is left where it is.
   */
  async movePlantsUndoable(ids: string[], locationId: string | null): Promise<{ n: number; undo: () => Promise<void> }> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    const changes: Change[] = [];
    const back: Array<{ id: string; locationId: string | null; line: string | null }> = [];
    for (const id of ids) {
      const cur = this.state.get(recKey('accession', id));
      if (!cur || cur._deleted || (cur.locationId ?? null) === locationId) continue;
      const line = locationId ? this.eventId() : null;
      back.push({ id, locationId: (cur.locationId as string | null) ?? null, line });
      changes.push(...diff('accession', id, { locationId }, cur, this.tick));
      if (line) changes.push(...diff('event', line, { acc: id, d: localDate(), t: 'move', note: `to ${this.locationName(locationId!)}` }, undefined, this.tick));
    }
    if (changes.length) await this.commit(changes);
    const undo = async () => {
      const cs: Change[] = [];
      for (const b of back) {
        const cur = this.state.get(recKey('accession', b.id));
        if (!cur || cur._deleted || (cur.locationId ?? null) !== locationId) continue; // moved on since: left there, and its line with it
        cs.push(...diff('accession', b.id, { locationId: b.locationId }, cur, this.tick));
        // Only the line of a plant put back goes: a plant moved on since keeps "to X", or its log skips a place it was in (round sixty-one; the records review, 14).
        if (b.line && this.state.get(recKey('event', b.line))?._deleted !== true) cs.push({ t: this.tick(), kind: 'event', id: b.line, field: '_deleted', value: true });
      }
      if (cs.length) await this.commit(cs);
    };
    return { n: back.length, undo };
  }

  /** One commit for many events (watering a whole bench): all land or none do. */
  async addEvents(list: Array<Omit<PlantEvent, 'id'>>): Promise<number> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    return (await this.addEventsIds(list)).length;
  }
  /** The same, returning the ids written, so a place-wide action can be undone by removing exactly those lines (round twenty-six, 5). */
  async addEventsIds(list: Array<Omit<PlantEvent, 'id'>>): Promise<string[]> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    const changes: Change[] = [];
    const ids: string[] = [];
    for (const e of list) {
      const id = this.eventId();
      ids.push(id);
      const rec = { ...e, id } as unknown as Record<string, unknown>;
      changes.push(...diff('event', id, rec, undefined, this.tick));
    }
    await this.commit(changes);
    return ids;
  }
  /** Remove several events in one commit: all go or none do. */
  async removeEvents(ids: string[]): Promise<void> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    if (!ids.length) return;
    await this.commit(ids.map((id) => ({ t: this.tick(), kind: 'event' as const, id, field: '_deleted', value: true })));
  }

  /** The numbering scheme, as a synced setting record. */
  async setScheme(s: NumberingScheme): Promise<void> {
    if (!this.ready) await this.untilOpen(); // a write pressed while the collection is still opening waits for it (round seventy-four)
    await this.put('setting', NUMBERING_SETTING, { scheme: s });
  }

  /**
   * Bulk append of already-formed changes. Say where they came from: an import
   * still has to be pushed; a sync pull does not. Everything is checked before
   * anything is stored, and stored before anything is applied: a bad batch or
   * a refused write throws and changes nothing in memory. It throws only for
   * the batch itself: the duplicate-number repair that follows is a separate
   * write, and if the vault refuses that one the batch stays stored and
   * applied, `lastWriteError` says so, and the repair runs again on the next
   * ingest.
   */
  async ingest(incoming: Change[], source: 'import' | 'server' = 'import', opts: { requireKey?: string } = {}): Promise<void> {
    // A change of a type its field never takes is left out and said, and the rest are folded, rather than the file or the
    // batch refused whole (round twenty-nine, 2).
    const { changes, dropped } = readChanges(incoming);
    if (dropped.length) console.warn(`${dropped.length} change${dropped.length === 1 ? '' : 's'} left out of this ${source === 'server' ? 'batch' : 'file'}:`, dropped.slice(0, 5));
    if (!changes.length) return;
    for (const c of changes) this.clock?.observe(c.t);
    await this.commit(changes, source, opts.requireKey);
    // A text of a plant's or batch's notes that this merge replaced unseen is not written anywhere: it stays in the log,
    // and the record's page reads it from there (`replacedNotes`; round fifty-eight, rule 5). Nor is a number two
    // records now share repaired here: a merge writes what arrived and nothing more, and the record's page says the
    // number is shared and offers "Renumber now" (round fifty-nine; the round forty-one and independent reviews).
  }

  /**
   * Rows of a backup this version cannot read, appended to the log as they are (round seventy; triage-69 R6, R47-15):
   * the fold skips and counts them, as it does the device's own (`malformed`), a backup carries them apart, and a version
   * that reads them folds them. Only rows with a stamp to be stored under, and none under a stamp the log already holds,
   * which it would displace. None goes in the outbox, which would send it to peers that set its batch aside; each waits
   * apart for a version that reads it, which sends it (`queueReadable`; round seventy-one, the self-review's D3: stored
   * as from the server, it reached no other device, even once this one read it). Returns how many it wrote.
   */
  async keepUnreadable(rows: unknown[]): Promise<number> {
    let keep = rows.filter((r) => !!r && typeof r === 'object' && typeof (r as { t?: unknown }).t === 'string' && (r as { t: string }).t.length > 0 && !!changeError(r, true)) as Change[];
    if (!keep.length) return 0;
    const here = new Set((await changesByKeys(keep.map((c) => c.t))).map((c) => c.t));
    keep = keep.filter((c) => !here.has(c.t));
    if (!keep.length) return 0;
    const stored = await appendChanges(keep, false);
    if (stored.replaced.length) await this.rebuild();
    else { this.applyHere(stored.kept); this.advanceOver(stored); }
    return stored.kept.length;
  }
  /** The texts of a plant's or batch's notes an edit replaced without having seen them, read from the log (src/lib/core/notes.ts). */
  async replacedNotes(kind: NotesKind, id: string): Promise<ReplacedNotes[]> {
    // What the fold has not applied (a peer's change held for its clock, or parked) has replaced nothing on screen yet (round fifty-nine).
    const skip = new Set([...this.heldStamps, ...this.parkedStamps]);
    const [field, baseField] = NOTES_PAIR[kind];
    return replacedNotesIn(await changesOf(kind, id), { field, baseField, skip });
  }
  /**
   * Records sharing a number, by kind and number: a duplicate the merge's repair has not written yet (a write that failed,
   * or numbers from before the ledger). Read only; the record's page says so and offers the repair (round fifty-six, 3).
   */
  private sharedNumbers = $derived.by(() => {
    const out = new Map<string, string[]>();
    const add = (kind: string, no: string, id: string) => { const k = kind + '\0' + no; const xs = out.get(k); if (xs) xs.push(id); else out.set(k, [id]); };
    for (const a of this.accessionsSorted) add('accession', accNo(a), a.id);
    for (const s of this.sowingsSorted) add('sowing', sowNo(s), s.id);
    for (const [k, ids] of out) if (ids.length < 2) out.delete(k);
    return out;
  });
  /**
   * Every live record under a number people see, in the order the repair keeps them (the record made first, first): a
   * number two devices gave out offline names two records until the grower renumbers one, and a link or a typed number
   * must not pick one of them by load order (round sixty; three reviews).
   */
  withNumber(kind: 'accession' | 'sowing', no: string): Array<Accession | Sowing> {
    const ids = this.sharedNumbers.get(kind + '\0' + no);
    if (!ids) { const one = kind === 'accession' ? this.accession(no) : this.sowing(no); return one ? [one] : []; }
    return ids.map((x) => (kind === 'accession' ? this.accession(x) : this.sowing(x))).filter((r): r is Accession | Sowing => !!r).sort((a, b) => this.keeperOrder(kind, a, b));
  }
  /** The other live records with this record's number. */
  sharesNumber(kind: 'accession' | 'sowing', id: string): string[] {
    const r = kind === 'accession' ? this.accession(id) : this.sowing(id);
    if (!r) return [];
    const no = kind === 'accession' ? accNo(r as Accession) : sowNo(r as Sowing);
    return (this.sharedNumbers.get(kind + '\0' + no) ?? []).filter((x) => x !== r.id);
  }
  /**
   * The duplicate-number repair for one number: the record page's "Renumber now", the grower's own ask. True when nothing
   * under that number is shared any more; false when the repair's write was refused (commit() says why in `lastWriteError`).
   */
  async repairNumbers(only: { kind: 'accession' | 'sowing'; no: string }): Promise<boolean> {
    const scope = { accession: new Set<string>(), sowing: new Set<string>() };
    scope[only.kind].add(only.no);
    try {
      await this.resolveDuplicateNumbers(scope);
      return true;
    } catch {
      return false; /* the duplicate stays visible on its record's page, with the button, until a repair lands */
    }
  }
  /** Which record under a shared number keeps it: the one made first, by its first stamp, which every device reads the same from the same log; by id when the stamps tie (round fifty-eight). */
  private keeperOrder(kind: 'accession' | 'sowing', a: { id: string }, b: { id: string }): number {
    const ta = this.born.get(recKey(kind, a.id)), tb = this.born.get(recKey(kind, b.id));
    if (ta && tb && ta !== tb) return hlcCompare(ta, tb);
    return a.id.localeCompare(b.id);
  }
  /** Under this record's number: which record keeps it and which the repair renumbers, as the repair will choose. Null when the number is not shared. */
  numberPlan(kind: 'accession' | 'sowing', id: string): { keeper: string; renumbered: string[] } | null {
    const others = this.sharesNumber(kind, id);
    if (!others.length) return null;
    const recs = [id, ...others].map((x) => ({ id: x })).sort((a, b) => this.keeperOrder(kind, a, b));
    return { keeper: recs[0].id, renumbered: recs.slice(1).map((r) => r.id) };
  }

  /**
   * Two devices offline at once can each mint the same next number for
   * different plants. They are different records (different identities), so
   * nothing is lost; when the grower asks ("Renumber now" on the record's
   * page; a merge no longer repairs on its own, round fifty-nine) the one
   * recorded later is given the next free number and a note says so. Every
   * device derives the same repair
   * from the same merged log: the same number (lowest free under the synced
   * scheme), the same note, and the same timestamps (one millisecond after the
   * record's latest change, tagged from the record's identity rather than
   * from this device's clock), so two devices that both run it write the
   * same changes and the log holds one note, not two.
   */
  async resolveDuplicateNumbers(scope?: { accession: Set<string>; sowing: Set<string> }): Promise<number> {
    const changes: Change[] = [];
    let renumbered = 0;
    for (const kind of ['accession', 'sowing'] as const) {
      const byNo = new Map<string, Array<Accession | Sowing>>();
      for (const r of kind === 'accession' ? this.accessions : this.sowings) {
        const no = kind === 'accession' ? accNo(r as Accession) : sowNo(r as Sowing);
        byNo.set(no, [...(byNo.get(no) ?? []), r]);
      }
      // From the log alone, never this device's ledger: every device must derive the same repair from the same merged log
      // (round eight, 5). Every number the log ever gave, not only the numbers records hold now (round sixty-seven;
      // triage-66 R8, the outside review's 19): two devices that renumbered one record offline, to 0009 and to 0008, left
      // the record on one and the other number free again, and the next repair gave it out a second time.
      const taken = this.takenNumbers(kind, false);
      for (const n of await this.numbersInLog(kind)) taken.add(n);
      // An item (2026-0012/A; round eighty-seven, t1) is repaired within its accession: it takes the accession's next free
      // letter, its number and its letter written together, and a plant holding an accession's bare number takes its
      // items with it to its new number, in the same commit, each with its line (round eighty-seven, the stage 3 fixes;
      // review S1). Two devices that each split the same plant offline both made 2026-0012/A: the repair gave the later a
      // bare 2026-0013 that still said it was item A of 2026-0012, and a holder renumbered left its items under the old
      // number. Each record's changes are placed and tagged by the record and the number it gets, as before, so every
      // device derives the same repair; a record that is not an item writes exactly what it wrote before.
      const freshOf = new Map<string, string>();
      const moved = new Set<string>();
      const write = (id: string, no: string, fresh: string, fields: Record<string, unknown>, why: string): void => {
        const rec = this.state.get(recKey(kind, id))!;
        const base = hlcDecode(rec._t);
        // Past a marked stamp (an edit placed past a fast clock's, a year ahead), the repair is placed past it with the
        // mark too, at its wall, and dated by the record's latest stamp read from a clock: stamped at the wall plus one
        // without the mark, it was parked here and on every peer by its arrival, and its note was dated a year ahead
        // (round sixty-two; the clock review's 7). Every device derives the same from the same log.
        const marked = isPastStamp(rec._t);
        const wall = marked ? base.wall : base.wall + 1;
        const when = new Date(marked ? this.lastClockStamp(kind, id, base.wall) : wall);
        // The tag is a function of the record AND the number chosen, and no real device id starts with 'zz': two devices that
        // derive the same repair write identical changes (one in the log), and two that chose differently (one of them
        // repaired from a log still missing a batch) write distinct stamps, which the ordinary merge settles the same way
        // everywhere, instead of two values under one stamp (round twelve, 3).
        const device = ('zz' + tag36(kind + ':' + id + ':' + fresh)).slice(0, 16);
        const stamp = (count: number) => (marked ? markedPast(base, count, device) : hlcEncode({ wall, count, device }));
        freshOf.set(id, fresh);
        moved.add(id);
        // A repair already in the log (folded, or stored and held because its stamp is ahead of this clock) is not
        // minted again: the store would refuse the repeat stamp on every pull (round thirteen, 7).
        // The fold's own stamp map and the held inventory too: a snapshot load has not read the stamps it restored (the first reviewer's finding 11).
        if (this.applied.has(stamp(0)) || this.heldStamps.has(stamp(0)) || this.seen.get(recKey(kind, id) + '\0' + (kind === 'accession' ? 'acc' : 'no')) === stamp(0)) return;
        let count = 0;
        for (const [field, value] of Object.entries(fields)) changes.push({ t: stamp(count++), kind, id, field, value });
        // The note's identity is the repair's own (the record, the number it had and the number it gets), not the stamp's:
        // two devices that repair from logs that differ (one has seen a later edit of the record) place their stamps
        // apart, and named by the stamp their two notes were two lines saying the same thing (round sixty-three; round
        // sixty-two's section 11). The underscore keeps `madeOn` from reading a day out of it.
        const eid = 'e_' + tag36(`renumber:${kind}:${id}:${no}:${fresh}`);
        // The day is taken in UTC, not the reader's zone: two devices in different zones must write the identical note, or the one that arrives second wins by chance.
        const note = { acc: id, d: when.toISOString().slice(0, 10), t: 'note', note: `Renumbered from ${no} to ${fresh}: ${why}` };
        for (const [field, value] of Object.entries(note)) changes.push({ t: stamp(count++), kind: 'event', id: eid, field, value });
        renumbered++;
      };
      /** The plant holding the bare number of the accession this record is an item of, or null when it is not an item. */
      const holderOf = (id: string): Record_ | null => {
        if (kind !== 'accession') return null;
        const r = this.state.get(recKey('accession', id));
        const h = r && asItem(r) ? this.state.get(recKey('accession', r.itemOf as string)) : undefined;
        return h && isComplete(h) ? h : null;
      };
      /** The next free item of a base number, or null past ZZ. */
      const freeItem = (base: string): string | null => nextItem(base, (n) => taken.has(n));
      for (const no of [...byNo.keys()].sort()) {
        if (scope && !scope[kind].has(no)) continue;
        const recs = byNo.get(no)!.filter((r) => !moved.has(r.id));
        if (recs.length < 2) continue;
        recs.sort((a, b) => this.keeperOrder(kind, a, b)); // the one made first keeps the number
        for (const r of recs.slice(1)) {
          const rec = this.state.get(recKey(kind, r.id))!;
          const what = kind === 'accession' ? 'plant' : 'batch';
          const why = `another ${what}, recorded first, had been given ${no} (on another device, or in a file merged in).`;
          const holder = holderOf(r.id);
          if (holder) {
            const base = freshOf.get(holder.id) ?? accNo(holder as unknown as Accession);
            const letter = freeItem(base);
            if (letter) {
              const fresh = itemNumber(base, letter);
              taken.add(fresh);
              write(r.id, no, fresh, { acc: fresh, item: letter }, why);
              continue;
            }
            // Past ZZ the item takes a number of its own, as any plant would, and is an item no longer.
          }
          const yearIn = /^(\d{4})-/.exec(no)?.[1];
          const b = hlcDecode(rec._t);
          const stampYear = new Date(isPastStamp(rec._t) ? this.lastClockStamp(kind, r.id, b.wall) : b.wall + 1).getUTCFullYear();
          // The year of the number being replaced, so a plant minted 2026-0007 is repaired to 2026-0008, not into its acquisition year (round fifteen, 14); the stamp's year when the number carries none.
          const fresh = kind === 'accession' ? nextAccession(taken, this.scheme, yearIn ? Number(yearIn) : stampYear) : nextAccession(taken, { mode: 'prefix', prefix: `S${(r as Sowing).sown.slice(0, 4)}`, width: 3 });
          taken.add(fresh);
          write(r.id, no, fresh, holder ? { acc: fresh, item: null, itemOf: null } : { acc: fresh }, why);
          // Its items go with it, each to the same letter under the new number (the next free one if that was ever given).
          if (kind === 'accession') for (const it of this.itemsOf(r.id)) {
            const was = accNo(it);
            const letter = taken.has(itemNumber(fresh, it.item!)) ? freeItem(fresh) : it.item!;
            if (!letter) continue;
            const now = itemNumber(fresh, letter);
            taken.add(now);
            write(it.id, was, now, letter === it.item ? { acc: now } : { acc: now, item: letter }, `the plant it was split from, ${no}, was renumbered to ${fresh}.`);
          }
        }
      }
    }
    if (changes.length) {
      for (const c of changes) this.clock?.observe(c.t);
      await this.commit(changes, 'local');
    }
    return renumbered;
  }

  /** Every number the log gives a record of this kind, in any change, current or since replaced: read for the grower's "Renumber now" only, which is rare. */
  private async numbersInLog(kind: NumberKind): Promise<Set<string>> {
    const out = new Set<string>();
    for (const c of await allChanges()) if (numberField(c) === kind && typeof c.value === 'string') out.add(c.value);
    return out;
  }
  /** The wall of a record's latest folded stamp read from a clock (not marked), or `fallback`: what a repair placed past a marked stamp is dated by (round sixty-two; the clock review's 7). */
  private lastClockStamp(kind: Kind, id: string, fallback: number): number {
    const pre = recKey(kind, id) + '\0';
    let best = 0;
    for (const [k, t] of this.seen) if (k.startsWith(pre) && !k.includes('\0held\0') && typeof t === 'string' && t.length > 18 && t[13] === '-' && !isPastStamp(t) && hlcWall(t) > best) best = hlcWall(t);
    return best || fallback;
  }

  /**
   * Every change this build can fold, for a backup's preview and a sheet. A change the fold skips (`changeError`'s shape:
   * `malformed`) is left out: a backup could not be made or opened for one (round sixty-nine; triage-68 R3, the
   * self-review's D3, R46-18). `exportLog` gives them apart, for the backup that carries them.
   */
  async exportChanges(): Promise<Change[]> {
    return (await this.exportLog()).changes;
  }
  /** The log in two parts: the changes this build can fold, and the rows it cannot, as stored (round sixty-nine; triage-68 R3). */
  async exportLog(): Promise<{ changes: Change[]; unreadable: unknown[] }> {
    const changes: Change[] = [];
    const unreadable: unknown[] = [];
    for (const c of await allChanges()) (changeError(c, true) ? unreadable : changes).push(c);
    return { changes, unreadable };
  }
}

/**
 * Whether a plant record is an item of the plant its `itemOf` names: a letter, a holder other than itself, and a number
 * that is a number and that letter ("2026-0012/A"). Round eighty-six's number repair, which knows no items, gives an item
 * sharing its number a bare number of its own and leaves `item` and `itemOf` as they were; such a plant is a plant of its
 * own now, not listed with the accession it was split from (round eighty-seven, the stage 3 fixes; review S1).
 */
function asItem(r: { id: string; acc?: unknown; item?: unknown; itemOf?: unknown }): boolean {
  return isItemLetter(r.item) && typeof r.itemOf === 'string' && r.itemOf !== r.id && splitItemNumber(typeof r.acc === 'string' ? r.acc : null)?.item === r.item;
}

/**
 * Every field a record of the kind may hold a held change to: the fields this build knows for the kind, the record's own
 * (a newer build's field it carries), and the removal itself (round seventy; triage-69 R2, for `stampPast`).
 */
function fieldsOf(kind: Kind, rec: Record_ | undefined): string[] {
  const out = new Set(['_deleted', ...Object.keys(FIELD_TYPES[kind] ?? {})]);
  if (rec) for (const f of Object.keys(rec)) if (f !== 'id' && f !== 'kind' && f !== '_t') out.add(f);
  return [...out];
}

/**
 * The `count`th stamp of a repair placed past a marked stamp `base` (round sixty-two; the clock review's 7): at its wall,
 * with the mark, the counter past `base`'s, as `hlcPast` places an edit; the next millisecond when the counter is full.
 */
function markedPast(base: { wall: number; count: number }, count: number, device: string): string {
  const n = (base.count & (PAST_BIT - 1)) + 1 + count;
  return n < PAST_BIT ? hlcEncode({ wall: base.wall, count: PAST_BIT | n, device }) : hlcEncode({ wall: base.wall + 1, count: PAST_BIT | count, device });
}

/** Whether a line is a note the app wrote for a change of number ("Renumbered from …"): the repair's, or a return's. */
const isRenumberNote = (e: PlantEvent): boolean => e.t === 'note' && typeof e.note === 'string' && e.note.startsWith('Renumbered from ');
const RENUMBER = /^Renumbered from (.+?) to (.+?)(?:: | when it was brought back)/;
/**
 * The number repairs of one record that share their "from" with another (round sixty-seven; triage-66 R8, the outside
 * review's 19): two devices renumbered the record offline, one to 0009 and one to 0008, and the record shows the one
 * number whose change won. The note whose "to" is that number stands; a sibling whose "to" is not current is hidden, as
 * it says something that did not happen, unless a later repair numbered on from it (`chained`). Null when the record has
 * no such siblings, which is nearly always.
 */
const siblingsOf = new WeakMap<PlantEvent[], Map<PlantEvent, { from: string; to: string; chained: boolean }> | null>();
/** Read once per list, as `onceEach` is: the lists are replaced, never changed in place. */
function renumberSiblings(list: PlantEvent[]): Map<PlantEvent, { from: string; to: string; chained: boolean }> | null {
  if (siblingsOf.has(list)) return siblingsOf.get(list)!;
  const out = findSiblings(list);
  siblingsOf.set(list, out);
  return out;
}
function findSiblings(list: PlantEvent[]): Map<PlantEvent, { from: string; to: string; chained: boolean }> | null {
  let n = 0;
  for (const e of list) if (isRenumberNote(e)) n++;
  if (n < 2) return null;
  const parsed = new Map<PlantEvent, { from: string; to: string }>();
  for (const e of list) { const m = isRenumberNote(e) ? RENUMBER.exec(e.note!) : null; if (m) parsed.set(e, { from: m[1], to: m[2] }); }
  const byFrom = new Map<string, number>();
  const froms = new Set<string>();
  for (const p of parsed.values()) { byFrom.set(p.from, (byFrom.get(p.from) ?? 0) + 1); froms.add(p.from); }
  const out = new Map<PlantEvent, { from: string; to: string; chained: boolean }>();
  for (const [e, p] of parsed) if ((byFrom.get(p.from) ?? 0) > 1) out.set(e, { from: p.from, to: p.to, chained: froms.has(p.to) });
  return out.size ? out : null;
}
const collapsed = new WeakMap<PlantEvent[], PlantEvent[]>();
/**
 * A record's lines with each number repair said once (round sixty-three; round sixty-two's section 11). Two devices of
 * different builds that both pressed "Renumber now" wrote two notes for one repair, under two identities and perhaps two
 * days: the words are the same (the number it had and the number it got), and the record is right. Lines with the same
 * words are one line here, the earliest dated (a note dated a year ahead is a fast clock's); nothing is written. Read
 * once per list: the lists are replaced, never changed in place, when a record of theirs folds.
 */
function onceEach(list: PlantEvent[]): PlantEvent[] {
  let out = collapsed.get(list);
  if (out) return out;
  let n = 0;
  for (const e of list) if (isRenumberNote(e)) n++;
  if (n < 2) out = list;
  else {
    const keep = new Map<string, PlantEvent>();
    for (const e of list) {
      if (!isRenumberNote(e)) continue;
      const h = keep.get(e.note!);
      if (!h || e.d < h.d || (e.d === h.d && e.id < h.id)) keep.set(e.note!, e);
    }
    out = keep.size === n ? list : list.filter((e) => !isRenumberNote(e) || keep.get(e.note!) === e);
  }
  collapsed.set(list, out);
  return out;
}

export const collection = new Collection();
