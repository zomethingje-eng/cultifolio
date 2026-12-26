/**
 * Round 415 (Design's reply 25): what a place's page says at its head, for a reader who came to see what is native where they
 * live. Whose word "native" is, that the list is not all Kew lists there, and that it is a list and not advice.
 */
const fmt = (n: number) => n.toLocaleString('en-GB');
export function nativeWords(place: string, kew: number, held: number): string[] {
  if (!held) return [`Kew's World Checklist lists ${kew ? fmt(kew) : 'no'} species as native to ${place.replace(/\.$/, '')}. This reference has a page for none of them yet.`];
  return [
    `Native to ${place}, by Kew's World Checklist. Kew lists ${fmt(kew)} species there; this reference has ${fmt(held)} so far.`,
    `Native somewhere in ${place}, not everywhere in it. The site says where each grows wild, not what to plant.`
  ];
}
