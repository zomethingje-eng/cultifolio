/** Words the browse pages share (round eighty-seven). */
export const REGIONS_CITED_PAGE = "Regions: TDWG's World Geographical Scheme for Recording Plant Distributions, 2nd edition (Brummitt 2001); their shapes on this site are put together from Natural Earth's states and provinces (public domain).";
/**
 * Round 404: the line by a list in the order "coldest record low first". A low is read at one typical spot anywhere in the
 * range, which a region's page does not show, and those that read warm or rest on too few records for a zone have no rank
 * and follow (`lowParts`). `regions`: the names ticked; `only`: the species are native there alone, so the spot is there.
 * Round 412: the line says first what the list is, since "that spot can be outside Angola" still left two readers asking
 * how a low read in Ontario came first in Angola. Round 413: "a low read anywhere in their range" could be read as the range's lowest.
 */
export function lowOrderWords(regions: readonly string[], only: boolean, last: number, placed: number): string {
  const there = regions.length === 1 ? regions[0] : 'the regions chosen';
  const after = !last ? '' : last >= placed ? ' All of these read warm or rest on fewer than 12 wild spots.'
    : last === 1 ? ' The one that reads warm or rests on fewer than 12 wild spots comes after the others.'
    : ` The ${last.toLocaleString('en-GB')} that read warm or rest on fewer than 12 wild spots come after the others.`;
  const what = !regions.length || only ? "Each record low is read at one typical spot in the species' range."
    : `These are plants native to ${there}, in the order of their record low. Each low is read at one typical spot in the plant's whole range, which can be outside ${there}.`;
  return `${what}${after}`;
}
