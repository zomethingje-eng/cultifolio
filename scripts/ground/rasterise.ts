/**
 * Round 301: a polygon drawn onto a grid of pixels by its scanlines, for the USGS compilation's 250 m raster. A pixel
 * takes the polygon whose rings hold its centre by the even-odd rule (so a hole is a hole), and only where no earlier
 * polygon took it: the compilation's polygons do not overlap, and where two touch along a line the first keeps the
 * pixels on it, so the result does not depend on how the line's points fall.
 */
export interface Grid { cols: number; rows: number; x0: number; y0: number; res: number; px: Uint16Array }

/** Draws the polygon (`starts`: each ring's first point; `xy`: x, y pairs) as `value` where a pixel is still 0. Returns the pixels set. */
export function fillPolygon(g: Grid, starts: readonly number[], xy: ArrayLike<number>, value: number): number {
  const points = xy.length / 2;
  let ymin = Infinity, ymax = -Infinity;
  for (let i = 0; i < points; i++) { const y = xy[2 * i + 1]; if (y < ymin) ymin = y; if (y > ymax) ymax = y; }
  // Rows whose centres lie between the polygon's lowest and highest points.
  const r0 = Math.max(0, Math.ceil((g.y0 - ymax) / g.res - 0.5)), r1 = Math.min(g.rows - 1, Math.floor((g.y0 - ymin) / g.res - 0.5));
  if (r1 < r0) return 0;
  const cross: number[][] = Array.from({ length: r1 - r0 + 1 }, () => []);
  const ends = [...starts, points];
  for (let r = 0; r + 1 < ends.length; r++) {
    for (let i = ends[r], j = ends[r + 1] - 1; i < ends[r + 1]; j = i++) {
      const xi = xy[2 * i], yi = xy[2 * i + 1], xj = xy[2 * j], yj = xy[2 * j + 1];
      if (yi === yj) continue;
      const lo = Math.min(yi, yj), hi = Math.max(yi, yj);
      // The rows whose centre y lies in [lo, hi): the half-open rule counts a vertex once.
      const ra = Math.max(r0, Math.ceil((g.y0 - hi) / g.res - 0.5)), rb = Math.min(r1, Math.floor((g.y0 - lo) / g.res - 0.5));
      for (let row = ra; row <= rb; row++) {
        const y = g.y0 - (row + 0.5) * g.res;
        if (y < lo || y >= hi) continue;
        cross[row - r0].push(xi + ((y - yi) * (xj - xi)) / (yj - yi));
      }
    }
  }
  let set = 0;
  for (let k = 0; k < cross.length; k++) {
    const xs = cross[k].sort((a, b) => a - b), base = (r0 + k) * g.cols;
    for (let p = 0; p + 1 < xs.length; p += 2) {
      // Pixels whose centre x lies in [xs[p], xs[p+1]).
      const ca = Math.max(0, Math.ceil((xs[p] - g.x0) / g.res - 0.5)), cb = Math.min(g.cols - 1, Math.ceil((xs[p + 1] - g.x0) / g.res - 0.5) - 1);
      for (let c = ca; c <= cb; c++) if (!g.px[base + c]) { g.px[base + c] = value; set++; }
    }
  }
  return set;
}
