/**
 * Writing an import (round sixty; the grower review's 2): the places the grower agreed to make, the species records the
 * add form would make, then the rows through the collection's own `addAccessions`, in groups of up to 50 plants, one
 * commit each (a row of three is three plants in one commit, as the add form's "How many" is; round sixty-two groups the
 * rows, see below). An import is only more ordinary changes: nothing new for
 * the fold, sync or a backup. Each plant gets the number the review showed (the plan, frozen while this runs); a number
 * taken meanwhile (another tab) gets the next free one and says so. A failure before the first plant (making the places
 * or the species records) is caught and said with what was made; the page then keeps every row (round sixty-one; the
 * records review, 8).
 */
import { collection } from '$lib/db/open';
import { accNo, type Accession, type Provenance } from '$lib/db/types';
import { parseName, speciesName, speciesSlug, tidyName, QUOTES } from '$core/names';
import type { NameCheck } from './check';
import { kindOfCheck } from '$lib/ui/ref/older-kind';
import { checkKey } from './check';
import { resolvePlace, splitPath, type ImportRow, type NumberPlan } from './plan';
import { fillsOf, fillWords, type FillField } from './fill';
import { changedHere, fromSheet } from './sheet-set';
import { datedLines, laterOf, owedTo, type Landed } from './finish';
import type { Wrote } from './undo';
import { cleanName } from './rows';
import { splitItemNumber } from '$core/identity';
import { hlcCompare } from '$core/hlc';

export interface ImportResult {
  added: Accession[];
  renumbered: Array<{ line: number; given: string; got: string }>;
  /** The row that could not be written, and why; `line` is null when it stopped before the first plant. */
  failed: { line: number | null; error: string } | null;
  /** The rows written whole, by key: after a failure the page keeps the rest for a second try. */
  doneKeys: string[];
  /**
   * Lines another tab imported after this review was drawn, found by their import keys when the plants were about to be
   * written, and left out: the line and how many of its plants were here already (all of them, or some, the rest added).
   */
  alreadyHere: Array<{ line: number; plants: number; whole: boolean }>;
  placesMade: number;
  /** The spaces it made, by id, parents first: what Undo removes (round 181). */
  placeIds: string[];
  /** A second run's fills: how many plants, the fields said, and whether the write failed (round 181). */
  filled?: { plants: number; words: string; failed: string | null };
  /** The lines' own last watering and repotting lines, and whether the write failed (round 181). */
  dated?: { lines: number; failed: string | null };
  /** The plants in when this import's page was closed before, that lacked something their line gives (round 423): how many, their ids, and the dated lines and mother plants written. */
  finished?: { ids: string[]; lines: number; mothers: number };
  /** The later waterings and repottings the sheet gives plants here, ticked in the review (round 430): the lines written, and on how many plants. */
  later?: { lines: number; plants: number };
  /** What was written on plants this import did not make, by its stamps: what its Undo takes back (round 430). */
  wrote?: Wrote;
  /** The last watering given for the whole sheet: how many lines were written, and whether that write failed. */
  watered: { lines: number; failed: string | null } | null;
  /**
   * The lines that named a plant they were taken from ("taken from"), once the plants had landed (round eighty-seven,
   * F4): how many plants were linked, the lines whose number named no single plant (kept in the plant's notes), and
   * whether that write failed. Absent when no line named one.
   */
  mothers?: { linked: number; unlinked: Array<{ line: number; no: string }>; failed: string | null };
  /**
   * The plants numbered as an item (2026-0012/A), once the plants had landed (round eighty-seven, the stage 3 fixes): how
   * many were linked to the plant holding their accession's number, and the lines that were not, each with why; those
   * stand as plants of their own under the number. Absent when no line was numbered as an item.
   */
  items?: { linked: number; unlinked: Array<{ line: number; no: string; why: string }> };
  ms: number;
}

/** The kind of name a row files, from its sheet's own word or the name itself. */
function kindOfRow(row: ImportRow, p = parseName(row.name)) {
  // A cultivar under a genus alone is a cultivar, its species not stated, never a hybrid the sheet did not say (round
  // eighty-four; review-w W5: "Philodendron 'Pink Princess'" was counted among the crosses). A cross, a nothogenus, or a
  // kind the sheet states are kept.
  return row.nameKind ?? (p.kind === 'hybrid' ? 'hybrid' : row.cultivar ?? p.cultivar ? 'cultivar' : 'species');
}
/**
 * The parents a sheet gives for a plant it does not file as a hybrid, or null: the record holds parents for a hybrid
 * alone, so they go in the notes and the review says so (round 393: they were dropped with no word). The kind is not
 * changed for them: a cultivar of a species has parents too, and only the grower knows which this is.
 */
