/**
 * Round 432 (an outside review): the plants that bear spores, not flowers and seed, by their family. The families are the
 * fern, horsetail, whisk fern, quillwort, spikemoss and clubmoss families of Kew's file (WCVP, `wcvp_names.csv`), under the
 * names and in the breadth it gives them: 23 have pages here (2,133 of them on 27 December 2026); Cystodiaceae and
 * Saccolomataceae are in the file with no page yet. Kew's Polypodiaceae and Aspleniaceae hold families that the Pteridophyte
 * Phylogeny Group splits off (PPG I, Journal of Systematics and Evolution 54, 2016, the classification of ferns and
 * lycophytes); the names here are Kew's, since a page's family is.
 */
export const SPORE_FAMILIES: ReadonlySet<string> = new Set('Aspleniaceae Cyatheaceae Cystodiaceae Dennstaedtiaceae Dipteridaceae Equisetaceae Gleicheniaceae Hymenophyllaceae Hypodematiaceae Isoetaceae Lindsaeaceae Lonchitidaceae Lycopodiaceae Marattiaceae Marsileaceae Matoniaceae Ophioglossaceae Osmundaceae Polypodiaceae Psilotaceae Pteridaceae Saccolomataceae Salviniaceae Schizaeaceae Selaginellaceae'.split(' '));
export const isSporePlant = (family: string | null | undefined): boolean => !!family && SPORE_FAMILIES.has(family);
