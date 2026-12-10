/**
 * Round 205 (the review hand-off's 85.3): where a plant, or the seed it came from, was collected. The locality as the
 * grower or the collector wrote it, and optionally the point and the altitude: the grower's own statement about their own
 * plant, read and checked here, never looked up (rule 3). For a field-numbered cactus or mesemb the locality is the point
 * of the number.
 *
 * Stored on the plant as `locality` (text), `collLat` and `collLon` (decimal degrees, north and east positive) and
 * `collAltM` (metres). A point is kept only whole: a latitude without its longitude is no point.
 */

export const COLL_FIELDS = ['locality', 'collLat', 'collLon', 'collAltM'] as const;
export type CollField = (typeof COLL_FIELDS)[number];

export const LOCALITY_MAX = 200;
/** The altitudes kept, in metres: below the Dead Sea's shore and above the highest plants recorded are typing slips. */
export const ALT_RANGE = { min: -450, max: 6500 } as const;

export type CollectedAt = { locality: string | null; lat: number | null; lon: number | null; altM: number | null };

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** What the record holds, checked: a point only whole and in range, an altitude only in range. */
export function collectedAtOf(a: Record<string, unknown>): CollectedAt {
  const loc = typeof a.locality === 'string' && a.locality.trim() ? a.locality.trim().slice(0, LOCALITY_MAX) : null;
  const lat = num(a.collLat), lon = num(a.collLon), alt = num(a.collAltM);
  const point = lat != null && lon != null && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
  return { locality: loc, lat: point ? lat : null, lon: point ? lon : null, altM: alt != null && alt >= ALT_RANGE.min && alt <= ALT_RANGE.max ? alt : null };
}

/**
 * A latitude or longitude as typed: decimal degrees ("-25.41", "25.41 S", "S 25.41", "25.41°S"), or degrees and minutes,
 * with or without seconds ("25°24'S", "25 24 36 S"). A hemisphere letter must be the axis's own (N or S for a latitude,
 * E or W for a longitude) and a sign with a letter is refused. Null when it cannot be read: never guessed.
 */
export function readCoord(text: string, axis: 'lat' | 'lon'): number | null {
  let t = text.trim().toUpperCase().replace(/[°º'’′"”″]/g, ' ').replace(/,/g, '.').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  let hemi: string | null = null;
  const m1 = /^([NSEW])\s*(.*)$/.exec(t), m2 = /^(.*?)\s*([NSEW])$/.exec(t);
  if (m1) { hemi = m1[1]; t = m1[2]; } else if (m2) { hemi = m2[2]; t = m2[1]; }
  if (hemi && !(axis === 'lat' ? 'NS' : 'EW').includes(hemi)) return null;
  const parts = t.split(' ').filter(Boolean);
  if (!parts.length || parts.length > 3 || !parts.every((p) => /^[-+]?\d+(\.\d+)?$/.test(p))) return null;
  const [d, m = '0', s = '0'] = parts;
  if (parts.length > 1 && (/[-+]/.test(m) || /[-+]/.test(s) || Number(m) >= 60 || Number(s) >= 60)) return null;
  const neg = d.startsWith('-');
  if (hemi && (neg || d.startsWith('+'))) return null;
  let v = Math.abs(Number(d)) + Number(m) / 60 + Number(s) / 3600;
  if (neg || hemi === 'S' || hemi === 'W') v = -v;
  if (Math.abs(v) > (axis === 'lat' ? 90 : 180)) return null;
  return Math.round(v * 1e5) / 1e5;
}

/** An altitude as typed: metres ("1200", "1200 m") or feet ("3900 ft", "3900'"), kept in metres to one decimal. */
export function readAlt(text: string): number | null {
  const t = text.trim().toLowerCase().replace(/,/g, '').replace(/\s+/g, ' ');
  const m = /^([-+]?\d+(?:\.\d+)?)\s*(m|metres|meters|ft|feet|')?$/.exec(t);
  if (!m) return null;
  const v = Number(m[1]) * (m[2] && /^(ft|feet|')$/.test(m[2]) ? 0.3048 : 1);
  const r = Math.round(v * 10) / 10;
  return r >= ALT_RANGE.min && r <= ALT_RANGE.max ? r : null;
}

/** "25.41° S, 70.48° W": a point for a line of text, to the two decimals a reader can use (about a kilometre). */
export function pointWords(lat: number, lon: number): string {
  const f = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(2)}° ${v < 0 ? neg : pos}`;
  return `${f(lat, 'N', 'S')}, ${f(lon, 'E', 'W')}`;
}

/** The altitude in the reader's units: metres, or feet for a reader who reads °F. */
export const altWords = (m: number, units: 'metric' | 'us'): string => (units === 'us' ? `${Math.round(m / 0.3048).toLocaleString('en-US')}\u00a0ft` : `${Math.round(m).toLocaleString('en-GB')}\u00a0m`);

/** The whole as one phrase, or null: "N of Taltal, Chile (25.41° S, 70.48° W; 300 m)". */
export function collectedAtWords(c: CollectedAt, units: 'metric' | 'us'): string | null {
  const bits = [c.lat != null && c.lon != null ? pointWords(c.lat, c.lon) : null, c.altM != null ? altWords(c.altM, units) : null].filter(Boolean) as string[];
  if (!c.locality && !bits.length) return null;
  return c.locality ? (bits.length ? `${c.locality} (${bits.join('; ')})` : c.locality) : bits.join('; ');
}

/** The cells of a sheet line, read: each value checked; what cannot be read is said and kept in the notes, as the import does. */
export function readCollectedCells(c: Partial<Record<CollField, string>>): { fields: Partial<Record<CollField, string | number>>; problems: string[]; kept: string[] } {
  const fields: Partial<Record<CollField, string | number>> = {}, problems: string[] = [], kept: string[] = [];
  const bad = (label: string, text: string, why: string) => { problems.push(`${label} "${text}" ${why}; kept in the notes`); kept.push(`${label}: ${text}`); };
  const loc = (c.locality ?? '').trim();
  if (loc) { if (loc.length > LOCALITY_MAX) bad('Locality', loc, 'is too long to keep in its field'); else fields.locality = loc; }
  const la = (c.collLat ?? '').trim(), lo = (c.collLon ?? '').trim();
  if (la || lo) {
    const lat = la ? readCoord(la, 'lat') : null, lon = lo ? readCoord(lo, 'lon') : null;
    if (lat != null && lon != null) { fields.collLat = lat; fields.collLon = lon; }
    else {
      // Both kept in the notes whenever the point is not kept, so the notes hold what the sheet said.
      const half = 'is half a point (a latitude and a longitude go together)';
      if (la) bad('Latitude', la, !lo ? half : lat == null ? 'was not read as degrees' : 'goes with a longitude that was not read');
      if (lo) bad('Longitude', lo, !la ? half : lon == null ? 'was not read as degrees' : 'goes with a latitude that was not read');
    }
  }
  const al = (c.collAltM ?? '').trim();
  if (al) { const v = readAlt(al); if (v != null) fields.collAltM = v; else bad('Altitude', al, `was not read as metres or feet between ${ALT_RANGE.min} and ${ALT_RANGE.max}\u00a0m`); }
  return { fields, problems, kept };
}