export const parentsForNotes = (row: ImportRow): string | null => (row.parentage?.trim() && kindOfRow(row) !== 'hybrid' ? row.parentage.trim() : null);
/** A line put after what the notes hold. */
const noted = (notes: string | null, line: string): string => (notes ? `${notes}${/\n$/.test(notes) ? '' : '\n'}${line}` : line);

/** The fields one row files, as the add form files them. */
export function recordOf(row: ImportRow, check: NameCheck | undefined, placeId: string | null) {
  const p = parseName(row.name);
  const cultivar = row.cultivar ?? p.cultivar ?? null;
  const nameKind = kindOfRow(row, p);
  const parents = parentsForNotes(row);
  const notes = parents ? noted(row.notes, `Parentage: ${parents}`) : row.notes;
  const taxonKey = check?.s === 'found' && !p.qualifier ? check.key : null; // a key would say the plant is that species, which "cf." or "nr." says it may not be
  return {
    taxonName: p.scientific,
    taxonKey,
    cultivar,
    nameKind,
    parentage: nameKind === 'hybrid' ? (row.parentage ?? p.parentage ?? null) : null,
    // "Mammillaria theresae (white flower)": the part in brackets is not the name, and not thrown away either; the name as
    // the sheet gave it is kept whole (round sixty-one; the grower review, 3). So is any name the plant is filed under
    // other than the sheet's: a "Use it", an edit in the review, a word the reader left out ("Mammillaria ssp.
    // bombycina") (round sixty-two; the records review, 2 and 3).
    nameAsReceived: row.nameAsReceived ?? receivedAs(row.originalName ?? row.name, p.scientific, cultivar, !!p.aside),
    fieldNumber: row.fieldNumber,
    provenance: (row.provenance ?? 'unknown') as Provenance,
    status: row.status,
    acquired: row.acquired,
    sourceFrom: row.source,
    sourceRef: row.lot,
    sourceForm: row.form,
    price: row.price,
    locationId: placeId,
    // A space the sheet names that is not made: its name kept in the notes, as the other unmatched columns are (round 181; the review hand-off's 75.1).
    notes: row.placePath && !placeId ? noted(notes, `Space in the sheet: ${row.placePath}`) : notes,
    ...(row.pot ? { medPot: row.pot } : {}),
    // The identity and provenance the sheet gave (round eighty-seven, t1): ITF2's codes, the collector, the identification,
    // earlier holders and names, a clone, and a deaccession, each read by $core/identity before it is here.
    // Copied whole: the review holds its lines in the page's own reactive lists, which the database cannot copy, and a sheet
    // with an earlier holder ("ex") stopped at that line (round 392; the outside reviews of 24 December 2026).
    ...(row.ident ? (JSON.parse(JSON.stringify(row.ident)) as typeof row.ident) : {}),
    // The grower's own fields (round 207), as the sheet wrote them.
    ...(row.own ?? {}),
    // A name the review said is an older name of a page, kept as the sheet gave it: the page goes with the plant, as the
    // add form's answer does (round eighty-five; outside review A16a). Not for a species name typed with "cf.".
    // And which kind of name it is, as the row said it ("GBIF's name for", or "An older name of"), so the plant's page and
    // its tile say it without asking again (round eighty-seven, the deeper fix of round eighty-six's U3; `olderKind`).
    ...(check?.s === 'near' && check.why === 'older name' && !p.qualifier ? { olderOf: check.suggestion, olderKind: kindOfCheck(check) } : {})
  };
}

/** A name as compared: its quotes one way, "cv." and its case and spacing set aside. */
const nameText = (s: string) => tidyName(s).replace(new RegExp(`[${QUOTES}]`, 'g'), "'").replace(/\bcv\.?\s+/i, '').replace(/\s+/g, ' ').trim().toLowerCase();
/** The sheet's text, when the plant is filed under another name; null when it is filed as the sheet wrote it. */
function receivedAs(sheet: string, scientific: string, cultivar: string | null, aside: boolean): string | null {
  const t = sheet.trim();
  if (!t) return null;
  if (aside) return t;
  // A cell the import had to clean (a soft hyphen, a zero-width space, full-width letters) keeps its text as received: the
  // name compare below cleans both sides alike since round sixty-two's second pass, and kept nothing (the merge). A byte
  // order mark or a no-break space is only trimming, and keeps nothing.
  const plain = (s: string) => s.replace(/^\ufeff/, '').replace(/\s+/g, ' ').trim();
  if (plain(t) !== cleanName(t)) return t;
  const filed = `${scientific}${cultivar ? ` '${cultivar}'` : ''}`;
  return nameText(t) === nameText(filed) || nameText(t) === nameText(scientific) ? null : t;
}

