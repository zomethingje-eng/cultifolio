/**
 * A town for the frost watch's location (round 107; the first hand-off's round 7: "offer typing a town instead" of the
 * browser's location). Asked of OpenStreetMap's Nominatim from the server (`/api/place`), never from the browser, so the
 * visitor's address is not Nominatim's to see; asked on a press, never as the visitor types (Nominatim's usage policy
 * forbids searching as one types), five answers, each a name and its coordinates to choose from. Nothing is kept by the
 * server but the answer, in the Worker's cache for a week, under the words asked.
 *
 * Nominatim's data is OpenStreetMap's, under the Open Database Licence: credited where the answers are shown
 * (`PLACE_CREDIT`).
 */
export const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
export const PLACE_CREDIT = 'Places from OpenStreetMap (© OpenStreetMap contributors, ODbL), through Nominatim';
/**
 * Why the frost watch asks where you are, said before the browser asks (round 107; the first hand-off's round 7). True of
 * the code: the site is kept in this browser (`cultifolio.frost.site`), and a forecast is asked for its position rounded
 * to two decimals (`weather/client.ts`), about a kilometre, through this site's server to MET Norway and, in the US and its territories, to the
 * National Weather Service for its alerts (round 399: the sentence named the first alone).
 */
export const LOCATION_WHY = 'Your location gives the forecast for your nights. It is kept on this device; only its position, rounded to about a kilometre, goes to MET Norway and, in the US and its territories, the National Weather Service, through this site.';
/** The words of a place asked: two to 100 characters, a name as typed. */
export const PLACE_MIN = 2;
export const PLACE_MAX = 100;
/** How many answers are offered. */
export const PLACE_ANSWERS = 5;
/**
 * Round 469 (the owner typed a ZIP code first): a postal code alone. The same one stands in several countries ("3000" is Melbourne's,
 * and not among the first five), so up to twenty are asked for and they are offered by country, in the alphabet's order.
 */
export const CODE_ANSWERS = 20;
export const isPostalCode = (q: string): boolean => /^(?=.*\d)[a-z0-9][a-z0-9 -]{1,9}$/i.test(q.trim());

/** The words asked, trimmed and with runs of spaces made one; null where they cannot be a place's name. */
export function placeQuery(raw: string | null | undefined): string | null {
  const q = (raw ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
  return q.length >= PLACE_MIN && q.length <= PLACE_MAX ? q : null;
}

export function nominatimUrl(q: string): string {
  const u = new URL(NOMINATIM);
  u.searchParams.set('q', q);
  u.searchParams.set('format', 'jsonv2');
  u.searchParams.set('limit', String(isPostalCode(q) ? CODE_ANSWERS : PLACE_ANSWERS));
  u.searchParams.set('accept-language', 'en');
  return u.toString();
}

export interface Place {
  /** Nominatim's own name for the place, as it gives it ("Kew, London Borough of Richmond upon Thames, …"). */
  name: string;
  /** Three decimals, as "Use my location" keeps them (about a hundred metres). */
  lat: number;
  lon: number;
}

/** Nominatim's answer read: places with a name and coordinates in range, at most five; anything else read as none. Of a postal code, the codes alone where it has any, by country. */
export function readPlaces(body: unknown, q = ''): Place[] {
  if (!Array.isArray(body)) return [];
  const code = isPostalCode(q), codes = code ? body.filter((r) => r?.addresstype === 'postcode') : [], most = code ? CODE_ANSWERS : PLACE_ANSWERS;
  const out: Place[] = [];
  for (const r of codes.length ? codes : body) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    const lat = Number(o.lat), lon = Number(o.lon);
    const name = typeof o.display_name === 'string' ? o.display_name.replace(/\s+/g, ' ').trim().slice(0, 200) : '';
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
    out.push({ name, lat: +lat.toFixed(3), lon: +lon.toFixed(3) });
    if (out.length === most) break;
  }
  const country = (p: Place) => p.name.split(',').at(-1)!.trim();
  return codes.length ? out.sort((a, b) => country(a).localeCompare(country(b), 'en')) : out;
}

/** A place's parts as Nominatim names it, a postal code at their head left off where a town follows it. */
const partsOf = (p: Pick<Place, 'name'>): string[] => {
  const parts = p.name.split(',').map((x) => x.trim()).filter(Boolean);
  return parts.length > 2 && isPostalCode(parts[0]) ? parts.slice(1) : parts;
};
/** The site's name from a place chosen: its first part ("Kew"), as a grower would name it; of a postal code, its town. */
export const shortPlace = (p: Place): string => partsOf(p)[0] || p.name;
/**
 * A place chosen, as Settings says it back (round 396): its first part, the last part before the country that is no
 * postcode, and the country ("Melbourne, Victoria, Australia"; "Kew, England, United Kingdom"). Each part is Nominatim's.
 */
export function placeWords(p: Pick<Place, 'name'>): string {
  const parts = partsOf(p);
  if (parts.length < 3) return parts.join(', ') || p.name;
  const region = parts.slice(1, -1).filter((x) => !/\d/.test(x)).at(-1);
  return [parts[0], region, parts.at(-1)].filter(Boolean).join(', ');
}
