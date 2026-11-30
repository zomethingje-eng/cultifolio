/**
 * A name Kew changed under a grower's plant (round 145; GROWERS 44 a). Only by rule (rule 3), and only from the sheets a
 * device already reads by hash bucket, so no plant's name is sent to the server to find it:
 *
 * - `gbif`: the plant's GBIF key leads to a page Kew heads with another accepted name (the sheet filed under the plant's
 *   name is a copy `via: 'gbif'` of that page, for the plant's own key only);
 * - `merged`: the plant's name is one the site holds as an exact synonym, its page merged into another (a copy
 *   `via: 'merged'`).
 *
 * Anything less is not announced: a sheet of another key under the same name (a homonym), a name with no copy of its
 * own (the plant's page still offers "Is it an older name?", asked only when pressed), a cross or a cultivar filed under a
 * genus. A name is never changed for the grower: the answer is theirs, and is kept with the plant (`nameKept`).
 */
import { speciesOf, withoutSign } from './names';

export type NameChange = { from: string; to: string; via: 'gbif' | 'merged' };
type SheetLike = { via?: 'gbif' | 'merged'; gbif?: number; name: { scientific: string } };
const same = (a: string, b: string) => a.trim().toLowerCase().replace(/\s+/g, ' ') === b.trim().toLowerCase().replace(/\s+/g, ' ');

export function nameChange(plant: { taxonName: string; taxonKey?: number | null }, sheet: SheetLike | null | undefined): NameChange | null {
  if (!sheet?.via) return null;
  if (sheet.via === 'gbif' && sheet.gbif !== (plant.taxonKey ?? null)) return null; // GBIF's name answers a plant of that key only
  if (sheet.via === 'merged' && plant.taxonKey != null && sheet.gbif != null && sheet.gbif !== plant.taxonKey) return null; // another key: perhaps a homonym, not announced
  const from = speciesOf(withoutSign(plant.taxonName)), to = sheet.name.scientific;
  if (same(from, speciesOf(withoutSign(to)))) return null;
  return { from, to, via: sheet.via };
}

/** The setting record that keeps a grower's "Keep the name on my label" for one plant, and the pair it was given for. */
export const nameKeptId = (plantId: string) => `name-kept-${plantId}`;
export const pairOf = (c: NameChange) => `${c.from} > ${c.to}`;
/** Whether the grower answered this very change: a later change of the reference asks again. */
export const nameKept = (kept: Record<string, unknown> | null | undefined, c: NameChange) => kept?.pair === pairOf(c);