/** The import's lock. Its name is written in ./undo too, which only asks whether it is held and must not load this module. */
const IMPORT_LOCK = 'cultifolio-import';
/**
 * One import at a time in this browser (round sixty-two, second pass; the verification data review, 4): two tabs
 * importing the same sheet each drew their review before either wrote, and each added every plant, the second under new
 * numbers with the same import keys. Each import now holds this lock while it writes, and inside it first brings this
 * tab's fold up to date with what the other tabs wrote (`current`), then leaves out the plants whose import key is on a
 * plant here (`stillToWrite`), and says so. Without Web Locks it runs as it is.
 */
export function oneAtATime<T>(work: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  return locks ? (locks.request(IMPORT_LOCK, work) as Promise<T>) : work();
}
/** This tab's fold with every change the other tabs stored, before the import reads which keys are here. */
export async function current(): Promise<void> {
  // The collection's catch-up is what its 'written' notice runs; awaited here so nothing another tab wrote is missed.
  const c = collection as unknown as { catchUp?: () => Promise<void> };
  if (typeof c.catchUp === 'function') await c.catchUp();
  else await collection.rebuild();
}
/**
 * The rows still to write, by the import keys on the live plants here now: a row whose every plant is here is left out,
 * a row some of whose plants are here writes only the rest, each with the number the review showed it.
 */
function stillToWrite(rows: ImportRow[], plan: NumberPlan, result: ImportResult): { rows: ImportRow[]; plan: NumberPlan } {
  const here = new Set<string>();
  for (const a of collection.allAccessions()) if (a.importKey) here.add(a.importKey); // removed plants too (round sixty-seven; triage-66 R3)
  if (!here.size) return { rows, plan };
  const byRow = new Map(plan.byRow);
  const out: ImportRow[] = [];
  for (const r of rows) {
    const keys = r.importKeys ?? [];
    const keep = keys.map((k) => !here.has(k));
    const n = keep.filter((x) => !x).length;
    if (!n || r.drop) { out.push(r); continue; }
    result.alreadyHere.push({ line: r.line, plants: n, whole: n === keys.length });
    if (n === keys.length) { result.doneKeys.push(r.key); continue; }
    const p = plan.byRow.get(r.key);
    // The sheet's own number went with the first plant: when that one is here, the rest are not said as renumbered.
    if (p) byRow.set(r.key, { ...p, numbers: p.numbers.filter((_, i) => keep[i]), kept: p.kept && keep[0], given: keep[0] ? p.given : null });
    out.push({ ...r, qty: keys.length - n, importKeys: keys.filter((_, i) => keep[i]) });
  }
  return { rows: out, plan: { ...plan, byRow } };
}

export function commitImport(rows: ImportRow[], checks: Map<string, NameCheck>, plan: NumberPlan, opts: Parameters<typeof commitNow>[3]): Promise<ImportResult> {
  return oneAtATime(async () => {
    const t0 = performance.now();
    const found = { alreadyHere: [], doneKeys: [] } as unknown as ImportResult;
    try { await current(); } catch { /* the fold as it is: the vault still refuses a number taken */ }
    const still = stillToWrite(rows, plan, found);
    const res = await commitNow(still.rows, checks, still.plan, opts);
    // The fold with the import in it, as the snapshot, off the page's path: the next load read every imported change one
    // request at a time (round sixty-seven; triage-66 R13, the self-review's E1).
    if (res.added.length) void collection.saveSnapshot().catch(() => false);
    res.alreadyHere = found.alreadyHere;
    res.doneKeys.push(...found.doneKeys); // a line wholly here is done: after a stop, it is not offered again
    res.ms = Math.round(performance.now() - t0);
    return res;
  });
}

/** The newest stamp on a dated line's own words: a line the grower edits since has another (round 430; `undoImported` in ./update). */
export const lineStamp = (id: string): string => (['d', 'note', 't'] as const).map((f) => collection.stampOf('event', id, f) ?? '').reduce((m, t) => (t && (!m || hlcCompare(t, m) > 0) ? t : m), '');

