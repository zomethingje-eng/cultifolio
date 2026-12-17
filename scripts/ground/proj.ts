/**
 * Round 301: the two map projections the rock maps are drawn in, by the ellipsoidal formulas on GRS 1980 (Snyder 1987).
 * The points are WGS 84 latitude and longitude; the difference from NAD83 and ETRS89 is about a metre and is not
 * corrected (a 250 m pixel is the finest thing read).
 */
const A = 6378137, F = 1 / 298.257222101, E2 = 2 * F - F * F, E = Math.sqrt(E2), RAD = Math.PI / 180;
const q = (phi: number) => { const s = Math.sin(phi); return (1 - E2) * (s / (1 - E2 * s * s) - (1 / (2 * E)) * Math.log((1 - E * s) / (1 + E * s))); };
const m = (phi: number) => Math.cos(phi) / Math.sqrt(1 - E2 * Math.sin(phi) ** 2);

// The USGS version of the contiguous Albers equal-area conic on NAD83 (central meridian -96, parallels 29.5 and 45.5,
// origin 23, metres), the State Geologic Map Compilation's own (its .prj; round 291's count, checked to the centimetre).
const P1 = 29.5 * RAD, P2 = 45.5 * RAD, P0 = 23 * RAD, L0 = -96 * RAD;
const N = (m(P1) ** 2 - m(P2) ** 2) / (q(P2) - q(P1)), C = m(P1) ** 2 + N * q(P1), RHO0 = (A * Math.sqrt(C - N * q(P0))) / N;
export function albersUsgs(lat: number, lon: number): [number, number] {
  const rho = (A * Math.sqrt(C - N * q(lat * RAD))) / N, theta = N * (lon * RAD - L0);
  return [rho * Math.sin(theta), RHO0 - rho * Math.cos(theta)];
}

// ETRS89 / LAEA Europe (EPSG:3035): Lambert azimuthal equal-area, centre 52° N 10° E, false easting 4,321,000 m and
// northing 3,210,000 m; the EGDI raster's own.
const LAT0 = 52 * RAD, LON0 = 10 * RAD, FE = 4321000, FN = 3210000;
const QP = q(Math.PI / 2), B0 = Math.asin(q(LAT0) / QP), RQ = A * Math.sqrt(QP / 2), D = (A * m(LAT0)) / (RQ * Math.cos(B0));
export function laeaEurope(lat: number, lon: number): [number, number] {
  const beta = Math.asin(q(lat * RAD) / QP), dl = lon * RAD - LON0;
  const b = RQ * Math.sqrt(2 / (1 + Math.sin(B0) * Math.sin(beta) + Math.cos(B0) * Math.cos(beta) * Math.cos(dl)));
  return [FE + b * D * Math.cos(beta) * Math.sin(dl), FN + (b / D) * (Math.cos(B0) * Math.sin(beta) - Math.sin(B0) * Math.cos(beta) * Math.cos(dl))];
}
