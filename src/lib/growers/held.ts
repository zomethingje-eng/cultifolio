/**
 * How long a report says its plant was held, in months (round 424): the age it gives; else the months from when it was got
 * to the day written, or to the month it was lost; else how long it says the plant stood where it grows, since a plant
 * that stood somewhere for 14 years was held for 14 at the least. Null where it says none of them. Used to order reports
 * and for the count "Longest held", never joined to the setting on a card (round 406). Pure.
 */
import type { Report } from './report';

const at = (m: string) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7));

export function heldMonths(r: Report | null | undefined): number | null {
  if (!r) return null;
  if (r.status?.ageMonths != null) return r.status.ageMonths;
  // Round 458: of a plant its grower no longer has, nothing says when it went, so the months to the day written are not counted.
  const until = r.status?.state === 'lost' ? r.status.lostMonth : r.status?.state === 'gone' ? null : r.written;
  if (r.since && until && at(until) >= at(r.since)) return at(until) - at(r.since);
  return r.stoodMonths ?? null;
}
