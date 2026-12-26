/**
 * The counts across a species' live reports (round 139; GROWERS round 33 d). Every figure says what it is a count of
 * (rule 1): a tile counts only the reports that hold its field, and says how many that is, and (round 187) how many of
 * those are from records and how many from memory. Helpful marks are in no tile. The species page shows the tiles from
 * the third grower (`SHOW_FROM`; round 411: it was the third report, and three of one grower's made "counts across
 * growers"); below that, the cards alone. Pure.
 *
 * Round 411: no middle is printed. "24 times a year, the middle of 2" was no grower's figure; Watered and First flowered
 * give the least and the most, and how many reports say it. The coldest nights are listed, each with its own setting and
 * what covered the plant, since the lowest alone read as a limit.
 *
 * Round 187 (the review hand-off's 65.9): no tile headlines a tie (three reports in three settings gave "In a greenhouse
 * and under lights and on a windowsill, 1 of 3"): a tie is said as one, and a value held by one report alone is never
 * the headline. Watered and Medium count living plants, the lost counted apart, so a medium that rotted seedlings is not
 * the middle of what keeps plants alive. The coldest night is the lowest of the reports holding one, said with its
 * setting, roots and outcome and linked to its report, never a figure on its own beside the habitat's record low. Two
 * tiles more: Germination (up of sown across the sowings that say both) and First flowered (from seed).
 */
import type { Report, Setting } from './report';
import { SETTINGS, CAUSES } from './report-terms';
import { ageWords } from './card';

export const SHOW_FROM = 3;

export interface Posted {
  report: Report;
  /** The grower's id: "N reports from M growers" counts them. */
  grower: string;
  /** Round 187: the report's id, so the coldest can link its report. */
  rid?: string;
}

export type TileName = 'Setting' | 'Medium' | 'Watered' | 'Longest held' | 'Coldest nights come through' | 'Lost' | 'Germination' | 'First flowered';

export interface Tile {
  /** The tile's name, as the page heads it. */
  name: TileName;
  /** The figure: words or a number the page formats (the coldest in °C, the page's unit applied); null where there is none to headline. */
  value: string | number | string[] | null;
  /** How many reports hold the field, and of how many. */
  holding: number;
  of: number;
  /** The words under the figure, in the page's order: the values with their counts. */
  under: Array<{ label: string; n: number }>;
  /** Watered's least and most, Germination's up and sown and sowings, and the like. */
  extra?: Record<string, number>;
  /** Round 187: of the reports holding the field, how many are from records and how many from memory (rule 7). */
  basis: { record: number; memory: number };
  /** Round 187: why there is no headline though reports hold the field ("no setting in more than one report"). */
  note?: string;
  /** Round 187: lost plants holding the field, counted apart from the figure (Watered, Medium). */
  lostApart?: number;
  /** Round 411: the coldest nights, each report's own, the lowest first. */
  nights?: Array<{ c: number; detail: string; rid?: string }>;
}

const settingLabel = (s: Setting) => SETTINGS.find((x) => x.k === s)?.label ?? s;
const STEP_LABEL: Record<string, string> = { all: 'all mineral', most: 'mostly mineral', half: 'half mineral', some: 'some mineral', none: 'no mineral' };
const causeLabel = (c: Report['cause']) => (typeof c === 'string' ? CAUSES.find((x) => x.k === c)?.label ?? c : c ? c.other : 'not said');
const OUTCOME: Record<string, string> = { unharmed: 'unharmed', marked: 'marked', diedback: 'died back' };
const basisOf = (rs: readonly Report[]) => ({ record: rs.filter((r) => r.basis === 'record').length, memory: rs.filter((r) => r.basis === 'memory').length });

/** The values counted, most first, then by their words. */
function tally<T extends string>(values: readonly T[]): { counts: Array<{ k: T; n: number }> } {
  const m = new Map<T, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return { counts: [...m].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n || (a.k < b.k ? -1 : 1)) };
}
/** The one value held by more reports than any other and by two or more; else none, and why (round 187). */
function lead<T extends string>(counts: Array<{ k: T; n: number }>, what: string): { top: T | null; note?: string } {
  if (!counts.length) return { top: null };
  if (counts[0].n < 2) return { top: null, note: `no ${what} in more than one report` };
  if (counts[1] && counts[1].n === counts[0].n) return { top: null, note: `no one ${what} in more reports than another` };
  return { top: counts[0].k };
}
/** Round 411: the least and the most of several reports: "2 to 10 times a year", "3 to 8 years"; one figure where they are the same. */
const timesRange = (xs: readonly number[]): string => { const a = Math.min(...xs), b = Math.max(...xs); return a === b ? `${a} time${a === 1 ? '' : 's'} a year` : `${a} to ${b} times a year`; };
export function agesRange(xs: readonly number[]): string {
  const a = Math.min(...xs), b = Math.max(...xs), lo = ageWords(a), hi = ageWords(b);
  return lo === hi ? hi : a >= 12 || b < 12 ? `${lo.split(' ')[0]} to ${hi}` : `${lo} to ${hi}`;
}
/** Waterings a year, from a report: a format 3 report's count by month over its span; an older one's middle gap. */
export function perYear(r: Report): number | null {
  if (r.waterings) {
    const [fy, fm] = r.waterings.from.split('-').map(Number), [ty, tm] = r.waterings.to.split('-').map(Number);
    const span = (ty - fy) * 12 + (tm - fm) + 1;
    if (span < 3) return null; // under three months says nothing of a year
    return Math.round((r.waterings.byMonth.reduce((a, b) => a + b, 0) * 12) / span);
  }
  return r.watered ? Math.round(365 / r.watered.medianDays) : null;
}

