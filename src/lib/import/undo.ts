/**
 * An import can be undone (round 181; the review hand-off's 75.6): from its done page, and from My plants for a day
 * ("Imported 492 plants today. Undo"). Undo removes exactly the plants and spaces that import made: the plants as Remove
 * does, so each can be brought back from No longer held's removed list, their import keys cleared so the same sheet
 * imports them again; a space it made goes only when nothing else is in it now. Numbers given are never given again.
 * The mark is this device's (`cultifolio.lastImport`): the import's moment and the records it made, nothing else.
 */
export const LAST_IMPORT = 'cultifolio.lastImport';
/** How long My plants offers Undo after an import: a day. */
export const UNDO_MS = 86_400_000;

export interface ImportMark {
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
}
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
  return { at: next.at, plants: [...new Set([...first.plants, ...next.plants])], places: [...new Set([...first.places, ...next.places])], parts };
}

/** "3 of these plants have entries, photographs or changes made since the import (2024-0003, 2024-0007, 2024-0009)." */
export function touchedWords(numbers: string[]): string {
  const n = numbers.length;
  return `${n === 1 ? 'One of these plants has' : `${n} of these plants have`} entries, photographs or changes made since the import (${numbers.slice(0, 6).join(', ')}${n > 6 ? ', …' : ''}).`;
}

export function keepImport(m: ImportMark): void {
  try { localStorage.setItem(LAST_IMPORT, JSON.stringify(m)); } catch { /* the done page still offers Undo while it is open */ }
}

/** The last import's mark, while it is under a day old and something it made is still here; else null. */
export function readImport(now: number, here: (id: string) => boolean): ImportMark | null {
  let m: ImportMark | null = null;
  try { m = JSON.parse(localStorage.getItem(LAST_IMPORT) ?? 'null') as ImportMark | null; } catch { return null; }
  if (!m || typeof m.at !== 'string' || !Array.isArray(m.plants) || !Array.isArray(m.places) || (m.parts !== undefined && !(Array.isArray(m.parts) && m.parts.every((p) => typeof p?.at === 'string' && Array.isArray(p.plants))))) return null;
  const t = Date.parse(m.at);
  if (!Number.isFinite(t) || now - t > UNDO_MS || now < t - 60_000) return null;
  if (!m.plants.some(here)) return null;
  return m;
}

/**
 * An import still being written (round 403; the second outside reviews of 25 December 2026): the page closed at 50 of
 * 150 plants said nothing on the next visit. Kept from the first press until the last plant, so one found later, with no
 * import running, is of one cut short. The sheet itself is not kept: opened again, its lines already in are left out.
 */
export const OPEN_IMPORT = 'cultifolio.importOpen';
export interface OpenImport { at: string; name: string; done: number; total: number }
export function markOpen(m: OpenImport | null): void {
  try { if (m) localStorage.setItem(OPEN_IMPORT, JSON.stringify(m)); else localStorage.removeItem(OPEN_IMPORT); } catch { /* the import goes on; only the word on a cut-off one is lost */ }
}
/** The import cut short, or null: none, or one another tab is writing now (it holds the import's lock). */
export async function readOpen(): Promise<OpenImport | null> {
  try {
    const m = JSON.parse(localStorage.getItem(OPEN_IMPORT) ?? 'null') as OpenImport | null;
    if (!m || typeof m.name !== 'string' || !Number.isInteger(m.done) || !Number.isInteger(m.total) || m.done >= m.total || !Number.isFinite(Date.parse(m.at))) return null;
    const held = (await navigator.locks?.query())?.held ?? [];
    return held.some((l) => l.name === IMPORT_LOCK) ? null : m;
  } catch { return null; }
}
/** The lock an import holds while it writes (`oneAtATime` in ./commit, which has the same name). */
const IMPORT_LOCK = 'cultifolio-import';
export const openWords = (m: OpenImport): string => `The import of ${m.name} stopped at ${m.done.toLocaleString('en-GB')} of ${m.total.toLocaleString('en-GB')} plants, when its page was closed.`;

export function forgetImport(): void {
  try { localStorage.removeItem(LAST_IMPORT); } catch { /* nothing to forget */ }
}

const dayOf = (at: string, today: string): string => {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` === today ? 'today' : 'yesterday';
};
/** "Imported 492 plants and 3 spaces today": the line My plants shows with Undo. */
export function importedWords(m: ImportMark, here: (id: string) => boolean, today: string): string {
  const n = m.plants.filter(here).length;
  const day = dayOf(m.at, today);
  return `Imported ${n === 1 ? '1 plant' : `${n} plants`}${m.places.length ? ` and ${m.places.length === 1 ? '1 space' : `${m.places.length} spaces`}` : ''} ${day}.`;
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
export function undoneWords(r: { back: number; left: string[]; places: number; kept: string[] }): string {
  const one = (n: number, a: string, b: string) => (n === 1 ? a : b);
  return `${r.back} ${one(r.back, 'plant put back as it was', 'plants put back as they were')}${r.places ? `, and ${r.places} new ${one(r.places, 'space', 'spaces')} removed` : ''}.${
    r.left.length ? ` Edited or removed since the update, so left as ${one(r.left.length, 'it is', 'they are')}: ${r.left.join(', ')}.` : ''}${
    r.kept.length ? ` ${r.kept.join(', ')} ${one(r.kept.length, 'stays: something else is in it', 'stay: something else is in them')}.` : ''}`;
}
