/**
 * The ways into a collection (round 119; MYPLANTS 27 a): the empty My plants page shows the second and third as large
 * rows under its own "Add your first plant" (round 274), and the top bar's "+" on a phone opens all four. One list,
 * so the two cannot disagree.
 */
export interface Way {
  href: string;
  title: string;
  /** One line under the title. */
  sub: string;
  /** The sign drawn beside it: plus, camera, list or seed. */
  sign: 'plus' | 'camera' | 'list' | 'seed';
}

export const WAYS: readonly Way[] = [
  { href: '/plants/new', title: 'Add a plant', sub: 'Type its name. Half a minute.', sign: 'plus' },
  { href: '/plants/walk', title: 'Photo walk', sub: 'A shelf at a time: photograph, name, next.', sign: 'camera' },
  { href: '/plants/import', title: 'Import a list', sub: 'Paste names, or a spreadsheet saved as CSV.', sign: 'list' },
  { href: '/propagation/new', title: 'New batch', sub: 'A batch of seed, spores, cuttings or a graft, counted as it grows.', sign: 'seed' }
];

/**
 * The ways in from a species page (round 184, the review hand-off's 68.11): "Add a plant" and "Sow seed" carry the
 * species and its GBIF key, as the page's own button does, and the first says which species ("Add Lithops lesliei").
 * Round 221 (the review hand-off's 84.7): a batch is "New batch" everywhere else; on a species page, where seed of that
 * species is what it starts, it keeps the natural verb, "Sow seed"; round 432: "Sow spores" of a plant that bears them.
 */
export function waysFor(species: { name: string; gbif?: number | null; spore?: boolean } | null): readonly Way[] {
  if (!species) return WAYS;
  const q = `species=${encodeURIComponent(species.name)}${species.gbif != null ? `&key=${species.gbif}` : ''}`;
  return WAYS.map((w) => (w.href === '/plants/new' ? { ...w, href: `/plants/new?${q}`, title: `Add ${species.name}` } : w.href === '/propagation/new' ? { ...w, href: `/propagation/new?${q}${species.spore ? '&method=spore' : ''}`, title: species.spore ? 'Sow spores' : 'Sow seed' } : w));
}

/**
 * The empty page's other ways to start (round 274, UX-5 6.1): a photo walk and an import. "Add your first plant" is
 * the page's own main button above them, and a batch is for a grower who has begun.
 */
export const OTHER_WAYS = WAYS.slice(1, 3);
