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
 * Round 413 (the reviewer's reply 108): no one grower's figure either. "18 to 30 times a year, in 2 records" could be one
 * grower's two plants. A tile needs two growers, says how many it has, and a value is headed by how many growers give it.
 * A field only one grower gives is said so, with no figure; it stands in that grower's report.
 *
 * Round 424: the page draws only the tiles that hold a figure two growers or more give (`drawn`); one that said "Not
 * recorded" or "Recorded by one grower" told a reader nothing, and there were up to six of them. What is left out stands
 * in the reports, and one line says how many reports, growers and losses there are.
 *
 * The reviewer's reply 127: no part of a count that one grower alone gave is said either ("on a windowsill 1"), since the line
 * under the counts says each is shown only where two growers or more recorded it.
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
import { heldMonths } from './held';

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
  /** Round 424: whether it holds a figure that two growers or more give, and so is drawn. */
  drawn: boolean;
  /** How many reports hold the field, and of how many. */
  holding: number;
  /** Round 413: how many growers those reports are by; under two, the tile gives no figure. */
  growers: number;
  /** Round 413: how many growers give the value headed. */
  leadBy?: number;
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

interface Counted<T> { k: T; n: number; by: number }
/** The values counted: by how many growers, then by how many reports, then by their words. */
function tally<T extends string>(values: ReadonlyArray<readonly [T, string]>): Array<Counted<T>> {
  const m = new Map<T, string[]>();
  for (const [v, g] of values) m.set(v, [...(m.get(v) ?? []), g]);
  return [...m].map(([k, gs]) => ({ k, n: gs.length, by: new Set(gs).size })).sort((a, b) => b.by - a.by || b.n - a.n || (a.k < b.k ? -1 : 1));
}
/** The one value more growers give than any other, and two or more of them; else none, and why (rounds 187 and 413). */
function lead<T extends string>(counts: Array<Counted<T>>, what: string): { top: Counted<T> | null; note?: string } {
  if (!counts.length) return { top: null };
  if (counts[0].by < 2) return { top: null, note: `no ${what} from more than one grower` };
  if (counts[1] && counts[1].by === counts[0].by) return { top: null, note: `no one ${what} from more growers than another` };
  return { top: counts[0] };
}
const byOf = (ps: readonly Posted[]) => new Set(ps.map((p) => p.grower)).size;
/** The parts of a count that two growers or more give. */
const shared = <T,>(cs: Array<Counted<T>>) => cs.filter((c) => c.by >= 2);
/** The lost plants counted apart from a figure: none said where they are one grower's. */
const apart = (ps: readonly Posted[]) => (byOf(ps) >= 2 ? ps.length : 0);
/** Said in place of a figure where one grower alone gives the field. */
export const ONE_GROWER = 'recorded by one grower';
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
  const alive = posted.filter((p) => p.report.status.state === 'alive');
  const lostOnes = posted.filter((p) => p.report.status.state === 'lost');
  /** What a tile says of its growers: the count, and in place of a figure the words where one gives it. */
  const held = (ps: readonly Posted[]) => { const g = byOf(ps); return { holding: ps.length, growers: g, basis: basisOf(ps.map((p) => p.report)), ...(g === 1 ? { note: ONE_GROWER } : {}) }; };
  const tiles: Tile[] = [];

  const st = tally(posted.map((p) => [p.report.setting, p.grower] as const));
  const sl = lead(st, 'setting');
  tiles.push({ name: 'Setting', drawn: st[0]?.by >= 2, value: sl.top ? settingLabel(sl.top.k) : null, ...held(posted), ...(sl.top ? { leadBy: sl.top.by } : { note: sl.note }), of: n, under: shared(st).map((c) => ({ label: settingLabel(c.k), n: c.n })) });

  const med = alive.filter((p) => p.report.medium);
  const steps = tally(med.map((p) => [p.report.medium!.step, p.grower] as const));
  const ml = lead(steps, 'medium');
  const parts = tally(med.flatMap((p) => [...new Set(p.report.medium!.parts ?? [])].map((x) => [x, p.grower] as const)));
  const partTop = parts[0] && parts[0].by >= 2 && parts[1]?.by !== parts[0].by ? [parts[0]] : [];
  tiles.push({ name: 'Medium', drawn: steps[0]?.by >= 2 || partTop.length > 0, value: ml.top ? STEP_LABEL[ml.top.k] ?? ml.top.k : null, ...(ml.top ? { leadBy: ml.top.by } : ml.note ? { note: ml.note } : {}), ...held(med), of: alive.length, under: byOf(med) < 2 ? [] : [...shared(steps).map((c) => ({ label: STEP_LABEL[c.k] ?? c.k, n: c.n })), ...partTop.map((p) => ({ label: `${p.k} named`, n: p.n }))], lostApart: apart(lostOnes.filter((p) => p.report.medium)) });

  const watP = alive.filter((p) => perYear(p.report) != null);
  const wat = watP.map((p) => perYear(p.report)!);
  const watOk = byOf(watP) >= 2;
  tiles.push({ name: 'Watered', drawn: watOk, value: watOk ? timesRange(wat) : null, ...held(watP), of: alive.length, under: [], extra: watOk ? { min: Math.min(...wat), max: Math.max(...wat) } : undefined, lostApart: apart(lostOnes.filter((p) => perYear(p.report) != null)) });

  const heldP = posted.filter((p) => heldMonths(p.report) != null);
  tiles.push({ name: 'Longest held', drawn: byOf(heldP) >= 2, value: byOf(heldP) >= 2 ? Math.max(...heldP.map((p) => heldMonths(p.report)!)) : null, ...held(heldP), of: n, under: [] });

  const coldP = posted.filter((p) => p.report.cold?.cameThrough).sort((a, b) => a.report.cold!.cameThrough!.lowC - b.report.cold!.cameThrough!.lowC);
  const night = (p: Posted) => { const ct = p.report.cold!.cameThrough!; return { c: ct.lowC, detail: [settingLabel(p.report.setting), ct.roots ? `roots ${ct.roots}` : '', ct.outcome ? OUTCOME[ct.outcome] ?? ct.outcome : '', ct.cover ? `covered by: ${ct.cover}` : '', p.report.basis === 'memory' ? 'from memory' : ''].filter(Boolean).join(', '), ...(p.rid ? { rid: p.rid } : {}) }; };
  tiles.push({
    name: 'Coldest nights come through',
    drawn: byOf(coldP) >= 2,
    value: null,
    ...held(coldP),
    of: n,
    under: [],
    nights: byOf(coldP) >= 2 ? coldP.map(night) : []
  });

  // Every report says whether its plant was lost, so this one counts them all; `growers` is how many lost one.
  const lost = posted.filter((p) => p.report.kind === 'loss');
  const causes = tally(lost.map((p) => [causeLabel(p.report.cause), p.grower] as const));
  tiles.push({ name: 'Lost', drawn: byOf(lost) >= 2, value: lost.length, holding: n, growers: byOf(lost), of: n, under: shared(causes).map((c) => ({ label: c.k, n: c.n })), basis: basisOf(lost.map((p) => p.report)) });

  // Round 187 (65.1): up of sown across the sowings whose reports say both; a count across growers that says how many.
  const germP = posted.filter((p) => p.report.germination?.up != null && p.report.germination?.sown != null);
  const germ = germP.map((p) => p.report), germOk = byOf(germP) >= 2;
  const up = germ.reduce((a, r) => a + r.germination!.up!, 0), sown = germ.reduce((a, r) => a + r.germination!.sown!, 0);
  const firstP = germP.filter((p) => p.report.germination!.firstDay != null);
  const firsts = byOf(firstP) >= 2 ? firstP.map((p) => p.report.germination!.firstDay!) : [];
  tiles.push({ name: 'Germination', drawn: germOk, value: germOk ? up : null, ...held(germP), of: all.filter((r) => r.subject === 'batch').length, under: [], extra: germOk ? { up, sown, sowings: germ.length, ...(firsts.length ? { firstMin: Math.min(...firsts), firstMax: Math.max(...firsts) } : {}) } : undefined });

  // Round 187 (65.9): the age at first flowering of plants raised from seed, the least and the most of those that say it.
  const fl = posted.filter((p) => p.report.raised === 'seed' && p.report.flowered?.ageMonths != null);
  const flAges = fl.map((p) => p.report.flowered!.ageMonths!), flOk = byOf(fl) >= 2;
  tiles.push({ name: 'First flowered', drawn: flOk, value: flOk ? agesRange(flAges) : null, ...held(fl), of: all.filter((r) => r.raised === 'seed').length, under: [], extra: flOk ? { min: Math.min(...flAges), max: Math.max(...flAges) } : undefined });

  return { reports: n, growers: new Set(posted.map((p) => p.grower)).size, tiles };
}
