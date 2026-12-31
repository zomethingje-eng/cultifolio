/**
 * What the grower chose in the review of an import that is not done yet (round 423; the fourth outside reviews of 26
 * December 2026): a line dropped as a repeat came back as a plant to add when the page was closed and the sheet opened
 * again. Kept in the collection's own store, sealed with it, since a name corrected or a space unticked is the grower's;
 * the import's mark in localStorage holds neither. It goes with the mark: done, undone, or put away.
 */
import { getMeta, setMeta } from '$lib/db/vault';
import { IMPORT_CHOICES_META } from '$lib/db/seal';
import type { Mapping } from './csv';
import { lineHash, undecided, type ImportRow } from './plan';

export interface ImportChoices {
  /** The import's mark it goes with (`OpenImport.at`). */
  at: string;
  /** A code of the sheet's cells: the same sheet, saved again or not. */
  sheet: string;
  /** The keys of the lines dropped by hand, and of those the import would leave out that the grower took in. */
  left: string[];
  kept: string[];
  /** Names corrected in the review, by the line's first key. */
  names: Record<string, string>;
  lastWatered: string;
  makePlaces: boolean;
  skipPlaces: string[];
  /** Whether the plants the grower has are filled, and given the sheet's later dates (round 430). Absent: as the review starts. */
  fill?: boolean;
  later?: boolean;
  paths: boolean | null;
  /** How the sheet's columns and dates were read; null for a pasted list. */
  read: { header: boolean; mapping: Mapping; dateOrder: 'leave' | 'dmy' | 'mdy' | 'ymd'; extraToNotes: boolean } | null;
  /** What a pasted list's form gave every line; null for a sheet. */
  common: { placeId: string | null; acquired: string; source: string } | null;
}
/** The cells as a code, whatever the file's quotes, line ends and trailing blanks. */
export const sheetCode = (rows: string[][]): string => lineHash(rows.map((r) => r.map((c) => c.trim()).join('\u0001').replace(/\u0001+$/, '')), 's');

/** The lines' part of the choices. A line left out by the import itself (its number held here, changed since, its name alone a plant's here) is read so again, and is no choice; what the grower said of the last kind is one (round 436). */
export function lineChoices(rows: ImportRow[]): Pick<ImportChoices, 'left' | 'kept' | 'names'> {
  const auto = (r: ImportRow) => !!(r.already || r.changed || r.leftOn);
  const keys = (rs: ImportRow[]) => rs.flatMap((r) => r.importKeys ?? []);
  return {
    left: keys(rows.filter((r) => r.drop && !auto(r) && !undecided(r))),
    kept: keys(rows.filter((r) => !r.drop && (auto(r) || r.nameOnly))),
    names: Object.fromEntries(rows.filter((r) => r.importKeys?.length && r.originalName !== undefined && r.name !== r.originalName).map((r) => [r.importKeys![0], r.name]))
  };
}
/** The review's lines with those choices made again. */
export function chosenAgain(rows: ImportRow[], c: Pick<ImportChoices, 'left' | 'kept' | 'names'>): ImportRow[] {
  const left = new Set(c.left), kept = new Set(c.kept);
  return rows.map((r) => {
    const has = (s: Set<string>) => !!r.importKeys?.some((k) => s.has(k));
    const name = r.importKeys?.map((k) => c.names[k]).find(Boolean);
    return r.done ? r : { ...r, ...(name ? { name } : {}), ...(has(left) ? { drop: true, ...(r.nameOnly ? { decided: 'same' as const } : {}) } : has(kept) ? { drop: false, decided: 'new' as const } : {}) }; // decided on any such line, so one asked about by the reference's name is not asked again when its answer comes (round 457)
  });
}
/** Whether these lines are the sheet that import was adding: at least half of its plants' keys are theirs. Another sheet with a line in common is not. */
export function sameLines(rows: ImportRow[], keys: readonly string[] | undefined): boolean {
  if (!keys?.length) return false;
  const here = new Set(rows.flatMap((r) => [...(r.importKeys ?? []), ...(r.matchedKeys ?? [])]));
  return keys.filter((k) => here.has(k)).length * 2 >= keys.length;
}

export async function keepChoices(c: ImportChoices): Promise<void> {
  try { await setMeta(IMPORT_CHOICES_META, c); } catch { /* the import goes on; only a second try would ask again */ }
}
export async function readChoices(at: string): Promise<ImportChoices | null> {
  try { const c = await getMeta<ImportChoices | null>(IMPORT_CHOICES_META); return c?.at === at ? c : null; } catch { return null; }
}
export async function forgetChoices(): Promise<void> {
  try { if (await getMeta(IMPORT_CHOICES_META)) await setMeta(IMPORT_CHOICES_META, null); } catch { /* not read without its mark */ }
}
