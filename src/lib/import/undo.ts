/**
 * An import can be undone (round 181; the review hand-off's 75.6): from its done page, and from My plants for a day
 * ("Imported 492 plants today. Undo"). Undo removes exactly the plants and spaces that import made: the plants as Remove
 * does, so each can be brought back from No longer held's removed list, their import keys cleared so the same sheet
 * imports them again; a space it made goes only when nothing else is in it now. Numbers given are never given again.
 * The mark is this device's (`cultifolio.lastImport`): the import's moment and the records it made, nothing else.
 *
 * Round 430 (an outside review of 27 December 2026): a run also fills blanks of plants the grower had, and its Undo left
 * them, so a space it made stood with "something else is in it" of a plant the import itself had put there. The mark
 * holds what was filled and dated on those plants by the stamps it wrote, never by the value: a price or a note is the
 * grower's, and this store is not encrypted. `undoImported` (./update) reads them.
 */
export const LAST_IMPORT = 'cultifolio.lastImport';
/** How long My plants offers Undo after an import: a day. */
export const UNDO_MS = 86_400_000;

export interface ImportMark extends Wrote {
  /** When the import was written, ISO. */
  at: string;
  /** The plants it made, by record id. */
  plants: string[];
  /** The spaces it made, by record id, parents first. */
  places: string[];
  /** The newest stamp on those plants as the import ended (round 393): what is stamped after it was done since (`collection.touchedSince`). */
  until?: string;
  /**
   * A sheet added in more than one press (round 399): stopped part way and finished, or taken 2,000 lines at a time. The
   * plants above are all of them; each press keeps its own moment and stamp here, for its own plants, so an edit made
   * between two presses is still work done since. Absent for an import of one press.
   */
  parts?: ImportPart[];
  /** The mark this one took the place of, while it adds no plant of its own (round 430): the import before keeps its Undo once this is undone or let go. */
  under?: ImportMark;
}
/** What an import wrote on plants it did not make (round 430). */
export interface Wrote {
  /** The blanks it filled: the plant, and each field with the stamp it wrote. */
  fills?: ImportFill[];
  /** The dated lines it recorded there: the line, its plant, and its newest stamp. */
  lines?: ImportLine[];
}
export interface ImportFill { id: string; f: Record<string, string> }
export interface ImportLine { id: string; acc: string; t: string }
/** One press of Add: the plants it made, and the moment and the newest stamp it ended at. */
export type ImportPart = Pick<ImportMark, 'at' | 'until' | 'plants'>;
const partsOf = (m: ImportMark): ImportPart[] => m.parts ?? [{ at: m.at, ...(m.until ? { until: m.until } : {}), plants: m.plants }];

/** The import's plants worked on since, each against the press that made it (`collection.touchedSince`). */
export async function touchedIn(m: ImportMark, since: (ids: string[], mark: { at: string; until?: string }) => Promise<string[]>): Promise<string[]> {
  const out: string[] = [];
  for (const p of partsOf(m)) out.push(...(await since(p.plants, p)));
  return out;
}
/**
 * Two presses of one sheet as one mark: the plants and spaces of both, none twice, each plant with its own press's stamp.
 * `filled` are plants of the first that the second itself wrote on, where they held nothing and the sheet gave something:
 * untouched before it, they take the second's stamp, or the import's own writing would read as the grower's.
 */
export function joinImports(first: ImportMark, next: ImportMark, filled?: ImportPart): ImportMark {
  const newer = new Set([...next.plants, ...(filled?.plants ?? [])]);
  const parts = [...partsOf(first).map((p) => ({ ...p, plants: p.plants.filter((x) => !newer.has(x)) })), ...(filled ? [filled] : []), ...partsOf(next)].filter((p) => p.plants.length);
  const plants = [...new Set([...first.plants, ...next.plants])];
  return { at: next.at, plants, places: [...new Set([...first.places, ...next.places])], parts, ...bothWrote(first, next, new Set(plants)) };
}
/** What two presses wrote on plants neither made; the later stamp of a field is the one it holds. */
function bothWrote(a: Wrote, b: Wrote, made: ReadonlySet<string>): Wrote {
  const by = new Map<string, Record<string, string>>();
  for (const x of [...(a.fills ?? []), ...(b.fills ?? [])]) if (!made.has(x.id)) by.set(x.id, { ...by.get(x.id), ...x.f });
  const lines = [...new Map([...(a.lines ?? []), ...(b.lines ?? [])].filter((x) => !made.has(x.acc)).map((x) => [x.id, x])).values()];
  return { ...(by.size ? { fills: [...by].map(([id, f]) => ({ id, f })) } : {}), ...(lines.length ? { lines } : {}) };
}
/** Whether a mark holds anything to take back. */
export const undoable = (m: ImportMark | null | undefined): boolean => !!m && !!(m.plants.length || m.fills?.length || m.lines?.length);

