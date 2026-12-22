/**
 * Round 360: the front page's example of a fixed sentence, cut into what was read from a source and what was written once.
 * The sentence is the species page's own (`habitatBrief`'s first), so the two pages cannot say it differently.
 */
import { habitatBrief, firstSentence, type BriefIn } from '$lib/ui/ref/brief';
import type { Units } from '$core/units';

export type Seg = { t: string; k?: 'name' | 'fig' | 'place' };
export function sentenceSegs(b: BriefIn, u: Units): Seg[] {
  const whole = habitatBrief(b, u);
  if (!whole) return [];
  const out: Seg[] = [];
  for (const r of firstSentence(whole.runs).first) {
    if (r.i) { out.push({ t: r.t, k: 'name' }); continue; }
    if (r.b) { out.push({ t: r.t, k: 'fig' }); continue; }
    let rest = r.t;
    const spot = b.spot ? rest.indexOf(b.spot) : -1;
    if (b.spot && spot >= 0) { out.push({ t: rest.slice(0, spot) }, { t: b.spot, k: 'place' }); rest = rest.slice(spot + b.spot.length); }
    const y = /^(.*\b(?:over|in) )(\d+)( years.*)$/s.exec(rest);
    if (y) out.push({ t: y[1] }, { t: y[2], k: 'fig' }, { t: y[3] });
    else out.push({ t: rest });
  }
  return out.filter((s) => s.t);
}
