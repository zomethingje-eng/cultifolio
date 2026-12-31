/**
 * The rows of "A climate like yours" (round 451): the table's species in a town's two groups, in order, with what each row says beside its
 * figures. Pure, on the server. The figures come back as the table holds them, in °C and mm; the page words them.
 */
import { groupOf, sameSeason, MARK, type LikeTable, type Town } from '$climate/like';
import { listsFor, unpack, type ListMarks } from '$dossier/list-marks';
import type { SeasonKey } from '$core/season-key';
import { habitatAt, keyAt, slugAt, type BrowseTable } from './table';
import { regionOfOrigin } from './tdwg';

export const LIKE_PAGE = 40;
export type LikeWhere = 'native' | 'naturalised' | 'invasive';
export interface LikeRow {
  slug: string; name: string; common: string | null;
  night: number; day: number; rain: number;
  /** Group B: the 10th and 90th percentiles of each. */
  range?: { night: [number, number]; day: [number, number]; rain: [number, number] };
  yr: SeasonKey | null;
  low: number | null;
  spots: number;
  /** What its page says against the figures. */
  outside?: 1; planted?: 1; high?: 1; sea?: 1;
  where?: LikeWhere;
}
export interface LikeAnswer { group: 'a' | 'b'; at: number; n: number; native: number; rows: LikeRow[]; /** The lists' read could not be had: no row can say a plant is naturalised, or a food. */ unread?: 1; /** What GloNAF's lists for the region say (reply 148, 2): which plants are invasive, only which are naturalised, or no list of it. */ lists?: 'invasive' | 'naturalised' | 'none' }

/** Whether each species is native to the region of code `code`, by its place in the browse table. */
export function nativeTo(t: Pick<BrowseTable, 'origins' | 'origin'>, code: string | null): (i: number) => boolean {
  if (!code) return () => false;
  const of = new Set(t.origins.flatMap((o, k) => (regionOfOrigin(o) === code ? [k] : [])));
  return (i) => t.origin[i].some((k) => of.has(k));
}

export function likeRows(like: LikeTable, t: BrowseTable, town: Town, marks: ListMarks | null, o: { region: string | null; group: 'a' | 'b'; at: number; nativeOnly?: boolean; size?: number }): LikeAnswer {
  const native = nativeTo(t, o.region), all: number[] = [];
  let natives = 0;
  for (let k = 0; k < like.at.length; k++) {
    if (groupOf(like, k, town) !== o.group) continue;
    const is = native(like.at[k]);
    if (is) natives++;
    if (is || !o.nativeOnly) all.push(k);
  }
  const yr = (k: number) => habitatAt(t, like.at[k]).yr, same = new Map(all.map((k) => [k, sameSeason(yr(k), like.wet[k], like.side[k], town)]));
  all.sort((a, b) => Number(same.get(b)) - Number(same.get(a)) || t.grown[like.at[b]] - t.grown[like.at[a]] || like.at[a] - like.at[b]);
  const food = unpack(marks?.food), gone = unpack(o.region ? marks?.naturalised[o.region] : ''), bad = unpack(o.region ? marks?.invasive[o.region] : '');
  const rows = all.slice(o.at, o.at + (o.size ?? LIKE_PAGE)).map((k): LikeRow => {
    const i = like.at[k], key = keyAt(t, i), m = like.marks[k], x = (v: number) => v / 10;
    const where: LikeWhere | null = native(i) ? 'native' : bad.has(key) ? 'invasive' : gone.has(key) ? 'naturalised' : null;
    return {
      slug: slugAt(t, i), name: t.name[i], common: t.common[i] || null, night: x(like.night[k]), day: x(like.day[k]), rain: like.rain[k],
      ...(o.group === 'b' ? { range: { night: [x(like.nightLow[k]!), x(like.nightHigh[k]!)], day: [x(like.dayLow[k]!), x(like.dayHigh[k]!)], rain: [like.rainLow[k]!, like.rainHigh[k]!] } } : {}),
      yr: yr(k), low: like.low[k] === null ? null : x(like.low[k]!), spots: like.spots[k],
      // The page says one of these at a time, the records outside Kew's words first (`rangeNote`, `foodNote`, `grownNote`).
      ...(m & MARK.outside ? { outside: 1 as const } : m & MARK.grown || food.has(key) ? { planted: 1 as const } : {}), ...(m & MARK.high ? { high: 1 as const } : {}), ...(m & MARK.sea ? { sea: 1 as const } : {}),
      ...(where ? { where } : {})
    };
  });
  return { group: o.group, at: o.at, n: all.length, native: natives, rows, ...(marks ? (o.region ? { lists: listsFor(marks, o.region) } : {}) : { unread: 1 as const }) };
}
