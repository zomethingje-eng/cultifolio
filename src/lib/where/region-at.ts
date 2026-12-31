/**
 * Which of Kew's regions a point is in (round 451), looked up on the reader's own device from `region-squares.json`
 * (scripts/region-squares.mjs): no position is sent for it. Fetched when first asked for, as a file of its own.
 */
import { squareOf } from '$climate/site-climate';
import url from './region-squares.json?url';

export type Squares = Record<string, string | [codes: string, rows: string]>;
const PER = 50;

/** The region a point is in, and every region of its square of a degree (the choices, for a town by a border); null at sea. */
export function regionIn(squares: Squares, lat: number, lon: number): { code: string; near: string[] } | null {
  const sq = squareOf(lat, lon), s = squares[`${sq.lat},${sq.lon}`];
  if (!s) return null;
  if (typeof s === 'string') return { code: s, near: [s] };
  const near = s[0].split(' '), rows = s[1].split('/'), l = ((((lon + 180) % 360) + 360) % 360) - 180;
  let r = Math.min(PER - 1, Math.max(0, Math.floor((sq.lat + 1 - lat) * PER)));
  const col = Math.min(PER - 1, Math.max(0, Math.floor((l - sq.lon) * PER)));
  while (!rows[r]) r--;
  let at = 0;
  for (const run of rows[r].split(',')) { at += run.length > 1 ? parseInt(run.slice(1), 36) : PER; if (col < at) return { code: near[parseInt(run[0], 36)], near }; }
  return null;
}

let held: Promise<Squares | null> | null = null;
export async function regionAt(lat: number, lon: number): Promise<{ code: string; near: string[] } | null> {
  held ??= fetch(url).then((r) => (r.ok ? (r.json() as Promise<Squares>) : null)).catch(() => null);
  const s = await held;
  if (!s) { held = null; return null; }
  return regionIn(s, lat, lon);
}