/** A space path as the import's ticks key it: its segments, lower case, joined. */
export const placeKey = (segs: string[]): string => segs.map((s) => s.trim().toLowerCase()).join('\0');

async function commitNow(rows: ImportRow[], checks: Map<string, NameCheck>, plan: NumberPlan, opts: { makePlaces: boolean; /** Spaces the grower unticked, by `placeKey`: not made, and a plant under one gets no space, its name kept in the notes (round 181). */ skipPlaces?: string[]; /** Lines imported before whose plants hold fields empty that the sheet gives: filled, nothing overwritten (round 181; 75.1). */ fill?: Array<{ r: ImportRow; plants: Accession[] }>; /** The lines a page closed part way had added: each plant gets what its line gives and it still lacks (round 423). */ finish?: Landed[]; /** Lines giving a plant here a later watering or repotting than it holds, ticked (round 430). */ later?: Landed[]; /** Something was written on plants here before: called at once, with `wrote` so far, since a page closed next would lose it. */ onWrote?: (soFar: ImportResult) => void; /** Plants written so far, of all the plants to write. */ onProgress?: (done: number, total: number, soFar: ImportResult) => void; /** Each space made, before any plant is. */ onPlaces?: (ids: string[]) => void; lastWatered?: string | null; thisYear?: number; chunk?: number }): Promise<ImportResult> {
  const t0 = performance.now();
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const todo = plan.order.map((k) => byKey.get(k)!).filter((r) => r && !r.drop);
  const result: ImportResult = { added: [], renumbered: [], failed: null, doneKeys: [], alreadyHere: [], placesMade: 0, placeIds: [], watered: null, ms: 0 };
  const skip = new Set(opts.skipPlaces ?? []);
  const stop = (line: number | null, e: unknown) => { result.failed = { line, error: collection.lastWriteError ?? (e instanceof Error ? e.message : String(e)) }; result.ms = Math.round(performance.now() - t0); return result; };
  // Places by path: those already here, then those made, parents first.
  const pathIds = new Map<string, string | null>();
  const node = () => collection.locations.map((l) => ({ id: l.id, name: l.name, parentId: (collection.locationPath(l.id).at(-2)?.id ?? null) as string | null }));
  try {
    for (const r of [...todo, ...(opts.fill ?? []).map((f) => f.r)]) {
      if (!r.placePath || pathIds.has(r.placePath)) continue;
      let hit = resolvePlace(r.placePath, node());
      if (!('id' in hit) && hit.make.length && opts.makePlaces) {
        // A space unticked is not made, nor any inside it: the plants under it get no space, its name in their notes.
        const segs = splitPath(r.placePath);
        const have = segs.length - hit.make.length;
        const blocked = hit.make.some((_, i) => skip.has(placeKey(segs.slice(0, have + i + 1))));
        if (!blocked) {
          let parent = hit.under;
          for (const name of hit.make) {
            const made = await collection.addLocation({ name, parentId: parent });
            result.placesMade++;
            result.placeIds.push(made.id);
            opts.onPlaces?.(result.placeIds); // said as they are made: a page closed now leaves them here (round 410)
            parent = made.id;
          }
          hit = { id: parent! };
        }
      }
      pathIds.set(r.placePath, 'id' in hit ? hit.id : null);
    }
    // The species records the add form makes for each new name, in one commit.
    const taxa = new Map<string, { name: string; gbifKey: number | null }>();
    for (const r of todo) {
      const rec = recordOf(r, checks.get(checkKey(r.name)), null);
      const slug = speciesSlug(rec.taxonName);
      if (slug && !collection.taxon(slug) && !taxa.has(slug)) taxa.set(slug, { name: speciesName(rec.taxonName), gbifKey: rec.taxonKey });
    }
    if (taxa.size) {
      const [first, ...rest] = [...taxa.entries()];
      await collection.putWith('taxon', first[0], first[1], [], rest.map(([id, fields]) => ({ kind: 'taxon' as const, id, fields })));
    }
  } catch (e) {
    // Nothing of a plant was written; what was made is said with the stop (the places stay: they are places, and a second try finds them).
    return stop(null, e);
  }
  // Lines are written in groups of up to `chunk` plants, one commit each (round sixty-two; A, decision 3): every commit
  // that gives numbers reads the vault's list of numbers ever given and writes it back whole, so 2,000 commits slowed from
  // about 30 to 10 a second as the list grew; 40 commits do not. A group that fails is written again a line at a time,
  // so the lines before the failure land and the failure names its line; a line cut off with its group is offered
  // again by its import keys.
  const CHUNK = Math.max(1, opts.chunk ?? 50);
  // Progress is counted in plants, as the button that started it ("Add 2667 plants") counts them: it said "37 of 2000"
  // in lines (round sixty-two, second pass; the verification grower review).
  let done = 0;
  const total = todo.reduce((n, r) => n + r.qty, 0);
  const prep = (r: ImportRow) => {
    const placeId = r.placeId ?? (r.placePath ? (pathIds.get(r.placePath) ?? null) : null);
    const planned = plan.byRow.get(r.key);
    return { r, rec: recordOf(r, checks.get(checkKey(r.name)), placeId), planned, numbers: planned?.numbers ?? [] };
  };
  const takenFrom: Array<{ r: ImportRow; made: Accession[] }> = [];
  const landedRows: Array<{ key: string; line: number; made: Accession[] }> = [];
  const landed = (c: ReturnType<typeof prep>, made: Accession[]) => {
    landedRows.push({ key: c.r.key, line: c.r.line, made });
    if (c.r.mother) takenFrom.push({ r: c.r, made });
    result.added.push(...made);
    result.doneKeys.push(c.r.key);
    if (c.planned && !c.planned.kept && c.planned.given) result.renumbered.push({ line: c.r.line, given: c.planned.given, got: accNo(made[0]) });
  };
  let i = 0;
  outer: while (i < todo.length) {
    const group: Array<ReturnType<typeof prep>> = [];
    let plants = 0;
    while (i < todo.length && (!group.length || plants + todo[i].qty <= CHUNK)) { plants += todo[i].qty; group.push(prep(todo[i++])); }
    let whole = false;
    if (group.length > 1) {
      try {
        const each = group.flatMap((c) => plantsOf(c.r, c.rec, c.numbers).map((own) => ({ ...c.rec, ...own })));
        // No line's record stands under the others (round 392; the outside reviews of 24 December 2026): the first line's did,
        // and a field a sheet left empty is no field at all in `recordOf` (the pot, the collector, a clone, an older name),
        // so every plant after it took the first plant's. Each plant's fields are its own line's, whole.
        const got = await collection.addAccessions(each.length, {} as (typeof group)[number]['rec'], each);
        let k = 0;
        for (const c of group) { landed(c, got.slice(k, k + c.r.qty)); k += c.r.qty; }
        whole = true;
      } catch { /* written again a line at a time, below */ }
    }
    // A line by itself, or a group that failed: a line at a time, where a number taken meanwhile is found and the failure has its line.
    if (!whole) for (const c of group) {
      try { landed(c, await writeRow(c.r, c.rec, c.numbers, result.renumbered)); } catch (e) { stop(c.r.line, e); break outer; }
    }
    done += plants;
    opts.onProgress?.(done, total, result);
  }
  // A plant whose number is an accession's number and a letter ("2026-0012/A", as the plants sheet writes an item) is an
  // item of the plant holding the bare number (round eighty-seven, t1). One commit, after the plants exist, since the
  // plant holding the number may be in the same sheet. Linked by the holder's identity where the sheet gives it, and by
  // number only when the plant here has the same name (round eighty-seven, the stage 3 fixes; review S1): a number alone
  // attached an item to whatever plant holds that number here, which after a renumbering, or in another collection, is
  // another plant. The holder's identity is its line in the sheet: the plant that line made in this import, or the plant
  // here that line's id names (a sheet read back into the collection that wrote it leaves out the lines already here).
  const items: Array<{ kind: 'accession'; id: string; fields: Record<string, unknown> }> = [];
  const madeBy = new Map<string, Accession>();
  for (const c of landedRows) if (c.made.length === 1) madeBy.set(c.key, c.made[0]);
  const sheetNo = new Map<string, ImportRow[]>();
  for (const r of rows) if (r.number) (sheetNo.get(r.number) ?? sheetNo.set(r.number, []).get(r.number)!).push(r);
  const lineOf = new Map<string, number>();
  for (const c of landedRows) for (const m of c.made) lineOf.set(m.id, c.line);
  const unlinked: Array<{ line: number; no: string; why: string }> = [];
  let linked = 0;
  for (const a of result.added) {
    const sp = splitItemNumber(accNo(a));
    if (!sp || a.itemOf) continue;
    const line = lineOf.get(a.id) ?? 0;
    const inSheet = sheetNo.get(sp.base) ?? [];
    let holder: Accession | undefined;
    let why: string | null = null;
    if (inSheet.length === 1) {
      const h = inSheet[0];
      holder = madeBy.get(h.key) ?? (h.recordId ? collection.accession(h.recordId) : undefined);
      if (!holder) why = `its accession's line ${h.line} was not added, and no plant here has that line's id`;
    } else if (inSheet.length > 1) why = `the sheet gives ${sp.base} to ${inSheet.length} lines`;
    if (!holder && !why) {
      const here = collection.withNumber('accession', sp.base) as Accession[];
      if (here.length !== 1) why = here.length ? `${here.length} plants here have the number ${sp.base}` : `no plant here or in the sheet has the number ${sp.base}`;
      else if (here[0].taxonName !== a.taxonName || (here[0].cultivar ?? null) !== (a.cultivar ?? null)) why = `your ${sp.base} is ${here[0].taxonName}${here[0].cultivar ? ` '${here[0].cultivar}'` : ''}, not this plant's name`;
      else holder = here[0];
    }
    if (holder && holder.id !== a.id) { items.push({ kind: 'accession', id: a.id, fields: { item: sp.item, itemOf: holder.id } }); linked++; }
    else unlinked.push({ line, no: accNo(a), why: why ?? 'it names itself' });
  }
  if (items.length) { try { await collection.putWith('accession', items[0].id, items[0].fields, [], items.slice(1)); } catch { /* the plants stand under their numbers; the page says a write was refused */ } }
  if (linked || unlinked.length) result.items = { linked, unlinked };
  // What the plants already in are owed, asked now: another tab, or the grower, may have written it since the review (round 423).
  const finish = (result.failed ? [] : opts.finish ?? []).flatMap((f) => f.plants.map((p) => ({ r: f.r, a: collection.accession(p.id) }))).filter((x): x is { r: ImportRow; a: Accession } => !!x.a);
  const had = finish.length ? collection.linesOf(new Set(finish.map((x) => x.a.id))) : new Map();
  const owed = finish.map((x) => ({ ...x, ...owedTo(x.r, x.a, had.get(x.a.id) ?? [], opts.lastWatered ?? null) })).filter((x) => x.mother || x.lines.length);
  if (owed.length) result.finished = { ids: owed.map((x) => x.a.id), lines: 0, mothers: 0 };
  for (const x of owed) if (x.mother) takenFrom.push({ r: x.r, made: [x.a] });
  // Kept by the stamps written, at once: what Undo takes back from plants this import did not make (round 430).
  const wrote: Required<Wrote> = { fills: [], lines: [] };
  const stamp = (id: string, f: string) => collection.stampOf('accession', id, f) ?? '';
  const note = () => { result.wrote = { ...(wrote.fills.length ? { fills: wrote.fills } : {}), ...(wrote.lines.length ? { lines: wrote.lines } : {}) }; opts.onWrote?.(result); };
  if (takenFrom.length) result.mothers = await linkMothers(takenFrom, result.added);
  if (result.mothers && !result.mothers.failed) {
    const linked = owed.filter((x) => x.mother && collection.accession(x.a.id)?.motherAcc);
    for (const x of linked) wrote.fills.push({ id: x.a.id, f: { motherAcc: stamp(x.a.id, 'motherAcc') } });
    if (linked.length) note();
  }
  if (result.finished && !result.mothers?.failed) result.finished.mothers = owed.filter((x) => x.mother && collection.accession(x.a.id)?.motherAcc).length;
  // A second run fills what the first left empty (round 181; the review hand-off's 75.1): one commit, nothing overwritten.
  if (opts.fill?.length) {
    const writes: Array<{ kind: 'accession'; id: string; fields: Record<string, unknown> }> = [];
    const each: Array<Partial<Record<FillField, unknown>>> = [];
    for (const { r, plants } of opts.fill) {
      const placeId = r.placeId ?? (r.placePath ? (pathIds.get(r.placePath) ?? null) : null);
      const rec = recordOf(r, undefined, placeId) as unknown as Partial<Record<FillField, unknown>>;
      // Each plant as it is now, not as the review drew it: a mother's number written in its notes a moment ago is not a blank (round 430).
      plants.map((p) => collection.accession(p.id) ?? p).forEach((a, i) => { const f = fillsOf(a, rec, i === 0, (x) => changedHere(a, x)); if (Object.keys(f).length) { writes.push({ kind: 'accession', id: a.id, fields: fromSheet(a, f) }); each.push(f); } });
    }
    if (writes.length) {
      try { await collection.putWith('accession', writes[0].id, writes[0].fields, [], writes.slice(1)); result.filled = { plants: writes.length, words: fillWords(each), failed: null }; writes.forEach((w, i) => wrote.fills.push({ id: w.id, f: Object.fromEntries(Object.keys(each[i]).map((f) => [f, stamp(w.id, f)])) })); note(); }
      catch (e) { result.filled = { plants: 0, words: '', failed: collection.lastWriteError ?? (e instanceof Error ? e.message : String(e)) }; }
    }
  }
  // Each line's own last watering and repotting, one dated line a plant (round 181; 75.9): after the plants exist, one commit.
  // The plants in when this import's page was closed before get the lines they still lack with them (round 423).
  const rowOf = new Map<string, ImportRow>();
  for (const c of landedRows) { const r = byKey.get(c.key); if (r) for (const m of c.made) rowOf.set(m.id, r); }
  const dated = result.added.flatMap((a) => { const r = rowOf.get(a.id); return r ? datedLines(r, a.id) : []; });
  const late = owed.flatMap((x) => x.lines);
  // And a later watering or repotting than a plant here holds, asked of the plant now: written meanwhile, it is not written twice (round 430).
  const ask = (result.failed ? [] : opts.later ?? []).flatMap((x) => x.plants.map((p) => ({ r: x.r, a: collection.accession(p.id) }))).filter((x): x is { r: ImportRow; a: Accession } => !!x.a);
  const held = ask.length ? collection.linesOf(new Set(ask.map((x) => x.a.id))) : new Map();
  const later: typeof late = [];
  for (const x of ask) for (const l of laterOf(x.r, x.a, [...(held.get(x.a.id) ?? []), ...[...late, ...later].filter((e) => e.acc === x.a.id)]).lines) later.push(l.line);
  if (dated.length || late.length || later.length) {
    try {
      const ids = await collection.addEventsIds([...dated, ...late, ...later]);
      if (dated.length) result.dated = { lines: dated.length, failed: null };
      if (result.finished) result.finished.lines = late.length;
      if (later.length) result.later = { lines: later.length, plants: new Set(later.map((e) => e.acc)).size };
      [...late, ...later].forEach((e, i) => { const id = ids[dated.length + i]; wrote.lines.push({ id, acc: e.acc, t: lineStamp(id) }); });
      if (late.length || later.length) note();
    } catch (e) { result.dated = { lines: 0, failed: collection.lastWriteError ?? (e instanceof Error ? e.message : String(e)) }; }
  }
  // The last watering the grower gave for the whole sheet: one line per plant, as Water writes it, in one commit after the plants exist (as the add form does).
  if (opts.lastWatered && result.added.length) {
    try {
      // A plant whose own line gives its last watering takes that one (above), not the sheet's.
      const ids = await collection.addEventsIds(result.added.filter((a) => !rowOf.get(a.id)?.watered).map((a) => ({ acc: a.id, d: opts.lastWatered!, t: 'water' as const, note: 'as given when the plant was imported' })));
      result.watered = { lines: ids.length, failed: null };
    } catch (e) {
      result.watered = { lines: 0, failed: collection.lastWriteError ?? (e instanceof Error ? e.message : String(e)) };
    }
  }
  result.ms = Math.round(performance.now() - t0);
  return result;
}

