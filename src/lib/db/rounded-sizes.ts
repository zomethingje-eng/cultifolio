/** The sizes our rounding changed, found in the collection's log and put back when the grower says so (round 413; `$core/rounded-sizes`). */
import { collection, vault } from './open';
import { MEASURES, type PlantEvent } from './types';
import { couldBeRounded, roundedIn, type Rounded } from '$core/rounded-sizes';

const KEYS: ReadonlySet<string> = new Set([...MEASURES.filter((m) => m.unit === 'mm').map((m) => m.k), 'pot']);
export interface RoundedSize extends Rounded { event: string; acc: string; day: string }
export const sizeKeyOf = (x: { event: string; key: string }) => `${x.event}/${x.key}`;

/** Sizes the grower was offered and left, or put back and undid: by line and size, on this device. */
const LEFT = 'cultifolio.sizesLeft';
const left = (): Set<string> => { try { const v = JSON.parse(localStorage.getItem(LEFT) ?? '[]'); return new Set(Array.isArray(v) ? v : []); } catch { return new Set(); } };
export function leaveSizes(xs: readonly RoundedSize[]): void {
  try { localStorage.setItem(LEFT, JSON.stringify([...new Set([...left(), ...xs.map(sizeKeyOf)])])); } catch { /* offered again on the next visit */ }
}

const lines = (): PlantEvent[] => collection.accessions.flatMap((a) => collection.events(a.id)).filter((e) => (e.t === 'measure' || e.t === 'repot') && !!e.measures);
export async function findRoundedSizes(): Promise<RoundedSize[]> {
  const skip = collection.unapplied;
  const no = left(), out: RoundedSize[] = [];
  for (const e of lines()) {
    // Only a line holding a whole tenth of an inch has its log read: a collection kept in millimetres reads next to none.
    if (!Object.entries(e.measures!).some(([k, v]) => KEYS.has(k) && couldBeRounded(v))) continue;
    for (const x of roundedIn(await vault.changesOf('event', e.id), KEYS, skip)) {
      const s = { ...x, event: e.id, acc: e.acc, day: e.d };
      if (e.measures![x.key] === x.to && !no.has(sizeKeyOf(s))) out.push(s);
    }
  }
  return out;
}

/** Writes `to` over `from` on each line that still holds it, in one commit. Returns those written. */
async function write(xs: readonly RoundedSize[], way: 'back' | 'undo'): Promise<RoundedSize[]> {
  const by = new Map<string, RoundedSize[]>();
  for (const x of xs) by.set(x.event, [...(by.get(x.event) ?? []), x]);
  const done: RoundedSize[] = [], writes: Array<{ kind: 'event'; id: string; fields: Record<string, unknown> }> = [];
  for (const e of lines()) {
    const m = { ...e.measures! };
    const here = (by.get(e.id) ?? []).filter((x) => m[x.key] === (way === 'back' ? x.to : x.from));
    if (!here.length) continue;
    for (const x of here) m[x.key] = way === 'back' ? x.from : x.to;
    writes.push({ kind: 'event', id: e.id, fields: { measures: m } });
    done.push(...here);
  }
  if (writes.length) await collection.putWith('event', writes[0].id, writes[0].fields, [], writes.slice(1));
  return done;
}
export const putSizesBack = (xs: readonly RoundedSize[]): Promise<RoundedSize[]> => write(xs, 'back');
export async function undoSizes(xs: readonly RoundedSize[]): Promise<void> { leaveSizes(xs); await write(xs, 'undo'); }
