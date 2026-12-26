/**
 * Round 415 (Design's reply 25): what a place's page says at its head, for a reader who came to see what is native where they
 * live. Whose word "native" is, that the list is not all Kew lists there, and that it is a list and not advice. Round 417
 * (the reviewer's reply 114): Kew's number is of the species still native there (`KEW_LEFT_OUT` says what it leaves out, at the
 * page's foot); a species native somewhere in a region may be native in all of it, so the page says only that it need not be near.
 */
const fmt = (n: number) => n.toLocaleString('en-GB');
export const KEW_LEFT_OUT = "Species Kew marks extinct or doubtful in a region are not counted there. Kew's number includes the hybrids it names.";
export function nativeWords(place: string, kew: number, held: number, wide = false): string[] {
  if (!held) return [`Kew's World Checklist lists ${kew ? fmt(kew) : 'no'} species as native to ${place.replace(/\.$/, '')}.${kew ? ' This reference has a page for none of them yet.' : ''}`];
  return [
    `Native to ${place}, by Kew's World Checklist. Kew lists ${fmt(kew)} species still native there; this reference has ${fmt(held)} so far.`,
    `Native somewhere in ${wide ? 'this area' : place}, not necessarily near you. The site says where each grows wild, not what to plant.`
  ];
}
