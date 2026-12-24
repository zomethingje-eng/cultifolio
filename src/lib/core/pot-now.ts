/**
 * The pot a plant is in now (round 394): the newest statement of it, with its day. Two places say a pot: a Repotted line's
 * size (`measures.pot`, in millimetres) or its pot in words, and the plant's own "Pot". They disagreed, since a new size
 * on a line left the plant's own as it was. Neither is written over: the newer is shown, and the older is said beside it.
 */
import { hlcCompare } from './hlc';

export interface PotLine { id: string; t: string; d: string; measures?: Record<string, number> | null; medPot?: string | null }
export interface PotSaid { text: string; d: string | null; repot: boolean }
/** `on` and `at`: the day and the stamp the plant's own pot was last set; `lineAt`: the stamp of a line's, for two said on one day. */
export function potNow(
  own: { pot: string | null | undefined; on: string | null; at?: string | null },
  lines: readonly PotLine[], len: (mm: number) => string, lineAt: (id: string) => string | null = () => null
): { now: PotSaid | null; before: PotSaid | null } {
  const said: Array<PotSaid & { at: string | null }> = [];
  const words = own.pot?.trim() || '';
  for (const e of lines) {
    if (e.t !== 'repot') continue;
    const mm = e.measures?.pot, w = e.medPot?.trim() || '';
    const text = [typeof mm === 'number' ? len(mm) : '', w].filter(Boolean).join(', ');
    if (text) said.push({ text, d: e.d, repot: true, at: lineAt(e.id) });
  }
  // The plant's own pot in a repot line's words is that line's statement, not a second one.
  if (words && !lines.some((e) => e.t === 'repot' && e.medPot?.trim() === words)) said.push({ text: words, d: own.on, repot: false, at: own.at ?? null });
  said.sort((a, b) => (b.d ?? '').localeCompare(a.d ?? '') || (a.at && b.at ? hlcCompare(b.at, a.at) : Number(b.repot) - Number(a.repot)));
  const strip = (x?: PotSaid): PotSaid | null => (x ? { text: x.text, d: x.d, repot: x.repot } : null);
  const now = strip(said[0]);
  return { now, before: strip(said.find((x) => x.text !== now?.text)) };
}
/** "110 mm, repotted 2026-12-24"; "9 cm, recorded 2026-12-01". */
export const potWords = (p: PotSaid): string => `${p.text}${p.d ? `, ${p.repot ? 'repotted' : 'recorded'} ${p.d}` : ''}`;
