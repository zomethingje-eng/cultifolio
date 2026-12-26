/**
 * Your location: one place with coordinates that the frost watch, the hemisphere
 * of the months in the notes, and the forecast on the front page read. Kept
 * on this device (the same key the frost page always used, so nothing set
 * before is lost); a place with coordinates stands in for it when it is not set.
 */
import { browser } from '$app/environment';
import { readSetting, sampleTab, writeSetting } from '$lib/ui/stored';
import { secureAttr } from './cookie';

const KEY = 'cultifolio.frost.site';
/** The hemisphere chosen with no location (round 225; the review hand-off's 84.13): 'n' or 's', kept on this device. */
const HEMI_KEY = 'cultifolio.hemisphere';
export type Hemi = 'n' | 's';
/** Whose months the reader last chose, on a species page's year panel or on Compare (round 407; Design's reply 22). */
const MONTHS_KEY = 'cultifolio.months';
export type Whose = 'mine' | 'habitat';
/**
 * The longest site name kept, from Settings or a file's `device.json` (round eighty-four; outside review A16): a place's name, as
 * Settings writes it from a search, is a few words. A 3 MB name in a file was read whole, stored and drawn on every page
 * that names the site. A longer one is cut at a word and marked; control characters and runs of spaces go.
 */
export const SITE_NAME_MAX = 120;
export function siteName(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const flat = v.slice(0, SITE_NAME_MAX * 4).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!flat) return null;
  if (flat.length <= SITE_NAME_MAX) return flat;
  const cut = flat.slice(0, SITE_NAME_MAX - 1);
  const at = cut.lastIndexOf(' ');
  return `${(at > SITE_NAME_MAX / 2 ? cut.slice(0, at) : cut).trimEnd()}…`;
}

export interface Site {
  lat: number;
  lon: number;
  name?: string;
  /** The town chosen from the place search with its region and country (`placeWords`), for Settings to say back (round 396). */
  place?: string;
}

class SiteStore {
  current = $state<Site | null>(null);
  /** "I grow in the north / the south", said with no location: a location set overrides it (round 225; 84.13). */
  hemi = $state<Hemi | null>(null);
  /** Theirs, unless they last chose the habitat's. */
  months = $state<Whose>('mine');
  /** A comparison open on a species page is drawn in the reader's own months while it is open, whatever they chose (round 409). */
  held = $state(false);
  loaded = $state(false);
  load() {
    if (this.loaded || !browser) return;
    try {
      const s = readSetting(KEY, 'collection'); // the sample's own, never the grower's (round sixty-one)
      const v = s ? (JSON.parse(s) as Partial<Site>) : null;
      this.current = v && typeof v.lat === 'number' && typeof v.lon === 'number' && Math.abs(v.lat) <= 90 && Math.abs(v.lon) <= 180 ? { lat: v.lat, lon: v.lon, name: siteName(v.name) ?? undefined, ...(siteName(v.place) ? { place: siteName(v.place)! } : {}) } : null; // bounded as a restored one is (round eighty-four; A16)
    } catch {
      this.current = null;
    }
    const h = readSetting(HEMI_KEY, 'collection');
    this.hemi = h === 'n' || h === 's' ? h : null;
    this.months = readSetting(MONTHS_KEY, 'device') === 'habitat' ? 'habitat' : 'mine';
    this.loaded = true;
    // The path-scoped hemisphere cookie, written here if the site is set (round seventeen, 8).
    this.writeCookie(this.current);
  }
  private writeCookie(s: Site | null) {
    if (sampleTab()) return; // the hemisphere cookie is the device's: never written from the sample (round sixty-one; the records review, 17)
    try {
      const v = s ? s.lat < 0 ? 's' : 'n' : this.hemi;
      const put = (path: string, on: boolean, own = '') => { document.cookie = `cultifolio.hemi=${on ? v + own : ''}; path=${path}; max-age=${on ? 31536000 : 0}; samesite=lax${secureAttr()}`; };
      put('/species', !!v, this.months === 'habitat' ? 'h' : ''); // round 409: and whose months, since the page reads the side for more than its charts
      // Round 407: Compare's own copy, there only while its months are the reader's: with none the server draws each
      // habitat's own, so the page is in the calendar last chosen from its first paint, either way.
      put('/compare', !!v && this.months === 'mine');
    } catch {
      /* no document: nothing to seed */
    }
  }
  set(s: Site | null) {
    // Bounded on the way in as on the way back (round eighty-five; outside review A19): Settings' own field, or any other
    // caller, stored a name of any length, which every page that names the site drew whole. A name that is only spaces
    // or control characters is no name.
    if (s) { const name = siteName(s.name), place = siteName(s.place); s = { lat: s.lat, lon: s.lon, ...(name ? { name } : {}), ...(place ? { place } : {}) }; }
    this.current = s;
    writeSetting(KEY, 'collection', s ? JSON.stringify(s) : null); // a private window keeps it for the page
    // The hemisphere alone goes in a cookie, so the server renders a southern grower's months southern from the first
    // paint (and for a reader without JavaScript), the way the units cookie seeds the units. The site itself stays here.
    // The cookie is scoped to the paths that read it, so it rides on no other request, sync and the API included
    // (round sixteen, 11).
    this.writeCookie(s);
  }
  /** The hemisphere chosen with no location, or null to take it back. Kept on this device, and in the same cookie as a
   *  location's hemisphere while no location is set, so the server draws the months in it from the first paint. */
  setHemi(h: Hemi | null) {
    this.hemi = h;
    writeSetting(HEMI_KEY, 'collection', h);
    this.writeCookie(this.current);
  }
  /** Whose months, as last chosen: kept on this device, and in both copies of the cookie. */
  setMonths(w: Whose) {
    this.months = w;
    writeSetting(MONTHS_KEY, 'device', w);
    this.writeCookie(this.current);
  }
}
export const site = new SiteStore();

/**
 * The reader's latitude for the hemisphere of the months: the site, else the hemisphere chosen with no location (round 225,
 * a grower's own word before a space's coordinates), else the first place with coordinates. One helper
 * for the species page's rule, the labels and Today: Today read the site alone, so a grower with a place at −33.9 and
 * no site was told a Copiapoa was out of its cooler months in October (round sixty; the self-review's 10).
 */
export function readerLat(places: ReadonlyArray<{ lat?: number | null }>, s: Site | null = site.current, h: Hemi | null = site.hemi): number | null {
  return s?.lat ?? hemiLat(h) ?? places.map((l) => l.lat).find((x): x is number => x != null) ?? null;
}

/** A chosen hemisphere as a latitude whose sign is all that is read: the months' helpers read only north or south. */
export const hemiLat = (h: Hemi | null | undefined): number | null => (h === 's' ? -1 : h === 'n' ? 1 : null);

/** Where the reader's hemisphere comes from, in the order readerLat reads it: the location, the choice, a space. */
export function readerFrom(places: ReadonlyArray<{ lat?: number | null }>, s: Site | null = site.current, h: Hemi | null = site.hemi): 'site' | 'choice' | 'spaces' | null {
  return s ? 'site' : h ? 'choice' : places.some((l) => l.lat != null) ? 'spaces' : null;
}
