/**
 * The last medium the grower set, offered for the next plant ("Same as 2026-0011"; round 138, GROWERS 32 a). Kept as a
 * setting of the collection, as the last space used is, with the plant's number it was set on.
 */
import { readSetting, writeSetting } from '$lib/ui/stored';
import { fromFlat, isSet, toFlat, type Medium } from '$core/medium';

const KEY = 'cultifolio.lastMedium';

export function rememberMedium(no: string, m: Medium): void {
  if (!isSet(m)) return;
  writeSetting(KEY, 'collection', JSON.stringify({ no, m: toFlat(m) }));
}

export function lastMedium(): { no: string; m: Medium } | null {
  try {
    const raw = readSetting(KEY, 'collection');
    if (!raw) return null;
    const v = JSON.parse(raw) as { no?: unknown; m?: unknown };
    if (typeof v.no !== 'string' || !v.m || typeof v.m !== 'object') return null;
    const m = fromFlat(v.m as never);
    return isSet(m) ? { no: v.no, m } : null;
  } catch {
    return null;
  }
}
