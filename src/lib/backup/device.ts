/**
 * This device's settings, which are not records in the change log: the site (Settings), the units cookie, the label
 * sheet choices and the preferences. They travel in a backup as `device.json` and come back on a restore, but only where
 * this device has none of its own: a restore must not overwrite a site set here with the site of the device that
 * exported the file (round twenty-two, 5). Round 393 added the hemisphere chosen with no location, the appearance, the
 * label choices added since (locality, large number, a backup label) and the preferences added since; what stays on the
 * device is Today's "Kept on this device" line put away, which is about that device. Read and written through the same stores the pages use.
 */
import { browser } from '$app/environment';
import { site, siteName } from '$lib/ui/site.svelte';
import { units } from '$lib/ui/units.svelte';
import { prefs } from '$lib/ui/prefs.svelte';
import { theme } from '$lib/ui/theme.svelte';
import { parseUnits } from '$core/units';
import { readSetting, writeSetting } from '$lib/ui/stored';
import type { DeviceSettings } from './backup';

const LABELS = 'cultifolio.labels';

export function readDeviceSettings(): DeviceSettings {
  if (!browser) return {};
  site.load();
  prefs.load();
  const out: DeviceSettings = {};
  // The site as the three fields it is: coordinates (unrounded, as Settings holds them) and a name (round twenty-three, 9).
  if (site.current) out.site = { lat: site.current.lat, lon: site.current.lon, ...(site.current.name ? { name: site.current.name } : {}) };
  if (site.hemi) out.hemisphere = site.hemi;
  theme.load();
  if (theme.current !== 'system') out.appearance = theme.current;
  const u = document.cookie.match(/(?:^|;\s*)cultifolio\.units=([^;]+)/)?.[1];
  if (u) out.units = u;
  try {
    const l = readSetting(LABELS, 'device');
    const v = l ? (JSON.parse(l) as Record<string, unknown>) : null;
    const shaped = v ? labelsShape(v) : null;
    if (shaped) out.labels = shaped;
  } catch {
    /* none */
  }
  if (prefs.stored) out.prefs = prefsShape(prefs.current as unknown as Record<string, unknown>); // only a preference this device has actually set; the length units since round fifty-eight
  return out;
}

/** The label sheet choices, as the labels page keeps them: the sheet key and its switches, nothing else. */
function labelsShape(v: Record<string, unknown>): Record<string, unknown> | null {
  const out: Record<string, unknown> = {};
  if (typeof v.sheetK === 'string') out.sheetK = v.sheetK;
  for (const k of ['withQr', 'withCare', 'withSource', 'withLocality', 'bigNo', 'backup']) if (typeof v[k] === 'boolean') out[k] = v[k];
  return Object.keys(out).length ? out : null;
}
/** The preferences a backup carries, each only where it is one this version keeps; the switches only where they are on. */
function prefsShape(v: Record<string, unknown>): { referencePhotos: boolean; lengthUnits?: 'mm' | 'in'; noSlash?: true; logOnly?: true; numberFirst?: true; botanicalFirst?: true } {
  const on = (k: 'noSlash' | 'logOnly' | 'numberFirst' | 'botanicalFirst') => (v[k] === true ? { [k]: true } : {});
  return { referencePhotos: v.referencePhotos === true, ...(v.lengthUnits === 'mm' || v.lengthUnits === 'in' ? { lengthUnits: v.lengthUnits } : {}), ...on('noSlash'), ...on('logOnly'), ...on('numberFirst'), ...on('botanicalFirst') }; // round 399: Botanical names first (round 394) was left out
}
const hemiShape = (h: unknown): 'n' | 's' | null => (h === 'n' || h === 's' ? h : null);
const themeShape = (t: unknown): 'light' | 'dark' | null => (t === 'light' || t === 'dark' ? t : null);
const siteShape = (s: unknown): { lat: number; lon: number; name?: string; place?: string } | null => {
  const o = s as { lat?: unknown; lon?: unknown; name?: unknown; place?: unknown } | undefined;
  const name = o ? siteName(o.name) : null, place = o ? siteName(o.place) : null; // the town's region and country (round 396), left out until round 399
  return o && typeof o.lat === 'number' && typeof o.lon === 'number' && Number.isFinite(o.lat) && Number.isFinite(o.lon) && Math.abs(o.lat) <= 90 && Math.abs(o.lon) <= 180 ? { lat: o.lat, lon: o.lon, ...(name ? { name } : {}), ...(place ? { place } : {}) } : null;
};

/** What a restore would apply, without applying it: the settings in the file that this device lacks (round twenty-three, 9). */
export function previewDeviceSettings(d: DeviceSettings | null): string[] {
  if (!browser || !d) return [];
  site.load();
  prefs.load();
  const out: string[] = [];
  if (!site.current && siteShape(d.site)) out.push('location'); // the grower's location (round 221, 84.16: 'site' is the website)
  if (!site.current && !siteShape(d.site) && !site.hemi && hemiShape(d.hemisphere)) out.push('hemisphere'); // a location says its own
  if (parseUnits(typeof d.units === 'string' ? d.units : null) && !document.cookie.includes('cultifolio.units=')) out.push('units');
  theme.load();
  if (theme.current === 'system' && themeShape(d.appearance)) out.push('appearance');
  try {
    if (d.labels && typeof d.labels === 'object' && labelsShape(d.labels as Record<string, unknown>) && !readSetting(LABELS, 'device')) out.push('label settings');
  } catch {
    /* none */
  }
  const p = d.prefs;
  if (p && typeof p.referencePhotos === 'boolean' && !prefs.stored) out.push('preferences');
  return out;
}

/** Applies what this device lacks; returns the names of what was applied, for the report. */
export function applyDeviceSettings(d: DeviceSettings | null): string[] {
  if (!browser || !d) return [];
  const applied: string[] = [];
  site.load();
  prefs.load();
  const s = siteShape(d.site);
  if (!site.current && s) {
    site.set(s as never);
    applied.push('location');
  }
  const h = hemiShape(d.hemisphere);
  if (!site.current && !site.hemi && h) {
    site.setHemi(h);
    applied.push('hemisphere');
  }
  const u = parseUnits(typeof d.units === 'string' ? d.units : null);
  if (u && !document.cookie.includes('cultifolio.units=')) {
    units.set(u);
    applied.push('units');
  }
  theme.load();
  const look = themeShape(d.appearance);
  if (theme.current === 'system' && look) {
    theme.set(look);
    applied.push('appearance');
  }
  try {
    const l = d.labels && typeof d.labels === 'object' ? labelsShape(d.labels as Record<string, unknown>) : null;
    if (l && !readSetting(LABELS, 'device') && writeSetting(LABELS, 'device', JSON.stringify(l))) applied.push('label settings');
  } catch {
    /* none */
  }
  const p = d.prefs;
  if (p && typeof p.referencePhotos === 'boolean' && !prefs.stored) {
    prefs.set(prefsShape(p));
    applied.push('preferences');
  }
  return applied;
}