/** "3 of these plants have entries, photographs or changes made since the import (2024-0003, 2024-0007, 2024-0009)." */
export function touchedWords(numbers: string[]): string {
  const n = numbers.length;
  return `${n === 1 ? 'One of these plants has' : `${n} of these plants have`} entries, photographs or changes made since the import (${numbers.slice(0, 6).join(', ')}${n > 6 ? ', …' : ''}).`;
}

export function keepImport(m: ImportMark): void {
  try {
    const had = m.plants.length ? null : stored();
    const under = had?.plants.length ? had : had?.under;
    localStorage.setItem(LAST_IMPORT, JSON.stringify(under ? { ...m, under } : m));
  } catch { /* the done page still offers Undo while it is open */ }
}

const stored = (): ImportMark | null => { try { return JSON.parse(localStorage.getItem(LAST_IMPORT) ?? 'null') as ImportMark | null; } catch { return null; } };
const wroteRead = (m: Wrote): boolean => (m.fills === undefined || (Array.isArray(m.fills) && m.fills.every((x) => typeof x?.id === 'string' && !!x.f && typeof x.f === 'object'))) && (m.lines === undefined || (Array.isArray(m.lines) && m.lines.every((x) => typeof x?.id === 'string' && typeof x.acc === 'string')));

/** The last import's mark, while it is under a day old and something it made, or a plant it wrote on, is still here; else null. */
export function readImport(now: number, here: (id: string) => boolean): ImportMark | null {
  const m = stored();
  if (!m || typeof m.at !== 'string' || !Array.isArray(m.plants) || !Array.isArray(m.places) || (m.parts !== undefined && !(Array.isArray(m.parts) && m.parts.every((p) => typeof p?.at === 'string' && Array.isArray(p.plants)))) || !wroteRead(m)) return null;
  const t = Date.parse(m.at);
  if (!Number.isFinite(t) || now - t > UNDO_MS || now < t - 60_000) return null;
  if (!m.plants.some(here) && !m.fills?.some((x) => here(x.id)) && !m.lines?.some((x) => here(x.acc))) return null;
  return m;
}

/**
 * An import still being written (round 403; the second outside reviews of 25 December 2026): the page closed at 50 of
 * 150 plants said nothing on the next visit. Kept from the first press until the last plant, so one found later, with no
 * import running, is of one cut short. The sheet itself is not kept: opened again, its lines already in are left out.
 */
