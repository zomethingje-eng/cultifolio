/**
 * Round 207 (the review hand-off's 85.2): fields of the grower's own. Up to five, each named by the grower; the name is a
 * synced setting record (`own-field-1` to `own-field-5`, its `name`), the value on each plant a text field (`own1` to
 * `own5`). The values are the grower's own statements about their own plants: nothing is read into them, and nothing is
 * read from them (rule 7's spirit, rule 3).
 *
 * A name is kept to its slot: renamed, the values stay; removed, the values stay on the plants, unshown, and come back if
 * a field of that name is named again; a new name takes a slot no plant holds a value in (`collection.ownSlotFor`).
 */

export const OWN_MAX = 5;
export const OWN_KEYS = ['own1', 'own2', 'own3', 'own4', 'own5'] as const;
export type OwnKey = (typeof OWN_KEYS)[number];
export const OWN_NAME_MAX = 40;
export const OWN_VALUE_MAX = 200;
export const OWN_PREFIX = 'own-field-';

export type OwnField = { key: OwnKey; name: string; slot: number };

export const ownSettingId = (slot: number) => `${OWN_PREFIX}${slot}`;
export const ownKeyOf = (slot: number): OwnKey => OWN_KEYS[slot - 1];

/** A header or a name folded as the import folds a column's header: accents off, case folded, letters and digits only. */
export const foldName = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** The fields named, in slot order, from the setting records (`get` reads one by its id, null when there is none or it was removed). */
export function ownFieldsOf(get: (id: string) => Record<string, unknown> | null): OwnField[] {
  const out: OwnField[] = [];
  for (let slot = 1; slot <= OWN_MAX; slot++) {
    const r = get(ownSettingId(slot));
    const name = r && typeof r.name === 'string' ? r.name.trim() : '';
    if (name) out.push({ key: ownKeyOf(slot), name, slot });
  }
  return out;
}

/** The first slot no field is named in, or null when all five are. */
export const freeSlot = (fields: OwnField[]): number | null => { for (let s = 1; s <= OWN_MAX; s++) if (!fields.some((f) => f.slot === s)) return s; return null; };

/**
 * Why a name cannot be a field's, or null: empty, too long, the same (folded) as another field of the grower's, or a
 * column the app's own sheet or import already reads as one of its fields (`taken`), which would make the sheet read it
 * twice.
 */
export function ownNameProblem(name: string, others: OwnField[], taken: (name: string) => boolean, slot?: number): string | null {
  const n = name.trim();
  if (!n) return 'A field needs a name.';
  if (n.length > OWN_NAME_MAX) return `A field's name is ${OWN_NAME_MAX} characters at most.`;
  if (!foldName(n)) return 'A field\'s name needs a letter or a digit.';
  if (others.some((f) => f.slot !== slot && foldName(f.name) === foldName(n))) return `You already have a field named "${n}".`;
  if (taken(n)) return `"${n}" is already one of the app's own fields or columns; name yours another way.`;
  return null;
}

/** A plant's value of a field, as stored: trimmed text, or null. */
export const ownValue = (a: Record<string, unknown>, key: OwnKey): string | null => (typeof a[key] === 'string' && (a[key] as string).trim() ? (a[key] as string).trim().slice(0, OWN_VALUE_MAX) : null);
