/**
 * The counts across a species' live reports (round 139; GROWERS round 33 d). Every figure says what it is a count of
 * (rule 1): a tile counts only the reports that hold its field, and says how many that is. A tie for "most common" shows
 * every value tied. Helpful marks are in no tile. The species page shows the tiles from the third report (`SHOW_FROM`);
 * below that, the cards alone. Pure.
 */
import type { Report, Setting } from './report';
import { SETTINGS, CAUSES } from './report';

export const SHOW_FROM = 3;

export interface Posted {
  report: Report;
  /** The grower's id: "N reports from M growers" counts them. */
  grower: string;
}

export interface Tile {
  /** The tile's name, as the page heads it. */
  name: 'Setting' | 'Medium' | 'Watered' | 'Longest held' | 'Coldest night come through' | 'Lost';
  /** The figure: words or a number the page formats (the coldest in °C, the page's unit applied). */
  value: string | number | string[] | null;
  /** How many reports hold the field, and of how many. */
  holding: number;
  of: number;
  /** The words under the figure, in the page's order: "4 of 7", the others with their counts. */
  under: Array<{ label: string; n: number }>;
  /** Watered's middle and range, and the like. */
  extra?: Record<string, number>;
}

const settingLabel = (s: Setting) => SETTINGS.find((x) => x.k === s)?.label ?? s;
const STEP_LABEL: Record<string, string> = { all: 'all mineral', most: 'mostly mineral', half: 'half mineral', some: 'some mineral', none: 'no mineral' };
const causeLabel = (c: Report['cause']) => (typeof c === 'string' ? CAUSES.find((x) => x.k === c)?.label ?? c : c ? c.other : 'not said');

/** The values counted, most first, then by their words: every value tied at the top is the figure. */
function tally<T extends string>(values: readonly T[]): { top: T[]; counts: Array<{ k: T; n: number }> } {
  const m = new Map<T, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  const counts = [...m].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n || (a.k < b.k ? -1 : 1));
  const best = counts[0]?.n ?? 0;
  return { top: counts.filter((c) => c.n === best).map((c) => c.k), counts };
}
const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function counts(posted: readonly Posted[]): { reports: number; growers: number; tiles: Tile[] } {
  const all = posted.map((p) => p.report);
  const n = all.length;
  const tiles: Tile[] = [];

  const st = tally(all.map((r) => r.setting));
  tiles.push({ name: 'Setting', value: st.top.map(settingLabel), holding: n, of: n, under: st.counts.map((c) => ({ label: settingLabel(c.k), n: c.n })) });

  const med = all.filter((r) => r.medium);
  const steps = tally(med.map((r) => r.medium!.step));
  const parts = tally(med.flatMap((r) => [...new Set(r.medium!.parts ?? [])]));
  tiles.push({ name: 'Medium', value: med.length ? steps.top.map((s) => STEP_LABEL[s] ?? s) : null, holding: med.length, of: n, under: [...steps.counts.map((c) => ({ label: STEP_LABEL[c.k] ?? c.k, n: c.n })), ...parts.top.slice(0, 2).map((p) => ({ label: `${p} named`, n: parts.counts.find((c) => c.k === p)!.n }))] });

  const wat = all.filter((r) => r.watered).map((r) => r.watered!.medianDays);
  tiles.push({ name: 'Watered', value: wat.length ? median(wat) : null, holding: wat.length, of: n, under: [], extra: wat.length ? { min: Math.min(...wat), max: Math.max(...wat) } : undefined });

  const held = all.filter((r) => r.status.ageMonths != null).map((r) => r.status.ageMonths!);
  tiles.push({ name: 'Longest held', value: held.length ? Math.max(...held) : null, holding: held.length, of: n, under: [] });

  const cold = all.filter((r) => r.cold?.cameThrough).map((r) => r.cold!.cameThrough!.lowC);
  tiles.push({ name: 'Coldest night come through', value: cold.length ? Math.min(...cold) : null, holding: cold.length, of: n, under: [] });

  const lost = all.filter((r) => r.kind === 'loss');
  const causes = tally(lost.map((r) => causeLabel(r.cause)));
  tiles.push({ name: 'Lost', value: lost.length, holding: n, of: n, under: causes.counts.map((c) => ({ label: c.k, n: c.n })) });

  return { reports: n, growers: new Set(posted.map((p) => p.grower)).size, tiles };
}
