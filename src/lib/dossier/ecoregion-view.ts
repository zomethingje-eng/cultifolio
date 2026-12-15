/**
 * Round 277 (UX-4's round 112): what a species page says of the ecoregions its wild records fall in, from the climate's
 * tally (`climate.ecoregions`: the envelope's cells by RESOLVE Ecoregions 2017 polygon, the coast's cells by the polygon
 * covering most of each) and the map's names table (src/lib/dossier/ecoregions.json).
 *
 * The floor (the owner's decision of 15 December, row 12): an ecoregion is named only where it holds at least a tenth of
 * the page's places and at least two of them, so a record near a border, placed to within 10 km, cannot name one. The
 * places are the climate's own unit, the grid's cells that hold a wild record, each once, so the counts here sum to the
 * climate's. A page where none reaches a tenth names none: "Spread across 58 ecoregions. None holds a tenth of its
 * places." Names are the map's own, letter for letter, and the biome is the map's biome for each ecoregion.
 */
export const ECO_FLOOR = { share: 0.1, places: 2 } as const;
/** How many the section names before "and N more" (the rest open in place). */
export const ECO_NAMED = 3;

export interface EcoregionTally { by: ReadonlyArray<readonly [number, number]>; outside: number; ice?: number; map?: string }
export interface EcoregionTable { source: string; read: string; ecoregions: ReadonlyArray<readonly [number, string, number, string]> }

export interface EcoregionView {
  /** The places the climate counts: the cells in an ecoregion and those outside every one. */
  places: number;
  /** How many ecoregions hold a place. */
  count: number;
  /** Those over the floor, most places first, each with its biome. */
  named: Array<{ name: string; biome: string; n: number }>;
  /** The ecoregions under the floor, counted together and never named. */
  under: { count: number; places: number };
  /** Places in no polygon: the sea beside a coast, a lake; and Rock and Ice's where they do not reach the floor. */
  outside: number;
  /** Places on the map's Rock and Ice where they reach the floor (never an ecoregion, never a biome); else 0. */
  ice: number;
  /** The biomes over the floor, most places first; the others counted. */
  biomes: Array<{ name: string; n: number }>;
  biomesUnder: number;
  /** The day the map was read onto the grid that made the tally (else the names table's), for the line. */
  read: string;
}

const passes = (n: number, places: number) => n >= ECO_FLOOR.places && n / places >= ECO_FLOOR.share;

export function ecoregionView(t: EcoregionTally | null | undefined, table: EcoregionTable): EcoregionView | null {
  if (!t) return null;
  const names = new Map(table.ecoregions.map((e) => [e[0], e]));
  const ice = t.ice ?? 0;
  const places = t.by.reduce((a, [, n]) => a + n, 0) + t.outside + ice;
  const iceNamed = passes(ice, places);
  if (!places) return null;
  const named: EcoregionView['named'] = [];
  const under = { count: 0, places: 0 };
  const biome = new Map<string, number>();
  for (const [id, n] of t.by) {
    const e = names.get(id);
    // An id the table does not hold is not named (a tally of another map); its places stay counted, under the floor.
    if (e) biome.set(e[3], (biome.get(e[3]) ?? 0) + n);
    if (e && passes(n, places)) named.push({ name: e[1], biome: e[3], n });
    else { under.count++; under.places += n; }
  }
  const bs = [...biome].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const biomes = bs.filter(([, n]) => passes(n, places)).map(([name, n]) => ({ name, n }));
  // The day is the grid's, which made the tally (its `map` carries it); a tally from before it did, the names table's.
  const read = /; read (\d{4}-\d{2}-\d{2})$/.exec(t.map ?? '')?.[1] ?? table.read;
  return { places, count: t.by.length, named, under, outside: t.outside + (iceNamed ? 0 : ice), ice: iceNamed ? ice : 0, biomes, biomesUnder: bs.length - biomes.length, read };
}