/**
 * One line's plants in one commit, each with the number the review showed it and its import key (round sixty-two; the
 * grower review, 2): the collection mints nothing for an import, so the numbers given are the numbers shown, plant by
 * plant. A number taken since the review was drawn (another tab, a pull) is found when the vault refuses it; only then is
 * each number looked up, and a taken one gets the next free number, said in `renumbered`. A line of several plants bought
 * together at one price keeps the price on its first plant; the others say where it is (round sixty-two; the grower
 * review, 8, A39), so the spending summary counts it once.
 */
/** Each plant of a line, its own fields over the line's: its number, its import key, and the price on the first only. */
function plantsOf(r: ImportRow, rec: ReturnType<typeof recordOf>, nos: Array<string | null>): Array<Partial<Accession>> {
  const keys = r.importKeys ?? [];
  return Array.from({ length: r.qty }, (_, i) => {
    const own: Partial<Accession> = { acc: nos[i] ?? null, importKey: keys[i] ?? null };
    // Beside it, the key without the columns no field takes, when the line has any (round seventy; triage-69 R7).
    if (r.importKeysBare?.[i]) Object.assign(own, { importKeyBare: r.importKeysBare[i] });
    if (i > 0 && rec.price) {
      const line = nos[0] ? `Bought with ${nos[0]}, whose record holds the price.` : 'Bought with the first plant of its line, whose record holds the price.';
      Object.assign(own, { price: null, notes: rec.notes ? `${rec.notes}${/\n$/.test(rec.notes) ? '' : '\n'}${line}` : line });
    }
    return own;
  });
}

