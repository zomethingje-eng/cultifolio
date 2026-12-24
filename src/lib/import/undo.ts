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
  if (!m || typeof m.at !== 'string' || !Array.isArray(m.plants) || !Array.isArray(m.places)) return null;
  const t = Date.parse(m.at);
  if (!Number.isFinite(t) || now - t > UNDO_MS || now < t - 60_000) return null;
  if (!m.plants.some(here)) return null;
  return m;
}

export function forgetImport(): void {
  try { localStorage.removeItem(LAST_IMPORT); } catch { /* nothing to forget */ }
}

/** "Imported 492 plants and 3 spaces today": the line My plants shows with Undo. */
export function importedWords(m: ImportMark, here: (id: string) => boolean, today: string): string {
  const n = m.plants.filter(here).length;
  const d = new Date(m.at);
  const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const day = local === today ? 'today' : 'yesterday';
  return `Imported ${n === 1 ? '1 plant' : `${n} plants`}${m.places.length ? ` and ${m.places.length === 1 ? '1 space' : `${m.places.length} spaces`}` : ''} ${day}.`;
}
