/**
 * Round 283: `--fill ecoregions` (the coordinator's question of 15 December: round 277's tally on every page without a
 * build of every page). The tally needs the cells the page's climate rests on, and a dossier keeps only how many there
 * are (`climate.cells`): restricted records' positions are not stored, nor which records were placed to within 10 km.
 * So the fill derives each page again as the dry run does (offline, from the download, the climate grid and the POWER
 * cache, sending nothing), and takes from that derivation only `climate.ecoregions`, and only where its climate is the
 * page's: the same cells, the same records and the same typical cell. Then the cells tallied are the ones the page was
 * built on. Where they are not (the download has moved on, the page came by GBIF's API, a POWER cell is not cached), the
 * page is left as it is, counted by why, and shows no line (round 277: no tally, no line).
 */
import type { Dossier } from './schema';

type Climate = Dossier['climate'];
type Ok = Extract<Climate, { status: 'ok' }>;

export type EcoFillWhy =
  | 'written'
  | 'unchanged'
  | 'no climate'
  | 'coarse'
  | 'not derived'
  | 'cells differ'
  | 'records differ'
  | 'typical cell differs';

/** The reasons a page is left as it is, in the order the fill's line gives them. */
export const ECO_FILL_LEFT: readonly EcoFillWhy[] = ['no climate', 'coarse', 'not derived', 'cells differ', 'records differ', 'typical cell differs'];

const ok = (c: Climate | undefined): c is Ok => c?.status === 'ok';

/**
 * The page with the derived tally, or why it is left: `prev` is the dossier on disk, `derived` the climate derived for it
 * now. The tally goes where a build puts it, before `src`, so a later build of the page writes the same bytes; nothing
 * else in the page changes.
 */
export function ecoregionFillOf<D extends Pick<Dossier, 'climate'>>(prev: D, derived: Climate | undefined): { why: EcoFillWhy; page?: D } {
  const p = prev.climate;
  if (!ok(p)) return { why: 'no climate' };
  if (p.coarse) return { why: 'coarse' };
  if (!ok(derived) || derived.coarse || !derived.ecoregions) return { why: 'not derived' };
  if (derived.cells !== p.cells) return { why: 'cells differ' };
  if (derived.records !== p.records) return { why: 'records differ' };
  if (derived.cell !== p.cell) return { why: 'typical cell differs' };
  if (JSON.stringify(p.ecoregions) === JSON.stringify(derived.ecoregions)) return { why: 'unchanged' };
  const climate: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) {
    if (k === 'ecoregions') continue;
    if (k === 'src') climate.ecoregions = derived.ecoregions;
    climate[k] = v;
  }
  if (!('ecoregions' in climate)) climate.ecoregions = derived.ecoregions;
  return { why: 'written', page: { ...prev, climate: climate as Ok } };
}

export type EcoFillCounts = Record<EcoFillWhy, number> & { read: number };

export const ecoFillCounts = (): EcoFillCounts => ({ read: 0, written: 0, unchanged: 0, 'no climate': 0, coarse: 0, 'not derived': 0, 'cells differ': 0, 'records differ': 0, 'typical cell differs': 0 });

/** The fill's last line: what was written, what already held it, and each reason a page was left. */
export function ecoFillLine(c: EcoFillCounts, map: string): string {
  const left = ECO_FILL_LEFT.filter((w) => c[w]).map((w) => `${c[w]} ${w}`);
  return `--fill ecoregions (${map}): ${c.read} pages read, ${c.written} written with their tally, ${c.unchanged} already holding it; left as they are: ${left.length ? left.join(', ') : 'none'}.`;
}
