/**
 * The page of plants recorded in flower in a region in a month (round 451): its words, which are the reviewer's (reply 147). "In flower" alone
 * would say what is in flower now, which nobody here knows; the page says what was recorded, over all years, and which kind of none it has.
 */
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;
export const monthSlug = (m: number): string => MONTH_NAMES[m].toLowerCase();
/** 0 to 11 from "april", else null. */
export const monthOf = (s: string | null | undefined): number | null => { const m = MONTH_NAMES.findIndex((x) => x.toLowerCase() === (s ?? '').toLowerCase()); return m < 0 ? null : m; };
const fmt = (n: number) => n.toLocaleString('en-GB');
export const flowerHead = (region: string, m: number): string => `Recorded in flower in ${region} in ${MONTH_NAMES[m]}`;

/** What stands under the head: how many of the region's plants the month's list is taken from, and what it leaves unsaid. */
export function flowerSaid(o: { region: string; month: number; native: number; enough: number; n: number }): string {
  const month = MONTH_NAMES[o.month];
  if (!o.native) return `This reference has no flowering plant that Kew gives as native to ${o.region}.`;
  if (!o.enough) return `No plant native here has enough records to say. Of the ${fmt(o.native)} flowering plants here that Kew gives as native to ${o.region}, none has 10 or more flowering observations there.`;
  if (!o.n && o.enough === 1) return `The one plant with enough records here was not recorded in flower often enough in ${month} to be listed.`;
  if (!o.n) return `None of the ${fmt(o.enough)} plants with enough records here was recorded in flower often enough in ${month} to be listed.`;
  const these = o.n === 1 ? 'This one has' : `These ${fmt(o.n)} have`;
  return `Of the ${fmt(o.native)} flowering plants here that Kew gives as native to ${o.region}, ${fmt(o.enough)} ${o.enough === 1 ? 'has' : 'have'} 10 or more flowering observations there. ${these} at least two of them, and at least one in twenty, in ${month}, all years together. A plant not listed may still be in flower.`;
}
export const flowerFew = (o: { native: number; enough: number }): string => { const k = o.native - o.enough; return k > 0 ? `${fmt(k)} more native ${k === 1 ? 'plant has' : 'plants have'} too few records there to say.` : ''; };
export const FLOWER_ORDER = 'Most observed first. That is how often people photographed a plant, not how common it is.';
export const flowerWide = (region: string): string => `One list for all of ${region}: the month can differ from place to place.`;
