/**
 * The nearest-first rule, in points (GROWERS 36): the same setting 2, both indoors or both outside 1; the same hemisphere
 * 1; round 187 (65.2): the same USDA zone as the one the reader states with their grower's name 1, a zone either side
 * half a point. A zone is only compared where both sides stated one.
 *
 * Round 411: a plant grown indoors in winter and outside in summer has half a year in common with either kind of reader, so
 * its setting counts half a point, and the reason names the season it has in common. The reader's own setting is read from
 * where their plant stands today, which cannot say that it moves: only a grower's report says so, and no reader is given
 * the setting by guess (rule 3). Worked out on the device; the reader's conditions are sent nowhere. Pure.
 */
import type { Report } from './report';

const OUTSIDE = new Set(['outdoors', 'greenhouse', 'coldframe']);
const zone = (s: string | null | undefined) => (s && /^(\d{1,2})([ab]?)$/.test(s) ? Number(s.replace(/[ab]$/, '')) : null);

export type Mine = { setting: string | null; hemisphere: 'north' | 'south' | null; usda?: string | null };

export function nearness(r: Report, mine: Mine): { points: number; why: string[] } {
  const why: string[] = [];
  let points = 0;
  if (mine.setting) {
    const out = OUTSIDE.has(mine.setting);
    if (r.setting === mine.setting) { points += 2; why.push('same setting'); }
    else if (r.setting === 'seasons') { points += 0.5; why.push(out ? 'outside too, in summer' : 'indoors too, in winter'); }
    else if (OUTSIDE.has(r.setting) === out) { points += 1; why.push(out ? 'both outside' : 'both indoors'); }
  }
  if (mine.hemisphere && r.hemisphere === mine.hemisphere) { points += 1; why.push('same hemisphere'); }
  const mz = zone(mine.usda), rz = zone(r.climate?.usda);
  if (mz != null && rz != null) { if (mz === rz) { points += 1; why.push('same zone'); } else if (Math.abs(mz - rz) === 1) { points += 0.5; why.push('a zone either side'); } }
  return { points, why };
}
