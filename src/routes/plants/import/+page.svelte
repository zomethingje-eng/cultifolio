<script lang="ts">
  /**
   * Import (round sixty; the grower review's 2 and §4, the product review's 4, the self-review's experience item 4): a list
   * pasted one plant per line, or a spreadsheet saved as CSV, read on this device. Each name is checked against the
   * reference; a review list lets the grower fix or drop lines; "Add N plants" writes them through the collection's own add
   * functions, with the next free numbers (a sheet's own number is kept when it is free). Nothing is sent but the
   * reference lookups the add form already makes.
   */
  import { onMount, tick, untrack } from 'svelte';
  import { beforeNavigate } from '$app/navigation';
  import { keepWorking } from '$lib/ui/grow/example.svelte';
  import PageHead from '$lib/ui/PageHead.svelte';
  import ToggleGroup from '$lib/ui/ToggleGroup.svelte';
  import LocationPicker from '$lib/ui/LocationPicker.svelte';
  import SpeciesName from '$lib/ui/SpeciesName.svelte';
  import { collection } from '$lib/db/open';
  import { accNo } from '$lib/db/types';
  import { getMeta } from '$lib/db/vault';
  import { localDate } from '$core/dates';
  import { parseName } from '$core/names';
  import { entriesFor, searchCatalogue } from '$lib/ui/index.svelte';
  import { parsePaste } from '$lib/import/paste';
  import { cellText, ownColumns, headerTaken, pastedColumns, withoutComments, columnCounts } from '$lib/import/csv';
  import { PAGE_IN_DEMO } from '$lib/db/demo';
  import { decodeSheet, notText, accentedCell, type SheetEncoding } from '$lib/import/decode';
  import { freeSlot, ownNameProblem } from '$core/own-fields';
  import { parseCsv, detectHeader, guessMapping, unmappedColumns, ambiguousDates, dateQuestion, readDate, FIELDS, FIELD_LABEL, type Mapping, type Field } from '$lib/import/csv';
  import { rowsFromPaste, rowsFromSheet, type Nameless } from '$lib/import/rows';
  import { checkNames, checkKey, nameVerdict, ownVerdict, type NameCheck, type Lookup } from '$lib/import/check';
  import { planNumbers, placesToMake, resolvePlace, splitPath, markSheet, compareAgain, numberKey, passOf, freshKeys, keptChoices, decide, undecided, inCommon, sharedWords, siteNumber, loosePaths, asPath, useSpecies, type ImportRow, type NumberPlan } from '$lib/import/plan';
  import { settlePlaces } from '$lib/ui/places-pending';
  import type { Accession } from '$lib/db/types';
  import { commitImport, numbersSaid, parentsForNotes, placeKey, recordOf, type ImportResult } from '$lib/import/commit';
  import { fieldWords, fillsOf, fillSays, plantsOfDone } from '$lib/import/fill';
  import { keepImport, forgetImport, markOpen, readOpen, readImport, openParts, openDone, missingAfter, undoable, takenBackWords, type TakenBack, type AfterPlants, type OpenImport, owes, stoppedMark, keptWords, touchedWords, touchedIn, joinImports, undoneWords, type ImportMark, type ImportPart } from '$lib/import/undo';
  import { changedHere } from '$lib/import/sheet-set';
  import { doneSaid, landedOf, laterWords, owedTo, typedHere } from '$lib/import/finish';
  import { keepChoices, readChoices, forgetChoices, chosenAgain, lineChoices, sameLines, sheetCode, type ImportChoices } from '$lib/import/choices';
  import { keepLeft, readLeft } from '$lib/import/left';
  import { keepDraft, readDraft, forgetDraft, draftSays, type ImportDraft } from '$lib/import/draft';
  import { planUpdate, alreadySaid, namesToAsk, commitUpdate, type Choice, undoImported, undoUpdate, joinUpdates, keepUpdate, forgetUpdate, type UpdateDone, type UpdateUndone } from '$lib/import/update';
  import { backupReminder } from '$lib/ui/backup-reminder.svelte';
  import { sync } from '$lib/db/open';
  import { KEEP_SHORT } from '$lib/ui/keep-words';
  /** Safari's autocorrect off on the pasted lists (round 219; 84.6): it rewrote Latin names. Spread, since Svelte's types know it on an input but not a textarea. */
  const NO_AUTOCORRECT: Record<string, string> = { autocorrect: 'off' };

  onMount(() => { void collection.load(); });
  const MAX_ROWS = 2000;
  let mode = $state<'paste' | 'csv'>('paste');
  /* ---- paste ---- */
  let text = $state('');
  let placeId = $state<string | null>(null);
  let acquired = $state('');
  let source = $state('');
  let pasteMsg = $state('');
  /* ---- sheet ---- */
  let fileName = $state('');
  let sheet = $state<string[][] | null>(null);
  let header = $state(true);
  /**
   * The fields not found, open for a sheet with no header (every field is then matched by hand). Set as the header changes and
   * no other time: drawn from the header, every redraw set it again, and the check's end shut it on a grower who had just
   * opened it (round 396; the gate's r69p P5 in Firefox, 25 December).
   */
  let moreFields = $state(false);
  $effect.pre(() => { moreFields = !header; });
  let mapping = $state<Mapping>({});
  let sheetMsg = $state('');
  let csvText = $state('');
  /** Dates like 09/03/2024: one choice for the whole sheet, "leave them" until the grower says otherwise (round sixty-one; the grower review, 4). */
  let dateOrder = $state<'leave' | 'dmy' | 'mdy' | 'ymd'>('leave');
  /** The columns no field takes go into each plant's notes unless the grower says not (round sixty-one; the grower review, 3). */
  let extraToNotes = $state(true);
  /** How a file's letters were read, said beside its rows (round 393): Excel's plain CSV is not UTF-8. Null for pasted text. */
  let readAs = $state<SheetEncoding | null>(null);
  /** What the paste form gives every line, when its list turned out to be a sheet's columns: used where a line gives none. */
  let fromList = $state<{ placeId: string | null; acquired: string | null; source: string | null } | null>(null);
  function readPastedSheet() {
    reset();
    fileName = 'The pasted sheet';
    readSheet(csvText);
  }
  async function onFile(e: Event) {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    reset();
    if (!f) return;
    fileName = f.name;
    const bytes = new Uint8Array(await f.arrayBuffer().catch(() => new ArrayBuffer(0)));
    const not = notText(bytes);
    if (not) { sheet = null; sheetMsg = `That file could not be read as a spreadsheet: ${not}.`; return; }
    const got = decodeSheet(bytes);
    readSheet(got.text);
    readAs = got.as;
  }
  function readSheet(textIn: string, separator?: ',' | ';' | '\t') {
    sheetMsg = '';
    sheetNo++;
    readAs = null;
    fromList = null;
    try {
      const rows = parseCsv(textIn, separator);
      if (!rows.length) { sheetMsg = 'That file has no rows.'; sheet = null; return; }
      sheet = rows;
      header = detectHeader(rows);
      mapping = guessMapping(rows, header);
      dateOrder = 'leave';
      extraToNotes = true;
      readAgain();
    } catch (err) {
      sheet = null;
      sheetMsg = `That file could not be read as a spreadsheet: ${err instanceof Error ? err.message : String(err)}.`;
    }
  }
  $effect(() => { if (sheet) mapping = readBefore?.sheet === sheet && readBefore.header === header ? readBefore.mapping : guessMapping(sheet, header); }); // a header switched on or off is a new mapping
  /**
   * A sheet whose import was stopped is read as it was then (round 423): its columns, its dates. The mapping is kept by the
   * sheet it was for, so the effect above, which runs after this, does not guess over it.
   */
  let readBefore: { sheet: string[][]; header: boolean; mapping: Mapping } | null = null;
  function readAgain() {
    const c = chosen?.read;
    if (!sheet || !c || chosen!.sheet !== sheetCode(sheet)) return;
    readBefore = { sheet, header: c.header, mapping: { ...c.mapping } };
    header = c.header;
    mapping = readBefore.mapping;
    dateOrder = c.dateOrder;
    extraToNotes = c.extraToNotes;
    pathsAnswer = chosen!.paths;
  }
  /**
   * The matcher's order (round 393): the fields this sheet gave a column to as it was read, and the name; the rest fold
   * below. Set by the sheet and its header alone, so a field chosen by hand stays where it was pressed.
   */
  const guessed = $derived(sheet ? guessMapping(sheet, header) : {});
  const topFields = $derived(FIELDS.filter((f) => f === 'name' || guessed[f] !== undefined));
  const restFields = $derived(FIELDS.filter((f) => !topFields.includes(f)));
  const accented = $derived(sheet && readAs === 'Windows-1252' ? accentedCell(sheet) : null);
  const columns = $derived(sheet ? Math.max(...sheet.slice(0, 50).map((r) => r.length)) : 0);
  const colName = (i: number) => (sheet && header ? sheet[0][i]?.trim() || `Column ${i + 1}` : `Column ${i + 1}`);
  const preview = $derived(sheet ? sheet.slice(header ? 1 : 0, (header ? 1 : 0) + 3) : []);
  const unmapped0 = $derived(sheet ? unmappedColumns(sheet, mapping, header) : { extra: [], own: [], restated: [] });
  /** Round 207 (85.2): the columns named as one of the grower's own fields, read into them; the rest as before. */
  const ownCols = $derived(sheet ? ownColumns(sheet, header, collection.ownFields, mapping) : []);
  const unmapped = $derived({ ...unmapped0, extra: unmapped0.extra.filter((c) => !ownCols.some((o) => o.i === c.i)) });
  const ownSlot = $derived(freeSlot(collection.ownFields));
  let ownMsg = $state('');
  async function makeOwn(name: string) {
    ownMsg = '';
    if (freeSlot(collection.ownFields) == null) { ownMsg = 'You have five fields of your own already; remove one in Settings to make room.'; return; }
    const why = ownNameProblem(name, collection.ownFields, headerTaken);
    if (why) { ownMsg = why; return; }
    const slot = collection.ownSlotFor(name);
    if (slot == null) { ownMsg = 'The free fields still hold the values of removed ones: name one of them again in Settings to bring its values back.'; return; }
    await collection.nameOwnField(slot, name);
  }
  const amb = $derived(sheet ? ambiguousDates(sheet, mapping, header, localDate()) : { n: 0, first: null, dayFirst: { n: 0, first: null }, monthFirst: { n: 0, first: null }, yearFirst: { n: 0, first: null } });
  /**
   * What the sheet's other dates show of its order, said beside the question and never chosen for the grower (round
   * sixty-two, second pass; triage-self N10): a sheet with 17/11/2007 asked about 09/03/2024 with no hint.
   */
  const ambHint = $derived.by(() => {
    const d = amb.dayFirst, m = amb.monthFirst;
    const more = (n: number) => (n > 1 ? ` and ${n - 1} more like it` : '');
    if (d.n && m.n) return `This sheet has dates that can only be day first (${d.first}${more(d.n)}) and others that can only be month first (${m.first}${more(m.n)}), so it seems to mix the two.`;
    if (d.n) return `This sheet also has ${d.first}${more(d.n)}, which can only be day first, so its dates seem to be written day first.`;
    if (m.n) return `This sheet also has ${m.first}${more(m.n)}, which can only be month first, so its dates seem to be written month first.`;
    return 'Nothing else in this sheet shows which way round its dates are written.';
  });
  /**
   * The readings of the sheet's first ambiguous date, for the choice's own words, each with its year (round seventy-one;
   * the self-review's D4: "Day first (10 April)" for 10-04-15 hid that it would be read as 2015), and year first's when
   * a cell could be written so ("10-04-15 is 15 April 2010").
   */
  /** Whether the date question is put, and of how many dates (round seventy-two; E: a sheet of 19-05-23 was never asked). */
  const dq = $derived(dateQuestion(amb));
  const ambWords = $derived.by(() => {
    const first = amb.first ?? amb.yearFirst.first;
    if (!first) return null;
    const mon = (n: number) => ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][n - 1];
    const said = (d: string | null) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? `${+d.slice(8)} ${mon(+d.slice(5, 7))} ${d.slice(0, 4)}` : null);
    const today = localDate();
    const dmy = said(readDate(first, today, 'dmy').d), mdy = said(readDate(first, today, 'mdy').d);
    if (!dmy || !mdy) return null;
    const yf = amb.yearFirst.first ? said(readDate(amb.yearFirst.first, today, 'ymd').d) : null;
    return { text: first, dmy, mdy, ymd: yf ? (amb.yearFirst.first === first ? yf : `${amb.yearFirst.first} is ${yf}`) : null };
  });
  function setMap(f: Field, v: string) {
    const next: Mapping = { ...mapping };
    if (v === '') delete next[f]; else next[f] = Number(v);
    mapping = next;
  }

  /* ---- review ---- */
  let rows = $state<ImportRow[]>([]);
  let checks = $state<Map<string, NameCheck>>(new Map());
  let checking = $state(false);
  /**
   * The sheet's spaces not here yet are made unless unticked (round 181; the review hand-off's 75.1): the location column
   * is the grower's own word, and a small box left unticked threw it away for every plant. Each space can be unticked; a
   * plant under one not made gets no space, and the space's name goes in its notes.
   */
  let makePlaces = $state(true);
  let skipPlaces = $state<Set<string>>(new Set());
  /** The lines imported before, as marked: a second run fills what the first left empty on their plants (round 181; 75.1). */
  let doneMarked = $state.raw<ImportRow[]>([]);
  /** The last import's Undo, once pressed: what went, and the spaces kept because something else is in them. */
  let undone = $state<({ plants: number; places: number; kept: string[]; changed?: string[] } & TakenBack) | null>(null);
  /** Whether the plants already here are filled where they hold nothing (ticked, as it always was), and given the sheet's later dates (not until ticked): round 430. */
  let fillOn = $state(true);
  let newerOn = $state(false);
  let undoing = $state(false);
  /** Plants kept by that Undo, since they had been worked on. */
  let stayed = $state(0);
  let adding = $state<{ done: number; total: number } | null>(null);
  let result = $state<ImportResult | null>(null);
  let noName = $state(0);
  /** The lines left out for want of a name, each with what it holds (round 393: they were counted, and could not be found). */
  let nameless = $state.raw<Nameless[]>([]);
  let repeatedHeader = $state(0);
  /** Lines every plant of which is here by its import key (a first run added them): left out of the review, and counted. */
  let doneN = $state(0);
  /**
   * A paste's lines left out as imported before, and the import keys here: a second list of the same names is often new
   * plants (round eighty-five; review-w W10), so the grower may add them as such (`addDoneAgain`).
   */
  let doneRows = $state.raw<ImportRow[]>([]);
  let hereKeys: Map<string, unknown> = new Map();
  /** The paste's lines left out as imported before, added as new plants, with keys of their own (`freshKeys`). */
  async function addDoneAgain() {
    if (!doneRows.length) return;
    const fresh = freshKeys(doneRows, (k) => hereKeys.has(k));
    // Not dropped either: a line imported before is marked done and dropped (`markSheet`), and kept so would add nothing
    // (the merge, round eighty-five: the button's first browser test added 0 plants).
    const back = doneRows.map((r, i) => ({ ...r, done: false, drop: false, decided: 'new' as const, matchedKeys: undefined, importKeys: fresh[i], qty: fresh[i].length })); // decided: not asked about again by another name (round 457)
    rows = [...rows, ...back];
    status = `${back.length === 1 ? 'The line' : `The ${back.length} lines`} imported before ${back.length === 1 ? 'is' : 'are'} in the review below, as new plants.`;
    doneN = 0;
    doneRows = [];
    replan();
    await recheck();
  }
  /** Lines past this pass's 2,000, for the next pass (round sixty-two; the records review, 5). */
  let laterN = $state(0);
  /**
   * The import keys of the lines dropped in an earlier pass of this open file: they stay dropped, left out of the later
   * passes and counted (round sixty-seven; triage-66 R4). Forgotten with the file.
   */
  let droppedKeys = new Set<string>();
  let droppedBeforeN = $state(0);
  /** "Read > and / as a path": the grower's answer, or null for the sheet's default (round sixty-two; the grower review, 6). */
  let pathsAnswer = $state<boolean | null>(null);
  /** Said once the review was read again because a choice above it changed (round sixty-two; the records review, 6, A19). */
  let rereadMsg = $state('');
  /** The numbers each plant will get, worked out once when the list is read and again only when a line is dropped or kept: frozen while adding, so 300 commits do not plan 300 times (round sixty-one; the records review, 16). */
  let plan = $state.raw<NumberPlan | null>(null);
  let ledger: string[] = [];
  /** Show only the lines that need the grower: a 300-line review is then the dozen that matter (round sixty-one; the grower review, friction 2). */
  let onlyNeeds = $state(false);
  /** The last watering for every plant in the list, when the grower knows it: Today then counts from it (round sixty-one; the grower review, friction 6). */
  let lastWatered = $state('');
  let waterMsg = $state('');
  /** What the page says as it works, in one status line that is always there (round sixty-one; the accessibility review, 2). */
  let status = $state('');
  /** The review's lines compared again with the plants here, once the reference has answered (round 457; `compareAgain`). */
  let compare: ReturnType<typeof compareAgain> | null = null;
  const look: Lookup = { entries: (slugs) => entriesFor(slugs), search: (q) => searchCatalogue(q, 5) };
  function reset() { setAside(); sheetNo++; take = new Set(); fillOn = true; newerOn = false; broughtBack = ''; sheetRows = []; skipPlaces = new Set(); doneMarked = []; undone = null; rows = []; checks = new Map(); result = null; noName = 0; nameless = []; touched = null; repeatedHeader = 0; doneN = 0; doneRows = []; laterN = 0; droppedKeys = new Set(); droppedBeforeN = 0; plan = null; onlyNeeds = false; pathsAnswer = null; rereadMsg = ''; reviewedWith = ''; again = null; compare = null; }
  function replan() {
    plan = collection.ready ? planNumbers(rows, new Set([...ledger, ...collection.accessions.map(accNo)]), collection.scheme, Number(localDate().slice(0, 4)), (n) => collection.isNumberTaken(n)) : null;
  }
  async function review(reread = false) {
    if (checking || !collection.ready) return;
    result = null;
    reviewedWith = choices; // first, before anything this sets wakes the effect that reads the sheet again
    const before = reread ? new Map(rows.map((r) => [r.key, r])) : null;
    let next: ImportRow[];
    let given: ImportRow[] = [];
    if (mode === 'paste') {
      const c = cutShort && !placeId && !acquired && !source.trim() && chosen?.sheet === codeNow() ? chosen.common : null; // a stopped list's own answers (round 423)
      if (c) { placeId = c.placeId && collection.location(c.placeId) ? c.placeId : null; acquired = c.acquired; source = c.source; }
      pasteMsg = acquired && acquired > localDate() ? `${acquired} is in the future; the number is minted for the year acquired, for good.` : acquired && acquired < '1900-01-01' ? `${acquired} is before 1900.` : '';
      if (pasteMsg) return;
      // The place picker is read now, as the rows are: a new place named in it and not yet added is made first, so the rows
      // get it (round sixty-seven; triage-66 R12, the self-review's E13). One that cannot be made says why in the picker.
      try { await settlePlaces('imp-loc'); } catch { return; }
      const sep = pastedColumns(text);
      if (sep) { await listAsSheet(sep); return; }
      const lines = parsePaste(text);
      if (!lines.some((l) => l.name)) { pasteMsg = 'Nothing to read: paste one plant per line.'; return; }
      next = rowsFromPaste(lines, { placeId, acquired: acquired || null, source: source.trim() || null });
      noName = lines.length - next.length; // a line whose name was only invisible characters is nameless too
      const read = new Set(next.map((r) => r.line));
      const raw = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
      nameless = lines.filter((l) => !read.has(l.line)).map((l) => ({ line: l.line, text: (raw[l.line - 1] ?? '').trim().slice(0, 120) }));
      repeatedHeader = 0;
    } else {
      if (!sheet) return;
      if (mapping.name === undefined && mapping.genus === undefined) { sheetMsg = 'Choose the column that holds the name.'; return; }
      const r = rowsFromSheet(sheet, mapping, header, localDate(), { dateOrder: dateOrder === 'leave' ? null : dateOrder, extra: extraToNotes ? unmapped.extra : [], own: ownCols });
      next = given = r.rows;
      if (fromList) { const c = fromList; next = next.map((x) => ({ ...x, placeId: x.placePath ? null : c.placeId, acquired: x.acquired ?? (x.dateText ? null : c.acquired), source: x.source ?? c.source })); }
      noName = r.noName;
      nameless = r.nameless;
      repeatedHeader = r.repeatedHeader;
    }
    if (mode === 'csv' && pathsOn) next = next.map((r) => (r.placePath ? { ...r, placePath: asPath(r.placePath, nodes) } : r));
    // The lines a first run added, by the import keys on the plants here, are left out; a line part added offers the rest
    // (round sixty-two). A line whose number a plant here holds under the same name (a plant with no import key, so added
    // by hand or before round sixty-two) still looks already imported, and is skipped unless kept (round sixty-one; the
    // grower review, 6). Then the next 2,000 lines, so a longer sheet is taken in passes (the records review, 5).
    // Removed plants count, as live ones do: a plant removed after an import is not added back by the next run (round
    // sixty-seven; triage-66 R3, the outside review's 15). A number is compared with its leading zeros dropped, as a
    // spreadsheet saving the sheet again writes it.
    // The plant itself is given by its key, so a key of round sixty-seven's rule is checked against its date and notes
    // (round sixty-nine; triage-68 R1).
    // An answer of this very review is read as the question it answers, so it can still be changed (round 442).
    const answered = new Set(before ? rows.filter((r) => r.decided === 'same').flatMap((r) => r.importKeys ?? []) : []);
    const all = collection.allAccessions().map((a) => (answered.size && a.importKeySame?.some((k) => answered.has(k)) ? { ...a, importKeySame: a.importKeySame.filter((k) => !answered.has(k)) } : a));
    const here = new Map<string, Accession>();
    const byNo = new Map<string, Accession[]>();
    for (const a of all) {
      if (a.importKey) here.set(a.importKey, a);
      for (const k of a.importKeySame ?? []) if (!here.has(k)) here.set(k, a);
      const k = numberKey(accNo(a));
      (byNo.get(k) ?? byNo.set(k, []).get(k)!).push(a);
    }
    const sheetHere = { has: (k: string) => here.get(k), isHere: (id: string) => collection.exists('accession', id), dropped: droppedKeys, held: (no: string) => byNo.get(numberKey(no)) ?? [], siteGiven: siteNumber(collection.scheme), left: await readLeft(),
      plants: all.filter((a) => a.importKey || !collection.isRemoved('accession', a.id)) }; // a plant typed in and removed is no question (round 442)
    const marked = markSheet(next, sheetHere);
    compare = compareAgain(next, marked, sheetHere);
    // A paste's lines a plant here answers to, kept so the grower can add them as new plants (round eighty-five; review-w W10).
    // Every line of the sheet as it stands, for the plants it may correct (round 399): a value given on the form for every line is no cell of it.
    const cells = new Map(given.map((r) => [r.key, r]));
    sheetRows = mode === 'csv' ? marked.map((r) => ({ ...r, acquired: cells.get(r.key)!.acquired, source: cells.get(r.key)!.source, placeId: null })) : [];
    doneRows = mode === 'paste' ? marked.filter((r) => r.done) : [];
    doneMarked = marked.filter((r) => r.done && !r.droppedBefore);
    hereKeys = here;
    // The ledger is read before the rows are set, so the review and its numbering sentence are drawn together and nothing
    // above the place box moves under a tap as the plan arrives (round sixty-three, the strict run).
    ledger = (await getMeta<string[]>('issued:accession').catch(() => undefined)) ?? [];
    const pass = passOf(marked, MAX_ROWS);
    doneN = pass.done;
    laterN = pass.later;
    droppedBeforeN = pass.droppedBefore;
    // A line the grower changed (a name used, a line dropped) keeps the change when the sheet is read again.
    rows = before ? pass.rows.map((r) => keptChoices(r, before.get(r.key))) : pass.rows;
    if (takeBack) rows = chosenAgain(rows, takeBack);
    else if (!before) takeUp(marked);
    replan();
    // All of the stopped import is in, and read against this sheet nothing is owed: a watering logged the same day, say. The note goes.
    if (cutShort && stopped && openDone(cutShort) && !owedN && !live.length) endOpen();
    await recheck();
    if (reread) {
      rereadMsg = 'Your choice changed, so the sheet was read again: the review below follows it.';
      status = rereadMsg;
      return;
    }
    rereadMsg = '';
    status = !rows.length && doneN ? `Every line of this sheet is here already: ${doneSaid(doneN, typedN)}` : `${rows.length} line${rows.length === 1 ? '' : 's'} read; the review is below.`;
    await tick();
    const h = document.getElementById('imp-review-h');
    h?.scrollIntoView({ block: 'start' });
    h?.focus({ preventScroll: true });
  }
  /**
   * A pasted list with columns goes to the sheet reader (round 393; `pastedColumns`), which shows what each column was
   * read as before anything is checked. What the form gives every line goes with it.
   */
  async function listAsSheet(sep: ',' | ';' | '\t') {
    const common = { placeId, acquired: acquired || null, source: source.trim() || null };
    fileName = 'Your list';
    mode = 'csv';
    readSheet(withoutComments(text, sep), sep);
    const c = !common.placeId && !common.acquired && !common.source && sheet && chosen?.sheet === sheetCode(sheet) ? chosen.common : null;
    fromList = c ? { placeId: c.placeId && collection.location(c.placeId) ? c.placeId : null, acquired: c.acquired || null, source: c.source || null } : common;
    status = 'Your list has columns, so it is read as a sheet. Look at what each column is read as, then press Check names.';
    await tick();
    document.getElementById('imp-sheet')?.scrollIntoView({ block: 'start' });
    document.getElementById('imp-sheet')?.focus({ preventScroll: true });
  }
  /** Ask about every name not yet answered (or answered "not checked"): after the first read, after an edit, on "Check again". */
  async function recheck() {
    const ask = [...new Set([...rows.filter((r) => !r.drop).map((r) => r.name), ...namesToAsk(updateRows, collection.accessions)])].filter((n) => { const c = checks.get(checkKey(n)); return !c || c.s === 'unchecked'; });
    if (ask.length) {
      checking = true;
      try {
        const got = await checkNames(ask, look);
        checks = new Map([...checks, ...got]);
      } finally {
        checking = false;
      }
    }
    askByName();
  }
  /**
   * A line under an older or misspelt name, beside the plant here under the name the reference has for it (round 457): a
   * question, as a line of the same name is, never added or left out by itself. After every check, and so after "Use it".
   */
  function askByName() {
    if (!compare || adding) return;
    const before = rows.filter(undecided).length;
    const next = compare(rows, (r) => {
      const c = statusOf(r);
      return c?.s === 'near' && (c.why === 'older name' || c.why === 'spelling') ? useSpecies(r.name, c.suggestion) : c?.s === 'found' && c.key !== null && c.refName.toLowerCase() !== checkKey(r.name).toLowerCase() ? useSpecies(r.name, c.refName) : null;
    });
    if (next.every((r, i) => r === rows[i])) return;
    rows = next;
    replan();
    const n = rows.filter(undecided).length - before;
    if (n > 0) status = `${n === 1 ? 'One line' : `${n} lines`} may be ${n === 1 ? 'a plant' : 'plants'} you have, by the name: the question is in the review below.`;
  }
  const live = $derived(rows.filter((r) => !r.drop));
  const nodes = $derived(collection.locations.map((l) => ({ id: l.id, name: l.name, parentId: (collection.locationPath(l.id).at(-2)?.id ?? null) as string | null })));
  /** The sheet's place cells with ">" or "/" between words, and whether to read them as paths by default. */
  const loose = $derived(mode === 'csv' && sheet && mapping.place !== undefined ? loosePaths(sheet.slice(header ? 1 : 0).map((c) => c[mapping.place!]?.trim() || null), nodes) : { paths: 0, yes: false, example: null });
  const pathsOn = $derived(pathsAnswer ?? loose.yes);
  /** The choices the review was read with: a change to any of them after "Check names" reads the sheet again at once. */
  let reviewedWith = '';
  const choices = $derived(JSON.stringify([mode, mode === 'csv' ? [dateOrder, extraToNotes, mapping, header, ownCols, pathsOn] : null]));
  $effect(() => {
    const now = choices;
    if (!reviewedWith || now === reviewedWith || adding || checking || !rows.length) return; // while names are checked, it waits for them
    untrack(() => void review(true));
  });
  /** The lines imported before, with their plants here. */
  const donePlants = $derived.by(() => {
    if (!collection.ready || !doneMarked.length) return [];
    const here = hereKeys as Map<string, Accession>;
    return doneMarked.map((r) => ({ r, plants: plantsOfDone(r, (k) => here.get(k), (id) => (collection.exists('accession', id) ? collection.accession(id) : undefined)) }));
  });
  /** Of them, the lines that are plants typed in here: said as had, never as imported (round 457). */
  const typedN = $derived(Math.min(doneN, donePlants.filter((x) => typedHere(x.plants)).length));
  /** The spaces of the plants to be filled are made too, and so are listed (round 430): read from what the plants lack, not from the fills, which follow the ticks. */
  const fillPaths = $derived(fillOn ? donePlants.filter((x) => x.r.placePath && x.plants.some((a) => !a.locationId && !changedHere(a, 'locationId'))).map((x) => x.r.placePath!) : []);
  const toMake = $derived(placesToMake([...new Set([...live.map((r) => r.placePath).filter((p): p is string => !!p), ...fillPaths])], nodes));
  const plantsN = $derived(live.reduce((n, r) => n + r.qty, 0));
  /** Whether a space path is not made: unticked, or inside one unticked. */
  const blockedSegs = (segs: string[]) => segs.some((_, i) => skipPlaces.has(placeKey(segs.slice(0, i + 1))));
  /** Whether a plant under this path gets a space: one here, or one this import makes. */
  const pathMade = (path: string) => 'id' in resolvePlace(path, nodes) || (makePlaces && !blockedSegs(splitPath(path)));
  const madeN = $derived(makePlaces ? toMake.filter((p) => !blockedSegs(p)).length : 0);
  function tickPlace(segs: string[], on: boolean) {
    const n = new Set(skipPlaces);
    if (on) n.delete(placeKey(segs)); else n.add(placeKey(segs));
    skipPlaces = n;
  }
  /** The lines imported before whose plants hold empty a field this sheet gives, and what would be filled. */
  const fills = $derived.by(() => {
    const out: Array<{ r: ImportRow; plants: Accession[] }> = [];
    const each: Array<Record<string, unknown>> = [];
    /** Each of those plants, by name, with what it would be given (round 430: they were a count by field, and could not be told). */
    const who: Array<{ no: string; name: string; what: string }> = [];
    for (const { r, plants } of donePlants) {
      const placeId = r.placeId ?? (r.placePath ? (() => { const h = resolvePlace(r.placePath!, nodes); return 'id' in h ? h.id : pathMade(r.placePath!) ? 'to be made' : null; })() : null);
      const rec = recordOf(r, undefined, placeId) as unknown as Record<string, unknown>;
      const fs = plants.map((a, i) => ({ a, f: fillsOf(a, rec, i === 0, (f) => changedHere(a, f)) })).filter((x) => Object.keys(x.f).length);
      if (fs.length) { out.push({ r, plants }); each.push(...fs.map((x) => x.f)); who.push(...fs.map((x) => ({ no: accNo(x.a), name: nameOf(x.a), what: fieldWords(x.f) }))); }
    }
    return { rows: out, each, who };
  });
  const nameOf = (a: Accession) => `${a.taxonName}${a.cultivar ? ` '${a.cultivar}'` : ''}`;
  /** How many plants here the Add button fills. */
  const fillN = $derived(fillOn ? fills.who.length : 0);
  /* ---- the plants the grower has, put right from the sheet (round 399; $lib/import/update) ---- */
  /** Every line of the sheet as read, those left out as imported before with them. */
  let sheetRows = $state.raw<ImportRow[]>([]);
  /** The same, with a name corrected in the review. */
  const updateRows = $derived.by(() => { const now = new Map(rows.map((r) => [r.key, r.name])); return sheetRows.map((r) => { const name = now.get(r.key); return name && name !== r.name ? { ...r, name } : r; }); });
  let updating = $state(false);
  /** The choices ticked (round 403): the sheet's value over one changed here since the import, or a value cleared where the sheet is blank. */
  let take = $state.raw<ReadonlySet<string>>(new Set());
  async function tick1(keys: string[], box: HTMLInputElement) {
    const n = new Set(take);
    for (const k of keys) if (box.checked) n.add(k); else n.delete(k);
    const was = box.getBoundingClientRect().top;
    take = n;
    await tick();
    // The list over the choices grows by a plant ticked: the box stays under the finger, and the next one with it (round 423).
    const moved = box.isConnected ? box.getBoundingClientRect().top - was : 0;
    if (Math.abs(moved) > 1) scrollBy({ top: moved, behavior: 'instant' });
  }
  /** Whether a field's column is in this sheet and its cell on the line is empty. */
  function blankCell(r: ImportRow, field: string): boolean {
    if (mode !== 'csv' || !sheet) return false;
    const i = ownCols.find((c) => c.key === field)?.i ?? mapping[(field === 'medPot' ? 'pot' : field) as Field];
    return i !== undefined && cellText(sheet[r.line - 1]?.[i]) === '';
  }
  /** `first`: the sheet changes something with no box ticked, so what changes stands over the choices (round 423). Set while none is, so a tick moves neither. */
  let lastUpdate: (ReturnType<typeof planUpdate> & { first: boolean }) | null = null;
  /** What the sheet would change on the plants here; not worked out again while plants are being written. */
  const update = $derived.by(() => {
    if (adding || updating) return lastUpdate;
    if (!collection.ready || !updateRows.length) return (lastUpdate = null);
    const p = planUpdate(updateRows, {
      plants: collection.accessions, removed: collection.noLongerHeld().removed.map(accNo), checks, places: nodes, makes: pathMade, placeName: (id) => collection.locationName(id),
      own: collection.ownFields, today: localDate(), adding: new Set(live.filter((r) => !r.numberUsed).map((r) => r.key)),
      changedHere, blankCell, take, byKey: (k) => { const a = hereKeys.get(k) as Accession | undefined; return a && collection.accession(a.id); }, lines: (ids) => collection.linesOf(ids)
    });
    return (lastUpdate = { ...p, first: take.size && lastUpdate ? lastUpdate.first : p.changed.length > 0 });
  });
  /** Offered only where a line is a plant's here; a sheet whose numbers happen to be other plants' is the review's to number. */
  const offerUpdate = $derived(!!update && (update.changed.length > 0 || update.same > 0 || update.kept.length > 0 || update.blanks.length > 0 || update.left.some((x) => !x.adding)));
  let updated = $state.raw<{ done: UpdateDone; n: number; sheet: string } | null>(null);
  let updateLeft = $state.raw<UpdateDone['left']>([]);
  let updateFailed = $state('');
  let updateBack = $state.raw<UpdateUndone | null>(null);
  /** Whether My plants can undo it too, for a day (round 401; the reviewer's reply 104). */
  let updateKept = $state(false);
  /** How many of a list's choices are ticked. */
  const takenOf = (xs: Choice[]) => xs.filter((c) => take.has(c.key)).length;
  /** Some of them and not all: a box over many plants says so (round 423: 28 of 30 ticked looked like none). */
  const partly = (xs: Choice[]) => { const n = takenOf(xs); return n > 0 && n < xs.length; };
  /** The choices that say the same of many plants, together: the same fields, the same value here, the same in the sheet (round 410). */
  const grouped = (xs: Choice[]): Choice[][] => {
    const by = new Map<string, Choice[]>();
    for (const c of xs) { const k = JSON.stringify(c.changes.map((x) => [x.field, x.from, x.to])); (by.get(k) ?? by.set(k, []).get(k)!).push(c); }
    return [...by.values()].sort((a, b) => b.length - a.length);
  };
  /** The lines whose plant this sheet changes, or would by a tick: said on their own line as a plant you have, not as "skipped". */
  const differs = $derived(new Set(update && offerUpdate ? [...update.changed, ...update.kept, ...update.blanks].map((x) => x.line) : []));
  const plantsWord = (n: number) => (n === 1 ? '1 plant' : `${n} plants`);
  async function updatePlants() {
    const p = update;
    if (!p?.changed.length || updating || adding || checking) return;
    updating = true;
    updateFailed = '';
    status = `Updating ${plantsWord(p.changed.length)}…`;
    try {
      const done = await keepWorking(() => commitUpdate(p));
      updateFailed = done.failed ?? '';
      updateLeft = done.left;
      // A second update from the same sheet: one Undo for both, as for a sheet added in parts.
      const before = updated && !updateBack && updated.sheet === thisSheet() ? updated.done : null;
      if (done.plants.length) {
        await keepLeft(rows, localDate()); // the lines left out of this sheet, as after an import (round 457)
        const all = before ? joinUpdates(before, done) : done;
        updateKept = await keepUpdate(all); // before the page says it is updated: who leaves at once still has the Undo
        updated = { done: all, n: done.plants.length, sheet: thisSheet() };
        updateBack = null;
        take = new Set();
      }
      status = updateFailed ? 'Nothing was updated; the reason is below.' : `${plantsWord(done.plants.length)} updated.`;
    } finally { updating = false; }
    await tick();
    document.getElementById('imp-updated-h')?.focus();
  }
  async function undoUpdated() {
    if (!updated || updating) return;
    updating = true;
    updateFailed = '';
    try {
      updateBack = await undoUpdate(updated.done);
      await forgetUpdate();
      updateLeft = [];
      status = `The update was undone: ${plantsWord(updateBack.back)} put back.`;
    } catch (e) { updateFailed = collection.lastWriteError ?? (e instanceof Error ? e.message : String(e)); status = 'The update was not undone; the reason is below.'; }
    finally { updating = false; }
    await tick();
    document.getElementById('imp-updated-h')?.focus();
  }
  /**
   * The plants this sheet's lines made, or whose number they give, that were removed here (round 403): a removed plant is
   * not added back by the sheet, and nothing said so of a sheet with no numbers.
   */
  const removedHere = $derived.by(() => {
    if (!collection.ready || adding || !(doneMarked.length || alreadyRows.length)) return [];
    const gone = collection.noLongerHeld().removed;
    if (!gone.length) return [];
    const byKey = new Map(gone.flatMap((a) => [a.importKey, a.importKeyBare, ...(a.importKeySame ?? []), a.id].filter((k): k is string => !!k).map((k) => [k, a] as const)));
    const out = new Set<Accession>();
    for (const r of doneMarked) for (const k of [...(r.importKeys ?? []), ...(r.matchedKeys ?? []), ...(r.recordId ? [r.recordId] : [])]) { const a = byKey.get(k); if (a) out.add(a); }
    const held = new Set(collection.accessions.map((a) => numberKey(accNo(a))));
    for (const r of alreadyRows) if (r.drop && r.number && !held.has(numberKey(r.number))) for (const a of gone) if (numberKey(accNo(a)) === numberKey(r.number)) out.add(a);
    return [...out];
  });
  let broughtBack = $state('');
  let bringing = $state(false);
  async function bringBack() {
    if (bringing || adding) return;
    bringing = true;
    const nos: string[] = [];
    try {
      for (const a of removedHere) { const r = await collection.restore('accession', a.id); nos.push(r && r.from !== r.to ? `${r.to} (${r.from} is another plant's now)` : accNo(a)); }
    } catch (e) { broughtBack = `Not every plant was brought back: ${collection.lastWriteError ?? (e instanceof Error ? e.message : String(e))}. `; }
    if (nos.length) broughtBack += `${plantsWord(nos.length)} brought back: ${nos.slice(0, 12).join(', ')}${nos.length > 12 ? ', …' : ''}.`;
    status = broughtBack;
    bringing = false;
    await tick();
    document.getElementById('imp-back')?.focus();
  }
  /** An import this page was closed on, with plants still to add (round 403). */
  let cutShort = $state.raw<OpenImport | null>(null);
  // Once the collection is open, and once: what of it is in is counted there (round 410).
  let openAsked = false;
  $effect(() => { if (collection.ready && !openAsked) { openAsked = true; void readDraft().then((d) => { if (d && !rows.length && !adding) draft = d; }); void readOpen((k) => collection.madeByKeys(k), (k) => collection.heldByKey(k)).then(async (m) => {
    const c = m ? await readChoices(m.at) : null;
    if (adding) return;
    chosen = c;
    cutShort = m;
    readAgain(); // a sheet opened before the collection was
  }); } });
  /** The stopped import put away, done or undone: its mark, and what was chosen in its review (round 423). */
  function endOpen() { markOpen(null); cutShort = null; chosen = null; again = null; void forgetChoices(); }
  /** Before a large import onto a device with plants, no sync and no backup in a week: Back up first (round 181; 75.6). */
  const backupFirst = $derived(plantsN >= 50 && collection.accessions.length > 0 && !sync.configured && !!backupReminder.since && (!backupReminder.since.last || Date.now() - Date.parse(backupReminder.since.last) > 7 * 86_400_000));
  /** The imported plants worked on since, once Undo is pressed and there are any: the grower says whether they stay (round 393). */
  let touched = $state<string[] | null>(null);
  /**
   * What Undo covers (round 399): the plants of every press of Add that this sheet took, one that stopped part way and was
   * finished or one of several passes, and the spaces they made. It held the last press alone, and said nothing of the rest.
   */
  let covers = $state.raw<{ mark: ImportMark; plants: Accession[] } | null>(null);
  /** The sheet that mark is of, while lines of it are still to add; null once it is whole, undone, or another is opened. */
  let openSheet: string | null = null;
  /** Counts the sheets read here: the same file opened again is another reading, whose Undo is its own. */
  let sheetNo = 0;
  const thisSheet = () => (mode === 'paste' ? `list ${text}` : `sheet ${sheetNo}`);
  const undoN = $derived(covers?.plants.length ?? 0);
  async function undoImport(keep: 'ask' | 'keep' | 'all' = 'ask') {
    if (!result || undoing) return;
    const mark = covers?.mark;
    undoing = true;
    try {
      const since = keep === 'all' || !mark ? [] : await touchedIn(mark, (x, m) => collection.touchedSince(x, m));
      if (keep === 'ask' && since.length) { touched = since; await tick(); document.getElementById('imp-undo-ask')?.focus(); return; }
      undone = await undoImported(mark ?? { at: '', plants: result.added.map((a) => a.id), places: result.placeIds ?? [], ...result.wrote }, since);
      openSheet = null; stayed = since.length; touched = null; forgetImport(); endOpen();
      status = `The import was undone${undone.plants ? `: ${plantsWord(undone.plants)} removed` : ''}. ${takenBackWords(undone)}`;
    } catch (e) { status = `The import was not undone: ${collection.lastWriteError ?? (e instanceof Error ? e.message : String(e))}.`; }
    finally { undoing = false; }
  }
  // A cross, or a cultivar under a genus alone, says what it is from its own line (round eighty-four; review-w W5).
  const statusOf = (r: ImportRow) => ownVerdict(r.name, r.nameKind) ?? checks.get(checkKey(r.name));
  /** The summary counts each line by the verdict its row shows (`nameVerdict`), so the two never disagree. */
  const counts = $derived.by(() => {
    const c = { found: 0, keyless: 0, near: 0, older: 0, infra: 0, missing: 0, unchecked: 0, hybrid: 0, genus: 0, waiting: 0 };
    for (const r of live) { const v = nameVerdict(statusOf(r), r.name); const why = (statusOf(r) as { why?: string } | undefined)?.why; if (v === 'near' && why === 'older name') c.older++; else if (v === 'near' && why === 'infra') c.infra++; else c[v]++; }
    return c;
  });
  /**
   * The lines under an older name, each with the reference's name for it (round eighty-one; review-w 4): said as an older
   * name, never "ambiguous" (the reference holds the name under one species, as the species address does), and taken for
   * every such line at once, or for every line of one name, as well as line by line.
   */
  const olderLines = $derived(live.filter((r) => { const c = statusOf(r); return c?.s === 'near' && c.why === 'older name'; }));
  /** The live lines of the same name as `r`, as the reference is asked about it. */
  const sameName = (r: ImportRow) => live.filter((x) => checkKey(x.name) === checkKey(r.name));
  function useOn(lines: ImportRow[], species: string) {
    const keys = new Set(lines.map((x) => x.key));
    rows = rows.map((x) => (keys.has(x.key) ? { ...x, name: useSpecies(x.name, species) } : x));
    void recheck();
  }
  function useOlderAll() {
    const by = new Map<string, ImportRow[]>();
    for (const r of olderLines) { const c = statusOf(r); if (c?.s === 'near') (by.get(c.suggestion) ?? by.set(c.suggestion, []).get(c.suggestion)!).push(r); }
    const keys = new Map<string, string>();
    for (const [sp, rs] of by) for (const r of rs) keys.set(r.key, sp);
    rows = rows.map((x) => (keys.has(x.key) ? { ...x, name: useSpecies(x.name, keys.get(x.key)!) } : x));
    void recheck();
  }
  /** Lines whose number and name a plant here holds: dropped, and said, with "Add anyway" (round sixty-seven; triage-66 R3). */
  const alreadyRows = $derived(rows.filter((r) => r.already));
  /** Unnumbered lines that look already imported, changed since (round sixty-seven; triage-66 R3): left out until added here (round 393). */
  const changedRows = $derived(rows.filter((r) => r.changed));
  /**
   * Lines whose name alone is a plant's here (round 436): each stands beside that plant with two answers, and is neither
   * added nor left out until one is given.
   */
  const maybeRows = $derived(rows.filter((r) => r.nameOnly));
  /** "the name", or "the name, or another name," where a line's is not the plant's own (round 457). */
  const nameSays = $derived(maybeRows.some((r) => r.via) ? 'the name, or another name,' : 'the name');
  /** The lines the grower left out of an earlier import of this sheet (round 457; $lib/import/left). */
  const leftRows = $derived(rows.filter((r) => r.leftOn));
  const waitN = $derived(rows.filter(undecided).length);
  const linesWord = (n: number) => (n === 1 ? 'one line' : `${n} lines`);
  function say(which: ImportRow[], as: 'new' | 'same') {
    rows = decide(rows, new Set(which.map((r) => r.key)), as);
    void fileSame(which, as);
    replan();
    if (as === 'new') void recheck(); // left out until now, its name had not been asked about
  }
  /**
   * "Same plant" is filed with the plant (round 442): the line's keys, so the same sheet does not ask again, and offers
   * the plant what it lacks. In one commit for however many lines, and taken off again when the answer is changed.
   */
  async function fileSame(which: ImportRow[], as: 'new' | 'same') {
    const writes: Array<{ kind: 'accession'; id: string; fields: Record<string, unknown> }> = [];
    for (const r of which) {
      const a = r.hereId && collection.exists('accession', r.hereId) ? collection.accession(r.hereId) : undefined, keys = r.importKeys ?? [];
      if (!a || !keys.length) continue;
      const was = a.importKeySame ?? [], rest = was.filter((k) => !keys.includes(k)), now = as === 'same' ? [...rest, ...keys] : rest;
      if (now.length !== was.length) writes.push({ kind: 'accession', id: a.id, fields: { importKeySame: now.length ? now : null } });
    }
    if (writes.length) await collection.putWith('accession', writes[0].id, writes[0].fields, [], writes.slice(1)).catch(() => {}); // said at the top of the page (`lastWriteError`); the answer stands in this review
  }
  /** What a line and the plant beside it have in common, in words (round 442). */
  const sharedSays = (r: ImportRow) => sharedWords(inCommon(r, (r.hereId && collection.accession(r.hereId)) || {}), r.via);
  /** Such a line and that plant, field by field, as the review shows them. */
  function besides(r: ImportRow): Array<{ k: string; here: string; line: string }> {
    const a = r.hereId && collection.exists('accession', r.hereId) ? collection.accession(r.hereId) : undefined;
    const none = '–';
    return [
      ...(r.hereName ? [{ k: 'Name', here: r.hereName, line: r.name }] : []),
      { k: 'Number', here: r.changedFrom ?? none, line: r.number || none },
      { k: 'Date acquired', here: a?.acquired || none, line: r.acquired || r.dateText || none },
      { k: 'Source', here: a?.sourceFrom || none, line: r.source || none },
      { k: 'Space', here: a?.locationId ? collection.locationName(a.locationId) : none, line: placeWords(r) || none },
      { k: 'Note', here: a?.notes || none, line: r.notes || none }
    ];
  }
  /** Lines the same as an earlier one in every cell of the sheet (round 393): each is a plant, and the grower is told. */
  const sameRows = $derived(rows.filter((r) => r.sameAs && !r.already && !r.changed && !r.nameOnly));
  function dropAll(which: ImportRow[], on: boolean) {
    const keys = new Set(which.map((r) => r.key));
    rows = rows.map((r) => (keys.has(r.key) ? { ...r, drop: on } : r));
    replan();
    void recheck(); // a line left out from the start had not been asked about
  }
  /* ---- a sheet whose import was stopped, opened again (round 423; $lib/import/choices and ./finish) ---- */
  /* ---- a review left with a question open (round 442; $lib/import/draft) ---- */
  /** The one kept from an earlier visit, offered until it is taken up or dismissed. */
  let draft = $state.raw<ImportDraft | null>(null);
  /** This page's own review is kept, so leaving loses nothing of it. */
  let draftKept = $state(false);
  /** Its latest state is still being written: a reload in that moment would lose the last answer, so the browser asks first. */
  let draftWriting = $state(0);
  /** Every line answered and none to add is a review done; one answered "another plant" is not until it is added. */
  const openReview = $derived(waitN > 0 || (maybeRows.length > 0 && live.length > 0));
  $effect(() => {
    if (!collection.ready || adding) return; // an answer given while names are checked is kept too
    const d = openReview ? draftNow() : null;
    untrack(() => {
      if (d) { draft = null; draftWriting++; void keepDraft(d).then((ok) => { draftKept = ok; draftWriting--; }); }
      else if (draftKept) { draftKept = false; draftWriting++; void forgetDraft().then(() => { draftWriting--; }); }
    });
  });
  const draftNow = (): ImportDraft => ({ at: new Date().toISOString(), name: fileName || 'Your list', open: waitN, text: mode === 'paste' ? text : null, cells: mode === 'csv' ? $state.snapshot(sheet) : null, readAs, dropped: [...droppedKeys], choices: choicesNow('') });
  async function resume() {
    const d = draft, c = d?.choices;
    if (!d || !c || checking || adding || !collection.ready) return;
    reset();
    draft = null;
    mode = d.cells ? 'csv' : 'paste';
    const common = c.common && { ...c.common, placeId: c.common.placeId && collection.location(c.common.placeId) ? c.common.placeId : null };
    if (d.cells && c.read) {
      fileName = d.name;
      sheet = d.cells;
      readBefore = { sheet: sheet!, header: c.read.header, mapping: { ...c.read.mapping } };
      ({ header, dateOrder, extraToNotes } = c.read);
      mapping = readBefore.mapping;
      readAs = d.readAs;
      sheetMsg = '';
      fromList = common && { placeId: common.placeId, acquired: common.acquired || null, source: common.source || null };
    } else {
      text = d.text ?? '';
      if (common) ({ placeId, acquired, source } = common);
    }
    pathsAnswer = c.paths;
    droppedKeys = new Set(d.dropped);
    lastWatered = c.lastWatered;
    makePlaces = c.makePlaces;
    skipPlaces = new Set(c.skipPlaces);
    fillOn = c.fill ?? true;
    newerOn = c.later ?? false;
    await tick(); // the sheet's own readings follow it before it is checked
    draftKept = true; // gone with this review, should nothing of it be open any more
    takeBack = c;
    await review();
    takeBack = null;
    if ((rows.length || doneN) && !openReview) { draftKept = false; void forgetDraft(); } // settled elsewhere since: every line is here
  }
  /** Another sheet or list is begun: the kept review is offered again until that one has a question of its own. */
  function setAside() {
    if (!draftKept) return;
    draftKept = false;
    void readDraft().then((d) => { if (!draftKept) draft = d; });
  }
  /** The answers made again as the kept review is read (`resume`). */
  let takeBack: ImportChoices | null = null;
  async function dismissDraft() {
    await forgetDraft(); // the line goes when it is gone, so a reload does not bring it back (round 443)
    draft = null;
    status = 'The unfinished import was dismissed; nothing was added.';
    await tick();
    document.getElementById(mode === 'paste' ? 'imp-text' : 'imp-file')?.focus();
  }
  /** How the sheet or the list is read, and what was chosen in its review. */
  const choicesNow = (at: string): ImportChoices => ({ at, sheet: codeNow(), ...lineChoices(rows), lastWatered, makePlaces, skipPlaces: [...skipPlaces], fill: fillOn, later: newerOn, paths: pathsAnswer, read: mode === 'csv' ? { header, mapping: { ...mapping }, dateOrder, extraToNotes } : null,
    common: mode === 'paste' ? { placeId, acquired, source } : fromList ? { placeId: fromList.placeId, acquired: fromList.acquired ?? '', source: fromList.source ?? '' } : null });
  /** What the grower chose in that import's review, while it is not done. */
  let chosen: ImportChoices | null = null;
  /** The choices made again in this review, for the line that says so: the lines left out then, and whether the rest is as it was. */
  let again = $state.raw<{ lines: Array<{ key: string; line: number }>; rest: boolean } | null>(null);
  const againRows = $derived(rows.filter((r) => again?.lines.some((x) => x.key === r.key)));
  /** The code of the sheet or the list in hand. */
  const codeNow = () => (mode === 'csv' ? sheetCode(sheet ?? []) : sheetCode(text.split(/\r\n|\n|\r/).map((l) => [l])));
  function takeUp(marked: ImportRow[]) {
    again = null;
    if (!cutShort || !chosen) return;
    const same = chosen.sheet === codeNow();
    if (!same && !sameLines(marked, cutShort.keys)) return; // another sheet starts clean
    const had = new Set(rows.filter((r) => r.drop).map((r) => r.key));
    rows = chosenAgain(rows, chosen);
    if (same) {
      if (!lastWatered) lastWatered = chosen.lastWatered;
      makePlaces = chosen.makePlaces;
      skipPlaces = new Set(chosen.skipPlaces);
      fillOn = chosen.fill ?? true;
      newerOn = chosen.later ?? false;
    }
    again = { lines: rows.filter((r) => r.drop && !had.has(r.key)).map((r) => ({ key: r.key, line: r.line })), rest: same };
  }
  /** Whether the review is of the sheet the stopped import was adding. */
  const stopped = $derived(!!cutShort?.keys && (sameLines([...rows, ...doneMarked], cutShort.keys) || doneMarked.some((r) => r.importKeys?.some((k) => cutShort!.keys!.includes(k)))));
  /** The lines that import had added, with their plants here; and those still lacking what their line gives. */
  const landed = $derived.by(() => {
    if (!stopped || !collection.ready) return [];
    const here = hereKeys as Map<string, Accession>;
    return landedOf(doneMarked, new Set(cutShort!.keys), (r) => plantsOfDone(r, (k) => here.get(k), (id) => (collection.exists('accession', id) ? collection.accession(id) : undefined)));
  });
  const owed = $derived.by(() => {
    if (!landed.length || adding) return [];
    const lines = collection.linesOf(new Set(landed.flatMap((x) => x.plants.map((a) => a.id))));
    return landed.flatMap((x) => x.plants.map((a) => owedTo(x.r, a, lines.get(a.id) ?? [], lastWatered || null)).filter((o) => o.mother || o.lines.length > 0));
  });
  const owedN = $derived(owed.length);
  /** The plants here the sheet gives a later watering or repotting (round 430), less what the stopped import owes them and writes with no tick. */
  const newer = $derived.by(() => {
    const due = new Set(owed.flatMap((o) => o.lines.map((l) => `${l.acc} ${l.t} ${l.d}`)));
    return (update?.later ?? []).map((p) => ({ ...p, lines: p.lines.filter((l) => !due.has(`${l.line.acc} ${l.line.t} ${l.line.d}`)) })).filter((p) => p.lines.length);
  });
  /** How many dated lines the Add button writes of them. */
  const newerN = $derived(newerOn ? newer.reduce((n, p) => n + p.lines.length, 0) : 0);
  const datesWord = (n: number) => (n === 1 ? '1 date' : `${n} dates`);
  const newerWhat = (p: (typeof newer)[number]) => p.lines.map((l) => `${l.line.t === 'repot' ? 'repotted' : 'watered'} ${l.line.d}, ${l.held ? `last here ${l.held}` : 'none here'}`).join('; ');
  /** The Add button, with every part of what it writes: "Add 1 plant and fill 6 you have" (round 430). */
  const addSays = $derived.by(() => {
    const first = !plantsN && owedN ? `Finish ${plantsWord(owedN)} already in` : plantsN ? `Add ${plantsWord(plantsN)}${madeN ? ` and ${madeN} space${madeN === 1 ? '' : 's'}` : ''}` : fillN ? `Fill ${plantsWord(fillN)} ${fills.rows.some((x) => typedHere(x.plants)) ? 'you have' : 'imported before'}` : newerN ? `Record ${datesWord(newerN)}` : 'Add 0 plants';
    const more = [fillN && (plantsN || owedN) ? `fill ${fillN} you have` : '', newerN && (plantsN || owedN || fillN) ? `record ${datesWord(newerN)}` : ''].filter(Boolean);
    return more.length ? `${[first, ...more.slice(0, -1)].join(', ')}${more.length > 1 || first.includes(' and ') ? ',' : ''} and ${more.at(-1)}` : first;
  });
  /** What each column the import reads holds, over the lines below: "Pot: 7 filled, 23 blank" (round 393). */
  const colCounts = $derived.by(() => {
    if (mode !== 'csv' || !sheet || !rows.length) return [];
    const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
    const label = (f: Field) => FIELD_LABEL[f].replace(/ \(.*\)$/, ''); // "Source (from)" is Source here
    const cols = FIELDS.filter((f) => mapping[f] !== undefined).map((f) => ({ i: mapping[f]!, name: colName(mapping[f]!), to: same(colName(mapping[f]!), label(f)) ? '' : label(f) }));
    return columnCounts(sheet, [...cols, ...ownCols.map((c) => ({ i: c.i, name: c.name, to: 'your own field' })), ...unmapped.extra.map((c) => ({ i: c.i, name: c.name, to: extraToNotes ? 'in the notes' : 'left out' }))], rows.map((r) => r.line));
  });
  const blankCols = $derived(colCounts.filter((c) => c.blank).length);
  const renumberedKeys = $derived(new Set(plan?.renumbered.map((x) => x.key) ?? []));
  const inFileRenumbered = $derived(plan?.renumbered.filter((x) => x.inFile !== undefined) ?? []);
  const hereRenumbered = $derived(plan?.renumbered.filter((x) => x.inFile === undefined) ?? []);
  /** A line that needs the grower: something not read as given, a name to look at, a number changed, a place not here, or one that looks already imported. */
  const needs = (r: ImportRow): boolean => {
    if (r.already || r.changed || r.nameOnly || r.problems.length || renumberedKeys.has(r.key)) return true;
    if (r.leftOn && r.drop) return false; // left out before, and said over the list (round 457)
    const c = statusOf(r);
    if (!c || c.s === 'near' || c.s === 'missing' || c.s === 'unchecked') return true;
    return !!r.placePath && !r.placeId && !pathMade(r.placePath);
  };
  const needN = $derived(rows.filter(needs).length);
  const shown = $derived(onlyNeeds ? rows.filter(needs) : rows);
  /**
   * "Use it" puts the reference's species in place of the species part only (round sixty-two; the records review, 2). The
   * button goes as the name is checked again; with only the lines that need the grower shown, the row then leaves the
   * list, so focus moves to the next row's first control, never to the page (A37).
   */
  async function useSuggestion(r: ImportRow, name: string) {
    const i = shown.findIndex((x) => x.key === r.key);
    const nextKey = onlyNeeds ? shown[i + 1]?.key : r.key;
    rename(r, useSpecies(r.name, name));
    await tick();
    const li = nextKey ? document.querySelector<HTMLElement>(`.rvrow[data-key="${nextKey}"]`) : null;
    ((onlyNeeds ? li?.querySelector<HTMLElement>('button.use') : null) ?? li?.querySelector<HTMLElement>('input.nm') ?? document.getElementById('imp-review-h'))?.focus();
  }
  function rename(r: ImportRow, name: string) {
    const i = rows.findIndex((x) => x.key === r.key);
    if (i < 0 || !name.trim()) return;
    rows[i] = { ...rows[i], name: name.trim() };
    void recheck();
  }
  function drop(r: ImportRow, on: boolean) {
    const i = rows.findIndex((x) => x.key === r.key);
    if (i >= 0) rows[i] = { ...rows[i], drop: on };
    replan();
    if (!on) void recheck();
  }
  const placeWords = (r: ImportRow): string => {
    if (r.placeId) return collection.locationName(r.placeId);
    if (!r.placePath) return '';
    const hit = resolvePlace(r.placePath, nodes);
    return 'id' in hit ? collection.locationName(hit.id) : pathMade(r.placePath) ? `${splitPath(r.placePath).join(' › ')} (new)` : `${r.placePath}: not made, so no space; its name goes in the notes`;
  };
  /** What the sheet gives that is written after the plants, by the plants' places in the import's keys (round 413). */
  function afterOf(xs: ImportRow[]): { after?: AfterPlants } {
    const after: AfterPlants = { watered: [], repotted: [], mothers: [] };
    let i = 0;
    for (const r of xs) for (const _ of r.importKeys ?? []) {
      if (r.watered || lastWatered) after.watered.push(i);
      if (r.repotted) after.repotted.push(i);
      if (r.mother) after.mothers.push(i);
      i++;
    }
    return after.watered.length || after.repotted.length || after.mothers.length ? { after } : {};
  }
  async function add() {
    if (!plan || adding || updating || (!live.length && !fillN && !owedN && !newerN) || checking) return;
    undone = null;
    waterMsg = lastWatered && lastWatered > localDate() ? `${lastWatered} is in the future.` : '';
    if (waterMsg) { document.getElementById('imp-watered')?.focus(); return; }
    adding = { done: 0, total: plantsN }; // in plants, as the button counts them
    status = plantsN ? `Adding ${plantsN} plant${plantsN === 1 ? '' : 's'}…` : 'Writing…';
    const fill = fillOn ? fills.rows : [], later = newerOn ? newer.flatMap((p) => { const a = collection.accession(p.id); return a ? [{ r: p.r, plants: [a] }] : []; }) : [];
    // The rest of a sheet whose page was closed part way (round 410): Undo covers what that press added as well as this one,
    // and the spaces it made, whether or not a plant of it was in (round 423).
    const stoppedOf = stopped; // this sheet's own, read before its mark is let go
    const was = cutShort, wasChosen = chosen, finish = stopped ? landed : [];
    const halves = !covers && was && stopped ? stoppedMark(was, finish.flatMap((x) => x.plants.map((a) => a.id)), readImport(Date.now(), (x) => !!collection.accession(x))) : null;
    // Closed again, it is one import still: the plants in before are counted with these, and what they lack is looked for.
    const inBefore = finish.reduce((n, x) => n + x.plants.length, 0), whole = [...finish.map((x) => x.r), ...live];
    const keys = whole.flatMap((r) => r.importKeys ?? []);
    const open: OpenImport | null = plantsN && !PAGE_IN_DEMO ? { at: new Date().toISOString(), name: fileName || 'your list', done: 0, total: keys.length, keys, ...afterOf(whole) } : null;
    let marked: OpenImport | null = null;
    const at0 = open?.at ?? was?.at ?? '';
    const choice = choicesNow(at0);
    cutShort = null;
    again = null;
    try {
      // No page goes into the example collection (a full load) while the plants are added (round sixty-three, the fix pass; R1, 2).
      const p = plan;
      // The press before was of this sheet, and left lines of it: Undo then covers both. Of its plants, those this press
      // fills (they held nothing where the sheet gives something) and that nobody had worked on are noted first.
      const before = openSheet !== null && openSheet === thisSheet() ? covers : halves ? { mark: halves, plants: halves.plants.flatMap((x) => collection.accession(x) ?? []) } : null;
      const made: string[] = [];
      let wrote: ImportResult['wrote'];
      const say = (n: number) => { if (open) markOpen(marked = { ...open, done: Math.min(inBefore + n, open.total - 1), places: made, ...wrote, ...(before ? { before: before.mark } : {}) }); };
      if (open) await keepChoices(choice);
      say(0);
      if (!before) covers = null;
      const mine = new Set(before?.mark.plants);
      const toFill = [...new Set([...fill, ...finish, ...later].flatMap((f) => f.plants.map((a) => a.id)))].filter((id) => mine.has(id));
      const worked = toFill.length ? new Set(await touchedIn(before!.mark, (x, m) => collection.touchedSince(x, m))) : new Set<string>();
      result = await keepWorking(() => commitImport(rows, checks, p, { makePlaces, skipPlaces: [...skipPlaces], fill, finish, later, onWrote: (soFar) => {
        // Said as it is written: a page closed now would leave the plants filled, and no Undo to know it (round 430).
        wrote = soFar.wrote;
        if (open) { say(plantsN); return; }
        const part: ImportMark = { at: new Date().toISOString(), plants: [], places: soFar.placeIds, ...wrote };
        keepImport(before ? joinImports(before.mark, part) : part);
      }, lastWatered: lastWatered || null, onPlaces: (ids) => { made.splice(0, made.length, ...ids); say(0); }, onProgress: (done, total, soFar) => {
        adding = { done, total };
        if (!open || done >= total) return;
        say(done);
        // Undo covers what is in, should the page be closed now: it stood only once the import had ended.
        const part: ImportMark = { at: new Date().toISOString(), plants: soFar.added.map((a) => a.id), places: soFar.placeIds };
        keepImport(before ? joinImports(before.mark, part) : part);
      } }));
      // Undo from My plants for a day (round 181; 75.6): the import's moment and what it made, nothing else.
      touched = null;
      const ids = result.added.map((a) => a.id);
      const at = new Date().toISOString();
      const now: ImportMark = { at, until: collection.newestStamp(ids), plants: ids, places: result.placeIds ?? [], ...result.wrote };
      const own = result.filled?.plants || result.finished || result.later ? toFill.filter((id) => !worked.has(id)) : [];
      const filled: ImportPart | undefined = own.length ? { at, until: collection.newestStamp(own), plants: own } : undefined;
      covers = before ? { mark: joinImports(before.mark, now, filled), plants: [...before.plants, ...result.added] } : { mark: now, plants: result.added };
      if (undoable(covers.mark)) keepImport(covers.mark);
      const waiting = rows.filter(undecided);
      openSheet = result.failed || laterN || waiting.length ? thisSheet() : null;
      // A sheet with lines past this pass keeps the file: "Check names" again reads the next lines, the ones added now being here.
      if (!result.failed) {
        // The lines dropped in this pass stay dropped in the next (round sixty-seven; triage-66 R4).
        for (const r of rows) if (r.drop && !undecided(r)) for (const k of r.importKeys ?? []) droppedKeys.add(k);
        // A line not decided stays, with the sheet it is of, and the receipt says so (round 436).
        await keepLeft(rows, localDate()); // said, and left out, when the sheet is opened again another day (round 457)
        rows = waiting; doneMarked = []; plan = null; reviewedWith = '';
        if (waiting.length) { sheetRows = []; doneRows = []; doneN = 0; droppedBeforeN = 0; again = null; replan(); }
        else if (!laterN) { text = ''; sheet = null; fileName = ''; fromList = null; }
      }
      else {
        // The rest stay for a second try; the added ones are on My plants. A line is one commit, so it is in whole or not at all.
        const done = new Set(result.doneKeys);
        rows = rows.filter((r) => !done.has(r.key));
        replan();
      }
    } catch (e) {
      result = { added: [], renumbered: [], failed: { line: null, error: collection.lastWriteError ?? (e instanceof Error ? e.message : String(e)) }, doneKeys: [], alreadyHere: [], placesMade: 0, placeIds: [], watered: null, ms: 0 };
    } finally {
      if (draftKept && !openReview) { draftKept = false; await forgetDraft(); } // gone before the page says the import is done
      adding = null;
      // Done, its mark and its choices go; not while a plant of the stopped import still lacks what the sheet gives (round
      // 423). Another sheet's stopped import is not this one, and is said again.
      const short = !result || result.failed || result.dated?.failed || result.mothers?.failed || result.watered?.failed;
      const said = was && openDone(was) && !owes(missingAfter(was, (k) => collection.heldByKey(k))); // all in, and nothing owed: said once
      if (was && (stoppedOf ? short : !said)) { cutShort = stoppedOf && marked ? { ...(marked as OpenImport), done: Math.min(collection.madeByKeys(keys).all, keys.length), offered: true } : was; chosen = stoppedOf ? choice : wasChosen; markOpen({ ...cutShort, done: 0 }); if (chosen) await keepChoices(chosen); }
      else endOpen();
    }
    status = !result || result.failed ? 'The import stopped; the reason is below.' : `${endSays(result).join('; ')}.`;
    await tick();
    document.getElementById('imp-done-h')?.focus();
  }
  // While the plants are being added, leaving would stop the import partway: asked first, in the app and by the browser (round sixty-one; the grower review, 6).
  beforeNavigate((nav) => {
    if (adding && !nav.willUnload && nav.type !== 'leave') {
      if (!confirm(`Leave while the import is adding plants? ${adding.done} of ${adding.total} plants are in; the rest would not be added.`)) nav.cancel();
      return;
    }
    if (!rows.length || result || (updated && !live.length) || (draftKept && openReview) || nav.willUnload || nav.type === 'leave') return;
    if (!confirm('Leave the import? The review list will be lost; nothing has been added yet.')) nav.cancel();
  });
  function guardUnload(e: BeforeUnloadEvent) {
    if (adding || draftWriting) e.preventDefault();
  }
  /** What was done, each part by itself: "1 plant added", "6 you have filled" (round 430: a run that added none said "0 plants added" first). */
  function endSays(r: ImportResult): string[] {
    const n = r.added.length, f = r.filled?.plants ?? 0, d = r.later?.lines ?? 0, also = !!(f || d || r.finished);
    return [n || !also ? `${plantsWord(n)} added` : '', f ? (n ? `${f} you have filled` : `${plantsWord(f)} you have filled`) : '', d ? `${datesWord(d)} recorded on plants you have` : '', !n && r.finished ? `${plantsWord(r.finished.ids.length)} finished` : ''].filter(Boolean);
  }
  const range = (r: ImportResult) => numbersSaid(r.added.map(accNo));
  /** "cf.", "aff.", "sp.": the name is filed as written, and the reference was asked about the species part only. */
  const qualifierOf = (r: ImportRow) => parseName(r.name).qualifier;
