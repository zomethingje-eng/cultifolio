/**
 * Plants with the longest held first (round 436): by the day acquired, then by number. A plant with no day comes after
 * those with one, since how long it has been held is not said. "From one of your plants" on Growers offered the first
 * eight by number, which for a collection imported on one day says nothing of how long each was grown.
 */
export function longestHeld<A extends { id: string; acc?: string | null; acquired?: string | null }>(plants: readonly A[]): A[] {
  const no = (a: A) => a.acc ?? a.id;
  return [...plants].sort((a, b) => {
    const x = a.acquired || '9999', y = b.acquired || '9999';
    return x < y ? -1 : x > y ? 1 : no(a).localeCompare(no(b), undefined, { numeric: true });
  });
}
