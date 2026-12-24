/**
 * The medium a plant or batch is in (round 138; GROWERS round 32 a). Stored flat on the record, as every field is, so an
 * older copy of the app folds and keeps it without reading it (docs/PLAN-RECORD-FORMAT.md 1):
 *
 *   medStep   the mineral share in five steps, by volume: all, most, half, some, none (required once any part is set)
 *   medPct    the mineral share as a whole number, 0 to 100 (optional; with it, the step follows it: `stepOf`)
 *   medParts  what is in it, from `PARTS` (any number)
 *   medOther  a part not on the list, 40 characters at most
 *   medPot    the pot or container, in the grower's words, 60 characters at most (a batch keeps its `container`)
 *   medWhy    one line on why this medium, 140 characters at most
 *
 * On a plant the fields are its medium now; on a repot line, the medium it was repotted into, dated by the line, so a
 * plant's medium has a history and its own is the latest. A plant with none reads "not recorded", never "none" (rule 2).
 * Pure.
 */

export type MedStep = 'all' | 'most' | 'half' | 'some' | 'none';
export const STEPS: ReadonlyArray<{ k: MedStep; label: string; short: string; share: number }> = [
  { k: 'all', label: 'All mineral', short: 'all mineral', share: 100 },
  { k: 'most', label: 'Mostly mineral', short: 'mostly mineral', share: 80 },
  { k: 'half', label: 'Half and half', short: 'half mineral', share: 50 },
  { k: 'some', label: 'Some mineral', short: 'some mineral', share: 25 },
  { k: 'none', label: 'No mineral', short: 'no mineral', share: 0 }
];
export const STEP_NOTE: Record<MedStep, string> = {
  all: 'no organic part',
  most: 'about three quarters mineral or more',
  half: 'about half',
  some: 'about a quarter mineral',
  none: 'no mineral part'
};

/** The parts, each known as mineral or organic. The order is the list's; the form shows the most named first. */
export const PARTS: ReadonlyArray<{ k: string; label: string; mineral: boolean }> = [
  { k: 'pumice', label: 'pumice', mineral: true },
  { k: 'lava', label: 'lava rock', mineral: true },
  { k: 'grit', label: 'grit or gravel', mineral: true },
  { k: 'sand', label: 'coarse sand', mineral: true },
  { k: 'perlite', label: 'perlite', mineral: true },
  { k: 'akadama', label: 'akadama', mineral: true },
  { k: 'kanuma', label: 'kanuma', mineral: true },
  { k: 'clay', label: 'baked clay', mineral: true },
  { k: 'zeolite', label: 'zeolite', mineral: true },
  { k: 'vermiculite', label: 'vermiculite', mineral: true },
  { k: 'limestone', label: 'limestone chips', mineral: true },
  { k: 'bark', label: 'bark', mineral: false },
  { k: 'coir', label: 'coir', mineral: false },
  { k: 'peat', label: 'peat', mineral: false },
  { k: 'loam', label: 'loam or garden soil', mineral: false },
  { k: 'leafmould', label: 'leaf mould', mineral: false },
  { k: 'compost', label: 'compost', mineral: false },
  { k: 'sphagnum', label: 'sphagnum', mineral: false }
];
/** The six the form shows before "More…": the ones growers of the plants this site holds name most. */
export const FIRST_PARTS: readonly string[] = ['pumice', 'grit', 'perlite', 'lava', 'bark', 'coir'];
const PART = new Map(PARTS.map((p) => [p.k, p]));
export const partLabel = (k: string): string => PART.get(k)?.label ?? k;

export const LIMITS = { other: 40, pot: 60, why: 140 } as const;
export const MEDIUM_FIELDS = ['medStep', 'medPct', 'medParts', 'medOther', 'medPot', 'medWhy'] as const;

export interface Medium {
  step: MedStep | null;
  pct: number | null;
  parts: string[];
  other: string;
  pot: string;
  why: string;
}
export interface MediumFlat {
  medStep?: string | null;
  medPct?: number | null;
  medParts?: string[] | null;
  medOther?: string | null;
  medPot?: string | null;
  medWhy?: string | null;
}

export const emptyMedium = (): Medium => ({ step: null, pct: null, parts: [], other: '', pot: '', why: '' });

/** With an exact share, the step follows it: 100 all; 60 to 99 most; 40 to 59 half; 1 to 39 some; 0 none. */
export function stepOf(pct: number): MedStep {
  if (pct >= 100) return 'all';
  if (pct >= 60) return 'most';
  if (pct >= 40) return 'half';
  if (pct >= 1) return 'some';
  return 'none';
}

const isStep = (s: unknown): s is MedStep => typeof s === 'string' && STEPS.some((x) => x.k === s);

/** Read a record's flat fields; a word this build does not know is not a step (the record keeps it). */
export function fromFlat(r: MediumFlat | null | undefined): Medium {
  const m = emptyMedium();
  if (!r) return m;
  m.step = isStep(r.medStep) ? r.medStep : null;
  m.pct = typeof r.medPct === 'number' && Number.isFinite(r.medPct) ? Math.round(Math.min(100, Math.max(0, r.medPct))) : null;
  m.parts = Array.isArray(r.medParts) ? r.medParts.filter((p): p is string => typeof p === 'string') : [];
  m.other = r.medOther ?? '';
  m.pot = r.medPot ?? '';
  m.why = r.medWhy ?? '';
  return m;
}

