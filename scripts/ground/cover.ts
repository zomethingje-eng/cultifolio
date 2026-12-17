/**
 * Round 301: a map's cover, the places it was compiled for, as TDWG level-3 regions (`scripts/ground/ultramafic-cover.txt`
 * for source 19). A record is in the cover when a listed region's shape holds it, or, in no region's shape (a coast the
 * simplified shapes cut, an islet), when the nearest region's shape is a listed one (`coverTest`). Outside the cover, the page is not asked (`NOT_ASKED.outside`), never "no ultramafic rock".
 */
import { readFileSync } from 'node:fs';
import { TDWG3 } from '../../src/lib/dossier/tdwg';
import type { RegionTester } from '../../src/lib/dossier/tdwg-shapes';

/** The cover file's regions, each to its source line; refused when a code is not a level-3 region or is listed twice. */
export function loadCover(file: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue;
    const [code, source] = line.split('\t');
    if (!(code in TDWG3)) throw new Error(`${file}: "${code}" is not a TDWG level-3 region`);
    if (out.has(code)) throw new Error(`${file}: ${code} is listed twice`);
    if (!source?.trim()) throw new Error(`${file}: ${code} names no source map`);
    out.set(code, source.trim());
  }
  return out;
}

/** How far from every region's shape a point in none may lie and still be read by the nearest (a coast, an islet). */
export const COVER_REACH_DEG = 0.5;

/**
 * Whether a point is in the cover: by the region whose shape holds it; in none (the shapes are simplified to about 2 km,
 * so a coast's polygon or record can lie outside them), by the nearest region's shape within `COVER_REACH_DEG`. Not the
 * range test's buffer (`inRegion`): since round 86 that admits a point only by its stated country, which a polygon has not.
 */
export function coverTest(codes: ReadonlySet<string> | ReadonlyMap<string, string>, regions: RegionTester): (lat: number, lon: number) => boolean {
  const near = (lat: number, lon: number) => Object.entries(TDWG3).filter(([, b]) => lat >= b.s - COVER_REACH_DEG && lat <= b.n + COVER_REACH_DEG && (b.w <= b.e ? lon >= b.w - COVER_REACH_DEG && lon <= b.e + COVER_REACH_DEG : lon >= b.w - COVER_REACH_DEG || lon <= b.e + COVER_REACH_DEG)).map(([c]) => c);
  return (lat, lon) => {
    const land = regions.landOf(lat, lon);
    if (land.length) return land.some((c) => codes.has(c));
    let best: string | null = null, d = Infinity;
    for (const c of near(lat, lon)) { const r = regions.reach(lat, lon, c, COVER_REACH_DEG); if (r < d) { d = r; best = c; } }
    return best !== null && codes.has(best);
  };
}