async function writeRow(r: ImportRow, rec: ReturnType<typeof recordOf>, numbers: string[], renumbered: ImportResult['renumbered']): Promise<Accession[]> {
  const each = (nos: Array<string | null>) => plantsOf(r, rec, nos);
  try {
    return await collection.addAccessions(r.qty, rec, each(numbers));
  } catch (e) {
    const taken = numbers.map((n) => !!n && collection.isNumberTaken(n));
    if (!taken.some(Boolean)) throw e;
    const nos = numbers.map((n, i) => (taken[i] ? null : n));
    const got = await collection.addAccessions(r.qty, rec, each(nos));
    got.forEach((a, i) => { if (taken[i]) renumbered.push({ line: r.line, given: numbers[i], got: accNo(a) }); });
    return got;
  }
}

/**
 * "Taken from" read as a plant, once every plant of the import has its number (round eighty-seven, F4): the one plant of
 * this import under that number, else the one live plant here under it; never one of two that share a number, and never
 * the plant itself. The links and the notes of the lines left unlinked are one commit, after the plants exist, as the
 * last watering is: the plants stand if it fails, and the result says so.
 */
async function linkMothers(list: Array<{ r: ImportRow; made: Accession[] }>, added: Accession[]): Promise<NonNullable<ImportResult['mothers']>> {
  const out: NonNullable<ImportResult['mothers']> = { linked: 0, unlinked: [], failed: null };
  const writes: Array<{ kind: 'accession'; id: string; fields: Record<string, unknown> }> = [];
  for (const { r, made } of list) {
    const no = r.mother!.trim();
    const ours = added.filter((a) => accNo(a) === no);
    const here = ours.length ? ours : (collection.withNumber('accession', no) as Accession[]);
    const mother = here.length === 1 ? here[0] : null;
    for (const a of made) {
      if (mother && mother.id !== a.id) { writes.push({ kind: 'accession', id: a.id, fields: fromSheet(a, { motherAcc: mother.id, motherHow: r.motherHow ?? null }) }); out.linked++; }
      else writes.push({ kind: 'accession', id: a.id, fields: fromSheet(a, { notes: `${a.notes ? `${a.notes}${/\n$/.test(a.notes) ? '' : '\n'}` : ''}Taken from: ${no}${r.motherHow ? ` (${r.motherHow})` : ''}` }) });
    }
    if (!mother || made.some((a) => a.id === mother.id)) out.unlinked.push({ line: r.line, no });
  }
  if (!writes.length) return out;
  try {
    const [first, ...rest] = writes;
    await collection.putWith(first.kind, first.id, first.fields, [], rest);
  } catch (e) {
    out.failed = collection.lastWriteError ?? (e instanceof Error ? e.message : String(e));
    out.linked = 0;
  }
  return out;
}

