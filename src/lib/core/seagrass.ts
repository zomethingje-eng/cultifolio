/**
 * Round 436 (an outside review): the flowering plants that grow under the sea, by their family and genus. Their records lie on the
 * coast and in shallow water, and the grid cells read there are of the land beside them: a height above the sea, a hardiness zone, the
 * light under an open sky and the rock of the shore were shown as the habitat of a plant that is under water. So such a page has no
 * habitat climate, nor anything worked out from one, and its reason says why.
 *
 * Which plants: Kew's families Zosteraceae, Posidoniaceae and Cymodoceaceae, which hold seagrasses alone, and the three genera of
 * Hydrocharitaceae that grow in the sea (den Hartog and Kuo, Taxonomy and Biogeography of Seagrasses, 2006). The rest of
 * Hydrocharitaceae grow in fresh water, and Ruppia in inland and brackish water: they keep theirs, and so do mangroves, which
 * stand in the air. 17 pages on 28 December 2026.
 */
const SEA_FAMILIES: ReadonlySet<string> = new Set(['Zosteraceae', 'Posidoniaceae', 'Cymodoceaceae']);
const SEA_GENERA: ReadonlySet<string> = new Set(['Halophila', 'Thalassia', 'Enhalus']);

export const isSeagrass = (family: string | null | undefined, name: string): boolean =>
  !!family && (SEA_FAMILIES.has(family) || (family === 'Hydrocharitaceae' && SEA_GENERA.has(name.split(' ')[0])));

/** The climate's reason, in the species file and on every page that gives one ("None can be derived: …"). */
export const SEAGRASS_WHY = 'this is a seagrass, which grows under the sea, and the habitat climates here are read from maps of the air over land';

type Page = {
  name: { scientific: string; family?: string };
  climate: { status: string; detail?: string };
  hardiness?: unknown;
  koppen?: unknown;
  upstream: Record<string, { status: string; at: string; detail?: string } | undefined>;
};
/**
 * The page without its habitat climate, where it is a seagrass's; else the page itself. The server and the export give every page
 * through it, the fill writes it (`--fill seagrass`), and a build reads no climate for one. `at`: the fill's time; as served, the reading's own.
 */
export function withoutSeaClimate<D>(d: D, at?: string): D {
  const p = d as unknown as Page;
  if (!isSeagrass(p.name.family, p.name.scientific) || (p.climate.status === 'none' && p.climate.detail === SEAGRASS_WHY)) return d;
  const { hardiness: _h, koppen: _k, ...rest } = p, { 'climate.extremes': _x, ...upstream } = p.upstream;
  return { ...rest, climate: { status: 'none', detail: SEAGRASS_WHY }, upstream: { ...upstream, climate: { status: 'none', at: at ?? p.upstream.climate?.at ?? '', detail: SEAGRASS_WHY } } } as unknown as D;
}