/** Whether any part of the group is set. */
export const isSet = (m: Medium): boolean => hasMix(m) || !!m.pot.trim();
/** Whether anything of the medium itself is set. A pot alone says nothing of what is in it (round 392): a sheet gives one, and it is kept and corrected without a mineral share the grower has not said. */
export const hasMix = (m: Medium): boolean => !!(m.step || m.pct != null || m.parts.length || m.other.trim() || m.why.trim());

/** The flat fields to write: every field, null where unset, so a change clears what it takes out. */
export function toFlat(m: Medium): Required<{ [K in (typeof MEDIUM_FIELDS)[number]]: MediumFlat[K] }> {
  const step = m.pct != null ? stepOf(m.pct) : m.step;
  return {
    medStep: step ?? null,
    medPct: m.pct != null ? Math.round(Math.min(100, Math.max(0, m.pct))) : null,
    medParts: m.parts.length ? [...m.parts] : null,
    medOther: m.other.trim().slice(0, LIMITS.other) || null,
    medPot: m.pot.trim().slice(0, LIMITS.pot) || null,
    medWhy: m.why.trim().slice(0, LIMITS.why) || null
  };
}

/** Two media the same, field by field (a repot's "Same medium?"). */
export const sameMedium = (a: Medium, b: Medium): boolean => JSON.stringify(toFlat(a)) === JSON.stringify(toFlat(b));

/**
 * What the form must ask before it saves, never fixes (GROWERS 32 a): a step is required once any part of the medium is
 * set (a pot alone asks for none, but on a report, which gives a pot only with its medium: `withPot`); an exact share outside 0 to 100; a step that disagrees with a part chosen ("All mineral" with bark, "No mineral"
 * with pumice). Null when it holds together.
 */
export function problem(m: Medium, withPot = false): { kind: 'step' | 'pct' | 'mismatch'; text: string; parts?: string[] } | null {
  if (!(withPot ? isSet(m) : hasMix(m))) return null;
  if (m.pct != null && (!Number.isInteger(m.pct) || m.pct < 0 || m.pct > 100)) return { kind: 'pct', text: 'The mineral share is a whole number from 0 to 100.' };
  const step = m.pct != null ? stepOf(m.pct) : m.step;
  if (!step) return { kind: 'step', text: 'Choose how much of it is mineral: the other parts of the medium need it.' };
  const organic = m.parts.filter((p) => PART.get(p)?.mineral === false);
  const mineral = m.parts.filter((p) => PART.get(p)?.mineral === true);
  const name = STEPS.find((s) => s.k === step)!.label;
  if (step === 'all' && organic.length) return { kind: 'mismatch', text: `${name} and ${organic.map(partLabel).join(', ')} disagree: ${organic.length > 1 ? 'they are' : 'it is'} organic. Which is right?`, parts: organic };
  if (step === 'none' && mineral.length) return { kind: 'mismatch', text: `${name} and ${mineral.map(partLabel).join(', ')} disagree: ${mineral.length > 1 ? 'they are' : 'it is'} mineral. Which is right?`, parts: mineral };
  return null;
}

/** The step's words with its exact share where held: "all mineral", "mostly mineral (80%)". */
export function stepWords(m: Medium): string | null {
  const step = m.pct != null ? stepOf(m.pct) : m.step;
  if (!step) return null;
  const s = STEPS.find((x) => x.k === step)!.short;
  return m.pct != null ? `${s} (${m.pct}%)` : s;
}

/** The one line a plant's page and the sheet show: "all mineral · pumice · pot 30 cm deep", or null when none is set. */
export function mediumLine(m: Medium): string | null {
  if (!isSet(m)) return null;
  const parts = [...m.parts.map(partLabel), ...(m.other.trim() ? [m.other.trim()] : [])];
  return [stepWords(m), parts.join(', '), m.pot.trim() ? (/^pot\b/i.test(m.pot.trim()) ? m.pot.trim() : `pot ${m.pot.trim()}`) : ''].filter(Boolean).join(' · ');
}

/** The mineral share as a number for a bar: the exact share, else the step's middle. */
export const shareOf = (m: Medium): number | null => (m.pct != null ? m.pct : m.step ? STEPS.find((s) => s.k === m.step)!.share : null);

/**
 * What a plant potted up from a batch takes (GROWERS 32 a): the batch's group, its `container` as the pot; the pot-up's
 * own medium where it sets one. Only the fields held, so a batch with none gives the plant none ("not recorded").
 */
export function pottedMedium(batch: MediumFlat & { container?: string | null }, own?: Medium | null): Partial<MediumFlat> {
  if (own && isSet(own)) return toFlat(own);
  const m = fromFlat({ ...batch, medPot: batch.container ?? null });
  if (!isSet(m)) return {};
  return Object.fromEntries(Object.entries(toFlat(m)).filter(([, v]) => v != null));
}
