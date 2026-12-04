/**
 * Which hemisphere a page's habitat year is read in (round 180, the pipeline's part of the review hand-off's round 68:
 * "Seasons are in the wrong hemisphere on species that span the equator"). Until now the map's marker came first (the
 * densest part of the records, `centroid`), so a species whose marker sits north of the equator and whose climate was
 * read at cells south of it had its seasons printed for the wrong half of the year: the figures are the cells', and so
 * is the year. Now the climate's typical cell (`climate.at`, chosen among the cells the climate kept) decides; the
 * marker only where the page has no habitat climate. The build lists every page where the two disagree (`--index`).
 */
type Pagey = { centroid?: { lat: number } | null; climate?: { status?: string; at?: { lat: number } | null } | null };

/** The latitude the habitat year is read at: the climate's typical cell, else the map's marker, else null. */
export function habitatLatOf(d: Pagey): number | null {
  const c = d.climate;
  if (c?.status === 'ok' && c.at && Number.isFinite(c.at.lat)) return c.at.lat;
  const m = d.centroid?.lat;
  return typeof m === 'number' && Number.isFinite(m) ? m : null;
}

/** True where the map's marker and the climate's typical cell lie on opposite sides of the equator. */
export function hemispheresDisagree(d: Pagey): boolean {
  const c = d.climate;
  const a = c?.status === 'ok' ? c.at?.lat : undefined;
  const m = d.centroid?.lat;
  return typeof a === 'number' && typeof m === 'number' && a !== 0 && m !== 0 && Math.sign(a) !== Math.sign(m);
}
