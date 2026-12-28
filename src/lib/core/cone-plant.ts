/**
 * Round 436 (an outside review): the plants that bear cones or bare seed and no flowers, by their family as Kew's file names it: the
 * conifers, the cycads, the ginkgo, and Ephedra, Gnetum and Welwitschia. iNaturalist's "flowering" is not of them, so their pages
 * give no flowering time, as a fern's gives none (`spore-plant.ts`). They are grown from seed, so nothing said of seed changes: this
 * test is its own. 890 pages on 28 December 2026.
 */
export const CONE_FAMILIES: ReadonlySet<string> = new Set('Araucariaceae Cephalotaxaceae Cupressaceae Cycadaceae Ephedraceae Ginkgoaceae Gnetaceae Pinaceae Podocarpaceae Sciadopityaceae Stangeriaceae Taxaceae Welwitschiaceae Zamiaceae'.split(' '));
export const isConePlant = (family: string | null | undefined): boolean => !!family && CONE_FAMILIES.has(family);