export function counts(posted: readonly Posted[]): { reports: number; growers: number; tiles: Tile[] } {
  const all = posted.map((p) => p.report);
  const n = all.length;
  const alive = all.filter((r) => r.status.state === 'alive');
  const tiles: Tile[] = [];

  const st = tally(all.map((r) => r.setting));
  const sl = lead(st.counts, 'setting');
  tiles.push({ name: 'Setting', value: sl.top ? settingLabel(sl.top) : null, ...(sl.note ? { note: sl.note } : {}), holding: n, of: n, under: st.counts.map((c) => ({ label: settingLabel(c.k), n: c.n })), basis: basisOf(all) });

  const med = alive.filter((r) => r.medium);
  const steps = tally(med.map((r) => r.medium!.step));
  const ml = lead(steps.counts, 'medium');
  const parts = tally(med.flatMap((r) => [...new Set(r.medium!.parts ?? [])]));
  const partTop = parts.counts[0] && parts.counts[0].n >= 2 && parts.counts[1]?.n !== parts.counts[0].n ? [parts.counts[0]] : [];
  tiles.push({ name: 'Medium', value: ml.top ? STEP_LABEL[ml.top] ?? ml.top : null, ...(ml.note ? { note: ml.note } : {}), holding: med.length, of: alive.length, under: [...steps.counts.map((c) => ({ label: STEP_LABEL[c.k] ?? c.k, n: c.n })), ...partTop.map((p) => ({ label: `${p.k} named`, n: p.n }))], basis: basisOf(med), lostApart: all.filter((r) => r.status.state === 'lost' && r.medium).length });

  const watR = alive.map((r) => ({ r, y: perYear(r) })).filter((x): x is { r: Report; y: number } => x.y != null);
  const wat = watR.map((x) => x.y);
  tiles.push({ name: 'Watered', value: wat.length >= 2 ? timesRange(wat) : null, ...(wat.length === 1 ? { note: 'one living plant\'s record' } : {}), holding: wat.length, of: alive.length, under: [], extra: wat.length ? { min: Math.min(...wat), max: Math.max(...wat) } : undefined, basis: basisOf(watR.map((x) => x.r)), lostApart: all.filter((r) => r.status.state === 'lost' && perYear(r) != null).length });

  const heldR = all.filter((r) => r.status.ageMonths != null);
  tiles.push({ name: 'Longest held', value: heldR.length ? Math.max(...heldR.map((r) => r.status.ageMonths!)) : null, holding: heldR.length, of: n, under: [], basis: basisOf(heldR) });

  const coldP = posted.filter((p) => p.report.cold?.cameThrough).sort((a, b) => a.report.cold!.cameThrough!.lowC - b.report.cold!.cameThrough!.lowC);
  const night = (p: Posted) => { const ct = p.report.cold!.cameThrough!; return { c: ct.lowC, detail: [settingLabel(p.report.setting), ct.roots ? `roots ${ct.roots}` : '', ct.outcome ? OUTCOME[ct.outcome] ?? ct.outcome : '', ct.cover ? `covered by: ${ct.cover}` : '', p.report.basis === 'memory' ? 'from memory' : ''].filter(Boolean).join(', '), ...(p.rid ? { rid: p.rid } : {}) }; };
  tiles.push({
    name: 'Coldest nights come through',
    value: null,
    holding: coldP.length,
    of: n,
    under: [],
    basis: basisOf(coldP.map((p) => p.report)),
    nights: coldP.map(night)
  });

  const lost = all.filter((r) => r.kind === 'loss');
  const causes = tally(lost.map((r) => causeLabel(r.cause)));
  tiles.push({ name: 'Lost', value: lost.length, holding: n, of: n, under: causes.counts.map((c) => ({ label: c.k, n: c.n })), basis: basisOf(lost) });

  // Round 187 (65.1): up of sown across the sowings whose reports say both; a count across growers that says how many.
  const germ = all.filter((r) => r.germination?.up != null && r.germination?.sown != null);
  const up = germ.reduce((a, r) => a + r.germination!.up!, 0), sown = germ.reduce((a, r) => a + r.germination!.sown!, 0);
  const firsts = germ.map((r) => r.germination!.firstDay).filter((x): x is number => x != null);
  tiles.push({ name: 'Germination', value: germ.length ? up : null, holding: germ.length, of: all.filter((r) => r.subject === 'batch').length, under: [], extra: germ.length ? { up, sown, sowings: germ.length, ...(firsts.length ? { firstMin: Math.min(...firsts), firstMax: Math.max(...firsts) } : {}) } : undefined, basis: basisOf(germ) });

  // Round 187 (65.9): the age at first flowering of plants raised from seed, the least and the most of those that say it.
  const fl = all.filter((r) => r.raised === 'seed' && r.flowered?.ageMonths != null);
  const flAges = fl.map((r) => r.flowered!.ageMonths!);
  tiles.push({ name: 'First flowered', value: flAges.length >= 2 ? agesRange(flAges) : null, ...(flAges.length === 1 ? { note: 'one seed-raised plant says it' } : {}), holding: fl.length, of: all.filter((r) => r.raised === 'seed').length, under: [], extra: flAges.length ? { min: Math.min(...flAges), max: Math.max(...flAges) } : undefined, basis: basisOf(fl) });

  return { reports: n, growers: new Set(posted.map((p) => p.grower)).size, tiles };
}