export const OPEN_IMPORT = 'cultifolio.importOpen';
export interface OpenImport extends Wrote {
  at: string; name: string; done: number; total: number;
  /** The import key of every plant it was to add (hashes, no name): what is in is counted from the collection, not from the last count written (round 410). */
  keys?: string[];
  /** The spaces it has made so far. */
  places?: string[];
  /** The mark of the presses of this sheet before it, which its Undo covers too. */
  before?: ImportMark;
  /**
   * The sheet gives waterings or repottings, or plants taken from others here: written after the plants. Round 413 (the
   * reviewer's reply 108): the keys of the plants it gives each for, by their place in `keys`, so what is missing is
   * looked for and said by number; it said "look at one of them", and one that is right says nothing of the rest.
   */
  after?: AfterPlants | true;
  /** Its Undo has been offered once: not offered again after "Keep, and stop offering". */
  offered?: true;
}
/** What a sheet gives that is written after the plants: the lines giving it, as places in the import's keys. */
export interface AfterPlants { watered: number[]; repotted: number[]; mothers: number[] }
/** Of those, what no plant here holds yet: the plants' numbers. */
export interface AfterMissing { watered: string[]; repotted: string[]; mothers: string[] }
export function missingAfter(m: OpenImport, holds: (key: string) => { no: string; watered: boolean; repotted: boolean; mother: boolean } | null): AfterMissing | null {
  if (!m.after || m.after === true || !m.keys) return null;
  const look = (at: number[], has: 'watered' | 'repotted' | 'mother') => at.flatMap((i) => { const p = holds(m.keys![i]); return p && !p[has] ? [p.no] : []; });
  return { watered: look(m.after.watered, 'watered'), repotted: look(m.after.repotted, 'repotted'), mothers: look(m.after.mothers, 'mother') };
}
/** Set round each plant's number in the note's sentence, so the page can keep "C-3" whole on its line (round 430; `openParts`). */
const EDGE = '\u0001';
const named = (what: string, nos: string[]): string[] => (nos.length ? [`${what} (${nos.slice(0, 12).map((x) => EDGE + x + EDGE).join(', ')}${nos.length > 12 ? ` and ${count(nos.length - 12)} more` : ''})`] : []);
/** The end of the sentence on an import whose page was closed: what the sheet gives and these plants lack, or that they have it all. */
function afterWords(m: OpenImport, missing: AfterMissing | null): string {
  if (!m.after) return '';
  if (!missing) return ' A watering, a repotting or a mother plant the sheet gives may not have been written: look at the last ones it added.';
  return notWritten(missing) || ' What the sheet gives of waterings, repottings and mother plants is in too.';
}
function notWritten(missing: AfterMissing): string {
  const parts = [...named('the last watering of ' + plantsOf(missing.watered), missing.watered), ...named('the last repotting of ' + plantsOf(missing.repotted), missing.repotted), ...named('the mother plant of ' + plantsOf(missing.mothers), missing.mothers)];
  return parts.length ? ` Not written, though the sheet gives it: ${parts.join('; ')}.` : '';
}
/** Whether anything the sheet gives is still off the plants that are in: the same sheet opened again writes it (round 423). */
export const owes = (missing: AfterMissing | null): boolean => !!missing && missing.watered.length + missing.repotted.length + missing.mothers.length > 0;
const plantsOf = (nos: string[], n = nos.length): string => (n === 1 ? '1 plant' : `${count(n)} plants`);
export function markOpen(m: OpenImport | null): void {
  try { if (m) localStorage.setItem(OPEN_IMPORT, JSON.stringify(m)); else localStorage.removeItem(OPEN_IMPORT); } catch { /* the import goes on; only the word on a cut-off one is lost */ }
}
/**
 * The import cut short, or null: none, or one another tab is writing now (it holds the import's lock).
 *
 * Round 410: counted from the collection. A page closed between a group of plants landing and the count of it being
 * written said "stopped at 0 of 29" with all 29 in, and Undo beside it was the import before. `found` gives the plants
 * those keys made (removed ones too, which were added), and when the last was written; Undo then covers exactly them.
 * Round 423: all in with a watering, a repotting or a mother plant still owed (`holds`) is said until it is written or put
 * away; it was said on one page and gone with the next.
 */
