/**
 * Round 301: `--fill ground`, one pass of every page for the maps under its places (`ground.ts`). As round 283's fill,
 * each page is derived again as the dry run derives it (offline, sending nothing), and its figures are taken only where
 * the derived climate is the page's: the same cells, the same records and the same typical cell. Then "across its 83
 * places" counts the places the page itself says it has. The fill writes one tally file and no page: the figures are
 * list entries (round 291), joined to the page when it is served.
 */
import type { Dossier } from './schema';
import type { GroundLine, GroundWhy } from './ground';

type Climate = Dossier['climate'];
type Ok = Extract<Climate, { status: 'ok' }>;
const ok = (c: Climate | undefined): c is Ok => c?.status === 'ok';

/** Why a page takes no figures, or null where the derived climate is the page's (round 283's rule, unchanged). */
export function groundWhy(prev: Pick<Dossier, 'climate'> | null, derived: Climate | undefined, gotCells: boolean): GroundWhy | null {
  const p = prev?.climate;
  if (!ok(p)) return 'no climate';
  if (p.coarse) return 'coarse';
  if (!ok(derived) || derived.coarse || !gotCells) return 'not derived';
  if (derived.cells !== p.cells) return 'cells differ';
  if (derived.records !== p.records) return 'records differ';
  if (derived.cell !== p.cell) return 'typical cell differs';
  return null;
}

export const GROUND_LEFT: readonly GroundWhy[] = ['no climate', 'coarse', 'not derived', 'cells differ', 'records differ', 'typical cell differs'];

export interface GroundCounts {
  read: number;
  tallied: number;
  left: Record<GroundWhy, number>;
  /** Per source: pages with a line, and pages read with none to draw. */
  lines: Record<string, number>;
  rounded: number;
}
export const groundCounts = (): GroundCounts => ({ read: 0, tallied: 0, left: { 'no climate': 0, coarse: 0, 'not derived': 0, 'cells differ': 0, 'records differ': 0, 'typical cell differs': 0 }, lines: {}, rounded: 0 });

/** Counts one page's line and entries. */
export function countGround(c: GroundCounts, line: GroundLine, entries: Record<string, unknown>): void {
  c.read++;
  if (line.why) { c.left[line.why]++; return; }
  c.tallied++;
  for (const [id, e] of Object.entries(entries)) if (typeof e === 'string') c.lines[id] = (c.lines[id] ?? 0) + 1;
  // The cells are the same for every rock map: counted once, from the first.
  const first = Object.values(line.rock ?? {})[0];
  if (first) c.rounded += first.rounded;
}

/** The fill's last line. */
export function groundLine(c: GroundCounts, sources: readonly string[]): string {
  const left = GROUND_LEFT.filter((w) => c.left[w]).map((w) => `${c.left[w].toLocaleString('en-GB')} ${w}`);
  const lines = sources.map((s) => `${s} ${(c.lines[s] ?? 0).toLocaleString('en-GB')}`).join(', ');
  return `--fill ground: ${c.read.toLocaleString('en-GB')} pages read, ${c.tallied.toLocaleString('en-GB')} tallied; lines: ${lines}; left without figures: ${left.length ? left.join(', ') : 'none'}${c.rounded ? `; ${c.rounded.toLocaleString('en-GB')} places' cells held only rounded records, not read` : ''}.`;
}
