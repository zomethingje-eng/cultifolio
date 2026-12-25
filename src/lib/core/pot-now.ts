/**
 * The pot a plant is in now (round 394): the newest statement of it, with its day. Two places say a pot: a Repotted line's
 * size (`measures.pot`, in millimetres) or its pot in words, and the plant's own "Pot". They disagreed, since a new size
 * on a line left the plant's own as it was. Neither is written over: the newer is shown, and the older is said beside it.
 */
import { hlcCompare } from './hlc';
import { hlcWall } from './log';

export interface PotLine { id: string; t: string; d: string; measures?: Record<string, number> | null; medPot?: string | null }
export interface PotSaid { text: string; d: string | null; repot: boolean }
/** `on` and `at`: the day and the stamp the plant's own pot was last set; `lineAt`: the stamp of a line's, for two said on one day. */
export function potNow(
  own: { pot: string | null | undefined; on: string | null; at?: string | null },
  lines: readonly PotLine[], len: (mm: number) => string, lineAt: (id: string) => string | null = () => null
): { now: PotSaid | null; before: PotSaid | null } {
  const said: Array<PotSaid & { at: string | null; id?: string }> = [];
  const words = own.pot?.trim() || '';
  for (const e of lines) {
    if (e.t !== 'repot') continue;
    const mm = e.measures?.pot, w = e.medPot?.trim() || '';
    const text = [typeof mm === 'number' ? len(mm) : '', w].filter(Boolean).join(', ');
    if (text) said.push({ text, d: e.d, repot: true, at: lineAt(e.id), id: e.id });
  }
  // The plant's own pot in a repot line's words is that line's statement, not a second one. Said again after that line,
  // with another repotting between, it is a statement of its own (round 399): a pot put right to the words of an older line
  // was saved and never shown, since any line with the words, however old, stood for it. A line and the pot it set are one
  // commit, a second apart at most; a line whose own removal left the older one the newest stands as it did.
  const same = lines.filter((e) => e.t === 'repot' && e.medPot?.trim() === words);
  const newest = [...said].sort((a, b) => (b.d ?? '').localeCompare(a.d ?? '') || (a.at && b.at ? hlcCompare(b.at, a.at) : 0))[0];
  const again = !!own.at && !same.some((e) => newest?.id === e.id) && same.every((e) => { const at = lineAt(e.id); return !!at && hlcWall(own.at!) - hlcWall(at) > 1000; });
  if (words && (!same.length || again)) said.push({ text: words, d: own.on, repot: false, at: own.at ?? null });
  said.sort((a, b) => (b.d ?? '').localeCompare(a.d ?? '') || (a.at && b.at ? hlcCompare(b.at, a.at) : Number(b.repot) - Number(a.repot)));
  const strip = (x?: PotSaid): PotSaid | null => (x ? { text: x.text, d: x.d, repot: x.repot } : null);
  const now = strip(said[0]);
  return { now, before: strip(said.find((x) => x.text !== now?.text)) };
}
/** "110 mm, repotted 2026-12-24"; "9 cm, recorded 2026-12-01". */
export const potWords = (p: PotSaid): string => `${p.text}${p.d ? `, ${p.repot ? 'repotted' : 'recorded'} ${p.d}` : ''}`;