export async function readOpen(found?: (keys: string[]) => { all: number; plants: string[]; at: number }, holds?: Parameters<typeof missingAfter>[1]): Promise<OpenImport | null> {
  try {
    const m = JSON.parse(localStorage.getItem(OPEN_IMPORT) ?? 'null') as OpenImport | null;
    if (!m || typeof m.name !== 'string' || !Number.isInteger(m.done) || !Number.isInteger(m.total) || m.done >= m.total || !Number.isFinite(Date.parse(m.at))) return null;
    if (m.keys !== undefined && !(Array.isArray(m.keys) && m.keys.every((k) => typeof k === 'string'))) return null;
    const held = (await navigator.locks?.query())?.held ?? [];
    if (held.some((l) => l.name === IMPORT_LOCK)) return null;
    if (!m.keys?.length || !found) return m;
    const f = found(m.keys);
    m.done = Math.min(f.all, m.total);
    const owed = !!holds && owes(missingAfter(m, holds));
    if (m.done >= m.total && !owed && Date.now() - Date.parse(m.at) > UNDO_MS) { markOpen(null); return null; } // all in, and the day over: nothing left to say
    if (!m.offered && (f.plants.length || m.places?.length || m.fills?.length || m.lines?.length)) {
      // Two seconds past the last plant: the rest of its own record is written with it, and is no work done since.
      // The keys are the whole sheet's since round 423: the plants of the presses before keep their own moment.
      const had = new Set(m.before?.plants);
      const part: ImportMark = { at: new Date(f.at ? f.at + 2000 : Date.parse(m.at)).toISOString(), plants: f.plants.filter((x) => !had.has(x)), places: m.places ?? [], ...(m.fills ? { fills: m.fills } : {}), ...(m.lines ? { lines: m.lines } : {}) };
      if (undoable(part) || m.before) keepImport(m.before ? joinImports(m.before, part) : part);
      markOpen({ ...m, offered: true, ...(owed ? { done: 0 } : {}) }); // counted again when read; a full count reads as over
    }
    return m;
  } catch { return null; }
}
/** The lock an import holds while it writes (`oneAtATime` in ./commit, which has the same name). */
const IMPORT_LOCK = 'cultifolio-import';
const count = (n: number) => n.toLocaleString('en-GB');
const spaces = (m: OpenImport) => (m.places?.length ? ` ${m.places.length === 1 ? 'One space it made is' : `${m.places.length} spaces it made are`} here.` : '');
/** The note, cut at each plant's number: every second piece is one (round 430: "C-3" broke at its hyphen on a phone). */
export const openParts = (m: OpenImport, missing: AfterMissing | null = null): string[] => openSaid(m, missing).split(EDGE);
export const openWords = (m: OpenImport, missing: AfterMissing | null = null): string => openParts(m, missing).join('');
const openSaid = (m: OpenImport, missing: AfterMissing | null): string => m.done >= m.total
  ? `The import of ${m.name} finished: ${m.total === 1 ? 'its one plant is' : `all ${count(m.total)} plants are`} in, though its page was closed before it could say so.${afterWords(m, missing)}`
  : m.done === 0 && m.keys ? `The import of ${m.name} stopped before any of its ${count(m.total)} plants was added, when its page was closed.${spaces(m)}`
  : `The import of ${m.name} stopped at ${count(m.done)} of ${count(m.total)} plants, when its page was closed.${missing ? notWritten(missing) : ''}`;
/**
 * The import the rest of a stopped sheet joins (round 423), so one Undo covers both and the spaces either made. `last` is
 * the mark kept for the stopped press, known by its plants. Stopped before its first plant it left spaces alone,
 * which no mark held: they stayed, empty, after an Undo of the import that finished it.
 */
export function stoppedMark(m: OpenImport, landed: string[], last: ImportMark | null): ImportMark {
  const base = (last?.plants.some((x) => landed.includes(x)) ? last : null) ?? m.before ?? { at: m.at, plants: [], places: [] };
  const { fills: _f, lines: _l, ...rest } = base;
  return { ...rest, places: [...new Set([...base.places, ...(m.places ?? [])])], ...bothWrote(base, m, new Set(base.plants)) };
}
/** The spaces an Undo leaves, each with why. */
export function keptWords(kept: string[], changed: string[] = []): string {
  const said = (xs: string[], one: string, many: string) => (xs.length ? ` ${xs.join(', ')} ${xs.length === 1 ? one : many}.` : '');
  return said(kept, 'stays: something else is in it', 'stay: something else is in them') + said(changed, 'stays: you have changed it since', 'stay: you have changed them since');
}
export const openDone = (m: OpenImport): boolean => m.done >= m.total;

/** What Undo undoes, on its button: with two imports in a day, "Undo" alone did not say which (round 410). */
export const undoLabel = (m: ImportMark, here: (id: string) => boolean): string => { const n = m.plants.filter(here).length; return !n && undoable({ ...m, plants: [] }) ? 'Undo what it wrote' : `Undo the import of ${n === 1 ? '1 plant' : `${count(n)} plants`}`; };

export function forgetImport(): void {
  try {
    const under = stored()?.under;
    if (under) localStorage.setItem(LAST_IMPORT, JSON.stringify(under)); else localStorage.removeItem(LAST_IMPORT);
  } catch { /* nothing to forget */ }
}