</script>

<svelte:head><title>Import plants · Cultifolio</title></svelte:head>

<PageHead title="Import plants" kick="My plants" places={false} sub="From a list you paste or a spreadsheet saved as CSV. Read on this device; each name is checked against the reference, and you review the list before anything is added." />

{#if collection.lastWriteError}<div class="notice err" role="alert">This change was not saved: {collection.lastWriteError}.</div>{/if}

<!-- Always in the page, so what it says is announced when it changes: a status inserted with its text often is not (round sixty-one; the accessibility review, 2). -->
<p class="sr" role="status" id="imp-status">{status}</p>

{#if draft && !rows.length && !checking}<p class="small notice" id="imp-draft">{draftSays(draft, localDate(new Date(draft.at)))} <button class="linkish" type="button" id="imp-resume" disabled={!collection.ready} onclick={resume}>Resume</button>{' · '}<button class="linkish" type="button" id="imp-dismiss" onclick={dismissDraft}>Dismiss</button></p>{/if}

{#if cutShort}{@const missing = missingAfter(cutShort, (k) => collection.heldByKey(k))}<p class="small notice" id="imp-cut-short">{#each openParts(cutShort, missing) as s, i}{#if i % 2}<span class:whole={s.length < 25}>{s}</span>{:else}{s}{/if}{/each}{' '}{#if openDone(cutShort)}<a href="/plants">My plants</a> has them, with Undo for a day.{#if owes(missing)}{' '}Open the same sheet again to write what is missing; nothing is written twice.{/if}{:else}Open the same sheet again to finish it: the plants already in are left out, and only the rest are added.{/if} <button class="linkish" type="button" onclick={endOpen}>Put this away</button></p>{/if}

{#if result}
  {@const parts = endSays(result)}
  {@const spaces = result.placesMade ? `${result.placesMade} new space${result.placesMade === 1 ? '' : 's'}` : ''}
  <div class="cult done" id="imp-done">
    <div class="body">
      <h2 class="donehead" id="imp-done-h" tabindex="-1">{result.failed ? 'The import stopped' : waitN || (maybeRows.length && plantsN) ? 'The import is not finished' : 'The import is done'}</h2>
      {#if !result.added.length}{@render finishedSays(result)}{/if}
      {#if result.added.length || !result.finished}<p><b>{parts[0]}</b>{result.added.length ? `, numbered ${range(result)}` : ''}{spaces ? `, and ${spaces}` : ''}{#each parts.slice(1) as x (x)}; <b>{x}</b>{/each}. <span class="muted">({(result.ms / 1000).toFixed(1)} s)</span></p>
      {:else if parts.length > 1 || spaces}<p>{#each parts.slice(0, -1) as x, i (x)}{i ? '; ' : ''}<b>{x}</b>{/each}{spaces ? `${parts.length > 1 ? ', and ' : ''}${spaces}` : ''}.</p>{/if}
      {#if waitN && !undone}<p id="imp-undecided">{waitN === 1 ? 'One line is' : `${waitN} lines are`} not added: {waitN === 1 ? 'its name is that of a plant you have' : 'their names are those of plants you have'}{maybeRows.some((r) => r.via) ? ', or another name for it' : ''}, and the date and source do not settle whether {waitN === 1 ? 'it is the same one' : 'they are the same ones'}. Answer in the review below.</p>{/if}
      {#if result.renumbered.length}<p>{result.renumbered.length === 1 ? 'One number was' : `${result.renumbered.length} numbers were`} taken, so the next free one was given: {result.renumbered.slice(0, 12).map((x) => `line ${x.line}, ${x.given} → ${x.got}`).join('; ')}{result.renumbered.length > 12 ? '; …' : ''}.</p>{/if}
      {#if result.alreadyHere.length}{@const k = result.alreadyHere.length}<p id="imp-already-here">Meanwhile {k === 1 ? 'one line was' : `${k} lines were`} imported elsewhere (in another tab, or by sync), so {k === 1 ? 'its plants were' : 'their plants were'} left out, never added twice: {result.alreadyHere.slice(0, 12).map((x) => (x.whole ? `line ${x.line}` : `line ${x.line} (${x.plants === 1 ? 'one plant' : `${x.plants} plants`} of it; the rest added)`)).join(', ')}{k > 12 ? ', …' : ''}.</p>{/if}
      {#if result.items}<p id="imp-items">{result.items.linked ? `Linked ${result.items.linked} plant${result.items.linked === 1 ? '' : 's'} numbered as an item to the plant holding ${result.items.linked === 1 ? 'its' : 'each one\'s'} accession number.` : ''}{#if result.items.unlinked.length}{' '}Added as plants of their own, not as items: {result.items.unlinked.map((u) => `line ${u.line} (${u.no}): ${u.why}`).join('; ')}.{/if}</p>{/if}
      {#if result.mothers}{#if result.mothers.failed}<p class="bad" id="imp-mothers">The plants each line was taken from were not linked: {result.mothers.failed}. The plants stand; set it in each plant's Edit.</p>{:else}<p id="imp-mothers">{result.mothers.linked ? `Linked ${result.mothers.linked} plant${result.mothers.linked === 1 ? '' : 's'} to the plant ${result.mothers.linked === 1 ? 'it was' : 'each was'} taken from.` : ''}{#if result.mothers.unlinked.length}{' '}Not linked, since the number names no single plant here: {result.mothers.unlinked.map((u) => `line ${u.line} (${u.no})`).join(', ')}; the number is in each plant's notes.{/if}</p>{/if}{/if}
      {#if result.filled}{#if result.filled.failed}<p class="bad" id="imp-filled">The empty fields of the plants you had were not filled: {result.filled.failed}.</p>{:else}<p id="imp-filled">Filled on plants you had, where they held nothing: {result.filled.words}. Nothing they held was changed.</p>{/if}{/if}
      {#if result.added.length}{@render finishedSays(result)}{/if}
      {#if result.later}<p id="imp-newer-done">{datesWord(result.later.lines)} recorded on {plantsWord(result.later.plants)} you have, each later than the last here, as given in the sheet.</p>{/if}
      {#snippet finishedSays(r: ImportResult)}{#if r.finished?.lines || r.finished?.mothers}{@const f = r.finished}<p id="imp-finished">{f.ids.length === 1 ? 'One plant' : `${f.ids.length} plants`} already in when the import stopped now {f.ids.length === 1 ? 'has' : 'have'} what {f.ids.length === 1 ? 'it' : 'they'} lacked from the sheet: {[f.lines ? `${f.lines} dated line${f.lines === 1 ? '' : 's'}` : '', f.mothers ? `${f.mothers} mother plant${f.mothers === 1 ? '' : 's'}` : ''].filter(Boolean).join(' and ')}.</p>{/if}{/snippet}
      {#if result.dated}{#if result.dated.failed}<p class="bad">The sheet's last watering and repotting lines were not recorded: {result.dated.failed}.</p>{:else}<p id="imp-dated">The sheet's last watering and repotting: {result.dated.lines} dated line{result.dated.lines === 1 ? '' : 's'} on the plants.</p>{/if}{/if}
      {#if result.watered}{#if result.watered.failed}<p class="bad">The last watering was not recorded: {result.watered.failed}. The plants stand; record it from Today or My plants.</p>{:else}<p>Last watered on {lastWatered || 'the date given'}: recorded on {result.watered.lines} plant{result.watered.lines === 1 ? '' : 's'}.</p>{/if}{/if}
      {#if result.failed}
        {#if result.failed.line === null}<p class="bad">Stopped before any plant was added: {result.failed.error}.{result.placesMade ? ` ${result.placesMade === 1 ? 'One new space was' : `${result.placesMade} new spaces were`} made, and stay${result.placesMade === 1 ? 's' : ''}; a second try finds ${result.placesMade === 1 ? 'it' : 'them'} and makes no other.` : ''} Every line is still in the list below.</p>
        {:else}<p class="bad">Stopped at line {result.failed.line}: {result.failed.error}. The lines before it were added; the rest, line {result.failed.line} with them, are still in the list below.</p>{/if}
      {/if}
      {#if !result.failed && laterN && sheet}<p id="imp-next-pass">{laterN === 1 ? 'One more line' : `${laterN} more lines`} of {fileName} {laterN === 1 ? 'is' : 'are'} still to come: <button class="linkish" type="button" onclick={() => review()}>check the next {laterN > MAX_ROWS ? MAX_ROWS : laterN}</button>.</p>{/if}
      {#if undone}<p id="imp-undone">Undone{undone.plants ? `: ${plantsWord(undone.plants)} removed` : ''}{undone.places ? `${undone.plants ? ' and ' : ': '}${undone.places === 1 ? '1 space' : `${undone.places} spaces`}${undone.plants ? '' : ' removed'}` : ''}. {takenBackWords(undone)}{' '}{undone.plants ? 'Each is under No longer held, Removed, if you want one back. ' : ''}{#if undone.plants}<a href="/plants/gone#gone-removed">See what was removed</a>.{' '}{/if}{#if undone.kept.length || undone.changed}{keptWords(undone.kept, undone.changed)}{' '}{/if}{#if stayed}{stayed === 1 ? '1 plant' : `${stayed} plants`} worked on since the import {stayed === 1 ? 'stays' : 'stay'}.{' '}{/if}{#if undone.plants}The numbers given are not given again.{/if}</p>
      {:else}
      <p><a class="btn pri" href="/plants">{undone ? 'My plants' : 'See them on My plants'}</a> {#if result.added.length && !undone}<a class="btn" href="/labels?acc={result.added.map((a) => a.id).join(',')}">Labels for these</a>{/if} {#if undoable(covers?.mark) && !undone}<button class="btn" type="button" id="imp-undo" onclick={() => undoImport()} aria-disabled={undoing}>Undo this import</button>{/if}</p>
      {#if touched}{@const rest = undoN - touched.length}<p class="small notice" id="imp-undo-ask" tabindex="-1">{touchedWords((covers?.plants ?? []).filter((a) => touched?.includes(a.id)).map(accNo))} Undo would remove {touched.length === 1 ? 'it' : 'them'} too. {#if rest}<button class="btn small" type="button" id="imp-undo-keep" onclick={() => undoImport('keep')} aria-disabled={undoing}>Keep {touched.length === 1 ? 'it' : 'those'}, remove the other {rest}</button> {/if}<button class="btn small" type="button" id="imp-undo-all" onclick={() => undoImport('all')} aria-disabled={undoing}>Remove all {undoN}</button> <button class="linkish" type="button" onclick={() => (touched = null)}>Leave the import as it is</button></p>{/if}
      {#if undoN}<p class="small muted" id="imp-undo-what">{#if undoN > result.added.length}This sheet was added in parts, {undoN} plants in all, and Undo covers them all.{' '}{/if}Undo removes exactly the plants this import added and the spaces it made, if nothing else is in them. Plants worked on since are counted first, and can be kept.{#if covers?.mark.fills || covers?.mark.lines}{' '}What it filled or dated on plants you had goes too, where you have not changed it since.{/if} My plants offers it for a day.</p>
      {:else if undoable(covers?.mark)}<p class="small muted" id="imp-undo-what">Undo takes back what this import filled or dated on plants you had, where you have not changed it since{covers?.mark.places.length ? ', and the spaces it made, if nothing else is in them' : ''}. My plants offers it for a day.</p>{/if}
      {/if}
    </div>
  </div>
{/if}

<!-- Round 399: the plants a sheet put right, with its Undo, which My plants offers for a day too (round 401). -->
{#if updated || updateLeft.length || updateFailed}
  <div class="cult done" id="imp-updated">
    <div class="body">
      <h2 class="donehead" id="imp-updated-h" tabindex="-1">{updateBack ? 'The update is undone' : updateFailed ? (updated ? 'That was not done' : 'Nothing was updated') : updated ? 'Your plants are updated' : 'Nothing was updated'}</h2>
      {#if updateFailed}<p class="bad" role="alert" id="imp-update-failed">{updateFailed}. No plant was changed by this.</p>{/if}
      {#if updateBack}<p id="imp-update-undone">{undoneWords(updateBack)}</p>
      {:else if updated}
        <p><b>{plantsWord(updated.n)} updated</b> from the sheet.{updated.done.plants.length > updated.n ? ` With those updated before from this sheet, ${plantsWord(updated.done.plants.length)}.` : ''}</p>
        <p><button class="btn" type="button" id="imp-update-undo" onclick={undoUpdated} aria-disabled={updating}>Undo this update</button></p>
        <p class="small muted">Undo puts every value back as it was. A plant edited since is left as it is, and named. {updateKept ? 'Undo is on My plants too, for a day.' : 'Undo is here until you leave this page.'}</p>
      {/if}
      {#if updateLeft.length}<p id="imp-update-left">Left as {updateLeft.length === 1 ? 'it is' : 'they are'}: {updateLeft.map((x) => `${x.no}, ${x.why}`).join('; ')}.</p>{/if}
    </div>
  </div>
{/if}

<ToggleGroup label="Import from" options={[{ value: 'paste', label: 'Paste a list', id: 'imp-mode-paste' }, { value: 'csv', label: 'A spreadsheet (CSV)', id: 'imp-mode-csv' }]} bind:value={mode} onchange={() => reset()} />

{#if mode === 'paste'}
  <div class="cult form">
    <label class="full"><span class="lab">One plant per line</span>
      <textarea id="imp-text" rows="10" bind:value={text} spellcheck="false" {...NO_AUTOCORRECT} placeholder={'Monstera deliciosa\nHaworthia truncata; Lime Green\nGymnocalycium ragonesei; ; 2024-0031; club sale; two heads'}></textarea>
      <span class="hint">The name, then if you like: cultivar; number; where it came from; notes, each after a semicolon. Leave a part empty to skip it. Columns copied from a spreadsheet are read as a sheet, and you see what each was read as.</span>
    </label>
    <p class="hint full">The same for every line:</p>
    <div class="full"><span class="lab">Space</span><LocationPicker bind:value={placeId} id="imp-loc" label="Space" /></div>
    <label><span class="lab">Date acquired</span><input id="imp-date" type="date" bind:value={acquired} /><span class="hint">Blank: not recorded. A number's year is the year acquired, or the year added where that is not known.</span></label>
    <label><span class="lab">From</span><input id="imp-from" type="text" bind:value={source} placeholder="a nursery, a club sale, a friend" /></label>
    {#if pasteMsg}<p class="bad full" role="alert">{pasteMsg}</p>{/if}
    <div class="full acts"><button class="btn pri" type="button" id="imp-check" onclick={() => review()} aria-disabled={!text.trim() || checking || !collection.ready} aria-describedby={!collection.ready ? 'imp-check-why' : undefined}>{checking ? 'Checking names…' : 'Check names'}</button>{#if !collection.ready}<span class="small muted" id="imp-check-why">Waiting for your collection to open, so each line can be compared with the plants already here.</span>{/if}</div>
  </div>
{:else}
  <div class="cult form">
    <label class="full"><span class="lab">A spreadsheet saved as CSV</span><input id="imp-file" type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" onchange={onFile} /><span class="hint">In your spreadsheet: File, then Save as or Download, then CSV. A Cultifolio plants.csv reads back each plant's fields, but not its log, photographs, papers or batch links, nor its mix, watering interval, growing season and coldest night. A <a href="/backup">backup</a> keeps them all.</span></label>
    <details class="full" id="imp-csv-paste-box"><summary class="small">Or paste the sheet's text</summary>
      <textarea id="imp-csv-text" rows="6" bind:value={csvText} spellcheck="false" {...NO_AUTOCORRECT} placeholder={'number,species,location,acquired\n2024-0001,Copiapoa cinerea,Greenhouse › Bench 1,2024-05-01'}></textarea>
      <button class="btn small" type="button" id="imp-csv-read" onclick={readPastedSheet} disabled={!csvText.trim()}>Read it</button>
    </details>
    {#if sheetMsg}<p class="bad full" role="alert">{sheetMsg}</p>{/if}
    {#if sheet}
      {#if fromList}<p class="full small notice" id="imp-list-columns">Your list has columns, so it is read as a sheet.{fromList.placeId || fromList.acquired || fromList.source ? ' What you gave for every line (space, date, from) is used where a line gives none.' : ''}</p>{/if}
      <p class="full small" id="imp-sheet" tabindex="-1">{fileName}: {sheet.length - (header ? 1 : 0)} row{sheet.length - (header ? 1 : 0) === 1 ? '' : 's'}, {columns} column{columns === 1 ? '' : 's'}{readAs && readAs !== 'Windows-1252' ? `, read as ${readAs}` : ''}. <label class="inline"><input type="checkbox" id="imp-header" bind:checked={header} /> The first row is a header</label></p>
      {#if readAs === 'Windows-1252'}<p class="full small notice" id="imp-encoding">This file is not UTF-8, so it was read as Windows-1252, which Excel's plain CSV uses.{#if accented}{' '}Check its accents, as in “{accented}”; if they are wrong, save it again as CSV UTF-8.{/if}</p>{/if}
      {#if unmapped.extra.length || unmapped.own.length || unmapped.restated.length || ownCols.length}
        <div class="full unmapped" id="imp-unmapped">
          {#if unmapped.extra.length}
            <p class="small">Not matched to a field: <b>{unmapped.extra.map((c) => c.name).join(', ')}</b>.</p>
            <label class="check"><input type="checkbox" id="imp-extra" bind:checked={extraToNotes} /> Add {unmapped.extra.length === 1 ? 'it' : 'them'} to each plant's notes, as "{unmapped.extra[0].name}: …"</label>
            <!-- Round 207 (85.2): a column kept as a field of the grower's own, by its header, before the notes. -->
            {#if header && ownSlot != null}<p class="small" id="imp-make-own">Or keep a column as a field of your own, shown on the plant, searched and sorted: {#each unmapped.extra.filter((c) => !/^Column \d+$/.test(c.name)).slice(0, 5) as c (c.i)}<button class="linkish" type="button" onclick={() => makeOwn(c.name)}>Make “{c.name}” a field</button>{' '}{/each}</p>{/if}
            {#if !extraToNotes}<p class="small warn">{unmapped.extra.length === 1 ? 'This column is' : 'These columns are'} then left out of the import.</p>{/if}
          {/if}
          {#if ownCols.length}<p class="small" id="imp-own-fields">Read into your own fields: <b>{ownCols.map((c) => c.name).join(', ')}</b>.</p>{/if}
          {#if ownMsg}<p class="small bad" role="alert" id="imp-own-bad">{ownMsg}</p>{/if}
          {#if unmapped.own.length}<p class="small muted">{unmapped.own.join(' and ')}: the sheet's own links to its batches and records, which mean nothing in another collection, so not imported.</p>{/if}
          <!-- Round eighty-seven (t1): columns the plants sheet writes that restate others (the name's qualifier, the field number, the status, an item's accession). -->
          {#if unmapped.restated.length}<p class="small muted" id="imp-restated">{unmapped.restated.join(', ')}: {unmapped.restated.length === 1 ? 'restates' : 'restate'} what the name, the field number, the status or the number already hold, so not imported again.</p>{/if}
        </div>
      {/if}
      {#snippet mapRow(f: Field)}
          <div class="maprow"><label class="lab" for="map-{f}">{FIELD_LABEL[f]}{f === 'name' ? ' (needed)' : ''}</label>
            <select id="map-{f}" aria-describedby={mapping[f] !== undefined ? `map-eg-${f}` : undefined} value={mapping[f] === undefined ? '' : String(mapping[f])} onchange={(e) => setMap(f, (e.currentTarget as HTMLSelectElement).value)}>
              <option value="">Not in this sheet</option>
              {#each Array.from({ length: columns }, (_, i) => i) as i (i)}<option value={String(i)}>{colName(i)}</option>{/each}
            </select>
            <!-- The examples describe the select; inside its label they were read as its name (round sixty-one; the accessibility review, 11 and 14). -->
            <span class="eg mono" id="map-eg-{f}">{#each preview as row, j (j)}{#if mapping[f] !== undefined && row[mapping[f]!]?.trim()}<span>{row[mapping[f]!].trim().slice(0, 40)}</span>{/if}{/each}</span>
          </div>
      {/snippet}
      <div class="full fields" role="group" aria-label="Which column is which">
        {#each topFields as f (f)}{@render mapRow(f)}{/each}
      </div>
      <details class="full" id="imp-more-fields" bind:open={moreFields}><summary class="small">The {restFields.length} fields not found in this sheet</summary>
        <div class="fields">{#each restFields as f (f)}{@render mapRow(f)}{/each}</div>
      </details>
      {#if dq}
        <fieldset class="full dates" id="imp-dates">
          <legend class="small">{dq.n === 1 ? 'One date' : `${dq.n} dates`} in this sheet, like {ambWords?.text ?? dq.first}, {dq.twoWays ? `could be read day first or month first${amb.yearFirst.n ? ', or with the year first' : ''}` : 'could be written with its two-digit year first or last'}. How are they written?</legend>
          <p class="small" id="imp-dates-hint">{ambHint}</p>
          <label class="check"><input type="radio" name="imp-date-order" value="dmy" bind:group={dateOrder} /> Day first{ambWords ? ` (${ambWords.dmy})` : ''}</label>
          <label class="check"><input type="radio" name="imp-date-order" value="mdy" bind:group={dateOrder} /> Month first{ambWords ? ` (${ambWords.mdy})` : ''}</label>
          {#if amb.yearFirst.n}<label class="check"><input type="radio" name="imp-date-order" value="ymd" bind:group={dateOrder} id="imp-date-ymd" /> Year first, with two digits{ambWords?.ymd ? ` (${ambWords.ymd})` : ''}</label>{/if}
          <label class="check"><input type="radio" name="imp-date-order" value="leave" bind:group={dateOrder} /> Leave them: the text goes into the notes, and the plant is numbered for the year written</label>
        </fieldset>
      {/if}
      <div class="full acts"><button class="btn pri" type="button" id="imp-check" onclick={() => review()} aria-disabled={checking || (mapping.name === undefined && mapping.genus === undefined) || !collection.ready} aria-describedby={!collection.ready ? 'imp-check-why' : undefined}>{checking ? 'Checking names…' : 'Check names'}</button>{#if !collection.ready}<span class="small muted" id="imp-check-why">Waiting for your collection to open, so each line can be compared with the plants already here.</span>{/if}</div>
    {/if}
  </div>
{/if}

{#if (rows.length || doneN) && plan}
  <section id="imp-review" aria-labelledby="imp-review-h">
    <div class="secrule" data-kept={draftKept && !draftWriting}><h2 id="imp-review-h" tabindex="-1">Review</h2><div class="line"></div><span class="n">{plantsN} plant{plantsN === 1 ? '' : 's'}</span></div>
    <p class="small" id="imp-summary">
      {#if !live.length}{@const out = rows.length - waitN}{#if waitN}No new plants to add yet: {linesWord(waitN)} {waitN === 1 ? 'needs' : 'need'} your answer below{out ? `, and ${linesWord(out)} ${out === 1 ? 'is' : 'are'} left out, for the reasons below` : ''}.{:else}{fills.rows.length || newer.length || owedN ? 'No new plants to add' : 'Nothing new to add'}{rows.length ? `: ${rows.length === 1 ? 'its one line is' : `${rows.length} lines are`} left out, for the reasons below` : ''}.{/if}
      {:else}{#if waitN}{waitN === 1 ? 'One line needs' : `${waitN} lines need`} your answer below, and {waitN === 1 ? 'is' : 'are'} not counted here.{' '}{/if}{live.length} line{live.length === 1 ? '' : 's'}{rows.length - live.length - waitN ? ` (${rows.length - live.length - waitN} dropped)` : ''}, {plantsN} plant{plantsN === 1 ? '' : 's'}.
      Matched in the reference: {counts.found}{counts.keyless ? ` · filed as written, with no reference key (cf., aff., sp., or a rank below the species): ${counts.keyless}` : ''}{counts.older ? ` · an older name, the reference's name for it suggested: ${counts.older}` : ''}{counts.infra ? ` · a name below it is an older name, the reference's name suggested: ${counts.infra}` : ''}{counts.near ? ` · not under this name, a near spelling suggested: ${counts.near}` : ''}{counts.missing ? ` · not in the reference, added as typed: ${counts.missing}` : ''}{counts.hybrid ? ` · crosses, filed under the genus: ${counts.hybrid}` : ''}{counts.genus ? ` · cultivars with no species named, filed under the genus: ${counts.genus}` : ''}{counts.unchecked ? ` · not checked (the reference did not answer): ${counts.unchecked}` : ''}{counts.waiting ? ` · still checking: ${counts.waiting}` : ''}.{/if}
      {#if counts.unchecked && !checking}<button class="linkish" type="button" onclick={recheck}>Check again</button>{/if}
      <!-- One press for every line under an older name the reference holds under one species (round eighty-one; review-w 4: 24 lines of a 300-plant sheet, a press each). Each line keeps the sheet's name as received. -->
      {#if olderLines.length}<button class="linkish" type="button" id="imp-use-older" onclick={useOlderAll}>Use the reference's name on {olderLines.length === 1 ? 'the line' : `all ${olderLines.length} lines`} with an older name</button>{/if}
      {#if noName}{noName} {mode === 'paste' ? 'line' : 'row'}{noName === 1 ? '' : 's'} with no name {noName === 1 ? 'was' : 'were'} left out: <span id="imp-nameless">{nameless.slice(0, 6).map((x) => `line ${x.line} (${x.text})`).join('; ')}{nameless.length > 6 ? `; and line${nameless.length === 7 ? '' : 's'} ${nameless.slice(6, 60).map((x) => x.line).join(', ')}${nameless.length > 60 ? ', …' : ''}` : ''}</span>.{/if}
      {#if repeatedHeader}{repeatedHeader === 1 ? 'A row repeating the header was' : `${repeatedHeader} rows repeating the header were`} left out.{/if}
      {#if doneN}<span id="imp-done-lines">{doneSaid(doneN, typedN, !!removedHere.length)}{#if doneRows.length}{' '}A paste matches a plant by its line's words alone. <button class="linkish" type="button" id="imp-add-done" onclick={addDoneAgain}>{doneRows.length === 1 ? 'It is a new plant: add it' : `They are new plants: add all ${doneRows.length}`}</button>{/if}</span>{/if}
      {#if droppedBeforeN}<span id="imp-dropped-before">{droppedBeforeN === 1 ? 'One line you dropped' : `${droppedBeforeN} lines you dropped`} in an earlier pass of this sheet {droppedBeforeN === 1 ? 'stays' : 'stay'} dropped, and {droppedBeforeN === 1 ? 'is' : 'are'} left out.</span>{/if}
      {#if laterN}<span id="imp-later">{MAX_ROWS} lines are read at a time: add these, then press Check names again for the next {laterN === 1 ? 'line' : `${laterN} lines`} of this sheet.</span>{/if}
    </p>
    {#if removedHere.length}<p class="small notice" id="imp-removed">{removedHere.length === 1 ? 'One plant' : `${removedHere.length} plants`} in this sheet {removedHere.length === 1 ? 'was' : 'were'} removed here: {removedHere.slice(0, 6).map(accNo).join(', ')}{removedHere.length > 6 ? ', …' : ''}. {removedHere.length === 1 ? 'It stays' : 'They stay'} removed unless you want {removedHere.length === 1 ? 'it' : 'them'} back. <button class="linkish" type="button" id="imp-bring-back" onclick={bringBack} aria-disabled={bringing}>Bring {removedHere.length === 1 ? 'it' : `all ${removedHere.length}`} back</button></p>{/if}
    {#if broughtBack}<p class="small notice" id="imp-back" tabindex="-1">{broughtBack}</p>{/if}
    {#if again && (againRows.length || again.rest)}{@const n = againRows.length}{@const out = againRows.some((r) => r.drop)}<p class="small notice" id="imp-again">{#if n}{out ? `${n === 1 ? 'One line' : `${n} lines`} you left out before the import stopped ${n === 1 ? 'is' : 'are'} left out again` : `${n === 1 ? 'One line' : `${n} lines`} you had left out ${n === 1 ? 'is' : 'are'} taken in`}: {n === 1 ? 'line' : 'lines'} {againRows.slice(0, 12).map((r) => r.line).join(', ')}{n > 12 ? ', …' : ''}. <button class="linkish" type="button" id="imp-again-in" onclick={() => dropAll(againRows, !out)}>{out ? `Take ${n === 1 ? 'it' : 'them'} back in` : `Leave ${n === 1 ? 'it' : 'them'} out`}</button>{#if again.rest}{' '}Your other choices for this sheet are as you made them.{/if}{:else}Your choices for this sheet are as you made them before the import stopped.{/if}</p>{/if}
    {#if owedN}<p class="small notice" id="imp-owed">{owedN === 1 ? 'One plant' : `${owedN} plants`} already in {owedN === 1 ? 'lacks' : 'lack'} a watering, a repotting or a mother plant this sheet gives: the import stopped before it was written. {plantsN ? 'It is written as the plants are added' : 'Write it below'}.</p>{/if}
    {#if rereadMsg}<p class="small notice" id="imp-reread">{rereadMsg}</p>{/if}
    {#if alreadyRows.length}
      {@const said = update && offerUpdate ? alreadySaid(alreadyRows, update) : { words: [], rest: alreadyRows }}
      {@const n = said.rest.length}
      <p class="small notice" id="imp-already">{said.words.join(' ')}{said.words.length && n ? ' ' : ''}{#if n}{n === 1 ? 'One line looks' : `${n} lines look`} already imported: {n === 1 ? 'its number is' : 'their numbers are'} held here by a plant{said.rest.every((r) => !r.alreadyAs) ? ' of the same name' : ''}, so {n === 1 ? 'it is' : 'they are'} skipped unless you add {n === 1 ? 'it' : 'them'}.{/if} {#if alreadyRows.some((r) => r.drop)}<button class="linkish" type="button" id="imp-keep-already" onclick={() => dropAll(alreadyRows, false)}>Add {alreadyRows.length === 1 ? 'it anyway, under a new number' : 'them anyway, under new numbers'}</button>{/if}</p>
    {/if}
    {#if leftRows.length}{@const n = leftRows.length}{@const out = leftRows.some((r) => r.drop)}{@const days = [...new Set(leftRows.map((r) => r.leftOn))]}<p class="small notice" id="imp-left">{out ? `You left ${n === 1 ? 'this line' : `these ${n} lines`} out on ${days.length === 1 ? days[0] : 'an earlier day'}, so ${n === 1 ? 'it is' : 'they are'} left out again` : `${n === 1 ? 'The line' : `The ${n} lines`} you had left out ${n === 1 ? 'is' : 'are'} taken in`}: {leftRows.slice(0, 12).map((r) => `line ${r.line}, ${r.name}${days.length > 1 ? ` (${r.leftOn})` : ''}`).join('; ')}{n > 12 ? '; …' : ''}. <button class="linkish" type="button" id="imp-left-in" onclick={() => dropAll(leftRows, !out)}>{out ? `Take ${n === 1 ? 'it' : 'them'} in` : `Leave ${n === 1 ? 'it' : 'them'} out`}</button></p>{/if}
    {#if changedRows.length}<p class="small notice" id="imp-changed">{changedRows.length === 1 ? 'One line looks' : `${changedRows.length} lines look`} already imported, changed since: {changedRows.slice(0, 6).map((r) => `line ${r.line}${r.changedFrom ? ` (${r.changedFrom} here)` : ''}`).join(', ')}{changedRows.length > 6 ? ', …' : ''}. The name, the date and the source match, but this sheet no longer has the line that plant came from. {changedRows.length === 1 ? 'It is' : 'They are'} left out unless you add {changedRows.length === 1 ? 'it' : 'them'}; correct a plant on its own page. <button class="linkish" type="button" id="imp-add-changed" onclick={() => dropAll(changedRows, !changedRows.some((r) => r.drop))}>{changedRows.some((r) => r.drop) ? `Add ${changedRows.length === 1 ? 'it as a new plant' : 'them as new plants'}` : `Leave ${changedRows.length === 1 ? 'it' : 'them'} out`}</button></p>{/if}
    {#if maybeRows.length}<p class="small notice" id="imp-maybe">{#if waitN}{waitN === 1 ? 'One line has' : `${waitN} lines have`} {nameSays} of a plant you have, and the date and source do not settle whether it is the same one: {maybeRows.filter(undecided).slice(0, 6).map((r) => `line ${r.line}${r.changedFrom ? ` (${r.changedFrom} here)` : ''}`).join(', ')}{waitN > 6 ? ', …' : ''}. {waitN === 1 ? 'The two are side by side below: say whether it is that plant or another. It is' : 'Each is beside that plant below: say whether it is that plant or another. They are'} not added until you do.{:else}{maybeRows.length === 1 ? 'The line' : `The ${maybeRows.length} lines`} with {nameSays} of a plant you have {maybeRows.length === 1 ? 'is' : 'are'} answered: {(['new', 'same'] as const).map((k) => ({ n: maybeRows.filter((r) => r.decided === k).length, w: k === 'new' ? 'another plant' : 'the same plant' })).filter((x) => x.n).map((x) => (maybeRows.length === 1 ? x.w : `${x.n} as ${x.w}`)).join(', ')}. You can change {maybeRows.length === 1 ? 'the answer' : 'an answer'} below.{/if}{#if maybeRows.length > 1}{' '}<button class="linkish" type="button" id="imp-all-new" onclick={() => say(maybeRows, 'new')}>{maybeRows.length === 2 ? 'Both' : `All ${maybeRows.length}`} are other plants</button>{' · '}<button class="linkish" type="button" id="imp-all-same" onclick={() => say(maybeRows, 'same')}>{maybeRows.length === 2 ? 'Both' : `All ${maybeRows.length}`} are the same plants</button>{/if}</p>{/if}
    {#if sameRows.length}<p class="small notice" id="imp-same">{sameRows.length === 1 ? 'One line is' : `${sameRows.length} lines are`} the same as an earlier line in every column: {sameRows.slice(0, 6).map((r) => `line ${r.line} as line ${r.sameAs}`).join(', ')}{sameRows.length > 6 ? ', …' : ''}. Each is a plant of its own unless you drop it. <button class="linkish" type="button" id="imp-drop-same" onclick={() => dropAll(sameRows, sameRows.some((r) => !r.drop))}>{sameRows.some((r) => !r.drop) ? 'Drop' : 'Keep'} {sameRows.length === 1 ? 'it' : 'them'}</button></p>{/if}
    {#if hereRenumbered.length}<p class="small" id="imp-renumbered">{hereRenumbered.length === 1 ? 'One number given is' : `${hereRenumbered.length} numbers given are`} already used here: {hereRenumbered.length === 1 ? 'that plant gets' : 'those plants get'} the next free number ({hereRenumbered.slice(0, 6).map((x) => `${x.given} → ${x.got}`).join(', ')}{hereRenumbered.length > 6 ? ', …' : ''}).</p>{/if}
    {#if inFileRenumbered.length}<p class="small" id="imp-dupes">{inFileRenumbered.length === 1 ? 'One number is' : `${inFileRenumbered.length} numbers are`} given twice in this sheet: the first line keeps it, and the later one gets the next free number ({inFileRenumbered.slice(0, 6).map((x) => `line ${x.line}, as on line ${x.inFile}: ${x.given} → ${x.got}`).join('; ')}{inFileRenumbered.length > 6 ? '; …' : ''}).</p>{/if}
    <!-- Which numbering a renumbered line follows (round sixty-three; the round-sixty grower review, 10), from the number it
         truly carried on from, and a line's further plants with it (the fix pass, R2 3 to 6). -->
    {#if plan && ((plan.renumbered.length && (plan.onFrom || plan.mixed || plan.own)) || (plan.extrasOn && plan.onFrom))}<p class="small" id="imp-numbered-on">{plan.onFrom ? `${plan.renumbered.length && plan.extrasOn ? 'Renumbered lines, and the further plants of a line of several,' : plan.renumbered.length ? 'Renumbered lines' : 'The further plants of a line of several'} carry on your sheet's own numbering, from ${plan.onFromHere ? `the highest number of that kind here, ${plan.onFrom}` : `its highest number, ${plan.onFrom}`}.` : plan.own ? 'Renumbered lines take this collection\'s next number by its own rule, since your sheet is numbered as this collection numbers.' : 'Renumbered lines take this collection\'s next number, since the numbers in your sheet do not all follow one pattern (the same letters before the digits, and either as many digits or none padded with a leading 0).'}</p>{/if}
    {#if loose.paths && rows.length}<label class="small makeplaces"><input type="checkbox" id="imp-paths" checked={pathsOn} onchange={(e) => (pathsAnswer = (e.currentTarget as HTMLInputElement).checked)} /> Read &gt; and / as a path, as in {loose.example} ({loose.paths === 1 ? 'one space' : `${loose.paths} spaces`} in this sheet); unticked, each is one space by that whole name</label>{/if}
    {#if toMake.length}
      <label class="small makeplaces"><input type="checkbox" id="imp-make-places" bind:checked={makePlaces} /> Make {toMake.length === 1 ? 'this space' : `these ${toMake.length} spaces`}, which {toMake.length === 1 ? 'is' : 'are'} not here yet: {toMake.map((p) => p.join(' › ')).join(', ')}</label>
      {#if makePlaces && toMake.length > 1}<ul class="mkplaces" id="imp-places" aria-label="Spaces to make">{#each toMake as p (p.join('\0'))}<li><label class="small check"><input type="checkbox" class="imp-place" checked={!skipPlaces.has(placeKey(p))} onchange={(e) => tickPlace(p, (e.currentTarget as HTMLInputElement).checked)} /> {p.join(' › ')}</label></li>{/each}</ul>{/if}
      <p class="small muted" id="imp-places-why">A space not made is kept in each of its plants' notes, as "Space in the sheet: …".</p>
    {/if}
    <!-- Round 430: the plants already here that this import would write on, each named, and each kind its own choice. -->
    {#snippet who(id: string, list: Array<{ no: string; name: string; what: string }>)}
      {#snippet each1()}{#each list as x, i (i)}<li><b class="mono" class:whole={x.no.length < 25}>{x.no}</b> <i>{x.name}</i>: {x.what}</li>{/each}{/snippet}
      {#if list.length > 5}<details class="updfold" {id}><summary>Which {list.length}</summary><ul class="upd">{@render each1()}</ul></details>{:else}<ul class="upd" {id}>{@render each1()}</ul>{/if}
    {/snippet}
    {#if fills.rows.length}{@const n = fills.who.length}<div class="small notice fillbox" id="imp-fill">
      <label class="check"><input type="checkbox" id="imp-fill-on" bind:checked={fillOn} /> <span>{fillSays(fills.who.map((x) => x.no), fills.each as never)}</span></label>
      {@render who('imp-fill-who', fills.who)}
      <p>{fillOn ? 'Nothing a plant holds is changed, and Undo takes back what is filled.' : `Left as ${n === 1 ? 'it is' : 'they are'}.`}</p>
    </div>{/if}
    {#if newer.length || update?.corrected.length}<div class="small notice fillbox" id="imp-newer">
      {#if newer.length}<p>The sheet gives {laterWords(newer)}.</p>
        <label class="check"><input type="checkbox" id="imp-newer-on" bind:checked={newerOn} /> <span>Record {newer.reduce((k, p) => k + p.lines.length, 0) === 1 ? 'it' : 'them'} as given in the sheet</span></label>
        {@render who('imp-newer-who', newer.map((p) => ({ no: p.no, name: p.name, what: newerWhat(p) })))}{/if}
      {#if update?.corrected.length}{@const c = update.corrected}<p id="imp-corrected">Not offered for {#each c.slice(0, 12) as x, i (i)}{i ? ', ' : ''}<span class:whole={x.length < 25}>{x}</span>{/each}{c.length > 12 ? ` and ${c.length - 12} more` : ''}: you changed the day an earlier sheet gave.</p>{/if}
    </div>{/if}
    {#if update && offerUpdate}
      {#snippet fold(id: string, n: number, label: string, items: import('svelte').Snippet)}
        {#if n > 5}<details class="updfold" {id}><summary class="small">{label}</summary><ul class="upd small">{@render items()}</ul></details>
        {:else}<p class="small updlab" id="{id}-h">{label}</p><ul class="upd small" {id} aria-labelledby="{id}-h">{@render items()}</ul>{/if}
      {/snippet}
      {#snippet changes()}{#each update.changed as u (u.id)}<li><b class="mono">{u.no}</b> <i>{u.name}</i>{u.line ? `, line ${u.line}` : `, of the same accession as ${u.via}`}
        <ul>{#each u.changes as c (c.field)}<li>{c.label}: <span class="val">{c.from}</span> <span aria-hidden="true">→</span> <span class="sr">changes to</span> <span class="val">{c.to}</span></li>{/each}{#each u.notes as x (x)}<li class="warn">{x[0].toUpperCase() + x.slice(1)}.</li>{/each}</ul></li>{/each}{/snippet}
      {#snippet values(c: Choice)}{#each c.changes as x, i (x.field)}{i ? '; ' : ''}{x.label}, here <span class="val">{x.from}</span>{#if x.to !== 'blank'}, in the sheet <span class="val">{x.to}</span>{/if}{/each}{/snippet}
      {#snippet choices(id: string, list: typeof update.kept, label: string, why: string, all: string)}
        {@const groups = grouped(list)}
        <div class="updpick" role="group" aria-labelledby="{id}-h">
          <p class="small updlab" id="{id}-h">{label}</p>
          <p class="small muted">{why}</p>
          {#if groups.length > 1}<label class="small check"><input type="checkbox" id="{id}-all" checked={list.every((c) => take.has(c.key))} indeterminate={partly(list)} onchange={(e) => tick1(list.map((c) => c.key), e.currentTarget)} /> {all}</label>{/if}
          {#snippet one(c: Choice, vals: boolean)}<label class="check"><input type="checkbox" checked={take.has(c.key)} onchange={(e) => tick1([c.key], e.currentTarget)} /> <span><b class="mono">{c.no}</b> <i>{c.name}</i>{#if vals}: {@render values(c)}{/if}</span></label>{/snippet}
          {#snippet picks()}{#each groups as g (g[0].key)}<li>{#if g.length === 1}{@render one(g[0], true)}{:else}
            <!-- The same field and the same two values on many plants are one line and one tick (round 410): 119 plants moved to one bench were 119 lines. -->
            <label class="check"><input type="checkbox" checked={g.every((c) => take.has(c.key))} indeterminate={partly(g)} onchange={(e) => tick1(g.map((c) => c.key), e.currentTarget)} /> <span><b>{plantsWord(g.length)}</b>: {@render values(g[0])}</span></label>
            <details class="updfold"><summary class="small">Which {g.length}, one by one</summary><ul>{#each g as c (c.key)}<li>{@render one(c, false)}</li>{/each}</ul></details>{/if}</li>{/each}{/snippet}
          {#if groups.length > 5}<details class="updfold" {id}><summary class="small">{list.length} of them, one by one</summary><ul class="upd small">{@render picks()}</ul></details>
          {:else}<ul class="upd small" {id}>{@render picks()}</ul>{/if}
        </div>
      {/snippet}
      {#snippet leaves()}{#each update.left as x (x.lines[0])}<li>{x.lines.length === 1 ? 'Line' : 'Lines'} {x.lines.join(', ')} ({x.no}): {x.why}.</li>{/each}{/snippet}
      <section class="updbox" id="imp-update" aria-labelledby="imp-update-h">
        <h3 id="imp-update-h">Plants you already have</h3>
        {#if update.changed.length || update.same}<p class="small" id="imp-update-sum">{update.changed.length ? `${plantsWord(update.changed.length)} you have ${update.changed.length === 1 ? 'differs' : 'differ'} from this sheet, matched by your collection number. Nothing changes on ${update.changed.length === 1 ? 'it' : 'them'} until you press Update.${plantsN ? ` The ${plantsN === 1 ? 'new plant below is' : 'new plants below are'} added separately.` : ''}` : ''}{update.same ? `${update.changed.length ? ' ' : ''}${plantsWord(update.same)} ${update.same === 1 ? 'is' : 'are'} already the same.` : ''}</p>{/if}
        <!-- Round 423: where the sheet changes nothing until a box is ticked, the choices come first. The first tick put the list
             and its button in over them, and on a phone the next box went off the screen. -->
        {#if update.first}{@render what()}{@render picks2()}{:else}{@render picks2()}{@render what()}{/if}
        {#snippet what()}
        {#if update.changed.length}
          {@render fold('imp-update-list', update.changed.length, `What changes on ${update.changed.length === 1 ? 'the plant' : `the ${update.changed.length} plants`}`, changes)}
          <p class="small muted" id="imp-update-rule">A blank cell clears nothing you have not ticked. The number, name, status, log, photographs and papers of a plant are not changed.{update.makes.length ? ` New ${update.makes.length === 1 ? 'space' : 'spaces'} made for them: ${update.makes.map((p) => p.join(' › ')).join(', ')}.` : ''}</p>
        {/if}
        <!-- Round 413 (Design's reply 24): what the grower changed here since is said right over the button, whichever way it goes, so
             a tick below changes the words and moves nothing. The ticks start unticked: the newer fact is the grower's. -->
        {#if update.changed.length && update.kept.length}{@const over = takenOf(update.kept)}{@const all = update.kept.length}<p class="small" id="imp-update-over">{#if over}<b>{over === all ? '' : `${over} of the `}{all === 1 ? 'The one value' : `${over === all ? 'All ' : ''}${all} values`} you changed here since the import will be replaced by the sheet’s.</b> Choose {update.first ? 'below' : 'above'}.{:else}{all === 1 ? 'The one value' : `The ${all} values`} you changed here since the import {all === 1 ? 'stays as it is' : 'stay as they are'}. Choose {update.first ? 'below' : 'above'} to take the sheet’s.{/if}</p>{/if}
        {#if update.changed.length}<button class="btn" class:pri={!plantsN && !fillN && !newerN && !owedN} type="button" id="imp-update-go" onclick={updatePlants} aria-disabled={updating || !!adding || checking}>{updating ? 'Updating…' : `Update ${plantsWord(update.changed.length)}`}</button>{/if}
        {/snippet}
        {#snippet picks2()}
        <!-- What the grower may choose, after what the sheet changes and its button (round 410): the lists stood before both. -->
        {#if update.kept.length}{@render choices('imp-update-kept', update.kept, takenOf(update.kept) ? `Changed here since the import: ${update.kept.length - takenOf(update.kept)} kept, ${takenOf(update.kept)} replaced by the sheet’s` : `Changed here since the import, so kept: ${update.kept.length}`, 'What you do not tick stays as it is here. Tick one to take the sheet’s value instead.', 'Take the sheet’s value for all of them')}{/if}
        {#if update.blanks.length}{@render choices('imp-update-blank', update.blanks, `Filled here, blank in your sheet: ${takenOf(update.blanks) ? `${update.blanks.length - takenOf(update.blanks)} kept, ${takenOf(update.blanks)} cleared` : update.blanks.length}`, 'An import before 24 December 2026 could copy these from another line of its sheet. Tick what is not that plant’s, to clear it.', 'Clear all of them')}{/if}
        {/snippet}
        {#if update.left.length && !checking}{@render fold('imp-update-not', update.left.length, `Not updated: ${update.left.length === 1 ? '1 number' : `${update.left.length} numbers`}`, leaves)}{/if}
      </section>
    {/if}
    {#if backupFirst}<p class="small notice" id="imp-backup-first">This device holds {collection.accessions.length} plants and {backupReminder.since?.last ? 'no backup from the last week' : 'no backup'}. <a href="/backup">Back up first</a>, so you can go back to the collection as it is. The import can also be undone from its done page, and from My plants for a day.</p>{/if}
    {#if colCounts.length}
      <details id="imp-columns"><summary class="small">{colCounts.length} column{colCounts.length === 1 ? '' : 's'} read{blankCols ? `, ${blankCols} with blanks` : ', no blanks'}</summary>
        <ul class="cols small">{#each colCounts as c, j (j)}<li><b>{c.name}</b>{c.to ? ` (${c.to})` : ''}: {c.filled} filled, {c.blank} blank</li>{/each}</ul>
      </details>
    {/if}
    <div class="reviewopts">
      <label class="check"><input type="checkbox" id="imp-only-needs" bind:checked={onlyNeeds} /> Show only lines that need me ({needN})</label>
      {#if plantsN}<label class="watered"><span class="lab">Last watered, for every plant (if you know)</span><input id="imp-watered" type="date" bind:value={lastWatered} max={localDate()} oninput={() => (waterMsg = '')} aria-invalid={!!waterMsg} aria-describedby={waterMsg ? 'imp-watered-bad' : undefined} />{#if waterMsg}<span class="bad small" id="imp-watered-bad">{waterMsg}</span>{/if}</label>{/if}
    </div>
    <ol class="rv">
      {#each shown as r (r.key)}
        {@const c = statusOf(r)}
        {@const nos = plan.byRow.get(r.key)?.numbers ?? []}
        {@const qual = qualifierOf(r)}
        {@const v = nameVerdict(c, r.name)}
        <li class:dropped={r.drop && !undecided(r)} class="rvrow" data-line={r.line} data-key={r.key}>
          <span class="ln mono">{r.line}</span>
          <span class="main">
            <input class="nm" type="text" value={r.name} aria-label="Name on line {r.line}" disabled={r.drop} onchange={(e) => rename(r, (e.currentTarget as HTMLInputElement).value)} />
            <span class="facts small">
              {#if r.drop}<span class="muted">{r.nameOnly ? (r.decided ? `the same plant${r.changedFrom ? ` as ${r.changedFrom}` : ''}: left out` : 'not added until you answer') : r.already ? (differs.has(r.line) ? 'a plant you have: what differs is above' : 'already imported: skipped') : r.changed ? `already imported, changed: left out${r.changedFrom ? ` (${r.changedFrom} here)` : ''}` : r.leftOn ? `you left this line out on ${r.leftOn}` : 'dropped'}</span>{:else}
                {#if nos.length}<span class="mono">{nos.length > 1 ? `${nos[0]} …${nos.length}` : nos[0]}{#if r.number && !r.numberUsed && !plan.byRow.get(r.key)?.kept}{' '}<span class="warn">({r.number.trim()} is taken: next free number)</span>{/if}</span>{/if}
                {#if r.cultivar}<span>‘{r.cultivar}’</span>{/if}
                {#if r.fieldNumber}<span class="fnchip">{r.fieldNumber}</span>{/if}
                {#if r.qty > 1}<span>× {r.qty}</span>{/if}
                {#if placeWords(r)}<span class="muted">{placeWords(r)}</span>{/if}
                {#if r.acquired && mode === 'csv'}<span class="muted">{r.acquired}</span>{/if}
                {#if r.source && (mode === 'csv' || r.source !== source.trim())}<span class="muted">from {r.source}</span>{/if}
                {#if r.price}<span class="muted">{r.price}</span>{/if}
                {#if r.pot}<span class="muted">pot {r.pot}</span>{/if}
                {#if r.ident?.collector}<span class="muted">collected by {r.ident.collector}</span>{/if}
                {#if r.notes}<span class="muted note" title={r.notes}>{r.notes.length > 60 ? `${r.notes.slice(0, 60)}…` : r.notes}</span>{/if}
                {#if r.already}<span class="warn">looks already imported: its number is held here by {r.alreadyAs ?? 'a plant of the same name'}</span>{/if}
                {#if r.changed}<span class="warn">looks already imported, changed: {r.changedFrom ?? 'a plant here'} {r.via ? `came under this name, and is ${r.hereName} here` : 'has the same name'}</span>{/if}
                {#if r.sameAs}<span class="warn">the same as line {r.sameAs} in every column</span>{/if}
                {#if parentsForNotes(r)}<span class="warn">parents kept in the notes: a plant not marked as a hybrid has no field for them</span>{/if}
                {#if r.partDone}<span class="warn">{r.partDone === 1 ? 'one plant' : `${r.partDone} plants`} of this line {r.partDone === 1 ? 'is' : 'are'} here already, from an import cut off partway: {r.qty === 1 ? 'the other is' : `the other ${r.qty} are`} added</span>{/if}
                {#if !c}<span class="muted">checking…</span>
                {:else if c.s === 'found' && v === 'keyless'}<span class="ok">filed as written, with no reference key{qual === 'sp.' || qual === 'spp.' ? '' : `; the reference has ${c.refName}`}</span>
                {:else if c.s === 'found'}<span class="ok">matched{c.refName.toLowerCase() !== checkKey(r.name).toLowerCase() ? ` as ${c.refName}` : ''}</span>
                {:else if c.s === 'near'}{@const same = sameName(r)}<span class="warn">{qual ? 'filed as written, with no reference key; ' : ''}{#if c.why === 'older name' && c.gbif}GBIF's name for <SpeciesName name={c.suggestion} />, which heads its page here.{:else if c.why === 'older name'}an older name: the reference has this species as <SpeciesName name={c.suggestion} />.{:else if c.why === 'infra' && c.via}not under this name, but a name below it, <SpeciesName name={c.via} />, is an older name of <SpeciesName name={c.suggestion} />.{:else}not under this name; did you mean <SpeciesName name={c.suggestion} />?{/if} <button class="linkish use" type="button" aria-label="Use {c.suggestion} on line {r.line}" onclick={() => useSuggestion(r, c.suggestion)}>Use it</button>{#if same.length > 1}{' · '}<button class="linkish useall" type="button" aria-label="Use {c.suggestion} on all {same.length} lines of {checkKey(r.name)}" onclick={() => useOn(same, c.suggestion)}>on all {same.length} lines of this name</button>{/if}</span>
                {:else if qual}<span class="muted">filed as written, with no reference key</span>
                {:else if c.s === 'missing'}<span class="warn">not in the reference; added as typed</span>
                {:else if c.s === 'hybrid'}<span class="muted">a cross, filed under its genus</span>
                {:else if c.s === 'genus'}<span class="muted">a cultivar, species not stated: filed under its genus</span>
                {:else}<span class="warn">not checked: the reference did not answer</span>{/if}
                {#each r.problems as p}<span class="warn">{p}</span>{/each}
              {/if}
            </span>
            {#if r.nameOnly}
              <span class="cmp small" id="maybe-{r.line}">
                <span class="warn">{sharedSays(r)}</span>
                <span class="cmpt" role="table" aria-label="Line {r.line} beside {r.changedFrom ?? 'the plant here'}">
                  <span role="row"><span role="columnheader"><span class="sr">What</span></span><span role="columnheader">Here</span><span role="columnheader">{mode === 'paste' ? 'In your list' : 'In the sheet'}</span></span>
                  {#each besides(r) as x (x.k)}<span role="row"><span role="rowheader">{x.k}</span><span role="cell">{x.here}</span><span role="cell">{x.line}</span></span>{/each}
                </span>
                <span class="cmpgo" role="group" aria-label="Line {r.line} is"><button class="btn small" type="button" aria-pressed={r.decided === 'new'} onclick={() => say([r], 'new')}>Another plant</button><button class="btn small" type="button" aria-pressed={r.decided === 'same'} onclick={() => say([r], 'same')}>Same plant</button></span>
                <span class="faint cmpsay">Another plant: added as a new plant with its own number. Same plant: nothing is added, the plant you have is not changed, and this sheet does not ask again.</span>
              </span>
            {/if}
          </span>
          {#if !r.nameOnly}<button class="btn small" type="button" onclick={() => drop(r, !r.drop)} aria-label="{r.drop ? 'Keep' : 'Drop'} line {r.line}">{r.drop ? 'Keep' : 'Drop'}</button>{/if}
        </li>
      {:else}
        <li class="rvrow none">{rows.length ? 'No line needs you: every name matched and every value was read.' : fills.rows.length || newer.length || owedN || (update && offerUpdate && (update.changed.length || update.kept.length || update.blanks.length)) ? `No new plant in this sheet: every line is a plant you have${removedHere.length ? ', or one removed here' : ''}. What the sheet can still give them is above.` : `Nothing is left to add: every line of this sheet is here already${removedHere.length ? ', or was removed here' : ''}.`}</li>
      {/each}
    </ol>
    {#if adding || plantsN || fillN || owedN || newerN}<div class="addbar">
      <button class="btn pri" type="button" id="imp-add" onclick={add} aria-disabled={!!adding || (!plantsN && !fillN && !owedN && !newerN) || checking}>{adding ? (adding.total ? `Adding ${adding.done} of ${adding.total} plants…` : 'Writing…') : addSays}</button>
      <span class="small muted">{#if plantsN}Each {fillN || newerN ? 'new plant ' : ''}gets the number shown{[...plan.byRow.values()].some((x) => x.kept) ? ': its own from the sheet when free, else the next free one' : ''}.{/if}{adding ? ' Keep this page open until it is done.' : ''}{#if collection.ready && !collection.accessions.length && !sync.configured && !adding}{' '}<span id="imp-keep-local">{KEEP_SHORT} A browser can lose what it holds, so <a href="/backup">back up</a> after.</span>{/if}</span>
    </div>{/if}
  </section>
{/if}

<svelte:window onbeforeunload={guardUnload} />

<style>
  .form { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px 16px; padding: 14px 16px; margin-top: 10px; }
  .form .full { grid-column: 1 / -1; }
  .form label { display: grid; gap: 4px; align-content: start; }
  .lab { font-size: var(--fs-sm); font-weight: 600; color: var(--ink2); }
  .hint { font-size: var(--fs-sm); color: var(--ink3); margin: 0; }
  textarea { width: 100%; box-sizing: border-box; font-family: var(--mono); font-size: var(--fs-md); line-height: 1.5; padding: 8px 10px; border: 1px solid var(--field-edge); border-radius: var(--r); background: var(--card); color: var(--ink); }
  .acts { display: flex; gap: 8px; }
  .acts .btn, .addbar .btn { min-height: var(--tap); }
  .inline { display: inline-flex !important; align-items: center; gap: 6px; margin-left: 8px; min-height: var(--tap); } /* a thumb's tap (round sixty-one; the accessibility review, 18) */
  /* Not `map`, the name it had: that is the range map's class, whose sea colour and 3:2 shape the matcher took on (round 393). */
  .fields { display: grid; gap: 6px; }
  .maprow { grid-template-columns: 9rem minmax(0, 12rem) minmax(0, 1fr); align-items: center; display: grid; gap: 4px 8px; }
  .maprow select { min-height: var(--tap); }
  /* --ink2: --ink3 at 12 px was 4.05:1 on the card (round sixty-one; the accessibility review, 12). */
  .eg { display: flex; gap: 8px; overflow: hidden; white-space: nowrap; font-size: var(--fs-sm); color: var(--ink2); }
  .eg span + span::before { content: '· '; } /* round 405: three samples ran together as one */
  .eg span { overflow: hidden; text-overflow: ellipsis; max-width: 12rem; }
  .cols { list-style: none; margin: 4px 0; padding: 0; columns: 16rem; }
  #imp-sheet:focus, #imp-undo-ask:focus { outline: none; }
  .rv { list-style: none; margin: 8px 0 0; padding: 0; background: var(--card); border-radius: var(--r); box-shadow: var(--sh); }
  .rvrow { display: grid; grid-template-columns: 2.5rem minmax(0, 1fr) auto; gap: 8px; align-items: center; padding: 6px 10px; }
  .rvrow + .rvrow { border-top: 1px solid var(--rule); }
  .rvrow.dropped { opacity: 0.55; }
  /* Round 436: a line of the same name as a plant here, beside it. */
  .cmp { display: grid; gap: 6px; padding: 4px 0; }
  .cmpt { display: table; width: 100%; max-width: 40rem; table-layout: fixed; border-collapse: collapse; }
  .cmpt > [role='row'] { display: table-row; }
  .cmpt > [role='row'] > * { display: table-cell; padding: 3px 8px 3px 0; vertical-align: top; overflow-wrap: anywhere; border-top: 1px solid var(--rule); }
  .cmpt > [role='row'] > :first-child { width: 6.5rem; color: var(--ink2); }
  .cmpt [role='columnheader'] { font-weight: 600; border-top: 0; }
  .cmpgo { display: flex; flex-wrap: wrap; gap: 8px; }
  .cmpsay { display: block; margin-top: 6px; }
  .cmpgo .btn { min-height: var(--tap); }
  .cmpgo .btn[aria-pressed='true'] { background: var(--ink); color: var(--bg); }
  .rvrow .ln { color: var(--ink3); font-size: var(--fs-sm); text-align: right; }
  .rvrow .main { display: grid; gap: 2px; min-width: 0; }
  .rvrow .nm { width: 100%; box-sizing: border-box; min-height: var(--tap); font-style: italic; }
  .rvrow.none { display: block; padding: 12px; color: var(--ink3); font-style: italic; }
  .facts { display: flex; flex-wrap: wrap; gap: 2px 10px; }
  .ok { color: var(--accent); }
  .warn { color: var(--warm-ink, var(--ink2)); }
  .bad { color: var(--bad); }
  .muted { color: var(--ink3); }
  .small { font-size: var(--fs-md); }
  .makeplaces { display: flex; gap: 8px; align-items: flex-start; margin: 6px 0; }
  /* Round 181 (75.14, 5): "Use it" was 35 by 24 px; a finger's height now, the line unchanged. */
  .linkish.use, .linkish.useall { display: inline-flex; align-items: center; min-height: var(--tap, 44px); padding: 0 4px; }
  .mkplaces { list-style: none; margin: 0 0 4px 28px; padding: 0; }
  .addbar { position: sticky; bottom: calc(env(safe-area-inset-bottom, 0px) + 72px); display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 10px; padding: 10px 12px; background: var(--card); border: 1px solid var(--rule); border-radius: var(--r); box-shadow: var(--sh); }
  .done .body { white-space: normal; font-family: var(--ui); font-size: var(--fs-md); }
  .done p { margin: 0 0 8px; }
  .check { display: flex !important; grid-template-columns: none; align-items: center; gap: 8px; min-height: var(--tap); font-size: var(--fs-md); }
  .unmapped p, .dates legend, .dates p { margin: 0 0 4px; }
  .dates { border: 1px solid var(--rule); border-radius: var(--r); padding: 8px 12px; margin: 0; }
  .updbox { margin: 10px 0; padding: 12px; background: var(--card); border-radius: var(--r); box-shadow: var(--sh); }
  .updbox h3 { font-size: var(--fs-base); margin: 0 0 6px; }
  .updbox p { margin: 0 0 6px; }
  .updbox .btn { min-height: var(--tap); margin-top: 4px; }
  .whole { white-space: nowrap; } /* round 430: a plant's number is never cut at its hyphen */
  .fillbox p, .fillbox .upd { margin: 0 0 4px; }
  .fillbox .check { align-items: flex-start; padding: 8px 0; }
  .updlab { font-weight: 600; }
  .updpick { margin: 14px 0 8px; }
  .updpick .check { display: flex; gap: 8px; align-items: flex-start; min-height: var(--tap); padding: 8px 0; }
  .upd { list-style: none; margin: 0 0 8px; padding: 0; overflow-wrap: anywhere; }
  .upd > li { padding: 4px 0; }
  .upd ul { list-style: none; margin: 2px 0 0; padding: 0 0 0 12px; }
  .upd .val { white-space: pre-line; }
  .updfold > summary { display: list-item; min-height: var(--tap); line-height: var(--tap); }
  .reviewopts { display: flex; flex-wrap: wrap; align-items: end; gap: 8px 20px; margin: 8px 0; }
  .watered { display: grid; gap: 4px; }
  .watered input { min-height: var(--tap); }
  .donehead { font-size: var(--fs-base); margin: 0 0 8px; }
  .donehead:focus { outline: none; }
  #imp-review-h:focus { outline: none; }
  [aria-disabled='true'] { opacity: 0.55; cursor: not-allowed; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  @media (max-width: 640px) {
    .form { grid-template-columns: minmax(0, 1fr); }
    .maprow { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
    .maprow .eg { grid-column: 1 / -1; }
  }
</style>