/**
 * The numbers an import gave, by scheme: "0001 to 0300 and A1 to A95", in number order within each, not a string sort
 * over all of them, which said "0001 to A95" (round sixty-one; the grower review, 10). Three runs are named and the rest
 * counted: "and others" stood for a single plant (round sixty-two, second pass; the verification grower review), so a
 * fourth run is named too, and past that the plants left are counted, "and 5 other plants".
 */
export function numbersSaid(nos: string[]): string {
  const groups = new Map<string, string[]>();
  for (const no of nos) { const k = no.replace(/\d+$/, ''); const g = groups.get(k); if (g) g.push(no); else groups.set(k, [no]); }
  const runs = [...groups.values()].map((ns) => { ns.sort((a, b) => a.localeCompare(b, undefined, { numeric: true })); return { n: ns.length, text: ns.length > 1 ? `${ns[0]} to ${ns[ns.length - 1]}` : ns[0] }; });
  if (runs.length > 4) {
    const rest = runs.slice(3).reduce((n, r) => n + r.n, 0);
    return `${runs.slice(0, 3).map((r) => r.text).join(', ')} and ${rest} other plant${rest === 1 ? '' : 's'}`;
  }
  return runs.length > 1 ? `${runs.slice(0, -1).map((r) => r.text).join(', ')} and ${runs.at(-1)!.text}` : (runs[0]?.text ?? '');
}