const dayOf = (at: string, today: string): string => {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` === today ? 'today' : 'yesterday';
};
/** "Imported 492 plants and 3 spaces today": the line My plants shows with Undo. */
export function importedWords(m: ImportMark, here: (id: string) => boolean, today: string): string {
  const n = m.plants.filter(here).length;
  const day = dayOf(m.at, today);
  // What it wrote on plants the grower had is said too, and alone where it added none (round 430).
  const f = (m.fills ?? []).filter((x) => here(x.id)).length, l = (m.lines ?? []).filter((x) => here(x.acc)).length;
  const more = [f ? `filled ${plantsOf([], f)} you had` : '', l ? `recorded ${datesOf(l)} on plants you had` : ''].filter(Boolean).join(' and ');
  if (!n && more) return `${more[0].toUpperCase()}${more.slice(1)} from a sheet ${day}.`;
  return `Imported ${n === 1 ? '1 plant' : `${n} plants`}${m.places.length ? ` and ${m.places.length === 1 ? '1 space' : `${m.places.length} spaces`}` : ''} ${day}${more ? `, and ${more}` : ''}.`;
}
const datesOf = (n: number): string => (n === 1 ? '1 date' : `${count(n)} dates`);
/** What My plants asks before it undoes an import. */
export function undoAskWords(m: ImportMark): string {
  const places = m.places.length ? ', and the spaces it made if nothing else is in them' : '';
  if (!m.plants.length) return `Take back what it filled or dated on plants you had, where you have not changed it since${places}?`;
  return `Remove the plants it added${places}?${undoable({ ...m, plants: [] }) ? ' What it filled or dated on plants you had goes too, where you have not changed it since.' : ''}`;
}
/** What an Undo took back from plants the import did not make: how many plants' blanks, how many dated lines, and what was changed since and so left. */
export interface TakenBack { filled: number; dates: number; left: string[] }
export function takenBackWords(r: Partial<TakenBack>): string {
  const left = r.left ?? [];
  return [
    r.filled ? `What it filled on ${plantsOf([], r.filled)} you had is blank again.` : '',
    r.dates ? `${r.dates === 1 ? 'The date' : `${count(r.dates)} dates`} it recorded on plants you had ${r.dates === 1 ? 'is' : 'are'} taken off.` : '',
    left.length ? `Changed since, so left as ${left.length === 1 ? 'it is' : 'they are'}: ${left.slice(0, 12).join('; ')}${left.length > 12 ? `; and ${count(left.length - 12)} more` : ''}.` : ''
  ].filter(Boolean).join(' ');
}

/**
 * A corrected sheet's update, undone for a day too (round 401; the reviewer's reply 104): it overwrites what the grower
 * wrote, which is the greater loss. This mark is only its moment and how many plants it changed, so My plants draws its
 * line with the list; the values it would put back are the grower's own, and stand in the collection's store, encrypted
 * where the collection is (`undoKept` in `./update`, asked for when Undo is pressed).
 */
export const LAST_UPDATE = 'cultifolio.lastUpdate';
export interface UpdateMark { at: string; plants: number }
/**
 * The offer ended, at once and with nothing to load (round 407): "Keep, and stop offering" waited for the update's code
 * before it wrote anything, so a page left in that moment offered it again. The mark is blanked, not removed: a blank one
 * is no offer, and tells the next visit that the old values are still to be cleared, should this page not get to it.
 */
export const BLANK_UPDATE = '{}';
export function endUpdate(): void {
  try { localStorage.setItem(LAST_UPDATE, BLANK_UPDATE); } catch { /* the day ends it */ }
}
export function readUpdate(now: number): UpdateMark | null {
  try {
    const m = JSON.parse(localStorage.getItem(LAST_UPDATE) ?? 'null') as UpdateMark | null;
    const t = Date.parse(m?.at ?? '');
    return m && Number.isInteger(m.plants) && m.plants > 0 && now - t <= UNDO_MS && now >= t - 60_000 ? m : null;
  } catch { return null; }
}
export const updatedWords = (m: UpdateMark, today: string): string => `Updated ${m.plants === 1 ? '1 plant' : `${m.plants} plants`} from a sheet ${dayOf(m.at, today)}.`;
/** What an update undone put back, as the import's page and My plants say it. */
export function undoneWords(r: { back: number; left: string[]; places: number; kept: string[]; changed?: string[] }): string {
  const one = (n: number, a: string, b: string) => (n === 1 ? a : b);
  return `${r.back} ${one(r.back, 'plant put back as it was', 'plants put back as they were')}${r.places ? `, and ${r.places} new ${one(r.places, 'space', 'spaces')} removed` : ''}.${
    r.left.length ? ` Edited or removed since the update, so left as ${one(r.left.length, 'it is', 'they are')}: ${r.left.join(', ')}.` : ''}${keptWords(r.kept, r.changed)}`;
}
